const express = require('express');
const { createProductController } = require('../controllers/productController');
const { requireRoles } = require('../middleware/roleMiddleware');

function createProductRoutes(store, authMiddleware, getNow) {
  const router = express.Router();
  const controller = createProductController(store, getNow);

  router.use(authMiddleware, requireRoles('Admin Gudang'));
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

module.exports = { createProductRoutes };
