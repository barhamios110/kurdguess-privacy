// Serves the game and passes TikTok LIVE comments to it.
//   npm start -- your_tiktok_username
import http from 'node:http';
import { readFile, writeFile, rename, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toPlayer, chatText, cleanUsername } from './tiktok.js';
import { sortUpload, toJson } from './public/questions.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const OWN = path.join(ROOT, '..', 'data', 'questions.json');   // questions saved in the dashboard
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

const screens = new Set();      // open game pages
const avatars = new Map();      // player id -> picture address, newest last
let status = { state: 'off', username: '', message: '' };
let live = null, wanted = '', retry = null, attempt = 0;

const send = (type, data) => {
  const line = `data: ${JSON.stringify({ type, ...data })}\n\n`;
  for (const res of screens) res.write(line);
};
const setStatus = (state, message = '') => {
  status = { state, username: wanted, message };
  console.log(`[${state}] @${wanted} ${message}`);
  send('status', status);
};

function player(user) {
  const p = toPlayer(user);
  if (!p) return null;
  if (p.avatarUrl) {
    avatars.delete(p.id);
    avatars.set(p.id, p.avatarUrl);
    if (avatars.size > 5000) avatars.delete(avatars.keys().next().value);
  }
  return { id: p.id, name: p.name, avatar: p.avatarUrl ? `/avatar/${encodeURIComponent(p.id)}` : '' };
}

function again() {
  clearTimeout(retry);
  const wait = Math.min(60, 5 * 2 ** attempt++);
  retry = setTimeout(() => connect(wanted), wait * 1000);
  return wait;
}

async function connect(username) {
  clearTimeout(retry);
  const old = live;
  live = null;
  if (old) try { await old.disconnect(); } catch {}
  if (username !== wanted) attempt = 0;
  wanted = username;
  if (!username) return setStatus('off');
  setStatus('connecting');

  const { TikTokLiveConnection, WebcastEvent, ControlEvent } = await import('tiktok-live-connector');
  if (wanted !== username) return;
  const c = live = new TikTokLiveConnection(username, {
    processInitialData: false,             // skip comments from before the game opened
    ...(process.env.EULER_API_KEY && { apiKey: process.env.EULER_API_KEY }),
  });
  const mine = () => live === c;
  const lost = why => { if (mine()) { live = null; setStatus('retrying', `${why} (${again()}s)`); } };

  c.on(WebcastEvent.CHAT, m => {
    const p = mine() && player(m.user), text = chatText(m);
    if (p && text) send('comment', { player: p, text });
  });
  c.on(WebcastEvent.FOLLOW, m => { const p = mine() && player(m.user); if (p) send('follow', { player: p }); });
  c.on(WebcastEvent.GIFT, m => {
    const p = mine() && player(m.user), type = (m.gift ?? m.giftDetails)?.type ?? (m.giftDetails)?.giftType;
    if (p && !(type === 1 && !m.repeatEnd)) send('gift', { player: p, count: m.repeatCount || 1 });
  });
  c.on(ControlEvent.ERROR, e => console.error('TikTok:', e?.info || e?.message || e));
  c.on(ControlEvent.DISCONNECTED, () => lost('connection lost'));
  c.on(WebcastEvent.STREAM_END, () => lost('LIVE ended'));

  try {
    await c.connect();
    if (!mine()) { try { await c.disconnect(); } catch {} return; }
    attempt = 0;
    setStatus('live');
  } catch (e) { lost(e?.message || String(e)); }
}

let saving = Promise.resolve();
async function saveQuestions(list) {
  await mkdir(path.dirname(OWN), { recursive: true });
  await copyFile(OWN, OWN.replace('.json', '.previous.json')).catch(() => {});
  await writeFile(OWN + '.new', toJson(list));
  await rename(OWN + '.new', OWN);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    res.write(`data: ${JSON.stringify({ type: 'status', ...status })}\n\n`);
    screens.add(res);
    req.on('close', () => screens.delete(res));
    return;
  }

  if (url.pathname === '/connect' && req.method === 'POST') {
    // A JSON body forces a CORS check, so other websites cannot call this.
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return res.writeHead(415).end();
    let body = '';
    for await (const part of req) if ((body += part).length > 1000) return res.writeHead(413).end();
    let name;
    try { name = cleanUsername(JSON.parse(body).username); } catch { return res.writeHead(400).end(); }
    if (name === null) return res.writeHead(400).end();
    connect(name);
    return res.writeHead(204).end();
  }

  if (url.pathname === '/questions' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return res.writeHead(415).end();
    const parts = []; let size = 0;
    for await (const part of req) { if ((size += part.length) > 8e6) return res.writeHead(413).end('The file is too big.'); parts.push(part); }
    let sorted;
    try { sorted = sortUpload(JSON.parse(Buffer.concat(parts))); } catch { return res.writeHead(400).end('That is not a list of questions.'); }
    if (sorted.bad.length) return res.writeHead(400).end(sorted.bad[0].error);
    if (!sorted.fresh.length) return res.writeHead(400).end('The game needs at least one question.');
    const job = saving.then(() => saveQuestions(sorted.fresh));
    saving = job.catch(() => {});
    await job;
    send('questions', {});
    return res.writeHead(204).end();
  }

  if (url.pathname.startsWith('/avatar/')) {
    const from = avatars.get(decodeURIComponent(url.pathname.slice(8)));
    if (!from) return res.writeHead(404).end();
    const r = await fetch(from, { signal: AbortSignal.timeout(8000) });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) return res.writeHead(502).end();
    res.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=3600' });
    return res.end(Buffer.from(await r.arrayBuffer()));
  }

  const file = path.normalize(path.join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
  const own = url.pathname === '/questions.json' && await readFile(OWN).catch(() => null);
  const data = own || await readFile(file).catch(() => null);
  if (!data) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(data);
}

http.createServer((req, res) => {
  handle(req, res).catch(e => { console.error(e.message); if (!res.headersSent) res.writeHead(500); res.end(); });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`\n  KurdGuess Live:  http://localhost:${PORT}\n  Questions:       http://localhost:${PORT}/dashboard.html\n`);
  const name = cleanUsername(process.argv[2] || '');
  if (name) connect(name);
});
setInterval(() => { for (const res of screens) res.write(': ping\n\n'); }, 20000);
