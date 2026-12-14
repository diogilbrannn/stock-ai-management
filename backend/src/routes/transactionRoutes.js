const express = require('express');
const { createTransactionController } = require('../controllers/transactionController');
const { requireRoles } = require('../middleware/roleMiddleware');

function createTransactionRoutes(store, authMiddleware, getNow) {
  const router = express.Router();
  const controller = createTransactionController(store, getNow);

  router.use(authMiddleware, requireRoles('Admin Gudang'));
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

module.exports = { createTransactionRoutes };
