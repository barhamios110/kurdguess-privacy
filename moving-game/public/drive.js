// The drive back to the workshop. The load is loose: it is simulated inside the pickup and feels every turn and bump.
import { BED, pickup } from './level.js';
import { STEP } from './sim.js';
const { sin, cos, min, max, abs, hypot, sign, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
export const HALF = 4.3;                                  // half the width of the road
/** The point of the pickup that the position on the road means. */
export const PIVOT = [13.4, 0, (BED.z0 + BED.z1) / 2];
const random = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** A winding road that never crosses itself, as a point every 2 metres. a: direction, 0 is along x. */
const ROADS = {
  town: ['hole', 'hole', 'bump', 'sheep', 'parked'], spring: ['hole', 'sheep', 'cow', 'rock', 'bump'], night: ['bump', 'parked', 'cones', 'hole', 'parked'],
  farm: ['hens', 'sheep', 'hole', 'rock', 'cow'], dry: ['rock', 'goats', 'hole', 'bump', 'hole'], snow: ['ice', 'ice', 'rock', 'sheep', 'hole'],
};
export const roadOf = job => makeRoad(job.id.length * 31 + job.road, job.road, job.env);
export function makeRoad(seed, length, env = 'town') {
  const rnd = random(seed * 7919 + 13), pts = []; let x = 0, z = 0, a = 0, k = 0, want = 0, left = 0;
  for (let s = 0; s <= length + 60; s += 2) {
    pts.push({ x, z, a });
    if ((left -= 2) < 0) { left = 24 + rnd() * 34; const straight = s < 48 || s > length - 46 || rnd() < .22, side = abs(a) > .5 ? -sign(a) : rnd() < .5 ? -1 : 1; want = straight ? (s > length - 46 ? -a / 40 : 0) : side / (30 + rnd() * 40); if (s > length - 46) left = 8; }
    k += (want - k) * .22; a += k * 2; x += cos(a) * 2; z -= sin(a) * 2;
  }
  const at = (s, off = 0) => { const i = clamp(s / 2, 0, pts.length - 1.001), n = i | 0, f = i - n, p = pts[n], q = pts[n + 1], a = p.a + (q.a - p.a) * f; return { x: p.x + (q.x - p.x) * f + sin(a) * off, z: p.z + (q.z - p.z) * f + cos(a) * off, a }; };
  // things on the way
  const things = [], add = (kind, s, off, more) => things.push({ kind, s, off, ...more });
  let kindBefore = '';
  for (let s = 76; s < length - 45; s += 24 + rnd() * 16) {
    let kind; do kind = ROADS[env][rnd() * 5 | 0]; while (kind === kindBefore && kind !== 'ice'); kindBefore = kind;
    if (kind === 'hole') { add('hole', s, rnd() < .7 ? 1 + rnd() * 2 : -2.2); if (rnd() < .4) add('hole', s + 7, .6 + rnd() * 2.4); }
    else if (kind === 'bump') add('bump', s, 0);
    else if (kind === 'ice') add('ice', s, .4 + rnd() * 1.6, { turn: rnd() * 3 });
    else if (kind === 'cones') for (let i = 0; i < 5; i++) add('cone', s + i * 1.7, 3.9 - i * .42);
    else if (kind === 'rock') add('parked', s, 3.4, { look: 'rock', turn: rnd() * 6 });
    else if (kind === 'parked') add('parked', s, 3.5, { hue: rnd() });
    else if (kind === 'cow') { const side = rnd() < .5 ? -1 : 1; for (let i = 0; i < 2; i++) add('sheep', s + i * 3, side * (5.4 + i * 2.2), { look: 'cow', dir: -side, pace: .62, go: false, scared: 0, hop: 0 }); }
    else { const side = rnd() < .5 ? -1 : 1; for (let i = 0; i < 5; i++) add('sheep', s + rnd() * 5, side * (5.4 + i * 1.3 + rnd()), { look: kind === 'sheep' ? undefined : kind === 'hens' ? 'hen' : 'goat', dir: -side, pace: .75 + rnd() * .3, go: false, scared: 0, hop: 0 }); }
  }
  for (let s = 150; s < length + 30; s += (env === 'night' ? 75 : 105) + rnd() * 60) add('oncoming', s, -2.1, { v: 7.5, hue: rnd() });
  return { pts, at, length, things };
}

/** load: [{ half, mass, light, fragile, at, q, health, ... }] as it lay in the pickup. */
export function createDrive(R, job, load, perks = {}) {
  const road = roadOf(job), world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
  const events = [], say = (type, data) => events.push({ type, ...data }), rnd = random(job.road + 5), grip = perks.ropes ? .55 : .36;
  for (const s of pickup) world.createCollider(R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z).setFriction(grip));
  const put = it => {
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...it.at).setRotation(it.q).setLinearDamping(.1).setAngularDamping(.8).setCcdEnabled(true).setCanSleep(false)), [x, y, z] = it.half, r = .04;
    world.createCollider(R.ColliderDesc.roundCuboid(x - r, y - r, z - r, r).setMass(it.mass).setFriction(grip).setRestitution(.05), b); it.body = b;
  };
  const items = load.map(l => ({ ...l, body: null, ground: null, near: 0, hitAt: -9 })); items.forEach(put);
  const begin = road.at(26, 2.1), t = { x: begin.x, z: begin.z, a: begin.a, v: 0, steer: 0, s: 26, off: 2.1, roll: 0, pitch: 0, hop: 0, hopV: 0, ax: 0, az: 0 };
  const things = road.things.map(o => ({ ...o })); let time = 0, running = true, power = 1, holding = false, tired = false, crashed = -9, iceTill = -9;

  /** From inside the pickup to the world. */
  const out = p => { const x = p.x - PIVOT[0], z = p.z - PIVOT[2]; return { x: t.x + cos(t.a) * x + sin(t.a) * z, y: p.y, z: t.z - sin(t.a) * x + cos(t.a) * z }; };
  function jolt(k) { t.hopV += k * .55; for (const it of items) if (it.body) { const v = it.body.linvel(), w = it.body.angvel(), f = holding ? .45 : 1; it.body.setLinvel({ x: v.x + (rnd() - .5) * k * .4 * f, y: v.y + k * (.7 + rnd() * .5) * f, z: v.z + (rnd() - .5) * k * .4 * f }, true); it.body.setAngvel({ x: w.x + (rnd() - .5) * k * f, y: w.y, z: w.z + (rnd() - .5) * k * f }, true); } }
  const hurt = (it, harm) => { if (it.alive) return; it.health = max(0, it.health - harm * (it.fragile || 1) * (perks.care ? .65 : 1)); };

  function step(input = {}) {
    events.length = 0; if (!running) return events; time += STEP;
    /* the pickup */
    const gas = clamp(-(input.z || 0), -1, 1), offroad = abs(t.off) > HALF + .3, top = offroad ? (perks.tyres ? 10 : 6) : 15.5, icy = time < iceTill ? .22 : job.env === 'snow' ? .7 : 1, hold = perks.tyres ? 1 - (1 - icy) * .4 : icy, was = t.v;
    let a = gas > 0 ? (t.v < 0 ? 9 : 4.6 * (1 - t.v / top)) : gas < 0 ? (t.v > .3 ? -8.5 * hold : -3 * (1 + t.v / 4)) : -sign(t.v) * min(abs(t.v) / STEP, 1.1);
    if (t.v > top) a = min(a, -7); t.v += a * STEP;
    t.steer += (clamp(input.x || 0, -1, 1) - t.steer) * min(1, STEP * 6.5 * hold);
    const turn = t.v * t.steer * (.5 / (1 + abs(t.v) * .13)) / 3.1; t.a -= turn * STEP;
    t.x += cos(t.a) * t.v * STEP; t.z -= sin(t.a) * t.v * STEP;
    { let i = clamp((t.s / 2 | 0) - 6, 0, 1e9), best = 1e9, n = i; for (const end = min(road.pts.length - 1, i + 14); i <= end; i++) { const p = road.pts[i], d = (p.x - t.x) ** 2 + (p.z - t.z) ** 2; if (d < best) { best = d; n = i; } }
      const p = road.pts[n], dx = t.x - p.x, dz = t.z - p.z; t.s = n * 2 + dx * cos(p.a) - dz * sin(p.a); t.off = dx * sin(p.a) + dz * cos(p.a);
      if (abs(t.off) > 8.4) { const push = t.off - sign(t.off) * 8.4; t.x -= sin(p.a) * push; t.z -= cos(p.a) * push; t.v *= .985; }
      if (t.s < 2) { t.v = max(t.v, 0); if (t.s < 1) { t.x += cos(p.a) * .1; t.z -= sin(p.a) * .1; } } }
    if (offroad && abs(t.v) > 2 && rnd() < .07) jolt(.35 + abs(t.v) * .05);
    /* what lies on the road */
    const nose = { x: t.x + cos(t.a) * 2.2, z: t.z - sin(t.a) * 2.2 }, tail = { x: t.x - cos(t.a) * 2, z: t.z + sin(t.a) * 2 };
    if (input.horn) say('horn');
    for (const o of things) {
      if (abs(o.s - t.s) > 90) continue;
      if (o.kind === 'oncoming') { const stop = o.s - t.s < 13 && o.s > t.s && t.off < .9; o.v += ((stop ? 0 : 7.5) - o.v) * STEP * 3; if (stop && !o.told) { o.told = true; say('beep', { o }); } o.s -= o.v * STEP; }
      if (o.kind === 'sheep') {
        if (o.s - t.s < 48) o.go = true; if (input.horn && abs(o.s - t.s) < 26) o.scared = 2.2;
        o.scared = max(0, o.scared - STEP); o.hop = max(0, o.hop - STEP);
        if (o.scared && !o.fled) { o.fled = true; if (abs(o.off) < 5.5) o.dir = sign(o.off) || 1; else o.dir = sign(o.off); }
        if (o.go && !(o.dir * o.off > 9)) o.off += o.dir * (o.scared || o.hop ? 4.2 : o.pace) * STEP;
      }
      const w = road.at(o.s, o.off), d = min(hypot(w.x - nose.x, w.z - nose.z), hypot(w.x - tail.x, w.z - tail.z)), sp = abs(t.v);
      if (o.kind === 'bump') { const on = abs(o.s - t.s) < 1.4; if (on && !o.on && sp > 1) { jolt(max(0, sp - 3) * .27); say('bump', { hard: sp > 7 }); } o.on = on; }
      else if (o.kind === 'ice') { if (abs(o.s - t.s) < 3 && abs(o.off - t.off) < 2.3 && sp > 2) { if (time > iceTill) say('ice', { o }); iceTill = time + .5; } }
      else if (o.kind === 'cone') { if (d < 1.7 && sp > .5 && !o.fly) { o.fly = { t: 0, side: sign(o.off - t.off) || 1, v: sp }; say('cone', { o }); } if (o.fly) o.fly.t += STEP; }
      else if (o.kind === 'hole') { const on = abs(o.s - t.s) < 2.4 && abs(abs(o.off - t.off) - .85) < .8; if (on && !o.on && sp > 1) { jolt(max(0, sp - 2) * .2); say('bump', { hard: sp > 8 }); } o.on = on; }
      else if (o.kind === 'sheep') { if (d < 1.55 && sp > .6 && !o.hop) { o.hop = 1; o.dir = sign(o.off - t.off) || 1; t.v *= .45; jolt(.8); say('baa', { o }); } }
      else if (d < 2.35) { const dx = t.x - w.x, dz = t.z - w.z, l = hypot(dx, dz) || 1; t.x += dx / l * .12; t.z += dz / l * .12; if (time - crashed > 1 && sp + (o.v || 0) > 1.5) { crashed = time; jolt(min(3, .6 + sp * .16)); say('crash', { hard: sp }); } t.v *= sp > 2 ? -.3 : .5; }
    }
    /* the man at the ropes */
    holding = !!input.hold && !tired; power = clamp(power + (holding ? -STEP / 3.4 : STEP / 4.2), 0, 1); if (power <= 0) tired = true; if (power > .3) tired = false;
    /* the load feels it all */
    const real = clamp((t.v - was) / STEP, -26, 26), side = t.v * turn; t.ax += (real - t.ax) * .35; t.az += (side - t.az) * .35;
    for (const it of items) if (it.body) {
      const b = it.body, m = it.mass; b.resetForces(false); b.addForce({ x: -t.ax * m, y: (holding ? -15 : perks.ropes ? -3 : 0) * m, z: -t.az * m }, true); it.before = b.linvel();
      if (holding) { const v = b.linvel(), w = b.angvel(); b.setLinvel({ x: v.x * .95, y: v.y, z: v.z * .95 }, true); b.setAngvel({ x: w.x * .92, y: w.y * .92, z: w.z * .92 }, true); }
    }
    world.step();
    for (const it of items) {
      if (it.body) {
        const c = it.body.translation(), v = it.body.linvel(), kick = hypot(v.x - it.before.x, v.y - it.before.y, v.z - it.before.z);
        if (kick > 1.5 && time - it.hitAt > .3) { it.hitAt = time; hurt(it, min(18, (kick - 1.1) * 3.2)); say('hit', { item: it, kick }); }
        if (c.x < BED.x0 - .1 || c.x > BED.x1 + 1.4 || c.z < BED.z0 - .15 || c.z > BED.z1 + .15 || c.y < .5) {
          const w = out(c), q = it.body.rotation(); world.removeRigidBody(it.body); it.body = null; hurt(it, 10 + abs(t.v) * .9);
          it.ground = { ...w, q, a: t.a, vx: cos(t.a) * (t.v + v.x) + sin(t.a) * v.z, vy: max(1.5, v.y), vz: -sin(t.a) * (t.v + v.x) + cos(t.a) * v.z, spin: 5 + rnd() * 5, turn: 0, s: t.s }; say('fell', { item: it });
        }
      } else if (it.ground) {
        const g = it.ground, flat = min(...it.half); g.vy -= 9.81 * STEP; g.x += g.vx * STEP; g.y += g.vy * STEP; g.z += g.vz * STEP; g.turn += g.spin * STEP;
        const rest = it.half[1]; if (g.y < rest) { g.y = rest; if (g.vy < -2) { g.vy *= -.3; say('thud', { item: it }); } else g.vy = 0; for (const k of ['vx', 'vz', 'spin']) g[k] *= .93; if (hypot(g.vx, g.vz) < .3) { g.spin = 0; g.turn = Math.round(g.turn / (2 * PI)) * 2 * PI; } }
        const d = hypot(g.x - t.x, g.z - t.z); it.near = d < 12 && abs(t.v) < .8 ? it.near + STEP : 0; it.far = d;
        if (it.near > 1) { it.near = 0; it.ground = null; reload(it); say('back', { item: it }); }
      }
    }
    /* tilt for the picture */
    t.roll += (clamp(t.az * .012, -.09, .09) - t.roll) * STEP * 6; t.pitch += (clamp(t.ax * .008, -.05, .05) - t.pitch) * STEP * 6; t.hopV += (-t.hop * 220 - t.hopV * 13) * STEP; t.hop += t.hopV * STEP;
    if (t.s > road.length) { running = false; say('arrived', { time }); }
    return events;
  }
  /** Lift a fallen thing back on, on top of whatever is there. */
  function reload(it) {
    let best = null; for (const x of [BED.x0 + 1.2, BED.x0 + 2.2, BED.x0 + 3.1]) { let y = BED.y; for (const o of items) if (o.body) { const c = o.body.translation(); if (abs(c.x - x) < hypot(...o.half) * .8 + it.half[0]) y = max(y, c.y + max(o.half[1], .3)); } if (!best || y < best[1] - .05) best = [x, y]; }
    it.at = [clamp(best[0], BED.x0 + it.half[0], BED.x1 - it.half[0]), best[1] + it.half[1] + .08, PIVOT[2]]; it.q = { x: 0, y: 0, z: 0, w: 1 }; put(it); it.hitAt = time;
  }
  /** What arrives, and how it lies. */
  const load2 = () => { for (const it of items) if (it.body && it.body.translation().x > BED.x1 - .2) { world.removeRigidBody(it.body); it.body = null; reload(it); } return items.filter(i => i.body).map(i => { const c = i.body.translation(), { body, ground, near, before, hitAt, ...def } = i; return { ...def, at: [c.x, c.y, c.z], q: { ...i.body.rotation() } }; }); };
  return { road, truck: t, items, things, step, load: load2, get time() { return time; }, get running() { return running; }, get power() { return power; }, get holding() { return holding; }, get tired() { return tired; } };
}
/** The helper at the ropes: pulls when the load wants to go. */
export const ropeMan = d => Math.hypot(d.truck.ax, d.truck.az) > (d.power > .6 ? 2 : 3.4);
