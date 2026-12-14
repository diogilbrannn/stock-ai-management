const express = require('express');
const { createSupplierController } = require('../controllers/supplierController');
const { requireRoles } = require('../middleware/roleMiddleware');

function createSupplierRoutes(store, authMiddleware) {
  const router = express.Router();
  const controller = createSupplierController(store);

  router.use(authMiddleware, requireRoles('Admin Gudang'));
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

module.exports = { createSupplierRoutes };
