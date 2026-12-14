const { AppError } = require('../utils/errors');
const {
  requireNonEmptyString,
  requireIntMin,
  requireValidDateNotFuture
} = require('../utils/validators');
const { calculateCurrentStock, validateStockHistory } = require('./inventoryService');

function enrichTransaction(store, trx) {
  const product = store.products.find((p) => p.id === trx.product_id);
  return {
    ...trx,
    product_nama: product ? product.nama : '-',
    product_sku: product ? product.sku : '-'
  };
}

function listTransactions(store, filters = {}) {
  const productId = filters.product_id ? String(filters.product_id).trim() : '';
  const jenis = filters.jenis ? String(filters.jenis).trim().toUpperCase() : '';

  return [...store.transactions]
    .filter((t) => {
      if (productId && t.product_id !== productId) return false;
      if (jenis && t.jenis !== jenis) return false;
      return true;
    })
    .sort((a, b) => {
      const dateCmp = String(b.tanggal).localeCompare(String(a.tanggal));
      if (dateCmp !== 0) return dateCmp;
      return String(b.id).localeCompare(String(a.id));
    })
    .map((t) => enrichTransaction(store, t));
}

function getTransactionById(store, id) {
  const trx = store.transactions.find((t) => t.id === id);
  if (!trx) {
    throw new AppError(404, 'Transaksi tidak ditemukan.');
  }
  return enrichTransaction(store, trx);
}

function requireValidJenis(value) {
  const jenis = requireNonEmptyString(value, 'Jenis transaksi').toUpperCase();
  if (jenis !== 'IN' && jenis !== 'OUT') {
    throw new AppError(400, 'Jenis transaksi harus IN atau OUT.');
  }
  return jenis;
}

function createTransaction(store, payload, now = new Date()) {
  const productId = requireNonEmptyString(payload.product_id, 'Produk');
  const jenis = requireValidJenis(payload.jenis);
  const jumlah = requireIntMin(payload.jumlah, 1, 'Jumlah');
  const tanggal = requireValidDateNotFuture(payload.tanggal, now);

  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    throw new AppError(404, 'Produk tidak ditemukan.');
  }

  const newTrx = {
    id: store.nextId('trx', store.transactions),
    product_id: productId,
    jenis,
    jumlah,
    tanggal
  };

  const candidateTrxList = store.transactions
    .filter((t) => t.product_id === productId)
    .concat(newTrx);

  const check = validateStockHistory(product.stok_awal, candidateTrxList);
  if (!check.valid) {
    throw new AppError(
      400,
      `Transaksi ditolak karena stok ${product.nama} tidak mencukupi (${check.message})`
    );
  }

  store.transactions.push(newTrx);
  return {
    transaction: enrichTransaction(store, newTrx),
    updated_stock: calculateCurrentStock(product, store.transactions)
  };
}

function updateTransaction(store, id, payload, now = new Date()) {
  const idx = store.transactions.findIndex((t) => t.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Transaksi tidak ditemukan.');
  }

  const current = store.transactions[idx];
  const nextProductId = payload.product_id !== undefined
    ? requireNonEmptyString(payload.product_id, 'Produk')
    : current.product_id;
  const nextJenis = payload.jenis !== undefined
    ? requireValidJenis(payload.jenis)
    : current.jenis;
  const nextJumlah = payload.jumlah !== undefined
    ? requireIntMin(payload.jumlah, 1, 'Jumlah')
    : current.jumlah;
  const nextTanggal = payload.tanggal !== undefined
    ? requireValidDateNotFuture(payload.tanggal, now)
    : current.tanggal;

  const nextProduct = store.products.find((p) => p.id === nextProductId);
  if (!nextProduct) {
    throw new AppError(404, 'Produk tujuan tidak ditemukan.');
  }

  const updatedTrx = {
    id,
    product_id: nextProductId,
    jenis: nextJenis,
    jumlah: nextJumlah,
    tanggal: nextTanggal
  };

  const candidateAll = store.transactions.map((t, i) => (i === idx ? updatedTrx : t));
  const affectedProductIds = Array.from(new Set([current.product_id, nextProductId]));

  for (const pid of affectedProductIds) {
    const prod = store.products.find((p) => p.id === pid);
    if (!prod) continue;
    const prodTrx = candidateAll.filter((t) => t.product_id === pid);
    const check = validateStockHistory(prod.stok_awal, prodTrx);
    if (!check.valid) {
      throw new AppError(
        400,
        `Perubahan transaksi ditolak untuk ${prod.nama}: ${check.message}`
      );
    }
  }

  store.transactions[idx] = updatedTrx;
  return {
    transaction: enrichTransaction(store, updatedTrx),
    updated_stock: calculateCurrentStock(nextProduct, store.transactions)
  };
}

function deleteTransaction(store, id) {
  const idx = store.transactions.findIndex((t) => t.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Transaksi tidak ditemukan.');
  }

  const target = store.transactions[idx];
  const product = store.products.find((p) => p.id === target.product_id);

  if (product) {
    const remainingTrx = store.transactions.filter((t, i) => i !== idx && t.product_id === product.id);
    const check = validateStockHistory(product.stok_awal, remainingTrx);
    if (!check.valid) {
      throw new AppError(
        400,
        `Transaksi tidak dapat dihapus karena menyebabkan stok ${product.nama} negatif (${check.message})`
      );
    }
  }

  store.transactions.splice(idx, 1);
}

module.exports = {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
