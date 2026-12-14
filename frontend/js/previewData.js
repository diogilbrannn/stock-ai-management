(function initPreviewData(global) {
  function offsetIso(daysAgo) {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - Number(daysAgo));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const SUPPLIERS = [
    { id: 'sup-1', nama: 'CV Berkah', telepon: '0812-3456-7890', lead_time_hari: 3 },
    { id: 'sup-2', nama: 'UD Makmur', telepon: '0857-1234-5678', lead_time_hari: 2 },
    { id: 'sup-3', nama: 'PT Maju', telepon: '0878-9876-5432', lead_time_hari: 5 }
  ];

  const PRODUCTS_RAW = [
    { id: 'prod-1', nama: 'Beras 5 kg', sku: 'BRS-5KG', supplier_id: 'sup-1', stok_awal: 30, stok_minimum: 10 },
    { id: 'prod-2', nama: 'Gula 1 kg', sku: 'GLA-1KG', supplier_id: 'sup-2', stok_awal: 20, stok_minimum: 12 },
    { id: 'prod-3', nama: 'Minyak 1 L', sku: 'MYK-1L', supplier_id: 'sup-3', stok_awal: 40, stok_minimum: 15 },
    { id: 'prod-4', nama: 'Tepung Terigu 1 kg', sku: 'TPG-1KG', supplier_id: 'sup-2', stok_awal: 18, stok_minimum: 10 },
    { id: 'prod-5', nama: 'Mie Instan (Dus)', sku: 'MIE-DUS', supplier_id: 'sup-1', stok_awal: 25, stok_minimum: 8 },
    { id: 'prod-6', nama: 'Susu UHT 1 L', sku: 'SSU-1L', supplier_id: 'sup-3', stok_awal: 20, stok_minimum: 10 }
  ];

  const TRANSACTIONS_RAW = [
    { id: 'trx-1', product_id: 'prod-1', jenis: 'IN', jumlah: 10, tanggal: offsetIso(6) },
    { id: 'trx-2', product_id: 'prod-1', jenis: 'OUT', jumlah: 8, tanggal: offsetIso(5) },
    { id: 'trx-3', product_id: 'prod-1', jenis: 'OUT', jumlah: 10, tanggal: offsetIso(3) },
    { id: 'trx-4', product_id: 'prod-1', jenis: 'OUT', jumlah: 10, tanggal: offsetIso(1) },
    { id: 'trx-5', product_id: 'prod-2', jenis: 'IN', jumlah: 5, tanggal: offsetIso(5) },
    { id: 'trx-6', product_id: 'prod-2', jenis: 'OUT', jumlah: 9, tanggal: offsetIso(4) },
    { id: 'trx-7', product_id: 'prod-2', jenis: 'OUT', jumlah: 7, tanggal: offsetIso(1) },
    { id: 'trx-8', product_id: 'prod-3', jenis: 'IN', jumlah: 26, tanggal: offsetIso(6) },
    { id: 'trx-9', product_id: 'prod-3', jenis: 'OUT', jumlah: 7, tanggal: offsetIso(4) },
    { id: 'trx-10', product_id: 'prod-3', jenis: 'OUT', jumlah: 7, tanggal: offsetIso(2) },
    { id: 'trx-11', product_id: 'prod-4', jenis: 'OUT', jumlah: 6, tanggal: offsetIso(5) },
    { id: 'trx-12', product_id: 'prod-4', jenis: 'OUT', jumlah: 6, tanggal: offsetIso(2) },
    { id: 'trx-13', product_id: 'prod-5', jenis: 'IN', jumlah: 15, tanggal: offsetIso(4) },
    { id: 'trx-14', product_id: 'prod-5', jenis: 'OUT', jumlah: 14, tanggal: offsetIso(2) },
    { id: 'trx-15', product_id: 'prod-6', jenis: 'IN', jumlah: 10, tanggal: offsetIso(5) }
  ];

  const PREVIEW_USER = {
    id: 'preview-guest',
    nama: 'Mode Preview',
    email: 'preview@stockai.demo',
    role: 'Admin Gudang',
    isPreview: true
  };

  function evaluateAll() {
    const supMap = new Map(SUPPLIERS.map((s) => [s.id, s]));
    const priorityRank = { Kritis: 0, 'Prioritas Tinggi': 1, Prioritas: 2, Aman: 3 };

    const items = PRODUCTS_RAW.map((p) => {
      const sup = supMap.get(p.supplier_id);
      const trxs = TRANSACTIONS_RAW.filter((t) => t.product_id === p.id);
      let totalIn = 0;
      let totalOut = 0;
      for (const t of trxs) {
        if (t.jenis === 'IN') totalIn += t.jumlah;
        else totalOut += t.jumlah;
      }
      const stokTerkini = p.stok_awal + totalIn - totalOut;
      const avgOut = Math.round((totalOut / 7) * 100) / 100;
      const leadTime = sup ? sup.lead_time_hari : 1;
      const rop = Math.ceil(Number((((totalOut * leadTime) / 7) + p.stok_minimum).toFixed(6)));
      const targetStok = rop + p.stok_minimum;

      let status = 'Aman';
      if (stokTerkini === 0) status = 'Habis';
      else if (stokTerkini <= p.stok_minimum) status = 'Menipis';
      else if (stokTerkini <= rop) status = 'Perlu Restock';

      const prioritas = status === 'Habis'
        ? 'Kritis'
        : status === 'Menipis'
          ? 'Prioritas Tinggi'
          : status === 'Perlu Restock'
            ? 'Prioritas'
            : 'Aman';

      const jumlahRestock = stokTerkini <= rop ? Math.max(0, targetStok - stokTerkini) : 0;

      return {
        id: p.id,
        product_id: p.id,
        nama: p.nama,
        nama_produk: p.nama,
        sku: p.sku,
        supplier_id: p.supplier_id,
        supplier_nama: sup ? sup.nama : '-',
        stok_awal: p.stok_awal,
        stok_minimum: p.stok_minimum,
        stok_terkini: stokTerkini,
        total_keluar_7_hari: totalOut,
        rata_rata_keluar_harian: avgOut,
        lead_time_hari: leadTime,
        reorder_point: rop,
        target_stok: targetStok,
        jumlah_restock: jumlahRestock,
        status,
        prioritas,
        catatan: totalOut === 0
          ? 'Histori barang keluar 7 hari terakhir belum tersedia; stok saat ini masih di atas ambang batas.'
          : jumlahRestock === 0
            ? `Stok saat ini (${stokTerkini} unit) masih aman di atas titik pesan ulang (${rop} unit).`
            : `Disarankan membeli ${jumlahRestock} unit untuk mencapai target stok.`
      };
    });

    items.sort((a, b) => {
      if (priorityRank[a.prioritas] !== priorityRank[b.prioritas]) {
        return priorityRank[a.prioritas] - priorityRank[b.prioritas];
      }
      return b.jumlah_restock - a.jumlah_restock;
    });

    return items;
  }

  function get(rawPath) {
    const [pathname, queryStr = ''] = String(rawPath || '').split('?');
    const params = new URLSearchParams(queryStr);
    const q = (params.get('q') || '').trim().toLowerCase();

    if (pathname === '/auth/me') {
      return { success: true, data: { user: { ...PREVIEW_USER } } };
    }

    if (pathname === '/suppliers') {
      const items = SUPPLIERS.filter(
        (s) => !q || s.nama.toLowerCase().includes(q) || s.telepon.toLowerCase().includes(q)
      );
      return { success: true, data: { items } };
    }

    const evaluated = evaluateAll();

    if (pathname === '/products') {
      const items = evaluated.filter(
        (p) =>
          !q ||
          p.nama.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.supplier_nama.toLowerCase().includes(q)
      );
      return { success: true, data: { items } };
    }

    if (pathname === '/transactions') {
      const prodMap = new Map(PRODUCTS_RAW.map((p) => [p.id, p]));
      const items = [...TRANSACTIONS_RAW]
        .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
        .map((t) => {
          const prod = prodMap.get(t.product_id);
          return {
            ...t,
            product_nama: prod ? prod.nama : '-',
            product_sku: prod ? prod.sku : '-'
          };
        });
      return { success: true, data: { items } };
    }

    if (pathname === '/dashboard') {
      const lowStockCount = evaluated.filter(
        (p) => p.status === 'Habis' || p.status === 'Menipis'
      ).length;
      const attention = evaluated.filter(
        (p) => p.status === 'Habis' || p.status === 'Menipis' || p.status === 'Perlu Restock'
      );
      return {
        success: true,
        data: {
          summary: {
            total_produk: PRODUCTS_RAW.length,
            stok_menipis_count: lowStockCount,
            total_transaksi: TRANSACTIONS_RAW.length,
            perlu_restock_count: attention.length
          },
          produk_perlu_perhatian: attention
        }
      };
    }

    if (pathname === '/recommendations' || pathname === '/restock-recommendations') {
      return {
        success: true,
        data: {
          items: evaluated,
          keterangan: 'Rekomendasi berbasis aturan dan histori transaksi, bukan model machine learning.'
        }
      };
    }

    throw new Error('Endpoint tidak tersedia pada Mode Preview.');
  }

  global.StockPreview = {
    getPreviewUser() {
      return { ...PREVIEW_USER };
    },
    get
  };
})(window);
