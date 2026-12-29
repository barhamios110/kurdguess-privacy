// Two friends meet through the relay in server.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const PORT = 3177, wait = ms => new Promise(r => setTimeout(r, ms));
function open(code, role) { const ws = new WebSocket(`ws://127.0.0.1:${PORT}/play?code=${code}&role=${role}`), got = []; ws.onmessage = e => got.push(JSON.parse(e.data)); ws.onerror = () => {}; const until = async f => { for (let i = 0; i < 100; i++) { const m = got.find(f); if (m) return m; await wait(20); } throw Error('nothing came: ' + JSON.stringify(got)); }; return { ws, got, until }; }
test('host and friend talk, strangers stay out', async t => {
  const p = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT, HOST: '127.0.0.1' } }); t.after(() => p.kill()); await new Promise(r => p.stdout.once('data', r));
  await open('AAAAA', 'guest').until(m => m === 'none'); const h = open('AAAAA', 'host'); await h.until(m => m === 'ready'); await open('AAAAA', 'host').until(m => m === 'full'); const g = open('AAAAA', 'guest'); await g.until(m => m === 'ready'); await h.until(m => m === 'in'); await open('AAAAA', 'guest').until(m => m === 'full');
  const big = { p: 'وەرە '.repeat(900) }; h.ws.send(JSON.stringify(big)); assert.deepEqual(await g.until(m => m.p), big); g.ws.send('{"k":[1]}'); assert.deepEqual(await h.until(m => m.k), { k: [1] });
  const bad = open('../..', 'host'); await wait(150); assert.equal(bad.got.length, 0); g.ws.close(); await h.until(m => m === 'out'); const g2 = open('AAAAA', 'guest'); await g2.until(m => m === 'ready'); h.ws.close(); await g2.until(m => m === 'out'); await wait(80); await open('AAAAA', 'guest').until(m => m === 'none');
});
