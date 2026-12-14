# Laporan Pengujian — Stock AI Management

Dokumen ini mencatat hasil pengujian nyata yang dijalankan pada kode backend (`node --test`), audit statis link & konfigurasi deployment, skrip monitoring, dan pengujian browser langsung di `http://localhost:8080`.

---

## 1. Pengujian Otomatis Backend (`cd backend && npm test`)

Seluruh 7 suite pengujian (`backend/tests/unit.test.js` dan `backend/tests/api.test.js`) dijalankan setelah implementasi final dan **seluruhnya PASS** (7/7 pass, 0 fail):

| Kasus Uji | Deskripsi | Hasil Aktual |
|---|---|---|
| TC1 | Login dengan kredensial benar (`admin@stockai.demo`) | **PASS** — `200 OK`, mengembalikan Bearer token tanpa `password_hash` |
| TC2 | Login dengan password salah | **PASS** — `401 Unauthorized` |
| TC3 | Register pengguna baru | **PASS** — `201 Created`, role dipaksa `Pemilik Toko` walau body mengirim `Admin Gudang` |
| TC4 | Register email duplikat | **PASS** — `409 Conflict` |
| TC5 | Request tanpa Bearer token pada endpoint terproteksi | **PASS** — `401 Unauthorized` |
| TC6 | `Pemilik Toko` mengakses CRUD `Admin Gudang` | **PASS** — `GET /dashboard` & `GET /recommendations` `200`; `GET /products` & `POST /suppliers` ditolak `403 Forbidden` |
| TC7 | Tambah, lihat, edit, hapus Produk | **PASS** — `201`, `200`, `204` |
| TC8 | SKU duplikat & hapus produk yang punya transaksi | **PASS** — Keduanya ditolak `409 Conflict` |
| TC9 | CRUD Supplier | **PASS** — `201`, `200`, `204` |
| TC10 | Hapus supplier yang masih dirujuk produk | **PASS** — Ditolak `409 Conflict` |
| TC11 | Transaksi `IN` menambah stok | **PASS** — `201`, stok awal `20 + 10 = 30` |
| TC12 | Transaksi `OUT` mengurangi stok | **PASS** — `201`, `30 - 25 = 5` |
| TC13 | Transaksi `OUT` melebihi stok & tanggal masa depan | **PASS** — Keduanya ditolak `400 Bad Request` |
| TC14 | Edit transaksi menghitung ulang stok | **PASS** — `200`, ubah OUT `25 -> 15` menghasilkan stok `15` |
| TC15 | Hapus transaksi menghitung ulang stok | **PASS** — `204`, hapus OUT `15` mengembalikan stok ke `30` |
| TC16 | Perubahan transaksi/`stok_awal` yang membuat histori negatif | **PASS** — Ditolak `400 Bad Request` |
| TC17 | Dashboard menampilkan angka dinamis dari backend | **PASS** — `6` produk, `2` stok menipis, `15` transaksi, `3` perlu perhatian |
| TC18 | Rekomendasi `Beras 5 kg` sesuai skenario wajib | **PASS** — `stok_terkini: 12`, `avg: 4`, `ROP: 22`, `target: 32`, `jumlah_restock: 20` |
| TC19 | Perubahan `lead_time_hari` supplier (`3 -> 5`) memperbarui rekomendasi | **PASS** — `ROP` berubah ke `30`, `target: 40`, `jumlah_restock: 28` |
| TC20 | Restart backend mengembalikan data ke seed awal | **PASS** — Instance store baru kembali ke 3 supplier awal |
| TC21 | Logout mengakhiri sesi & menginvalidasi token | **PASS** — `POST /api/auth/logout` `200`, lalu `GET /api/auth/me` ditolak `401` |

---

## 2. Audit Statis Kesiapan Deployment Vercel (Tugas 12)

Dijalankan melalui Node.js terhadap seluruh file di `frontend/`:
- **Entry point & daftar halaman HTML**: `index.html`, `login.html`, `register.html`, `dashboard.html`, `products.html`, `suppliers.html`, `transactions.html`, `recommendations.html`, `team.html`.
- **Broken local links (`href`/`src`)**: **NONE** (seluruh aset CSS dan JS lokal terhubung valid).
- **Simulasi `config.js` di mode lokal (`http://localhost:8080`)**: `MODE: "local"`, `IS_PREVIEW: false`, `API_BASE_URL: "http://localhost:3000/api"`.
- **Simulasi `config.js` di domain Vercel (`https://stock-ai.vercel.app`)**: `MODE: "preview"`, `IS_PREVIEW: true`, `API_BASE_URL: ""` (tidak mengarah ke `localhost`).
- **Simulasi `config.js` dengan `?preview=1`**: `MODE: "preview"`, `IS_PREVIEW: true`, `API_BASE_URL: ""`.

---

## 3. Pengujian Browser Langsung (`http://localhost:8080`, Desktop `1280x800`)

