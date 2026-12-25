// The Seoul-wide test page: npx vite build -c tools/seoul-city/vite.config.mjs
// (tiles are copied in beside it afterwards; see README.md).
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root: here,
  base: './',
  publicDir: false,
  define: { __BUILD_ID__: '"seoul-city"' },
  worker: { format: 'es' },
  build: { outDir: process.env.OUT || here + 'dist', emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
