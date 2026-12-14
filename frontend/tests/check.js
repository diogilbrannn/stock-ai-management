const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const {
  validatePublicApiUrl,
  buildPublicAppConfig,
  renderEnvJs
} = require('../scripts/generate-env');

const FRONTEND_ROOT = path.resolve(__dirname, '..');

function evalFrontendConfig(locationObj, customEnvScript = null) {
  const sandbox = {
    window: { location: locationObj },
    document: { querySelector: () => null },
    URLSearchParams
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);

  const envCode = customEnvScript || fs.readFileSync(path.join(FRONTEND_ROOT, 'js', 'env.js'), 'utf8');
  const cfgCode = fs.readFileSync(path.join(FRONTEND_ROOT, 'js', 'config.js'), 'utf8');
  vm.runInContext(envCode, sandbox);
  vm.runInContext(cfgCode, sandbox);
  return sandbox.window.STOCK_AI_CONFIG;
}

test('All frontend HTML pages and local asset references are valid', () => {
  const expectedPages = [
    'index.html',
    'login.html',
    'register.html',
    'dashboard.html',
    'products.html',
    'suppliers.html',
    'transactions.html',
    'recommendations.html',
    'team.html'
  ];

  for (const page of expectedPages) {
    assert.equal(fs.existsSync(path.join(FRONTEND_ROOT, page)), true, `Missing ${page}`);
  }

  const brokenLinks = [];
  for (const page of expectedPages) {
    const html = fs.readFileSync(path.join(FRONTEND_ROOT, page), 'utf8');
    const matches = [...html.matchAll(/(?:href|src)="([^"]+)"/g)];
    for (const m of matches) {
      const ref = m[1];
      if (ref.startsWith('http') || ref.startsWith('#')) continue;
      const cleanRef = ref.split('?')[0].split('#')[0];
      if (!fs.existsSync(path.join(FRONTEND_ROOT, cleanRef))) {
        brokenLinks.push(`${page} -> ${ref}`);
      }
    }
  }
  assert.deepEqual(brokenLinks, []);
});

test('Vercel deployment configuration remains protected and valid', () => {
  const vercelRaw = fs.readFileSync(path.join(FRONTEND_ROOT, 'vercel.json'), 'utf8');
  const vercelCfg = JSON.parse(vercelRaw);
  assert.equal(vercelCfg.framework, null);
  assert.equal(vercelCfg.buildCommand, '');
  assert.equal(vercelCfg.installCommand, '');
  assert.equal(vercelCfg.outputDirectory, '.');
});

test('Frontend config separates local, public-api, and static preview modes without localhost leaks', () => {
  const localDefault = evalFrontendConfig({
    protocol: 'http:',
    hostname: 'localhost',
    port: '8080',
    search: ''
  });
  assert.equal(localDefault.MODE, 'local');
  assert.equal(localDefault.IS_PREVIEW, false);
  assert.equal(localDefault.API_BASE_URL, 'http://localhost:3000/api');

  const localAltPort = evalFrontendConfig({
    protocol: 'http:',
    hostname: 'localhost',
    port: '8085',
    search: ''
  });
  assert.equal(localAltPort.MODE, 'local');
  assert.equal(localAltPort.API_BASE_URL, 'http://localhost:3000/api');

  const vercelPreview = evalFrontendConfig({
    protocol: 'https:',
    hostname: 'stock-ai-management.vercel.app',
    port: '',
    search: ''
  });
  assert.equal(vercelPreview.MODE, 'preview');
  assert.equal(vercelPreview.IS_PREVIEW, true);
  assert.equal(vercelPreview.API_BASE_URL, '');
  assert.equal(vercelPreview.API_BASE_URL.includes('localhost'), false);

  const customEnvScript = renderEnvJs(
    buildPublicAppConfig({
      PUBLIC_API_BASE_URL: 'https://api.stockai.example.com/api/',
      PUBLIC_ENABLE_STATIC_PREVIEW: 'true',
      PUBLIC_APP_ENV: 'production'
    })
  );
  const publicApi = evalFrontendConfig(
    {
      protocol: 'https:',
      hostname: 'stock-ai-management.vercel.app',
      port: '',
      search: ''
    },
    customEnvScript
  );
  assert.equal(publicApi.MODE, 'public-api');
  assert.equal(publicApi.IS_PREVIEW, false);
  assert.equal(publicApi.API_BASE_URL, 'https://api.stockai.example.com/api');
  assert.equal(publicApi.APP_ENV, 'production');
});

test('Public env generator validates URLs and writes clean config without secrets', () => {
  assert.equal(validatePublicApiUrl('https://api.example.com/api/'), 'https://api.example.com/api');
  assert.equal(validatePublicApiUrl('/api/'), '/api');
  assert.throws(() => validatePublicApiUrl('ftp://invalid.example.com'), /PUBLIC_API_BASE_URL/);

  const tmpOut = path.join(os.tmpdir(), `stock-ai-env-${Date.now()}.js`);
  try {
    execFileSync(
      process.execPath,
      [path.join(FRONTEND_ROOT, 'scripts', 'generate-env.js'), '--output', tmpOut],
      {
        env: {
          ...process.env,
          PUBLIC_API_BASE_URL: 'http://localhost:3105/api',
          PUBLIC_APP_ENV: 'test',
          AWS_SECRET_ACCESS_KEY: 'should-never-appear'
        }
      }
    );
    const written = fs.readFileSync(tmpOut, 'utf8');
    assert.equal(written.includes('http://localhost:3105/api'), true);
    assert.equal(written.includes('should-never-appear'), false);
    assert.equal(written.includes('AWS_SECRET_ACCESS_KEY'), false);
  } finally {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
});
