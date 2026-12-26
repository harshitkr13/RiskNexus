import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const clientRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, clientRoot, 'VITE_API_URL');

  return {
    plugins: [react()],
    envPrefix: [],
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(VITE_API_URL ?? ''),
    },
    server: { host: 'localhost', port: 3000, strictPort: true },
    preview: { host: 'localhost', strictPort: true },
    build: { outDir: 'build' },
    test: { environment: 'jsdom' },
  };
});
