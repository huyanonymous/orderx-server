// Full-Stack OrderX Node Server — Native WebSocket (/ws) + Background Sync Worker + Dedicated /admin Panel
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(k in process.env)) process.env[k] = v;
  }
}

import apiRouter from './api/index.js';
import { attachWebSocketServer } from './lib/realtime.js';
import { maybeAutoSync } from './lib/sync.js';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

async function requestHandler(req, res) {
  const urlObj = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = urlObj.pathname;

  if (pathname.startsWith('/api/')) return apiRouter(req, res);

  // Serve static assets from public/
  const safePath = pathname.replace(/\.\./g, '');
  const fullPath = path.join(PUBLIC_DIR, safePath === '/' ? 'index.html' : safePath);
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    const ext = path.extname(fullPath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    return fs.createReadStream(fullPath).pipe(res);
  }

  // Standalone Dedicated Admin Panel (/admin & /admin/* -> public/admin.html)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return fs.createReadStream(path.join(PUBLIC_DIR, 'admin.html')).pipe(res);
  }

  // User App SPA fallback -> public/index.html
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return fs.createReadStream(path.join(PUBLIC_DIR, 'index.html')).pipe(res);
}

if (!process.env.VERCEL) {
  const server = http.createServer(requestHandler);
  attachWebSocketServer(server);
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`OrderX v4 (WS + Standalone Admin) running at http://127.0.0.1:${PORT}`);
  });
  // Decoupled background sync loop (never blocks tab switches or HTTP requests!)
  setInterval(() => {
    maybeAutoSync(null, { maxWaitMs: 0 }).catch(() => {});
  }, 15000);
}

export default requestHandler;
