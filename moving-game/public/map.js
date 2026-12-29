// The whole town as plain data: roads, houses, trees, addresses, and what lies about. Always the same town.
// The workshop is in the middle. Six roads lead out to the six places, and a ring road joins them.
import { PLACES } from './jobs.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, floor } = Math, TAU = PI * 2;
export const HALF = 4.3, RING = 130, INNER = 30, OUT = 300, EDGE = 338;      // half a road's width, and the radii
const maker = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, rnd = maker(90210), clamp = (v, a, b) => min(b, max(a, v));

/** Direction a: 0 is along x, and a quarter turn is along -z. off: metres to the right of the middle. */
function line(id, f, u0, u1, closed, env) {
  const raw = [], pts = []; for (let i = 0; i <= 3000; i++) raw.push(f(u0 + (u1 - u0) * i / 3000));
  let need = 0, gone = 0; for (let i = 1; i < raw.length; i++) { const [x0, z0] = raw[i - 1], [x1, z1] = raw[i], d = hypot(x1 - x0, z1 - z0); while (need <= gone + d) { const k = (need - gone) / d; pts.push({ x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k }); need += 2; } gone += d; }
  const n = pts.length; let a = 0; pts.forEach((p, i) => { const q = closed ? pts[(i + 1) % n] : pts[min(i + 1, n - 1)], o = closed ? pts[(i - 1 + n) % n] : pts[max(i - 1, 0)], w = atan2(-(q.z - o.z), q.x - o.x); a = i ? a + atan2(sin(w - a), cos(w - a)) : w; p.a = a; });
  const length = closed ? n * 2 : (n - 1) * 2;
  const at = (s, off = 0) => { let i = s / 2; i = closed ? ((i % n) + n) % n : clamp(i, 0, n - 1.001); const k = floor(i), t = i - k, p = pts[k], q = pts[(k + 1) % n], b = p.a + atan2(sin(q.a - p.a), cos(q.a - p.a)) * t; return { x: p.x + (q.x - p.x) * t + sin(b) * off, z: p.z + (q.z - p.z) * t + cos(b) * off, a: b }; };
  return { id, pts, at, length, closed, env };
}
const polar = (r, t, lat = 0) => [r * cos(t) + lat * sin(t), -r * sin(t) + lat * cos(t)], angle = i => PI / 6 + i * PI / 3;
export const spokes = PLACES.map((p, i) => line(i, r => polar(r, angle(i), sin((r - INNER) / (OUT - INNER) * TAU * 1.25) * (i % 2 ? 15 : -15)), INNER, OUT, false, p.env));
export const ring = line(6, t => polar(RING, t), 0, TAU, true, 'town'), inner = line(7, t => polar(INNER, t), 0, TAU, true, 'town'), lines = [...spokes, ring, inner];
/** How far along a spoke the distance r from the middle is. */
export const along = (l, r) => { let b = 0, d = 1e9; l.pts.forEach((p, i) => { const e = abs(hypot(p.x, p.z) - r); if (e < d) { d = e; b = i; } }); return b * 2; };

/* finding the nearest road quickly */
const CELL = 24, cells = new Map(), key = (x, z) => floor(x / CELL) * 1000 + floor(z / CELL);
for (const l of lines) l.pts.forEach((p, i) => { const k = key(p.x, p.z); cells.has(k) || cells.set(k, []); cells.get(k).push([p, l, i]); });
/** The nearest road within about 24 m: { d, line, s, off }, or null. */
export function nearest(x, z, only) {
  let best = 1e9, r = null; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (const e of cells.get(key(x + i * CELL, z + k * CELL)) || []) { if (only && e[1] !== only) continue; const d = (e[0].x - x) ** 2 + (e[0].z - z) ** 2; if (d < best) { best = d; r = e; } }
  if (!r) return null; const [p, l, i] = r, dx = x - p.x, dz = z - p.z; return { d: Math.sqrt(best), line: l, s: i * 2 + dx * cos(p.a) - dz * sin(p.a), off: dx * sin(p.a) + dz * cos(p.a) };
}
const DISC = 14, ends = spokes.map(l => { const p = l.at(l.length); return { x: p.x, z: p.z, r: DISC, a: p.a }; });
export const discs = ends;

