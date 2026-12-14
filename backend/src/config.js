import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Satu-satunya tempat back-end membaca environment variable (12-factor: Config).
const BACKEND_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Environment variable ${name} wajib diisi (lihat backend/.env.example).`);
  }
  return value;
}

function positiveNumber(name) {
  const value = Number(required(name));
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Environment variable ${name} harus berupa angka positif.`);
  }
  return value;
}

const dbPath = required('DB_PATH');
const seedDemoData = process.env.SEED_DEMO_DATA === 'true';

export const config = Object.freeze({
  port: positiveNumber('PORT'),
  dbPath: dbPath === ':memory:' ? dbPath : path.resolve(BACKEND_ROOT, dbPath),
  authSecret: required('AUTH_SECRET'),
  tokenTtlMs: positiveNumber('TOKEN_TTL_HOURS') * 60 * 60 * 1000,
  corsOrigins: required('CORS_ORIGIN').split(',').map((origin) => origin.trim()),
  defaultUserPassword: required('DEFAULT_USER_PASSWORD'),
  seedDemoData,
  seedAdminPassword: seedDemoData ? required('SEED_ADMIN_PASSWORD') : null,
  seedStudentPassword: seedDemoData ? required('SEED_STUDENT_PASSWORD') : null,
});
