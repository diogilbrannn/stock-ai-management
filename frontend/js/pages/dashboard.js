document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.requirePageAccess(['Admin Gudang', 'Pemilik Toko']);
  if (!user) return;

  window.StockUI.renderAppShell({
    activeKey: 'dashboard',
    breadcrumbLabel: 'Dashboard',
    user,
    onLogout: window.StockAuth.logout
  });

  const restockLink = document.querySelector('.card-link[href="recommendations.html"]');
  if (restockLink) {
    restockLink.href = window.StockUI.resolveHref('recommendations.html');
  }

  const kpiProduk = document.getElementById('kpi-total-produk');
  const kpiMenipis = document.getElementById('kpi-stok-menipis');
  const kpiTransaksi = document.getElementById('kpi-total-transaksi');
  const attentionContainer = document.getElementById('attention-container');

  attentionContainer.innerHTML = window.StockUI.renderLoadingState('Memuat ringkasan persediaan...');

  try {
    const res = await window.StockApi.get('/dashboard');
    const { summary, produk_perlu_perhatian: items } = res.data;

    kpiProduk.textContent = String(summary.total_produk);
    kpiMenipis.textContent = String(summary.stok_menipis_count);
    kpiTransaksi.textContent = String(summary.total_transaksi);

    if (!items || items.length === 0) {
      attentionContainer.innerHTML = window.StockUI.renderEmptyState(
        'Semua produk saat ini memiliki stok aman.'
      );
      return;
    }

    const { escapeHtml, formatStatusBadge } = window.StockUI;
    attentionContainer.innerHTML = `
      <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel produk perlu perhatian">
        <table class="data-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Stok</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (item) => `
                  <tr>
                    <td>${escapeHtml(item.nama)}</td>
                    <td>${escapeHtml(item.stok_terkini)}</td>
                    <td>${formatStatusBadge(item.status)}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    attentionContainer.innerHTML = window.StockUI.renderErrorState(
      err.message || 'Gagal memuat data dashboard.'
    );
  }
});
