import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { stadiumDataPlugin } from './plugins/stadiumDataPlugin.ts';

/*
 * Two pages:
 *  - index.html        the React stadium discovery site (map, stadium profiles, matches, players, food)
 *  - stadium-3d.html   the original Three.js seat-view and booking engine, unchanged (?venue=<id>)
 */
export default defineConfig({
  plugins: [react(), tailwindcss(), stadiumDataPlugin()],
  server: { port: 5173 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        stadium3d: resolve(import.meta.dirname, 'stadium-3d.html'),
      },
    },
  },
});
