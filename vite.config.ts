import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { agentHealth, handleAgent } from './agent-proxy.mjs';

export default defineConfig({
  // GitHub Pages serves the build from /lumora-studio/
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    {
      name: 'lumora-agent-proxy',
      configureServer(server) {
        server.middlewares.use('/api/agent/health', (_request, response) => {
          response.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          });
          response.end(JSON.stringify(agentHealth()));
        });
        server.middlewares.use('/api/agent', (request, response) => {
          void handleAgent(request, response);
        });
      },
    },
  ],
  server: { host: '0.0.0.0', port: 12000, strictPort: true },
  preview: { host: '0.0.0.0', port: 12000, strictPort: true },
});
