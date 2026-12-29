// Opens the game on this computer:  npm start
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), PORT = Number(process.env.PORT) || 3100;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };
http.createServer(async (req, res) => {
  let name; try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  const file = path.normalize(path.join(ROOT, name === '/' ? 'index.html' : name));
  const data = file.startsWith(ROOT + path.sep) && await readFile(file).catch(() => null);
  if (!data) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(data);
}).listen(PORT, '127.0.0.1', () => console.log(`\n  Wara Wara:  http://localhost:${PORT}\n`));
