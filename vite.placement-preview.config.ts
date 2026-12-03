import { defineConfig } from 'vite';
import base from './vite.config';

export default defineConfig({
  ...base,
  publicDir: false,
  build: {
    outDir: '../combined/placement-dist',
    assetsDir: 'placement-assets',
    rollupOptions: { input: 'placement-sprint/index.html' },
  },
});
