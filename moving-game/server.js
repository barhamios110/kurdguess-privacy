// Opens the game on this computer:  npm start
// It also passes messages between two friends who play with a code. For friends on other computers start it with HOST=0.0.0.0
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), PORT = Number(process.env.PORT) || 3100, HOST = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  let name; try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  const file = path.normalize(path.join(ROOT, name === '/' ? 'index.html' : name));
  const data = file.startsWith(ROOT + path.sep) && await readFile(file).catch(() => null);
  if (!data) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(data);
});

/* games: code -> { host, guest }. Nothing is stored. */
const games = new Map(), MOST = 32768;
const frame = (text, op = 1) => { const b = Buffer.from(text), h = b.length < 126 ? Buffer.from([128 | op, b.length]) : Buffer.from([128 | op, 126, b.length >> 8, b.length & 255]); return Buffer.concat([h, b]); };
const tell = (s, m) => s && !s.destroyed && s.writableLength < 200000 && s.write(frame(JSON.stringify(m)));
server.on('upgrade', (req, s) => {
  s.on('error', () => s.destroy()); let u, same; try { u = new URL(req.url, 'http://x'); same = !req.headers.origin || new URL(req.headers.origin).host === req.headers.host; } catch { return s.destroy(); }
  const code = u.searchParams.get('code') || '', role = u.searchParams.get('role'), key = req.headers['sec-websocket-key'];
  if (u.pathname !== '/play' || !/^[A-Z0-9]{5}$/.test(code) || !['host', 'guest'].includes(role) || !key || !same) return s.destroy();
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); s.setNoDelay(true);
  let game = games.get(code); const no = why => { tell(s, why); s.end(); };
  if (role === 'host') { if (game || games.size > 500) return no('full'); games.set(code, game = {}); } else if (!game) return no('none'); else if (game.guest) return no('full');
  game[role] = s; tell(s, 'ready'); if (role === 'guest') { tell(s, 'in'); tell(game.host, 'in'); }
  const other = () => game[role === 'host' ? 'guest' : 'host'], leave = () => { if (game[role] !== s) return; game[role] = null; tell(other(), 'out'); if (role === 'host') { games.delete(code); game.guest?.end(); } };
  let buf = Buffer.alloc(0); s.setTimeout(30000, () => s.destroy()); s.on('close', leave); s.on('end', () => s.end());
  s.on('data', d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 6) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2; if (n === 126) { if (buf.length < 8) return; n = buf.readUInt16BE(2); at = 4; } if (n > MOST || !(buf[1] & 128) || !(buf[0] & 128)) return s.destroy(); if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3]; buf = buf.subarray(at + 4 + n);
      if (op === 8) return s.end(); if (op === 9) s.write(frame(body, 10)); if (op !== 1) continue; const o = other(); if (o && !o.destroyed && o.writableLength < 200000 && body[0] === 123) o.write(frame(body));
    }
  });
});
server.listen(PORT, HOST, () => console.log(`\n  Wara Wara:  http://localhost:${PORT}\n`));