/* the square in the middle */
export const SHOP = { x: -6, z: -14, hx: 7.4, hz: 3.6, spot: { x: -6, z: -4.6, a: 0, r: 5 } }, PITCH = { x: 9.5, z: 9, hx: 9.5, hz: 6, goal: 1.7 }, TEA = { x: -15.5, z: 9.5, hx: 1.7, hz: 1 };
/** Every customer has an address. spot: where the pickup stops. */
export const lots = {}, houses = [], trees = [], extras = [];
PLACES.forEach((p, i) => p.jobs.forEach((j, n) => {
  const l = spokes[i], big = n === 4, side = n % 2 ? -1 : 1, s = big ? l.length : along(l, [168, 199, 231, 262, 0, 231, 199][n]), q = l.at(s, big ? 0 : side * 7.2), e = ends[i], h = big ? { x: e.x + cos(e.a) * 21, z: e.z - sin(e.a) * 21 } : l.at(s, side * 17.5);
  lots[j.id] = { id: j.id, place: i, n, s, side, big, x: h.x, z: h.z, a: big ? e.a + PI / 2 : l.at(s).a + (side > 0 ? 0 : PI), env: p.env, plan: j.plan, hx: big ? 6.4 : 5.2, hz: big ? 4.4 : 4, walls: j.walls, spot: { x: q.x, z: q.z, a: l.at(s).a + PI, r: 5 } };
}));
/** Wooden ramps beside the ring road, with room to take off and land. */
export const ramps = spokes.map((l, i) => { const t = angle(i) + PI / 6, dir = i % 2 ? 1 : -1; return { x: (RING + 14) * cos(t), z: -(RING + 14) * sin(t), a: t + dir * PI / 2 }; });
/* a: which way the back of the house looks. Its door is towards the road. */
const taken = Object.values(lots), free = (x, z, r) => { const e = nearest(x, z); return (!e || e.d > r + HALF) && hypot(x, z) > INNER + 6 && hypot(x, z) < EDGE - 4 && ramps.every(q => { const u = (x - q.x) * cos(q.a) - (z - q.z) * sin(q.a), v = (x - q.x) * sin(q.a) + (z - q.z) * cos(q.a); return u < -44 || u > 38 || abs(v) > r + 4; }) && ends.every(d => hypot(d.x - x, d.z - z) > DISC + r) && taken.every(t => hypot(t.x - x, t.z - z) > r + (t.hx || 4) + 3.6 && (!t.spot || hypot(t.spot.x - x, t.spot.z - z) > r + 6.5)); };
/** Whose land this is: { env, k }, k from 0 (town) to 1. */
export function land(x, z) { const r = hypot(x, z), t = (atan2(-z, x) - angle(0) + TAU * 2) % TAU / (PI / 3), i = Math.round(t) % 6, side = abs(t - Math.round(t)); return { place: i, env: PLACES[i].env, k: clamp((r - 138) / 30, 0, 1) * clamp((.5 - side) / .06, 0, 1) }; }
const envAt = (x, z) => { const l = land(x, z); return l.k > .5 ? l.env : 'town'; };
for (const l of [...spokes, ring]) for (let s = l.closed ? 0 : 6; s < l.length; s += 7) for (const side of [-1, 1]) {
  const roll = rnd();
  if (roll < .3) { const q = l.at(s, side * (17 + rnd() * 9)); if (free(q.x, q.z, 5)) { const h = { x: q.x, z: q.z, a: q.a, hx: 2.6 + rnd() * 1.4, hz: 2.5, h: rnd() < .5 ? 3 : 5.6, c: rnd() * 5 | 0, env: envAt(q.x, q.z) }; houses.push(h); taken.push(h); } }
  for (let k = 0; k < 2; k++) if (rnd() < .5) { const q = l.at(s + rnd() * 6, side * (9.5 + rnd() * 26)); if (free(q.x, q.z, 2.6)) trees.push({ x: q.x, z: q.z, k: .8 + rnd() * .7, c: rnd() * 3 | 0, env: envAt(q.x, q.z) }); }
}
for (let i = 0; i < 260; i++) { const r = 60 + rnd() * 268, t = rnd() * TAU, x = r * cos(t), z = r * sin(t); if (free(x, z, 3) && trees.every(q => hypot(q.x - x, q.z - z) > 3)) trees.push({ x, z, k: .8 + rnd() * .9, c: rnd() * 3 | 0, env: envAt(x, z) }); }

