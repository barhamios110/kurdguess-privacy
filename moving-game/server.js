// The game and its multiplayer server in one, without any packages:  npm start
// It gives out the files in public/ and passes messages between two friends who play with a code. Nothing is stored.
// PORT (3100) and HOST (127.0.0.1; use 0.0.0.0 to let other computers in without a proxy).
import http from 'node:http';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), PORT = Number(process.env.PORT) || 3100, HOST = process.env.HOST || '127.0.0.1', WAIT = Number(process.env.WAIT) || 15000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/manifest+json; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg' }, pack = promisify(zlib.gzip), files = new Map();
/** A file, packed once and kept, until it changes on the disk. */
async function load(file) {
  const s = await stat(file).catch(() => null); if (!s?.isFile()) return null; const old = files.get(file); if (old && old.at === s.mtimeMs) return old;
  const raw = await readFile(file), type = TYPES[path.extname(file)] || 'application/octet-stream', f = { at: s.mtimeMs, raw, type, small: type.startsWith('text') ? await pack(raw) : null, tag: `"${createHash('sha1').update(raw).digest('base64url').slice(0, 20)}"` }; files.set(file, f); return f;
}
const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  let name; try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  if (name === '/health') return res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ok: true, game: 'wara-wara', games: games.size }));
  const file = path.normalize(path.join(ROOT, name === '/' ? 'index.html' : name)), f = file.startsWith(ROOT + path.sep) && !file.includes('\0') && await load(file).catch(() => null);
  if (!f) return res.writeHead(404).end('Not found');
  const head = { 'content-type': f.type, 'cache-control': 'no-cache', etag: f.tag, vary: 'accept-encoding', 'x-content-type-options': 'nosniff' };
  if ((req.headers['if-none-match'] || '').includes(f.tag)) return res.writeHead(304, head).end();
  const zip = f.small && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), body = zip ? f.small : f.raw; if (zip) head['content-encoding'] = 'gzip'; head['content-length'] = body.length; res.writeHead(200, head).end(req.method === 'HEAD' ? undefined : body);
});

/* games: code -> { host, guest, hostKey, guestKey, gone }. A host who loses the connection has WAIT ms to come back with the same key. */
const games = new Map(), MOST = 32768, GAMES = 500, PER_SECOND = 90;
const frame = (text, op = 1) => { const b = Buffer.from(text), h = b.length < 126 ? Buffer.from([128 | op, b.length]) : Buffer.from([128 | op, 126, b.length >> 8, b.length & 255]); return Buffer.concat([h, b]); };
const tell = (s, m) => s && !s.destroyed && s.writableLength < 200000 && s.write(frame(JSON.stringify(m)));
server.on('upgrade', (req, s) => {
  s.on('error', () => s.destroy()); let u, same; try { u = new URL(req.url, 'http://x'); same = !req.headers.origin || [req.headers.host, req.headers['x-forwarded-host']].includes(new URL(req.headers.origin).host); } catch { return s.destroy(); }
  const code = u.searchParams.get('code') || '', role = u.searchParams.get('role'), mine = (u.searchParams.get('key') || '').slice(0, 40), key = req.headers['sec-websocket-key'];
  if (u.pathname !== '/play' || !/^[A-Z0-9]{5}$/.test(code) || !['host', 'guest'].includes(role) || !key || !same) return s.destroy();
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); s.setNoDelay(true);
  let game = games.get(code); const no = why => { tell(s, why); s.end(); }, back = game && mine && game[role + 'Key'] === mine;
  if (role === 'host') { if (game ? !back : games.size >= GAMES) return no('full'); if (!game) games.set(code, game = {}); clearTimeout(game.gone); } else if (!game) return no('none'); else if (game.guest && !back) return no('full');
  const old = game[role]; game[role] = s; game[role + 'Key'] = mine; old?.destroy(); const other = () => game[role === 'host' ? 'guest' : 'host'];
  tell(s, 'ready'); if (role === 'guest') { tell(s, 'in'); if (!back || !old) tell(game.host, 'in'); } else if (game.guest) tell(s, 'in');
  const shut = () => { clearTimeout(game.gone); if (games.get(code) === game) games.delete(code); tell(game.guest, 'out'); game.guest?.end(); }; let bye = false;
  const leave = () => { if (game[role] !== s) return; game[role] = null; if (role === 'guest') { if (bye) game.guestKey = ''; tell(game.host, 'out'); } else if (bye || !game.hostKey) shut(); else game.gone = setTimeout(shut, WAIT); };
  let buf = Buffer.alloc(0), count = 0, since = Date.now(); s.setTimeout(30000, () => s.destroy()); s.on('close', leave); s.on('end', () => s.end());
  s.on('data', d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 6) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2; if (n === 126) { if (buf.length < 8) return; n = buf.readUInt16BE(2); at = 4; } if (n > MOST || !(buf[1] & 128) || !(buf[0] & 128)) return s.destroy(); if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3]; buf = buf.subarray(at + 4 + n);
      if (Date.now() - since > 1000) { since = Date.now(); count = 0; } if (++count > PER_SECOND * 3) return s.destroy(); if (op === 8) return s.end(); if (op === 9) s.write(frame(body, 10)); if (op !== 1 || count > PER_SECOND) continue;
      if (body.toString() === '"bye"') { bye = true; s.end(); return; } const o = other(); if (o && !o.destroyed && o.writableLength < 200000 && body[0] === 123) o.write(frame(body));
    }
  });
});
server.listen(PORT, HOST, () => console.log(`\n  Wara Wara:  http://localhost:${PORT}\n`));
for (const sign of ['SIGTERM', 'SIGINT']) process.on(sign, () => process.exit(0));
