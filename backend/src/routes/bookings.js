import { Router } from 'express';
import { requireAuth } from '../utils/auth.js';
import { timesOverlap, validateScheduleInput } from '../utils/schedule.js';

const VALID_STATUSES = new Set(['pending', 'approved', 'rejected']);

const BOOKING_SELECT = `
  SELECT
    b.id,
    b.user_id,
    b.room_id,
    b.date,
    b.start_time,
    b.end_time,
    b.status,
    u.name AS user_name,
    u.email AS user_email,
    r.name AS room_name,
    r.capacity AS room_capacity,
    r.facilities AS room_facilities
  FROM bookings b
  JOIN users u ON u.id = b.user_id
  JOIN rooms r ON r.id = b.room_id
`;

function findConflictingBooking(db, roomId, date, startTime, endTime, excludeBookingId = null) {
  const candidates = db
    .prepare(
      "SELECT id, start_time, end_time, status FROM bookings WHERE room_id = ? AND date = ? AND status != 'rejected'"
    )
    .all(roomId, date);

  return candidates.find(
    (b) => b.id !== excludeBookingId && timesOverlap(startTime, endTime, b.start_time, b.end_time)
  );
}

export function createBookingsRouter(db) {
  const router = Router();

  router.get('/', requireAuth, (req, res) => {
    const clauses = [];
    const params = [];

    if (req.user.role === 'student') {
      clauses.push('b.user_id = ?');
      params.push(req.user.id);
    } else if (req.query.user_id) {
      clauses.push('b.user_id = ?');
      params.push(Number(req.query.user_id));
    }

    if (req.query.room_id) {
      clauses.push('b.room_id = ?');
      params.push(Number(req.query.room_id));
    }
    if (req.query.date) {
      clauses.push('b.date = ?');
      params.push(String(req.query.date));
    }
    if (req.query.status && VALID_STATUSES.has(String(req.query.status))) {
      clauses.push('b.status = ?');
      params.push(String(req.query.status));
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`${BOOKING_SELECT} ${whereSql} ORDER BY b.date DESC, b.start_time ASC, b.id DESC`)
      .all(...params);

    return res.json(rows);
  });

  router.get('/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pemesanan tidak valid.' });
    }

    const booking = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Pemesanan tidak ditemukan.' });
    }
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin melihat pemesanan ini.' });
    }
    return res.json(booking);
  });

  router.post('/', requireAuth, (req, res) => {
    const requestedUserId =
      req.body?.user_id !== undefined ? Number(req.body.user_id) : req.user.id;

    if (req.user.role === 'student' && requestedUserId !== req.user.id) {
      return res.status(403).json({ error: 'Mahasiswa hanya dapat membuat pemesanan untuk diri sendiri.' });
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(requestedUserId);
    if (!user) {
      return res.status(404).json({ error: 'Data pengguna tidak ditemukan.' });
    }

    const roomId = Number(req.body?.room_id);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      return res.status(400).json({ error: 'ID ruangan tidak valid.' });
    }
    const room = db.prepare('SELECT id, name FROM rooms WHERE id = ?').get(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Data ruangan tidak ditemukan.' });
    }

    const date = String(req.body?.date ?? '').trim();
    const startTime = String(req.body?.start_time ?? '').trim();
    const endTime = String(req.body?.end_time ?? '').trim();

    const scheduleError = validateScheduleInput(date, startTime, endTime);
    if (scheduleError) {
      return res.status(400).json({ error: scheduleError });
    }

    const conflict = findConflictingBooking(db, roomId, date, startTime, endTime);
    if (conflict) {
      return res.status(409).json({
        error: `Jadwal bentrok! ${room.name} sudah dipesan pada ${date} pukul ${conflict.start_time}–${conflict.end_time}.`,
      });
    }

    let status = 'pending';
    if (req.user.role === 'admin' && req.body?.status && VALID_STATUSES.has(req.body.status)) {
      status = req.body.status;
    }

    const result = db
      .prepare(
        'INSERT INTO bookings (user_id, room_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(requestedUserId, roomId, date, startTime, endTime, status);

    const created = db
      .prepare(`${BOOKING_SELECT} WHERE b.id = ?`)
      .get(Number(result.lastInsertRowid));
    return res.status(201).json(created);
  });

  router.put('/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pemesanan tidak valid.' });
    }

    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Pemesanan tidak ditemukan.' });
    }

    if (req.user.role !== 'admin' && existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengubah pemesanan ini.' });
    }

    if (req.user.role === 'student' && req.body?.status !== undefined && req.body.status !== existing.status) {
      return res.status(403).json({ error: 'Hanya admin yang dapat menyetujui atau menolak pemesanan.' });
    }

    const nextRoomId =
      req.body?.room_id !== undefined ? Number(req.body.room_id) : existing.room_id;
    const nextDate =
      req.body?.date !== undefined ? String(req.body.date).trim() : existing.date;
    const nextStartTime =
      req.body?.start_time !== undefined ? String(req.body.start_time).trim() : existing.start_time;
    const nextEndTime =
      req.body?.end_time !== undefined ? String(req.body.end_time).trim() : existing.end_time;

    const scheduleChanged =
      nextRoomId !== existing.room_id ||
      nextDate !== existing.date ||
      nextStartTime !== existing.start_time ||
      nextEndTime !== existing.end_time;

    if (req.user.role === 'student' && existing.status === 'rejected' && scheduleChanged) {
      return res.status(400).json({
        error: 'Pemesanan yang sudah ditolak tidak dapat diubah jadwalnya. Silakan buat pemesanan baru.',
      });
    }

    let nextStatus = existing.status;
    if (req.user.role === 'admin' && req.body?.status !== undefined) {
      const candidateStatus = String(req.body.status).trim();
      if (!VALID_STATUSES.has(candidateStatus)) {
        return res.status(400).json({ error: "Status harus 'pending', 'approved', atau 'rejected'." });
      }
      nextStatus = candidateStatus;
    } else if (req.user.role === 'student' && scheduleChanged && existing.status === 'approved') {
      // Changing an approved booking schedule requires admin re-approval.
      nextStatus = 'pending';
    }

    const room = db.prepare('SELECT id, name FROM rooms WHERE id = ?').get(nextRoomId);
    if (!room) {
      return res.status(404).json({ error: 'Data ruangan tidak ditemukan.' });
    }

    const scheduleError = validateScheduleInput(nextDate, nextStartTime, nextEndTime);
    if (scheduleError) {
      return res.status(400).json({ error: scheduleError });
    }

    if (nextStatus !== 'rejected') {
      const conflict = findConflictingBooking(
        db,
        nextRoomId,
        nextDate,
        nextStartTime,
        nextEndTime,
        id
      );
      if (conflict) {
        return res.status(409).json({
          error: `Jadwal bentrok! ${room.name} sudah dipesan pada ${nextDate} pukul ${conflict.start_time}–${conflict.end_time}.`,
        });
      }
    }

    db.prepare(
      'UPDATE bookings SET room_id = ?, date = ?, start_time = ?, end_time = ?, status = ? WHERE id = ?'
    ).run(nextRoomId, nextDate, nextStartTime, nextEndTime, nextStatus, id);

    const updated = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id);
    return res.json(updated);
  });

  router.delete('/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pemesanan tidak valid.' });
    }

    const existing = db.prepare('SELECT id, user_id FROM bookings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Pemesanan tidak ditemukan.' });
    }

    if (req.user.role !== 'admin' && existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin membatalkan pemesanan ini.' });
    }

    db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
    return res.json({ message: 'Pemesanan berhasil dibatalkan.', id });
  });

  return router;
}
