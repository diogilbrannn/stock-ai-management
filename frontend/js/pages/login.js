document.addEventListener('DOMContentLoaded', () => {
  window.StockAuth.redirectIfAuthenticated();
  window.StockUI.bindPasswordToggle('toggle-login-password', 'login-password');

  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const submitBtn = document.getElementById('login-submit');
  const errorBox = document.getElementById('login-error');

  const regLink = document.getElementById('go-register-link');
  const teamLink = document.getElementById('go-team-link');
  if (regLink) regLink.href = window.StockUI.resolveHref('register.html');
  if (teamLink) teamLink.href = window.StockUI.resolveHref('team.html');

  if (window.STOCK_AI_CONFIG && window.STOCK_AI_CONFIG.IS_PREVIEW) {
    const previewSlot = document.getElementById('auth-preview-slot');
    const previewCta = document.getElementById('preview-cta-wrap');
    const previewLink = document.getElementById('preview-dashboard-link');
    if (previewSlot) {
      previewSlot.innerHTML = window.StockUI.buildPreviewBannerHtml();
      previewSlot.classList.remove('hidden');
    }
    if (previewCta && previewLink) {
      previewLink.href = window.StockUI.resolveHref('dashboard.html');
      previewCta.classList.remove('hidden');
    }
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('reason') === 'session_expired') {
    window.StockUI.showToast('Sesi Anda telah berakhir. Silakan masuk kembali.', 'warning');
  } else if (params.get('registered') === '1') {
    window.StockUI.showToast('Registrasi berhasil! Silakan masuk dengan akun Anda.', 'success');
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  emailInput.addEventListener('input', clearError);
  passwordInput.addEventListener('input', clearError);

  document.querySelectorAll('[data-demo-email]').forEach((chip) => {
    chip.addEventListener('click', () => {
      emailInput.value = chip.getAttribute('data-demo-email') || '';
      passwordInput.value = chip.getAttribute('data-demo-pass') || '';
      clearError();
      emailInput.focus();
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('Masukkan alamat email yang valid.');
      emailInput.focus();
      return;
    }

    if (!password) {
      showError('Password wajib diisi.');
      passwordInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';

    try {
      const res = await window.StockApi.post('/auth/login', { email, password }, false);
      window.StockAuth.setSession(res.data.token, res.data.user);
      window.location.replace(window.StockUI.resolveHref('dashboard.html'));
    } catch (err) {
      showError(err.message || 'Email atau password salah.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Masuk';
    }
  });
});
