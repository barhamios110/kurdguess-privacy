// Two computer players do the whole job. Used by the tests and for tuning:  node test/play.js 200
import R from '../public/vendor/rapier.mjs';
import { createSim } from '../public/sim.js';
import { createHelper, feet } from '../public/helper.js';
import { createLeader } from './leader.js';
let ready;
export async function playThrough({ seconds = 240, log = false, plan = [['box', 13.2, .9], ['fridge', 12.2, .5], ['sofa', 10.4, .5]] } = {}) {
  await (ready ??= R.init());
  const sim = createSim(R), [boss, mate] = sim.players, help = createHelper(sim, mate, boss), lead = createLeader(sim, plan), seen = [];
  for (let n = 0; n < seconds * 60; n++) {
    for (const e of sim.step([lead(), help()])) if (!['miss', 'jump'].includes(e.type)) { seen.push(e.type); if (log) console.log(sim.time.toFixed(1), e.type, e.item?.id ?? '', e.n ?? '', e.harm?.toFixed(1) ?? '', feet(boss).map(v => v.toFixed(1)).join(','), feet(mate).map(v => v.toFixed(1)).join(',')); }
    if (!sim.running) break;
    if (log && n % 600 === 0) console.log('  t', sim.time.toFixed(0), 'boss', feet(boss).map(v => v.toFixed(1)).join(','), 'mate', feet(mate).map(v => v.toFixed(1)).join(','));
  }
  return { sim, seen, won: !sim.running, time: sim.time };
}
if (process.argv[1]?.endsWith('play.js')) { const r = await playThrough({ log: true, seconds: +process.argv[2] || 60 }); console.log('WON', r.won, r.time.toFixed(1), r.sim.items.map(i => i.id + ' ' + i.health.toFixed(0)).join(', ')); }
