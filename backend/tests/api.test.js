const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { getTodayIso, getOffsetDateIso } = require('../src/utils/dateUtils');

async function startServer(fixedNow = new Date()) {
  const { app } = createApp({
    getNow: () => fixedNow,
    corsOrigins: ['http://localhost:8080']
  });
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r))
      });
    });
  });
}

async function loginAs(baseUrl, email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const json = await res.json();
  return { status: res.status, json };
}

test('TC1-TC6 & TC21: Auth, Register, Logout invalidation, and RBAC enforcement', async () => {
  const srv = await startServer();
  try {
    // Health check & CORS OPTIONS
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.data.storage, 'in-memory');

    // TC5: Protected route rejects missing token
    const noAuthRes = await fetch(`${srv.baseUrl}/api/dashboard`);
    assert.equal(noAuthRes.status, 401);

    // TC2: Wrong password rejected
    const badLogin = await loginAs(srv.baseUrl, 'admin@stockai.demo', 'salahpassword');
    assert.equal(badLogin.status, 401);

    // TC1: Valid login succeeds and excludes password_hash
    const adminLogin = await loginAs(srv.baseUrl, 'admin@stockai.demo', 'admin123');
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.json.data.token);
    assert.equal(adminLogin.json.data.user.role, 'Admin Gudang');
    assert.equal(adminLogin.json.data.user.password_hash, undefined);

    // TC3: Register succeeds & ignores attempted role escalation
    const regRes = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Budi Pemilik',
        email: 'budi@toko.id',
        password: 'password123',
        role: 'Admin Gudang'
      })
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.equal(regJson.data.user.role, 'Pemilik Toko');

    // TC4: Duplicate email rejected
    const dupReg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Budi Lain',
        email: 'budi@toko.id',
        password: 'password123'
      })
    });
    assert.equal(dupReg.status, 409);

    // TC6: Pemilik Toko can view dashboard/recommendations, but is forbidden (403) on CRUD
    const ownerLogin = await loginAs(srv.baseUrl, 'budi@toko.id', 'password123');
    assert.equal(ownerLogin.status, 200);
    const ownerHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ownerLogin.json.data.token}`
    };

    const ownerDash = await fetch(`${srv.baseUrl}/api/dashboard`, { headers: ownerHeaders });
    assert.equal(ownerDash.status, 200);

    const ownerRecs = await fetch(`${srv.baseUrl}/api/recommendations`, { headers: ownerHeaders });
    assert.equal(ownerRecs.status, 200);

    const ownerProd = await fetch(`${srv.baseUrl}/api/products`, { headers: ownerHeaders });
    assert.equal(ownerProd.status, 403);

    const ownerPostSup = await fetch(`${srv.baseUrl}/api/suppliers`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ nama: 'X', telepon: '081', lead_time_hari: 2 })
    });
    assert.equal(ownerPostSup.status, 403);

    // TC21: Logout invalidates session token
    const adminHeaders = {
      Authorization: `Bearer ${adminLogin.json.data.token}`
    };
    const logoutRes = await fetch(`${srv.baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: adminHeaders
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await fetch(`${srv.baseUrl}/api/auth/me`, { headers: adminHeaders });
    assert.equal(afterLogoutMe.status, 401);
  } finally {
    await srv.close();
  }
});

