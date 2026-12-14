const supplierService = require('../services/supplierService');

function createSupplierController(store) {
  return {
    list(req, res, next) {
      try {
        const items = supplierService.listSuppliers(store, req.query.q || '');
        res.status(200).json({
          success: true,
          data: { items }
        });
      } catch (err) {
        next(err);
      }
    },

    getById(req, res, next) {
      try {
        const item = supplierService.getSupplierById(store, req.params.id);
        res.status(200).json({
          success: true,
          data: { item }
        });
      } catch (err) {
        next(err);
      }
    },

    create(req, res, next) {
      try {
        const item = supplierService.createSupplier(store, req.body || {});
        res.status(201).json({
          success: true,
          message: 'Supplier berhasil ditambahkan.',
          data: { item }
        });
      } catch (err) {
        next(err);
      }
    },

    update(req, res, next) {
      try {
        const item = supplierService.updateSupplier(store, req.params.id, req.body || {});
        res.status(200).json({
          success: true,
          message: 'Supplier berhasil diperbarui.',
          data: { item }
        });
      } catch (err) {
        next(err);
      }
    },

    remove(req, res, next) {
      try {
        supplierService.deleteSupplier(store, req.params.id);
        res.status(204).end();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createSupplierController };
