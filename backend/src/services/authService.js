const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const config = require('../config');
const { AppError } = require('../utils/errors');
const { requireNonEmptyString, requireValidEmail } = require('../utils/validators');

function sanitizeUser(user) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role
  };
}

function registerUser(store, payload) {
  const nama = requireNonEmptyString(payload.nama, 'Nama lengkap');
  const email = requireValidEmail(payload.email);
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (password.length < 8) {
    throw new AppError(400, 'Password minimal 8 karakter.');
  }

  const duplicate = store.users.some((u) => u.email.toLowerCase() === email);
  if (duplicate) {
    throw new AppError(409, 'Email sudah terdaftar.');
  }

  // Keamanan prototipe: pendaftaran publik selalu ditetapkan sebagai Pemilik Toko
  const newUser = {
    id: store.nextId('usr', store.users),
    nama,
    email,
    password_hash: bcrypt.hashSync(password, 10),
    role: 'Pemilik Toko'
  };

  store.users.push(newUser);
  return sanitizeUser(newUser);
}

function loginUser(store, payload) {
  const email = requireValidEmail(payload.email);
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!password) {
    throw new AppError(400, 'Password wajib diisi.');
  }

  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    throw new AppError(401, 'Email atau password salah.');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + config.tokenTtlMs;

  store.sessions.set(token, {
    userId: user.id,
    role: user.role,
    expiresAt
  });

  return {
    token,
    expires_at: new Date(expiresAt).toISOString(),
    user: sanitizeUser(user)
  };
}

function logoutSession(store, token) {
  if (token) {
    store.sessions.delete(token);
  }
}

function authenticateToken(store, token) {
  const session = store.sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    store.sessions.delete(token);
    return null;
  }

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    store.sessions.delete(token);
    return null;
  }

  return sanitizeUser(user);
}

module.exports = {
  sanitizeUser,
  registerUser,
  loginUser,
  logoutSession,
  authenticateToken
};
