import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (!env.VITE_API_URL) {
    throw new Error('VITE_API_URL wajib diisi (lihat frontend/.env.example).');
  }

  return {
    plugins: [react()],
    server: { port: Number(env.FRONTEND_PORT || 5173) },
    preview: { port: Number(env.FRONTEND_PREVIEW_PORT || 4173) },
  };
});
