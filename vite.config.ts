import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Sonar — Vite config.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: /^cross-fetch(\/.*)?$/,
        replacement: path.resolve(__dirname, 'src/lib/crossFetchShim.ts'),
      },
    ],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
});
