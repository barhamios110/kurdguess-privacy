// Who you can be. The body changes how you play, the clothes only how you look.
// speed, jump, lift: compared with normal (lift 0: cannot raise things). strong: carrying alone and at the ropes. tires: seconds of running until out of breath (0: never).
export const BUILDS = [
  { id: 'normal', name: 'Normal', ku: 'ئاسایی', what: 'Good at everything. Never gets tired.', speed: 1, jump: 1, lift: 1, strong: 1, tires: 0, round: 1.04, tall: 1, bars: [3, 3, 5] },
  { id: 'fat', name: 'Fat', ku: 'قەڵەو', what: 'Very strong and lifts fast, but gets tired early.', speed: .96, jump: .85, lift: 1.35, strong: 1.4, tires: 24, round: 1.62, tall: .97, bars: [2, 5, 1] },
  { id: 'slim', name: 'Slim', ku: 'باریک', what: 'Runs fast and jumps high, but cannot raise things.', speed: 1.17, jump: 1.16, lift: 0, strong: .9, tires: 0, round: .78, tall: 1.06, bars: [5, 1, 5] },
];
export const SHIRTS = ['#c8452f', '#2f72b0', '#3c8f43', '#e0a020', '#7b4aa0', '#e8e0d0', '#d8588f', '#2b2b33'];
/** name, look, and the level that opens it */
export const HEADS = [['Hair', {}], ['Moustache', { moustache: true }], ['Cap', { cap: 1, moustache: true }], ['Scarf', { woman: true }], ['Straw hat', { hat: 'straw' }, 2], ['Turban', { hat: 'turban', moustache: true }, 7], ['Crown', { hat: 'crown', moustache: true }, 11]];
/** The one who makes the game, and the one who joins (or helps). */
export const TWO = ['ئەحە', 'جەحە'];
export const LOOKS = [[0, 0, 2], [0, 1, 0]];              // [body, shirt, head]
const whole = (v, n, d) => Number.isInteger(v) && v >= 0 && v < n ? v : d;
/** Anything that was stored or came from a friend becomes a look that exists. */
export const cleanLook = (l, d = LOOKS[0]) => { const a = Array.isArray(l) ? l : []; return [whole(a[0], BUILDS.length, d[0]), whole(a[1], SHIRTS.length, d[1]), whole(a[2], HEADS.length, d[2])]; };
export const buildOf = look => BUILDS[look?.[0]] ?? BUILDS[0];

/** Breath: goes down with work and comes back with rest. work: 0 rest, 1 running, more with a load. True: out of breath now. */
export function breathe(p, build, work, dt) {
  p.breath ??= 1; if (!build.tires) { p.breath = 1; return p.puffed = false; }
  const w = p.puffed ? 0 : work; p.breath = Math.min(1, Math.max(0, p.breath + (w ? -w / build.tires : work ? 1 / 14 : 1 / 5) * dt));
  if (p.breath <= 0) p.puffed = true; else if (p.breath > .5) p.puffed = false; return !!p.puffed;
}
