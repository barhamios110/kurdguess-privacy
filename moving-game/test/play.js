// Two computer players do a whole job. Used by the tests and for tuning:  node test/play.js grandma
import R from '../public/vendor/rapier.js';
import { createSim } from '../public/sim.js';
import { createHelper, feet } from '../public/helper.js';
import { house, workshop } from '../public/level.js';
import { JOBS, bill } from '../public/jobs.js';
import { createTown, ropeMan } from '../public/town.js';
import { SHOP, lots } from '../public/map.js';
import { createLeader, createDriver } from './leader.js';
let ready;
const say = (sim, e) => console.log(sim.time.toFixed(1), e.type, e.item?.id ?? '', e.n ?? '', e.harm?.toFixed(1) ?? '', e.kick?.toFixed(1) ?? '');
export const lay = sim => sim.items.map(i => { const c = i.body.translation(); return { id: i.id, kind: i.kind, name: i.name, half: i.half, mass: i.mass, light: i.light, fragile: i.fragile, alive: i.alive, price: i.price, health: i.health, at: [c.x, c.y, c.z], q: { ...i.body.rotation() } }; });
export async function carry(level, { seconds = 300, log = false, plan, perks, builds } = {}) {
  await (ready ??= R.init());
  const sim = createSim(R, level, perks, builds), [boss, mate] = sim.players, help = createHelper(sim, mate, boss), lead = createLeader(sim, plan), seen = [];
  for (let n = 0; n < seconds * 60 && sim.running; n++) {
    for (const e of sim.step([lead(), help()])) if (!['miss', 'jump'].includes(e.type)) { seen.push(e.type); if (log) say(sim, e); }
    if (log && n % 600 === 0) console.log('  t', sim.time.toFixed(0), 'boss', feet(boss).map(v => v.toFixed(1)).join(), boss.item?.id ?? '', 'mate', feet(mate).map(v => v.toFixed(1)).join(), mate.item?.id ?? '');
  }
  return { sim, seen, won: !sim.running, time: sim.time };
}
export async function drive(job, load, { speed = 10, log = false, perks, rope = true, reckless = false, seconds = 240, home = true } = {}) {
  await (ready ??= R.init());
  const d = createTown(R, { at: home ? job.id : 'shop', load, perks, alone: true }), go = createDriver(d, job.id, home, speed, reckless), seen = []; let won = false; d.goal = home ? SHOP.spot : lots[job.id].spot;
  for (let n = 0; n < seconds * 60 && !won; n++) { for (const e of d.step([go(), { hold: rope && ropeMan(d) }])) { seen.push(e.type); if (e.type === 'arrived') won = true; if (log && e.type !== 'hit') console.log(d.time.toFixed(1), e.type, e.item?.id ?? '', 'v', d.truck.v.toFixed(1)); }
    if (log && n % 120 === 0) console.log('  t', d.time.toFixed(0), d.truck.x.toFixed(0), d.truck.z.toFixed(0), 'v', d.truck.v.toFixed(1), d.truck.off ? 'grass' : ''); }
  return { d, seen, won, time: d.time };
}
const sum = r => `${r.won ? 'ok  ' : 'FAIL'} ${r.time.toFixed(0)}s ${(r.sim ?? r.d).items.map(i => i.id + ' ' + i.health.toFixed(0) + (r.sim && !i.loaded ? '!' : r.d && !i.body ? ' LOST' : '')).join(', ')}  tumbles ${r.seen.filter(x => x === 'tumble').length} fell ${r.seen.filter(x => x === 'fell').length}`;
export async function whole(job, o = {}) {
  const a = await carry(house(job), o), load = lay(a.sim), b = await drive(job, load, { ...o, seconds: 240 }), c = await carry(workshop(b.d.load()), { ...o, plan: undefined });
  return { a, b, c, text: `${job.id}\n  house ${sum(a)}\n  road  ${sum(b)}\n  shop  ${sum(c)}`, bill: bill(job, load.map(l => { const x = c.sim.items.find(i => i.id === l.id); return { price: l.price, lost: !x, care: b.d.items.find(i => i.id === l.id).health, health: x?.health ?? 0 }; }), a.time + b.time + c.time) };
}
if (process.argv[1]?.endsWith('play.js')) { const [, , id, log] = process.argv; for (const j of JOBS) if (!id || j.id === id) { const r = await whole(j, { log: !!log }); console.log(r.text, '\n ', JSON.stringify(r.bill)); } }
