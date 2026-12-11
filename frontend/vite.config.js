import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the UI runs on :5173 and forwards /api to the backend, so the
// browser only ever talks to one origin and never sees n8n URLs.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.API_URL || 'http://localhost:4000', changeOrigin: false },
    },
  },
  build: { outDir: 'dist', sourcemap: false, target: ['es2019', 'safari13'], cssTarget: 'safari13' },
});
