const { AppError } = require('../utils/errors');
const { requireNonEmptyString, requireIntMin } = require('../utils/validators');
const { validateStockHistory } = require('./inventoryService');
const { evaluateProductInventory } = require('./restockService');

function enrichProduct(store, product, now = new Date()) {
  const supplier = store.suppliers.find((s) => s.id === product.supplier_id);
  const evaluation = evaluateProductInventory(product, supplier, store.transactions, now);

  return {
    id: product.id,
    nama: product.nama,
    sku: product.sku,
    supplier_id: product.supplier_id,
    supplier_nama: supplier ? supplier.nama : '-',
    stok_awal: product.stok_awal,
    stok_minimum: product.stok_minimum,
    stok_terkini: evaluation.stok_terkini,
    rata_rata_keluar_harian: evaluation.rata_rata_keluar_harian,
    reorder_point: evaluation.reorder_point,
    status: evaluation.status
  };
}

function listProducts(store, searchQuery = '', now = new Date()) {
  const q = String(searchQuery || '').trim().toLowerCase();
  return store.products
    .map((p) => enrichProduct(store, p, now))
    .filter((p) => {
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.supplier_nama.toLowerCase().includes(q)
      );
    });
}

function getProductById(store, id, now = new Date()) {
  const product = store.products.find((p) => p.id === id);
  if (!product) {
    throw new AppError(404, 'Produk tidak ditemukan.');
  }
  return enrichProduct(store, product, now);
}

function createProduct(store, payload, now = new Date()) {
  const nama = requireNonEmptyString(payload.nama, 'Nama produk');
  const sku = requireNonEmptyString(payload.sku, 'SKU').toUpperCase();
  const supplierId = requireNonEmptyString(payload.supplier_id, 'Supplier');
  const stokAwal = requireIntMin(payload.stok_awal, 0, 'Stok awal');
  const stokMinimum = requireIntMin(payload.stok_minimum, 0, 'Stok minimum');

  if (!store.suppliers.some((s) => s.id === supplierId)) {
    throw new AppError(400, 'Supplier yang dipilih tidak ditemukan.');
  }

  if (store.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase())) {
    throw new AppError(409, `SKU "${sku}" sudah terdaftar pada produk lain.`);
  }

  const product = {
    id: store.nextId('prod', store.products),
    nama,
    sku,
    supplier_id: supplierId,
    stok_awal: stokAwal,
    stok_minimum: stokMinimum
  };

  store.products.push(product);
  return enrichProduct(store, product, now);
}

function updateProduct(store, id, payload, now = new Date()) {
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Produk tidak ditemukan.');
  }

  const current = store.products[idx];
  const nama = payload.nama !== undefined
    ? requireNonEmptyString(payload.nama, 'Nama produk')
    : current.nama;
  const sku = payload.sku !== undefined
    ? requireNonEmptyString(payload.sku, 'SKU').toUpperCase()
    : current.sku;
  const supplierId = payload.supplier_id !== undefined
    ? requireNonEmptyString(payload.supplier_id, 'Supplier')
    : current.supplier_id;
  const stokAwal = payload.stok_awal !== undefined
    ? requireIntMin(payload.stok_awal, 0, 'Stok awal')
    : current.stok_awal;
  const stokMinimum = payload.stok_minimum !== undefined
    ? requireIntMin(payload.stok_minimum, 0, 'Stok minimum')
    : current.stok_minimum;

  if (!store.suppliers.some((s) => s.id === supplierId)) {
    throw new AppError(400, 'Supplier yang dipilih tidak ditemukan.');
  }

  if (store.products.some((p) => p.id !== id && p.sku.toLowerCase() === sku.toLowerCase())) {
    throw new AppError(409, `SKU "${sku}" sudah digunakan oleh produk lain.`);
  }

  const productTransactions = store.transactions.filter((t) => t.product_id === id);
  const check = validateStockHistory(stokAwal, productTransactions);
  if (!check.valid) {
    throw new AppError(
      400,
      `Perubahan stok awal ditolak: ${check.message}`
    );
  }

  const updated = {
    id,
    nama,
    sku,
    supplier_id: supplierId,
    stok_awal: stokAwal,
    stok_minimum: stokMinimum
  };

  store.products[idx] = updated;
  return enrichProduct(store, updated, now);
}

function deleteProduct(store, id) {
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Produk tidak ditemukan.');
  }

  const trxCount = store.transactions.filter((t) => t.product_id === id).length;
  if (trxCount > 0) {
    throw new AppError(
      409,
      `Produk tidak dapat dihapus karena masih memiliki ${trxCount} riwayat transaksi stok.`
    );
  }

  store.products.splice(idx, 1);
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
