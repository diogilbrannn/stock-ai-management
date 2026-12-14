document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.requirePageAccess(['Admin Gudang']);
  if (!user) return;

  window.StockUI.renderAppShell({
    activeKey: 'transactions',
    breadcrumbLabel: 'Transaksi',
    user,
    onLogout: window.StockAuth.logout
  });

  const createForm = document.getElementById('trx-create-form');
  const createError = document.getElementById('trx-form-error');
  const createProductSelect = document.getElementById('trx-product');
  const createJenisSelect = document.getElementById('trx-jenis');
  const createJumlahInput = document.getElementById('trx-jumlah');
  const createTanggalInput = document.getElementById('trx-tanggal');
  const createSubmitBtn = document.getElementById('trx-submit-btn');
  const tableContainer = document.getElementById('trx-table-container');

  const editDialog = document.getElementById('trx-edit-dialog');
  const editClose = document.getElementById('trx-edit-close');
  const editCancel = document.getElementById('trx-edit-cancel');
  const editForm = document.getElementById('trx-edit-form');
  const editError = document.getElementById('trx-edit-error');
  const editSubmitBtn = document.getElementById('trx-edit-submit');
  const editProductSelect = document.getElementById('edit-trx-product');
  const editJenisSelect = document.getElementById('edit-trx-jenis');
  const editJumlahInput = document.getElementById('edit-trx-jumlah');
  const editTanggalInput = document.getElementById('edit-trx-tanggal');

  window.StockUI.setupDialogLightDismiss(editDialog);

  const todayIso = window.StockUI.getTodayIsoLocal();
  createTanggalInput.value = todayIso;
  createTanggalInput.max = todayIso;
  editTanggalInput.max = todayIso;

  let products = [];
  let transactions = [];
  let editingId = null;

  function showBanner(box, msg) {
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function clearBanner(box) {
    box.textContent = '';
    box.classList.add('hidden');
  }

  [createProductSelect, createJenisSelect, createJumlahInput, createTanggalInput].forEach((el) => {
    el.addEventListener('input', () => clearBanner(createError));
  });

  [editProductSelect, editJenisSelect, editJumlahInput, editTanggalInput].forEach((el) => {
    el.addEventListener('input', () => clearBanner(editError));
  });

  function populateProductSelect(selectEl, selectedId = '') {
    const { escapeHtml } = window.StockUI;
    if (products.length === 0) {
      selectEl.innerHTML = '<option value="">Belum ada produk</option>';
      return;
    }
    selectEl.innerHTML = products
      .map(
        (p) =>
          `<option value="${escapeHtml(p.id)}" ${p.id === selectedId ? 'selected' : ''}>${escapeHtml(
            p.nama
          )} (Stok: ${escapeHtml(p.stok_terkini)})</option>`
      )
      .join('');
  }

  async function loadData() {
    tableContainer.innerHTML = window.StockUI.renderLoadingState('Memuat riwayat transaksi...');
    try {
      const [prodRes, trxRes] = await Promise.all([
        window.StockApi.get('/products'),
        window.StockApi.get('/transactions')
      ]);
      const currentSelected = createProductSelect.value;
      products = prodRes.data.items;
      transactions = trxRes.data.items;
      populateProductSelect(createProductSelect, currentSelected || (products[0] && products[0].id));
      renderTable();
    } catch (err) {
      tableContainer.innerHTML = window.StockUI.renderErrorState(
        err.message || 'Gagal memuat riwayat transaksi.'
      );
    }
  }

  function renderTable() {
    if (transactions.length === 0) {
      tableContainer.innerHTML = window.StockUI.renderEmptyState(
        'Belum ada transaksi stok yang tercatat.'
      );
      return;
    }

    const { escapeHtml, formatStatusBadge } = window.StockUI;
    tableContainer.innerHTML = `
      <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel riwayat transaksi">
        <table class="data-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Jenis</th>
              <th>Jumlah</th>
              <th>Tanggal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${transactions
              .map(
                (t) => `
                  <tr>
                    <td>${escapeHtml(t.product_nama)}</td>
                    <td>${formatStatusBadge(t.jenis)}</td>
                    <td>${escapeHtml(t.jumlah)}</td>
                    <td>${escapeHtml(t.tanggal)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn-link" data-edit-id="${escapeHtml(t.id)}">Edit</button>
                        <span class="action-sep" aria-hidden="true">/</span>
                        <button type="button" class="btn-link btn-link-danger" data-delete-id="${escapeHtml(t.id)}">Hapus</button>
                      </div>
                    </td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableContainer.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trx = transactions.find((item) => item.id === btn.getAttribute('data-edit-id'));
        if (trx) openEditDialog(trx);
      });
    });

    tableContainer.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trx = transactions.find((item) => item.id === btn.getAttribute('data-delete-id'));
        if (!trx) return;
        window.StockUI.openConfirmDialog({
          title: 'Hapus Transaksi',
          message: `Hapus transaksi ${trx.jenis} (${trx.jumlah} unit) pada ${trx.product_nama} tanggal ${trx.tanggal}?`,
          confirmLabel: 'Hapus',
          onConfirm: async () => {
            await window.StockApi.del(`/transactions/${encodeURIComponent(trx.id)}`);
            window.StockUI.showToast('Transaksi dihapus dan stok dihitung ulang.', 'success');
            await loadData();
          }
        });
      });
    });
  }

  function openEditDialog(trx) {
    editingId = trx.id;
    clearBanner(editError);
    populateProductSelect(editProductSelect, trx.product_id);
    editJenisSelect.value = trx.jenis;
    editJumlahInput.value = String(trx.jumlah);
    editTanggalInput.value = trx.tanggal;
    editDialog.showModal();
    editJumlahInput.focus();
  }

  editClose.addEventListener('click', () => editDialog.close(''));
  editCancel.addEventListener('click', () => editDialog.close('cancel'));
  editDialog.addEventListener('close', () => {
    editDialog.returnValue = '';
  });

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBanner(createError);

    const payload = {
      product_id: createProductSelect.value,
      jenis: createJenisSelect.value,
      jumlah: Number(createJumlahInput.value),
      tanggal: createTanggalInput.value
    };

    if (!payload.product_id || !payload.tanggal) {
      showBanner(createError, 'Produk dan tanggal wajib dipilih.');
      return;
    }
    if (!Number.isInteger(payload.jumlah) || payload.jumlah < 1) {
      showBanner(createError, 'Jumlah harus berupa bilangan bulat positif.');
      return;
    }
    if (payload.tanggal > window.StockUI.getTodayIsoLocal()) {
      showBanner(createError, 'Tanggal transaksi tidak boleh berada di masa depan.');
      return;
    }

    createSubmitBtn.disabled = true;
    try {
      const res = await window.StockApi.post('/transactions', payload);
      window.StockUI.showToast(
        `Transaksi tersimpan. Stok terkini: ${res.data.updated_stock} unit.`,
        'success'
      );
      createJumlahInput.value = '';
      await loadData();
    } catch (err) {
      showBanner(createError, err.message || 'Gagal mencatat transaksi.');
    } finally {
      createSubmitBtn.disabled = false;
    }
  });

  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBanner(editError);

    const payload = {
      product_id: editProductSelect.value,
      jenis: editJenisSelect.value,
      jumlah: Number(editJumlahInput.value),
      tanggal: editTanggalInput.value
    };

    if (!Number.isInteger(payload.jumlah) || payload.jumlah < 1) {
      showBanner(editError, 'Jumlah harus berupa bilangan bulat positif.');
      return;
    }
    if (!payload.tanggal || payload.tanggal > window.StockUI.getTodayIsoLocal()) {
      showBanner(editError, 'Tanggal transaksi valid dan tidak boleh di masa depan.');
      return;
    }

    editSubmitBtn.disabled = true;
    try {
      await window.StockApi.put(`/transactions/${encodeURIComponent(editingId)}`, payload);
      window.StockUI.showToast('Transaksi diperbarui dan stok dihitung ulang.', 'success');
      editDialog.close('saved');
      await loadData();
    } catch (err) {
      showBanner(editError, err.message || 'Gagal memperbarui transaksi.');
    } finally {
      editSubmitBtn.disabled = false;
    }
  });

  await loadData();
});
