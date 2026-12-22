import { defineConfig } from 'vite';

// base './' lets the same build run from GitHub Pages (/portfolio/), Vercel, or a file preview.
export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0, reportCompressedSize: true },
});
