// The first house. Everything solid is described here; the physics and the picture both read it.
// x = left/right, y = up, z = towards the camera. Metres.
export const FLOOR = 3;                       // height of the upper floor
export const HOUSE = { x0: -6.5, x1: 6.5, z0: -2.5, z1: 2.5 };
export const STAIR = { x0: -0.5, x1: 4, z0: -2.5, z1: -1.1 };       // top at x0, bottom at x1
export const BED = { x0: 10, x1: 14.3, z0: -0.55, z1: 1.55, y: 0.75 };
export const RAMP = { x0: 7.8, x1: 10, z0: -0.4, z1: 1.4 };
export const BOUNDS = { x0: -8.5, x1: 18.5, z0: -3.2, z1: 6 };

const box = (kind, x0, x1, y0, y1, z0, z1) => ({ kind, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const T = .16, H = HOUSE, F = FLOOR, W2 = F + 2.5, B = BOUNDS;

export const solids = [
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
  // pickup
  box('bed', BED.x0, BED.x1, .55, BED.y, BED.z0, BED.z1),
  box('bedside', BED.x0, BED.x1, .55, 1.25, BED.z0 - .1, BED.z0),
  box('bedside', BED.x0, BED.x1, .55, 1.25, BED.z1, BED.z1 + .1),
  box('cab', BED.x1, 16.6, .35, 1.9, BED.z0 - .1, BED.z1 + .1),
  // furniture that stays
  box('counter', -4.4, -2.2, 0, .95, H.z0, -1.85),
  box('wardrobe', -6.5, -5.2, F, F + 1.9, H.z0, -1.9),
];
/** Walls nobody sees. 'player' ones let items pass, so things can fall out of the upper floor. */
export const hidden = [
  { who: 'player', ...box('', H.x0, H.x1, F, F + 3, H.z1 - .1, H.z1 + .1) },
  { who: 'all', ...box('', H.x0, H.x1, 0, F - .2, H.z1 - .1, H.z1) },
  { who: 'all', ...box('', B.x0 - 1, B.x0, 0, 9, B.z0, B.z1) }, { who: 'all', ...box('', B.x1, B.x1 + 1, 0, 9, B.z0, B.z1) },
  { who: 'all', ...box('', B.x0, B.x1, 0, 9, B.z0 - 1, B.z0) }, { who: 'all', ...box('', B.x0, B.x1, 0, 9, B.z1, B.z1 + 1) },
];
/** Sloped solids: a wedge from (x0, y0) to (x1, y1), filled down to y = 0. */
export const wedges = [
  { kind: 'stairs', x0: STAIR.x0, y0: F, x1: STAIR.x1, y1: 0, z0: STAIR.z0, z1: STAIR.z1 },
  { kind: 'ramp', x0: RAMP.x0, y0: 0, x1: RAMP.x1, y1: BED.y, z0: RAMP.z0, z1: RAMP.z1 },
];

export const items = [
  { id: 'box', name: 'Box', ku: 'سندوقەکە', half: [.32, .28, .32], mass: 9, light: true, at: [3.2, F + .3, .9], yaw: .3 },
  { id: 'fridge', name: 'Fridge', ku: 'سەلاجەکە', half: [.4, .85, .38], mass: 52, at: [-5.6, .87, -1.2], yaw: 0 },
  { id: 'sofa', name: 'Sofa', ku: 'قەنەفەکە', half: [1, .4, .44], mass: 44, at: [-5.1, F + .42, .7], yaw: 0 },
];
export const starts = [[8.2, 0, 2.6], [9.2, 0, 3.1]];

/** Walking routes for the helper. */
export const nodes = {
  bedroom: [-4.6, F, -.7], doorIn: [-3.5, F, -1.5], doorOut: [-2.2, F, -1.6], landing: [-1.5, F, -1.7], stairTop: [-.7, F, -1.8], stairBottom: [4.3, 0, -1.8],
  upMid: [-1.4, F, -.2], upRight: [1.5, F, .7], hall: [5.6, 0, -1.3], frontDoor: [6, 0, .4], outside: [7.4, 0, .5], bed: [10.5, BED.y, .5], bedEnd: [13.3, BED.y, .5],
  living: [1.5, 0, .9], kitchen: [-4.2, 0, .3], yard: [7.4, 0, 3.6], garden: [0, 0, 4], roadside: [12.8, 0, 3.1],
};
export const links = [['bedroom', 'doorIn'], ['doorIn', 'doorOut'], ['doorOut', 'landing'], ['landing', 'stairTop'], ['stairTop', 'stairBottom'], ['landing', 'upMid'], ['upMid', 'upRight'], ['stairBottom', 'hall'], ['hall', 'frontDoor'], ['frontDoor', 'outside'], ['outside', 'bed'], ['bed', 'bedEnd'], ['frontDoor', 'living'], ['living', 'kitchen'], ['outside', 'yard'], ['yard', 'garden'], ['yard', 'roadside']];
/** One-way: over the side of the pickup. */
export const jumps = [['bedEnd', 'roadside'], ['bed', 'roadside']];
