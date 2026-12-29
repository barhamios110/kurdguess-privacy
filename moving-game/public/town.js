// Life in the town: the pickup you drive wherever you like, two people who get in and out, traffic, animals, a football.
// The load is loose. It is simulated inside the pickup and feels every turn, bump and jump.
import { BED, pickup } from './level.js';
import { STEP } from './sim.js';
import { CARS } from './cars.js';
import { BUILDS, breathe } from './people.js';
import { HALF, INNER, SHOP, PITCH, TEA, lots, lines, things as THINGS, ramps, coins, discs, nearest, pushOut, land } from './map.js';
const { sin, cos, min, max, abs, hypot, sign, atan2, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), random = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, wrap = a => atan2(sin(a), cos(a));
/** The point of the pickup that its position means. */
export const PIVOT = [13.4, 0, (BED.z0 + BED.z1) / 2];

/** at: 'shop' or the address the pickup stands at. load: what lies in the pickup. alone: the second person stays at the ropes. got: coins found before. */
export function createTown(R, { at = 'shop', load = [], perks = {}, alone = false, shared = true, got = [], out = false, builds = [], car = CARS[0], wet = false } = {}) {
  const world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
  const events = [], say = (type, data) => events.push({ type, ...data }), rnd = random(4711 + load.length), grip = (perks.ropes ? .55 : .36) * car.grip;
  for (const s of pickup) world.createCollider(R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z).setFriction(grip));
  if (car.wall) for (const s of pickup) if (s.kind === 'bedside') world.createCollider(R.ColliderDesc.cuboid(s.hx, car.wall / 2, s.hz).setTranslation(s.x, 1.25 + car.wall / 2, s.z).setFriction(.2)); if (car.wall) world.createCollider(R.ColliderDesc.cuboid(.05, car.wall / 2 + .1, 1.1).setTranslation(BED.x0 - .02, 1.15 + car.wall / 2, PIVOT[2]).setFriction(.2));
  const place = it => { const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...it.at).setRotation(it.q).setLinearDamping(.1).setAngularDamping(.8).setCcdEnabled(true).setCanSleep(false)), [x, y, z] = it.half, r = .04; world.createCollider(R.ColliderDesc.roundCuboid(x - r, y - r, z - r, r).setMass(it.mass).setFriction(grip).setRestitution(.05), b); it.body = b; };
  const items = load.map(l => ({ ...l, body: null, ground: null, near: 0, far: 0, hitAt: -9 })); items.forEach(place);
  const from = at === 'shop' ? SHOP.spot : lots[at].spot, t = { x: from.x, z: from.z, a: from.a, y: 0, vy: 0, v: 0, steer: 0, roll: 0, pitch: 0, hop: 0, hopV: 0, ax: 0, az: 0, off: false, w: 0, nitro: 1, boost: false, brake: false, drift: 0 };
  const things = THINGS.map(o => ({ ...o, v: o.v0 || 0, yaw: o.a + (o.turn || 0) + (o.dir < 0 ? PI : 0), go: false, scared: 0, hop: 0, wait: 0 })), left = new Set(coins.map(c => c.id).filter(i => !got.includes(i)));
  const players = [0, 1].map(n => ({ n, build: builds[n] ?? BUILDS[0], breath: 1, puffed: false, seat: n, x: t.x, z: t.z, y: 0, vx: 0, vz: 0, vy: 0, yaw: t.a, cam: t.a, stun: 0, tea: 0, lift: 0, far: 0 })), ball = { x: PITCH.x, z: PITCH.z, y: .24, vx: 0, vz: 0, vy: 0, turn: 0, score: [0, 0] };
  let time = 0, power = 1, holding = false, tired = false, crashed = -9, iceTill = -9, goal = null, inside = 0, air = 0;
  if (out) players[0].seat = null, players[0].x = t.x + 2.2, players[0].z = t.z + 1;

  const outward = p => { const x = p.x - PIVOT[0], z = p.z - PIVOT[2]; return { x: t.x + cos(t.a) * x + sin(t.a) * z, y: p.y + t.y, z: t.z - sin(t.a) * x + cos(t.a) * z }; };
  function jolt(k) { k *= car.calm; t.hopV += k * .55; for (const it of items) if (it.body) { const v = it.body.linvel(), w = it.body.angvel(), f = holding ? .45 : 1; it.body.setLinvel({ x: v.x + (rnd() - .5) * k * .4 * f, y: v.y + k * (.7 + rnd() * .5) * f, z: v.z + (rnd() - .5) * k * .4 * f }, true); it.body.setAngvel({ x: w.x + (rnd() - .5) * k * f, y: w.y, z: w.z + (rnd() - .5) * k * f }, true); } }
  const hurt = (it, harm) => { if (!it.alive) it.health = max(0, it.health - harm * (it.fragile || 1) * (perks.care ? .65 : 1)); };
  const local = (x, z) => { const dx = x - t.x, dz = z - t.z; return [dx * cos(t.a) - dz * sin(t.a), dx * sin(t.a) + dz * cos(t.a)]; }, paved = (x, z) => { const r = hypot(x, z); if (r < INNER + HALF) return true; const n = nearest(x, z); return n && n.d < HALF + .4 || discs.some(d => hypot(d.x - x, d.z - z) < d.r) || ramps.some(r => { const u = (x - r.x) * cos(r.a) - (z - r.z) * sin(r.a); return u > -44 && u < 30 && abs((x - r.x) * sin(r.a) + (z - r.z) * cos(r.a)) < 3.4; }) || goal && hypot(goal.x - x, goal.z - z) < goal.r + 1; };

  function drivePickup(input) {
    const fly = t.y > .02, boost = t.boost = !!input.hold && t.nitro > 0 && !t.empty && t.v > -1, slide = (input.lift || 0) > .5 && abs(t.v) > 2, gas = boost ? 1 : clamp(-(input.z || 0), -1, 1), full = items.some(i => i.body), off = t.off = !paved(t.x, t.z), snow = land(t.x, t.z), road = (perks.engine ? 18.5 : 16) * car.top, top = (off ? min(road, (perks.tyres ? 11 : 8) * car.off) : road) + (boost ? off ? 4 : 7.5 : 0), icy = time < iceTill ? .22 : wet ? .62 : snow.env === 'snow' && snow.k > .5 ? .7 : 1, hold = perks.tyres ? 1 - (1 - icy) * .4 : icy, was = t.v, pull = (full ? 4.8 : 7) * car.pull * (perks.engine ? 1.2 : 1) + (boost ? 5 : 0);
    t.nitro = clamp(t.nitro + (boost ? -STEP / (perks.turbo ? 4.4 : 2.4) : STEP / 11 + (t.drift > .3 ? STEP / 3 : 0)), 0, 1); if (!t.nitro) t.empty = true; if (t.empty && (t.nitro > .25 && !input.hold)) t.empty = false; t.brake = gas < 0 && t.v > .3 || slide;
    let a = gas > 0 ? (t.v < 0 ? 9 : pull * (1 - t.v / top)) : gas < 0 ? (t.v > .3 ? -8.5 * hold : -3 * (1 + t.v / 5)) : -sign(t.v) * min(abs(t.v) / STEP, 1.3); if (t.v > top) a = min(a, off ? -7 : -3.5); if (slide) a = min(a, 0) - 2.2 * sign(t.v); if (!fly) t.v += a * STEP;
    t.steer += (clamp(input.x || 0, -1, 1) - t.steer) * min(1, STEP * 6.5 * hold); const turn = fly ? 0 : t.v * t.steer * (.62 / (1 + abs(t.v) * .15)) / 3.1 * (slide ? 1.75 : 1) * car.turn; t.a -= turn * STEP;
    /* the tyres: the car keeps going where it went, and grip pulls it straight again. Little grip is a drift. */
    const bite = fly ? 0 : (slide ? 1.5 : t.drift > .2 && abs(t.w) > 1.4 ? 4.5 : 15) * (icy < .5 ? .3 : wet ? .55 : 1); t.w += t.v * turn * STEP; const side = t.w * bite; t.w *= Math.exp(-bite * STEP); { const most = max(2, abs(t.v) * .62); t.w = clamp(t.w, -most, most); }
    t.x += (cos(t.a) * t.v - sin(t.a) * t.w) * STEP; t.z -= (sin(t.a) * t.v + cos(t.a) * t.w) * STEP;
    if (abs(t.w) > 1.7 && t.v > 5 && !fly) t.drift += STEP; else if (t.drift) { if (t.drift > .7) say('drift', { long: t.drift }); t.drift = 0; }
    if (off && !fly && abs(t.v) > 2 && rnd() < .05) jolt(.3 + abs(t.v) * .045);
    for (const r of ramps) { const u = (t.x - r.x) * cos(r.a) - (t.z - r.z) * sin(r.a), v = (t.x - r.x) * sin(r.a) + (t.z - r.z) * cos(r.a), sp = t.v * cos(t.a - r.a); if (!fly && abs(v) < 2 && u > -.2 && u < 1.4 && sp > 5) { t.vy = sp * .5; t.y = .05; air = 0; say('jump', { v: sp }); } }
    if (t.y > 0) { air += STEP; t.vy -= 13 * STEP; t.y += t.vy * STEP; if (t.y <= 0) { jolt(min(3.4, -t.vy * .5)); t.y = t.vy = 0; say('land', { air }); } }
    let hit = 0; for (const [d, r] of [[2.3, 1.15], [.2, 1.1], [-1.9, 1.15]]) { const x = t.x + cos(t.a) * d, z = t.z - sin(t.a) * d, [nx, nz, deep] = pushOut(x, z, r); if (deep) { t.x += nx - x; t.z += nz - z; if (d) t.a += clamp(((nx - x) * -sin(t.a) - (nz - z) * cos(t.a)) * sign(d) * .25, -.05, .05); hit = max(hit, deep); } }
    if (hit) { const sp = abs(t.v), hard = hit / STEP; if (hard > 2.5 && sp > 2.5) { knock(sp); t.drift = 0; } t.w *= .4; t.v *= hard > sp * .55 ? -.22 : .96; }
    return { was, side };
  }
  function knock(sp) { if (time - crashed < .8) return; crashed = time; jolt(min(3, .6 + sp * .16)); say('crash', { hard: sp }); }

  function onTheWay(horn, driven) {
    const ends = [[2.2, 1.5], [-1.9, 1.5]].map(([d]) => [t.x + cos(t.a) * d, t.z - sin(t.a) * d]), sp = abs(t.v), eyes = players.filter(p => p.seat === null);
    if (horn) say('horn');
    for (const o of things) {
      const far = hypot(o.x - t.x, o.z - t.z), l = lines[o.line];
      if (o.kind === 'car') {
        const c = cos(o.yaw), s = -sin(o.yaw), ahead = (x, z, w) => { const dx = x - o.x, dz = z - o.z, u = dx * c + dz * s; return u > 0 && u < 12 && abs(dx * -s + dz * c) < w; }, stop = ends.some(e => ahead(e[0], e[1], 2.5)) || eyes.some(p => ahead(p.x, p.z, 1.6)) || things.some(q => q !== o && (q.kind === 'car' || q.kind === 'sheep') && abs(q.x - o.x) < 12 && abs(q.z - o.z) < 12 && ahead(q.x, q.z, 1.5) && (q.kind === 'sheep' || q.line === o.line && q.dir === o.dir || q.line < o.line));
        o.v += ((stop ? 0 : o.v0) - o.v) * STEP * 3; o.wait = stop ? o.wait + STEP : 0; if (stop && far < 40 && o.wait > 1.5 && !o.told) { o.told = true; say('beep'); } if (!stop) o.told = false;
        if (o.wait > 7) { o.wait = 0; o.dir *= -1; } o.s += o.dir * o.v * STEP; if (!l.closed && (o.s < 5 || o.s > l.length - 3)) { o.dir = o.s < 5 ? 1 : -1; o.s = clamp(o.s, 5, l.length - 3); }
        o.off += clamp(o.dir * 2.1 - o.off, -STEP * 3, STEP * 3); const q = l.at(o.s, o.off); o.x = q.x; o.z = q.z; o.yaw += wrap(q.a + (o.dir < 0 ? PI : 0) - o.yaw) * min(1, STEP * 4);
      }
      if (far > 95) { if (o.kind === 'sheep' && o.go) { const h = THINGS[things.indexOf(o)]; o.off = h.off; o.go = o.fled = false; } if (o.fly) o.fly = null, o.x = THINGS[things.indexOf(o)].x, o.z = THINGS[things.indexOf(o)].z; continue; }
      if (o.kind === 'sheep') {
        if (far < 40 && !o.go) { o.go = true; o.dir = -o.home; say('herd', { look: o.look || 'sheep', first: things.find(q => q.kind === 'sheep' && q.line === o.line && abs(q.s - o.s) < 9) === o }); } if (horn && far < 24) o.scared = 2.2; o.scared = max(0, o.scared - STEP); o.hop = max(0, o.hop - STEP);
        if (o.scared && !o.fled) { o.fled = true; o.dir = sign(o.off) || 1; } if (o.go && !(o.dir * o.off > 9)) o.off += o.dir * (o.scared || o.hop ? 4.2 : o.pace) * STEP; const q = l.at(o.s, o.off); o.x = q.x; o.z = q.z; o.yaw = q.a - (o.dir || -o.home) * PI / 2;
      }
      if (o.fly) { o.fly.t += STEP; continue; } if (!driven && !sp || t.y > .6) continue;
      const d = min(...ends.map(e => hypot(e[0] - o.x, e[1] - o.z))), [u, v] = local(o.x, o.z);
      if (o.kind === 'bump' || o.kind === 'hole') { const on = o.kind === 'bump' ? abs((t.x - o.x) * cos(o.a) - (t.z - o.z) * sin(o.a)) < 1.4 && far < HALF + 1 : abs(u) < 2.4 && abs(abs(v) - .85) < .8; if (on && !o.on && sp > 1) { jolt(max(0, sp - (o.kind === 'bump' ? 3 : 2)) * (o.kind === 'bump' ? .27 : .2)); say('bump', { hard: sp > 7 }); } o.on = on; }
      else if (o.kind === 'ice') { if (abs(u) < 3 && abs(v) < 2.3 && sp > 2) { if (time > iceTill) say('ice'); iceTill = time + .5; } }
      else if (o.kind === 'cone') { if (d < 1.7 && sp > .5) { o.fly = { t: 0, x: o.x, z: o.z, vx: cos(t.a) * sp * .9 - sin(t.a) * -sign(v || 1) * 2, vz: -sin(t.a) * sp * .9 + cos(t.a) * sign(v || 1) * 2 }; say('cone'); } }
      else if (o.kind === 'sheep') { if (d < 1.55 && sp > .6 && !o.hop) { o.hop = 1; const q = l.at(o.s); o.dir = sign((o.x - t.x) * sin(q.a) + (o.z - t.z) * cos(q.a)) || 1; t.v *= .45; jolt(.8); say('baa', { look: o.look }); } }
      else if (d < 2.3) { const e = hypot(ends[0][0] - o.x, ends[0][1] - o.z) < hypot(ends[1][0] - o.x, ends[1][1] - o.z) ? ends[0] : ends[1], dx = e[0] - o.x, dz = e[1] - o.z, k = hypot(dx, dz) || 1; t.x += dx / k * (2.3 - k); t.z += dz / k * (2.3 - k); if (sp + o.v > 2) knock(sp); o.v *= .3; t.v *= sp > 2 ? -.25 : .6; }
    }
  }

  function walk(p, input, k) {
    p.stun = max(0, p.stun - STEP); p.tea = max(0, p.tea - STEP); const ix = p.stun ? 0 : clamp(input.x || 0, -1, 1), iz = p.stun ? 0 : clamp(input.z || 0, -1, 1), l = max(1, hypot(ix, iz)), weak = breathe(p, p.build, hypot(ix, iz) > .1 ? 1 : 0, STEP), fast = (perks.shoes ? 6 : 5) * (p.tea ? 1.45 : 1) * p.build.speed * (weak ? .55 : 1), c = cos(p.cam), s = sin(p.cam);
    const wx = (-iz * c + ix * s) / l * fast, wz = (iz * s + ix * c) / l * fast, g = p.y > .01 ? 2 : 11; p.vx += (wx - p.vx) * min(1, STEP * g); p.vz += (wz - p.vz) * min(1, STEP * g); if (hypot(wx, wz) > .5) p.yaw += wrap(atan2(wx, wz) - p.yaw) * min(1, STEP * 12);
    if (!shared || p.n === 0) p.cam -= ix * STEP * .9; if (input.jump && p.y <= .01 && !p.stun) { p.vy = 4.6 * p.build.jump; say('hop', { n: p.n }); } p.vy -= 13 * STEP; p.y = max(0, p.y + p.vy * STEP); if (!p.y) p.vy = max(0, p.vy);
    let [x, z] = pushOut(p.x + p.vx * STEP, p.z + p.vz * STEP, .34); const [u, v] = local(x, z);
    if (abs(u - .15) < 3.3 && abs(v) < 1.35 && t.y < .5) { const ex = 3.3 - abs(u - .15), ev = 1.35 - abs(v), side = ex < ev ? [sign(u - .15) * ex, 0] : [0, sign(v) * ev]; x += side[0] * cos(t.a) + side[1] * sin(t.a); z += -side[0] * sin(t.a) + side[1] * cos(t.a); if (abs(t.v) > 3 && !p.stun) { p.stun = 1.3; p.vx = cos(t.a) * t.v * .7; p.vz = -sin(t.a) * t.v * .7; p.vy = 3; p.y = .02; say('tumble', { n: p.n }); } }
    for (const o of things) if (o.kind === 'car' && o.v > 2 && !p.stun && hypot(o.x - x, o.z - z) < 1.7) { p.stun = 1.3; p.vx = cos(o.yaw) * 5; p.vz = -sin(o.yaw) * 5; p.vy = 3; p.y = .02; say('tumble', { n: p.n }); }
    p.x = x; p.z = z; const near = hypot(p.x - t.x, p.z - t.z); p.far = near;
    p.tip = abs(u) < 5.2 && abs(v) < 3.4 ? 'car' : hypot(p.x - TEA.x, p.z - TEA.z - 1.8) < 2.6 ? 'tea' : '';
    if (input.grab && !p.stun) {
      const b = hypot(ball.x - p.x, ball.z - p.z); if (b < 1.5) { ball.vx = sin(p.yaw) * 13; ball.vz = cos(p.yaw) * 13; ball.vy = 4; say('kick', { n: p.n }); }
      else if (p.tip === 'car' && abs(t.v) < 2) { p.seat = players.some(q => q.seat === 0) ? 1 : 0; say('in', { n: p.n }); } else if (p.tip === 'tea') { p.tea = 40; p.breath = 1; say('tea', { n: p.n }); }
    }
    const other = players[1 - p.n]; if (p.seat === null && (near > 30 && other.seat === 0 || shared && other.seat === null && p.n && hypot(p.x - other.x, p.z - other.z) > 24)) { if (other.seat === 0) p.seat = 1; else { p.x = other.x + 1; p.z = other.z; } say('pulled', { n: p.n }); }
  }
  function rollBall() {
    const b = ball; for (const p of players) if (p.seat === null) { const dx = b.x - p.x, dz = b.z - p.z, d = hypot(dx, dz) || .01; if (d < .62 && p.y < .6) { const v = max(2.4, hypot(p.vx, p.vz) * 1.25); b.vx = dx / d * v; b.vz = dz / d * v; b.x = p.x + dx / d * .62; b.z = p.z + dz / d * .62; } }
    { const [u, v] = local(b.x, b.z); if (abs(u) < 3.2 && abs(v) < 1.3) { const e = sign(v) || 1; b.x += sin(t.a) * e * (1.32 - abs(v)); b.z += cos(t.a) * e * (1.32 - abs(v)); b.vx = cos(t.a) * t.v * 1.3 + sin(t.a) * e * 3; b.vz = -sin(t.a) * t.v * 1.3 + cos(t.a) * e * 3; b.vy = abs(t.v) * .4; } }
    b.vy -= 11 * STEP; b.y += b.vy * STEP; if (b.y < .24) { b.y = .24; b.vy = b.vy < -1.5 ? b.vy * -.55 : 0; } const drag = b.y > .3 ? .999 : .986; b.vx *= drag; b.vz *= drag; const was = b.x; b.x += b.vx * STEP; b.z += b.vz * STEP; b.turn += hypot(b.vx, b.vz) * STEP / .24;
    const [x, z, deep] = pushOut(b.x, b.z, .24); if (deep) { const dx = x - b.x, dz = z - b.z, l = hypot(dx, dz) || 1, k = (b.vx * dx + b.vz * dz) / l; if (k < 0) { b.vx -= 1.6 * k * dx / l; b.vz -= 1.6 * k * dz / l; } b.x = x; b.z = z; }
    for (const e of [-1, 1]) { const g = PITCH.x + e * PITCH.hx; if ((was - g) * e < 0 && (b.x - g) * e >= 0 && abs(b.z - PITCH.z) < PITCH.goal && b.y < 1.7) { b.score[e < 0 ? 1 : 0]++; b.back = 1.4; say('goal', { score: [...b.score] }); } }
    if (b.back) { b.back -= STEP; b.vx *= .9; b.vz *= .9; } if (b.back < 0 || hypot(b.x - PITCH.x, b.z - PITCH.z) > 60) { b.back = 0; b.x = PITCH.x; b.z = PITCH.z; b.vx = b.vz = 0; }
  }

  function step(input = []) {
    events.length = 0; time += STEP; const driver = players.find(p => p.seat === 0), mate = players.find(p => p.seat === 1), di = driver ? input[driver.n] || {} : {}, mi = mate ? input[mate.n] || {} : {};
    const { was, side } = drivePickup(driver ? di : { z: abs(t.v) > .2 ? 1 * sign(t.v) : 0 }); onTheWay(!!(driver && di.horn || mate && !(alone && mate.n) && mi.horn), !!driver);
    for (const p of players) {
      const i = input[p.n] || {}, down = (i.lift || 0) < -.5 && !(p.lift < -.5); p.lift = i.lift || 0;
      if (p.seat === null) { walk(p, i); continue; }
      if (down && abs(t.v) < 3 && !t.y && !(alone && p.n)) { const e = p.seat ? -1 : 1, w = [1.2, -e * 1.9], x = t.x + cos(t.a) * w[0] + sin(t.a) * w[1], z = t.z - sin(t.a) * w[0] + cos(t.a) * w[1]; p.seat = null;[p.x, p.z] = pushOut(x, z, .34); p.y = 0; p.vx = p.vz = p.vy = 0; p.yaw = t.a - PI / 2; say('out', { n: p.n }); continue; }
      breathe(p, p.build, 0, STEP); p.x = t.x; p.z = t.z; p.y = 0; p.yaw = t.a + PI / 2; p.cam += wrap(t.a - p.cam) * min(1, STEP * 5); p.tip = '';
    }
    if (shared) { const c = driver ? t.a : players[0].seat === null ? players[0].cam : players[1].cam; if (driver) for (const p of players) p.cam += wrap(c - p.cam) * min(1, STEP * 5); else players.forEach(p => { p.cam = c; }); }
    rollBall();
    for (const i of left) { const c = coins[i]; if (hypot(c.x - t.x, c.z - t.z) < 2.6 && driver || players.some(p => p.seat === null && hypot(c.x - p.x, c.z - p.z) < 1.2)) { left.delete(i); say('coin', { id: i }); } }
    /* the one at the ropes, and the load */
    holding = !!(mate && mi.hold) && !tired; power = clamp(power + (holding ? -STEP / (3.4 * max(1, mate.build.strong)) : STEP / 4.2), 0, 1); if (power <= 0) tired = true; if (power > .3) tired = false;
    const real = clamp((t.v - was) / STEP, -26, 26); t.ax += (real - t.ax) * .35; t.az += (side - t.az) * .35;
    for (const it of items) if (it.body) {
      const b = it.body, m = it.mass; b.resetForces(false); b.addForce({ x: -t.ax * m, y: ((holding ? -15 : perks.ropes ? -3 : 0) + (t.y > .02 ? 8.2 : 0)) * m, z: -t.az * m }, true); it.before = b.linvel();
      if (holding) { const v = b.linvel(), w = b.angvel(); b.setLinvel({ x: v.x * .95, y: v.y, z: v.z * .95 }, true); b.setAngvel({ x: w.x * .92, y: w.y * .92, z: w.z * .92 }, true); }
    }
    if (items.length) world.step(); items.forEach(follow);
    t.roll += (clamp(t.az * .014, -.12, .12) - t.roll) * STEP * 6; t.pitch += (clamp(t.ax * .008 + t.vy * .03, -.2, .2) - t.pitch) * STEP * 6; t.hopV += (-t.hop * 220 - t.hopV * 13) * STEP; t.hop += t.hopV * STEP;
    if (goal && hypot(goal.x - t.x, goal.z - t.z) < goal.r && abs(t.v) < 1.3 && driver) { if ((inside += STEP) > .5) { inside = 0; goal = null; say('arrived'); } } else inside = 0;
    return events;
  }
  function follow(it) {
    if (it.body) {
      const c = it.body.translation(), v = it.body.linvel(), kick = hypot(v.x - it.before.x, v.y - it.before.y, v.z - it.before.z);
      if (kick > 1.5 && time - it.hitAt > .3) { it.hitAt = time; hurt(it, min(18, (kick - 1.1) * 3.2)); say('hit', { item: it, kick }); }
      if (c.x < BED.x0 - .1 || c.x > BED.x1 + 1.4 || c.z < BED.z0 - .15 || c.z > BED.z1 + .15 || c.y < .5) {
        const w = outward(c); world.removeRigidBody(it.body); it.body = null; hurt(it, 10 + abs(t.v) * .9);
        it.ground = { ...w, a: t.a, vx: cos(t.a) * (t.v + v.x) + sin(t.a) * v.z, vy: max(1.5, v.y), vz: -sin(t.a) * (t.v + v.x) + cos(t.a) * v.z, spin: 5 + rnd() * 5, turn: 0 }; say('fell', { item: it });
      }
    } else if (it.ground) {
      const g = it.ground, rest = it.half[1]; g.vy -= 9.81 * STEP; g.x += g.vx * STEP; g.y += g.vy * STEP; g.z += g.vz * STEP; g.turn += g.spin * STEP; [g.x, g.z] = pushOut(g.x, g.z, .5);
      if (g.y < rest) { g.y = rest; if (g.vy < -2) { g.vy *= -.3; say('thud', { item: it }); } else g.vy = 0; for (const k of ['vx', 'vz', 'spin']) g[k] *= .93; if (hypot(g.vx, g.vz) < .3) { g.spin = 0; g.turn = Math.round(g.turn / (2 * PI)) * 2 * PI; } }
      const d = it.far = hypot(g.x - t.x, g.z - t.z); it.near = d < 12 && abs(t.v) < .8 ? it.near + STEP : 0; if (it.near > 1) { it.near = 0; it.ground = null; reload(it); say('back', { item: it }); }
    }
  }
  /** Lift a fallen thing back on, on top of whatever is there. */
  function reload(it) {
    let best = null; for (const x of [BED.x0 + 1.2, BED.x0 + 2.2, BED.x0 + 3.1]) { let y = BED.y; for (const o of items) if (o.body) { const c = o.body.translation(); if (abs(c.x - x) < hypot(...o.half) * .8 + it.half[0]) y = max(y, c.y + max(o.half[1], .3)); } if (!best || y < best[1] - .05) best = [x, y]; }
    it.at = [clamp(best[0], BED.x0 + it.half[0], BED.x1 - it.half[0]), best[1] + it.half[1] + .08, PIVOT[2]]; it.q = { x: 0, y: 0, z: 0, w: 1 }; place(it); it.hitAt = time;
  }
  /** What arrives, and how it lies. */
  const cargo = () => { for (const it of items) if (it.body && it.body.translation().x > BED.x1 - .2) { world.removeRigidBody(it.body); it.body = null; reload(it); } return items.filter(i => i.body).map(i => { const c = i.body.translation(), { body, ground, near, far, before, hitAt, ...def } = i; return { ...def, at: [c.x, c.y, c.z], q: { ...i.body.rotation() } }; }); };
  return { truck: t, items, things, players, ball, left, step, load: cargo, set alone(v) { alone = v; const p = players[1]; if (v && p.seat === null) p.seat = players[0].seat === 1 ? 0 : 1; if (v && p.seat === 0) { p.seat = 1; if (players[0].seat === 1) players[0].seat = 0; } }, set car(c) { car = c; }, get goal() { return goal; }, set goal(g) { goal = g; inside = 0; }, get time() { return time; }, get power() { return power; }, get holding() { return holding; }, get tired() { return tired; } };
}
/** The helper at the ropes: pulls when the load wants to go. */
export const ropeMan = d => d.items.some(i => i.body) && hypot(d.truck.ax, d.truck.az) > (d.power > .6 ? 2 : 3.4);
