const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`
  });
}

function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      message: 'Format JSON pada request body tidak valid.'
    });
    return;
  }

  if (err && err.type === 'entity.too.large') {
    res.status(413).json({
      success: false,
      message: 'Ukuran request melebihi batas yang diizinkan.'
    });
    return;
  }

  if (err instanceof AppError) {
    const body = {
      success: false,
      message: err.message
    };
    if (err.details) {
      body.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server.'
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
