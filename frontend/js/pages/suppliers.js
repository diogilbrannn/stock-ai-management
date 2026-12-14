document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.requirePageAccess(['Admin Gudang']);
  if (!user) return;

  window.StockUI.renderAppShell({
    activeKey: 'suppliers',
    breadcrumbLabel: 'Supplier',
    user,
    onLogout: window.StockAuth.logout
  });

  const searchInput = document.getElementById('supplier-search');
  const addBtn = document.getElementById('add-supplier-btn');
  const tableContainer = document.getElementById('suppliers-table-container');

  const dialog = document.getElementById('supplier-dialog');
  const dialogTitle = document.getElementById('supplier-dialog-title');
  const dialogClose = document.getElementById('supplier-dialog-close');
  const dialogCancel = document.getElementById('supplier-dialog-cancel');
  const form = document.getElementById('supplier-form');
  const formError = document.getElementById('supplier-form-error');
  const submitBtn = document.getElementById('supplier-form-submit');

  const inputNama = document.getElementById('sup-nama');
  const inputTelepon = document.getElementById('sup-telepon');
  const inputLeadTime = document.getElementById('sup-lead-time');

  window.StockUI.setupDialogLightDismiss(dialog);

  let suppliers = [];
  let editingId = null;

  function showFormError(msg) {
    formError.textContent = msg;
    formError.classList.remove('hidden');
  }

  function clearFormError() {
    formError.textContent = '';
    formError.classList.add('hidden');
  }

  [inputNama, inputTelepon, inputLeadTime].forEach((el) => {
    el.addEventListener('input', clearFormError);
  });

  async function loadSuppliers(query = '') {
    tableContainer.innerHTML = window.StockUI.renderLoadingState('Memuat daftar supplier...');
    try {
      const res = await window.StockApi.get(
        `/suppliers${query ? `?q=${encodeURIComponent(query)}` : ''}`
      );
      suppliers = res.data.items;
      renderTable();
    } catch (err) {
      tableContainer.innerHTML = window.StockUI.renderErrorState(
        err.message || 'Gagal memuat data supplier.'
      );
    }
  }

  function renderTable() {
    if (suppliers.length === 0) {
      tableContainer.innerHTML = window.StockUI.renderEmptyState(
        'Tidak ada supplier yang ditemukan.'
      );
      return;
    }

    const { escapeHtml } = window.StockUI;
    tableContainer.innerHTML = `
      <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel daftar supplier">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Lead time</th>
              <th>Kontak</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${suppliers
              .map(
                (s) => `
                  <tr>
                    <td>${escapeHtml(s.nama)}</td>
                    <td>${escapeHtml(s.lead_time_hari)} hari</td>
                    <td>${escapeHtml(s.telepon)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn-link" data-edit-id="${escapeHtml(s.id)}">Edit</button>
                        <span class="action-sep" aria-hidden="true">/</span>
                        <button type="button" class="btn-link btn-link-danger" data-delete-id="${escapeHtml(s.id)}">Hapus</button>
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
        const sup = suppliers.find((item) => item.id === btn.getAttribute('data-edit-id'));
        if (sup) openEditDialog(sup);
      });
    });

    tableContainer.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sup = suppliers.find((item) => item.id === btn.getAttribute('data-delete-id'));
        if (!sup) return;
        window.StockUI.openConfirmDialog({
          title: 'Hapus Supplier',
          message: `Yakin ingin menghapus supplier "${sup.nama}"?`,
          confirmLabel: 'Hapus',
          onConfirm: async () => {
            await window.StockApi.del(`/suppliers/${encodeURIComponent(sup.id)}`);
            window.StockUI.showToast(`Supplier "${sup.nama}" berhasil dihapus.`, 'success');
            await loadSuppliers(searchInput.value.trim());
          }
        });
      });
    });
  }

  function openAddDialog() {
    editingId = null;
    dialogTitle.textContent = 'Tambah Supplier';
    submitBtn.textContent = 'Simpan';
    form.reset();
    clearFormError();
    inputLeadTime.value = '1';
    dialog.showModal();
    inputNama.focus();
  }

  function openEditDialog(supplier) {
    editingId = supplier.id;
    dialogTitle.textContent = 'Edit Supplier';
    submitBtn.textContent = 'Simpan Perubahan';
    clearFormError();
    inputNama.value = supplier.nama;
    inputTelepon.value = supplier.telepon;
    inputLeadTime.value = String(supplier.lead_time_hari);
    dialog.showModal();
    inputNama.focus();
  }

  addBtn.addEventListener('click', openAddDialog);
  dialogClose.addEventListener('click', () => dialog.close(''));
  dialogCancel.addEventListener('click', () => dialog.close('cancel'));

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadSuppliers(searchInput.value.trim());
    }, 200);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormError();

    const rawLeadTime = inputLeadTime.value.trim();
    const payload = {
      nama: inputNama.value.trim(),
      telepon: inputTelepon.value.trim(),
      lead_time_hari: rawLeadTime === '' ? NaN : Number(rawLeadTime)
    };

    if (!payload.nama || !payload.telepon) {
      showFormError('Nama supplier dan nomor telepon wajib diisi.');
      return;
    }
    if (!Number.isInteger(payload.lead_time_hari) || payload.lead_time_hari < 1) {
      showFormError('Lead time harus berupa bilangan bulat minimal 1 hari.');
      return;
    }

    submitBtn.disabled = true;
    try {
      if (editingId) {
        await window.StockApi.put(`/suppliers/${encodeURIComponent(editingId)}`, payload);
        window.StockUI.showToast('Supplier berhasil diperbarui.', 'success');
      } else {
        await window.StockApi.post('/suppliers', payload);
        window.StockUI.showToast('Supplier berhasil ditambahkan.', 'success');
      }
      dialog.close('saved');
      await loadSuppliers(searchInput.value.trim());
    } catch (err) {
      showFormError(err.message || 'Gagal menyimpan supplier.');
    } finally {
      submitBtn.disabled = false;
    }
  });

  await loadSuppliers();
});
