// A computer player who leads the job, for the tests.
import { walker, feet, route, unstick, leaveBed } from '../public/helper.js';
import { nodes } from '../public/level.js';
const { hypot, abs } = Math;
/** Carries the things out in the order of the plan, and goes back for anything that fell off. */
export function createLeader(sim, plan) {
  const [boss, mate] = sim.players, walk = walker(), free = unstick();
  let job = 0, path = null, wait = 0, slow = 0, back = 0, idle = 0;
  const order = plan.map(([id, x, z]) => ({ it: sim.items.find(i => i.id === id), x, z }));
  return () => {
    let now = order[job]; if (!now && wait < -60) now = order.find(o => !o.it.loaded);
    const me = feet(boss); let a = {}; wait--;
    if (now) {
      const c = now.it.body.translation();
      if (boss.item === now.it) {
        path ??= route(me, [now.x, .75, now.z]);
        const v = now.it.body.linvel(); slow = hypot(v.x, v.z) < .12 && now.it.holders.length === 2 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90) { slow = 0; back = 45; }
        while (path.length && hypot(nodes[path[0]][0] - me[0], nodes[path[0]][2] - me[2]) < .35) path.shift();
        const t = path.length ? nodes[path[0]] : [now.x + 1, .75, now.z], x = t[0] - me[0], z = t[2] - me[2], l = hypot(x, z) || 1;
        if (now.it.light || now.it.holders.length === 2 && l > 0) a = { x: x / l, z: z / l };
        if (back-- > 0) a = { x: -a.x + .3, z: -a.z };
        if (c.x > now.x && c.y > 1) { a = { grab: true }; job++; path = null; wait = 40; }
      } else if (leaveBed(me)) a = leaveBed(me);
      else {
        path = null; const g = sim.findGrip(boss), heavy = !now.it.light;
        const at = hypot(c.x - me[0], c.z - me[2]);
        const side = now.it.id === 'box' ? 0 : now.it.half[0] + .6;
        const goal = [c.x + (heavy ? side : 0), me[1] > 2 && c.y > 2 ? 3 : c.y > 2 ? 3 : 0, c.z];
        if (g?.it === now.it && wait < 0 && (heavy ? idle++ > 420 || hypot(goal[0] - me[0], goal[2] - me[2]) < .35 : at < 1.4)) { a = { grab: true }; wait = 60; idle = 0; } else a = walk(me, goal);
      }
    }
    if (boss.stun || mate.stun) wait = 30;
    return free(boss, a);
  };
}
