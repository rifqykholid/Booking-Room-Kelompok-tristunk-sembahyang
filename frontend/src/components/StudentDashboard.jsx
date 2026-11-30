import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const HOUR_OPTIONS = Array.from({ length: 13 }, (_, idx) => {
  const hour = idx + 8;
  return `${String(hour).padStart(2, '0')}:00`;
});

const STATUS_LABEL = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('rooms');
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [searchTerm, setSearchTerm] = useState('');
  const [minCapacity, setMinCapacity] = useState('');

  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Booking / Reschedule modal state
  const [modalMode, setModalMode] = useState(null); // 'create' | 'reschedule' | null
  const [activeBookingId, setActiveBookingId] = useState(null);
  const [formRoomId, setFormRoomId] = useState('');
  const [formDate, setFormDate] = useState(todayIso());
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('10:00');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadData(dateToLoad = selectedDate) {
    setLoading(true);
    try {
      const [roomsData, bookingsData] = await Promise.all([
        api.getRooms(dateToLoad),
        api.getBookings(),
      ]);
      setRooms(roomsData);
      setBookings(bookingsData);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate]);

  function openCreateModal(room, slot) {
    setModalMode('create');
    setActiveBookingId(null);
    setFormRoomId(String(room.id));
    setFormDate(selectedDate);
    setFormStartTime(slot ? slot.start_time : '09:00');
    setFormEndTime(slot ? slot.end_time : '10:00');
    setModalError('');
  }

  function openRescheduleModal(booking) {
    setModalMode('reschedule');
    setActiveBookingId(booking.id);
    setFormRoomId(String(booking.room_id));
    setFormDate(booking.date);
    setFormStartTime(booking.start_time);
    setFormEndTime(booking.end_time);
    setModalError('');
  }

  async function handleModalSubmit(e) {
    e.preventDefault();
    setModalError('');
    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        await api.createBooking({
          room_id: Number(formRoomId),
          date: formDate,
          start_time: formStartTime,
          end_time: formEndTime,
        });
        setFeedback({
          type: 'success',
          text: 'Pemesanan berhasil dibuat dan menunggu persetujuan admin.',
        });
      } else if (modalMode === 'reschedule' && activeBookingId) {
        await api.updateBooking(activeBookingId, {
          room_id: Number(formRoomId),
          date: formDate,
          start_time: formStartTime,
          end_time: formEndTime,
        });
        setFeedback({
          type: 'success',
          text: 'Jadwal pemesanan berhasil diubah.',
        });
      }
      setModalMode(null);
      await loadData(selectedDate);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelBooking(booking) {
    const confirmed = window.confirm(
      `Batalkan pemesanan ${booking.room_name} pada ${booking.date} (${booking.start_time}–${booking.end_time})?`
    );
    if (!confirmed) return;

    try {
      await api.deleteBooking(booking.id);
      setFeedback({
        type: 'success',
        text: 'Pemesanan berhasil dibatalkan. Slot ruangan kini tersedia kembali.',
      });
      await loadData(selectedDate);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  const filteredRooms = rooms.filter((room) => {
    const matchesSearch =
      !searchTerm.trim() ||
      room.name.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      room.facilities.toLowerCase().includes(searchTerm.trim().toLowerCase());
    const matchesCapacity = !minCapacity || room.capacity >= Number(minCapacity);
    return matchesSearch && matchesCapacity;
  });

  return (
    <div>
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'rooms' ? 'active' : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          Ketersediaan &amp; Pesan Ruangan
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          Riwayat Pemesanan Saya ({bookings.length})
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

      {activeTab === 'rooms' && (
        <>
          <div className="card" style={{ marginBottom: '1.1rem' }}>
            <div className="toolbar" style={{ marginBottom: '0.75rem' }}>
              <div className="filter-group">
                <div className="field">
                  <label htmlFor="filter-date">Tanggal Pemesanan</label>
                  <input
                    id="filter-date"
                    className="input"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="filter-search">Cari Ruangan / Fasilitas</label>
                  <input
                    id="filter-search"
                    className="input"
                    type="text"
                    placeholder="Contoh: Proyektor, A-101"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="filter-cap">Kapasitas Minimal</label>
                  <input
                    id="filter-cap"
                    className="input"
                    type="number"
                    min="1"
                    placeholder="Semua"
                    value={minCapacity}
                    onChange={(e) => setMinCapacity(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => loadData(selectedDate)}
                disabled={loading}
              >
                {loading ? 'Memuat...' : 'Segarkan Slot'}
              </button>
            </div>

            <div className="legend" style={{ marginBottom: 0 }}>
              <span className="legend-item">
                <span className="dot available" /> Tersedia (klik slot untuk memesan)
              </span>
              <span className="legend-item">
                <span className="dot pending" /> Menunggu Persetujuan
              </span>
              <span className="legend-item">
                <span className="dot approved" /> Sudah Dipesan
              </span>
            </div>
          </div>

          {filteredRooms.length === 0 ? (
            <div className="card empty-state">
              Tidak ada ruangan yang sesuai dengan filter pencarian.
            </div>
          ) : (
            <div className="rooms-grid">
              {filteredRooms.map((room) => {
                const facilities = room.facilities
                  .split(',')
                  .map((f) => f.trim())
                  .filter(Boolean);
                const freeCount = (room.slots || []).filter((s) => s.available).length;

                return (
                  <div className="room-card" key={room.id}>
                    <div className="room-header">
                      <div>
                        <h3 className="room-name">{room.name}</h3>
                        <small style={{ color: 'var(--text-muted)' }}>
                          {freeCount} dari {(room.slots || []).length} slot kosong pada {selectedDate}
                        </small>
                      </div>
                      <span className="capacity-badge">{room.capacity} orang</span>
                    </div>

                    <div className="facility-list">
                      {facilities.length > 0 ? (
                        facilities.map((fac) => (
                          <span className="facility-chip" key={fac}>
                            {fac}
                          </span>
                        ))
                      ) : (
                        <span className="facility-chip">Standar</span>
                      )}
                    </div>

                    <div>
                      <p className="slots-label">Slot Waktu ({selectedDate})</p>
                      <div className="slots-grid">
                        {(room.slots || []).map((slot) => (
                          <button
                            key={slot.start_time}
                            type="button"
                            disabled={!slot.available}
                            className={`slot-btn ${slot.status}`}
                            onClick={() => openCreateModal(room, slot)}
                            title={
                              slot.available
                                ? `Pesan ${room.name} pukul ${slot.start_time}–${slot.end_time}`
                                : `Status: ${STATUS_LABEL[slot.status] || slot.status}`
                            }
                          >
                            {slot.start_time}–{slot.end_time}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => openCreateModal(room, null)}
                    >
                      Pesan Ruangan Ini
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'history' && (
        <div className="card">
          <div className="toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Riwayat Pemesanan Saya</h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Anda dapat mengubah jadwal atau membatalkan pemesanan yang aktif.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadData(selectedDate)}
            >
              Segarkan
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="empty-state">
              Belum ada pemesanan. Pilih tab Ketersediaan untuk memesan ruangan belajar.
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ruangan</th>
                    <th>Tanggal</th>
                    <th>Jam</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.room_name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Kapasitas {b.room_capacity} orang
                        </div>
                      </td>
                      <td>{b.date}</td>
                      <td>
                        {b.start_time} – {b.end_time}
                      </td>
                      <td>
                        <span className={`status-badge ${b.status}`}>
                          {STATUS_LABEL[b.status] || b.status}
                        </span>
                      </td>
                      <td>
                        <div className="actions-row">
                          {b.status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openRescheduleModal(b)}
                            >
                              Ubah Jadwal
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancelBooking(b)}
                          >
                            Batalkan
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

      {modalMode && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {modalMode === 'create' ? 'Buat Pemesanan Ruangan' : 'Ubah Jadwal Pemesanan'}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalMode(null)}
              >
                ✕
              </button>
            </div>

            {modalError && <div className="alert alert-error">{modalError}</div>}

            <form className="modal-form" onSubmit={handleModalSubmit}>
              <div className="field">
                <label htmlFor="modal-room">Ruangan</label>
                <select
                  id="modal-room"
                  className="select"
                  value={formRoomId}
                  onChange={(e) => setFormRoomId(e.target.value)}
                  required
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Kapasitas {r.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="modal-date">Tanggal</label>
                <input
                  id="modal-date"
                  className="input"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                />
              </div>

              <div className="time-row">
                <div className="field">
                  <label htmlFor="modal-start">Jam Mulai</label>
                  <select
                    id="modal-start"
                    className="select"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                  >
                    {HOUR_OPTIONS.slice(0, -1).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="modal-end">Jam Selesai</label>
                  <select
                    id="modal-end"
                    className="select"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                  >
                    {HOUR_OPTIONS.slice(1).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalMode(null)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Menyimpan...'
                    : modalMode === 'create'
                      ? 'Konfirmasi Pesan'
                      : 'Simpan Jadwal Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