/* what can be bumped into: circles { x, z, r } and boxes { x, z, a, hx, hz } */
const solids = [], hash = new Map(), solid = o => { const R = o.r ?? hypot(o.hx, o.hz); solids.push(o); for (let x = floor((o.x - R - 4) / 12); x <= floor((o.x + R + 4) / 12); x++) for (let z = floor((o.z - R - 4) / 12); z <= floor((o.z + R + 4) / 12); z++) { const k = x * 1000 + z; hash.has(k) || hash.set(k, []); hash.get(k).push(o); } };
trees.forEach(t => solid({ x: t.x, z: t.z, r: .3 * t.k + .1 })); houses.forEach(solid); Object.values(lots).forEach(l => solid({ x: l.x, z: l.z, a: l.a, hx: l.hx, hz: l.hz })); solid({ ...SHOP, a: 0 }); solid({ ...TEA, a: 0 });
/** Pushes a circle out of everything solid. Returns [x, z, how hard it was inside]. */
export function pushOut(x, z, r) {
  let deep = 0; for (const o of hash.get(floor(x / 12) * 1000 + floor(z / 12)) || []) {
    const dx = x - o.x, dz = z - o.z;
    if (o.r) { const d = hypot(dx, dz) || .01, in_ = o.r + r - d; if (in_ > 0) { x += dx / d * in_; z += dz / d * in_; deep = max(deep, in_); } continue; }
    const c = cos(o.a), s = sin(o.a), u = dx * c - dz * s, v = dx * s + dz * c, qu = clamp(u, -o.hx, o.hx), qv = clamp(v, -o.hz, o.hz); let eu = u - qu, ev = v - qv, d = hypot(eu, ev), in_ = r - d;
    if (!d) { const a = o.hx - abs(u), b = o.hz - abs(v); if (a < b) { eu = u < 0 ? -1 : 1; ev = 0; in_ = a + r; } else { eu = 0; ev = v < 0 ? -1 : 1; in_ = b + r; } d = 1; }
    if (in_ > 0) { eu /= d; ev /= d; x += (eu * c + ev * s) * in_; z += (-eu * s + ev * c) * in_; deep = max(deep, in_); }
  }
  const R = hypot(x, z); if (R > EDGE - r) { x *= (EDGE - r) / R; z *= (EDGE - r) / R; deep = max(deep, R - EDGE + r); } return [x, z, deep];
}
/** Is there a house at this point, with r metres to spare? */
export const indoors = (x, z, r) => (hash.get(floor(x / 12) * 1000 + floor(z / 12)) || []).some(o => { if (o.r) return false; const c = cos(o.a), s = sin(o.a), dx = x - o.x, dz = z - o.z; return abs(dx * c - dz * s) < o.hx + r && abs(dx * s + dz * c) < o.hz + r; });
export const blocked = (x, z, r) => pushOut(x, z, r)[2] > .01;

