import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import { drive, lay } from './play.js';
import { createSim } from '../public/sim.js';
import { createNav } from '../public/helper.js';
import { roadOf, HALF } from '../public/drive.js';
import { house, workshop, PLANS } from '../public/level.js';
import { JOBS, PLACES, KINDS, isOpen, calling, bill } from '../public/jobs.js';
await R.init();
const stand = (sim, n, x, y, z) => { sim.players[n].body.setTranslation({ x, y: y + .85, z }, true); };
const run = (sim, n, ...a) => { const all = []; for (let i = 0; i < n; i++) all.push(...sim.step(a.map(f => typeof f === 'function' ? f(i) : f ?? {})).map(e => e.type)); return all; };

test('lifting up and putting down moves the thing, and one person cannot walk off with the sofa', () => {
  const sim = createSim(R, house(JOBS[0])), sofa = sim.items[2], box = sim.items[0], y = i => i.body.translation().y;
  stand(sim, 0, 2.2, 3, .9); run(sim, 30, {}, {}); run(sim, 1, { grab: true }); assert.equal(sim.players[0].item, box);
  run(sim, 40, {}); const mid = y(box); run(sim, 70, { lift: 1 }); const high = y(box); run(sim, 140, { lift: -1 }); const low = y(box);
  assert.ok(high > mid + .5 && low < mid - .3, `${low} ${mid} ${high}`); run(sim, 1, { grab: true });
  stand(sim, 0, -3.5, 3, .7); stand(sim, 1, -6.3, 3, .7); run(sim, 30, {}, {}); const x = sofa.body.translation().x;
  run(sim, 1, { grab: true }); assert.equal(sim.players[0].item, sofa); run(sim, 90, { x: 1 }); assert.ok(sofa.body.translation().x - x < 2);
  stand(sim, 1, sofa.body.translation().x - 1.5, 3, sofa.body.translation().z); run(sim, 20, {}, {}); run(sim, 1, {}, { grab: true }); assert.equal(sofa.holders.length, 2);
  run(sim, 60, {}, {}); const a = y(sofa); run(sim, 90, { lift: 1 }, { lift: 1 }); assert.ok(y(sofa) > a + .5, `${a} ${y(sofa)}`);
});
test('fast driving without ropes loses things, and stopping beside them gets them back', async () => {
  const load = JOBS[0].items.map((i, n) => ({ ...i, health: 100, at: [[10.8, .8 + i.half[1], -.1], [13.4, .8 + i.half[1], .5], [12, .8 + i.half[1], .6]][n], q: { x: 0, y: 0, z: 0, w: 1 } }));
  const wild = await drive(JOBS[4], load, { speed: 15.5, rope: false, reckless: true }), calm = await drive(JOBS[0], load, { speed: 9 });
  assert.ok(wild.won && calm.won, 'both arrive'); assert.equal(calm.seen.filter(e => e === 'fell').length, 0);
  assert.ok(wild.seen.includes('fell'), 'something falls off'); assert.ok(wild.d.items.reduce((s, i) => s + i.health, 0) < calm.d.items.reduce((s, i) => s + i.health, 0) - 20);
});
test('repairs: the middle of the bar heals most, the edge hurts the thumb', () => {
  const sim = createSim(R, workshop([{ ...KINDS.sofa, kind: 'sofa', id: 'sofa', health: 40, at: [0, .43, 0] }]));
  stand(sim, 0, 1.5, 0, 0); run(sim, 60, {}, {}); assert.ok(sim.players[0].fix);
  const hitWhen = f => { for (let i = 0; i < 400; i++) { if (f(sim.needle(sim.players[0]))) return run(sim, 1, { grab: true }); run(sim, 1, {}); } throw Error('never'); };
  hitWhen(v => Math.abs(v - .5) < .03); assert.equal(sim.items[0].health, 61); run(sim, 40, {}); hitWhen(v => v < .1); assert.equal(sim.items[0].health, 63); assert.ok(sim.players[0].stun > 0);
  for (let i = 0; i < 9 && sim.running; i++) { run(sim, 40, {}); if (sim.running) hitWhen(v => Math.abs(v - .5) < .03); } assert.equal(sim.items[0].health, 100); assert.ok(!sim.running);
});
test('random players never break the world', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const L of [...PLACES.map(p => house(p.jobs[4])), house(JOBS[2]), workshop(JOBS[1].items.map((i, n) => ({ ...i, health: 50, at: [10.8 + n, 1.8, .5] })))]) { const sim = createSim(R, L, { shoes: true }); let a = [{}, {}];
    for (let i = 0; i < 3000 && sim.running; i++) { if (i % 40 === 0) a = [0, 1].map(() => ({ x: rnd() * 2 - 1, z: rnd() * 2 - 1, lift: rnd() * 2 - 1 })); sim.step(a.map(v => ({ ...v, grab: rnd() < .02, jump: rnd() < .02 }))); }
    for (const o of [...sim.players, ...sim.items]) { const t = o.body.translation(); assert.ok([t.x, t.y, t.z].every(Number.isFinite) && t.y > -5 && Math.abs(t.x) < 25 && Math.abs(t.z) < 15, JSON.stringify(t)); } assert.equal(lay(sim).length, sim.items.length); }
});
test('every way through the house and the workshop is known, and roads do not cross themselves', () => {
  for (const L of [...Object.keys(PLANS).map(plan => house({ plan, items: [] })), workshop([])]) { const nav = createNav(L); for (const a in L.nodes) for (const b in L.nodes) assert.ok(nav.route(L.nodes[a], L.nodes[b]).length, `${a} to ${b}`);
    for (const [a, b] of L.links) if (L.nodes[a][1] === L.nodes[b][1]) assert.ok(nav.clear(L.nodes[a], L.nodes[b]), `${a} to ${b} is blocked`); }
  for (const j of JOBS) { const { pts } = roadOf(j); for (let i = 0; i < pts.length; i++) for (let k = i + 12; k < pts.length; k++) assert.ok(Math.hypot(pts[i].x - pts[k].x, pts[i].z - pts[k].z) > HALF * 2 + 6, `${j.id} ${i} ${k}`); }
});
test('thirty different customers, and every place can be opened', () => {
  assert.equal(JOBS.length, 30); assert.equal(new Set(JOBS.map(j => j.id)).size, 30); assert.equal(new Set(JOBS.map(j => j.call)).size, 30);
  for (const j of JOBS) { assert.equal(new Set(j.items.map(i => i.id)).size, j.items.length, j.id); const L = house(j), sim = createSim(R, L), at = sim.items.map(i => ({ ...i.body.translation() })); for (let i = 0; i < 60; i++) sim.step([{}, {}]); sim.items.forEach((it, i) => { const c = it.body.translation(); if (!it.alive) assert.ok(Math.hypot(c.x - at[i].x, c.y - at[i].y, c.z - at[i].z) < .12, `${j.id}: ${it.id} does not stand still at the start`); }); }
  const stars = {}; for (let n = 0; n < 30; n++) { const p = PLACES.find((p, i) => isOpen(i, stars) && calling(p, stars).length); assert.ok(p, 'nobody calls any more'); stars[calling(p, stars)[0].id] = 1; } assert.ok(!isOpen(1, {}));
});
test('animals hop about until they are in the pickup, and never need repairs', () => {
  const sim = createSim(R, house(JOBS.find(j => j.id === 'shepherd'))), goat = sim.items[0], a = goat.body.translation(); let far = 0; for (let i = 0; i < 1200; i++) { sim.step([{}, {}]); const c = goat.body.translation(); far = Math.max(far, Math.hypot(c.x - a.x, c.z - a.z)); } assert.ok(far > .3); assert.equal(goat.health, 100);
});
test('the bill: lost things pay nothing, three stars need care and speed', () => {
  const t = [{ price: 10000, health: 100, care: 90 }, { price: 20000, health: 50, care: 70 }]; assert.deepEqual(bill({ par: 100 }, t, 50), { pay: 20000, tip: 5000, total: 25000, stars: 3, care: 80, quick: true });
  assert.equal(bill({ par: 100 }, [t[0], { ...t[1], lost: true }], 200).total, 10000); assert.equal(bill({ par: 9 }, [{ ...t[0], lost: true }], 1).total, 0);
});
