import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { hashPassword } from './utils/auth.js';

/**
 * Initialize a SQLite database connection, create schema tables, and seed initial data if empty.
 * @param {string} dbPath Path to SQLite file or ':memory:'
 * @returns {DatabaseSync}
 */
export function createDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL CHECK(capacity > 0),
      facilities TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  if (config.seedDemoData) seedInitialData(db);
  return db;
}

/**
 * Seed default users, rooms, and sample bookings when database is freshly created (SEED_DEMO_DATA=true).
 * @param {DatabaseSync} db
 */
function seedInitialData(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    insertUser.run('Admin Kampus', 'admin@kampus.ac.id', hashPassword(config.seedAdminPassword), 'admin');
    insertUser.run('Budi Santoso', 'budi@mahasiswa.ac.id', hashPassword(config.seedStudentPassword), 'student');
    insertUser.run('Siti Rahma', 'siti@mahasiswa.ac.id', hashPassword(config.seedStudentPassword), 'student');
  }

  const roomCount = db.prepare('SELECT COUNT(*) AS count FROM rooms').get().count;
  if (roomCount === 0) {
    const insertRoom = db.prepare(
      'INSERT INTO rooms (name, capacity, facilities) VALUES (?, ?, ?)'
    );
    insertRoom.run('Ruang Diskusi A-101', 6, 'Wi-Fi, AC, Papan Tulis, Stop Kontak');
    insertRoom.run('Ruang Kolaborasi B-202', 12, 'Wi-Fi, AC, Proyektor, Papan Tulis, Smart TV');
    insertRoom.run('Ruang Tenang C-301', 4, 'Wi-Fi, AC, Lampu Baca, Stop Kontak');
    insertRoom.run('Ruang Seminar Mini D-104', 20, 'Wi-Fi, AC, Proyektor, Sound System, Papan Tulis');
  }

  const bookingCount = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  if (bookingCount === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const insertBooking = db.prepare(
      'INSERT INTO bookings (user_id, room_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertBooking.run(2, 1, today, '09:00', '11:00', 'approved');
    insertBooking.run(3, 2, today, '13:00', '15:00', 'pending');
  }
}
