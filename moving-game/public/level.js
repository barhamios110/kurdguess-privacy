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
/* ---- the parts every place shares ---- */
const outer = x0 => [
  { who: 'all', ...box('', x0 - 1, x0, 0, 12, B.z0, B.z1) }, { who: 'all', ...box('', B.x1, B.x1 + 1, 0, 12, B.z0, B.z1) },
  { who: 'all', ...box('', x0, B.x1, 0, 12, B.z0 - 1, B.z0) }, { who: 'all', ...box('', x0, B.x1, 0, 12, B.z1, B.z1 + 1) },
];
/** Walls nobody sees at the open front. 'player' ones let items pass, so things can fall out of the upper floors. */
const front = (who, x0, x1, y0, y1) => ({ who, ...box('', x0, x1, y0, y1, H.z1 - .1, H.z1 + (who === 'player' ? .1 : 0)) });
const ground = box('ground', -40, 40, -1, 0, -30, 30);
/** The right wall with the front door. */
const doorWall = (top, z0 = -.35, z1 = 1.35, h = 2.25) => [box('side', H.x1, H.x1 + T, 0, top, H.z0, z0), box('side', H.x1, H.x1 + T, 0, top, z1, H.z1), box('side', H.x1, H.x1 + T, h, top, z0, z1)];
/** An inner wall at x with a door from z0 to z1. */
const inner = (x, y, top, z0, z1, h = 2.05) => [box('inner', x - .065, x + .065, y, top, H.z0, z0), box('inner', x - .065, x + .065, y, top, z1, H.z1), box('inner', x - .065, x + .065, y + h, top, z0, z1)].filter(b => b.hz > .01);
const cut = (x0, x1, y, h = .42) => box('cut', x0, x1, y, y + h, H.z1 - .1, H.z1);
const shell = (x0, top) => [box('back', x0 - T, H.x1 + T, 0, top, H.z0 - T, H.z0), box('side', x0 - T, x0, 0, top, H.z0, H.z1)];
const ramp = { kind: 'ramp', x0: RAMP.x0, y0: 0, x1: RAMP.x1, y1: BED.y, z0: RAMP.z0, z1: RAMP.z1 };
/** Every way up goes down to the right. top and bottom name the walking points at its ends, rails are where a handrail stands. */
const S = STAIR, flight = (x0, y0, x1, y1, z0, z1, top, bottom, rails = [z1], kind = 'stairs') => ({ kind, x0, y0, x1, y1, z0, z1, top, bottom, rails });
const yardNodes = { frontDoor: [6, 0, .4], outside: [7.4, 0, .5], bed: [10.5, BED.y, .5], bedEnd: [14.1, BED.y, .5], yard: [7.4, 0, 3.6], garden: [0, 0, 4], roadside: [12.8, 0, 3.1], nose: [18.3, 0, 3], corner: [7.3, 0, -1.7], behind: [13, 0, -1.7] };
const yardLinks = [['frontDoor', 'outside'], ['outside', 'bed'], ['bed', 'bedEnd'], ['outside', 'yard'], ['yard', 'garden'], ['yard', 'roadside'], ['roadside', 'nose'], ['outside', 'corner'], ['corner', 'behind']];
/** One-way: over the side of the pickup. */
const jumps = [['bedEnd', 'roadside'], ['bed', 'roadside']];
const chain = (...n) => n.slice(1).map((b, i) => [n[i], b]);

