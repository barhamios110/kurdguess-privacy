// Surprises while the movers carry things out of a house: no electricity, rain, a dog that steals, a child hiding in a box.
import { createNav } from './helper.js';
import { STEP } from './sim.js';
const { hypot, atan2, sin, cos, min, max, abs } = Math;
export const POST = [8.7, 0, 3.9];                       // the fuses hang on a post in the yard
export const TROUBLES = {
  dark: { name: 'Power cut', tip: 'The electricity is gone! Hit the fuse box in the yard three times.' },
  rain: { name: 'Rain', tip: 'Rain! It is slippery outside, and on the road too.' },
  dog: { name: 'The dog', tip: 'A dog steals small things! Go to it and pet it with empty hands.' },
  child: { name: 'The hidden child', tip: 'Something giggles in there! Pick it up and tip it over.' },
};
export const KINDS_ = Object.keys(TROUBLES), REWARD = 5000;
const small = i => i.light && !i.alive && !i.ball && !i.float && max(...i.half) < .62, hiding = i => i.light && ['box', 'pot', 'drum'].includes(i.kind);
/** Which surprises can happen in a job. */
export const possible = job => KINDS_.filter(k => k === 'dog' ? job.items.some(small) : k === 'child' ? job.items.some(hiding) : true);

/** Goes around the simulation: step() is the simulation's step with the surprise in it. */
export function createTrouble(R, sim, kind, { start = { dark: 22, rain: 9, dog: 12, child: 3 }[kind] } = {}) {
  const nav = createNav(sim.level), { nodes } = sim.level; let time = 0, on = false, solved = false, hits = 0, since = 0, wait = 0;
  let body = null, yaw = 0, walk = null, state = 'come', prey = null, held = 0, steals = 0, goal = null, noise = 0;
  const hide = kind === 'child' ? sim.items.find(hiding) : null; if (hide) hide.child = true;
  const at = () => { const t = body.translation(); return [t.x, t.y - .22, t.z]; }, feet = p => { const t = p.body.translation(); return [t.x, t.y - .82, t.z]; }, near = (a, b, d) => hypot(a[0] - b[0], a[2] - b[2]) < d && abs(a[1] - b[1]) < 1.2;
  /** A small body that finds its way. It passes through people and things, but not through walls. */
  function runner(x, y, z) { body = sim.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + .24, z).lockRotations()); sim.world.createCollider(R.ColliderDesc.ball(.22).setMass(9).setFriction(0).setCollisionGroups((1 << 16) | 2 | 8), body); walk = nav.walker(); }
  function go(to, speed) { const a = walk(at(), to), l = hypot(a.x, a.z) || 1, v = body.linvel(), far = hypot(to[0] - at()[0], to[2] - at()[2]); const s = !a.left && far < .3 ? 0 : speed; body.setLinvel({ x: a.x / l * s, y: v.y, z: a.z / l * s }, true); if (s) { const d = atan2(a.x, a.z) - yaw; yaw += atan2(sin(d), cos(d)) * min(1, STEP * 9); } return far < .5; }
  const letGo = () => { if (prey) prey.dog = false; prey = null; };

  function before(inputs, ev) {
    if (!on) return inputs;
    return inputs.map((i, n) => {
      const p = sim.players[n]; if (!i?.grab || p.item || p.stun) return i; const f = feet(p);
      if (kind === 'dark' && !solved && near(f, POST, 1.5)) { ev.push({ type: 'spark', n, left: 2 - hits }); if (++hits > 2) { solved = true; ev.push({ type: 'light', n }); } return { ...i, grab: false }; }
      if (kind === 'dog' && !solved && near(f, at(), 1.3)) { solved = true; letGo(); state = 'friend'; since = 0; p.yaw = atan2(at()[0] - f[0], at()[2] - f[2]); ev.push({ type: 'petted', n }); return { ...i, grab: false }; }
      return i;
    });
  }
  function dog(ev) {
    since += STEP; const me = at();
    if (solved) { const p = feet(sim.players[0]); if (since > 1.5 && hypot(p[0] - me[0], p[2] - me[2]) > 2.2) go(p, 3.4); else body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true); return; }
    if (state === 'come') {
      const list = sim.items.filter(i => small(i) && !i.loaded && !i.holders.length && !i.child).sort((a, b) => { const d = i => { const c = i.body.translation(); return hypot(c.x - me[0], (c.y - me[1]) * 2, c.z - me[2]); }; return d(a) - d(b); }); prey = list[0] ?? null;
      const c = prey?.body.translation(); if (!prey || steals > 3) { go(nodes.yard ?? nodes.outside, 3); return; }
      go([c.x, max(0, ...sim.level.levels.filter(l => c.y > l - .1)), c.z], 3.3); if (hypot(c.x - me[0], c.z - me[2]) < .5 + max(prey.half[0], prey.half[2]) && abs(c.y - me[1]) < 1.3) { state = 'carry'; since = 0; steals++; prey.dog = true; goal = [nodes.garden, nodes.yard, nodes.roadside][steals % 3]; ev.push({ type: 'steal', item: prey }); }
    } else if (state === 'carry') {
      const caught = sim.players.some(p => !p.item && !p.stun && near(feet(p), me, 1)); if (prey.holders.length || prey.loaded || caught || go(goal, 2.7) || since > 16) { if (caught) ev.push({ type: 'letgo', item: prey }); letGo(); state = 'rest'; since = 0; return; }
      const c = prey.body.translation(), r = .3 + prey.half[2], x = me[0] + sin(yaw) * r - c.x, y = me[1] + .3 + prey.half[1] - c.y, z = me[2] + cos(yaw) * r - c.z, d = hypot(x, y, z), k = min(14, 6 / max(d, .01)); if (d > 1.6) { letGo(); state = 'rest'; since = 0; return; }
      prey.body.setLinvel({ x: x * k, y: y * k, z: z * k }, true); const w = prey.body.angvel(); prey.body.setAngvel({ x: w.x * .8, y: w.y * .8, z: w.z * .8 }, true);
    } else { go(goal ?? nodes.yard, 2.5); if (since > 7) { state = 'come'; since = 0; } }
    if ((noise -= STEP) < 0) { noise = 2.5 + 2 * abs(sin(time * 7)); ev.push({ type: 'bark' }); }
  }
  function child(ev, all) {
    if (!solved) {
      const c = hide.body.translation(), out = all.some(e => e.item === hide && (e.type === 'tip' || e.type === 'hit' && e.kick > 6));
      if (out) { solved = true; hide.child = false; hide.still = 0; runner(c.x, c.y - hide.half[1] * .5, c.z); body.setLinvel({ x: 0, y: 3, z: 1 }, true); since = 0; ev.push({ type: 'childout', item: hide }); return; }
      if ((noise -= STEP) < 0) { noise = 1.6 + abs(sin(time * 5)) * 1.8; ev.push({ type: 'giggle', item: hide }); if (!hide.holders.length) { hide.body.setLinvel({ x: sin(time * 9) * .7, y: 1.7, z: cos(time * 9) * .5 }, true); } }
    } else if ((since += STEP) > .6) { if (go(nodes.garden, 3.6) && (noise -= STEP) < 0) { noise = .9; body.setLinvel({ x: 0, y: 2.6, z: 0 }, true); } }
  }
  function step(inputs) {
    const ev = []; time += STEP;
    if (!on && !solved && time > start && sim.running) { on = true; if (kind === 'dog') runner(...nodes.yard); ev.push({ type: 'trouble', kind }); }
    const all = sim.step(before(inputs, ev)); if (!on || !sim.running && kind !== 'child') { if (!sim.running) letGo(); return [...ev, ...all]; }
    if (kind === 'dark' && !solved && time > start + 75) { solved = true; hits = 0; ev.push({ type: 'light' }); }
    if (kind === 'rain') { sim.slick = true; if ((wait -= STEP) < 0) { if (wait > -1) ev.push({ type: 'thunder' }); wait = 9 + 7 * abs(sin(time)); } }
    if (kind === 'dog') dog(ev); if (kind === 'child') child(ev, all); return [...ev, ...all];
  }
  /** For the picture: kind, is it happening, fuses hit, and the one who runs about. */
  const shot = () => [KINDS_.indexOf(kind), on && (kind === 'rain' || !solved) ? 1 : 0, hits, ...(body ? [...at(), yaw, hypot(body.linvel().x, body.linvel().z), kind === 'dog' && solved ? 1 : 0] : [])];
  return { kind, step, shot, get on() { return on; }, get solved() { return on && (solved || kind === 'rain'); }, get prey() { return prey; }, get state() { return state; }, get at() { return body && at(); } };
}
