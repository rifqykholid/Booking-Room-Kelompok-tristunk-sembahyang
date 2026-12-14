import { Router } from 'express';
import { config } from '../config.js';
import { hashPassword, requireAuth, requireRole } from '../utils/auth.js';

const VALID_ROLES = new Set(['student', 'admin']);

export function createUsersRouter(db) {
  const router = Router();

  router.get('/', requireRole('admin'), (_req, res) => {
    const users = db
      .prepare('SELECT id, name, email, role FROM users ORDER BY id ASC')
      .all();
    return res.json(users);
  });

  router.get('/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    }
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin mengakses data pengguna ini.' });
    }

    const user = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(id);
    if (!user) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    return res.json(user);
  });

  router.post('/', requireRole('admin'), (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const role = String(req.body?.role ?? 'student').trim();
    const password = String(req.body?.password ?? config.defaultUserPassword);

    if (!name || !email) {
      return res.status(400).json({ error: 'Nama dan email wajib diisi.' });
    }
    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({ error: "Peran (role) harus 'student' atau 'admin'." });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Kata sandi minimal 4 karakter.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh pengguna lain.' });
    }

    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, hashPassword(password), role);

    const created = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    return res.status(201).json(created);
  });

  router.put('/:id', requireRole('admin'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    }

    const existing = db
      .prepare('SELECT id, name, email, password_hash, role FROM users WHERE id = ?')
      .get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const email =
      req.body?.email !== undefined ? String(req.body.email).trim().toLowerCase() : existing.email;
    const role = req.body?.role !== undefined ? String(req.body.role).trim() : existing.role;
    const password = req.body?.password ? String(req.body.password) : null;

    if (!name || !email) {
      return res.status(400).json({ error: 'Nama dan email tidak boleh kosong.' });
    }
    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({ error: "Peran (role) harus 'student' atau 'admin'." });
    }

    const duplicate = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?')
      .get(email, id);
    if (duplicate) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh pengguna lain.' });
    }

    const nextHash = password ? hashPassword(password) : existing.password_hash;
    db.prepare('UPDATE users SET name = ?, email = ?, password_hash = ?, role = ? WHERE id = ?').run(
      name,
      email,
      nextHash,
      role,
      id
    );

    const updated = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id);
    return res.json(updated);
  });

  router.delete('/:id', requireRole('admin'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    }
    if (req.user.id === id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang aktif login.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return res.json({ message: 'Pengguna berhasil dihapus.', id });
  });

  return router;
}
