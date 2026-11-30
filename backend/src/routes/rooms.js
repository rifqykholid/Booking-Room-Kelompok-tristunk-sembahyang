import { Router } from 'express';
import { requireRole } from '../utils/auth.js';
import { buildDailySlots, isValidDate } from '../utils/schedule.js';

function normalizeFacilities(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(', ');
  }
  return String(raw ?? '').trim();
}

export function createRoomsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const date = req.query.date ? String(req.query.date).trim() : null;
    if (date && !isValidDate(date)) {
      return res.status(400).json({ error: 'Format parameter date harus YYYY-MM-DD.' });
    }

    const rooms = db
      .prepare('SELECT id, name, capacity, facilities FROM rooms ORDER BY id ASC')
      .all();

    if (!date) {
      return res.json(rooms);
    }

    const bookingsStmt = db.prepare(
      'SELECT id, start_time, end_time, status FROM bookings WHERE room_id = ? AND date = ? ORDER BY start_time ASC'
    );

    const enriched = rooms.map((room) => {
      const bookings = bookingsStmt.all(room.id, date);
      return {
        ...room,
        date,
        slots: buildDailySlots(bookings),
      };
    });

    return res.json(enriched);
  });

  router.get('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID ruangan tidak valid.' });
    }

    const room = db
      .prepare('SELECT id, name, capacity, facilities FROM rooms WHERE id = ?')
      .get(id);
    if (!room) {
      return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
    }

    const date = req.query.date ? String(req.query.date).trim() : null;
    if (date) {
      if (!isValidDate(date)) {
        return res.status(400).json({ error: 'Format parameter date harus YYYY-MM-DD.' });
      }
      const bookings = db
        .prepare(
          'SELECT id, start_time, end_time, status FROM bookings WHERE room_id = ? AND date = ? ORDER BY start_time ASC'
        )
        .all(id, date);
      return res.json({
        ...room,
        date,
        slots: buildDailySlots(bookings),
      });
    }

    return res.json(room);
  });

  router.post('/', requireRole('admin'), (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const capacity = Number(req.body?.capacity);
    const facilities = normalizeFacilities(req.body?.facilities);

    if (!name) {
      return res.status(400).json({ error: 'Nama ruangan wajib diisi.' });
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'Kapasitas ruangan harus bilangan bulat positif.' });
    }

    const result = db
      .prepare('INSERT INTO rooms (name, capacity, facilities) VALUES (?, ?, ?)')
      .run(name, capacity, facilities);

    const created = db
      .prepare('SELECT id, name, capacity, facilities FROM rooms WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    return res.status(201).json(created);
  });

  router.put('/:id', requireRole('admin'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID ruangan tidak valid.' });
    }

    const existing = db
      .prepare('SELECT id, name, capacity, facilities FROM rooms WHERE id = ?')
      .get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const capacity =
      req.body?.capacity !== undefined ? Number(req.body.capacity) : existing.capacity;
    const facilities =
      req.body?.facilities !== undefined
        ? normalizeFacilities(req.body.facilities)
        : existing.facilities;

    if (!name) {
      return res.status(400).json({ error: 'Nama ruangan tidak boleh kosong.' });
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'Kapasitas ruangan harus bilangan bulat positif.' });
    }

    db.prepare('UPDATE rooms SET name = ?, capacity = ?, facilities = ? WHERE id = ?').run(
      name,
      capacity,
      facilities,
      id
    );

    const updated = db
      .prepare('SELECT id, name, capacity, facilities FROM rooms WHERE id = ?')
      .get(id);
    return res.json(updated);
  });

  router.delete('/:id', requireRole('admin'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID ruangan tidak valid.' });
    }

    const existing = db.prepare('SELECT id FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
    }

    db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
    return res.json({ message: 'Ruangan berhasil dihapus.', id });
  });

  return router;
}
