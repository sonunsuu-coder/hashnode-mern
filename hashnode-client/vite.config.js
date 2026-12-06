import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server proxies /api to the Express backend, so the browser only ever
// talks to one origin and no CORS setup is needed locally.
export default defineConfig({
  plugins: [react()],
  server: {
    // '::' listens on IPv6 and IPv4 (dual-stack), so both http://localhost:5173
    // and http://127.0.0.1:5173 work. Vite's default 'localhost' can bind to
    // ::1 only, which shows up as ERR_CONNECTION_REFUSED in some browsers.
    host: '::',
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/.tmp/**'],
    },
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
