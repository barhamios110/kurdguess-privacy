// Two friends meet through the relay in server.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const PORT = 3177, wait = ms => new Promise(r => setTimeout(r, ms));
function open(code, role, key = '') { const ws = new WebSocket(`ws://127.0.0.1:${PORT}/play?code=${code}&role=${role}&key=${key}`), got = []; ws.onmessage = e => got.push(JSON.parse(e.data)); ws.onerror = () => {}; const until = async f => { for (let i = 0; i < 100; i++) { const m = got.find(f); if (m) return m; await wait(20); } throw Error('nothing came: ' + JSON.stringify(got)); }; return { ws, got, until }; }
test('host and friend talk, strangers stay out', async t => {
  const p = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT, HOST: '127.0.0.1', WAIT: 700 } }); t.after(() => p.kill()); await new Promise(r => p.stdout.once('data', r));
  await open('AAAAA', 'guest').until(m => m === 'none'); const h = open('AAAAA', 'host'); await h.until(m => m === 'ready'); await open('AAAAA', 'host').until(m => m === 'full'); const g = open('AAAAA', 'guest'); await g.until(m => m === 'ready'); await h.until(m => m === 'in'); await open('AAAAA', 'guest').until(m => m === 'full');
  const big = { p: 'وەرە '.repeat(900) }; h.ws.send(JSON.stringify(big)); assert.deepEqual(await g.until(m => m.p), big); g.ws.send('{"k":[1]}'); assert.deepEqual(await h.until(m => m.k), { k: [1] });
  const bad = open('../..', 'host'); await wait(150); assert.equal(bad.got.length, 0); g.ws.close(); await h.until(m => m === 'out'); const g2 = open('AAAAA', 'guest'); await g2.until(m => m === 'ready'); h.ws.close(); await g2.until(m => m === 'out'); await wait(80); await open('AAAAA', 'guest').until(m => m === 'none');

  /* a broken connection: the host comes back with the key, a stranger cannot take the game, and after a while it ends */
  const a = open('BBBBB', 'host', 'k1'); await a.until(m => m === 'ready'); const b = open('BBBBB', 'guest', 'k2'); await b.until(m => m === 'ready'); a.ws.close(); await wait(100); await open('BBBBB', 'host', 'zz').until(m => m === 'full'); assert.ok(!b.got.includes('out'));
  const a2 = open('BBBBB', 'host', 'k1'); await a2.until(m => m === 'in'); a2.ws.send('{"p":7}'); await b.until(m => m.p === 7); b.ws.close(); await a2.until(m => m === 'out'); const b2 = open('BBBBB', 'guest', 'k2'); await b2.until(m => m === 'ready'); a2.ws.close(); await b2.until(m => m === 'out'); await open('BBBBB', 'guest').until(m => m === 'none');
  const c = open('CCCCC', 'host', 'k3'); await c.until(m => m === 'ready'); const d = open('CCCCC', 'guest', 'k4'); await d.until(m => m === 'ready'); c.ws.send('"bye"'); await d.until(m => m === 'out');
  /* files: packed, kept by the browser, and nothing outside the game's folder */
  const at = f => `http://127.0.0.1:${PORT}${f}`, js = await fetch(at('/vendor/rapier.js')); assert.equal(js.headers.get('content-encoding'), 'gzip'); await js.arrayBuffer(); assert.equal((await fetch(at('/vendor/rapier.js'), { headers: { 'if-none-match': js.headers.get('etag') } })).status, 304);
  assert.equal((await (await fetch(at('/health'))).json()).ok, true); for (const f of ['/..%2fserver.js', '/%2e%2e/package.json', '/vendor', '/%00']) assert.equal((await fetch(at(f))).status, 404); assert.equal((await fetch(at('/'), { method: 'POST' })).status, 405);
});
