(function initConfig(global) {
  const metaTag = document.querySelector('meta[name="api-base-url"]');
  const metaUrl = metaTag ? metaTag.getAttribute('content') : '';
  const appCfg = global.APP_CONFIG || {};
  const configuredUrl = String(appCfg.API_BASE_URL || metaUrl || '').trim();
  const enablePreview = appCfg.ENABLE_STATIC_PREVIEW !== false;

  const { protocol, hostname, port, search } = global.location;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  const params = new URLSearchParams(search || '');
  const forcePreview = params.get('preview') === '1';

  let mode = 'local';
  let apiBaseUrl = '';

  if (forcePreview && enablePreview) {
    mode = 'preview';
    apiBaseUrl = '';
  } else if (isLocalHost) {
    mode = 'local';
    if (configuredUrl) {
      apiBaseUrl = configuredUrl;
    } else if (port) {
      apiBaseUrl = `${protocol}//${hostname}:3000/api`;
    } else {
      apiBaseUrl = '/api';
    }
  } else if (configuredUrl) {
    mode = 'public-api';
    apiBaseUrl = configuredUrl;
  } else if (enablePreview) {
    mode = 'preview';
    apiBaseUrl = '';
  } else {
    mode = 'public-api';
    apiBaseUrl = '/api';
  }

  function resolveHref(href) {
    if (!forcePreview || !href || href.startsWith('http') || href.startsWith('#')) {
      return href;
    }
    const [base, hash] = href.split('#');
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}preview=1${hash ? `#${hash}` : ''}`;
  }

  global.STOCK_AI_CONFIG = {
    MODE: mode,
    IS_PREVIEW: mode === 'preview',
    IS_LOCAL: mode === 'local',
    APP_ENV: appCfg.APP_ENV || (mode === 'local' ? 'development' : 'static'),
    PRESERVE_PREVIEW_QUERY: forcePreview,
    API_BASE_URL: apiBaseUrl.replace(/\/+$/, ''),
    resolveHref
  };
})(window);