test('TC7-TC19: Full CRUD, Integrity, Transactions, Dashboard, and Restock AI', async () => {
  const fixedNow = new Date(2026, 10, 17, 12, 0, 0);
  const today = getTodayIso(fixedNow);
  const yesterday = getOffsetDateIso(1, fixedNow);
  const tomorrow = '2026-11-18';

  const srv = await startServer(fixedNow);
  try {
    const login = await loginAs(srv.baseUrl, 'admin@stockai.demo', 'admin123');
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${login.json.data.token}`
    };

    // TC17: Dashboard matches seed data
    const dash1 = await (await fetch(`${srv.baseUrl}/api/dashboard`, { headers })).json();
    assert.equal(dash1.data.summary.total_produk, 6);
    assert.equal(dash1.data.summary.stok_menipis_count, 2); // Gula 1 kg (9) + Tepung Terigu 1 kg (6)
    assert.equal(dash1.data.summary.total_transaksi, 15);
    assert.equal(dash1.data.summary.perlu_restock_count, 3); // Beras, Gula, Tepung

    // TC18: Beras 5 kg yields 20 units
    const recs1 = await (await fetch(`${srv.baseUrl}/api/recommendations`, { headers })).json();
    const beras1 = recs1.data.items.find((i) => i.nama_produk === 'Beras 5 kg');
    assert.equal(beras1.stok_terkini, 12);
    assert.equal(beras1.rata_rata_keluar_harian, 4);
    assert.equal(beras1.reorder_point, 22);
    assert.equal(beras1.target_stok, 32);
    assert.equal(beras1.jumlah_restock, 20);

    // TC19: Changing CV Berkah lead_time_hari (3 -> 5) immediately updates Beras recommendation
    const supUpd = await fetch(`${srv.baseUrl}/api/suppliers/sup-1`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ lead_time_hari: 5 })
    });
    assert.equal(supUpd.status, 200);
    const recs2 = await (await fetch(`${srv.baseUrl}/api/recommendations`, { headers })).json();
    const beras2 = recs2.data.items.find((i) => i.nama_produk === 'Beras 5 kg');
    assert.equal(beras2.lead_time_hari, 5);
    assert.equal(beras2.reorder_point, 30); // (4 * 5) + 10 = 30
    assert.equal(beras2.target_stok, 40);
    assert.equal(beras2.jumlah_restock, 28);

    // TC10: Cannot delete supplier referenced by product
    const delRefSup = await fetch(`${srv.baseUrl}/api/suppliers/sup-1`, { method: 'DELETE', headers });
    assert.equal(delRefSup.status, 409);

    // TC9: Supplier CRUD (Create, Update, Delete unused)
    const createSup = await fetch(`${srv.baseUrl}/api/suppliers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ nama: 'CV Sejahtera', telepon: '081999888777', lead_time_hari: 4 })
    });
    assert.equal(createSup.status, 201);
    const supId = (await createSup.json()).data.item.id;

    // TC8: Duplicate SKU rejected (409) & Delete product with transactions rejected (409)
    const dupSkuRes = await fetch(`${srv.baseUrl}/api/products`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        nama: 'Beras Duplikat',
        sku: 'BRS-5KG',
        supplier_id: supId,
        stok_awal: 10,
        stok_minimum: 5
      })
    });
    assert.equal(dupSkuRes.status, 409);

    const delProdWithTrx = await fetch(`${srv.baseUrl}/api/products/prod-1`, { method: 'DELETE', headers });
    assert.equal(delProdWithTrx.status, 409);

    // TC7: Product CRUD (Create, Read, Update)
    const createProd = await fetch(`${srv.baseUrl}/api/products`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        nama: 'Kopi Bubuk 250g',
        sku: 'KPI-250',
        supplier_id: supId,
        stok_awal: 20,
        stok_minimum: 5
      })
    });
    assert.equal(createProd.status, 201);
    const prodId = (await createProd.json()).data.item.id;

    // TC11: IN transaction adds stock
    const trxIn = await fetch(`${srv.baseUrl}/api/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ product_id: prodId, jenis: 'IN', jumlah: 10, tanggal: yesterday })
    });
    assert.equal(trxIn.status, 201);
    const trxInJson = await trxIn.json();
    assert.equal(trxInJson.data.updated_stock, 30);

    // TC12: OUT transaction subtracts stock
    const trxOut = await fetch(`${srv.baseUrl}/api/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ product_id: prodId, jenis: 'OUT', jumlah: 25, tanggal: today })
    });
    assert.equal(trxOut.status, 201);
    const trxOutJson = await trxOut.json();
    assert.equal(trxOutJson.data.updated_stock, 5);

    // TC13: OUT exceeding stock rejected (400) & Future date rejected (400)
    const badOut = await fetch(`${srv.baseUrl}/api/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ product_id: prodId, jenis: 'OUT', jumlah: 6, tanggal: today })
    });
    assert.equal(badOut.status, 400);

    const futureTrx = await fetch(`${srv.baseUrl}/api/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ product_id: prodId, jenis: 'IN', jumlah: 5, tanggal: tomorrow })
    });
    assert.equal(futureTrx.status, 400);

    // TC16: Deleting IN transaction that leaves negative stock is rejected (400)
    const badDelIn = await fetch(`${srv.baseUrl}/api/transactions/${trxInJson.data.item.id}`, {
      method: 'DELETE',
      headers
    });
    assert.equal(badDelIn.status, 400);

    // TC16b: Lowering stok_awal causing negative stock history is rejected (400)
    const badStokAwal = await fetch(`${srv.baseUrl}/api/products/${prodId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ stok_awal: 10 })
    });
    assert.equal(badStokAwal.status, 400);

    // TC14: Edit OUT transaction recalculates stock (25 -> 15 => stock becomes 15)
    const editOut = await fetch(`${srv.baseUrl}/api/transactions/${trxOutJson.data.item.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ jumlah: 15 })
    });
    assert.equal(editOut.status, 200);
    const editOutJson = await editOut.json();
    assert.equal(editOutJson.data.updated_stock, 15);

    // TC15: Delete OUT transaction recalculates stock (back to 30), then delete IN (back to 20)
    const delOut = await fetch(`${srv.baseUrl}/api/transactions/${trxOutJson.data.item.id}`, {
      method: 'DELETE',
      headers
    });
    assert.equal(delOut.status, 204);

    const prodAfterDelOut = await (await fetch(`${srv.baseUrl}/api/products/${prodId}`, { headers })).json();
    assert.equal(prodAfterDelOut.data.item.stok_terkini, 30);

    const delIn = await fetch(`${srv.baseUrl}/api/transactions/${trxInJson.data.item.id}`, {
      method: 'DELETE',
      headers
    });
    assert.equal(delIn.status, 204);

    // Clean delete unused product & supplier
    const delProd = await fetch(`${srv.baseUrl}/api/products/${prodId}`, { method: 'DELETE', headers });
    assert.equal(delProd.status, 204);

    const delSup = await fetch(`${srv.baseUrl}/api/suppliers/${supId}`, { method: 'DELETE', headers });
    assert.equal(delSup.status, 204);
  } finally {
    await srv.close();
  }
});

test('TC20: Fresh backend instance resets in-memory data to initial seed', async () => {
  const srv1 = await startServer();
  try {
    const login1 = await loginAs(srv1.baseUrl, 'admin@stockai.demo', 'admin123');
    const headers1 = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${login1.json.data.token}`
    };
    const supCreate = await fetch(`${srv1.baseUrl}/api/suppliers`, {
      method: 'POST',
      headers: headers1,
      body: JSON.stringify({ nama: 'Supplier Sementara', telepon: '08111', lead_time_hari: 2 })
    });
    assert.equal(supCreate.status, 201);
  } finally {
    await srv1.close();
  }

  // Simulasi backend restart -> store baru di memori
  const srv2 = await startServer();
  try {
    const login2 = await loginAs(srv2.baseUrl, 'admin@stockai.demo', 'admin123');
    const supList = await (await fetch(`${srv2.baseUrl}/api/suppliers`, {
      headers: { Authorization: `Bearer ${login2.json.data.token}` }
    })).json();
    assert.equal(supList.data.items.length, 3);
    assert.equal(supList.data.items.some((s) => s.nama === 'Supplier Sementara'), false);
  } finally {
    await srv2.close();
  }
});
