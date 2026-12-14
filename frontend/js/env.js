(function initEnv(global) {
  // Konfigurasi publik runtime frontend (tanpa secret/kredensial).
  // Dapat diperbarui otomatis oleh: node frontend/scripts/generate-env.js
  global.APP_CONFIG = {
    API_BASE_URL: '',
    ENABLE_STATIC_PREVIEW: true,
    APP_ENV: 'static'
  };
})(window);
