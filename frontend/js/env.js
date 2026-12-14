(function initEnv(global) {
  // Konfigurasi runtime frontend untuk memisahkan mode lokal dan deployment publik (Vercel).
  // - Pada localhost / 127.0.0.1, frontend otomatis terhubung ke backend Node.js lokal (:3000/api).
  // - Untuk menghubungkan frontend Vercel ke backend publik (misal AWS EC2 HTTPS), isi API_BASE_URL.
  // - Jika API_BASE_URL dibiarkan kosong di domain publik, aplikasi berjalan pada Mode Preview Statis (read-only).
  global.APP_CONFIG = {
    API_BASE_URL: '',
    ENABLE_STATIC_PREVIEW: true
  };
})(window);
