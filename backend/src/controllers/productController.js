const productService = require('../services/productService');

function createProductController(store, getNow = () => new Date()) {
  return {
    list(req, res, next) {
      try {
        const items = productService.listProducts(store, req.query.q || '', getNow());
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
        const item = productService.getProductById(store, req.params.id, getNow());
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
        const item = productService.createProduct(store, req.body || {}, getNow());
        res.status(201).json({
          success: true,
          message: 'Produk berhasil ditambahkan.',
          data: { item }
        });
      } catch (err) {
        next(err);
      }
    },

    update(req, res, next) {
      try {
        const item = productService.updateProduct(store, req.params.id, req.body || {}, getNow());
        res.status(200).json({
          success: true,
          message: 'Produk berhasil diperbarui.',
          data: { item }
        });
      } catch (err) {
        next(err);
      }
    },

    remove(req, res, next) {
      try {
        productService.deleteProduct(store, req.params.id);
        res.status(204).end();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createProductController };
