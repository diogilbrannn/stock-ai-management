const { AppError } = require('../utils/errors');

function requireRoles(...allowedRoles) {
  return function roleMiddleware(req, _res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'Akses ditolak. Fitur ini hanya tersedia untuk Admin Gudang.'));
      return;
    }
    next();
  };
}

module.exports = { requireRoles };