/* ---- the buildings ---- */
const G2 = 2 * F, LOFT = 2.2;
/** x0: left end. top: height of the highest floor. guest: where the customer stands. lights: x, y, z, strength. */
export const PLANS = {
  house: { x0: H.x0, top: F, levels: [0, F], guest: [-1.1, 0, -1.25], lights: [[-4.8, 5, .8, 7], [2, 5, .6, 7], [-3, 2.1, .8, 8], [3, 2.1, .9, 8]],
    solids: [
      box('floor', H.x0, S.x0, F - .2, F, H.z0, H.z1), box('floor', S.x0, H.x1, F - .2, F, S.z1, H.z1), box('floor', S.x1, H.x1, F - .2, F, H.z0, S.z1),   // with a hole for the stairs
      ...shell(H.x0, W2), ...doorWall(F), box('side', H.x1, H.x1 + T, F, W2, H.z0, H.z1), ...inner(-2.885, F, F + 2.3, -2.35, -.7),
      box('rail', S.x0, S.x1, F, F + .75, S.z1 - .05, S.z1 + .03), box('rail', S.x1 - .04, S.x1 + .04, F, F + .75, H.z0, S.z1), cut(H.x0, H.x1, F), cut(H.x0, H.x1, 0),
      box('counter', -4.4, -2.2, 0, .95, H.z0, -1.85), box('wardrobe', -6.5, -5.2, F, F + 1.9, H.z0, -1.9)],
    hidden: [front('player', H.x0, H.x1, F, F + 3), front('all', H.x0, H.x1, 0, F - .2)],
    stairs: [flight(S.x0, F, S.x1, 0, S.z0, S.z1, 'stairTop', 'stairBottom')],
    nodes: { bedroom: [-4.6, F, -.7], doorIn: [-3.5, F, -1.5], doorOut: [-2.2, F, -1.6], landing: [-1.5, F, -1.7], stairTop: [-.7, F, -1.8], stairBottom: [4.3, 0, -1.8], upMid: [-1.4, F, -.2], upRight: [1.5, F, .7], hall: [5.6, 0, -1.3], living: [1.5, 0, .9], kitchen: [-4.2, 0, .3] },
    links: [...chain('bedroom', 'doorIn', 'doorOut', 'landing', 'stairTop', 'stairBottom', 'hall', 'frontDoor', 'living', 'kitchen'), ...chain('landing', 'upMid', 'upRight')] },

  village: { x0: -11, top: 0, levels: [0], guest: [3.2, 0, -1.9], lights: [[-8, 2.2, .6, 9], [-2, 2.2, .8, 9], [3.8, 2.2, .8, 8], [0, 2.2, -1, 4]],
    solids: [...shell(-11, 2.9), ...doorWall(2.9), ...inner(1.2, 0, 2.6, -2.25, -.55), ...inner(-5, 0, 2.6, .45, 2.15), cut(-11, H.x1, 0), box('counter', -3.9, -1.5, 0, .95, H.z0, -1.85)],
    hidden: [front('all', -11, H.x1, 0, 4)], stairs: [],
    nodes: { room: [-8, 0, 0], aIn: [-5.7, 0, 1.3], aOut: [-4.3, 0, 1.3], mid: [-1.9, 0, .2], bIn: [.5, 0, -1.4], bOut: [1.9, 0, -1.4], hall: [4.3, 0, -.3] }, links: chain('room', 'aIn', 'aOut', 'mid', 'bIn', 'bOut', 'hall', 'frontDoor') },

  bazaar: { x0: -13, top: 0, levels: [0], guest: [4.4, 0, -1.9], lights: [[-10, 2.4, .3, 12], [-5, 2.4, .3, 12], [0, 2.4, .3, 12], [4.6, 2.4, .3, 10]],
    solids: [...shell(-13, 3.4), ...doorWall(3.4, -1.5, 1.8, 2.7), cut(-13, H.x1, 0),
      ...[[-12, -8.2], [-6.4, -2.6], [-.9, 3]].map(([a, b]) => box('stall', a, b, 0, .85, H.z0, -1.7)), ...[[-10.4, -7.6], [-4.6, -1.8], [1.2, 3.8]].map(([a, b]) => box('stand', a, b, 0, .7, 1.6, H.z1 - .1)),
      ...[-7.3, -1.75, 4.3].map(x => box('pillar', x - .16, x + .16, 0, 3.2, -.62, -.3))],
    hidden: [front('all', -13, H.x1, 0, 5)], stairs: [],
    nodes: { end: [-12, 0, .3], l1: [-10, 0, .6], l2: [-7.3, 0, .6], l3: [-4.5, 0, .6], l4: [-1.7, 0, .6], l5: [1, 0, .6], hall: [4.3, 0, .6], a1: [-7.3, 0, -1.2], a2: [-1.75, 0, -1.2], n1: [-6.4, 0, 1.1], n2: [0, 0, 1.2] },
    links: [...chain('end', 'l1', 'l2', 'l3', 'l4', 'l5', 'hall', 'frontDoor'), ['l1', 'a1'], ['a1', 'l3'], ['l3', 'a2'], ['a2', 'l5'], ['l2', 'n1'], ['l5', 'n2']] },

  barn: { x0: -9.5, top: LOFT, levels: [0, LOFT], guest: [1, 0, 1.9], lights: [[-6.5, 4.4, .6, 9], [0, 3.6, .8, 10], [4.4, 3, .6, 9], [-6.4, 1.6, 1, 5]],
    solids: [...shell(-9.5, 5), ...doorWall(5, -1.4, 1.8, 2.9), box('floor', -9.5, -3.2, LOFT - .18, LOFT, H.z0, H.z1), box('rail', -3.24, -3.16, LOFT, LOFT + .7, -.4, H.z1), cut(-9.5, -3.2, LOFT, .3), cut(-9.5, H.x1, 0),
      box('post', -3.45, -3.2, 0, LOFT - .18, 2.1, 2.35), box('bale', 2, 3.2, 0, .8, 1.5, 2.3), box('bale', -9.5, -8.4, LOFT, LOFT + .8, H.z0, -1.7), box('bale', -9.5, -8.3, 0, .8, H.z0, -1.7)],
    hidden: [front('player', -9.5, -3.2, LOFT, LOFT + 3), front('all', -9.5, -3.2, 0, LOFT - .2), front('all', -3.2, H.x1, 0, 5)],
    stairs: [flight(-3.2, LOFT, 4, 0, H.z0, -.5, 'rampTop', 'rampBottom', [], 'slope')],
    nodes: { loft: [-6.5, LOFT, .4], rampTop: [-3.6, LOFT, -1.5], rampBottom: [4.6, 0, -1.4], hall: [5.2, 0, .2], under: [-6, 0, .8], mid: [0, 0, .7] }, links: [...chain('loft', 'rampTop', 'rampBottom', 'hall', 'frontDoor'), ...chain('hall', 'mid', 'under')] },

  castle: { x0: -12.5, top: F, levels: [0, F], guest: [5.6, 0, -2.1], lights: [[-9.5, 5.2, .5, 11], [-4, 5.2, .5, 9], [-.5, 5, .5, 7], [5.6, 2.2, .5, 5]],
    solids: [box('terrace', -12.5, 0, 0, F, H.z0, H.z1), box('back', -12.5 - T, H.x1 + T, 0, F + 2.8, H.z0 - T, H.z0), box('side', -12.5 - T, -12.5, 0, F + 2.8, H.z0, H.z1), ...inner(-6, F, F + 2.7, -1.1, 1.1, 2.3), cut(-12.5, 0, F),
      ...doorWall(3.6, -1.6, 1.9, 2.8), box('plinth', -2.6, -1.8, F, F + .7, H.z0, -1.75)],
    hidden: [front('player', -12.5, 0, F, F + 3)],
    stairs: [flight(0, F, 5.2, 0, -1.4, 1.4, 'stairTop', 'stairBottom', [-1.4, 1.4])],
    nodes: { hallIn: [-9.4, F, 0], archIn: [-6.8, F, 0], archOut: [-5.2, F, 0], court: [-3, F, .3], stairTop: [-.3, F, 0], stairBottom: [5.55, 0, .2], court2: [-1.5, F, 1.6] }, links: [...chain('hallIn', 'archIn', 'archOut', 'court', 'stairTop', 'stairBottom', 'frontDoor'), ['court', 'court2']] },

  tower: { x0: -12, top: G2, levels: [0, F, G2], guest: [-1.1, 0, -1.25], lights: [[-9, 8, .6, 9], [0, 8, .6, 8], [-5, 5, .8, 8], [1, 2.1, .9, 10]],
    solids: [...shell(-12, G2 + 2.5), ...doorWall(F), box('side', H.x1, H.x1 + T, F, G2 + 2.5, H.z0, H.z1),
      box('floor', -12, S.x0, F - .2, F, H.z0, H.z1), box('floor', S.x0, H.x1, F - .2, F, S.z1, H.z1), box('floor', S.x1, H.x1, F - .2, F, H.z0, S.z1),
      box('floor', -12, -7, G2 - .2, G2, H.z0, H.z1), box('floor', -7, H.x1, G2 - .2, G2, S.z1, H.z1), box('floor', -2.5, H.x1, G2 - .2, G2, H.z0, S.z1),
      box('rail', S.x0, S.x1, F, F + .75, S.z1 - .05, S.z1 + .03), box('rail', S.x1 - .04, S.x1 + .04, F, F + .75, H.z0, S.z1), box('rail', -6, -2.5, G2, G2 + .75, S.z1 - .05, S.z1 + .03), box('rail', -2.54, -2.46, G2, G2 + .75, H.z0, S.z1),
      ...inner(1.6, G2, G2 + 2.3, -.5, 1.4), cut(-12, H.x1, 0), cut(-12, H.x1, F), cut(-12, H.x1, G2), box('counter', -6.6, -4.2, 0, .95, H.z0, -1.85), box('wardrobe', -12, -10.7, G2, G2 + 1.9, H.z0, -1.9)],
    hidden: [front('player', -12, H.x1, F, G2 - .2), front('player', -12, H.x1, G2, G2 + 3), front('all', -12, H.x1, 0, F - .2)],
    stairs: [flight(-7, G2, -2.5, F, S.z0, S.z1, 'top2', 'bottom2', []), flight(S.x0, F, S.x1, 0, S.z0, S.z1, 'stairTop', 'stairBottom')],
    nodes: { attic: [-9.6, G2, -.4], top2: [-7.3, G2, -1.8], atticMid: [-6.8, G2, .5], atticHall: [-.8, G2, .5], room: [3.6, G2, .5], bottom2: [-2.2, F, -1.8], stairTop: [-.7, F, -1.8], mid2: [-1.5, F, .5], left2: [-7.5, F, .5], right2: [2.4, F, .7], stairBottom: [4.3, 0, -1.8], hall: [5.6, 0, -1.3], living: [1.5, 0, .9], kitchen: [-5, 0, .3] },
    links: [...chain('room', 'atticHall', 'atticMid', 'attic', 'top2', 'bottom2', 'stairTop', 'stairBottom', 'hall', 'frontDoor', 'living', 'kitchen'), ...chain('stairTop', 'mid2', 'left2'), ['mid2', 'right2']] },
};
/** The place of one job: the building, and the pickup in front of it. */
const ready = {};
export const house = job => {
  const p = ready[job.plan ?? 'house'] ??= (P => ({ ...P, solids: [ground, ...P.solids, ...pickup], hidden: [...P.hidden, ...outer(P.x0 - 2)], wedges: [...P.stairs, ramp], nodes: { ...P.nodes, ...yardNodes }, links: [...P.links, ...yardLinks], jumps }))(PLANS[job.plan ?? 'house']);
  return { ...p, place: 'house', goal: { ...BED }, starts: [[8.2, 0, 2.6], [9.2, 0, 3.1]], items: job.items };
};
/** Where the movers climb about on the pickup, which always stands in the same place. */
export { pickup };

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
const shopNodes = { far: [-5, 0, 0], mid: [-1, 0, 0], near: [3.5, 0, .5], outside: [7.4, 0, .5], bed: [10.5, BED.y, .5], bedEnd: [14.1, BED.y, .5], roadside: [12.8, 0, 3.1], nose: [18.3, 0, 3], corner: [7.3, 0, -1.7], behind: [13, 0, -1.7], yard: [7.4, 0, 3.4] };
export const workshop = items => ({ place: 'shop', solids: shopSolids, hidden: shopHidden, wedges: [ramp], stairs: [], levels: [0], top: 0, x0: SHOP.x0, nodes: shopNodes, links: [['far', 'mid'], ['mid', 'near'], ['near', 'outside'], ['outside', 'bed'], ['bed', 'bedEnd'], ['outside', 'yard'], ['yard', 'roadside'], ['roadside', 'nose'], ['outside', 'corner'], ['corner', 'behind']], jumps, goal: MAT, fix: true, starts: [[8.2, 0, 2.6], [9.2, 0, 3.1]], items });
