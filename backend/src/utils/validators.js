const { AppError } = require('./errors');
const { isValidIsoDate, isFutureDate } = require('./dateUtils');

function requireNonEmptyString(value, fieldLabel) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(400, `${fieldLabel} wajib diisi.`);
  }
  return value.trim();
}

function requireValidEmail(value) {
  const email = requireNonEmptyString(value, 'Email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'Format email tidak valid.');
  }
  return email;
}

function requireIntMin(value, min, fieldLabel) {
  const num = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  if (!Number.isInteger(num) || num < min) {
    throw new AppError(400, `${fieldLabel} harus berupa bilangan bulat minimal ${min}.`);
  }
  return num;
}

function requireValidDateNotFuture(value, now = new Date()) {
  const dateStr = requireNonEmptyString(value, 'Tanggal');
  if (!isValidIsoDate(dateStr)) {
    throw new AppError(400, 'Format tanggal harus YYYY-MM-DD yang valid.');
  }
  if (isFutureDate(dateStr, now)) {
    throw new AppError(400, 'Tanggal transaksi tidak boleh berada di masa depan.');
  }
  return dateStr;
}

module.exports = {
  requireNonEmptyString,
  requireValidEmail,
  requireIntMin,
  requireValidDateNotFuture
};
