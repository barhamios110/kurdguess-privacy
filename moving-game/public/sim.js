// The game world without any picture: two movers, the things they carry, and what happens to them.
import { BUILDS, breathe } from './people.js';
export const STEP = 1 / 60;
const PLAYER = 1, SOLID = 2, ITEM = 4, FENCE = 8;        // who touches whom
const groups = (is, hits) => (is << 16) | hits;
const { hypot, min, max, abs, sin, cos, atan2, sign } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const RIDE = .82;                                         // height of a mover's middle above the ground
const REACH = 1.25, HAND = .5, STRENGTH = 350;

export const rotate = (q, v) => {
  const [x, y, z] = v, ix = q.w * x + q.y * z - q.z * y, iy = q.w * y + q.z * x - q.x * z, iz = q.w * z + q.x * y - q.y * x, iw = -q.x * x - q.y * y - q.z * z;
  return [ix * q.w - iw * q.x - iy * q.z + iz * q.y, iy * q.w - iw * q.y - iz * q.x + ix * q.z, iz * q.w - iw * q.z - ix * q.y + iy * q.x];
};
const mul = (a, b) => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
const conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w }), yawQ = a => ({ x: 0, y: sin(a / 2), z: 0, w: cos(a / 2) }), AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** From q to the turn that brings it to `to`: axis times angle. */
const toward = (q, to) => { const e = mul(to, conj(q)), s = e.w < 0 ? -1 : 1, l = hypot(e.x, e.y, e.z), a = 2 * atan2(l, abs(e.w)), k = l > 1e-6 ? s * a / l : 0; return [e.x * k, e.y * k, e.z * k]; };
/** Stands a thing on its next side: upright, on its back, on its end, upright again. */
export function tipped(q) {
  const ups = AXES.map(a => rotate(q, a)), i = ups.reduce((m, a, k) => abs(a[1]) > abs(ups[m][1]) ? k : m, 0), [x, y, z] = ups[(i + 1) % 3], l = hypot(-z, 1 + y, x) || 1;   // the shortest way that brings that side up
  return mul({ x: -z / l, y: 0, z: x / l, w: (1 + y) / l }, q);
}
/** What a thing takes along from place to place. */
export const lying = sim => sim.items.map(i => { const c = i.body.translation(), o = { at: [c.x, c.y, c.z], q: { ...i.body.rotation() } }; for (const k of ['id', 'kind', 'name', 'half', 'mass', 'light', 'fragile', 'alive', 'price', 'health', 'soft', 'ball', 'float', 'spill', 'shaky', 'runs']) if (i[k] !== undefined) o[k] = i[k]; return o; });
const turnTo = (from, to, most) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return from + clamp(d, -most, most); };

/**
 * L: a place from level.js. perks: what the movers bought: { care, shoes, tools, gloves }.
 */
