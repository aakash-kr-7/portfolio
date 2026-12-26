import { defineConfig } from 'vite';
import stories from './tooling/stories.ts';

// base './' lets the same build run from GitHub Pages (/portfolio/), Vercel, or a file preview.
export default defineConfig({
  base: './',
  plugins: [stories()],
  build: { target: 'es2020', assetsInlineLimit: 0, reportCompressedSize: true },
});
