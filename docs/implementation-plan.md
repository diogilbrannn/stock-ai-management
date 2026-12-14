# Implementation Plan & Requirement Checklist — Stock AI Management

## 1. Audit Temuan Repository Baseline (`https://github.com/ahmadannn/komputas`) vs Tugas 9–11

Workspace lokal awal tidak memiliki kode sumber (hanya berisi `references/` dan `ui-reference/`). Repository baseline `https://github.com/ahmadannn/komputas` dapat diakses dan berisi prototipe awal Tugas 11 dengan prefix `/api`. Hasil audit kesenjangan terhadap spesifikasi proyek adalah sebagai berikut:

| Aspek | Kondisi Baseline (`ahmadannn/komputas`) | Target Implementasi Final |
|---|---|---|
| Framework Backend | `node:http` mentah | **Express.js** (`express`, `cors`, `bcryptjs`, `dotenv`) dengan arsitektur modular (`routes`, `controllers`, `services`, `middleware`, `data`, `utils`) |
| Penyimpanan Data | Menulis ke file `data/db.json` | **Murni In-Memory** (JS Object/Array), reset otomatis ke data seed saat backend restart, tanpa file/database |
| Autentikasi & Sesi | Token HMAC tanpa `logout` invalidation; register bebas memilih `Admin Gudang`; password min 6 karakter | Opaque Bearer token dengan TTL + `POST /api/auth/logout` yang menginvalidasi sesi di memori; register memaksa role `Pemilik Toko`; password min 8 karakter |
| Otorisasi (RBAC) | Tidak ada pengecekan role di backend | Middleware `requireRoles` membatasi CRUD Produk, Supplier, dan Transaksi hanya untuk `Admin Gudang`; `Pemilik Toko` hanya dapat mengakses Dashboard & Restock AI (`403 Forbidden` pada endpoint CRUD) |
| Perhitungan Stok | Mengubah angka `stock` langsung pada object produk; menghapus produk ikut menghapus transaksi | Menyimpan `stok_awal`; `stok_terkini` diturunkan dinamis dari `stok_awal + total(IN) - total(OUT)`; validasi histori saldo kronologis `>= 0`; tolak hapus produk yang masih memiliki transaksi (`409 Conflict`); tolak tanggal masa depan |
| Engine Restock AI | Tidak memfilter jendela 7 hari kalender; ambang status `0.8 * min` / `1.25 * min` | Jendela 7 hari kalender inklusif hari berjalan; `reorder_point = ceil((total_out_7d * lead_time / 7) + stok_minimum)`; fungsi kebijakan terpisah `calculateTargetStock(rop, stokMin) = rop + stokMin`; status konsisten (`Habis`, `Menipis`, `Perlu Restock`, `Aman`) |
| Antarmuka Frontend | 1 SPA low-fidelity | 7 halaman terpisah (`login.html`, `register.html`, `dashboard.html`, `products.html`, `suppliers.html`, `transactions.html`, `recommendations.html`, plus `index.html`) sesuai high-fidelity wireframe Tugas 11 (`ui-reference/01`–`07`) |

---

## 2. Tahapan Implementasi (Phases 0–7)

