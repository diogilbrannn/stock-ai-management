# Panduan Deployment AWS EC2 — Stock AI Management

Panduan ini menyiapkan aplikasi **Stock AI Management** pada satu instance **AWS EC2** sesuai target Tugas 11, dengan proses frontend statis (Nginx) dan backend REST API (Node.js via `systemd`) yang terpisah secara logis.

> **Penting:** Jangan membuat, mengubah, atau membiarkan resource AWS berjalan melewati batas kredit/voucher. Selalu lakukan **Terminate/Delete** instance setelah dokumentasi dan demonstrasi selesai agar tidak menimbulkan biaya.

---

## 1. Spesifikasi Target Instance EC2 (Tugas 11)

- **AMI / Sistem Operasi:** Ubuntu Server 22.04 LTS (HVM)
- **Instance Type:** `t2.micro` atau `t3.micro` (1 vCPU, 1 GB RAM — Free Tier / hemat voucher)
- **Storage:** 8 GB EBS `gp3`

---

## 2. Konfigurasi Security Group & Akses SSH Aman

Atur Inbound Rules pada EC2 Security Group:

| Type | Protocol | Port Range | Source | Keterangan |
|---|---|---|---|---|
| SSH | TCP | `22` | **My IP** (IP publik Anda saja) | Jangan buka `0.0.0.0/0` untuk SSH pada lingkungan nyata |
| HTTP | TCP | `80` | `0.0.0.0/0` | Akses aplikasi web via Nginx |
| HTTPS | TCP | `443` | `0.0.0.0/0` | Diaktifkan bila memakai sertifikat TLS/domain |

**Catatan Port Backend:** Port `3000` tidak perlu dibuka ke publik karena Nginx melakukan *reverse proxy* secara lokal ke `127.0.0.1:3000`.

Login ke instance menggunakan key pair:
```bash
chmod 400 kunci-ec2.pem
ssh -i kunci-ec2.pem ubuntu@<EC2_PUBLIC_IP>
```

---

## 3. Instalasi Runtime, Web Server, & Kode Aplikasi di EC2

Jalankan perintah berikut di dalam instance Ubuntu 22.04:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx curl git unzip

# Pasang Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verifikasi versi
node -v && npm -v
```

Salin atau clone proyek ke `/var/www/stock-ai-management`:
```bash
sudo mkdir -p /var/www/stock-ai-management
sudo chown -R ubuntu:ubuntu /var/www/stock-ai-management
# Salin file proyek (misal via scp atau git clone) ke /var/www/stock-ai-management

cd /var/www/stock-ai-management/backend
npm install --omit=dev
```

---

## 4. Menjalankan Backend dengan `systemd`

1. Salin file service dan sesuaikan `CORS_ORIGIN` dengan alamat EC2/domain Anda:
   ```bash
   sudo cp /var/www/stock-ai-management/deploy/stock-ai-backend.service /etc/systemd/system/stock-ai-backend.service
   sudo nano /etc/systemd/system/stock-ai-backend.service
   # Ubah CORS_ORIGIN=http://<EC2_PUBLIC_IP> (atau https://domain-anda.com)
   ```
2. Aktifkan dan jalankan service:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable stock-ai-backend
   sudo systemctl start stock-ai-backend
   sudo systemctl status stock-ai-backend
   ```
3. Verifikasi health check lokal di instance:
   ```bash
   curl -s http://127.0.0.1:3000/api/health
   ```

---

## 5. Konfigurasi Nginx (Frontend Statis + Reverse Proxy API)

Frontend secara otomatis mendeteksi `/api` ketika diakses melalui port `80` atau `443` (tanpa mengunci `localhost`).

```bash
sudo cp /var/www/stock-ai-management/deploy/nginx-stock-ai.conf /etc/nginx/sites-available/stock-ai
sudo ln -sf /etc/nginx/sites-available/stock-ai /etc/nginx/sites-enabled/stock-ai
sudo rm -f /etc/nginx/sites-enabled/default

sudo nginx -t
sudo systemctl restart nginx
```

Akses aplikasi melalui browser: `http://<EC2_PUBLIC_IP>/`

---

## 6. Menjalankan Script Monitoring Linux (`info_server.sh`)

```bash
cd /var/www/stock-ai-management
chmod +x scripts/info_server.sh
./scripts/info_server.sh
```

Script ini menampilkan tanggal server, hostname, uptime, penggunaan disk `/`, dan penggunaan memori (`free -h`).

---

## 7. Praktik Keamanan HTTPS untuk Akses Internet

Pengujian lokal (`http://localhost:8080` dan `http://localhost:3000`) menggunakan HTTP sesuai kebutuhan praktikum. Namun, untuk akses publik melalui internet:
- Wajib menggunakan **HTTPS** agar email, password, dan Bearer Token tidak dikirim dalam bentuk plaintext.
- Jika memiliki domain yang diarahkan ke EC2, aktifkan TLS gratis menggunakan Certbot:
  ```bash
  sudo apt install -y certbot python3-certbot-nginx
  sudo certbot --nginx -d domain-anda.com
  ```

---

## 8. Pembersihan Resource Setelah Selesai (Wajib Tugas 11 No. 6)

Setelah selesai demonstrasi dan screenshot:
1. Hentikan/Terminate instance EC2 pada AWS Console (*Instance state -> Terminate instance*).
2. Pastikan EBS volume (8 GB `gp3`) ikut terhapus bersama instance.
3. Simpan bukti screenshot status `Terminated` untuk laporan tugas.
