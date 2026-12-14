document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.requirePageAccess(['Admin Gudang']);
  if (!user) return;

  window.StockUI.renderAppShell({
    activeKey: 'products',
    breadcrumbLabel: 'Produk',
    user,
    onLogout: window.StockAuth.logout
  });

  const searchInput = document.getElementById('product-search');
  const addBtn = document.getElementById('add-product-btn');
  const tableContainer = document.getElementById('products-table-container');

  const dialog = document.getElementById('product-dialog');
  const dialogTitle = document.getElementById('product-dialog-title');
  const dialogClose = document.getElementById('product-dialog-close');
  const dialogCancel = document.getElementById('product-dialog-cancel');
  const form = document.getElementById('product-form');
  const formError = document.getElementById('product-form-error');
  const submitBtn = document.getElementById('product-form-submit');

  const inputNama = document.getElementById('prod-nama');
  const inputSku = document.getElementById('prod-sku');
  const selectSupplier = document.getElementById('prod-supplier');
  const inputStokAwal = document.getElementById('prod-stok-awal');
  const inputStokMin = document.getElementById('prod-stok-min');

  window.StockUI.setupDialogLightDismiss(dialog);

  let suppliers = [];
  let products = [];
  let editingId = null;

  function showFormError(msg) {
    formError.textContent = msg;
    formError.classList.remove('hidden');
  }

  function clearFormError() {
    formError.textContent = '';
    formError.classList.add('hidden');
  }

  [inputNama, inputSku, selectSupplier, inputStokAwal, inputStokMin].forEach((el) => {
    el.addEventListener('input', clearFormError);
  });

  function populateSupplierOptions(selectedId = '') {
    const { escapeHtml } = window.StockUI;
    if (suppliers.length === 0) {
      selectSupplier.innerHTML = '<option value="">Belum ada supplier</option>';
      return;
    }
    selectSupplier.innerHTML = suppliers
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}" ${s.id === selectedId ? 'selected' : ''}>${escapeHtml(
            s.nama
          )} (Lead time ${escapeHtml(s.lead_time_hari)} hari)</option>`
      )
      .join('');
  }

  async function loadData(query = '') {
    tableContainer.innerHTML = window.StockUI.renderLoadingState('Memuat daftar produk...');
    try {
      const [supRes, prodRes] = await Promise.all([
        window.StockApi.get('/suppliers'),
        window.StockApi.get(`/products${query ? `?q=${encodeURIComponent(query)}` : ''}`)
      ]);
      suppliers = supRes.data.items;
      products = prodRes.data.items;
      renderTable();
    } catch (err) {
      tableContainer.innerHTML = window.StockUI.renderErrorState(
        err.message || 'Gagal memuat produk.'
      );
    }
  }

  function renderTable() {
    if (products.length === 0) {
      tableContainer.innerHTML = window.StockUI.renderEmptyState(
        'Tidak ada produk yang ditemukan.'
      );
      return;
    }

    const { escapeHtml, formatStatusBadge } = window.StockUI;
    tableContainer.innerHTML = `
      <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel daftar produk">
        <table class="data-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>SKU</th>
              <th>Supplier</th>
              <th>Stok</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${products
              .map(
                (p) => `
                  <tr>
                    <td>${escapeHtml(p.nama)}</td>
                    <td>${escapeHtml(p.sku)}</td>
                    <td>${escapeHtml(p.supplier_nama)}</td>
                    <td>${escapeHtml(p.stok_terkini)}</td>
                    <td>${formatStatusBadge(p.status)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn-link" data-edit-id="${escapeHtml(p.id)}">Edit</button>
                        <span class="action-sep" aria-hidden="true">/</span>
                        <button type="button" class="btn-link btn-link-danger" data-delete-id="${escapeHtml(p.id)}">Hapus</button>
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
        const prod = products.find((item) => item.id === btn.getAttribute('data-edit-id'));
        if (prod) openEditDialog(prod);
      });
    });

    tableContainer.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = products.find((item) => item.id === btn.getAttribute('data-delete-id'));
        if (!prod) return;
        window.StockUI.openConfirmDialog({
          title: 'Hapus Produk',
          message: `Yakin ingin menghapus produk "${prod.nama}" (${prod.sku})?`,
          confirmLabel: 'Hapus',
          onConfirm: async () => {
            await window.StockApi.del(`/products/${encodeURIComponent(prod.id)}`);
            window.StockUI.showToast(`Produk "${prod.nama}" berhasil dihapus.`, 'success');
            await loadData(searchInput.value.trim());
          }
        });
      });
    });
  }

  function openAddDialog() {
    if (suppliers.length === 0) {
      window.StockUI.showToast('Tambahkan supplier terlebih dahulu sebelum menambah produk.', 'warning');
      return;
    }
    editingId = null;
    dialogTitle.textContent = 'Tambah Produk';
    submitBtn.textContent = 'Simpan';
    form.reset();
    clearFormError();
    populateSupplierOptions(suppliers[0].id);
    dialog.showModal();
    inputNama.focus();
  }

  function openEditDialog(product) {
    editingId = product.id;
    dialogTitle.textContent = 'Edit Produk';
    submitBtn.textContent = 'Simpan Perubahan';
    clearFormError();
    inputNama.value = product.nama;
    inputSku.value = product.sku;
    populateSupplierOptions(product.supplier_id);
    inputStokAwal.value = String(product.stok_awal);
    inputStokMin.value = String(product.stok_minimum);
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
      loadData(searchInput.value.trim());
    }, 200);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormError();

    const rawStokAwal = inputStokAwal.value.trim();
    const rawStokMin = inputStokMin.value.trim();
    const payload = {
      nama: inputNama.value.trim(),
      sku: inputSku.value.trim().toUpperCase(),
      supplier_id: selectSupplier.value,
      stok_awal: rawStokAwal === '' ? NaN : Number(rawStokAwal),
      stok_minimum: rawStokMin === '' ? NaN : Number(rawStokMin)
    };

    if (!payload.nama || !payload.sku || !payload.supplier_id) {
      showFormError('Nama produk, SKU, dan supplier wajib diisi.');
      return;
    }
    if (!Number.isInteger(payload.stok_awal) || payload.stok_awal < 0 || !Number.isInteger(payload.stok_minimum) || payload.stok_minimum < 0) {
      showFormError('Stok awal dan stok minimum harus berupa bilangan bulat minimal 0.');
      return;
    }

    submitBtn.disabled = true;
    try {
      if (editingId) {
        await window.StockApi.put(`/products/${encodeURIComponent(editingId)}`, payload);
        window.StockUI.showToast('Produk berhasil diperbarui.', 'success');
      } else {
        await window.StockApi.post('/products', payload);
        window.StockUI.showToast('Produk berhasil ditambahkan.', 'success');
      }
      dialog.close('saved');
      await loadData(searchInput.value.trim());
    } catch (err) {
      showFormError(err.message || 'Gagal menyimpan produk.');
    } finally {
      submitBtn.disabled = false;
    }
  });

  await loadData();
});
