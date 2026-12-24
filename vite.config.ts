import { defineConfig, type Plugin } from 'vite';

/**
 * Browsers fetch every video poster at once, even far down the page, and those pictures compete with
 * the fonts and scripts the first screen needs. This holds them back; src/motion/media.ts sets each
 * one as its video comes near the screen.
 */
const latePosters: Plugin = {
  name: 'late-posters',
  transformIndexHtml: (html) => html.replace(/(<video data-src="[^"]*") poster=/g, '$1 data-poster='),
};

// base './' lets the same build run from GitHub Pages (/portfolio/), Vercel, or a file preview.
export default defineConfig({
  base: './',
  plugins: [latePosters],
  build: { target: 'es2020', assetsInlineLimit: 0, reportCompressedSize: true },
});