export function createSim(R, L, perks = {}, builds = []) {
  const world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
  let slick = false; const queue = new R.EventQueue(true), events = [], byCollider = new Map();
  const say = (type, data) => events.push({ type, ...data });

  const fixed = (desc, g) => world.createCollider(desc.setFriction(.55).setCollisionGroups(g));
  for (const s of L.solids) fixed(R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z), groups(SOLID, PLAYER | ITEM));
  for (const s of L.hidden) fixed(R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z), groups(FENCE, s.who === 'player' ? PLAYER : PLAYER | ITEM));
  for (const w of L.wedges) {
    const p = []; for (const z of [w.z0, w.z1]) p.push(w.x0, w.y0, z, w.x1, w.y1, z, ...(w.y0 > w.y1 ? [w.x0, w.y1, z] : [w.x1, w.y0, z]));
    fixed(R.ColliderDesc.convexHull(new Float32Array(p)).setFriction(.35), groups(SOLID, PLAYER | ITEM)).setFriction(.35);
  }
  for (const s of L.stairs) for (const z of s.rails) { // the sloping handrails on the open sides of the stairs
    const h = s.y0 - s.y1, a = atan2(h, s.x1 - s.x0), len = hypot(h, s.x1 - s.x0);
    fixed(R.ColliderDesc.cuboid(len / 2, .35, .04).setTranslation((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2 + .38, z).setRotation({ x: 0, y: 0, z: -sin(a / 2), w: cos(a / 2) }), groups(SOLID, PLAYER | ITEM));
  }

  const items = L.items.map(def => {
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...def.at).setRotation(def.q ?? { x: 0, y: sin((def.yaw || 0) / 2), z: 0, w: cos((def.yaw || 0) / 2) }).setLinearDamping(def.float ? 1.2 : .15).setAngularDamping(def.ball ? 1.4 : .6).setGravityScale(def.float ? .25 : 1).setCcdEnabled(true));
    const [hx, hy, hz] = def.half, r = .04;
    const collider = world.createCollider((def.ball ? R.ColliderDesc.ball(hx) : R.ColliderDesc.roundCuboid(hx - r, hy - r, hz - r, r)).setMass(def.mass).setFriction(def.ball ? .8 : .32).setRestitution(def.soft ? .5 : .08).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(def.mass * 40), body);
    const it = { ...def, body, collider, holders: [], health: def.health ?? 100, hitAt: -9, loaded: false, home: def.at };
    byCollider.set(collider.handle, it); setSolid(it, true); return it;
  });
  /** What is delivered in the workshop stays where it is until somebody grabs it: nobody pushes a piano away by walking into it. */
  function stay(it, on) { if (it.stays === on || !on && !it.stays) return; it.stays = on; it.body.setEnabledTranslations(!on, true, !on, true); it.body.lockRotations(on, true); }
  /** A carried item passes through the movers, a loose one does not. */
  function setSolid(it, yes) { it.collider.setCollisionGroups(groups(ITEM, SOLID | FENCE | ITEM | (yes ? PLAYER : 0))); }

  const players = L.starts.map(([x, y, z], n) => {
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + RIDE, z).lockRotations().setLinearDamping(0));
    const collider = world.createCollider(R.ColliderDesc.capsule(.27, .27).setMass(62).setFriction(0).setCollisionGroups(groups(PLAYER, PLAYER | SOLID | ITEM | FENCE)), body);
    const p = { n, build: builds[n] ?? BUILDS[0], breath: 1, puffed: false, body, collider, yaw: 0, item: null, grip: null, stun: 0, ground: true, wait: 0, air: 0, pull: 0, lift: 0, fix: null, strain: 0, hand: [x, y + 1, z], want: [0, 0], home: [x, y, z] };
    byCollider.set(collider.handle, p); return p;
  });

  let time = 0, running = true;

  const gripWorld = p => { const b = p.item.body, t = b.translation(), v = rotate(b.rotation(), p.grip); return [t.x + v[0], t.y + v[1], t.z + v[2]]; };
  /** How far a thing reaches from its middle in one direction. */
  const span = (it, d) => { const q = it.body.rotation(); return AXES.reduce((s, a, i) => { const w = rotate(q, a); return s + abs(w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) * it.half[i]; }, 0); };
  const edge = min(...Object.values(L.nodes).map(n => n[0])) - 3;
  const tall = it => { const q = it.body.rotation(), e = [0, 1, 2].map(i => abs(rotate(q, [+(i === 0), +(i === 1), +(i === 2)])[1])); return e[0] * it.half[0] + e[1] * it.half[1] + e[2] * it.half[2]; };

  /** The best place on any item in reach: the middle of a side that faces sideways and is still free. */
  function findGrip(p) {
    const t = p.body.translation(); let best = null;
    for (const it of items) {
      if (it.light && it.holders.length || L.fix && it.loaded) continue;
      const b = it.body.translation(), q = it.body.rotation();
      if (it.light) { const d = hypot(b.x - t.x, b.z - t.z) - it.half[0]; if (d < REACH && abs(b.y - t.y) < 1.2 && (!best || d < best.d)) best = { it, grip: [0, 0, 0], d }; continue; }
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
        const n = [0, 0, 0]; n[a] = s; const w = rotate(q, n); if (abs(w[1]) > .75) continue;
        const grip = n.map((v, i) => v * it.half[i]);
        if (it.holders.some(h => h.grip.every((v, i) => abs(v - grip[i]) < .01))) continue;
        const g = rotate(q, grip), x = b.x + g[0] - t.x, y = b.y + g[1] - t.y, z = b.z + g[2] - t.z, d = hypot(x, z);
        if (y > 1.1 || y < -1.7 || d > REACH) continue;
        const side = it.half[a] < max(...it.half) * .62 ? .45 : 0;   // long things are held at the ends
        const away = side + ((x * w[0] + z * w[2]) > .1 ? .5 : 0);   // do not reach through the item
        if (!best || d + away < best.d) best = { it, grip, d: d + away };
      }
    }
    return best;
  }
  /** In the workshop: the damaged thing on the mat that this mover can reach. */
  function findFix(p) {
    if (!L.fix || p.item || p.stun > 0) return null; const t = p.body.translation(); let best = null, far = 9;
    for (const it of items) if (it.loaded && it.health < 100) { const c = it.body.translation(), d = hypot(c.x - t.x, c.z - t.z) - max(it.half[0], it.half[2]); if (d < 1 && d < far) { far = d; best = it; } }
    return best;
  }
  /** The moving pointer above a mover who repairs something, 0 to 1. The middle is right. */
  const needle = p => .5 - .5 * cos(time * 3.6 + p.n * 1.7);
  const zone = perks.tools ? .2 : .13;
  function hammer(p) {
    const it = p.fix, off = abs(needle(p) - .5), good = off < zone * .4 ? 2 : off < zone ? 1 : 0;
    p.swing = .35; if (p.rest > 0) return; p.rest = .3;
    it.health = min(100, it.health + [2, 13, 21][good]); if (it.health > 97) it.health = 100;
    if (!good) p.stun = .5;
    say('fix', { n: p.n, item: it, good }); if (it.health === 100) say('fixed', { n: p.n, item: it });
  }
  function grab(p) {
    const f = findGrip(p); if (!f) return say('miss', { n: p.n });
    p.item = f.it; p.grip = f.grip; p.wait = .5; p.lift = p.held = 0; p.pose = null; f.it.holders.push(p); if (f.it.holders.length === 1) f.it.before = f.it.health; f.it.loaded = f.it.told = false; stay(f.it, false); setSolid(f.it, false); f.it.body.wakeUp();
    say('grab', { n: p.n, item: f.it });
  }
  /** Turns the carried thing onto its next side. A big one is taken by the sides that then look at the movers. */
  function tip(p) {
    const it = p.item, q = it.body.rotation();
    if (it.light) { p.pose = mul(yawQ(-p.yaw), tipped(p.pose ? mul(yawQ(p.yaw), p.pose) : q)); p.wait = .5; }
    else {
      const to = tipped(q); for (const h of it.holders) { const n = rotate(conj(to), rotate(q, h.grip.map(sign))), a = n.reduce((m, v, k) => abs(v) > abs(n[m]) ? k : m, 0); h.grip = [0, 0, 0]; h.grip[a] = sign(n[a]) * it.half[a]; h.wait = 1.4; h.held = 0; h.pull = 0; }
      it.aim = { q: to, left: 1.3 };
    }
    say('tip', { n: p.n, item: it });
  }
  function release(p, why) {
    const it = p.item; if (!it) return;
    it.holders.splice(it.holders.indexOf(p), 1); p.item = p.grip = null; p.strain = p.lift = 0;
    if (!it.holders.length) { const v = it.body.linvel(), k = it.light ? 1 : .45; it.body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); }
    if (!it.holders.length) it.freeAt = time;             // becomes solid for movers once nobody stands in it
    say(why, { n: p.n, item: it });
  }
  function knock(p, x, z, how) { if (p.stun > 0) return; if (p.item) release(p, 'slip'); p.stun = 1.1; p.body.setLinvel({ x, y: 2.2, z }, true); say(how, { n: p.n }); }

  function movePlayer(p, input) {
    const b = p.body, t = b.translation(), v = b.linvel(), m = 62;
    if (t.y < -4) { b.setTranslation({ x: p.home[0], y: p.home[1] + 2, z: p.home[2] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    p.stun = max(0, p.stun - STEP);
    let x = clamp(input.x || 0, -1, 1), z = clamp(input.z || 0, -1, 1); const l = hypot(x, z); if (l > 1) { x /= l; z /= l; }
    if (p.stun > 0) x = z = 0;
    p.want = [x, z];

    // stay a little above the ground, so steps and slopes are smooth
    const hit = world.castRay(new R.Ray(t, { x: 0, y: -1, z: 0 }), RIDE + .5, true, undefined, groups(0xffff, SOLID | ITEM), undefined, b, c => !p.item || c.handle !== p.item.collider.handle);
    const far = hit ? hit.timeOfImpact : 9; p.ground = far < RIDE + .22; p.air = max(0, p.air - STEP);
    if (input.jump && p.ground && !p.air && v.y < 1 && !p.stun && (!p.item || p.item.light)) { b.setLinvel({ x: v.x, y: 4.7 * p.build.jump * (p.item?.float ? 1.4 : 1), z: v.z }, true); p.air = .3; say('jump', { n: p.n }); }
    let fy = 0; if (p.ground && !p.air) fy = m * clamp(9.81 + 260 * (RIDE - far) - 30 * v.y, -10, 60);

    const was = p.puffed, weak = breathe(p, p.build, l < .1 && !(p.item && !p.item.light) ? 0 : p.item ? p.item.light ? 1.5 : 2.6 : 1, STEP); if (weak && !was) say('puffed', { n: p.n });
    const up = clamp(input.lift || 0, -1, 1), raise = up > 0 ? weak ? 0 : up * p.build.lift : up; if (p.item && up > .5 && !p.build.lift && !p.asked) say('cannot', { n: p.n }); p.asked = up > .5;
    if (p.item) { p.lift = clamp(p.lift + raise * (perks.gloves ? 1.8 : 1.15) * STEP, p.item.light ? -.55 : -.6, !p.build.lift ? 0 : p.item.light ? .95 : 1.1); if (weak && p.lift > 0) p.lift = max(0, p.lift - STEP * .7); }
    const it = p.item, partner = it && it.holders.length > 1;
    const speed = !it ? 4.3 : it.light ? 3.7 : partner ? 2.7 : 1.5, legs = (perks.shoes ? 1.15 : 1) * p.build.speed * (weak ? .58 : 1), push = (p.ground ? (p.stun ? 380 : 1500) : 250) * (slick && t.x > 6.8 ? .36 : 1);
    let sx = x * speed * legs, sz = z * speed * legs;
    if (it && !it.light && it.spin && !p.stun) { const c = it.body.translation(); sx += it.spin * 1.15 * (t.z - c.z); sz -= it.spin * 1.15 * (t.x - c.x); }   // walk around it
    if (it && !it.light) {                                 // the further it stretches, the less you can pull away
      const g = gripWorld(p), ex = t.x + sin(p.yaw) * HAND - g[0], ez = t.z + cos(p.yaw) * HAND - g[2], gap = hypot(ex, ez);
      if (gap > .1) { const out = (sx * ex + sz * ez) / gap, cut = out > 0 ? out * clamp((gap - .15) / .75, 0, 1) : 0; sx -= ex / gap * cut; sz -= ez / gap * cut; }
      p.pull = gap > .72 ? p.pull + STEP : max(0, p.pull - STEP * 2);
    } else p.pull = 0;
    let fx = clamp((sx - v.x) * m * 14, -push, push), fz = clamp((sz - v.z) * m * 14, -push, push);

    if (it) {
      const ib = it.body, c = ib.translation();
      if (it.light) {
        if (l > .1) p.yaw = turnTo(p.yaw, atan2(x, z), 9 * STEP);
        if (input.turn) { const q = ib.rotation(); p.pose ??= mul(yawQ(-p.yaw), q); p.pose = mul(yawQ(input.turn * 2.8 * STEP), p.pose); }
        const deep = p.pose ? span(it, [sin(p.yaw), 0, cos(p.yaw)]) : it.half[0], reach = (HAND + deep) * (1 - max(0, p.lift) * .35), tx = t.x + sin(p.yaw) * reach, ty = max(t.y + .12 + p.lift, t.y - RIDE + (p.pose ? tall(it) : it.half[1]) + .06), tz = t.z + cos(p.yaw) * reach, dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = hypot(dx, dy, dz);
        if (d > 1.15 && !(p.wait > 0)) return release(p, 'slip');
        const k = min(16, 7 / max(d, .01)); ib.setLinvel({ x: dx * k, y: dy * k, z: dz * k }, true);
        p.wide = p.pose ? span(it, [cos(p.yaw), 0, -sin(p.yaw)]) : it.half[0];
        if (p.pose) { const e = toward(ib.rotation(), mul(yawQ(p.yaw), p.pose)), k = 10; p.grip = rotate(conj(ib.rotation()), [-sin(p.yaw) * deep, 0, -cos(p.yaw) * deep]); ib.setAngvel({ x: e[0] * k, y: e[1] * k, z: e[2] * k }, true); } else {
        const q = ib.rotation(), up = rotate(q, [0, 1, 0]), side = rotate(q, [0, 0, 1]), da = turnTo(0, p.yaw - atan2(side[0], side[2]), 9);
        const quarter = da - Math.round(da / (Math.PI / 2)) * Math.PI / 2; const flat = hypot(up[0], up[2]), s = up[1] < 0 ? 9 / max(flat, .05) : 9; ib.setAngvel({ x: -up[2] * s, y: quarter * 10, z: up[0] * s }, true); }
        p.hand = [c.x, c.y, c.z]; p.strain = .15;
      } else {
        p.held += STEP; const g = gripWorld(p), dirTo = atan2(c.x - t.x, c.z - t.z); p.yaw = turnTo(p.yaw, dirTo, 7 * STEP);
        const high = tall(it), base = clamp(high + .3, .8, 1.22), top = 1.78; p.lift = clamp(p.lift, min(0, high + .02 - base), top - base);
        const hold = t.y - RIDE + base + p.lift;
        const ex = t.x + sin(p.yaw) * HAND - g[0], ey = hold - g[1], ez = t.z + cos(p.yaw) * HAND - g[2], gap = hypot(ex, ez);
        const av = ib.angvel(), lv = ib.linvel(), rx = g[0] - c.x, ry = g[1] - c.y, rz = g[2] - c.z;
        const gx = lv.x + av.y * rz - av.z * ry, gy = lv.y + av.z * rx - av.x * rz, gz = lv.z + av.x * ry - av.y * rx;
        p.strain = clamp(gap * 1.1 + (partner ? .3 : .75), 0, 1); p.hand = g;
        if ((gap > 1.3 || abs(ey) > 1.35 && p.held > 1 || p.pull > (perks.shoes ? 1.4 : .8)) && !(p.wait > 0)) return knock(p, -ex * 1.5, -ez * 1.5, 'tumble');
        const M = it.mass * .5, k = 75, cc = 11, most = 620;
        const hx = clamp(M * (k * ex + cc * (v.x - gx)), -most, most), hz = clamp(M * (k * ez + cc * (v.z - gz)), -most, most);
        const lift = clamp(M * (9.81 + k * ey - cc * gy), 0, (partner ? 460 : STRENGTH) * max(1, p.build.strong) * (perks.gloves ? 1.2 : 1));
        ib.applyImpulseAtPoint({ x: hx * STEP, y: lift * STEP, z: hz * STEP }, { x: g[0], y: g[1], z: g[2] }, true);
        fx -= hx * .75; fz -= hz * .75;                     // the item pulls back on the mover
      }
    } else if (l > .1) p.yaw = turnTo(p.yaw, atan2(x, z), 12 * STEP);
    p.wait = max(0, p.wait - STEP);
    b.applyImpulse({ x: fx * STEP, y: fy * STEP, z: fz * STEP }, true);
  }

  /** Two people keep a big thing from rolling over between them. */
  function steady(it) {
    if (!it.holders.length) it.aim = null; if (it.light || !it.holders.length) return;
    if (it.aim) { const b = it.body, e = toward(b.rotation(), it.aim.q), a = b.angvel(), I = it.mass * (it.half[0] ** 2 + it.half[1] ** 2 + it.half[2] ** 2) / 3; it.aim.left -= STEP; if (it.aim.left < 0 || hypot(...e) < .06) it.aim = null; return void b.applyTorqueImpulse({ x: I * STEP * (60 * e[0] - 13 * a.x), y: I * STEP * (60 * e[1] - 13 * a.y), z: I * STEP * (60 * e[2] - 13 * a.z) }, true); }
    const b = it.body, q = b.rotation(), a = b.angvel(), I = it.mass * (it.half[0] ** 2 + it.half[1] ** 2 + it.half[2] ** 2) / 3, ax = it.holders[0].grip.map(v => sign(v)), n = rotate(q, ax);
    let best = [0, 1, 0], top = -1; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const e = [0, 0, 0]; e[i] = s; if (abs(ax[i]) > .5) continue; const w = rotate(q, e); if (w[1] > top) { top = w[1]; best = w; } }
    const roll = best[0] * n[2] - best[2] * n[0], k = 95 * roll;        // up x best, along the carrying line
    const d = it.holders.length > 1 ? 7 : 4;
    b.applyTorqueImpulse({ x: I * STEP * (-n[0] * k * -1 - a.x * d), y: I * STEP * (-n[1] * k * -1 - a.y * d), z: I * STEP * (-n[2] * k * -1 - a.z * d) }, true);
  }

  /** Animals do not wait where you put them. */
  function hop(it) {
    if (!it.alive || it.holders.length) { it.calm = 1.5; return; } if (it.loaded) return;
    it.calm = (it.calm ?? 2 + items.indexOf(it)) - STEP; if (it.calm > 0 || abs(it.body.linvel().y) > .2) return;
    it.calm = (1.3 + abs(sin(time * 13)) * 1.6) * (it.runs ? .55 : 1); let a = sin(time * 37 + items.indexOf(it)) * 3.1, go = 1.1;
    if (it.runs) { const c = it.body.translation(), near = players.map(p => p.body.translation()).filter(t => hypot(t.x - c.x, t.z - c.z) < 2.6 && abs(t.y - c.y) < 1.5)[0]; if (near) { a = atan2(c.z - near.z, c.x - near.x) + sin(time * 5) * .6; go = 2.3; } }   // it does not want to come
    it.body.setLinvel({ x: cos(a) * go, y: 2.5, z: sin(a) * go }, true); it.body.setAngvel({ x: 0, y: sin(time * 23) * 3, z: 0 }, true); say('baa', { item: it });
  }
  /** Things with a will of their own: water runs out when it leans, a motor shakes the hands. */
  function quirks(it) {
    if (it.spill && it.health > 25 && !(L.fix && it.loaded)) { const u = rotate(it.body.rotation(), [0, 1, 0])[1]; if (u < .62) { it.health = max(min(it.health, 25), it.health - 7 * STEP); it.wet = (it.wet || 0) - STEP; if (it.wet <= 0) { it.wet = .45; say('spill', { item: it }); } } else it.wet = 0; }
    if ((it.spill || it.float) && it.light && !it.holders.length) { const b = it.body, u = rotate(b.rotation(), [0, 1, 0]), a = b.angvel(); if (u[1] < .98) b.setAngvel({ x: a.x * .9 - u[2] * .8 + (u[1] < -.9 ? .3 : 0), y: a.y * .95, z: a.z * .9 + u[0] * .8 }, true); }   // heavy at the bottom, it stands up again
    if (it.shaky && it.holders.length) { const a = time * 41, m = it.mass; it.body.applyImpulse({ x: sin(a) * m * .012, y: cos(a * 1.3) * m * .012, z: cos(a) * m * .012 }, true); it.buzz = (it.buzz || 0) - STEP; if (it.buzz <= 0) { it.buzz = .5; say('rattle', { item: it }); } }
  }
  function step(inputs) {
    events.length = 0;
    if (running) time += STEP;
    for (const it of items) it.spin = clamp(it.holders.reduce((s, h) => s + (inputs[h.n]?.turn || 0), 0), -1, 1);
    players.forEach((p, n) => {
      const i = inputs[n] || {};
      p.rest = max(0, (p.rest || 0) - STEP); p.swing = max(0, (p.swing || 0) - STEP); p.fix = findFix(p);
      if (i.tip && p.item && p.stun <= 0 && !p.item.alive && !p.item.ball && !p.item.aim) tip(p);
      if (i.grab && p.stun <= 0) p.item ? release(p, 'drop') : p.fix ? hammer(p) : grab(p);
      movePlayer(p, i);
    });
    items.forEach(steady); items.forEach(hop); items.forEach(quirks);
    const before = items.map(it => it.body.linvel());
    world.step(queue);
    queue.drainContactForceEvents(e => {
      for (const [h, o] of [[e.collider1(), e.collider2()], [e.collider2(), e.collider1()]]) {
        const it = byCollider.get(h); if (!it?.half) continue;
        const other = byCollider.get(o), i = items.indexOf(it), now = it.body.linvel(), kick = hypot(now.x - before[i].x, now.y - before[i].y, now.z - before[i].z);   // a knock changes the speed, pressure does not
        if (other && !other.half) { const v = before[i], s = hypot(v.x, v.y, v.z); if (s > 3.6 && !it.light) knock(other, v.x * .7, v.z * .7, 'squash'); continue; }
        if (kick < 1.3) continue;
        const quiet = time - it.hitAt; it.hitAt = time; if (quiet > .35) { it.hitFrom = time; it.hitHarm = 0; } else if (time - it.hitFrom > .05) continue;   // rubbing against something is one knock, not many. A flat thing lands in two or three moments
        if (it.alive || it.dog || it.child) { if (it.child && kick > 6) say('hit', { item: it, kick, harm: 0 }); continue; }   // animals are tougher than furniture
        const all = min(30, (kick - 1.1) * (it.light ? 2.6 : 3) * (it.soft ? .15 : it.fragile || 1) * (perks.care ? .65 : 1)), harm = all - it.hitHarm; if (harm <= 0) continue; const again = it.hitHarm > 0; it.hitHarm = all; it.health = max(0, it.health - harm);
        if (!again || harm > 3) say('hit', { item: it, kick, harm });
      }
    });
    for (const it of items) {
      const c = it.body.translation(), v = it.body.linvel();
      if (!it.holders.length && (c.y < -4 || c.x < edge || abs(c.z) > 7.5)) { stay(it, false); it.done = false; it.health = max(it.health, it.before ?? 0);   // squeezed out through a wall: back where it began
        it.body.setTranslation({ x: it.home[0], y: it.home[1] + .5, z: it.home[2] }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); it.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
      if (it.freeAt != null && !it.holders.length) { const clear = players.every(p => { const t = p.body.translation(); return hypot(t.x - c.x, t.z - c.z) > .5 + max(it.half[0], it.half[2]) || abs(t.y - c.y) > 1.6; }); if (clear || time - it.freeAt > .35) { setSolid(it, true); it.freeAt = null; } }
      // on the roof of the pickup nobody can reach it: it rolls back down into the back
      it.roof = !it.holders.length && c.x > 15.2 && c.x < 18.4 && c.y > 1.5 && (it.float || hypot(v.x, v.y, v.z) < .3) ? (it.roof || 0) + STEP : 0;
      if (it.roof > .8) { it.roof = 0; it.body.setLinvel({ x: it.float ? -5.5 : -3.2, y: it.float ? 1 : 2.6, z: (.5 - c.z) * 1.5 }, true); }
      const was = it.loaded, b = L.goal;
      const lying = !it.child && !it.holders.length && c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && c.y > b.y && hypot(v.x, v.y, v.z) < .5;
      it.still = lying ? (it.still || 0) + STEP : 0; it.loaded = it.still > .4 || !!it.done; if (L.fix) stay(it, it.loaded && !it.holders.length); if (L.fix && it.loaded && it.health === 100) it.done = true;   // repaired is repaired, even if somebody bumps into it
      if (it.loaded && !was && !it.told) { it.told = true; say('loaded', { item: it }); }
    }
    if (running && items.every(i => i.loaded && (!L.fix || i.health === 100))) { running = false; say('win', { time }); }
    return events;
  }
  return { world, level: L, players, items, step, needle, zone, findGrip, gripWorld, set slick(v) { slick = v; }, get time() { return time; }, get running() { return running; } };
}
