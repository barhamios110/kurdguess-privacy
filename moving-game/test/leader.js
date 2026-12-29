// Computer players who lead the job, for the tests.
import { createNav, feet, unstick, leaveBed } from '../public/helper.js';
import { rotate } from '../public/sim.js';
const wide = it => { const q = it.body.rotation(); return [0, 1, 2].reduce((s, i) => s + abs(rotate(q, [+(i === 0), +(i === 1), +(i === 2)])[0]) * it.half[i], 0); };
const { hypot, abs, atan2, sin, cos } = Math;
/** Carries everything to its place, and goes back for anything that is not there yet. */
export function createLeader(sim, plan) {
  const L = sim.level, { nodes } = L, shop = !!L.fix, dir = shop ? -1 : 1, nav = createNav(L), [boss, mate] = sim.players, walk = nav.walker(), free = unstick();
  let job = 0, path = null, wait = 0, slow = 0, back = 0, idle = 0, age = 0, late = 0;
  const order = (plan ?? (shop ? shopPlan() : housePlan())).map(([id, x, z]) => ({ it: sim.items.find(i => i.id === id), x, z }));
  function shopPlan() { return [...sim.items].sort((a, b) => a.body.translation().x - b.body.translation().x).map((it, i, all) => [it.id, -5.2 + i * 7 / all.length, i % 2 ? 1.1 : -1]); }
  function housePlan() { const big = sim.items.filter(i => !i.light), small = sim.items.filter(i => i.light); return [...big.map((it, i) => [it.id, 13.7 - i * 1.4, .5]), ...small.map((it, i) => [it.id, 12.2 - i * .7, .5])]; }
  return () => {
    while (order[job]?.it.loaded && boss.item !== order[job].it) job++;
    let now = order[job]; if (!now && wait < -60) now = order.find(o => !o.it.loaded);
    const me = feet(boss); let a = {}; wait--;
    if (shop && !boss.item && wait > 0 && order.some(o => o.it.told === false && !o.it.loaded && !o.it.holders.length)) return {};   // let it settle
    if (now && shop && ++age > 1500) { age = 0; order.push(...order.splice(order.indexOf(now), 1)); path = null; wait = 40; return boss.item ? { grab: true } : {}; }   // cannot get it out: try another first
    if (now) {
      const c = now.it.body.translation(), goalY = shop ? 0 : .75;
      if (boss.item === now.it) {
        path ??= nav.route(me, [now.x, goalY, now.z]);
        const v = now.it.body.linvel(); slow = hypot(v.x, v.z) < .12 && (now.it.light || now.it.holders.length === 2) ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && !(!shop && c.x > 10.6)) { slow = 0; back = 45; }
        while (path.length && hypot(nodes[path[0]][0] - me[0], nodes[path[0]][2] - me[2]) < .35) path.shift();
        const past = shop && c.x < 6, t = past ? [now.x - (wide(now.it) + .5), 0, now.z] : path.length ? nodes[path[0]] : [now.x + dir, goalY, now.z], x = t[0] - me[0], z = t[2] - me[2], l = hypot(x, z) || 1;
        if (now.it.light || now.it.holders.length === 2) a = { x: x / l, z: z / l };
        if (back-- > 0) a = { x: -a.x + .3, z: -a.z };
        // things on the floor of the pickup: hold them high enough to go on top
        const pile = !shop && c.x > 8 && sim.items.some(o => o !== now.it && o.loaded && abs(o.body.translation().x - c.x) < o.half[0] + now.it.half[0] + .5); a.lift = pile ? 1 : 0;
        if (dir * (c.x - now.x) > 0 && (shop || c.y > 1) || !shop && c.x > 10.4 && ++late > 420) { a = { grab: true }; job++; age = late = 0; path = null; wait = shop ? 60 : 40; }
      } else if (!shop && leaveBed(me)) a = leaveBed(me);
      else {
        path = null; const g = sim.findGrip(boss), heavy = !now.it.light, at = hypot(c.x - me[0], c.z - me[2]);
        const y = c.x > 9.8 && c.x < 15.4 && c.z > -.7 && c.z < 1.7 ? .75 : Math.max(...L.levels.filter(v => v === 0 || c.y > v - .1)), goal = [c.x + (heavy ? dir * (wide(now.it) + .6) : 0), y, c.z]; if (shop && y === .75) goal[0] = Math.min(goal[0], 14.7);
        if (heavy && idle > 420 && !now.gave && g && g.it !== now.it && !g.it.loaded) { const o = order.find(o => o.it === g.it), i = order.indexOf(now); if (o) { now.gave = true; order.splice(order.indexOf(o), 1); order.splice(order.indexOf(now), 0, o); if (i !== order.indexOf(o)) job = order.indexOf(o); idle = 0; return {}; } }   // something else is in the way: take that first
        if (heavy && wait < 0) idle++;
        if (g?.it === now.it && wait < 0 && (heavy ? idle > 300 || hypot(goal[0] - me[0], goal[2] - me[2]) < .4 : at < 1.4)) { a = { grab: true }; wait = 60; idle = 0; } else a = walk(me, goal);
      }
    } else if (shop) {
      const it = sim.items.find(i => i.health < 100);
      if (boss.fix) { if (wait < 0 && abs(sim.needle(boss) - .5) < sim.zone * .7) { a = { grab: true }; wait = 25; } } else if (it) { const c = it.body.translation(); a = walk(me, [c.x, 0, c.z]); }
    }
    if (boss.stun || mate.stun) wait = 30;
    return free(boss, a);
  };
}
/** Drives in the right lane, slows for turns and for what is on the road. speed: the most it dares. */
export function createDriver(d, speed = 10, reckless = false) {
  return () => {
    const { truck: t, road } = d, fallen = d.items.find(i => i.ground && i.far < 60);
    if (fallen && !reckless) return t.v > .4 ? { z: 1, x: 0 } : fallen.far < 8 ? { hold: false } : { z: 1, ...lane(-9) };
    const next = [6, 14, 22, 30].map(q => road.at(t.s + q)), bend = Math.max(...next.map((p, i) => abs(p.a - road.at(t.s).a) / (6 + i * 8)));
    let want = reckless ? speed : Math.min(speed, Math.sqrt(3 / Math.max(bend, .001))), off = 2.1, horn = false;
    for (const o of reckless ? [] : d.things) { const gap = o.s - t.s; if (gap < -3 || gap > 26) continue;
      if (o.kind === 'bump') want = Math.min(want, 4 + Math.max(0, gap - 6) * .4); if (o.kind === 'parked') { off = gap > -3 ? .2 : 2.1; want = Math.min(want, 6); if (d.things.some(c => c.kind === 'oncoming' && c.v > 2 && c.s - t.s > 0 && c.s - t.s < 45)) want = Math.min(want, Math.max(0, gap - 9)); }
      if (o.kind === 'sheep' && abs(o.off) < 5 && gap > 1) { want = Math.min(want, Math.max(0, gap - 7)); horn = gap < 22 && (d.time * 60 | 0) % 50 === 0; } if (o.kind === 'hole' && abs(abs(o.off - 2.1) - .85) < .9) want = Math.min(want, 5.5); }
    return { ...lane(9 + t.v * .5, off), z: t.v < want ? -1 : t.v > want + 1 ? .7 : 0, horn };
    function lane(ahead, o = 2.1) { const p = road.at(t.s + ahead, o), to = atan2(-(p.z - t.z), p.x - t.x), e = atan2(sin(t.a - to), cos(t.a - to)); return { x: Math.max(-1, Math.min(1, e * 3.2)) }; }
  };
}
