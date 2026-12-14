# Panduan Deployment Vercel (Tugas 12 — PaaS Static Hosting)

Dokumen ini menjelaskan cara men-deploy frontend **Stock AI Management** ke **Vercel (Hobby Plan)** secara aman, terpisah dari konfigurasi localhost, serta memahami batasan arsitektur penyimpanan *in-memory*.

---

## 1. Rekomendasi Konfigurasi Proyek Vercel

Saat mengimpor repository GitHub ke Vercel Dashboard, gunakan pengaturan berikut:

| Pengaturan Vercel | Nilai yang Direkomendasikan | Alasan |
|---|---|---|
| **Root Directory** | `frontend` | Seluruh file statis (`index.html`, `team.html`, `css/`, `js/`, `vercel.json`) berada di dalam folder `frontend/`. |
| **Framework Preset** | `Other` | Frontend dibuat dengan HTML5, CSS3, dan Vanilla JavaScript tanpa bundler/framework build step. |
| **Build Command** | *(kosongkan / none)* | Tidak diperlukan proses kompilasi atau bundling. |
| **Output Directory** | `.` *(atau biarkan default/kosong)* | Root Directory `frontend/` langsung berisi `index.html` sebagai entry point. |

File [vercel.json](file:///Users/diogilbran/stock-ai-management/frontend/vercel.json) di dalam `frontend/` sudah menyediakan header keamanan HTTP dasar (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) dan mempertahankan navigasi antar-halaman `.html` secara eksplisit.

---

## 2. Pemisahan Konfigurasi Lokal vs Deployment Publik

Konfigurasi API dipisahkan di [frontend/js/env.js](file:///Users/diogilbran/stock-ai-management/frontend/js/env.js) dan [frontend/js/config.js](file:///Users/diogilbran/stock-ai-management/frontend/js/config.js):

1. **Mode Lokal (`localhost` / `127.0.0.1`)**:
   - Frontend terhubung langsung ke backend REST API Node.js/Express pada `http://localhost:3000/api`.
   - Tidak menggunakan data mock/preview; seluruh Login, Register, CRUD, Dashboard, dan Restock AI diproses oleh backend asli di memori.
2. **Mode Backend Publik (`API_BASE_URL` diisi)**:
   - Jika backend Express.js sudah di-deploy pada server publik ber-HTTPS (misalnya AWS EC2 + Nginx + TLS), isi `API_BASE_URL` di `frontend/js/env.js` dengan URL HTTPS tersebut (contoh: `'https://api-toko-anda.com/api'`), dan atur `CORS_ORIGIN` backend untuk mengizinkan domain `https://<project>.vercel.app`.
3. **Mode Preview Statis (Default Vercel tanpa Backend Publik)**:
   - Ketika `API_BASE_URL` dikosongkan (`''`) pada domain non-localhost (`*.vercel.app`), aplikasi otomatis berjalan pada **Mode Preview Statis**.
   - **Tidak ada request ke `localhost`**.
   - Halaman menampilkan banner kuning **Mode Preview Statis (Data Simulasi)** secara jelas.
   - Data baca-saja (`GET`) diambil dari [frontend/js/previewData.js](file:///Users/diogilbran/stock-ai-management/frontend/js/previewData.js) agar dosen/pengunjung dapat meninjau seluruh halaman (Dashboard, Produk, Supplier, Transaksi, Restock AI, dan Profil Tim).
   - **Operasi tulis (`POST`/`PUT`/`DELETE`) dan autentikasi tidak dipalsukan**: percobaan login, register, atau simpan transaksi akan menampilkan pesan jujur bahwa backend publik belum terhubung.

---

## 3. Langkah-Langkah Deployment ke Vercel (Step-by-Step)

1. **Persiapkan Repository GitHub**:
   - Pastikan `.gitignore` mengecualikan `node_modules/`, `.env`, `.vercel/`, kunci/kredensial AWS (`*.pem`, `.aws/`), dan folder `references/` (dokumen berisi data pribadi/tanda tangan).
   - Commit dan push source code ke repository GitHub (setelah disetujui oleh anggota kelompok).
2. **Import Proyek di Vercel**:
   - Login ke [https://vercel.com](https://vercel.com) menggunakan akun **Hobby Plan**.
   - Klik **Add New... → Project**, lalu pilih repository GitHub proyek Anda.
3. **Atur Konfigurasi Build**:
   - Pada bagian **Root Directory**, klik **Edit** dan pilih `frontend`.
   - Pastikan **Framework Preset** adalah `Other`.
   - Biarkan **Build Command** kosong dan **Output Directory** `.` (atau kosong).
4. **Deploy**:
   - Klik tombol **Deploy** dan tunggu proses *static upload* selesai.
   - Vercel akan memberikan URL publik `https://<nama-project>.vercel.app`.
5. **Verifikasi Setelah Deploy**:
   - Buka URL Vercel Anda -> pastikan halaman terbuka tanpa error.
   - Klik **Profil Tim — Kelompok Mantappu** (`team.html`) tanpa login.
   - Klik **Buka Pratinjau Dashboard (Mode Preview)** untuk meninjau Dashboard, Produk, Supplier, Transaksi, dan Restock AI.
   - Buka DevTools → Network tab untuk memastikan **tidak ada** request ke `localhost:3000`.

---

## 4. Catatan Penting Arsitektur Cloud (Vercel Functions vs In-Memory State)

Aplikasi ini menggunakan penyimpanan **in-memory** (JS Object/Array di RAM tanpa database) sesuai ketentuan mata kuliah:
- **Jangan** mengasumsikan bahwa mendeploy backend in-memory ke *serverless functions* (seperti Vercel Functions) akan mempertahankan data atau sesi login secara konsisten.
- Pada arsitektur serverless, fungsi dapat mengalami *cold start*, dihentikan otomatis saat idle, atau berjalan paralel di beberapa container terpisah—sehingga state di memori akan hilang atau tidak sinkron antar-request.
- Oleh karena itu, Vercel pada Tugas 12 digunakan sebagai **PaaS Static Frontend Hosting**, sedangkan backend *stateful in-memory* dijalankan pada proses Node.js persisten (lokal atau satu VM AWS EC2 sesuai Tugas 11).
