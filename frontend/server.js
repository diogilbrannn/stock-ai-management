const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {
  loadEnvFile,
  buildPublicAppConfig,
  renderEnvJs
} = require('./scripts/generate-env');

const ROOT = path.resolve(__dirname);

loadEnvFile(path.join(ROOT, '.env'), process.env);
loadEnvFile(path.resolve(ROOT, '..', '.env'), process.env);

const rawPort = process.env.FRONTEND_PORT || process.env.PORT || '8080';
const PORT = Number(rawPort);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`Konfigurasi FRONTEND_PORT tidak valid ("${rawPort}"). Harus bilangan bulat 1–65535.`);
}

const HOST = String(process.env.FRONTEND_HOST || '0.0.0.0').trim();
if (!HOST) {
  throw new Error('Konfigurasi FRONTEND_HOST tidak boleh kosong.');
}

const hasRuntimeApiOverride =
  process.env.PUBLIC_API_BASE_URL !== undefined ||
  process.env.API_BASE_URL !== undefined ||
  process.env.PUBLIC_ENABLE_STATIC_PREVIEW !== undefined ||
  process.env.PUBLIC_APP_ENV !== undefined;

const runtimeEnvJs = hasRuntimeApiOverride
  ? renderEnvJs(buildPublicAppConfig(process.env))
  : null;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (runtimeEnvJs && urlPath === '/js/env.js') {
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    });
    res.end(runtimeEnvJs);
    return;
  }

  let relativePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (!path.extname(relativePath) && !relativePath.endsWith('/')) {
    const htmlCandidate = path.resolve(ROOT, `${relativePath}.html`);
    if (htmlCandidate.startsWith(ROOT) && fs.existsSync(htmlCandidate)) {
      relativePath = `${relativePath}.html`;
    }
  }

  const fullPath = path.resolve(ROOT, relativePath);
  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== path.join(ROOT, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Halaman tidak ditemukan');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  const modeLabel = hasRuntimeApiOverride ? 'configured-env' : 'default';
  console.log(`Stock AI Management Frontend (${modeLabel}) running on http://localhost:${PORT}`);
});
