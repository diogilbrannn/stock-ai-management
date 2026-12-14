# Dokumentasi Arsitektur — Stock AI Management

## 1. Arsitektur Tiga Lapisan Logis (Three-Tier Logical Architecture)

Aplikasi **Stock AI Management** memisahkan tanggung jawab menjadi tiga lapisan logis yang jelas:

```text
Browser (Pengguna)
   │
   ▼ HTTP / Static Assets (Port 8080 / Nginx)
[ Presentation Layer ] — HTML5, CSS3, Vanilla JS (7 Halaman)
   │
   ▼ HTTP/1.1 REST API + JSON + Bearer Token (Port 3000)
[ Application Layer ]  — Express.js (Auth, RBAC, Validation, Inventory & Restock Engine)
   │
   ▼ Referensi Memori Proses Node.js
[ Data Layer ]         — Seed JSON Relatif + JS Object/Array In-Memory (Tanpa Database)
```

1. **Presentation Layer (`frontend/`)**:
   - Halaman statis HTML5, CSS3, dan Vanilla JS.
   - Tidak pernah mengakses data backend secara langsung; seluruh operasi menggunakan `fetch()` ke endpoint `/api/*`.
2. **Application Layer (`backend/src/`)**:
   - Server REST API berbasis **Express.js**.
   - Menangani CORS, batas ukuran body JSON (`100kb`), autentikasi Bearer Token, otorisasi role (`Admin Gudang` vs `Pemilik Toko`), validasi input, integritas referensial manual, kalkulasi saldo stok historis, dan *rule-based restock engine*.
3. **Data Layer (`backend/src/data/`)**:
   - Menggunakan data seed hardcoded dengan tanggal relatif terhadap waktu startup backend.
   - Seluruh perubahan disimpan di objek/array dalam memori Node.js sehingga restart backend mengembalikan data ke kondisi awal.

---

## 2. Arsitektur Deployment Tunggal AWS EC2 (Tugas 11)

Untuk implementasi awal dan demonstrasi CRUD pada cloud AWS EC2:

```text
Users / Browser
      │
      ▼ HTTP (Port 80)
┌──────────────────────────────────────────────────────────┐
│ AWS EC2 Instance (Ubuntu 22.04 LTS, t2/t3.micro, 8GB gp3)│
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │ Nginx (Port 80)                                    │  │
│  │  • Menyajikan static frontend (/var/www/.../frontend)│
│  │  • Reverse proxy /api/* ──▶ 127.0.0.1:3000         │  │
│  └──────────────────────────┬─────────────────────────┘  │
│                             ▼                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │ systemd: stock-ai-backend (Node.js / Express :3000)│  │
│  │  • Business Logic + In-Memory Store                │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

- **Alasan**: Menghemat voucher Free Tier/AWS Academy dengan satu VM `micro` sambil tetap memisahkan proses frontend (Nginx) dan backend (Node.js) secara logis.

---

## 3. Rancangan Pengembangan Cloud & Skalabilitas (Tugas 10–11)

Untuk menjawab keterbatasan arsitektur single-instance (*Single Point of Failure*, keterbatasan CPU/RAM `micro`, dan *latency* pada lonjakan trafik), Tugas 10–11 merancang arsitektur pengembangan cloud sebagai berikut:

```text
                    ┌─────────────────────────┐
Users / Clients ───▶│ Application Load Balancer│ (Round-Robin + Health Check /health)
                    └───────┬─────────┬───────┘
                            │         │
             ┌──────────────┘         └──────────────┐
             ▼                                       ▼
┌─────────────────────────┐             ┌─────────────────────────┐
│ Availability Zone A     │             │ Availability Zone B     │
│ [ Auto Scaling Group ]  │             │ [ Auto Scaling Group ]  │
│  • Frontend Static VM   │             │  • Frontend Static VM   │
│  • Backend Instance A   │             │  • Backend Instance B   │
└─────────────────────────┘             └─────────────────────────┘
```

### Konsep Cloud yang Diterapkan dalam Rancangan
1. **Load Balancer (Round-Robin)**: Mendistribusikan permintaan HTTP masuk secara bergiliran ke beberapa backend instance yang sehat (diperiksa melalui `GET /health` atau `GET /api/health`) agar beban tidak menumpuk pada satu server.
2. **Multiple Backend Instances & Availability Zones (Multi-AZ)**: Menempatkan instance di minimal dua Availability Zone terpisah menghilangkan *Single Point of Failure* jika salah satu AZ mengalami gangguan.
3. **Auto Scaling**: Mengatur *Scheduled Scaling* sebelum lonjakan trafik yang diketahui dan *Target Tracking Scaling* berbasis CPU/request rate untuk melakukan *scale-out* dan *scale-in* otomatis.
4. **Redundancy & Latency**: Memisahkan static frontend dari pemrosesan API dan mendistribusikan request mengurangi waktu antrean (*queue latency*) serta meningkatkan ketersediaan layanan.

### Catatan Konsistensi Data In-Memory (Penting)
Sesuai ketentuan tugas mata kuliah yang melarang penggunaan database eksternal atau Redis:
- Setiap instance backend menyimpan state **secara independen di memori RAM masing-masing**.
- Perubahan CRUD maupun sesi login Bearer Token pada Instance A **tidak otomatis tersinkronisasi** ke Instance B.
- Oleh karena itu, **demonstrasi CRUD utama wajib dijalankan pada single backend instance**. Jika menguji *load balancing* multi-instance, pengujian dibatasi pada endpoint *stateless* seperti `GET /health` atau `GET /api/health` untuk membuktikan distribusi request Round-Robin. Untuk dukungan penuh multi-instance di masa depan, penyimpanan memori perlu digantikan oleh basis data terpusat dan *shared session store*.
