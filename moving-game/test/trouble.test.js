// The surprises during a job and the vehicles.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import { createSim } from '../public/sim.js';
import { createTown } from '../public/town.js';
import { pushOut } from '../public/map.js';
import { house } from '../public/level.js';
import { JOBS, surprise } from '../public/jobs.js';
import { createTrouble, possible, POST, TROUBLES } from '../public/trouble.js';
import { CARS, carOf } from '../public/cars.js';
import { carry, drive, lay } from './play.js';
await R.init();
const job = id => JOBS.find(j => j.id === id), GRAB = { grab: true }, setup = (id, kind) => { const sim = createSim(R, house(job(id))), fuss = createTrouble(R, sim, kind, { start: .5 }), seen = [], run = (s, a = {}, b = {}) => { for (let i = 0; i < s * 60; i++) for (const e of fuss.step([i ? { ...a, grab: false, tip: false } : a, b])) seen.push(e.type); }; run(1); return { sim, fuss, seen, run }; };
const put = (p, x, y, z) => { p.body.setTranslation({ x, y: y + .82, z }, true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); };

test('three hits on the fuse box bring the light back, and only there', () => {
  const { sim, fuss, seen, run } = setup('grandma', 'dark'); assert.deepEqual(fuss.shot().slice(0, 3), [0, 1, 0]);
  put(sim.players[0], 13, 0, 4); run(.1, GRAB); assert.equal(fuss.shot()[2], 0); put(sim.players[0], POST[0] - .6, 0, POST[2]);
  for (let i = 0; i < 3; i++) { assert.ok(!fuss.solved); run(.2, GRAB); } assert.ok(fuss.solved); assert.equal(fuss.shot()[1], 0); assert.equal(seen.filter(t => t === 'light').length, 1);
});
test('without help the light comes back by itself', () => { const { fuss, run } = setup('grandma', 'dark'); run(76); assert.ok(fuss.solved); });
test('the dog steals a small thing without breaking it, and a petted dog never steals again', () => {
  const { sim, fuss, seen, run } = setup('teacher', 'dog'); for (let i = 0; i < 40 && fuss.state !== 'carry'; i++) run(.5); assert.equal(fuss.state, 'carry'); const it = fuss.prey, from = it.body.translation(); run(2); const to = it.body.translation(); assert.ok(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) > .5); assert.equal(it.health, 100);
  const [a, b, c] = fuss.at; put(sim.players[0], a + .5, b, c); run(.1, GRAB); assert.ok(fuss.solved); assert.equal(fuss.prey, null); assert.ok(!it.dog); const n = seen.filter(t => t === 'steal').length; run(20); assert.equal(seen.filter(t => t === 'steal').length, n);
});
test('a box with a child in it cannot be loaded until it is tipped over', () => {
  const { sim, fuss, seen, run } = setup('grandma', 'child'), it = sim.items.find(i => i.child); it.body.setTranslation({ x: 12, y: 1.2, z: .5 }, true); run(3); assert.ok(!it.loaded); assert.ok(seen.includes('giggle'));
  put(sim.players[0], 12, 0, 3.4); it.body.setTranslation({ x: 12.8, y: .4, z: 3.4 }, true); sim.players[0].yaw = Math.PI / 2; run(.6, GRAB); assert.equal(sim.players[0].item, it); run(.5, { tip: true }); assert.ok(fuss.solved); assert.ok(!it.child); assert.equal(it.health, 100); assert.ok(seen.includes('childout'));
});
test('rain makes the yard slippery, not the house', () => {
  const go = (kind, x) => { const { sim, run } = setup('grandma', kind), p = sim.players[0]; put(p, x, 0, x > 6 ? 3.6 : 1.2); run(.3); const from = p.body.translation().x; run(.25, { x: 1 }); return p.body.translation().x - from; };
  assert.ok(go('rain', 10) < go('dark', 10) * .85); assert.ok(Math.abs(go('rain', 0) - go('dark', 0)) < .02);
});
test('no surprise for the first two customers, then every kind comes, and only where it can', () => {
  const seen = new Set(); for (const j of JOBS) { assert.equal(surprise(j, 1, 7), null); for (let t = 0; t < 25; t++) { const s = surprise(j, 9, t); if (s) assert.ok(possible(j).includes(s)); seen.add(s); } } assert.deepEqual([...seen].map(String).sort(), [...Object.keys(TROUBLES), 'null'].sort());
});
for (const [id, kind] of [['grandma', 'dog'], ['student', 'dog'], ['guard', 'rain'], ['musician', 'dark']]) test(`two computer players finish ${id} with ${kind}`, async () => { const r = await carry(house(job(id)), { trouble: kind, seconds: 260 }); assert.ok(r.won); assert.ok(r.seen.includes('trouble')); });
test('every vehicle brings a load home, and the big truck keeps it better than the racer', async () => {
  const load = lay((await carry(house(job('bigwedding')))).sim), fell = {}; for (const car of CARS) { const calm = await drive(job('bigwedding'), load.map(l => ({ ...l })), { car, wet: true, seconds: 120 }); assert.ok(calm.won, car.id); assert.equal(calm.d.load().length, load.length, car.id); if (!['truck', 'racer'].includes(car.id)) continue; const wild = await drive(job('bigwedding'), load.map(l => ({ ...l })), { car, reckless: true, speed: 22, seconds: 120 }); fell[car.id] = wild.seen.filter(t => t === 'fell').length; } assert.equal(fell.truck, 0); assert.ok(fell.racer > 0);
});
test('the vehicles differ in speed, on the road and on grass', () => {
  const free = (x, z) => [-3, 0, 3].every(a => [-3, 0, 3].every(b => !pushOut(x + a, z + b, 1.2)[2])), meadow = [...Array(400)].map((_, i) => [40 + i % 20 * 5, 40 + (i / 20 | 0) * 5]).find(([x, z]) => { const d = createTown(R); d.truck.x = x; d.truck.z = z; d.step([{}, {}]); return d.truck.off && free(x, z); });
  const top = (car, grass) => { const d = createTown(R, { car }), at = grass ? meadow : [d.truck.x, d.truck.z]; let most = 0; for (let i = 0; i < 400; i++) { [d.truck.x, d.truck.z] = at; d.step([{ z: -1 }, {}]); most = Math.max(most, d.truck.v); } return most; };
  const road = Object.fromEntries(CARS.map(c => [c.id, top(c)])), grass = Object.fromEntries(CARS.map(c => [c.id, top(c, true)])); assert.ok(road.racer > road.pickup && road.pickup > road.tractor && road.tractor > road.donkey, JSON.stringify(road)); assert.ok(grass.tractor > grass.pickup, JSON.stringify(grass)); assert.equal(carOf('nonsense').id, 'pickup'); assert.equal(carOf(undefined).id, 'pickup');
});
