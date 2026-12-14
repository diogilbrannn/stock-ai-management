const { AppError } = require('../utils/errors');

function createAuthMiddleware(store, authService) {
  return function authMiddleware(req, _res, next) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      next(new AppError(401, 'Autentikasi diperlukan. Sertakan Bearer Token yang valid.'));
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      next(new AppError(401, 'Token sesi tidak ditemukan.'));
      return;
    }

    const user = authService.authenticateToken(store, token);
    if (!user) {
      next(new AppError(401, 'Sesi tidak valid atau telah berakhir. Silakan login kembali.'));
      return;
    }

    req.authToken = token;
    req.user = user;
    next();
  };
}

module.exports = { createAuthMiddleware };
