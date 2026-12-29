// The places people work in: the customer's house and our workshop. The physics and the picture both read this.
// x = left/right, y = up, z = towards the camera. Metres.
export const FLOOR = 3;                       // height of the upper floor
export const HOUSE = { x0: -6.5, x1: 6.5, z0: -2.5, z1: 2.5 };
export const STAIR = { x0: -0.5, x1: 4, z0: -2.5, z1: -1.1 };       // top at x0, bottom at x1
export const BED = { x0: 10, x1: 15.1, z0: -0.55, z1: 1.55, y: 0.75 };
export const RAMP = { x0: 7.8, x1: 10, z0: -0.4, z1: 1.4 };
export const BOUNDS = { x0: -8.5, x1: 19.3, z0: -3.2, z1: 6 };

const box = (kind, x0, x1, y0, y1, z0, z1) => ({ kind, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const T = .16, H = HOUSE, F = FLOOR, W2 = F + 2.5, B = BOUNDS;

const pickup = [
  box('bed', BED.x0, BED.x1, .55, BED.y, BED.z0, BED.z1),
  box('bedside', BED.x0, BED.x1, .55, 1.25, BED.z0 - .1, BED.z0),
  box('bedside', BED.x0, BED.x1, .55, 1.25, BED.z1, BED.z1 + .1),
  box('cab', BED.x1, BED.x1 + 2.3, .35, 1.9, BED.z0 - .1, BED.z1 + .1),
];
const solids = [
  box('ground', -40, 40, -1, 0, -30, 30),
  // upper floor, with a hole for the stairs
  box('floor', H.x0, STAIR.x0, F - .2, F, H.z0, H.z1),
  box('floor', STAIR.x0, H.x1, F - .2, F, STAIR.z1, H.z1),
  box('floor', STAIR.x1, H.x1, F - .2, F, H.z0, STAIR.z1),
  // outside walls (the front is cut open so we can look in)
  box('back', H.x0 - T, H.x1 + T, 0, W2, H.z0 - T, H.z0),
  box('side', H.x0 - T, H.x0, 0, W2, H.z0, H.z1),
  box('side', H.x1, H.x1 + T, 0, F, H.z0, -.35),
  box('side', H.x1, H.x1 + T, 0, F, 1.35, H.z1),
  box('side', H.x1, H.x1 + T, 2.25, F, -.35, 1.35),
  box('side', H.x1, H.x1 + T, F, W2, H.z0, H.z1),
  // bedroom wall upstairs, with a narrow door
  box('inner', -2.95, -2.82, F, F + 2.3, H.z0, -2.35),
  box('inner', -2.95, -2.82, F, F + 2.3, -.7, H.z1),
  box('inner', -2.95, -2.82, F + 2.05, F + 2.3, -2.35, -.7),
  // railings
  box('rail', STAIR.x0, STAIR.x1, F, F + .75, STAIR.z1 - .05, STAIR.z1 + .03),
  box('rail', STAIR.x1 - .04, STAIR.x1 + .04, F, F + .75, H.z0, STAIR.z1),
  box('cut', H.x0, H.x1, F, F + .42, H.z1 - .1, H.z1),
  box('cut', H.x0, H.x1, 0, .42, H.z1 - .1, H.z1),
  ...pickup,
  // furniture that stays
  box('counter', -4.4, -2.2, 0, .95, H.z0, -1.85),
  box('wardrobe', -6.5, -5.2, F, F + 1.9, H.z0, -1.9),
];
/** Walls nobody sees. 'player' ones let items pass, so things can fall out of the upper floor. */
const hidden = [
  { who: 'player', ...box('', H.x0, H.x1, F, F + 3, H.z1 - .1, H.z1 + .1) },
  { who: 'all', ...box('', H.x0, H.x1, 0, F - .2, H.z1 - .1, H.z1) },
  { who: 'all', ...box('', B.x0 - 1, B.x0, 0, 9, B.z0, B.z1) }, { who: 'all', ...box('', B.x1, B.x1 + 1, 0, 9, B.z0, B.z1) },
  { who: 'all', ...box('', B.x0, B.x1, 0, 9, B.z0 - 1, B.z0) }, { who: 'all', ...box('', B.x0, B.x1, 0, 9, B.z1, B.z1 + 1) },
];
/** Sloped solids: a wedge from (x0, y0) to (x1, y1), filled down to y = 0. */
const wedges = [
  { kind: 'stairs', x0: STAIR.x0, y0: F, x1: STAIR.x1, y1: 0, z0: STAIR.z0, z1: STAIR.z1 },
  { kind: 'ramp', x0: RAMP.x0, y0: 0, x1: RAMP.x1, y1: BED.y, z0: RAMP.z0, z1: RAMP.z1 },
];

/** Walking routes for the helper. */
const nodes = {
  bedroom: [-4.6, F, -.7], doorIn: [-3.5, F, -1.5], doorOut: [-2.2, F, -1.6], landing: [-1.5, F, -1.7], stairTop: [-.7, F, -1.8], stairBottom: [4.3, 0, -1.8],
  upMid: [-1.4, F, -.2], upRight: [1.5, F, .7], hall: [5.6, 0, -1.3], frontDoor: [6, 0, .4], outside: [7.4, 0, .5], bed: [10.5, BED.y, .5], bedEnd: [14.1, BED.y, .5],
  living: [1.5, 0, .9], kitchen: [-4.2, 0, .3], yard: [7.4, 0, 3.6], garden: [0, 0, 4], roadside: [12.8, 0, 3.1], corner: [7.3, 0, -1.7], behind: [13, 0, -1.7],
};
const links = [['bedroom', 'doorIn'], ['doorIn', 'doorOut'], ['doorOut', 'landing'], ['landing', 'stairTop'], ['stairTop', 'stairBottom'], ['landing', 'upMid'], ['upMid', 'upRight'], ['stairBottom', 'hall'], ['hall', 'frontDoor'], ['frontDoor', 'outside'], ['outside', 'bed'], ['bed', 'bedEnd'], ['frontDoor', 'living'], ['living', 'kitchen'], ['outside', 'yard'], ['yard', 'garden'], ['yard', 'roadside'], ['outside', 'corner'], ['corner', 'behind']];
/** One-way: over the side of the pickup. */
const jumps = [['bedEnd', 'roadside'], ['bed', 'roadside']];

/** Where the movers climb about on the pickup, which always stands in the same place. */
export { pickup };
/** The customer's house. Every house has the same walls, but other things in it. */
export const house = job => ({ place: 'house', solids, hidden, wedges, stairs: true, nodes, links, jumps, goal: { ...BED }, starts: [[8.2, 0, 2.6], [9.2, 0, 3.1]], items: job.items });

/** Our workshop: the same pickup, now standing in front of a big open room. */
export const SHOP = { x0: -8, x1: 7.4, z0: -4, z1: 3.4 };
export const MAT = { x0: -8, x1: 4.6, z0: -4, z1: 4.6, y: 0 };
const G = SHOP, shopSolids = [
  box('ground', -40, 40, -1, 0, -30, 30), ...pickup,
  box('back', G.x0 - T, G.x1, 0, 4.6, G.z0 - T, G.z0), box('side', G.x0 - T, G.x0, 0, 4.6, G.z0, G.z1),
  box('bench', -7.4, 2.6, 0, .9, G.z0, G.z0 + .75),
];
const shopHidden = [
  { who: 'all', ...box('', G.x0 - 1, G.x0, 0, 9, G.z0, 6) }, { who: 'all', ...box('', B.x1, B.x1 + 1, 0, 9, G.z0, 6) },
  { who: 'all', ...box('', G.x0, B.x1, 0, 9, G.z0 - 1, G.z0) }, { who: 'all', ...box('', G.x0, B.x1, 0, 9, 4.6, 5.6) },
];
const shopNodes = { far: [-5, 0, 0], mid: [-1, 0, 0], near: [3.5, 0, .5], outside: [7.4, 0, .5], bed: [10.5, BED.y, .5], bedEnd: [14.1, BED.y, .5], roadside: [12.8, 0, 3.1], corner: [7.3, 0, -1.7], behind: [13, 0, -1.7], yard: [7.4, 0, 3.4] };
export const workshop = items => ({ place: 'shop', solids: shopSolids, hidden: shopHidden, wedges: wedges.filter(w => w.kind === 'ramp'), nodes: shopNodes, links: [['far', 'mid'], ['mid', 'near'], ['near', 'outside'], ['outside', 'bed'], ['bed', 'bedEnd'], ['outside', 'yard'], ['yard', 'roadside'], ['outside', 'corner'], ['corner', 'behind']], jumps, goal: MAT, fix: true, starts: [[8.2, 0, 2.6], [9.2, 0, 3.1]], items });
