import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { BUILD } from './scripts/build-info.mjs';

export default defineConfig({
  plugins: [react()],
  // Version and commit shown in the footer (see scripts/build-info.mjs).
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(BUILD.version),
    'import.meta.env.VITE_APP_COMMIT': JSON.stringify(BUILD.commit),
  },
  server: { proxy: { '/api': 'http://localhost:4173' } },
});
