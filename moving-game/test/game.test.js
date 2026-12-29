import test from 'node:test';
import assert from 'node:assert/strict';
import { playThrough } from './play.js';
import { route, clear } from '../public/helper.js';
import { nodes, links } from '../public/level.js';

test('two movers can finish the house', async () => {
  const r = await playThrough({ seconds: 200 });
  assert.ok(r.won, `not finished: ${r.sim.items.map(i => i.id + i.loaded)}`);
  assert.ok(r.time < 200);
  assert.ok(r.sim.items.every(i => i.health > 5), 'things should survive an ordinary job');
});
test('one mover alone cannot walk off with the sofa', async () => {
  const { default: R } = await import('../public/vendor/rapier.mjs'); await R.init();
  const { createSim } = await import('../public/sim.js'), sim = createSim(R), [p] = sim.players, sofa = sim.items[2];
  p.body.setTranslation({ x: -3.5, y: 3.9, z: .7 }, true); for (let i = 0; i < 30; i++) sim.step([{}, {}]);
  const x0 = sofa.body.translation().x; sim.step([{ grab: true }, {}]); assert.equal(p.item, sofa);
  for (let i = 0; i < 90; i++) sim.step([{ x: 1 }, {}]);
  assert.ok(sofa.body.translation().x - x0 < 2, 'dragging alone is slow');
});
test('nobody leaves the world or gets a broken position', async () => {
  const { default: R } = await import('../public/vendor/rapier.mjs'); await R.init();
  const { createSim } = await import('../public/sim.js'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let g = 0; g < 3; g++) { const sim = createSim(R); let a = [{}, {}];
    for (let i = 0; i < 60 * 60; i++) { if (i % 40 === 0) a = [0, 1].map(() => ({ x: rnd() * 2 - 1, z: rnd() * 2 - 1 })); sim.step(a.map(v => ({ ...v, grab: rnd() < .02, jump: rnd() < .02 }))); }
    for (const o of [...sim.players, ...sim.items]) { const t = o.body.translation(); assert.ok([t.x, t.y, t.z].every(Number.isFinite) && t.y > -5 && Math.abs(t.x) < 25 && Math.abs(t.z) < 15, JSON.stringify(t)); } }
});
test('the helper knows every way through the house', () => {
  for (const a in nodes) for (const b in nodes) assert.ok(route(nodes[a], nodes[b]).length, `${a} to ${b}`);
  for (const [a, b] of links) if (nodes[a][1] === nodes[b][1]) assert.ok(clear(nodes[a], nodes[b]), `${a} to ${b} is blocked`);
});
