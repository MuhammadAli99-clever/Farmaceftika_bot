import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Lokal ishlab chiqish: `npm run dev:api` 3001-portda API'ni ishga tushiradi
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: { target: 'es2020', sourcemap: false },
});