/* what is on the roads: s along a line, off to the right */
const WAYS = { town: ['hole', 'bump', 'sheep', 'parked', 'hole'], spring: ['hole', 'sheep', 'cow', 'rock', 'bump'], night: ['bump', 'parked', 'cones', 'hole', 'parked'], farm: ['hens', 'sheep', 'hole', 'rock', 'cow'], dry: ['rock', 'goats', 'hole', 'bump', 'hole'], snow: ['ice', 'ice', 'rock', 'sheep', 'hole'] };
export const things = []; const add = (kind, l, s, off, more) => { const q = l.at(s, off); things.push({ kind, line: l.id, s, off, x: q.x, z: q.z, a: q.a, ...more }); };
for (const l of spokes) {
  const cross = along(l, RING); let n = rnd() * 5 | 0;
  for (let s = 26; s < l.length - 16; s += 25 + rnd() * 14) {
    if (abs(s - cross) < 16) { s = cross + 4; continue; } const kinds = WAYS[s < cross ? 'town' : l.env]; let kind = kinds[n++ % 5];
    const lane = rnd() < .65 ? -1 : 1, near = taken.some(t => t.spot && t.place === l.id && abs(t.s - s) < 12); if (near && ['parked', 'rock', 'cones'].includes(kind)) kind = 'hole';
    if (kind === 'hole') { add('hole', l, s, lane * (1 + rnd() * 2)); if (rnd() < .4) add('hole', l, s + 7, lane * (.6 + rnd() * 2.4)); }
    else if (kind === 'bump') add('bump', l, s, 0); else if (kind === 'ice') add('ice', l, s, lane * (.4 + rnd() * 1.6), { turn: rnd() * 3 });
    else if (kind === 'cones') for (let i = 0; i < 5; i++) add('cone', l, s + i * 1.7, lane * (3.9 - i * .42)); else if (kind === 'rock' || kind === 'parked') add('parked', l, s, lane * 3.6, kind === 'rock' ? { look: 'rock', turn: rnd() * 6 } : { hue: rnd(), turn: lane < 0 ? PI : 0 });
    else { const side = rnd() < .5 ? -1 : 1, cow = kind === 'cow'; for (let i = 0; i < (cow ? 2 : 5); i++) add('sheep', l, s + (cow ? i * 3 : rnd() * 5), side * (5.6 + i * (cow ? 2.2 : 1.3) + rnd()), { look: { hens: 'hen', goats: 'goat', cow: 'cow' }[kind], home: side, pace: cow ? .62 : .75 + rnd() * .3 }); }
  }
  for (const k of [.3, .75]) add('car', l, l.length * k, k < .5 ? 2.1 : -2.1, { dir: k < .5 ? 1 : -1, hue: rnd(), v0: 7.5 });
}
for (let i = 0; i < 8; i++) { const dir = i % 2 ? 1 : -1; add('car', ring, ring.length * i / 8 + 20, dir * 2.1, { dir, hue: rnd(), v0: 8 }); }

/** Gold coins to find: six in the town and five in every other place. */
export const coins = []; { let guard = 0; const count = [0, 0, 0, 0, 0, 0], room = () => count.reduce((a, b) => a + b, 0) < 30; const put = (x, z) => coins.push({ id: coins.length, x, z }); let near = 0; while (near < 6 && guard++ < 999) { const t = rnd() * TAU, r = 44 + rnd() * 66, x = r * cos(t), z = r * sin(t); if (free(x, z, 1.4) && !blocked(x, z, 1.5) && coins.every(c => hypot(c.x - x, c.z - z) > 25)) { put(x, z); near++; } } guard = 0; while (room() && guard++ < 9999) { const t = rnd() * TAU, r = 160 + rnd() * 160, x = r * cos(t), z = r * sin(t), i = land(x, z).place; if (count[i] < 5 && land(x, z).k > .8 && free(x, z, 1.4) && !blocked(x, z, 1.5) && coins.every(c => hypot(c.x - x, c.z - z) > 18)) { put(x, z); count[i]++; } } }
/** Metres by road from an address to the workshop. */
export const roadTo = id => lots[id].s + 26;