Pengujian interaktif dijalankan menggunakan subagent browser pada `http://localhost:8080` yang terhubung ke backend `http://localhost:3000`:

| Alur / Halaman yang Diuji | Hasil Observasi Nyata |
|---|---|
| `login.html` & link `Profil Tim — Kelompok Mantappu` | **PASS** — Split panel navy `#203B50`, branding, form login, dan tautan publik `Profil Tim — Kelompok Mantappu` tampil rapi tanpa error. |
| `team.html` tanpa autentikasi | **PASS** — Terbuka tanpa login, menampilkan judul `Profil Anggota Kelompok`, `Kelompok Mantappu`, 4 kartu anggota (`Dio Gilbran Pramana`, `Dewa Bagus Alvin Pratama`, `Barata Pandu`, `Ahmadan Syaridin`), avatar inisial sementara, Prodi `Teknik Informatika`, serta placeholder NIM & kontribusi (tanpa mengarang). |
| `register.html` (daftar & cek email duplikat) | **PASS** — Pendaftaran email baru redirect ke `login.html?registered=1`; email duplikat menampilkan alert `Email sudah terdaftar.` (`409`). |
| Login salah & login `Admin Gudang` | **PASS** — Password salah menampilkan alert `Email atau password salah.` tanpa berpindah halaman; chip `Admin Gudang` berhasil login ke `dashboard.html`. |
| `dashboard.html` | **PASS** — Menampilkan `6` Produk / SKU, `2` Stok menipis, `15` Transaksi, dan tabel `Produk perlu perhatian` (`Gula 1 kg`, `Tepung Terigu 1 kg`, `Beras 5 kg`). |
| `products.html` (Search, Tambah, Edit, Hapus) | **PASS** — Pencarian `Beras` menyaring ke 1 baris; tambah `Kopi Bubuk 250g` (`KPI-250`), edit menjadi `Kopi Bubuk Premium`, dan hapus melalui modal konfirmasi (`Hapus Produk`) berhasil mengembalikan tabel ke 6 baris. |
| `suppliers.html` (Tambah, Edit, Hapus) | **PASS** — Tambah `CV Sejahtera`, edit lead time `4 -> 6 hari`, dan hapus melalui modal konfirmasi berhasil mengembalikan tabel ke 3 baris. |
| `transactions.html` (Catat OUT, Edit, Hapus) | **PASS** — Catat OUT `2` unit `Minyak 1 L` menurunkan stok ke `50`; edit ke `4` unit & hapus melalui modal konfirmasi mengembalikan ke `15` transaksi. |
| `recommendations.html` | **PASS** — Kartu `Beras 5 kg` menampilkan stok `12 unit`, minimum `10 unit`, rata-rata keluar `4 unit/hari`, lead time `3 hari`, `Saran: restock 20 unit`, `Titik pesan ulang: 22 unit | Target stok: 32 unit`, serta keterangan berbasis aturan. |
| Sidebar `Profil Tim` (terautentikasi) & `Keluar` | **PASS** — Halaman `team.html` tetap menampilkan menu terautentikasi dan tombol `Keluar` mengarahkan kembali ke `login.html`. |
| `Pemilik Toko` RBAC di UI | **PASS** — Login sebagai `sari@toko.id` hanya menampilkan `Dashboard`, `Restock AI`, dan `Profil Tim` pada sidebar; akses langsung ke `products.html` diarahkan kembali ke `dashboard.html` dengan notifikasi pembatasan hak akses. |
| **Mode Preview Statis (`?preview=1`)** | **PASS (Parsial oleh penghentian tab)** — `login.html?preview=1` menampilkan banner `Mode Preview Statis (Data Simulasi)` & menolak percobaan login secara jujur (tanpa autentikasi palsu); `dashboard.html?preview=1`, `products.html?preview=1` (6 produk), `suppliers.html?preview=1` (3 supplier), `transactions.html?preview=1` (15 transaksi, jumlah baris tetap 15 setelah klik `Simpan transaksi`), `recommendations.html?preview=1` (6 kartu), dan `team.html?preview=1` (4 kartu) seluruhnya termuat dengan **0 request ke `localhost:3000`**. |
| **Catatan Penghentian Tab Browser** | Pengambilan teks alert spesifik pada form `transactions.html?preview=1` dan pengujian viewport mobile `390x844` dihentikan saat pengguna menekan *Stop* di panel browser. Aturan responsive (`@media (max-width: 900px)` untuk sidebar drawer, `.team-grid`, `.kpi-grid`, dan `.table-wrapper` horizontal scroll) telah diverifikasi pada stylesheet, namun belum diambil screenshot mobile langsung pada sesi ini. |

---

## 4. Pengujian Skrip Monitoring (`scripts/info_server.sh`)

Dijalankan langsung pada terminal (`chmod +x scripts/info_server.sh && ./scripts/info_server.sh`):
- Menampilkan tanggal, hostname, uptime, dan penggunaan disk dengan exit code `0` (pada host macOS menampilkan pesan fallback informatif karena perintah `free` khusus Linux).
