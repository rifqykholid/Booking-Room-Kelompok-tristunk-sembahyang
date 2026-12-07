const TEAM_MEMBERS = [
  {
    id: 1,
    initials: 'TA',
    name: 'Tristan Amar Fauzan',
    nim: '103012430051',
    prodi: 'S1 Informatika',
    kelas: 'IF-48-08',
    campus: 'Telkom University',
    avatarBg: '#dc2626',
    badgeBg: '#fee2e2',
    badgeColor: '#dc2626',
  },
  {
    id: 2,
    initials: 'JP',
    name: 'Jihan Putri Ferdina',
    nim: '103012400355',
    prodi: 'S1 Informatika',
    kelas: 'IF-48-08',
    campus: 'Telkom University',
    avatarBg: '#0f172a',
    badgeBg: '#dbeafe',
    badgeColor: '#2563eb',
  },
  {
    id: 3,
    initials: 'AR',
    name: 'Ahmad Rifqy Khalid',
    nim: '103012400374',
    prodi: 'S1 Informatika',
    kelas: 'IF-48-08',
    campus: 'Telkom University',
    avatarBg: '#eab308',
    badgeBg: '#fef3c7',
    badgeColor: '#d97706',
  },
  {
    id: 4,
    initials: 'FR',
    name: 'Fadly Rifai',
    nim: '103012400071',
    prodi: 'S1 Informatika',
    kelas: 'IF-48-08',
    campus: 'Telkom University',
    avatarBg: '#1e293b',
    badgeBg: '#dcfce7',
    badgeColor: '#16a34a',
  },
];

export default function TeamProfileView({ onBack, backLabel = 'Kembali ke Login' }) {
  return (
    <div className="team-page">
      <div className="team-container">
        <div className="team-header">
          <div>
            <h1 className="team-title">Profil Seluruh Anggota Kelompok</h1>
            <p className="team-subtitle">
              4 mahasiswa anggota kelompok Tristunk Sembahyang (IF-48-08).
            </p>
          </div>
          <div className="team-header-actions">
            <span className="team-active-pill">
              <span aria-hidden="true">👥</span> 4 Anggota Aktif
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
              ← {backLabel}
            </button>
          </div>
        </div>

        <div className="team-grid">
          {TEAM_MEMBERS.map((member) => (
            <article className="team-card" key={member.id}>
              <div
                className="team-avatar"
                style={{ backgroundColor: member.avatarBg }}
                aria-hidden="true"
              >
                {member.initials}
              </div>

              <div className="team-card-body">
                <div className="team-card-top">
                  <span
                    className="team-member-badge"
                    style={{
                      backgroundColor: member.badgeBg,
                      color: member.badgeColor,
                    }}
                  >
                    Anggota {member.id}
                  </span>
                  <span className="team-nim">NIM {member.nim}</span>
                </div>

                <h2 className="team-name">{member.name}</h2>

                <div className="team-meta">
                  <span>
                    <span aria-hidden="true">🎓</span> {member.prodi} · {member.kelas}
                  </span>
                  <span>{member.campus}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
