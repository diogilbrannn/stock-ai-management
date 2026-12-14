# Implementasi Twelve-Factor App (Tugas 13 No. 4) — Stock AI Management

**Mata Kuliah:** CAK3EAB3 Komputasi Awan dan Terdistribusi
**Kelompok:** Mantappu
**Repository:** `https://github.com/diogilbrannn/stock-ai-management`
**Production Frontend:** `https://stock-ai-management.vercel.app`
**Baseline Commit:** `0b4bca5`

> **Catatan Cakupan:** Implementasi pada dokumen ini berfokus khusus pada **tiga prinsip Twelve-Factor App** sesuai ketentuan Tugas 13 Nomor 4, yaitu **Codebase**, **Dependencies**, dan **Config (Development Configuration)**. Aplikasi ini **belum** mengklaim pemenuhan seluruh 12 prinsip Twelve-Factor (misalnya prinsip *Backing Services* dan *Processes* masih menggunakan penyimpanan JSON/object *in-memory* sesuai batasan tugas mata kuliah).

---

## 1. Tujuan Implementasi

Menerapkan tiga prinsip dasar metodologi **Twelve-Factor App** pada aplikasi **Stock AI Management** tanpa mengubah desain UI/UX, logika bisnis, ataupun merusak deployment statis Vercel yang sudah berjalan:
1. **Codebase**: Menjaga satu basis kode terkelola di Git untuk seluruh lingkungan (*local development* dan deployment Vercel) serta memastikan artefak arsip dan file sensitif tidak ikut terlacak.
2. **Dependencies**: Mendeklarasikan seluruh dependensi, versi Node.js/npm yang kompatibel, dan lockfile secara eksplisit pada sisi backend maupun frontend agar instalasi dapat direproduksi dengan `npm ci`.
3. **Development Configuration**: Memisahkan konfigurasi lingkungan dari kode sumber melalui *environment variables*, validasi konfigurasi, serta mekanisme konfigurasi publik frontend yang aman tanpa membocorkan kredensial atau menghubungi `localhost` di produksi.

---

## 2. Kondisi Aplikasi Sebelum Perubahan

Berdasarkan audit terhadap baseline commit `0b4bca5`:
- **Codebase**: Sudah menggunakan satu repository Git (`main` → `origin`), namun terdapat folder untracked hasil ekstraksi arsip Tugas 12 (`stock-ai-management-tugas12-final/`) yang muncul di `git status` serta belum mengecualikan `frontend/node_modules/`, `backend/.env`, `frontend/.env`, dan `*.local` di `.gitignore`.
- **Dependencies**:
  - `backend/` sudah memiliki `package.json` dan `package-lock.json` (`bcryptjs`, `cors`, `dotenv`, `express`), tetapi belum mendeklarasikan `engines` (versi Node.js/npm) maupun script `dev`.
  - `frontend/` belum memiliki `package.json` maupun `package-lock.json` sehingga belum dapat di-install dengan `npm ci` atau dijalankan/diuji melalui `npm scripts`.
- **Development Configuration**:
  - `backend/src/config.js` hanya memanggil `dotenv.config()` dari direktori kerja saat ini (tidak membaca `.env` root jika dijalankan dari `backend/`), belum membaca/memvalidasi `NODE_ENV` dan `JSON_BODY_LIMIT`, serta belum melempar pesan error eksplisit jika `PORT` atau `TOKEN_TTL_MS` tidak valid.
  - `frontend/server.js` belum membaca `.env`, belum memvalidasi `FRONTEND_PORT`, dan belum mendukung penyajian konfigurasi `PUBLIC_API_BASE_URL` dari environment.
  - `frontend/js/config.js` hanya memetakan port `8080` ke `:3000/api` (belum menangani port pengembangan lokal alternatif), dan belum tersedia script generator konfigurasi publik frontend.

---

## 3. Implementasi Prinsip A — Codebase

1. **Satu Repository untuk Semua Lingkungan**:
   - Mempertahankan satu repository Git (`main`), remote `origin` (`https://github.com/diogilbrannn/stock-ai-management.git`), serta seluruh riwayat commit (`489d624`, `0b4bca5`).
   - Folder `frontend/` dan `backend/` tetap berada dalam satu repository dan berbagi satu template `.env.example`.
   - Pada lingkungan **lokal**, kode dijalankan dari folder `backend/` (port `3000`) dan `frontend/` (port `8080`). Pada **Vercel**, kode yang sama di-deploy dari Root Directory `frontend/` dengan konfigurasi `vercel.json` dan `js/env.js` bawaan yang aman.
