const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const ALLOWED_NODE_ENVS = new Set(['development', 'production', 'test']);

function loadEnvFiles() {
  const candidates = [
    path.resolve(__dirname, '..', '.env'),
    path.resolve(__dirname, '..', '..', '.env')
  ];

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }
}

function parseIntEnv(rawValue, fallback, label, { min, max }) {
  if (rawValue === undefined || String(rawValue).trim() === '') {
    return fallback;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num < min || (max !== undefined && num > max)) {
    const rangeText = max !== undefined ? `${min}–${max}` : `>= ${min}`;
    throw new Error(`Konfigurasi ${label} tidak valid ("${rawValue}"). Harus bilangan bulat (${rangeText}).`);
  }
  return num;
}

function loadConfig(env = process.env) {
  const nodeEnv = String(env.NODE_ENV || 'development').trim().toLowerCase();
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    throw new Error(
      `Konfigurasi NODE_ENV tidak valid ("${env.NODE_ENV}"). Gunakan development, production, atau test.`
    );
  }

  const port = parseIntEnv(env.PORT, 3000, 'PORT', { min: 1, max: 65535 });
  const host = String(env.HOST || '0.0.0.0').trim();
  if (!host) {
    throw new Error('Konfigurasi HOST tidak boleh kosong.');
  }

  const rawCors = env.CORS_ORIGIN !== undefined
    ? env.CORS_ORIGIN
    : env.FRONTEND_ORIGIN !== undefined
      ? env.FRONTEND_ORIGIN
      : 'http://localhost:8080,http://127.0.0.1:8080';

  const corsOrigins = String(rawCors)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (corsOrigins.length === 0) {
    throw new Error('Konfigurasi CORS_ORIGIN / FRONTEND_ORIGIN harus berisi minimal satu origin.');
  }

  const tokenTtlMs = parseIntEnv(env.TOKEN_TTL_MS, 8 * 60 * 60 * 1000, 'TOKEN_TTL_MS', {
    min: 60 * 1000
  });

  const jsonBodyLimit = String(env.JSON_BODY_LIMIT || '100kb').trim();
  if (!jsonBodyLimit) {
    throw new Error('Konfigurasi JSON_BODY_LIMIT tidak boleh kosong.');
  }

  return {
    nodeEnv,
    port,
    host,
    corsOrigins,
    tokenTtlMs,
    jsonBodyLimit
  };
}

loadEnvFiles();
const initialConfig = loadConfig(process.env);

module.exports = {
  ...initialConfig,
  loadConfig,
  loadEnvFiles
};
