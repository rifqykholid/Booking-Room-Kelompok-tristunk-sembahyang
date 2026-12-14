import { createApp } from './app.js';
import { config } from './config.js';
import { createDatabase } from './db.js';

const db = createDatabase(config.dbPath);
const app = createApp(db);

app.listen(config.port, () => {
  console.log(`Booking Ruang Belajar API berjalan di port ${config.port}`);
});
