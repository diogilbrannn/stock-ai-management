# Stock AI Management

Aplikasi web manajemen persediaan barang, pemasok, transaksi stok masuk/keluar, dan rekomendasi pembelian ulang (*rule-based restock engine*) untuk proyek mata kuliah **Komputasi Awan dan Terdistribusi (CAK3EAB3)**, Program Studi S1 Teknik Informatika, Universitas Telkom — **Kelompok Mantappu**.

> **Tagline:** *Persediaan lebih terkendali.*

---

## Ringkasan Fitur

- **Autentikasi & Otorisasi Berbasis Role (RBAC)**:
  - Login & Register dengan password hashing (`bcryptjs`) dan sesi **Bearer Token** ber-TTL di memori backend.
  - Logout menginvalidasi token sesi secara aktif di backend.
  - Pendaftaran publik selalu membuat akun dengan role **Pemilik Toko** (mencegah eskalasi hak akses).
  - **Admin Gudang**: akses penuh ke Dashboard, Kelola Produk, Kelola Supplier, Transaksi Stok, dan Rekomendasi Restock AI.
  - **Pemilik Toko**: akses baca ke Dashboard persediaan dan Rekomendasi Restock AI (endpoint CRUD ditolak backend dengan `403 Forbidden`).
- **Tiga Entitas Bisnis Utama (In-Memory CRUD)**:
  - **Supplier**: `id`, `nama`, `telepon`, `lead_time_hari` (minimal 1 hari). Penolakan hapus (`409 Conflict`) jika masih digunakan oleh produk.
  - **Product**: `id`, `nama`, `sku` (unik), `supplier_id`, `stok_awal`, `stok_minimum`. `stok_terkini` diturunkan otomatis dari transaksi, bukan nilai statis. Penolakan hapus jika masih memiliki histori transaksi.
  - **StockTransaction**: `id`, `product_id`, `jenis` (`IN` / `OUT`), `jumlah` (> 0), `tanggal` (`YYYY-MM-DD`, tidak boleh di masa depan). Validasi histori saldo kronologis agar tidak pernah negatif saat tambah, edit, maupun hapus transaksi.
- **Dashboard & Restock AI Engine (Rule-Based)**:
  - Ringkasan dinamis: Total Produk/SKU, Jumlah Stok Menipis (`Habis` + `Menipis`), Total Transaksi, serta tabel Produk Perlu Perhatian.
  - Perhitungan rata-rata keluar harian 7 hari kalender terakhir (inklusif hari berjalan), `Reorder Point = ceil((rata_rata_keluar_harian * lead_time_hari) + stok_minimum)`, dan `Target Stok = Reorder Point + Stok minimum`.
  - *Catatan*: Rekomendasi berbasis aturan dan histori transaksi, bukan model machine learning.

- **Halaman Profil Tim (`team.html`)**: Menampilkan profil Kelompok Mantappu (4 anggota, Prodi Teknik Informatika) dan dapat diakses tanpa autentikasi melalui tautan pada halaman Login/Register maupun melalui sidebar.
- **Mode Preview Statis untuk Vercel (Tugas 12)**: Mendukung hosting statis di Vercel Hobby Plan (`frontend/`). Jika backend publik belum dikonfigurasi pada `frontend/js/env.js`, frontend otomatis berjalan pada Mode Preview baca-saja berlabel jelas tanpa melakukan request ke `localhost` dan tanpa memalsukan autentikasi atau penyimpanan transaksi.

---

## Struktur Proyek

```text
stock-ai-management/
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── config.js
│   │   ├── app.js
│   │   ├── server.js                  # Entry point backend (port 3000)
│   │   ├── data/
│   │   │   ├── seed.js                # Seed data relatif tanggal berjalan
│   │   │   └── store.js               # Penyimpanan murni di memori (JS Object/Array)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── roleMiddleware.js
│   │   │   └── errorMiddleware.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── inventoryService.js
│   │   │   ├── restockService.js
│   │   │   ├── supplierService.js
│   │   │   ├── productService.js
│   │   │   └── transactionService.js
│   │   ├── controllers/
│   │   └── routes/
│   └── tests/
│       ├── unit.test.js
│       └── api.test.js
├── frontend/
│   ├── package.json                   # Manifest npm frontend (stock-ai-management-frontend)
│   ├── package-lock.json              # Lockfile frontend untuk npm ci
│   ├── server.js                      # Static HTTP server lokal (port 8080)
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── products.html
│   ├── suppliers.html
│   ├── transactions.html
│   ├── recommendations.html
│   ├── team.html                      # Halaman Profil Anggota Kelompok (publik & terautentikasi)
│   ├── vercel.json                    # Konfigurasi static hosting Vercel Hobby Plan
│   ├── scripts/
│   │   └── generate-env.js            # Generator opsional konfigurasi publik frontend (env.js)
│   ├── tests/
│   │   └── check.js                   # Pengujian link, config mode, & kesiapan statis
│   ├── css/
│   │   ├── tokens.css
│   │   ├── components.css
│   │   └── layout.css
│   └── js/
│       ├── env.js                     # Pemisahan API_BASE_URL lokal vs deployment publik
│       ├── previewData.js             # Data simulasi read-only untuk Mode Preview Vercel
│       ├── config.js
│       ├── api.js
│       ├── auth.js
│       ├── ui.js
│       └── pages/
├── deploy/
│   ├── nginx-stock-ai.conf
│   └── stock-ai-backend.service
├── scripts/
│   └── info_server.sh                 # Script monitoring Linux (Tugas 11)
├── docs/
│   ├── implementation-plan.md
│   ├── architecture.md
│   ├── api-documentation.md
│   ├── deployment-guide.md
│   ├── vercel-deployment-guide.md     # Panduan deployment PaaS Vercel (Tugas 12)
│   ├── tugas13-twelve-factor.md       # Implementasi Twelve-Factor App (Tugas 13)
│   └── testing-report.md
├── .env.example
└── .gitignore
```

