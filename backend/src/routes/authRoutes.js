const express = require('express');
const { createAuthController } = require('../controllers/authController');

function createAuthRoutes(store, authMiddleware) {
  const router = express.Router();
  const controller = createAuthController(store);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', authMiddleware, controller.logout);
  router.get('/me', authMiddleware, controller.me);

  return router;
}

module.exports = { createAuthRoutes };
