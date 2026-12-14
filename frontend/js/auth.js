(function initAuth(global) {
  const TOKEN_KEY = 'stock_ai_token';
  const USER_KEY = 'stock_ai_user';
  const NOTICE_KEY = 'stock_ai_flash_notice';

  function getToken() {
    return global.sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    const raw = global.sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    global.sessionStorage.setItem(TOKEN_KEY, token);
    global.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    global.sessionStorage.removeItem(TOKEN_KEY);
    global.sessionStorage.removeItem(USER_KEY);
  }

  function setFlashNotice(message, type = 'info') {
    global.sessionStorage.setItem(NOTICE_KEY, JSON.stringify({ message, type }));
  }

  function consumeFlashNotice() {
    const raw = global.sessionStorage.getItem(NOTICE_KEY);
    if (!raw) return null;
    global.sessionStorage.removeItem(NOTICE_KEY);
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function navTo(path) {
    const target = global.STOCK_AI_CONFIG ? global.STOCK_AI_CONFIG.resolveHref(path) : path;
    global.location.replace(target);
  }

  async function tryGetOptionalUser() {
    if (global.STOCK_AI_CONFIG && global.STOCK_AI_CONFIG.IS_PREVIEW) {
      return global.StockPreview.getPreviewUser();
    }
    const token = getToken();
    if (!token) return null;
    try {
      const res = await global.StockApi.get('/auth/me', true);
      const user = res.data.user;
      setSession(token, user);
      return user;
    } catch {
      clearSession();
      return null;
    }
  }

  async function requirePageAccess(allowedRoles = ['Admin Gudang', 'Pemilik Toko']) {
    if (global.STOCK_AI_CONFIG && global.STOCK_AI_CONFIG.IS_PREVIEW) {
      return global.StockPreview.getPreviewUser();
    }

    const token = getToken();
    if (!token) {
      navTo('login.html');
      return null;
    }

    try {
      const res = await global.StockApi.get('/auth/me', true);
      const user = res.data.user;
      setSession(token, user);

      if (!allowedRoles.includes(user.role)) {
        setFlashNotice(
          `Akses ke halaman tersebut khusus untuk Admin Gudang. Anda masuk sebagai ${user.role}.`,
          'warning'
        );
        navTo('dashboard.html');
        return null;
      }

      return user;
    } catch {
      clearSession();
      navTo('login.html');
      return null;
    }
  }

  async function logout() {
    if (global.STOCK_AI_CONFIG && global.STOCK_AI_CONFIG.IS_PREVIEW) {
      navTo('login.html');
      return;
    }

    try {
      await global.StockApi.post('/auth/logout', {}, true);
    } catch {
      // Tetap bersihkan sesi lokal walau server sudah mereset token
    } finally {
      clearSession();
      navTo('login.html');
    }
  }

  function redirectIfAuthenticated() {
    if (global.STOCK_AI_CONFIG && global.STOCK_AI_CONFIG.IS_PREVIEW) {
      return;
    }
    if (getToken() && getUser()) {
      navTo('dashboard.html');
    }
  }

  global.StockAuth = {
    getToken,
    getUser,
    setSession,
    clearSession,
    setFlashNotice,
    consumeFlashNotice,
    tryGetOptionalUser,
    requirePageAccess,
    logout,
    redirectIfAuthenticated
  };
})(window);
