import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import { lay } from './play.js';
import { createSim, rotate, lying } from '../public/sim.js';
import { createNav } from '../public/helper.js';
import { house, workshop, PLANS } from '../public/level.js';
import { JOBS, PLACES, KINDS, LEVELS, goalsOf, isOpen, calling, bill } from '../public/jobs.js';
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
test('every way through the house and the workshop is known', () => {
  for (const L of [...Object.keys(PLANS).map(plan => house({ plan, items: [] })), workshop([])]) { const nav = createNav(L); for (const a in L.nodes) for (const b in L.nodes) assert.ok(nav.route(L.nodes[a], L.nodes[b]).length, `${a} to ${b}`);
    for (const [a, b] of L.links) if (L.nodes[a][1] === L.nodes[b][1]) assert.ok(nav.clear(L.nodes[a], L.nodes[b]), `${a} to ${b} is blocked`); }
});
test('42 different customers, and every place can be opened', () => {
  assert.equal(JOBS.length, 42); assert.equal(new Set(JOBS.map(j => j.id)).size, 42); assert.equal(new Set(JOBS.map(j => j.call)).size, 42);
  for (const j of JOBS) { assert.equal(new Set(j.items.map(i => i.id)).size, j.items.length, j.id); const L = house(j), sim = createSim(R, L), at = sim.items.map(i => ({ ...i.body.translation() })); for (let i = 0; i < 60; i++) sim.step([{}, {}]); sim.items.forEach((it, i) => { const c = it.body.translation(); if (!it.alive) assert.ok(Math.hypot(c.x - at[i].x, c.y - at[i].y, c.z - at[i].z) < .12, `${j.id}: ${it.id} does not stand still at the start`); }); }
  const stars = {}; for (let n = 0; n < 42; n++) { const p = PLACES.find((p, i) => isOpen(i, stars) && calling(p, stars).length); assert.ok(p, 'nobody calls any more'); stars[calling(p, stars)[0].id] = 1; } assert.ok(!isOpen(1, {}));
});
test('animals hop about until they are in the pickup, and never need repairs', () => {
  const sim = createSim(R, house(JOBS.find(j => j.id === 'shepherd'))), goat = sim.items[0], a = goat.body.translation(); let far = 0; for (let i = 0; i < 1200; i++) { sim.step([{}, {}]); const c = goat.body.translation(); far = Math.max(far, Math.hypot(c.x - a.x, c.z - a.z)); } assert.ok(far > .3); assert.equal(goat.health, 100);
});
test('the bill: lost things pay nothing, three stars need care and speed', () => {
  const t = [{ price: 10000, health: 100, care: 90 }, { price: 20000, health: 50, care: 70 }]; assert.deepEqual(bill({ par: 100 }, t, 50), { pay: 20000, tip: 5000, total: 25000, stars: 3, care: 80, quick: true });
  assert.equal(bill({ par: 100 }, [t[0], { ...t[1], lost: true }], 200).total, 10000); assert.equal(bill({ par: 9 }, [{ ...t[0], lost: true }], 1).total, 0);
});

test('nobody pushes a delivered thing out of the workshop, and nothing stays on the roof of the pickup', () => {
  const its = JOBS.find(j => j.id === 'wedding').items.slice(0, 2).map((i, n) => ({ ...i, health: 50, at: [[0, .7, 1], [16.4, 2.6, .8]][n], q: { x: 0, y: 0, z: 0, w: 1 } })), sim = createSim(R, workshop(its)), [a, b] = sim.items, x = () => a.body.translation().x;
  stand(sim, 0, -2.5, 0, 1); stand(sim, 1, -5, 0, 3); run(sim, 90, {}, {}); assert.ok(a.loaded); const at = x(); run(sim, 240, { x: 1 }, {}); assert.ok(Math.abs(x() - at) < .1, `${at} ${x()}`);
  run(sim, 300, {}, {}); const c = b.body.translation(); assert.ok(c.x < 15.4 || c.y < 1.5, JSON.stringify(c));
  stand(sim, 0, x() - 1.4, 0, 1); stand(sim, 1, x() + 1.4, 0, 1); sim.players[0].yaw = Math.PI / 2; sim.players[1].yaw = -Math.PI / 2; run(sim, 20, {}, {}); run(sim, 1, { grab: true }, { grab: true });
  if (sim.players[0].item === a || sim.players[1].item === a) { const y = a.body.translation().y; run(sim, 90, { lift: 1 }, { lift: 1 }); assert.ok(a.body.translation().y > y + .1, 'it can still be carried'); } else if (!sim.players[0].fix && !sim.players[1].fix) assert.fail('nobody could touch it');
});

