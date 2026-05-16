import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    open: false,
  },
  // Relative base so static hosts (GitHub Pages, S3-style) work out of the box.
  base: './',
  assetsInclude: ['**/*.svg', '**/*.png'],
  build: {
    target: 'es2020',
    minify: 'terser',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-phaser': ['phaser'],
          'vendor-charts': ['recharts'],
          'vendor-state': ['zustand', 'immer', 'idb-keyval'],
          'vendor-utils': ['date-fns', 'nanoid', 'clsx', 'tailwind-merge'],
          'vendor-i18n': ['i18next', 'react-i18next'],
        },
      },
    },
  },
});
