// The computer-controlled partner, so one person can play too.
import { BED as B, RAMP } from './level.js';
const { hypot, abs, sin, cos, min } = Math;
/** Finds the way around one place. */
export function createNav(L) {
  const { nodes, links, jumps, solids } = L, near = {}; for (const [a, b] of links) { (near[a] ??= []).push(b); (near[b] ??= []).push(a); }
  for (const [a, b] of jumps) near[a].push(b);
  const far = (a, b) => hypot(a[0] - b[0], (a[1] - b[1]) * 3, a[2] - b[2]);
  const walls = [...solids.filter(s => s.kind !== 'ground').map(s => ({ x0: s.x - s.hx, x1: s.x + s.hx, y0: s.y - s.hy, y1: s.y + s.hy, z0: s.z - s.hz, z1: s.z + s.hz })),
    ...L.stairs.map(w => ({ x0: w.x0, x1: w.x1, y0: w.y1, y1: w.y0, z0: w.z0, z1: w.z1 })), { x0: 8.6, x1: RAMP.x1, y0: 0, y1: .5, z0: RAMP.z0, z1: RAMP.z1 }];
  /** Can somebody walk straight from one point to the other? Both at foot height. */
  function clear(a, b, R = .27) {
    if (abs(a[1] - b[1]) > .5) return false;
    const y0 = Math.max(a[1], b[1]) + .3, y1 = y0 + .8;
    return !walls.some(w => {
      if (w.y1 < y0 || w.y0 > y1) return false;
      let t0 = 0, t1 = 1;
      for (const [i, lo, hi] of [[0, w.x0 - R, w.x1 + R], [2, w.z0 - R, w.z1 + R]]) {
        const d = b[i] - a[i]; if (abs(d) < 1e-6) { if (a[i] < lo || a[i] > hi) return false; continue; }
        const u = (lo - a[i]) / d, v = (hi - a[i]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      return t0 < t1;
    });
  }
  const onStairs = p => L.stairs.find(s => p[0] > s.x0 - .3 && p[0] < s.x1 + .3 && p[2] < s.z1 && p[2] > s.z0 - .1 && p[1] > s.y1 + .06 && p[1] < s.y0 - .06);
  const closest = p => { const s = onStairs(p); if (s) return p[1] > (s.y0 + s.y1) / 2 ? s.top : s.bottom; const all = Object.keys(nodes); let seen = all.filter(k => clear(p, nodes[k])); if (!seen.length) seen = all.filter(k => clear(p, nodes[k], .02)); return (seen.length ? seen : all).reduce((m, k) => far(nodes[k], p) < far(nodes[m], p) ? k : m); };

  /** Names of the places to pass on the way from one point to another. */
  function route(from, to) {
    const a = closest(from), z = closest(to), back = { [a]: null }, dist = { [a]: 0 }, open = [a];
    while (open.length) { open.sort((x, y) => dist[x] - dist[y]); const n = open.shift(); if (n === z) break; for (const k of near[n]) { const d = dist[n] + far(nodes[n], nodes[k]); if (!(k in dist) || d < dist[k]) { dist[k] = d; back[k] = n; open.push(k); } } }
    const path = []; for (let n = z; n; n = back[n]) path.unshift(n); return path;
  }
  function walker() {
    let path = [], goal = null, age = 0;
    return (from, to) => {                                   // from and to are at foot height
      if (!goal || far(goal, to) > .8 || age++ > 60) { goal = [...to]; age = 0; path = route(from, to); const s = onStairs(from); if (s && path[1] && [s.top, s.bottom].includes(path[0]) && [s.top, s.bottom].includes(path[1])) path.shift(); }
      while (path.length && hypot(nodes[path[0]][0] - from[0], nodes[path[0]][2] - from[2]) < .3 && abs(nodes[path[0]][1] - from[1]) < .8) path.shift();
      if (clear(from, to)) path = []; else for (let i = path.length - 1; i > 0; i--) if (clear(from, nodes[path[i]])) { path = path.slice(i); break; }
      const t = path.length ? nodes[path[0]] : to, x = t[0] - from[0], z = t[2] - from[2], l = hypot(x, z);
      return { x: l > .05 ? x / Math.max(l, .3) : 0, z: l > .05 ? z / Math.max(l, .3) : 0, left: path.length };
    };
  }
  return { clear, route, walker };
}
export const feet = p => { const t = p.body.translation(); return [t.x, t.y - .82, t.z]; };

/** Notices when somebody pushes against something without getting anywhere, and jumps. */
export function unstick() {
  let n = 0;
  return (me, a) => { const v = me.body.linvel(); n = !me.item && hypot(a.x || 0, a.z || 0) > .4 && hypot(v.x, v.z) < .5 ? n + 1 : Math.max(0, n - 2); if (n > 35) { n = 0; return { ...a, jump: true }; } return a; };
}
/** The quick way out of the pickup, without pushing the load back out. */
export const leaveBed = p => p[0] > B.x0 + .2 && p[0] < B.x1 && p[1] > .55 && p[2] < B.z1 + .3 && { x: 0, z: 1, jump: p[2] > B.z1 - .65 };
/** Holds the other end and goes where the item goes. */
export function follow(sim, me) {
  const g = sim.gripWorld(me), t = me.body.translation(), x = g[0] - t.x - sin(me.yaw) * .5, z = g[2] - t.z - cos(me.yaw) * .5;
  return { x: x * 5, z: z * 5 };
}
const gap = (it, p) => { const c = it.body.translation(); return hypot(c.x - p[0], c.z - p[2]); };
export function createHelper(sim, me, boss) {
  const walk = createNav(sim.level).walker(), free = unstick(), trail = []; let rest = 0, aim = 0, tries = 0, long = 0;
  return () => free(me, think());
  function think() {
    rest--;
    const at = feet(boss); if (!trail.length || hypot(at[0] - trail[0][0], at[2] - trail[0][2]) > .08) { trail.unshift(at); if (trail.length > 80) trail.pop(); }
    if (me.item) return me.item.holders.includes(boss) ? { ...carry(at), lift: level() } : { grab: true };
    const it = boss.item, mine = feet(me);
    if (it && !it.light) {
      const c = it.body.translation(), b = boss.body.translation(), dx = c.x - b.x, dz = c.z - b.z, l = hypot(dx, dz) || 1, reach = l + .15;
      const side = [0, 1, -1][(++long / 170 | 0) % 3], ux = side ? -dz / l * side : dx / l, uz = side ? dx / l * side : dz / l, far = side ? min(...it.half.filter((h, i) => i !== 1)) + .5 : reach;   // no way to the far end: try the sides
      const goal = [c.x + ux * far, feet(boss)[1], c.z + uz * far], g = sim.findGrip(me); tries = l < 3 && hypot(c.x - mine[0], c.z - mine[2]) < it.half[0] + 1.3 ? tries + 1 : 0;
      if (g?.it === it && rest < 0 && (hypot(goal[0] - mine[0], goal[2] - mine[2]) < .75 || tries > 130)) { rest = 40; tries = long = 0; return { grab: true }; }
      return walk(mine, goal);
    }
    long = 0;
    const b = feet(boss);
    if (leaveBed(mine) && !(b[1] > .55 && b[0] > B.x0)) return leaveBed(mine);
    const broken = sim.level.fix && !it && sim.items.filter(i => i.loaded && i.health < 100).sort((x, y) => gap(x, mine) - gap(y, mine))[0];
    if (broken) {
      if (me.fix) { const off = abs(sim.needle(me) - .5); if (rest < 0 && off < sim.zone * aim) { rest = 55; aim = .4 + (aim * 7.3 + .31) % .9; return { grab: true }; } aim ||= .8; return {}; }
      const c = broken.body.translation(); return walk(mine, [c.x, 0, c.z]);
    }
    const d = hypot(b[0] - mine[0], b[2] - mine[2]);
    if (d < (hypot(...boss.want) ? 1.9 : 3.2) && abs(b[1] - mine[1]) < 1) return {};
    return walk(mine, b);
  }
  /** Holds the thing as high as the boss does. */
  function level() { const d = boss.lift - me.lift; return abs(d) < .03 ? 0 : d * 12; }
  /** Behind the leader: step where the leader stepped, so the item takes corners well. In front: just give way. */
  function carry(b) {
    const f = follow(sim, me), m = feet(me), gap = hypot(b[0] - m[0], b[2] - m[2]), [wx, wz] = boss.want, ahead = wx * (m[0] - b[0]) + wz * (m[2] - b[2]);
    if (ahead > .2 * gap || !hypot(wx, wz)) return f;
    let s = 0, i = 1; for (; i < trail.length && s < gap; i++) s += hypot(trail[i][0] - trail[i - 1][0], trail[i][2] - trail[i - 1][2]);
    if (i >= trail.length || s < gap) return f;
    const g = trail[i], x = g[0] - m[0], z = g[2] - m[2]; if (hypot(x, z) > 1.4) return f;
    return { x: f.x * .6 + x * 2.2, z: f.z * .6 + z * 2.2 };
  }
}
