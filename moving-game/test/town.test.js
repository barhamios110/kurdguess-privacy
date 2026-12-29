import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import { createTown } from '../public/town.js';
import { lots, lines, ramps, coins, things, houses, trees, SHOP, TEA, PITCH, pushOut, nearest, HALF } from '../public/map.js';
import { JOBS } from '../public/jobs.js';
import { drive } from './play.js';
await R.init();
const run = (t, n, a = {}, b = {}) => { const all = []; for (let i = 0; i < n; i++) all.push(...t.step([a, b]).map(e => ({ ...e }))); return all; }, seen = (l, type) => l.some(e => e.type === type);
test('the map: thirty addresses, clear roads, coins that can be reached', () => {
  assert.equal(Object.keys(lots).length, 30); assert.equal(coins.length, 36); assert.equal(new Set(coins.map(c => c.id)).size, 36); assert.equal(ramps.length, 6);
  for (const l of lines) for (const p of l.pts) assert.equal(pushOut(p.x, p.z, 3)[2], 0, `something stands on road ${l.id}`);
  for (const l of Object.values(lots)) { assert.equal(pushOut(l.spot.x, l.spot.z, 2.6)[2], 0, l.id); assert.ok(nearest(l.spot.x, l.spot.z).d < 9); for (const k of Object.values(lots)) assert.ok(k === l || Math.hypot(k.x - l.x, k.z - l.z) > 14); }
  for (const c of coins) assert.equal(pushOut(c.x, c.z, 1)[2], 0); for (const o of [...houses, ...trees]) { const n = nearest(o.x, o.z); assert.ok(!n || n.d > HALF + 2); }
});
test('from the workshop to every customer, and home', async () => { for (const j of JOBS) for (const home of [false, true]) { const r = await drive(j, [], { home, seconds: 120 }); assert.ok(r.won, `${j.id} ${home ? 'home' : 'out'}`); } });
test('out of the pickup, walk, tea, back in; a quick tap is enough', () => {
  const t = createTown(R), p = t.players[0]; run(t, 1, { lift: -1 }); assert.equal(p.seat, null); const x = p.x, z = p.z; run(t, 60, { z: -1 }); assert.ok(Math.hypot(p.x - x, p.z - z) > 3);
  p.x = TEA.x; p.z = TEA.z + 2; run(t, 2); assert.equal(p.tip, 'tea'); assert.ok(seen(run(t, 1, { grab: true }), 'tea')); assert.ok(p.tea > 30);
  p.x = t.truck.x; p.z = t.truck.z + 2.2; run(t, 2); run(t, 1, { grab: true }); assert.equal(p.seat, 0); assert.equal(t.players[1].seat, 1);
});
test('the second person can get out and drive, and is never left behind', () => {
  const t = createTown(R), [a, b] = t.players; run(t, 1, { lift: -1 }, { lift: -1 }); assert.equal(a.seat, null); assert.equal(b.seat, null); b.x = t.truck.x; b.z = t.truck.z + 2.2; a.x = t.truck.x + 4; a.z = t.truck.z + 2; run(t, 2); run(t, 1, {}, { grab: true }); assert.equal(b.seat, 0);
  assert.ok(seen(run(t, 420, {}, { z: -1 }), 'pulled')); assert.equal(a.seat, 1); t.alone = true; assert.equal(a.seat, 0); assert.equal(b.seat, 1);
});
test('a ramp lifts the pickup, houses and trees stop it', () => {
  for (const r of ramps) { const t = createTown(R); Object.assign(t.truck, { x: r.x - Math.cos(r.a) * 30, z: r.z + Math.sin(r.a) * 30, a: r.a, v: 5 }); const e = run(t, 340, { z: -1 }); assert.ok(seen(e, 'jump') && seen(e, 'land')); assert.ok(e.find(v => v.type === 'land').air > .8); }
  const l = lots.haji, t = createTown(R); Object.assign(t.truck, { x: l.x - Math.sin(l.a) * 14, z: l.z - Math.cos(l.a) * 14, a: Math.atan2(-Math.cos(l.a), Math.sin(l.a)), v: 14 }); assert.ok(seen(run(t, 120, { z: -1 }), 'crash')); assert.equal(pushOut(t.truck.x, t.truck.z, .9)[2], 0);
});
test('football and coins', () => {
  const t = createTown(R), p = t.players[0]; run(t, 1, { lift: -1 }); t.ball.x = PITCH.x + 5; t.ball.z = PITCH.z; p.x = t.ball.x - .9; p.z = PITCH.z; p.yaw = Math.PI / 2; const e = run(t, 1, { grab: true }); e.push(...run(t, 90)); assert.ok(seen(e, 'kick') && seen(e, 'goal')); assert.deepEqual(t.ball.score, [1, 0]);
  p.x = coins[3].x; p.z = coins[3].z; t.players[1].seat = null; t.players[1].x = p.x; t.players[1].z = p.z; assert.ok(seen(run(t, 2), 'coin')); assert.equal(t.left.size, 35); assert.equal(createTown(R, { got: [3] }).left.size, 35);
});
test('fast driving without ropes loses things, stopping beside them gets them back', async () => {
  const load = JOBS[0].items.map((i, n) => ({ ...i, health: 100, at: [[10.8, .8 + i.half[1], -.1], [13.4, .8 + i.half[1], .5], [12, .8 + i.half[1], .6]][n], q: { x: 0, y: 0, z: 0, w: 1 } })), calm = await drive(JOBS[4], load, { speed: 9 }); assert.ok(calm.won); assert.equal(calm.seen.filter(e => e === 'fell').length, 0);
  const t = createTown(R, { at: 'haji', load, alone: true }); Object.assign(t.truck, { x: 0, z: 30, a: 0, v: 0 }); const e = []; for (let i = 0; i < 700 && !seen(e, 'fell'); i++) e.push(...run(t, 1, { z: -1, x: i % 150 < 75 ? 1 : -1 })); assert.ok(seen(e, 'fell'));
  run(t, 150, { z: 0 }); const it = t.items.find(i => i.ground); if (it) { t.truck.x = it.ground.x + 5; t.truck.z = it.ground.z; t.truck.v = 0; assert.ok(seen(run(t, 100), 'back')); } assert.ok(t.items.some(i => i.health < 95));
});
test('wild players never break the town', () => {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 4; k++) { const t = createTown(R, { load: k % 2 ? JOBS[4].items.map((i, n) => ({ ...i, health: 60, at: [10.6 + n * .9, 1 + i.half[1], .1], q: { x: 0, y: 0, z: 0, w: 1 } })) : [] }); let a = [{}, {}];
    for (let i = 0; i < 6000; i++) { if (i % 50 === 0) a = [0, 1].map(() => ({ x: rnd() * 2 - 1, z: rnd() * 2.4 - 1.7, lift: rnd() < .1 ? -1 : 0, hold: rnd() < .3 })); t.step(a.map(v => ({ ...v, grab: rnd() < .02, jump: rnd() < .02, horn: rnd() < .01 }))); }
    for (const v of [t.truck, ...t.players, t.ball, ...t.things, ...t.items.map(i => i.ground).filter(Boolean)]) assert.ok(Number.isFinite(v.x) && Number.isFinite(v.z) && Math.hypot(v.x, v.z) < 420, JSON.stringify(v)); assert.ok(t.load().length <= t.items.length); }
});
test('turbo, handbrake and drifting', () => {
  const go = (n, a, start = {}) => { const t = createTown(R), l = lines[0]; Object.assign(t.truck, { x: 0, z: 32, a: 0, ...start }); const e = run(t, n, a); return { t, e, k: t.truck }; };
  const plain = go(150, { z: -1 }), fast = go(150, { z: -1, hold: true }); assert.ok(fast.k.v > plain.k.v + 2, `${plain.k.v} ${fast.k.v}`); assert.ok(fast.k.nitro < .2 && plain.k.nitro === 1);
  const grip = go(50, { z: -1, x: 1 }, { v: 13 }), drift = go(50, { z: -1, x: 1, lift: 1 }, { v: 13 }); assert.ok(Math.abs(grip.k.w) < 1.2, `${grip.k.w}`); assert.ok(Math.abs(drift.k.w) > 2.5, `${drift.k.w}`); run(drift.t, 1); const e = run(drift.t, 200, {}); assert.ok(seen(e, 'drift') || drift.k.drift === 0);
});
