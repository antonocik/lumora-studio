import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentHealth, handleAgent } from './agent-proxy.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const port = Number(process.env.PORT || 12000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
};

http
  .createServer((request, response) => {
    const parsed = new URL(request.url || '/', 'http://localhost');
    if (parsed.pathname === '/api/agent/health') {
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(JSON.stringify(agentHealth()));
      return;
    }
    if (parsed.pathname === '/api/agent') {
      void handleAgent(request, response);
      return;
    }
    let urlPath;
    try {
      urlPath = decodeURIComponent((request.url || '/').split('?')[0]);
    } catch {
      response.writeHead(400);
      response.end('Bad Request');
      return;
    }
    let filePath = path.join(root, urlPath === '/' ? 'index.html' : urlPath);

    if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
      response.writeHead(403);
      response.end('Forbidden');
      return;
    }
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = path.join(root, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const isAsset = filePath.includes(`${path.sep}assets${path.sep}`);
    response.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    createReadStream(filePath).pipe(response);
  })
  .listen(port, '0.0.0.0', () => {
    console.log(`Lumora studio running on http://0.0.0.0:${port}`);
  });
