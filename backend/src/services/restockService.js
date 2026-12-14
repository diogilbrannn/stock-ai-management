const { isWithinLastNDays } = require('../utils/dateUtils');
const { calculateCurrentStock } = require('./inventoryService');

/**
 * Kebijakan target stok terpisah agar mudah disesuaikan.
 */
function calculateTargetStock(reorderPoint, stokMinimum) {
  return Number(reorderPoint) + Number(stokMinimum);
}

function determineStockStatus(stokTerkini, stokMinimum, reorderPoint) {
  if (stokTerkini === 0) return 'Habis';
  if (stokTerkini <= stokMinimum) return 'Menipis';
  if (stokTerkini <= reorderPoint) return 'Perlu Restock';
  return 'Aman';
}

function determinePriority(status) {
  switch (status) {
    case 'Habis':
      return 'Kritis';
    case 'Menipis':
      return 'Prioritas Tinggi';
    case 'Perlu Restock':
      return 'Prioritas';
    default:
      return 'Aman';
  }
}

function buildInstructionNote({ totalKeluar7Hari, stokTerkini, reorderPoint, jumlahRestock }) {
  if (totalKeluar7Hari === 0 && jumlahRestock === 0) {
    return 'Histori barang keluar 7 hari terakhir belum tersedia; stok saat ini masih di atas ambang batas.';
  }
  if (totalKeluar7Hari === 0 && jumlahRestock > 0) {
    return 'Histori barang keluar 7 hari terakhir belum tersedia, namun stok sudah berada di bawah atau sama dengan batas minimum.';
  }
  if (jumlahRestock === 0) {
    return `Stok saat ini (${stokTerkini} unit) masih aman di atas titik pesan ulang (${reorderPoint} unit).`;
  }
  return `Disarankan membeli ${jumlahRestock} unit untuk mencapai target stok.`;
}

function evaluateProductInventory(product, supplier, transactions, now = new Date()) {
  const productTransactions = transactions.filter((t) => t.product_id === product.id);
  const stokTerkini = calculateCurrentStock(product, productTransactions);

  let totalKeluar7Hari = 0;
  for (const trx of productTransactions) {
    if (trx.jenis === 'OUT' && isWithinLastNDays(trx.tanggal, 7, now)) {
      totalKeluar7Hari += Number(trx.jumlah);
    }
  }

  const leadTimeHari = supplier ? Number(supplier.lead_time_hari) : 1;
  const stokMinimum = Number(product.stok_minimum);
  const rataRataKeluarHarian = Math.round((totalKeluar7Hari / 7) * 100) / 100;

  // Hitung dengan pembilang eksak sebelum pembulatan ke atas agar tidak bias floating-point
  const exactLeadTimeDemand = (totalKeluar7Hari * leadTimeHari) / 7;
  const reorderPoint = Math.ceil(Number((exactLeadTimeDemand + stokMinimum).toFixed(6)));
  const targetStok = calculateTargetStock(reorderPoint, stokMinimum);

  const status = determineStockStatus(stokTerkini, stokMinimum, reorderPoint);
  const perluEvaluasi = stokTerkini <= reorderPoint;
  const jumlahRestock = perluEvaluasi ? Math.max(0, targetStok - stokTerkini) : 0;
  const prioritas = determinePriority(status);

  return {
    product_id: product.id,
    nama_produk: product.nama,
    sku: product.sku,
    supplier_id: product.supplier_id,
    supplier_nama: supplier ? supplier.nama : '-',
    stok_terkini: stokTerkini,
    stok_minimum: stokMinimum,
    total_keluar_7_hari: totalKeluar7Hari,
    rata_rata_keluar_harian: rataRataKeluarHarian,
    lead_time_hari: leadTimeHari,
    reorder_point: reorderPoint,
    target_stok: targetStok,
    jumlah_restock: jumlahRestock,
    status,
    prioritas,
    perlu_restock: perluEvaluasi && jumlahRestock > 0,
    catatan: buildInstructionNote({
      totalKeluar7Hari,
      stokTerkini,
      reorderPoint,
      jumlahRestock
    })
  };
}

function buildRestockRecommendations(store, now = new Date()) {
  const suppliersById = new Map(store.suppliers.map((s) => [s.id, s]));
  const priorityRank = {
    Kritis: 0,
    'Prioritas Tinggi': 1,
    Prioritas: 2,
    Aman: 3
  };

  return store.products
    .map((product) =>
      evaluateProductInventory(
        product,
        suppliersById.get(product.supplier_id),
        store.transactions,
        now
      )
    )
    .sort((a, b) => {
      if (priorityRank[a.prioritas] !== priorityRank[b.prioritas]) {
        return priorityRank[a.prioritas] - priorityRank[b.prioritas];
      }
      if (b.jumlah_restock !== a.jumlah_restock) {
        return b.jumlah_restock - a.jumlah_restock;
      }
      return a.nama_produk.localeCompare(b.nama_produk);
    });
}

function buildDashboardSummary(store, now = new Date()) {
  const evaluations = buildRestockRecommendations(store, now);
  const lowStockCount = evaluations.filter(
    (item) => item.status === 'Habis' || item.status === 'Menipis'
  ).length;
  const attentionProducts = evaluations.filter(
    (item) =>
      item.status === 'Habis' ||
      item.status === 'Menipis' ||
      item.status === 'Perlu Restock'
  );

  return {
    summary: {
      total_produk: store.products.length,
      stok_menipis_count: lowStockCount,
      total_transaksi: store.transactions.length,
      perlu_restock_count: attentionProducts.length
    },
    produk_perlu_perhatian: attentionProducts.map((item) => ({
      id: item.product_id,
      nama: item.nama_produk,
      sku: item.sku,
      stok_terkini: item.stok_terkini,
      stok_minimum: item.stok_minimum,
      reorder_point: item.reorder_point,
      status: item.status
    }))
  };
}

module.exports = {
  calculateTargetStock,
  determineStockStatus,
  evaluateProductInventory,
  buildRestockRecommendations,
  buildDashboardSummary
};
