(function initUi(global) {
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveHref(path) {
    return global.STOCK_AI_CONFIG ? global.STOCK_AI_CONFIG.resolveHref(path) : path;
  }

  function getInitials(user) {
    if (!user) return 'TM';
    if (user.isPreview) return 'PV';
    if (user.role === 'Admin Gudang') return 'AG';
    if (user.role === 'Pemilik Toko') return 'PT';
    const parts = String(user.nama || 'U').trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }

  function formatUserLabel(user) {
    if (!user) return 'Pengunjung · Tamu';
    if (user.isPreview) return 'Mode Preview (Simulasi Read-Only)';
    if (user.nama === user.role) return user.nama;
    return `${user.nama} · ${user.role}`;
  }

  function getTodayIsoLocal() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatStatusBadge(status) {
    const text = String(status || '');
    let cls = 'badge-aman';
    if (text === 'Menipis') cls = 'badge-menipis';
    else if (text === 'Perlu Restock' || text === 'Perlu restock') cls = 'badge-restock';
    else if (text === 'Habis' || text === 'Kritis' || text === 'Prioritas Tinggi' || text === 'Prioritas') {
      cls = 'badge-habis';
    } else if (text === 'IN') cls = 'badge-in';
    else if (text === 'OUT') cls = 'badge-out';

    return `<span class="badge ${cls}">${escapeHtml(text)}</span>`;
  }

  function ensureToastRegion() {
    let region = document.getElementById('toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region';
      region.className = 'toast-region';
      region.setAttribute('role', 'region');
      region.setAttribute('aria-label', 'Notifikasi');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    return region;
  }

  function showToast(message, type = 'info') {
    const region = ensureToastRegion();
    const toast = document.createElement('div');
    toast.className = `toast-item toast-item--${type}`;
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
    closeBtn.textContent = '×';

    const dismiss = () => {
      if (toast.isConnected) toast.remove();
    };

    closeBtn.addEventListener('click', dismiss);
    toast.append(textSpan, closeBtn);
    region.appendChild(toast);

    let timer = global.setTimeout(dismiss, 4500);
    toast.addEventListener('focusin', () => global.clearTimeout(timer));
    toast.addEventListener('focusout', () => {
      timer = global.setTimeout(dismiss, 2500);
    });
  }

  function setupDialogLightDismiss(dialog) {
    if (!dialog || dialog.dataset.lightDismissBound === 'true') return;
    dialog.dataset.lightDismissBound = 'true';

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) {
          dialog.close('');
        }
      });
    }
  }

  function openConfirmDialog({ title, message, confirmLabel = 'Hapus', onConfirm }) {
    let dialog = document.getElementById('confirm-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'confirm-dialog';
      dialog.className = 'modal-dialog';
      dialog.setAttribute('closedby', 'any');
      dialog.setAttribute('aria-labelledby', 'confirm-dialog-title');
      dialog.innerHTML = `
        <div class="modal-header">
          <h1 class="modal-title" id="confirm-dialog-title"></h1>
          <button type="button" class="modal-close" data-close-confirm aria-label="Tutup dialog">×</button>
        </div>
        <div class="modal-body">
          <p id="confirm-dialog-message"></p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-cancel-confirm autofocus>Batal</button>
          <button type="button" class="btn btn-danger" data-submit-confirm></button>
        </div>
      `;
      document.body.appendChild(dialog);
      setupDialogLightDismiss(dialog);
    }

    const titleEl = dialog.querySelector('#confirm-dialog-title');
    const msgEl = dialog.querySelector('#confirm-dialog-message');
    const cancelBtn = dialog.querySelector('[data-cancel-confirm]');
    const closeBtn = dialog.querySelector('[data-close-confirm]');
    const submitBtn = dialog.querySelector('[data-submit-confirm]');

    titleEl.textContent = title;
    msgEl.textContent = message;
    submitBtn.textContent = confirmLabel;
    submitBtn.disabled = false;

    const cleanup = () => {
      cancelBtn.onclick = null;
      closeBtn.onclick = null;
      submitBtn.onclick = null;
    };

    cancelBtn.onclick = () => {
      cleanup();
      dialog.close('cancel');
    };
    closeBtn.onclick = () => {
      cleanup();
      dialog.close('');
    };
    submitBtn.onclick = async () => {
      submitBtn.disabled = true;
      try {
        await onConfirm();
        cleanup();
        dialog.close('confirm');
      } catch (err) {
        submitBtn.disabled = false;
        showToast(err.message || 'Operasi gagal dijalankan.', 'error');
      }
    };

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      cleanup();
    }, { once: true });

    dialog.showModal();
  }

  function renderLoadingState(label = 'Memuat data...') {
    return `
      <div class="state-box" role="status" aria-live="polite">
        <div class="spinner" aria-hidden="true"></div>
        <p>${escapeHtml(label)}</p>
      </div>
    `;
  }

  function renderEmptyState(message) {
    return `
      <div class="state-box">
        <p>${escapeHtml(message)}</p>
      </div>
    `;
  }

  function renderErrorState(message) {
    return `
      <div class="state-box state-box--error" role="alert">
        <p>${escapeHtml(message)}</p>
      </div>
    `;
  }

  function buildPreviewBannerHtml() {
    return `
      <div id="preview-mode-banner" class="preview-banner" role="status">
        <div>
          <strong>Mode Preview Statis (Data Simulasi):</strong>
          Backend REST API publik belum dikonfigurasi, sehingga data ditampilkan sebagai simulasi baca-saja tanpa menghubungi localhost.
        </div>
        <span class="preview-badge">Read-Only Preview</span>
      </div>
    `;
  }

  function injectPreviewBannerIfNeeded() {
    if (!global.STOCK_AI_CONFIG || !global.STOCK_AI_CONFIG.IS_PREVIEW) return;
    if (document.getElementById('preview-mode-banner')) return;
    const pageContent = document.querySelector('main.page-content');
    if (pageContent) {
      pageContent.insertAdjacentHTML('afterbegin', buildPreviewBannerHtml());
    }
  }

  function renderAppShell({ activeKey, breadcrumbLabel, user, onLogout }) {
    const isAuthenticated = Boolean(user);
    const isAdmin = user && user.role === 'Admin Gudang';

    const navItems = isAuthenticated
      ? [
          { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', visible: true },
          { key: 'products', label: 'Produk', href: 'products.html', visible: isAdmin },
          { key: 'suppliers', label: 'Supplier', href: 'suppliers.html', visible: isAdmin },
          { key: 'transactions', label: 'Transaksi', href: 'transactions.html', visible: isAdmin },
          { key: 'recommendations', label: 'Restock AI', href: 'recommendations.html', visible: true },
          { key: 'team', label: 'Profil Tim', href: 'team.html', visible: true }
        ]
      : [
          { key: 'team', label: 'Profil Tim', href: 'team.html', visible: true },
          { key: 'login', label: 'Masuk', href: 'login.html', visible: true },
          { key: 'register', label: 'Daftar', href: 'register.html', visible: true }
        ];

    const footerHtml = isAuthenticated
      ? `<button type="button" class="logout-btn" id="logout-btn">${
          user.isPreview ? 'Kembali ke Login' : 'Keluar'
        }</button>`
      : `<a href="${escapeHtml(resolveHref('login.html'))}" class="logout-btn">Masuk ke Aplikasi</a>`;

    const sidebarEl = document.getElementById('app-sidebar');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div>
          <div class="sidebar-brand">
            <div class="brand-lockup">
              <div class="brand-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="12" width="4" height="8" rx="1" fill="#FFFFFF" />
                  <rect x="10" y="7" width="4" height="13" rx="1" fill="#FFFFFF" />
                  <rect x="16" y="4" width="4" height="16" rx="1" fill="#FFFFFF" />
                </svg>
              </div>
              <div>
                <div class="brand-name">Stock AI</div>
                <div class="brand-sub">Management</div>
              </div>
            </div>
          </div>

          <div class="sidebar-section-label">WORKSPACE</div>
          <nav class="sidebar-nav" aria-label="Navigasi utama">
            ${navItems
              .filter((item) => item.visible)
              .map(
                (item) => `
                  <a href="${escapeHtml(resolveHref(item.href))}" class="sidebar-link ${
                    item.key === activeKey ? 'active' : ''
                  }" ${item.key === activeKey ? 'aria-current="page"' : ''}>
                    <span class="nav-square-icon" aria-hidden="true"></span>
                    <span>${escapeHtml(item.label)}</span>
                  </a>
                `
              )
              .join('')}
          </nav>
        </div>

        <div class="sidebar-footer">
          ${footerHtml}
        </div>
      `;
    }

    const topbarEl = document.getElementById('app-topbar');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Buka menu navigasi">☰ Menu</button>
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span class="breadcrumb-current">${escapeHtml(breadcrumbLabel)}</span>
          </nav>
        </div>
        <div class="topbar-user">
          <span class="user-role-label">${escapeHtml(formatUserLabel(user))}</span>
          <div class="user-avatar" title="${escapeHtml(formatUserLabel(user))}">${escapeHtml(
            getInitials(user)
          )}</div>
        </div>
      `;
    }

    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (menuBtn && sidebarEl && backdrop) {
      const closeDrawer = () => {
        sidebarEl.classList.remove('open');
        backdrop.classList.remove('open');
      };
      menuBtn.addEventListener('click', () => {
        sidebarEl.classList.toggle('open');
        backdrop.classList.toggle('open');
      });
      backdrop.addEventListener('click', closeDrawer);
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn && typeof onLogout === 'function') {
      logoutBtn.addEventListener('click', onLogout);
    }

    injectPreviewBannerIfNeeded();

    const flash = global.StockAuth && global.StockAuth.consumeFlashNotice();
    if (flash && flash.message) {
      showToast(flash.message, flash.type || 'info');
    }
  }

  function bindPasswordToggle(buttonId, inputId) {
    const btn = document.getElementById(buttonId);
    const input = document.getElementById(inputId);
    if (!btn || !input) return;

    btn.addEventListener('click', () => {
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isHidden));
      btn.textContent = isHidden ? 'Sembunyi' : 'Lihat';
    });
  }

  global.StockUI = {
    escapeHtml,
    resolveHref,
    getTodayIsoLocal,
    formatStatusBadge,
    showToast,
    setupDialogLightDismiss,
    openConfirmDialog,
    renderLoadingState,
    renderEmptyState,
    renderErrorState,
    buildPreviewBannerHtml,
    renderAppShell,
    bindPasswordToggle
  };
})(window);