- **Phase 0**: Audit sumber acuan (`references/`, `ui-reference/`, repo GitHub) dan penyusunan rencana implementasi (`docs/implementation-plan.md`).
- **Phase 1**: Fondasi proyek (`backend/` & `frontend/`), seed data relatif terhadap tanggal berjalan (termasuk skenario wajib Beras 5 kg), Express app + error handling + CORS + `/api/health`.
- **Phase 2**: Autentikasi (`register`, `login`, `logout`, `me`) dengan `bcryptjs`, Bearer token ber-TTL, dan middleware otorisasi berbasis role.
- **Phase 3**: CRUD penuh `Supplier`, `Product`, dan `StockTransaction` beserta integritas referensial manual dan validasi histori stok kronologis.
- **Phase 4**: Ringkasan `Dashboard` dinamis dan `Restock AI` rule-based engine (7 hari terakhir, `Reorder Point`, `Target Stok`, prioritas).
- **Phase 5**: Pembangunan 7 halaman frontend berbahasa Indonesia sesuai design system `#203B50` / `#0F766E` / Lato serta komponen reusable (native `<dialog>`, tabel responsif, toast, badge status, loading/empty/error state).
- **Phase 6**: Pengujian unit, integrasi HTTP API, dan pengujian browser live pada ke-7 halaman serta perbandingan screenshot terhadap `ui-reference/`.
- **Phase 7**: Dokumentasi lengkap (`README.md`, arsitektur, API, panduan AWS EC2, laporan uji), script `scripts/info_server.sh`, konfigurasi Nginx & systemd, serta paket `.zip` siap kumpul.

---

## 3. Requirement & Test Case Checklist (24 Kasus Uji Wajib)

| No | Kebutuhan / Skenario Uji | Status Target |
|---|---|---|
| 1 | Login dengan kredensial benar berhasil (`200`, token Bearer valid) | Phase 2 & 6 |
| 2 | Login dengan kredensial salah ditolak (`401`) | Phase 2 & 6 |
| 3 | Register berhasil (`201`, role default `Pemilik Toko`, abaikan role admin dari request) | Phase 2 & 6 |
| 4 | Register menggunakan email duplikat ditolak (`409`) | Phase 2 & 6 |
| 5 | Endpoint terproteksi menolak request tanpa token / token tidak valid (`401`) | Phase 2 & 6 |
| 6 | `Pemilik Toko` ditolak pada operasi CRUD `Admin Gudang` (`403`) | Phase 2 & 6 |
| 7 | Tambah, lihat, edit, hapus produk berhasil pada kondisi valid | Phase 3 & 6 |
| 8 | SKU duplikat ditolak (`409`) & hapus produk dengan transaksi ditolak (`409`) | Phase 3 & 6 |
| 9 | CRUD supplier berhasil | Phase 3 & 6 |
| 10 | Penghapusan supplier yang masih dirujuk produk ditolak (`409`) | Phase 3 & 6 |
| 11 | Transaksi `IN` menambah stok dengan benar | Phase 3 & 6 |
| 12 | Transaksi `OUT` mengurangi stok dengan benar | Phase 3 & 6 |
| 13 | Transaksi `OUT` yang melebihi stok ditolak (`400`) & tanggal masa depan ditolak (`400`) | Phase 3 & 6 |
| 14 | Edit transaksi menghitung ulang stok dengan benar | Phase 3 & 6 |
| 15 | Hapus transaksi menghitung ulang stok dengan benar | Phase 3 & 6 |
| 16 | Perubahan transaksi atau `stok_awal` yang menyebabkan stok/histori negatif ditolak (`400`) | Phase 3 & 6 |
| 17 | Dashboard menampilkan angka dinamis sesuai data backend | Phase 4 & 6 |
| 18 | Rekomendasi `Beras 5 kg` menghasilkan `20 unit` (`ROP 22`, `Target 32`, `Perlu Restock`) | Phase 4 & 6 |
| 19 | Perubahan `lead_time_hari` supplier langsung memperbarui hasil rekomendasi | Phase 4 & 6 |
| 20 | Restart backend mengembalikan seluruh data ke seed awal | Phase 1 & 6 |
| 21 | Logout mengakhiri sesi dan menginvalidasi token Bearer (`401` pada request berikutnya) | Phase 2 & 6 |
| 22 | Seluruh 7 halaman dapat diakses sesuai hak pengguna | Phase 5 & 6 |
| 23 | Seluruh tombol utama berfungsi tanpa placeholder | Phase 5 & 6 |
| 24 | Tidak ada error JavaScript yang tidak tertangani selama alur demonstrasi di browser | Phase 6 |