---

## Prasyarat & Instalasi

- **Node.js** versi `>= 18.0.0` (disarankan v20+ LTS; teruji di v24.22.1).
- **npm** versi `>= 9.0.0` (teruji di 11.19.1).

1. Pasang dependensi backend dan frontend secara deterministik menggunakan `npm ci`:
   ```bash
   cd backend
   npm ci

   cd ../frontend
   npm ci
   ```
2. Salin `.env.example` menjadi `.env` di root repository (atau di dalam `backend/` / `frontend/`) apabila ingin menyesuaikan port, `NODE_ENV`, `CORS_ORIGIN`, atau `PUBLIC_API_BASE_URL`:
   ```bash
   cp .env.example .env
   ```
   > **Catatan Aset Eksternal:** Frontend memuat font **Lato** (`400`, `700`) dari Google Fonts CDN dengan fallback CSS lokal `'Lato', Arial, sans-serif`.

---

## Menjalankan Aplikasi Secara Lokal

Jalankan **Backend** dan **Frontend** pada dua terminal terpisah:

### Terminal 1 — Backend REST API (Port `3000`)
```bash
cd backend
npm start        # atau: npm run dev (watch mode)
```
Backend berjalan di `http://localhost:3000`. Health check: `GET http://localhost:3000/api/health`.

### Terminal 2 — Static Frontend (Port `8080`)
```bash
cd frontend
npm start        # atau: npm run dev (watch mode)
```
Buka browser dan akses `http://localhost:8080`.

---

## Akun Demo

| Role | Email | Password | Hak Akses |
|---|---|---|---|
| **Admin Gudang** | `admin@stockai.demo` | `admin123` | Penuh (Dashboard, Produk, Supplier, Transaksi, Restock AI) |
| **Pemilik Toko** | `owner@stockai.demo` | `owner123` | Hanya lihat (Dashboard & Rekomendasi Restock AI) |

---

## Pengujian Otomatis

```bash
# Pengujian unit & integrasi HTTP API backend
cd backend
npm test

# Pengujian validasi link, mode konfigurasi, dan kesiapan statis frontend
cd ../frontend
npm test
```

Untuk detail implementasi tiga prinsip Twelve-Factor App (Codebase, Dependencies, Development Configuration), lihat [docs/tugas13-twelve-factor.md](file:///Users/diogilbran/stock-ai-management/docs/tugas13-twelve-factor.md).

---

## Keterbatasan Prototipe & Keamanan

1. **Penyimpanan In-Memory (Non-Persisten)**: Seluruh data bisnis (`users`, `suppliers`, `products`, `transactions`) dan sesi token (`sessions`) disimpan di memori RAM backend sesuai ketentuan mata kuliah (tanpa database). Ketika backend direstart, seluruh data kembali ke kondisi seed awal.
2. **Skalabilitas Multi-Instance**: Karena state berada di memori masing-masing proses backend, perubahan CRUD dan sesi login tidak otomatis tersinkronisasi antar-instance pada skenario multi-instance/load balancing. Demonstrasi CRUD utama dijalankan pada **single backend instance**.
3. **Protokol HTTP vs HTTPS**: HTTP digunakan pada pengujian lokal (`localhost:8080` dan `localhost:3000`). Untuk akses publik di internet pada server produksi, wajib mengaktifkan **HTTPS/TLS** (misalnya melalui Nginx + Certbot/Let's Encrypt atau AWS ALB) agar kredensial login dan Bearer token terenkripsi.
4. **Status Produksi**: Prototipe akademik ini belum dirancang untuk kebutuhan produksi penuh (misalnya belum memiliki *rate limiting*, *refresh token rotation*, audit log persisten, dan enkripsi data saat istirahat).
