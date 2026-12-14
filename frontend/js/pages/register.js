document.addEventListener('DOMContentLoaded', () => {
  window.StockAuth.redirectIfAuthenticated();
  window.StockUI.bindPasswordToggle('toggle-reg-password', 'reg-password');

  const form = document.getElementById('register-form');
  const namaInput = document.getElementById('reg-nama');
  const emailInput = document.getElementById('reg-email');
  const passwordInput = document.getElementById('reg-password');
  const submitBtn = document.getElementById('register-submit');
  const errorBox = document.getElementById('register-error');

  const loginLink = document.getElementById('go-login-link');
  const teamLink = document.getElementById('go-team-link');
  if (loginLink) loginLink.href = window.StockUI.resolveHref('login.html');
  if (teamLink) teamLink.href = window.StockUI.resolveHref('team.html');

  if (window.STOCK_AI_CONFIG && window.STOCK_AI_CONFIG.IS_PREVIEW) {
    const previewSlot = document.getElementById('auth-preview-slot');
    if (previewSlot) {
      previewSlot.innerHTML = window.StockUI.buildPreviewBannerHtml();
      previewSlot.classList.remove('hidden');
    }
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  [namaInput, emailInput, passwordInput].forEach((input) => {
    input.addEventListener('input', clearError);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const nama = namaInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!nama) {
      showError('Nama lengkap wajib diisi.');
      namaInput.focus();
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('Format email tidak valid.');
      emailInput.focus();
      return;
    }

    if (password.length < 8) {
      showError('Password minimal 8 karakter.');
      passwordInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftar...';

    try {
      await window.StockApi.post('/auth/register', { nama, email, password }, false);
      window.location.replace(window.StockUI.resolveHref('login.html?registered=1'));
    } catch (err) {
      showError(err.message || 'Registrasi gagal.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Daftar';
    }
  });
});
