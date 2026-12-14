(function initApi(global) {
  const TOKEN_KEY = 'stock_ai_token';
  const USER_KEY = 'stock_ai_user';

  function getToken() {
    return global.sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function clearStoredAuth() {
    global.sessionStorage.removeItem(TOKEN_KEY);
    global.sessionStorage.removeItem(USER_KEY);
  }

  function handlePreviewRequest(path, method) {
    if (method === 'GET' && global.StockPreview) {
      return Promise.resolve(global.StockPreview.get(path));
    }

    if (path.startsWith('/auth/login') || path.startsWith('/auth/register')) {
      return Promise.reject(
        new Error(
          'Autentikasi dinonaktifkan pada Mode Preview Statis karena backend REST API publik belum terhubung. Gunakan tombol Pratinjau Dashboard untuk melihat antarmuka.'
        )
      );
    }

    return Promise.reject(
      new Error(
        'Mode Preview Statis bersifat baca-saja (simulasi). Perubahan data tidak disimpan karena backend REST API publik belum terhubung.'
      )
    );
  }

  async function request(path, options = {}) {
    const {
      method = 'GET',
      body = null,
      auth = true
    } = options;

    if (global.STOCK_AI_CONFIG && global.STOCK_AI_CONFIG.IS_PREVIEW) {
      return handlePreviewRequest(path, method);
    }

    const headers = {
      Accept: 'application/json'
    };

    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }

    if (auth) {
      const token = getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const url = `${global.STOCK_AI_CONFIG.API_BASE_URL}${path}`;
    let response;
    try {
      response = await global.fetch(url, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined
      });
    } catch {
      throw new Error('Gagal terhubung ke server backend. Pastikan API berjalan.');
    }

    if (response.status === 204) {
      return { success: true, data: null };
    }

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json();
    }

    if (!response.ok) {
      if (response.status === 401 && auth) {
        clearStoredAuth();
        const page = global.location.pathname.split('/').pop();
        if (page !== 'login.html' && page !== 'register.html' && page !== 'team.html') {
          global.location.replace('login.html?reason=session_expired');
        }
      }
      const message = (payload && payload.message) || `Permintaan gagal (${response.status}).`;
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  global.StockApi = {
    request,
    get(path, auth = true) {
      return request(path, { method: 'GET', auth });
    },
    post(path, body, auth = true) {
      return request(path, { method: 'POST', body, auth });
    },
    put(path, body, auth = true) {
      return request(path, { method: 'PUT', body, auth });
    },
    del(path, auth = true) {
      return request(path, { method: 'DELETE', auth });
    }
  };
})(window);