/* turning and standing things up */
const ups = it => { const q = it.body.rotation(); return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(a => rotate(q, a)[1]); }, heading = it => { const f = rotate(it.body.rotation(), [1, 0, 0]); return Math.atan2(-f[2], f[0]); };
const bare = (kind, more) => { const K = KINDS[kind], sim = createSim(R, { ...workshop([{ ...K, kind, id: kind, health: 60, at: [0, K.half[1] + .02, 0], ...more }]), fix: false }); stand(sim, 0, K.half[0] + .5, 0, 0); stand(sim, 1, -K.half[0] - .5, 0, 0); sim.players[0].yaw = -Math.PI / 2; sim.players[1].yaw = Math.PI / 2; return sim; };
test('a light thing turns in the hands and stands on every side', () => {
  const sim = bare('saz'); stand(sim, 1, -6, 0, 3); const it = sim.items[0]; run(sim, 5, {}, {}); run(sim, 1, { grab: true }); assert.equal(sim.players[0].item, it); run(sim, 50, {}); assert.ok(ups(it)[1] > .98); const a = heading(it); run(sim, 30, { turn: 1 }); run(sim, 40, {}); assert.ok(Math.abs(Math.sin(heading(it) - a)) > .5 || Math.cos(heading(it) - a) < .5);
  const seen = new Set(); for (let i = 0; i < 3; i++) { run(sim, 1, { tip: true }); run(sim, 70, {}); const u = ups(it).map(Math.abs); seen.add(u.indexOf(Math.max(...u))); assert.ok(Math.max(...u) > .97); } assert.equal(seen.size, 3); assert.equal(it.health, 60);
});
test('two people walk around a sofa together and stand it up on its end, and nobody falls', () => {
  const sim = bare('sofa'), it = sim.items[0]; run(sim, 3, {}, {}); run(sim, 1, { grab: true }, { grab: true }); assert.equal(it.holders.length, 2); run(sim, 60, {}, {}); const a = heading(it), ev = run(sim, 80, { turn: 1 }, {}); assert.ok(Math.cos(heading(it) - a) < .6);
  let tall = 0; for (let i = 0; i < 3; i++) { ev.push(...run(sim, 1, {}, { tip: true }), ...run(sim, 110, {}, {})); assert.equal(it.holders.length, 2); const u = ups(it).map(Math.abs); assert.ok(Math.max(...u) > .95, u); tall ||= u[0] > .95; } assert.ok(tall, 'it stood on its end'); assert.ok(!ev.includes('tumble'));
});
test('new things behave in their own way', () => {
  const tilt = { x: Math.sin(.6), y: 0, z: 0, w: Math.cos(.6) }; const a = bare('fishbowl'), b = bare('teddy', { at: [0, 4, 0] }), c = bare('teaset', { at: [0, 4, 0] }), d = bare('balloons', { at: [0, 4, 0] });
  run(a, 1, {}, {}); a.items[0].body.setRotation(tilt, true); a.items[0].body.setTranslation({ x: 0, y: 1.5, z: 0 }, true); const ev = run(a, 60, {}, {}); assert.ok(ev.includes('spill') && a.items[0].health < 60); run(a, 300, {}, {}); assert.ok(ups(a.items[0])[1] > .9, 'it stands up again');
  run(b, 200, {}, {}); run(c, 200, {}, {}); assert.ok(b.items[0].health > 55 && c.items[0].health < 40, `${b.items[0].health} ${c.items[0].health}`); run(d, 40, {}, {}); assert.ok(d.items[0].body.translation().y > 2.5, 'balloons float');
  for (const it of lying(a)) assert.equal(it.spill, true);
});
test('levels bring a big job to every place, and every job has three goals that can be reached', () => {
  assert.deepEqual(LEVELS.map(l => l.n), [...LEVELS.map(l => l.n)].sort((x, y) => x - y)); assert.equal(new Set(LEVELS.map(l => l.n)).size, LEVELS.length);
  for (const p of PLACES) { const big = p.jobs.filter(j => j.boss); assert.equal(big.length, 1); assert.ok(!calling(p, {}, big[0].boss - 1).includes(big[0])); assert.equal(calling(p, {}, big[0].boss)[0], big[0]); assert.ok(big[0].items.length >= 6); }
  for (const j of JOBS) { const g = goalsOf(j); assert.equal(g.length, 3); assert.ok(g.every(x => x.ok({ care: 95, lost: false, seconds: 60, knocks: 0, falls: 0, drift: 2 }))); assert.ok(g.every(x => !x.ok({ care: 50, lost: true, seconds: 9999, knocks: 99, falls: 9, drift: 0 }))); }
});
test('a thing that is squeezed out through a wall comes back', () => {
  for (const L of [house(JOBS[0]), workshop(JOBS[0].items.map((i, n) => ({ ...i, health: 50, at: [10.8 + n * 1.4, 1.8, .5] })))]) { const sim = createSim(R, L), it = sim.items[0]; run(sim, 30, {}, {}); it.body.setTranslation({ x: -18, y: .5, z: .5 }, true); run(sim, 120, {}, {}); assert.ok(it.body.translation().x > -9); it.body.setTranslation({ x: 3, y: .5, z: -9 }, true); run(sim, 120, {}, {}); assert.ok(Math.abs(it.body.translation().z) < 6); }
});
