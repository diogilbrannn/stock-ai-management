const { AppError } = require('../utils/errors');
const { requireNonEmptyString, requireIntMin } = require('../utils/validators');

function listSuppliers(store, searchQuery = '') {
  const q = String(searchQuery || '').trim().toLowerCase();
  return store.suppliers
    .filter((s) => {
      if (!q) return true;
      return s.nama.toLowerCase().includes(q) || s.telepon.toLowerCase().includes(q);
    })
    .map((s) => ({ ...s }));
}

function getSupplierById(store, id) {
  const supplier = store.suppliers.find((s) => s.id === id);
  if (!supplier) {
    throw new AppError(404, 'Supplier tidak ditemukan.');
  }
  return { ...supplier };
}

function createSupplier(store, payload) {
  const nama = requireNonEmptyString(payload.nama, 'Nama supplier');
  const telepon = requireNonEmptyString(payload.telepon, 'Nomor telepon');
  const leadTime = requireIntMin(payload.lead_time_hari, 1, 'Lead time (hari)');

  const supplier = {
    id: store.nextId('sup', store.suppliers),
    nama,
    telepon,
    lead_time_hari: leadTime
  };

  store.suppliers.push(supplier);
  return { ...supplier };
}

function updateSupplier(store, id, payload) {
  const idx = store.suppliers.findIndex((s) => s.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Supplier tidak ditemukan.');
  }

  const current = store.suppliers[idx];
  const nama = payload.nama !== undefined
    ? requireNonEmptyString(payload.nama, 'Nama supplier')
    : current.nama;
  const telepon = payload.telepon !== undefined
    ? requireNonEmptyString(payload.telepon, 'Nomor telepon')
    : current.telepon;
  const leadTime = payload.lead_time_hari !== undefined
    ? requireIntMin(payload.lead_time_hari, 1, 'Lead time (hari)')
    : current.lead_time_hari;

  const updated = {
    id,
    nama,
    telepon,
    lead_time_hari: leadTime
  };

  store.suppliers[idx] = updated;
  return { ...updated };
}

function deleteSupplier(store, id) {
  const idx = store.suppliers.findIndex((s) => s.id === id);
  if (idx === -1) {
    throw new AppError(404, 'Supplier tidak ditemukan.');
  }

  const referencedProducts = store.products.filter((p) => p.supplier_id === id);
  if (referencedProducts.length > 0) {
    const names = referencedProducts.map((p) => p.nama).join(', ');
    throw new AppError(
      409,
      `Supplier tidak dapat dihapus karena masih digunakan oleh ${referencedProducts.length} produk (${names}).`
    );
  }

  store.suppliers.splice(idx, 1);
}

module.exports = {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier
};
