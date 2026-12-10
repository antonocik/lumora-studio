import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleAiImage } from './ai-proxy.mjs';

export default defineConfig({
  // GitHub Pages serves the build from /lumora-studio/
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    {
      name: 'lumora-ai-proxy',
      configureServer(server) {
        server.middlewares.use('/api/ai-image', (request, response) => {
          const requestUrl = (request as { url?: string }).url || '/';
          void handleAiImage(request, response, new URL(requestUrl, 'http://localhost'));
        });
      },
    },
  ],
  server: { host: '0.0.0.0', port: 12000, strictPort: true },
  preview: { host: '0.0.0.0', port: 12000, strictPort: true },
});
