// Fat gets tired early, slim cannot raise things, normal is good at both.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import { createSim } from '../public/sim.js';
import { createTown } from '../public/town.js';
import { house, workshop } from '../public/level.js';
import { JOBS } from '../public/jobs.js';
import { BUILDS, cleanLook } from '../public/people.js';
import { carry, lay } from './play.js';
await R.init(); const [normal, fat, slim] = BUILDS;
function lift(build) { const s = createSim(R, house(JOBS[0]), {}, [build, normal]), box = s.items[0], ev = []; s.players[0].body.setTranslation({ x: 2.2, y: 3.85, z: .9 }, true); for (let i = 0; i < 30; i++) s.step([{}, {}]); s.step([{ grab: true }, {}]); assert.equal(s.players[0].item, box); for (let i = 0; i < 40; i++) s.step([{}, {}]); const y = box.body.translation().y; for (let i = 0; i < 60; i++) ev.push(...s.step([{ lift: 1 }, {}]).map(e => e.type)); const up = box.body.translation().y - y; for (let i = 0; i < 90; i++) s.step([{ lift: -1 }, {}]); return { up, ev, low: box.body.translation().y - y }; }
test('slim cannot raise things, fat is the quickest', () => { const n = lift(normal), f = lift(fat), s = lift(slim); assert.ok(n.up > .5 && f.up >= n.up); assert.ok(s.up < .05, `${s.up}`); assert.equal(s.ev.filter(e => e === 'cannot').length, 1); assert.ok(s.low < -.2, 'slim can still put it down'); });
test('fat gets tired, slows down and recovers, the others never', () => {
  const walk = b => { const t = createTown(R, { builds: [b, normal] }), p = t.players[0]; t.step([{ lift: -1 }]); p.x = -40; p.z = 12; let tired = 0; const v = []; for (let i = 0; i < 1800; i++) { t.step([{ z: i % 240 < 120 ? -1 : 1 }]); if (p.puffed && !tired) tired = i / 60; v.push(Math.hypot(p.vx, p.vz)); } const breath = p.breath; for (let i = 0; i < 400; i++) t.step([{}]); return { tired, top: Math.max(...v), end: p.breath, breath }; };
  const n = walk(normal), f = walk(fat), s = walk(slim); assert.equal(n.tired, 0); assert.equal(s.tired, 0); assert.ok(f.tired > 15 && f.tired < 28, `${f.tired}`); assert.equal(f.end, 1); assert.ok(s.top > n.top && n.top > f.top);
});
for (const [a, b] of [[fat, fat], [slim, slim], [fat, slim], [slim, normal]]) test(`${a.name} and ${b.name} can finish a house and a workshop`, async () => { for (const id of ['haji', 'grandma']) { const j = JOBS.find(q => q.id === id), h = await carry(house(j), { builds: [a, b] }); assert.ok(h.won, `${id} house`); const w = await carry(workshop(lay(h.sim)), { builds: [a, b] }); assert.ok(w.won, `${id} workshop`); } });
test('a strange look becomes a real one', () => { assert.deepEqual(cleanLook(['x', 99, -1]), [0, 0, 2]); assert.deepEqual(cleanLook(null), [0, 0, 2]); assert.deepEqual(cleanLook([2, 3, 1]), [2, 3, 1]); });
