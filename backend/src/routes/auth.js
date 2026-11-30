import { Router } from 'express';
import { hashPassword, requireAuth, signToken, verifyPassword } from '../utils/auth.js';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    }

    const row = db
      .prepare('SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = ?')
      .get(email);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Email atau kata sandi salah.' });
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    };
    const token = signToken(user);

    return res.json({ token, user });
  });

  router.post('/register', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nama, email, dan kata sandi wajib diisi.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }

    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, hashPassword(password), 'student');

    const user = {
      id: Number(result.lastInsertRowid),
      name,
      email,
      role: 'student',
    };
    const token = signToken(user);

    return res.status(201).json({ token, user });
  });

  router.get('/me', requireAuth, (req, res) => {
    const user = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    return res.json({ user });
  });

  return router;
}
