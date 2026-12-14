# Dokumentasi REST API — Stock AI Management

- **Base URL Lokal:** `http://localhost:3000/api`
- **Protokol:** HTTP/1.1 dengan payload JSON (`Content-Type: application/json`)
- **Autentikasi:** `Authorization: Bearer <token>`
- **Format Respons Umum:**
  - Sukses: `{ "success": true, "message": "...", "data": { ... } }` (atau `204 No Content` pada DELETE)
  - Gagal: `{ "success": false, "message": "Pesan error yang jelas" }`

---

## Ringkasan Kode Status HTTP

| Kode | Arti | Penggunaan |
|---|---|---|
| `200` | OK | Request GET, PUT, login, logout berhasil |
| `201` | Created | Resource baru berhasil dibuat (register, product, supplier, transaction) |
| `204` | No Content | Resource berhasil dihapus (DELETE) atau preflight OPTIONS |
| `400` | Bad Request | Validasi input gagal, saldo/histori stok negatif, atau tanggal masa depan |
| `401` | Unauthorized | Token tidak ada, tidak valid, sudah logout, atau kredensial login salah |
| `403` | Forbidden | Role pengguna tidak diizinkan (misal `Pemilik Toko` mengakses CRUD) |
| `404` | Not Found | Endpoint atau ID entitas tidak ditemukan |
| `409` | Conflict | Email/SKU duplikat, atau penghapusan melanggar integritas referensial |
| `413` | Payload Too Large | Ukuran request JSON melebihi batas (`100kb`) |

---

## 1. Health Check (Publik)

### `GET /api/health` (alias: `GET /health`)
Memeriksa kesiapan layanan backend untuk monitoring lokal maupun *health check* Load Balancer.

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "Stock AI Management API",
    "protocol": "HTTP/1.1",
    "storage": "in-memory",
    "uptime_seconds": 12,
    "timestamp": "2026-12-13T14:00:00.000Z"
  }
}
```

---

## 2. Autentikasi (`/api/auth/*`)

### `POST /api/auth/register` (Publik)
Mendaftarkan pengguna baru. Role **selalu** ditetapkan sebagai `Pemilik Toko`.

**Body:**
```json
{
  "nama": "Sari Pemilik",
  "email": "sari@toko.id",
  "password": "password123"
}
```
- Validasi: `nama` wajib, format `email` valid & belum terdaftar (`409` jika duplikat), `password` minimal 8 karakter.

### `POST /api/auth/login` (Publik)
**Body:**
```json
{
  "email": "admin@stockai.demo",
  "password": "admin123"
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "<64-hex-token>",
    "expires_at": "2026-12-13T22:00:00.000Z",
    "user": {
      "id": "usr-1",
      "nama": "Admin Gudang",
      "email": "admin@stockai.demo",
      "role": "Admin Gudang"
    }
  }
}
```

### `POST /api/auth/logout` (Terproteksi: Semua Role)
Menginvalidasi token sesi aktif di memori backend.

### `GET /api/auth/me` (Terproteksi: Semua Role)
Mengembalikan profil pengguna dari token Bearer aktif.

---

## 3. Produk (`/api/products/*` — Khusus `Admin Gudang`)

- `GET /api/products?q=<kata_kunci>` — Daftar produk beserta `supplier_nama`, `stok_terkini` (turunan), `status`, dan `reorder_point`.
- `GET /api/products/:id` — Detail satu produk (`404` jika tidak ada).
- `POST /api/products` — Tambah produk:
  ```json
  {
    "nama": "Kopi Bubuk 250g",
    "sku": "KPI-250",
    "supplier_id": "sup-1",
    "stok_awal": 20,
    "stok_minimum": 5
  }
  ```
  - Menolak SKU duplikat (`409`), supplier tidak ada (`400`), atau angka negatif (`400`).
- `PUT /api/products/:id` — Ubah produk. Menolak perubahan `stok_awal` yang membuat histori saldo stok menjadi negatif (`400`).
- `DELETE /api/products/:id` — Hapus produk (`204`). Menolak (`409`) jika produk masih memiliki transaksi stok.

---

## 4. Supplier (`/api/suppliers/*` — Khusus `Admin Gudang`)

- `GET /api/suppliers?q=<kata_kunci>` — Daftar supplier.
- `GET /api/suppliers/:id` — Detail satu supplier.
- `POST /api/suppliers` — Tambah supplier:
  ```json
  {
    "nama": "CV Sejahtera",
    "telepon": "081999888777",
    "lead_time_hari": 4
  }
  ```
  - `lead_time_hari` wajib bilangan bulat `>= 1`.
- `PUT /api/suppliers/:id` — Ubah supplier. Perubahan `lead_time_hari` langsung memengaruhi hasil rekomendasi restock.
- `DELETE /api/suppliers/:id` — Hapus supplier (`204`). Menolak (`409`) jika masih dirujuk oleh produk.

---

## 5. Transaksi Stok (`/api/transactions/*` — Khusus `Admin Gudang`)

- `GET /api/transactions?product_id=<id>&jenis=<IN|OUT>` — Riwayat transaksi (terbaru di atas).
- `GET /api/transactions/:id` — Detail satu transaksi.
- `POST /api/transactions` — Catat transaksi baru:
  ```json
  {
    "product_id": "prod-1",
    "jenis": "OUT",
    "jumlah": 5,
    "tanggal": "2026-12-13"
  }
  ```
  - Menolak `jumlah <= 0`, `tanggal` masa depan (`400`), produk tidak ditemukan (`404`), atau transaksi `OUT` yang membuat saldo/histori stok negatif (`400`).
- `PUT /api/transactions/:id` — Ubah transaksi dan hitung ulang histori saldo seluruh produk terdampak (`400` jika menyebabkan saldo negatif).
- `DELETE /api/transactions/:id` — Hapus transaksi (`204`) setelah validasi bahwa penghapusan (misal transaksi `IN`) tidak menyebabkan saldo historis negatif (`400`).

---

## 6. Dashboard & Rekomendasi Restock AI (Semua Role)

### `GET /api/dashboard`
Mengembalikan ringkasan KPI dinamis dan daftar produk berstatus `Habis`, `Menipis`, atau `Perlu Restock`.

### `GET /api/recommendations` (alias: `GET /api/restock-recommendations`)
Mengembalikan hasil analisis *rule-based restock engine* untuk seluruh produk, diurutkan berdasarkan urgensi (`Kritis` → `Prioritas Tinggi` → `Prioritas` → `Aman`).
