import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const buildDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date());

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: { __BUILD_DATE__: JSON.stringify(buildDate) },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' }, // Spring Boot during development
    fs: { allow: ['..'] },                       // lets src/data/tools.js import ../convertly-backend/.../tools.json
  },
  build: {
    outDir: mode === 'static' ? 'dist' : '../convertly-backend/src/main/resources/static', // 'static' = free static hosting (npm run build:static); otherwise Spring Boot serves it
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500, // heic2any is ~1.3 MB but loads only on the HEIC page
    rollupOptions: {
      output: {
        manualChunks: { react: ['react', 'react-dom', 'react-router-dom'] },
        // The PDF.js worker ships as .mjs; serve it as .js so every server sends a JavaScript MIME type.
        assetFileNames: (info) => (info.name?.endsWith('.mjs') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
}));
