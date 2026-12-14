import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { createAuthRouter } from './routes/auth.js';
import { createBookingsRouter } from './routes/bookings.js';
import { createRoomsRouter } from './routes/rooms.js';
import { createUsersRouter } from './routes/users.js';
import { attachOptionalUser } from './utils/auth.js';

/**
 * Create the configured Express application for the given SQLite database instance.
 * @param {import('node:sqlite').DatabaseSync} db
 */
export function createApp(db) {
  const app = express();

  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json());
  app.use(attachOptionalUser);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'booking-ruang-belajar-api' });
  });

  app.use('/auth', createAuthRouter(db));
  app.use('/users', createUsersRouter(db));
  app.use('/rooms', createRoomsRouter(db));
  app.use('/bookings', createBookingsRouter(db));

  // Fallback for unknown routes
  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  return app;
}
