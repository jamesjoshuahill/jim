import { defineConfig } from 'vite';

export default defineConfig({
  // Relative, so the built game also loads from the /jim/ subpath on GitHub Pages.
  base: './',
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  // Phaser itself is over a megabyte, so the default warning only makes noise.
  build: { chunkSizeWarningLimit: 2500 },
});
