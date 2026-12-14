const test = require('node:test');
const assert = require('node:assert/strict');
const { createStore } = require('../src/data/store');
const { loadConfig } = require('../src/config');
const { isValidIsoDate, isFutureDate, isWithinLastNDays } = require('../src/utils/dateUtils');
const { calculateCurrentStock, validateStockHistory } = require('../src/services/inventoryService');
const {
  calculateTargetStock,
  determineStockStatus,
  evaluateProductInventory
} = require('../src/services/restockService');

test('Date utilities validate calendar dates, future dates, and 7-day inclusive window', () => {
  const fixedNow = new Date(2026, 10, 17, 12, 0, 0); // 2026-11-17
  assert.equal(isValidIsoDate('2026-11-17'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('17-11-2026'), false);

  assert.equal(isFutureDate('2026-11-18', fixedNow), true);
  assert.equal(isFutureDate('2026-11-17', fixedNow), false);

  assert.equal(isWithinLastNDays('2026-11-17', 7, fixedNow), true);
  assert.equal(isWithinLastNDays('2026-11-11', 7, fixedNow), true);
  assert.equal(isWithinLastNDays('2026-11-10', 7, fixedNow), false);
});

test('Inventory calculation & chronological balance validation', () => {
  const product = { id: 'p1', stok_awal: 30, stok_minimum: 10 };
  const validTrx = [
    { id: 't1', product_id: 'p1', jenis: 'IN', jumlah: 10, tanggal: '2026-11-11' },
    { id: 't2', product_id: 'p1', jenis: 'OUT', jumlah: 28, tanggal: '2026-11-12' }
  ];
  assert.equal(calculateCurrentStock(product, validTrx), 12);
  assert.equal(validateStockHistory(30, validTrx).valid, true);

  // OUT on earlier date exceeding balance at that date must fail
  const invalidHistory = [
    { id: 't1', product_id: 'p1', jenis: 'OUT', jumlah: 35, tanggal: '2026-11-11' },
    { id: 't2', product_id: 'p1', jenis: 'IN', jumlah: 50, tanggal: '2026-11-15' }
  ];
  const check = validateStockHistory(30, invalidHistory);
  assert.equal(check.valid, false);
});

test('Mandatory Restock AI calculation: Beras 5 kg produces 20 units (ROP 22, Target 32)', () => {
  const fixedNow = new Date(2026, 10, 17, 12, 0, 0);
  const store = createStore(fixedNow);
  const beras = store.products.find((p) => p.nama === 'Beras 5 kg');
  const supplier = store.suppliers.find((s) => s.id === beras.supplier_id);

  assert.equal(calculateTargetStock(22, 10), 32);
  const result = evaluateProductInventory(beras, supplier, store.transactions, fixedNow);

  assert.equal(result.stok_terkini, 12);
  assert.equal(result.stok_minimum, 10);
  assert.equal(result.rata_rata_keluar_harian, 4);
  assert.equal(result.lead_time_hari, 3);
  assert.equal(result.reorder_point, 22);
  assert.equal(result.target_stok, 32);
  assert.equal(result.jumlah_restock, 20);
  assert.equal(result.status, 'Perlu Restock');
  assert.equal(result.prioritas, 'Prioritas');
});

test('Stock status rules handle Habis, Menipis, Perlu Restock, Aman consistently', () => {
  assert.equal(determineStockStatus(0, 10, 22), 'Habis');
  assert.equal(determineStockStatus(10, 10, 22), 'Menipis');
  assert.equal(determineStockStatus(12, 10, 22), 'Perlu Restock');
  assert.equal(determineStockStatus(22, 10, 22), 'Perlu Restock');
  assert.equal(determineStockStatus(23, 10, 22), 'Aman');
});

test('Backend config loader validates environment variables and supports overrides', () => {
  const defaultCfg = loadConfig({});
  assert.equal(defaultCfg.nodeEnv, 'development');
  assert.equal(defaultCfg.port, 3000);
  assert.deepEqual(defaultCfg.corsOrigins, ['http://localhost:8080', 'http://127.0.0.1:8080']);

  const customCfg = loadConfig({
    NODE_ENV: 'production',
    PORT: '4100',
    FRONTEND_ORIGIN: 'https://stock-ai-management.vercel.app, http://localhost:8085',
    TOKEN_TTL_MS: '120000',
    JSON_BODY_LIMIT: '256kb'
  });
  assert.equal(customCfg.nodeEnv, 'production');
  assert.equal(customCfg.port, 4100);
  assert.deepEqual(customCfg.corsOrigins, [
    'https://stock-ai-management.vercel.app',
    'http://localhost:8085'
  ]);
  assert.equal(customCfg.tokenTtlMs, 120000);
  assert.equal(customCfg.jsonBodyLimit, '256kb');

  assert.throws(() => loadConfig({ PORT: 'abc' }), /PORT/);
  assert.throws(() => loadConfig({ PORT: '70000' }), /PORT/);
  assert.throws(() => loadConfig({ NODE_ENV: 'invalid_env' }), /NODE_ENV/);
  assert.throws(() => loadConfig({ TOKEN_TTL_MS: '1000' }), /TOKEN_TTL_MS/);
});
