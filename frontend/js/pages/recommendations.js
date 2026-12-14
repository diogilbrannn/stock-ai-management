document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.requirePageAccess(['Admin Gudang', 'Pemilik Toko']);
  if (!user) return;

  window.StockUI.renderAppShell({
    activeKey: 'recommendations',
    breadcrumbLabel: 'Restock AI',
    user,
    onLogout: window.StockAuth.logout
  });

  const container = document.getElementById('recommendations-container');
  container.innerHTML = window.StockUI.renderLoadingState('Menghitung rekomendasi restock...');

  try {
    const res = await window.StockApi.get('/recommendations');
    const { items } = res.data;

    if (!items || items.length === 0) {
      container.innerHTML = window.StockUI.renderEmptyState(
        'Belum ada data produk untuk dianalisis.'
      );
      return;
    }

    const { escapeHtml, formatStatusBadge } = window.StockUI;
    container.innerHTML = `
      <div class="rec-list">
        ${items
          .map((item) => {
            const hasRestock = item.jumlah_restock > 0;
            const avgText = item.total_keluar_7_hari > 0
              ? `${escapeHtml(item.rata_rata_keluar_harian)} unit/hari`
              : '0 unit/hari (belum ada histori OUT 7 hari)';

            const calloutHtml = hasRestock
              ? `
                <div class="rec-callout">
                  <div class="rec-callout-title">Saran: restock ${escapeHtml(item.jumlah_restock)} unit</div>
                  <div class="rec-callout-sub">
                    Titik pesan ulang: ${escapeHtml(item.reorder_point)} unit | Target stok: ${escapeHtml(item.target_stok)} unit
                  </div>
                </div>
              `
              : `
                <div class="rec-callout rec-callout--safe">
                  <div class="rec-callout-title">Tidak perlu pembelian ulang saat ini</div>
                  <div class="rec-callout-sub">
                    ${escapeHtml(item.catatan)} (Titik pesan ulang: ${escapeHtml(item.reorder_point)} unit | Target stok: ${escapeHtml(item.target_stok)} unit)
                  </div>
                </div>
              `;

            return `
              <article class="rec-card">
                <div class="rec-card-head">
                  <div>
                    <h2 class="rec-product-name">${escapeHtml(item.nama_produk)}</h2>
                    <p class="rec-product-meta">SKU: ${escapeHtml(item.sku)} · Supplier: ${escapeHtml(item.supplier_nama)}</p>
                  </div>
                  ${formatStatusBadge(item.prioritas)}
                </div>

                <div class="rec-metrics-grid">
                  <div>
                    <div class="rec-metric-label">Stok sekarang</div>
                    <div class="rec-metric-value">${escapeHtml(item.stok_terkini)} unit</div>
                  </div>
                  <div>
                    <div class="rec-metric-label">Stok minimum</div>
                    <div class="rec-metric-value">${escapeHtml(item.stok_minimum)} unit</div>
                  </div>
                  <div>
                    <div class="rec-metric-label">Rata-rata keluar</div>
                    <div class="rec-metric-value">${avgText}</div>
                  </div>
                  <div>
                    <div class="rec-metric-label">Lead time</div>
                    <div class="rec-metric-value">${escapeHtml(item.lead_time_hari)} hari</div>
                  </div>
                </div>

                ${calloutHtml}
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  } catch (err) {
    container.innerHTML = window.StockUI.renderErrorState(
      err.message || 'Gagal memuat rekomendasi restock.'
    );
  }
});
