import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const STATUS_LABEL = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

export default function AdminDashboard({ currentUser }) {
  const [activeTab, setActiveTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Room modal state
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomName, setRoomName] = useState('');
  const [roomCapacity, setRoomCapacity] = useState('6');
  const [roomFacilities, setRoomFacilities] = useState('');
  const [roomError, setRoomError] = useState('');

  // User modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState('student');
  const [userPassword, setUserPassword] = useState('');
  const [userError, setUserError] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [bookingsData, roomsData, usersData] = await Promise.all([
        api.getBookings(),
        api.getRooms(),
        api.getUsers(),
      ]);
      setBookings(bookingsData);
      setRooms(roomsData);
      setUsers(usersData);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleBookingStatus(booking, nextStatus) {
    try {
      await api.updateBooking(booking.id, { status: nextStatus });
      setFeedback({
        type: 'success',
        text: `Pemesanan #${booking.id} (${booking.room_name}) berhasil diubah menjadi ${STATUS_LABEL[nextStatus]}.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteBooking(booking) {
    if (!window.confirm(`Hapus pemesanan #${booking.id} (${booking.room_name})?`)) return;
    try {
      await api.deleteBooking(booking.id);
      setFeedback({ type: 'success', text: `Pemesanan #${booking.id} berhasil dihapus.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  function openRoomModal(room = null) {
    setEditingRoom(room);
    setRoomName(room ? room.name : '');
    setRoomCapacity(room ? String(room.capacity) : '6');
    setRoomFacilities(room ? room.facilities : '');
    setRoomError('');
    setRoomModalOpen(true);
  }

  async function handleRoomSubmit(e) {
    e.preventDefault();
    setRoomError('');
    try {
      const payload = {
        name: roomName,
        capacity: Number(roomCapacity),
        facilities: roomFacilities,
      };
      if (editingRoom) {
        await api.updateRoom(editingRoom.id, payload);
        setFeedback({ type: 'success', text: `Ruangan "${roomName}" berhasil diperbarui.` });
      } else {
        await api.createRoom(payload);
        setFeedback({ type: 'success', text: `Ruangan "${roomName}" berhasil ditambahkan.` });
      }
      setRoomModalOpen(false);
      await loadAll();
    } catch (err) {
      setRoomError(err.message);
    }
  }

  async function handleDeleteRoom(room) {
    if (!window.confirm(`Hapus ruangan "${room.name}"? Semua pemesanan terkait juga akan terhapus.`)) {
      return;
    }
    try {
      await api.deleteRoom(room.id);
      setFeedback({ type: 'success', text: `Ruangan "${room.name}" berhasil dihapus.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  function openUserModal(user = null) {
    setEditingUser(user);
    setUserName(user ? user.name : '');
    setUserEmail(user ? user.email : '');
    setUserRole(user ? user.role : 'student');
    setUserPassword('');
    setUserError('');
    setUserModalOpen(true);
  }

  async function handleUserSubmit(e) {
    e.preventDefault();
    setUserError('');
    try {
      const payload = {
        name: userName,
        email: userEmail,
        role: userRole,
      };
      if (userPassword.trim()) {
        payload.password = userPassword.trim();
      }
      if (editingUser) {
        await api.updateUser(editingUser.id, payload);
        setFeedback({ type: 'success', text: `Pengguna "${userName}" berhasil diperbarui.` });
      } else {
        await api.createUser(payload);
        setFeedback({ type: 'success', text: `Pengguna "${userName}" berhasil ditambahkan.` });
      }
      setUserModalOpen(false);
      await loadAll();
    } catch (err) {
      setUserError(err.message);
    }
  }

  async function handleDeleteUser(user) {
    if (!window.confirm(`Hapus pengguna "${user.name}" (${user.email})?`)) return;
    try {
      await api.deleteUser(user.id);
      setFeedback({ type: 'success', text: `Pengguna "${user.name}" berhasil dihapus.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const approvedCount = bookings.filter((b) => b.status === 'approved').length;

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchDate = !dateFilter || b.date === dateFilter;
    return matchStatus && matchDate;
  });

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Total Ruangan</p>
          <p className="stat-value">{rooms.length}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Total Pengguna</p>
          <p className="stat-value">{users.length}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Menunggu Persetujuan</p>
          <p className="stat-value" style={{ color: 'var(--warning)' }}>
            {pendingCount}
          </p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Pemesanan Disetujui</p>
          <p className="stat-value" style={{ color: 'var(--success)' }}>
            {approvedCount}
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          Kelola Pemesanan ({bookings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'rooms' ? 'active' : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          Kelola Ruangan ({rooms.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Kelola Pengguna ({users.length})
        </button>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{feedback.text}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFeedback({ type: '', text: '' })}
          >
            Tutup
          </button>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="card">
          <div className="toolbar">
            <div className="filter-group">
              <div className="field">
                <label htmlFor="admin-status">Filter Status</label>
                <select
                  id="admin-status"
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">Semua Status</option>
                  <option value="pending">Menunggu</option>
                  <option value="approved">Disetujui</option>
                  <option value="rejected">Ditolak</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="admin-date">Filter Tanggal</label>
                <input
                  id="admin-date"
                  className="input"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
              {dateFilter && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDateFilter('')}
                >
                  Reset Tanggal
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadAll}
              disabled={loading}
            >
              {loading ? 'Memuat...' : 'Segarkan'}
            </button>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="empty-state">Tidak ada data pemesanan untuk filter ini.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Pemesan</th>
                    <th>Ruangan</th>
                    <th>Jadwal</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>
                        <strong>{b.user_name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {b.user_email}
                        </div>
                      </td>
                      <td>{b.room_name}</td>
                      <td>
                        <div>{b.date}</div>
                        <small style={{ color: 'var(--text-muted)' }}>
                          {b.start_time} – {b.end_time}
                        </small>
                      </td>
                      <td>
                        <span className={`status-badge ${b.status}`}>
                          {STATUS_LABEL[b.status] || b.status}
                        </span>
                      </td>
                      <td>
                        <div className="actions-row">
                          {b.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleBookingStatus(b, 'approved')}
                            >
                              Setujui
                            </button>
                          )}
                          {b.status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleBookingStatus(b, 'rejected')}
                            >
                              Tolak
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDeleteBooking(b)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'rooms' && (
        <div className="card">
          <div className="toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Daftar Ruangan Belajar</h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Tambah, ubah, atau hapus data ruangan beserta fasilitasnya.
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => openRoomModal(null)}>
              + Tambah Ruangan
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Ruangan</th>
                  <th>Kapasitas</th>
                  <th>Fasilitas</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>{r.capacity} orang</td>
                    <td>{r.facilities || '-'}</td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openRoomModal(r)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteRoom(r)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <div className="toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Daftar Pengguna</h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Kelola akun mahasiswa dan admin pengelola ruangan.
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => openUserModal(null)}>
              + Tambah Pengguna
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Peran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`role-pill ${u.role}`}>
                        {u.role === 'admin' ? 'Admin' : 'Mahasiswa'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openUserModal(u)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={u.id === currentUser.id}
                          title={
                            u.id === currentUser.id
                              ? 'Tidak dapat menghapus akun yang sedang login'
                              : 'Hapus pengguna'
                          }
                          onClick={() => handleDeleteUser(u)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {roomModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRoom ? 'Edit Data Ruangan' : 'Tambah Ruangan Baru'}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRoomModalOpen(false)}
              >
                ✕
              </button>
            </div>
            {roomError && <div className="alert alert-error">{roomError}</div>}
            <form className="modal-form" onSubmit={handleRoomSubmit}>
              <div className="field">
                <label htmlFor="room-name">Nama Ruangan</label>
                <input
                  id="room-name"
                  className="input"
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Contoh: Ruang Diskusi A-102"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="room-cap">Kapasitas (orang)</label>
                <input
                  id="room-cap"
                  className="input"
                  type="number"
                  min="1"
                  value={roomCapacity}
                  onChange={(e) => setRoomCapacity(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="room-fac">Fasilitas (pisahkan dengan koma)</label>
                <input
                  id="room-fac"
                  className="input"
                  type="text"
                  value={roomFacilities}
                  onChange={(e) => setRoomFacilities(e.target.value)}
                  placeholder="Wi-Fi, AC, Proyektor, Papan Tulis"
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRoomModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {userModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingUser ? 'Edit Data Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setUserModalOpen(false)}
              >
                ✕
              </button>
            </div>
            {userError && <div className="alert alert-error">{userError}</div>}
            <form className="modal-form" onSubmit={handleUserSubmit}>
              <div className="field">
                <label htmlFor="user-name">Nama Lengkap</label>
                <input
                  id="user-name"
                  className="input"
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="user-email">Email</label>
                <input
                  id="user-email"
                  className="input"
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="user-role">Peran</label>
                <select
                  id="user-role"
                  className="select"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                >
                  <option value="student">Mahasiswa (student)</option>
                  <option value="admin">Admin (admin)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="user-pass">
                  {editingUser ? 'Kata Sandi Baru (opsional)' : 'Kata Sandi (kosongkan untuk default)'}
                </label>
                <input
                  id="user-pass"
                  className="input"
                  type="password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder={editingUser ? 'Biarkan kosong jika tidak diubah' : 'Minimal 4 karakter'}
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setUserModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
