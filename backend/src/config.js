require('dotenv').config();

const rawCors = process.env.CORS_ORIGIN || 'http://localhost:8080,http://127.0.0.1:8080';
const corsOrigins = rawCors
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  corsOrigins,
  tokenTtlMs: Number(process.env.TOKEN_TTL_MS) || 8 * 60 * 60 * 1000,
  jsonBodyLimit: '100kb'
};
