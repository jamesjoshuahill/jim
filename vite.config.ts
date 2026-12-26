import { defineConfig } from 'vite';

export default defineConfig({
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  // Phaser itself is over a megabyte, so the default warning only makes noise.
  build: { chunkSizeWarningLimit: 2500 },
});
