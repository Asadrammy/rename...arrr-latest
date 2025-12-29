import react from '@vitejs/plugin-react';
import path from 'path';

// Use a plain config object so we don't need a local 'vite' install just
// to import defineConfig. The globally installed Vite CLI will load this.
export default {
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1', // Use IPv4 localhost for Electron compatibility
    cors: true,
    hmr: {
      port: 5173,
      host: '127.0.0.1',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    base: './', // Use relative paths for production build
    rollupOptions: {
      output: {
        // Ensure relative paths in HTML
        assetFileNames: 'assets/[name].[ext]',
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
};

