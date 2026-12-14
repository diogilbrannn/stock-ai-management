const authService = require('../services/authService');

function createAuthController(store) {
  return {
    register(req, res, next) {
      try {
        const user = authService.registerUser(store, req.body || {});
        res.status(201).json({
          success: true,
          message: 'Registrasi berhasil. Silakan masuk menggunakan akun Anda.',
          data: { user }
        });
      } catch (err) {
        next(err);
      }
    },

    login(req, res, next) {
      try {
        const result = authService.loginUser(store, req.body || {});
        res.status(200).json({
          success: true,
          message: 'Login berhasil.',
          data: result
        });
      } catch (err) {
        next(err);
      }
    },

    logout(req, res, next) {
      try {
        authService.logoutSession(store, req.authToken);
        res.status(200).json({
          success: true,
          message: 'Logout berhasil.'
        });
      } catch (err) {
        next(err);
      }
    },

    me(req, res) {
      res.status(200).json({
        success: true,
        data: { user: req.user }
      });
    }
  };
}

module.exports = { createAuthController };