2. **Pembersihan Pelacakan File Sensitif & Artefak**:
   - Menambahkan pengecualian di [.gitignore](file:///Users/diogilbran/stock-ai-management/.gitignore) untuk `stock-ai-management-tugas12-final/`, `frontend/node_modules/`, `backend/.env`, `frontend/.env`, dan `*.local`, di samping pengecualian existing (`node_modules/`, `.env`, `.vercel/`, `*.pem`, `*.key`, `.aws/`, `references/`, `*.pdf`, `*.zip`, `.DS_Store`, `*.log`).
   - Memastikan `.env.example` dan `frontend/js/env.js` (nilai default publik tanpa rahasia) tetap terlacak Git.

---

## 4. Implementasi Prinsip B — Dependencies

### Backend (`backend/`)
- Seluruh `require()` di `backend/src/` dan `backend/tests/` diaudit: hanya menggunakan modul bawaan Node.js (`node:crypto`, `node:fs`, `node:path`, `node:test`, `node:assert/strict`) serta 4 dependensi eksternal pada [backend/package.json](file:///Users/diogilbran/stock-ai-management/backend/package.json): `bcryptjs`, `cors`, `dotenv`, `express`.
- Menambahkan field `"engines": { "node": ">=18.0.0", "npm": ">=9.0.0" }` dan script `"dev": "node --watch src/server.js"` di samping `"start"` dan `"test"`.
- Lockfile [backend/package-lock.json](file:///Users/diogilbran/stock-ai-management/backend/package-lock.json) diverifikasi konsisten melalui `npm ci`.

### Frontend (`frontend/`)
- Membuat [frontend/package.json](file:///Users/diogilbran/stock-ai-management/frontend/package.json) bernama `stock-ai-management-frontend` dengan `"dependencies": {}` (karena frontend murni menggunakan HTML5, CSS3, Vanilla JS, dan modul bawaan Node.js `node:http`, `node:fs`, `node:path` pada `server.js` — tanpa menambahkan library fiktif).
- Menyediakan `npm scripts`:
  - `npm start`: `node server.js`
  - `npm run dev`: `node --watch server.js`
  - `npm run generate:config`: `node scripts/generate-env.js`
  - `npm test` / `npm run check`: `node --test tests/check.js`
- Menghasilkan [frontend/package-lock.json](file:///Users/diogilbran/stock-ai-management/frontend/package-lock.json) menggunakan npm dan memverifikasi instalasi deterministik melalui `npm ci`.
- **Audit Aset Eksternal (CDN)**: Seluruh halaman HTML memuat stylesheet Google Fonts untuk font **Lato** (`400`, `700`) dari `https://fonts.googleapis.com` dengan fallback CSS lokal `'Lato', Arial, sans-serif` di `frontend/css/tokens.css`. Tidak ada CDN JavaScript pihak ketiga yang dimuat.

---

## 5. Implementasi Prinsip C — Development Configuration

### Backend (`backend/src/config.js` & `backend/src/server.js`)
- [backend/src/config.js](file:///Users/diogilbran/stock-ai-management/backend/src/config.js) mengekspor `loadConfig(env)` dan membaca file `.env` dari `backend/.env` maupun `.env` di root repository dengan `override: false` (variabel shell selalu menjadi prioritas tertinggi).
- Validasi ketat diterapkan dengan pesan kesalahan yang jelas:
  - `NODE_ENV`: wajib salah satu dari `development`, `production`, `test` (default `development`).
  - `PORT`: bilangan bulat `1–65535` (default `3000`).
  - `HOST`: string tidak kosong (default `0.0.0.0`).
  - `CORS_ORIGIN` (atau alias `FRONTEND_ORIGIN`): daftar origin dipisahkan koma, minimal satu entri (default `http://localhost:8080,http://127.0.0.1:8080`).
  - `TOKEN_TTL_MS`: bilangan bulat `>= 60000` (default `28800000` / 8 jam).
  - `JSON_BODY_LIMIT`: string tidak kosong (default `100kb`).

### Frontend (`frontend/js/env.js`, `frontend/js/config.js`, `frontend/server.js`, `frontend/scripts/generate-env.js`)
- `frontend/js/env.js` menyimpan konfigurasi publik default tanpa rahasia (`API_BASE_URL: ''`, `ENABLE_STATIC_PREVIEW: true`, `APP_ENV: 'static'`) agar deployment Vercel tetap berjalan langsung pada **Mode Preview Statis** tanpa build step.
- [frontend/scripts/generate-env.js](file:///Users/diogilbran/stock-ai-management/frontend/scripts/generate-env.js) membaca `.env` atau *environment variables* (`PUBLIC_API_BASE_URL`, `PUBLIC_ENABLE_STATIC_PREVIEW`, `PUBLIC_APP_ENV`), memvalidasi format URL publik, menolak menyalin variabel rahasia, dan menghasilkan file konfigurasi publik apabila diperlukan pada build/deployment terpisah.
- [frontend/server.js](file:///Users/diogilbran/stock-ai-management/frontend/server.js) memuat `.env` secara ringan tanpa dependensi tambahan, memvalidasi `FRONTEND_PORT` (`1–65535`, default `8080`) dan `FRONTEND_HOST`, serta menyajikan `/js/env.js` secara dinamis di memori apabila `PUBLIC_API_BASE_URL` diset di environment lokal (tanpa mengotori file `js/env.js` di Git).
- [frontend/js/config.js](file:///Users/diogilbran/stock-ai-management/frontend/js/config.js) memisahkan 3 mode secara konsisten: **Local Development**, **Public API**, dan **Static Preview**.
- [frontend/vercel.json](file:///Users/diogilbran/stock-ai-management/frontend/vercel.json) dipertahankan tanpa perubahan agar konfigurasi Vercel Hobby Plan (`Root Directory: frontend`, `Framework: Other`, `Build Command: kosong`, `Install Command: kosong`, `Output Directory: .`) tetap aman.

---

## 6. Daftar File yang Dibuat atau Diubah

**File Baru:**
- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/scripts/generate-env.js`
- `frontend/tests/check.js`
- `docs/tugas13-twelve-factor.md`

**File Diperbarui:**
- `.gitignore`
- `.env.example`
- `backend/package.json`
- `backend/src/config.js`
- `backend/src/server.js`
- `backend/tests/unit.test.js`
- `frontend/server.js`
- `frontend/js/env.js`
- `frontend/js/config.js`
- `README.md`

---

## 7. Cara Instalasi Dependensi

Pastikan menggunakan **Node.js >= 18.0.0** dan **npm >= 9.0.0** (diuji pada Node `v24.22.1` dan npm `11.19.1`).

```bash
# Instalasi dependensi backend berdasarkan lockfile
cd backend
npm ci

# Instalasi & verifikasi manifest frontend berdasarkan lockfile
cd ../frontend
npm ci
```

---

## 8. Cara Konfigurasi Environment

1. Salin template `.env.example` di root repository menjadi `.env` (atau `backend/.env` / `frontend/.env`):
   ```bash
   cp .env.example .env
   ```
2. Sesuaikan nilai sesuai kebutuhan lokal/deployment (tanpa meng-commit `.env`).
3. Untuk menghasilkan ulang `frontend/js/env.js` bagi deployment statis yang terhubung ke backend publik HTTPS:
   ```bash
   PUBLIC_API_BASE_URL=https://api-toko-anda.com/api PUBLIC_APP_ENV=production npm --prefix frontend run generate:config
   ```

---

## 9. Cara Menjalankan Aplikasi

Jalankan dari dua terminal terpisah:

```bash
# Terminal 1 — Backend REST API (default port 3000)
cd backend
npm start        # atau: npm run dev

# Terminal 2 — Frontend Static Dev Server (default port 8080)
cd frontend
npm start        # atau: npm run dev
```

Pengujian dengan port alternatif melalui environment variables:
```bash
PORT=3105 CORS_ORIGIN=http://localhost:8085 npm --prefix backend start
FRONTEND_PORT=8085 PUBLIC_API_BASE_URL=http://localhost:3105/api npm --prefix frontend start
```

---

## 10. Hasil Pengujian

Seluruh pengujian berikut dijalankan nyata pada workspace:
- **Codebase**: `git status` bersih dari `stock-ai-management-tugas12-final/`, `.env`, dan kunci privat; remote `origin` & riwayat commit (`0b4bca5`, `489d624`) utuh.
- **`cd backend && npm ci`**: Berhasil (`72 packages`, `0 vulnerabilities`).
- **`cd frontend && npm ci`**: Berhasil (`0 vulnerabilities`).
- **`cd backend && npm test`**: **8/8 PASS** (termasuk `Backend config loader validates environment variables and supports overrides`).
- **`cd frontend && npm test`**: **4/4 PASS** (cek 9 halaman HTML & broken links, proteksi `vercel.json`, pemisahan 3 mode `config.js` tanpa `localhost` di Vercel, dan `generate-env.js`).
- **Pengujian Live Konfigurasi Alternatif & Regresi (`PORT=3105`, `FRONTEND_PORT=8085`)**: **PASS** — backend berjalan di `3105`, frontend melayani seluruh halaman (`200`) + `/js/env.js` bertarget `http://localhost:3105/api`, dan seluruh alur regresi (Health, Register, RBAC `403`, Login, Dashboard, Restock AI `Beras 5 kg = 20`, CRUD Supplier/Product/Transaction, Logout `401`) lolos seluruhnya.

---

## 11. Keterbatasan Aplikasi

1. Penyimpanan masih *in-memory* pada proses Node.js sesuai ketentuan mata kuliah, sehingga restart backend mengembalikan data ke seed awal dan state tidak tersinkronisasi antar-instance.
2. Pada deployment statis Vercel tanpa backend publik (`PUBLIC_API_BASE_URL` kosong), aplikasi berjalan pada **Mode Preview Statis** baca-saja dengan data simulasi (autentikasi dan transaksi tidak disimpan).
3. Implementasi ini sengaja dibatasi pada **3 prinsip Twelve-Factor** (Codebase, Dependencies, Development Configuration) sesuai instruksi Tugas 13 Nomor 4.

---

## 12. Referensi Twelve-Factor App

- Factor I — Codebase: https://12factor.net/codebase
- Factor II — Dependencies: https://12factor.net/dependencies
- Factor III — Config: https://12factor.net/config
