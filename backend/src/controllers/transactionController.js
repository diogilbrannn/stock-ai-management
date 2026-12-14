const transactionService = require('../services/transactionService');

function createTransactionController(store, getNow = () => new Date()) {
  return {
    list(req, res, next) {
      try {
        const items = transactionService.listTransactions(store, {
          product_id: req.query.product_id,
          jenis: req.query.jenis
        });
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
        const item = transactionService.getTransactionById(store, req.params.id);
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
        const result = transactionService.createTransaction(store, req.body || {}, getNow());
        res.status(201).json({
          success: true,
          message: 'Transaksi stok berhasil dicatat.',
          data: {
            item: result.transaction,
            updated_stock: result.updated_stock
          }
        });
      } catch (err) {
        next(err);
      }
    },

    update(req, res, next) {
      try {
        const result = transactionService.updateTransaction(
          store,
          req.params.id,
          req.body || {},
          getNow()
        );
        res.status(200).json({
          success: true,
          message: 'Transaksi stok berhasil diperbarui.',
          data: {
            item: result.transaction,
            updated_stock: result.updated_stock
          }
        });
      } catch (err) {
        next(err);
      }
    },

    remove(req, res, next) {
      try {
        transactionService.deleteTransaction(store, req.params.id);
        res.status(204).end();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createTransactionController };
