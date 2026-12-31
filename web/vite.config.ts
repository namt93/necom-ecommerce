import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: {
      '/api/products': {
        target: 'http://localhost:3012',
        changeOrigin: true,
      },
      '/api/users': {
        target: 'http://localhost:3013',
        changeOrigin: true,
      },
      '/api/cart': {
        target: 'http://localhost:3011',
        changeOrigin: true,
      },
      '/api/addresses': {
        target: 'http://localhost:3013',
        changeOrigin: true,
      },
    },
  },
});
