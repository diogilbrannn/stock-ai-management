document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.StockAuth.tryGetOptionalUser();

  window.StockUI.renderAppShell({
    activeKey: 'team',
    breadcrumbLabel: 'Profil Tim',
    user,
    onLogout: window.StockAuth.logout
  });

  const members = [
    {
      nama: 'Dio Gilbran Pramana',
      inisial: 'DG',
      nim: 'Menunggu persetujuan anggota',
      prodi: 'Teknik Informatika',
      kontribusi: 'Akan diisi setelah konfirmasi pembagian kontribusi anggota.'
    },
    {
      nama: 'Dewa Bagus Alvin Pratama',
      inisial: 'DB',
      nim: 'Menunggu persetujuan anggota',
      prodi: 'Teknik Informatika',
      kontribusi: 'Akan diisi setelah konfirmasi pembagian kontribusi anggota.'
    },
    {
      nama: 'Barata Pandu',
      inisial: 'BP',
      nim: 'Menunggu persetujuan anggota',
      prodi: 'Teknik Informatika',
      kontribusi: 'Akan diisi setelah konfirmasi pembagian kontribusi anggota.'
    },
    {
      nama: 'Ahmadan Syaridin',
      inisial: 'AS',
      nim: 'Menunggu persetujuan anggota',
      prodi: 'Teknik Informatika',
      kontribusi: 'Akan diisi setelah konfirmasi pembagian kontribusi anggota.'
    }
  ];

  const grid = document.getElementById('team-grid');
  const { escapeHtml } = window.StockUI;

  grid.innerHTML = members
    .map(
      (member) => `
        <article class="team-card">
          <div class="team-card-head">
            <div class="team-avatar" aria-label="Avatar sementara ${escapeHtml(member.nama)}">
              ${escapeHtml(member.inisial)}
            </div>
            <div>
              <h2 class="team-member-name">${escapeHtml(member.nama)}</h2>
              <p class="team-member-prodi">Program Studi ${escapeHtml(member.prodi)}</p>
            </div>
          </div>

          <dl class="team-meta-list">
            <div class="team-meta-item">
              <dt>NIM</dt>
              <dd class="team-meta-pending">${escapeHtml(member.nim)}</dd>
            </div>
            <div class="team-meta-item">
              <dt>Program Studi</dt>
              <dd>${escapeHtml(member.prodi)}</dd>
            </div>
            <div class="team-meta-item">
              <dt>Deskripsi Kontribusi</dt>
              <dd class="team-meta-pending">${escapeHtml(member.kontribusi)}</dd>
            </div>
          </dl>
        </article>
      `
    )
    .join('');
});
