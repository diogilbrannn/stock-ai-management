const express = require('express');
const { createDashboardController } = require('../controllers/dashboardController');
const { requireRoles } = require('../middleware/roleMiddleware');

function createDashboardRoutes(store, authMiddleware, getNow) {
  const router = express.Router();
  const controller = createDashboardController(store, getNow);

  const allowBothRoles = requireRoles('Admin Gudang', 'Pemilik Toko');

  router.get('/dashboard', authMiddleware, allowBothRoles, controller.dashboard);
  router.get('/recommendations', authMiddleware, allowBothRoles, controller.recommendations);
  router.get('/restock-recommendations', authMiddleware, allowBothRoles, controller.recommendations);

  return router;
}

module.exports = { createDashboardRoutes };
