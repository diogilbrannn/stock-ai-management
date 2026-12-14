const fs = require('node:fs');
const path = require('node:path');

function loadEnvFile(filePath, targetEnv) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (targetEnv[key] === undefined) {
      targetEnv[key] = val;
    }
  }
}

function validatePublicApiUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed.replace(/\/+$/, '') || '/';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Protokol harus http: atau https:');
    }
    return trimmed.replace(/\/+$/, '');
  } catch (err) {
    throw new Error(`PUBLIC_API_BASE_URL tidak valid ("${trimmed}"): ${err.message}`);
  }
}

function buildPublicAppConfig(env = process.env) {
  const rawApiUrl = env.PUBLIC_API_BASE_URL !== undefined
    ? env.PUBLIC_API_BASE_URL
    : env.API_BASE_URL || '';

  const apiBaseUrl = validatePublicApiUrl(rawApiUrl);
  const rawPreview = String(env.PUBLIC_ENABLE_STATIC_PREVIEW ?? 'true').trim().toLowerCase();
  if (rawPreview !== 'true' && rawPreview !== 'false') {
    throw new Error(
      `Konfigurasi PUBLIC_ENABLE_STATIC_PREVIEW tidak valid ("${rawPreview}"). Gunakan true atau false.`
    );
  }

  const appEnv = String(env.PUBLIC_APP_ENV || env.NODE_ENV || 'static').trim() || 'static';

  return {
    API_BASE_URL: apiBaseUrl,
    ENABLE_STATIC_PREVIEW: rawPreview === 'true',
    APP_ENV: appEnv
  };
}

function renderEnvJs(publicConfig) {
  const serialized = JSON.stringify(publicConfig, null, 2)
    .split('\n')
    .map((line, idx) => (idx === 0 ? line : `  ${line}`))
    .join('\n');

  return `(function initEnv(global) {\n  // File konfigurasi publik hasil generate (tidak berisi secret/kredensial).\n  global.APP_CONFIG = ${serialized};\n})(window);\n`;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  let outputPath = path.resolve(__dirname, '..', 'js', 'env.js');
  const outIdx = args.indexOf('--output');
  if (outIdx !== -1) {
    if (!args[outIdx + 1]) {
      console.error('Argumen --output membutuhkan path tujuan.');
      process.exit(1);
    }
    outputPath = path.resolve(args[outIdx + 1]);
  }

  const mergedEnv = { ...process.env };
  loadEnvFile(path.resolve(__dirname, '..', '.env'), mergedEnv);
  loadEnvFile(path.resolve(__dirname, '..', '..', '.env'), mergedEnv);

  const publicConfig = buildPublicAppConfig(mergedEnv);
  const content = renderEnvJs(publicConfig);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, content, 'utf8');
  console.log(`Generated frontend config at ${outputPath} (APP_ENV=${publicConfig.APP_ENV})`);
}

module.exports = {
  loadEnvFile,
  validatePublicApiUrl,
  buildPublicAppConfig,
  renderEnvJs
};
