// The places: the customer's building, the road, and our workshop, each in one of six landscapes.
import * as THREE from './vendor/three.module.min.js';
import { FLOOR as F, HOUSE as H, RAMP as R, BED as B, SHOP as G, house } from './level.js';
import { HALF } from './drive.js';
import { mat, block, slab, put, rug, cyl, ball, plaster, std, mesh, turf, makePickup, makeSheep, makeAnimal, makeCone, makeRock, makeCar, stoneMap } from './art.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math;
const freeze = g => { g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; }); return g; };
const shine = std({ color: '#cdeaf5', emissive: '#bfe3f2', emissiveIntensity: .75, roughness: .2 }), lampOn = std({ color: '#e8a93c', emissive: '#ff9a2e', emissiveIntensity: .5, side: 2 });

/** sky: top, middle, bottom. sun and hemi: colour(s), strength. turf: see art.js. lamp: how much stronger the lamps are. */
export const ENVS = {
  town: { sky: ['#5fa9d6', '#bfe0e6', '#ffe9c4'], fog: '#f0dfc0', sun: ['#ffe0b0', 3.1], hemi: ['#dff0ff', '#b98f63', .75], ibl: .42, lamp: 1, turf: ['#8b9a4c', 58, 88, 40, 30, 55], leaves: ['#5d8a3a', '#7a9c3f', '#c98a35'], hill: '#9aa3ad', dirt: '#c3a273', walls: ['#d8b083', '#c98d6b', '#e0c79b', '#b9806a', '#9fb7b0'], window: ['#4f7f95', 0], fields: ['#d9b455', '#b99a5e'] },
  spring: { sky: ['#4fa8e0', '#b9e4ee', '#eaf7d8'], fog: '#d9ecd4', sun: ['#fff0cc', 3.2], hemi: ['#e4f5ff', '#8fa860', .85], ibl: .45, lamp: 1, turf: ['#6fa544', 80, 112, 48, 32, 58], leaves: ['#5da03c', '#86b84a', '#f0b6c8'], hill: '#7d9a72', dirt: '#b8996a', walls: ['#d9c49a', '#cbb083', '#e6d6b0', '#bfa67c', '#d9c49a'], window: ['#4f7f95', 0], fields: ['#e3c23c', '#8fbf4a'], flowers: ['#e8413a', '#f2d23c', '#ffffff', '#c86bd0'] },
  night: { sky: ['#0b1436', '#233266', '#5a4a7e'], fog: '#2b3463', sun: ['#b4c6ff', 1.7], hemi: ['#8ea2ea', '#54466a', 1.1], ibl: .24, lamp: 2.1, turf: ['#4f6148', 90, 120, 22, 22, 36], leaves: ['#3f6248', '#4d7050', '#5a6a48'], hill: '#3d4674', dirt: '#7d6d60', walls: ['#b08f78', '#a37a6b', '#b8a48a', '#94705f', '#7f8f98'], window: ['#ffcf73', 1], fields: ['#5f6b48', '#566048'], posts: true },
  farm: { sky: ['#5c9fce', '#d5e2cf', '#ffdc9a'], fog: '#f6dfae', sun: ['#ffd391', 3.4], hemi: ['#ffeecf', '#b88f45', .75], ibl: .42, lamp: 1, turf: ['#c9a648', 38, 58, 52, 42, 66], leaves: ['#c98a35', '#b8642c', '#8c9a3c'], hill: '#b09a78', dirt: '#b58a55', walls: ['#a8483a', '#d8b083', '#b9563f', '#e0c79b', '#8f3f33'], window: ['#4f7f95', 0], fields: ['#e3b93c', '#d0a63a'], bales: 3 },
  dry: { sky: ['#4d7fc0', '#f2b98a', '#ffd9a0'], fog: '#f4c795', sun: ['#ffb877', 3.3], hemi: ['#ffdcc0', '#b07a52', .7], ibl: .4, lamp: 1.3, turf: ['#cfa86c', 28, 42, 42, 50, 70], leaves: ['#7c8f45', '#8f9a4c', '#6f8440'], hill: '#c08a66', dirt: '#b98d5c', walls: ['#d9b27c', '#cfa36c', '#e2c290', '#c4965f', '#d9b27c'], window: ['#6a5a50', 0], fields: ['#c79d5c', '#d6b377'], tree: 'palm' },
  snow: { sky: ['#8fb3cf', '#d5e4ee', '#f4f7fa'], fog: '#e6eef4', sun: ['#fff3e4', 2.4], hemi: ['#eaf3ff', '#b9c6d6', .95], ibl: .5, lamp: 1.4, turf: ['#eef3f8', 205, 215, 30, 84, 98], leaves: ['#2f5f4a', '#3a6b52', '#2f5f4a'], hill: '#e3ebf2', dirt: '#d3dbe4', walls: ['#c98d6b', '#d8b083', '#9fb7b0', '#b9806a', '#e0c79b'], window: ['#ffd98a', .7], fields: ['#e6edf4', '#dfe8f0'], tree: 'pine', snow: true },
};
const kits = {}; let E, K;
/** Chooses the landscape for everything that is built next. */
function use(name = 'town') { E = ENVS[name]; K = kits[name] ??= { ground: turf(...E.turf), leaf: E.leaves.map(c => std({ color: c })), window: std({ color: E.window[0], roughness: .2, emissive: E.window[0], emissiveIntensity: E.window[1] }), cap: std({ color: E.snow ? '#f4f8fb' : '#d9c7a8' }), trunk: std({ color: name === 'dry' ? '#9a7448' : '#7d4a25', roughness: .8 }) }; }
export const groundOf = name => { use(name); return K.ground; };

function tree(add, x, z, s, k) {
  if (E.tree === 'pine') { add(cyl(.1 * s, .15 * s, 1 * s, K.trunk, 8), x, .5 * s, z); for (let i = 0; i < 4; i++) { const r = (1.15 - i * .25) * s; add(mesh(new THREE.ConeGeometry(r, 1.2 * s, 10), K.leaf[i % 2]), x, (1.3 + i * .68) * s, z); add(mesh(new THREE.ConeGeometry(r * .72, .72 * s, 10), K.cap), x, (1.62 + i * .68) * s, z); } return; }
  if (E.tree === 'palm') { for (let i = 0; i < 6; i++) add(cyl(.11 * s, .15 * s, .62 * s, K.trunk, 9), x + i * i * .012 * s, (.3 + i * .55) * s, z); for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9, o = add(mesh(new THREE.ConeGeometry(.17 * s, 1.7 * s, 5), K.leaf[i % 3]), x + (.3 + cos(a) * .72) * s, 3.25 * s, z + sin(a) * .72 * s); o.scale.z = .3; o.rotation.set(0, -a, -PI / 2 - .42, 'YXZ'); } return; }
  add(cyl(.12 * s, .19 * s, 1.8 * s, mat.wood, 10), x, .9 * s, z); for (const [a, b, c, r] of [[0, 2.5, 0, .95], [.65, 2.15, .2, .66], [-.6, 2.2, -.1, .7], [.1, 3.1, -.1, .62]]) add(mesh(new THREE.IcosahedronGeometry(r * s, 2), K.leaf[(k + (a > 0)) % 3]), x + a * s, b * s, z + c * s);
}
function town(add) {
  [[-13, 7, 6], [11.5, 6, 4.6], [18.5, 7, 6.6], [27, 8, 5], [-22, 8, 5]].forEach(([x, w, h], n) => {
    add(slab(w, h, 5, std({ map: plaster(E.walls[n]) }), 3), x, h / 2, -13); add(block(w + .3, E.snow ? .4 : .2, 5.3, K.cap, .04), x, h, -13); for (let i = 0; i < w / 2 - 1; i++) for (let j = 0; j < h / 2.3 - 1; j++) { add(block(.85, 1.05, .1, mat.white, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.5); add(block(.7, .9, .1, K.window, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.46); } add(cyl(.45, .45, .9, mat.metal, 16), x + w * .25, h + .6, -13);
  });
}
/** env: a name from ENVS. */
export function mountains(wide = 260, env = 'town') {
  const g = new THREE.PlaneGeometry(wide, 40, 90, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (p.getY(i) + 20) / 40; p.setZ(i, -u * 30 + sin(x * .9 + u * 9) * 1.2); p.setY(i, u * (9 + sin(x * .07) * 3.5 + sin(x * .19 + 1) * 2.6 + sin(x * .53) * 1.3)); } g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: ENVS[env].hill, roughness: 1, flatShading: true, fog: false }));
}
function outside(add, x0 = -6.5) {
  add(slab(80, .1, 50, K.ground, 3), 0, -.07, -4); add(slab(2.4, .06, 9.3, mat.paving, 1.6), 7.85, -.028, 1.4); add(slab(9 - x0 + 1.4, .06, 2.4, mat.paving, 1.6), (x0 - 1.4 + 9) / 2 - .4, -.029, 4.6); add(slab(24, .06, 12, mat.asphalt, 4), 21, -.026, 1); add(block(.2, .1, 12, mat.slab, .03), 9.1, -.01, 1);
  for (let i = 0; i < 4; i++) add(slab(1.6, .01, .16, mat.white), 12 + i * 3.4, .006, 5.4);
  const car = add(makePickup(B), 0, 0, 0); if (E.window[1] > .9) for (const s of [-1, 1]) { const o = add(mesh(new THREE.ConeGeometry(1, 5, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: .1, depthWrite: false, side: 2 }), false), B.x1 + 5, .8, (B.z0 + B.z1) / 2 + s * .8); o.rotation.z = PI / 2; o.receiveShadow = false; }
  const ra = atan2(B.y, R.x1 - R.x0), rl = hypot(B.y, R.x1 - R.x0); for (let i = 0; i < 3; i++) { const o = add(block(rl + .08, .06, .56, mat.planks, .015), (R.x0 + R.x1) / 2, B.y / 2 - .025, R.z0 + .3 + i * .6); o.rotation.z = ra; }
  tree(add, 9.4, -6, 1.3, 1); tree(add, 19, -5, 1.4, 2); tree(add, 24, -9, 1.6, 0); tree(add, x0 - 3.1, -1, 1.15, 0); tree(add, x0 - 5.5, 3.4, .9, 1);
  if (E.flowers) for (let i = 0; i < 90; i++) { const x = x0 - 5 + (i * 137.5 % 24), z = 6 + (i * 53.7 % 5.5), o = add(ball(.07, flower(i), 8), x, .14, z); o.castShadow = false; }
  if (E.posts) for (const x of [-9, 0, 9, 18]) { add(cyl(.05, .08, 4, mat.dark, 10), x, 2, -5.2); add(ball(.17, glow, 14), x, 4.05, -5.2); }
}
const glow = std({ color: '#ffe6a8', emissive: '#ffc860', emissiveIntensity: 1.4 }), flowers = {}, flower = i => { const c = E.flowers[i % E.flowers.length]; return flowers[c] ??= std({ color: c, roughness: .6 }); };
const group = () => { const g = new THREE.Group(); return [g, (o, x, y, z) => put(o, x, y, z, g)]; };
/** A sign with writing on it. */
function sign(text, w, h, back = '#fff1d0', ink = '#c8452f', small) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024 * h / w | 0; const g = c.getContext('2d'), k = c.height; g.fillStyle = back; g.fillRect(0, 0, 1024, k); g.strokeStyle = ink; g.lineWidth = 16; g.strokeRect(14, 14, 996, k - 28); g.textAlign = 'center'; g.fillStyle = ink; let f = k * (small ? .46 : .55); do g.font = `900 ${f *= .95}px Vazirmatn`; while (g.measureText(text).width > 900); g.fillText(text, 512, k * (small ? .54 : .5) + f * .22); if (small) { g.fillStyle = '#2a6aa6'; g.font = `700 ${k * .2}px Vazirmatn`; g.fillText(small, 512, k * .82); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: E.window[1] * .35 })); o.receiveShadow = true; return o;
}

const Z = H.z0, G2 = F * 2;
/** How each building is dressed. Colours are numbers: walls 0-3 and curtains 0-2 of the customer. */
const DRESS = {
  house: { floor: 'tiles', crown: F + 2.55, panels: [[-6.5, -2.95, F, 2.5, 0], [-2.82, 6.5, F, 2.5, 1], [-6.5, -.5, 0, F - .2, 2], [-.5, 6.5, 0, F - .2, 3]], left: [[F, 2.5, 0], [0, 2.78, 2]], right: [[F, 2.5, 1]], frames: [[6.58, -.35, 1.35, 0, 2.25], [-2.885, -2.35, -.7, F, 2.05]],
    windows: [[-4.2, F + 1.05, 0], [1.7, F + 1.2, 1], [4.9, F + 1.2, 1], [-3.3, 1.35, 2], [5.35, 1.15, 0]], pics: [[-1.9, F + 1.25, .5, .62, 1], [3.4, F + 1.35, .66, .5, 0], [-.95, 1.35, .46, .6, 2]], rugs: [[2.6, 1.6, -4.6, F, 1.1, 0], [3.2, 1.7, 1.8, F, .8, 1], [3.4, 1.8, 1.2, 0, .9, 2]], lamps: [[-4.8, F + 2.5], [2, F + 2.5]] },
  village: { floor: 'planks', crown: 2.95, logs: 2.72, panels: [[-11, -5.06, 0, 2.9, 0], [-4.93, 1.13, 0, 2.9, 1], [1.27, 6.5, 0, 2.9, 3]], left: [[0, 2.9, 0]], right: [], frames: [[6.58, -.35, 1.35, 0, 2.25], [1.2, -2.25, -.55, 0, 2.05], [-5, .45, 2.15, 0, 2.05]],
    windows: [[-9.2, 1.2, 0], [-6.6, 1.2, 0], [-2.7, 1.35, 1], [3, 1.2, 2], [5.3, 1.2, 2]], pics: [[-7.9, 1.35, .5, .6, 1], [-.4, 1.4, .6, .5, 0], [4.15, 1.5, .4, .5, 1]], rugs: [[3, 1.7, -8.2, 0, .5, 0], [2.8, 1.5, -1.9, 0, .8, 1], [2.6, 1.5, 3.7, 0, .7, 2]], lamps: [[-8.2, 2.7], [-1.9, 2.7], [3.8, 2.7]] },
  bazaar: { floor: 'paving', crown: 3.45, panels: [[-13, 6.5, 0, 3.4, 2]], left: [[0, 3.4, 2]], right: [], frames: [], windows: [], pics: [], rugs: [], lamps: [[-10.2, 3.1], [-4.5, 3.1], [1, 3.1], [5.2, 3.1]] },
  barn: { floor: 'earth', crown: 5.05, wood: true, panels: [], left: [], right: [], frames: [[6.58, -1.4, 1.8, 0, 2.9]], windows: [[-6.2, 3.5, 1], [.6, 3.3, 0], [4.8, 2, 0]], pics: [], rugs: [[1.8, 1.2, -5.6, 2.2, 1.2, 1]], lamps: [[-6.5, 4.6], [1.2, 4.2]] },
  castle: { floor: 'paving', from: 0, crown: null, panels: [], left: [], right: [], frames: [], windows: [], pics: [], rugs: [[3.6, 2, -9.4, F, .1, 0], [2.6, 1.5, -3.4, F, .3, 1]], lamps: [] },
  tower: { floor: 'tiles', crown: G2 + 2.55, panels: [[-12, 1.53, G2, 2.5, 0], [1.66, 6.5, G2, 2.5, 1], [-12, 6.5, F, F - .2, 1], [-12, -.5, 0, F - .2, 2], [-.5, 6.5, 0, F - .2, 3]], left: [[G2, 2.5, 0], [F, F - .2, 1], [0, F - .2, 2]], right: [[G2, 2.5, 1], [F, F - .2, 1]], frames: [[6.58, -.35, 1.35, 0, 2.25], [1.6, -.5, 1.4, G2, 2.05]],
    windows: [[-9.4, G2 + 1.05, 0], [-1, G2 + 1.2, 1], [4.4, G2 + 1.2, 1], [-10, F + 1.1, 2], [2, F + 1.2, 0], [5.2, F + 1.2, 0], [-5.4, 1.35, 2], [5.35, 1.15, 0]], pics: [[.7, G2 + 1.3, .5, .6, 0], [-1.6, F + 1.3, .6, .5, 1], [-2.4, 1.4, .5, .6, 1]], rugs: [[2.8, 1.6, -9.6, G2, 1, 0], [3, 1.5, -1, G2, .8, 1], [2.6, 1.5, 4, G2, .8, 2], [3, 1.6, -8.4, F, .8, 1], [3, 1.6, 1.8, F, .8, 2], [3.4, 1.7, 1.2, 0, .9, 0]], lamps: [[-9, G2 + 2.5], [0, G2 + 2.5], [-6, F + 2.8], [2.6, F + 2.8], [1, 2.8]] },
};

export function buildHouse(job) {
  use(job.env); const plan = job.plan || 'house', D = DRESS[plan], [still, add] = group(), L = house(job), cur = job.curtains, x0 = L.x0; outside(add, x0); town(add);
  const stone = D.wood ? std({ map: mat.planks.map, color: '#c0452f' }) : std({ map: stoneMap, bumpMap: stoneMap, bumpScale: 1.2, color: plan === 'castle' ? '#ffd9a0' : job.stone }), inside = job.walls.map(c => std({ map: plaster(c) })), inn = D.wood ? mat.planks : inside[1];
  const flat = { tiles: mat.tiles, planks: mat.planks, paving: mat.paving, earth: std({ map: plaster('#b58d5c'), roughness: 1 }) }[D.floor], fx = D.from ?? x0; add(slab(H.x1 - fx + .4, .06, H.z1 - Z + .2, flat, 1.7), (fx + H.x1) / 2, -.026, 0);
  const goods = [];
  for (const s of L.solids) {
    const w = s.hx * 2, h = s.hy * 2, d = s.hz * 2, top = s.y + s.hy, low = s.y - s.hy; if (['ground', 'bed', 'bedside', 'cab'].includes(s.kind)) continue;
    if (s.kind === 'floor') { add(slab(w, h, d, mat.slab), s.x, s.y, s.z); const t = add(slab(w, .02, d, mat.planks, 2.2), s.x, top + .002, s.z); t.castShadow = false; }
    else if (s.kind === 'cut') { add(block(w, h, d, stone, .02), s.x, s.y, s.z); add(block(w + .02, .06, d + .05, mat.wood, .02), s.x, top, s.z); }
    else if (s.kind === 'rail') { const along = w > d, l = max(w, d), n = l / .26 | 0; add(block(along ? l + .1 : .1, .07, along ? .1 : l, mat.wood, .03), s.x, top, s.z + (along ? .07 : 0)); for (let i = 0; i <= n; i++) add(cyl(.018, .018, h - .01, mat.white, 8), along ? s.x - l / 2 + i * l / n : s.x, s.y, along ? s.z + .07 : s.z - l / 2 + i * l / n); }
    else if (s.kind === 'counter') kitchen(s, w); else if (s.kind === 'wardrobe') { add(block(w - .02, h, d - .02, mat.wood, .03), s.x, s.y, s.z); for (const k of [-1, 1]) { add(block(w / 2 - .07, h - .2, .03, mat.dark, .015), s.x + k * w / 4.2, s.y + .02, s.z + s.hz); add(ball(.028, mat.chrome, 10), s.x + k * .06, s.y, s.z + s.hz + .03); } }
    else if (s.kind === 'bale') { const o = add(block(w, h, d, straw, .08), s.x, s.y, s.z); for (const k of [-.25, .25]) add(block(.03, h + .02, d + .02, mat.wood, .01), s.x + w * k, s.y, s.z); }
    else if (s.kind === 'stall' || s.kind === 'stand') { goods.push([s, w, h, d]); add(block(w, h - .08, d - .1, std({ color: cur[goods.length % 3], roughness: .8 }), .03), s.x, s.y - .04, s.z); add(block(w + .1, .08, d + .06, mat.planks, .02), s.x, top - .04, s.z); }
    else if (s.kind === 'pillar') { add(cyl(.15, .15, h, mat.stone, 18), s.x, s.y, s.z); for (const y of [.14, h - .12]) add(block(.44, .28, .44, mat.cut, .04), s.x, y, s.z); }
    else if (s.kind === 'post') { for (const x of [x0 + .2, -6.3, s.x]) add(block(.2, h, .2, mat.wood, .02), x, s.y, s.z); }
    else if (s.kind === 'terrace') { add(slab(w, h - .02, d, stone, 2.6), s.x, s.y - .01, s.z); const t = add(slab(w, .02, d, mat.paving, 1.8), s.x, top, s.z); t.castShadow = false; }
    else if (s.kind === 'plinth') { add(block(w, h, d, mat.stone, .03), s.x, s.y, s.z); add(ball(.24, mat.metal, 18), s.x, top + .24, s.z); }
    else add(slab(w, h, d, s.kind === 'inner' && plan !== 'castle' ? inn : stone, s.kind === 'inner' ? 2 : 2.6), s.x, s.y, s.z);
  }
  for (const [a, b, y, h, m] of D.panels) { const o = add(slab(b - a, h, .02, inside[m], 3), (a + b) / 2, y + h / 2, Z + .012); o.castShadow = false; add(block(b - a, .13, .04, mat.white, .012), (a + b) / 2, y + .065, Z + .035); }
  for (const [y, h, m] of D.left) add(slab(.02, h, 5, inside[m], 3), x0 + .012, y + h / 2, 0); for (const [y, h, m] of D.right) add(slab(.02, h, 5, inside[m], 3), H.x1 - .012, y + h / 2, 0);
  if (D.crown) { add(block(H.x1 - x0 + .5, .12, .34, E.snow ? K.cap : mat.cut, .03), (x0 + H.x1) / 2, D.crown, Z - .08); for (const x of [x0 - .08, ...(D.right.length ? [H.x1 + .08] : [])]) add(block(.32, .12, 5.2, E.snow ? K.cap : mat.cut, .03), x, D.crown, 0); }
  for (const [x, z0, z1, y, h] of D.frames) { for (const z of [z0, z1]) add(block(.24, h, .08, mat.wood, .02), x, y + h / 2, z); add(block(.24, .1, z1 - z0 + .16, mat.wood, .02), x, y + h + .03, (z0 + z1) / 2); }
  if (['house', 'village', 'tower'].includes(plan)) { const door = add(block(.06, 2.15, 1.55, std({ color: cur[2], roughness: .5 }), .02), H.x1 + .95, 1.09, -.42); door.rotation.y = PI / 2; add(ball(.05, mat.chrome, 12), H.x1 + 1.55, 1.05, -.36); add(rug(1.1, .65, '#c48a2a', '#7a1a28'), 7.4, .014, .5); }
  for (const [x, y, c] of D.windows) {
    add(block(1.1, 1.05, .05, mat.white, .02), x, y + .5, Z + .04); add(block(.94, .89, .03, shine, .01), x, y + .5, Z + .06); add(block(.05, .9, .04, mat.white, .01), x, y + .5, Z + .08); add(block(.94, .045, .04, mat.white, .01), x, y + .5, Z + .08); add(block(1.24, .06, .16, mat.white, .02), x, y - .05, Z + .08); if (D.wood) continue;
    const cm = std({ color: cur[c], roughness: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(cyl(.05, .062, 1.22, cm, 10), x + s * (.42 + i * .075), y + .45, Z + .13); const r = add(cyl(.018, .018, 1.5, mat.dark, 8), x, y + 1.08, Z + .13); r.rotation.z = PI / 2;
  }
  for (const [x, y, w, h, c] of D.pics) { add(block(w, h, .05, mat.dark, .015), x, y + .2, Z + .04); add(block(w - .1, h - .1, .02, std({ color: '#f2e6cd' }), .005), x, y + .2, Z + .065); const m = add(mesh(new THREE.ConeGeometry(w * .28, h * .42, 3), std({ color: cur[c] }), false), x - .03, y + .14, Z + .076); m.scale.z = .02; add(ball(.045, std({ color: '#f0b429' }), 12), x + w * .22, y + .2 + h * .22, Z + .075).scale.z = .1; }
  for (const [w, d, x, y, z, k] of D.rugs) add(rug(w, d, ['#9a1f33', cur[2], cur[1]][k], ['#17456e', cur[1], '#1c3f63'][k]), x, y + (y ? .02 : .014), z);
  for (const [x, y] of D.lamps) { add(cyl(.012, .012, .5, mat.dark, 6), x, y - .1, .4); add(cyl(.09, .24, .2, lampOn, 22), x, y - .42, .4); }
  if (D.logs) for (let i = 0; i < 24; i++) { const x = x0 + .4 + i * .74; if (x < H.x1) add(cyl(.08, .08, .7, mat.wood, 10), x, D.logs, Z + .2).rotation.x = PI / 2; }

  for (const s of L.stairs) {
    const run = s.x1 - s.x0, rise = s.y0 - s.y1, wide = s.z1 - s.z0, zc = (s.z0 + s.z1) / 2, slope = atan2(rise, run), len = hypot(rise, run);
    if (s.kind === 'slope') { const o = add(block(len + .1, .1, wide, mat.planks, .02), (s.x0 + s.x1) / 2 - .02, s.y1 + rise / 2 - .055, zc); o.rotation.z = -slope; for (let i = 1; i < 12; i++) { const c = add(block(.06, .03, wide - .1, mat.dark, .01), s.x0 + run * i / 12, s.y0 - rise * i / 12 + .005, zc); c.rotation.z = -slope; } for (const x of [.15, .4, .65]) add(block(.16, rise * (1 - x) - .1, .16, mat.wood, .02), s.x0 + run * x, rise * (1 - x) / 2 - .05, s.z1 - .15); continue; }
    const n = 14, rail = plan === 'castle', red = ['#a3282c', '#8d1f27'].map(c => std({ color: plan === 'house' ? c : new THREE.Color(cur[1]).multiplyScalar(c === '#a3282c' ? 1 : .85), roughness: 1 }));
    for (let i = 0; i < n; i++) { const h = rise * (n - i - .35) / n, x = s.x0 + (i + .5) * run / n; add(slab(run / n, h - .05, wide - .02, rail ? stone : mat.slab, 2), x, s.y1 + (h - .05) / 2, zc); add(block(run / n + .05, .05, wide, rail ? mat.slab : mat.planks, .015), x + .015, s.y1 + h - .025, zc); const r = add(block(run / n + .055, .012, rail ? 1.1 : .62, red[i % 2], .004), x + .017, s.y1 + h + .004, zc); r.castShadow = false; }
    for (const z of s.rails) { const hand = add(block(len + .1, .075, .1, rail ? mat.cut : mat.wood, .035), (s.x0 + s.x1) / 2, s.y1 + rise / 2 + .8, z); hand.rotation.z = -slope; for (let i = 0; i <= 14; i++) add(cyl(.02, .02, .8, rail ? mat.stone : mat.white, 8), s.x0 + i * run / 14, s.y1 + rise * (1 - i / 14) + .4, z); add(ball(.085, mat.wood, 16), s.x1 + .05, s.y1 + .92, z); add(block(.11, .9, .11, mat.wood, .03), s.x1 + .05, s.y1 + .45, z); }
  }
  function kitchen(s, w) {
    const cup = new THREE.Color(cur[2]), kit = std({ color: cup.clone().multiplyScalar(.85), roughness: .5 }), kit2 = std({ color: cup, roughness: .5 }), n = w / .55 | 0;
    add(block(w, .87, .65, kit, .02), s.x, .435, -2.17); add(block(w + .06, .07, .7, mat.white, .02), s.x, .92, -2.15); for (let i = 0; i < n; i++) { const x = s.x + (i - (n - 1) / 2) * .55; add(block(.5, .7, .02, kit2, .01), x, .42, -1.835); add(ball(.022, mat.chrome, 10), x + .18, .62, -1.815); }
    add(cyl(.13, .11, .2, mat.metal, 18), s.x - .4, 1.07, -2.2); add(cyl(.05, .07, .16, std({ color: '#c23b30', roughness: .3 }), 14), s.x + .2, 1.04, -2.15); for (const k of [.55, .75]) add(cyl(.04, .03, .07, mat.glass, 12), s.x + k, .99, -2.1);
  }
  EXTRA[plan]?.(add, { goods, cur, stone, x0 }); add(mountains(260, job.env), 0, -1, -62); return freeze(still);
}
const straw = std({ map: plaster('#d9b04a'), roughness: 1 });
/** What only this building has. */
const EXTRA = {
  village(add) { const clay = std({ color: '#b5764a', roughness: 1 }); add(cyl(.45, .6, .8, clay, 22), -12.6, .4, 3.4); add(cyl(.32, .32, .02, std({ color: '#ff8a2a', emissive: '#ff5a10', emissiveIntensity: 1 }), 20), -12.6, .81, 3.4); for (let i = 0; i < 3; i++) add(cyl(.2, .2, .03, std({ color: '#e2b46f' }), 18), -11.6, .1 + i * .035, 3.6); },
  bazaar(add, { goods, cur }) {
    const spice = ['#c8452f', '#e0a52e', '#7a9c3f', '#8f4a2b', '#d9c23c', '#a3282c'].map(c => std({ color: c, roughness: 1 }));
    goods.forEach(([s, w, h, d], n) => { const top = s.y + s.hy, back = s.kind === 'stall', kind = n % 3, m = w / .55 | 0; for (let i = 0; i < m; i++) { const x = s.x + (i - (m - 1) / 2) * .55;
      if (kind === 0) { add(cyl(.22, .17, .16, mat.wood, 16), x, top + .08, s.z); add(mesh(new THREE.ConeGeometry(.2, .24, 18), spice[(i + n) % 6]), x, top + .27, s.z); }
      else if (kind === 1) for (let k = 0; k < 4; k++) add(ball(.1, spice[(i * 2 + n) % 6], 12), x + (k % 2 - .5) * .19, top + .1 + (k > 2) * .1, s.z + (k > 1 ? .12 : -.1));
      else { const o = add(cyl(.08, .08, d - .15, std({ color: cur[i % 3], roughness: 1 }), 14), x, top + .09, s.z); o.rotation.x = PI / 2; } }
      if (back) { for (let i = 0; i < w / .4 - .5; i++) { const o = add(block(.4, .03, 1.15, i % 2 ? mat.white : std({ color: cur[n % 3], roughness: 1 }), .01), s.x - w / 2 + .2 + i * .4, 2.35, Z + .55); o.rotation.x = .32; } for (const k of [-1, 1]) add(cyl(.03, .03, 2.2, mat.wood, 8), s.x + k * (w / 2 - .05), 1.1, -1.7); } });
    const wire = [...Array(26).keys()]; for (const i of wire) add(ball(.05, glow, 10), -12.7 + i * .74, 2.95 - abs(sin(i * .6)) * .22, -.4).castShadow = false; for (const x of [-13, -7.3, -1.75, 4.3]) add(block(.2, .22, 5, mat.wood, .03), x + .05, 3.3, 0); add(block(3.5, .95, .08, mat.wood, .03), 4.75, 2.75, Z + .06); add(sign('بازاڕی شەو', 3.3, .8, '#2b1a4a', '#ffd23c'), 4.75, 2.75, Z + .12);
  },
  barn(add, { x0 }) {
    for (let i = 0; i < 5; i++) add(block(.16, 5, .1, mat.white, .02), x0 + .3 + i * 3.85, 2.5, Z + .05); add(block(H.x1 - x0, .14, .1, mat.white, .02), (x0 + H.x1) / 2, 2.7, Z + .05); for (const [x, y, z, s] of [[-7.4, 2.2, -1.9, .9], [-8.6, 2.2, 1.9, .5], [3.6, 0, -.1, .4], [5.6, 0, -2, .7], [-8.7, 0, 1.8, .6]]) { const o = add(mesh(new THREE.IcosahedronGeometry(s, 2), straw), x, y + .02, z); o.scale.y = .5; }
    const w = add(mesh(new THREE.TorusGeometry(.6, .06, 8, 28), mat.wood), 3, 1.75, Z + .14); for (let i = 0; i < 4; i++) add(cyl(.025, .025, 1.2, mat.wood, 6), 3, 1.75, Z + .14).rotation.z = i * PI / 4; add(cyl(.025, .025, 1.7, mat.wood, 8), 5.9, .85, Z + .25).rotation.z = .12; for (let i = 0; i < 3; i++) add(cyl(.012, .008, .35, mat.metal, 6), 5.66 + i * .09, 1.85, Z + .25);
    for (const s of [-1, 1]) { const d = add(block(.08, 2.8, 1.6, std({ map: mat.planks.map, color: '#c0452f' }), .02), 7.35, 1.4, s > 0 ? 1.95 : -1.55); d.rotation.y = PI / 2; } for (let i = 0; i < 4; i++) add(block(.16, .18, 5, mat.wood, .02), x0 + 2 + i * 4.4, 4.85, 0);
  },
  castle(add, { x0, cur, stone }) {
    const T = F + 2.8, tooth = (x, y, z, a = .55, b = .3) => add(block(a, .5, b, stone, .03), x, y + .25, z); for (let x = x0 + .2; x < H.x1; x += 1.05) tooth(x, T, Z - .08); for (let z = -2; z < 2.5; z += 1.05) tooth(x0 - .08, T, z, .3, .55); add(cyl(2.1, 2.3, 9.5, stone, 28), x0 - 1.6, 4.75, -4.6); for (let i = 0; i < 12; i++) { const o = tooth(x0 - 1.6 + cos(i * .5236) * 2, 9.5, -4.6 + sin(i * .5236) * 2, .3, .55); o.rotation.y = -i * .5236; }
    for (const [x, c] of [[-10.6, 0], [-8.2, 1], [-4.6, 2], [-1, 0]]) { const m = std({ color: cur[c], roughness: 1 }); add(cyl(.02, .02, 1, mat.wood, 8), x, F + 2.45, Z + .08).rotation.z = PI / 2; add(block(.8, 1.4, .03, m, .005), x, F + 1.74, Z + .08); const p = add(mesh(new THREE.ConeGeometry(.4, .36, 3), m), x, F + .92, Z + .08); p.rotation.z = PI; p.scale.z = .05; add(ball(.16, std({ color: '#ffd23c' }), 18), x, F + 1.8, Z + .1).scale.z = .1; }
    for (const x of [-6.9, -5.1, 1.6, 5.6]) { const y = x > 0 ? 1.9 : F + 1.7; add(cyl(.05, .03, .4, mat.dark, 8), x, y, Z + .16); add(mesh(new THREE.ConeGeometry(.09, .28, 8), glow), x, y + .32, Z + .16); } for (let i = 0; i < 4; i++) { const x = x0 + 1.7 + i * 3.1; add(block(1.2, 1.3, .06, mat.dark, .02), x, .75, H.z1 - .01); const o = add(mesh(new THREE.CylinderGeometry(.6, .6, .06, 24, 1, false, 0, PI), mat.dark), x, 1.4, H.z1 - .01); o.rotation.set(PI / 2, PI / 2, 0, 'YXZ'); o.rotation.set(PI / 2, 0, 0); o.scale.z = -1; }
    add(block(1.1, 1.5, .5, mat.wood, .04), -9.4, F + .75, Z + .3); add(block(1, .16, .8, std({ color: cur[1] }), .06), -9.4, F + .5, Z + .7); for (const s of [-1, 1]) add(ball(.09, std({ color: '#dba63a', metalness: .9, roughness: .2 }), 12), -9.4 + s * .5, F + 1.55, Z + .3);
  },
  tower(add) {
    add(block(1.5, 2.2, .06, mat.metal, .02), -9, 1.1, Z + .04); for (const s of [-1, 1]) add(block(.66, 2.02, .04, std({ color: '#9aa3a8', metalness: .7, roughness: .4 }), .01), -9 + s * .35, 1.04, Z + .08); for (const s of [-1, 1]) { const o = add(block(1.9, .14, .02, std({ color: '#f2b51f' }), .004), -9, 1.15, Z + .13); o.rotation.z = s * .6; } add(sign('تێکچووە', 1.3, .42, '#fff1d0', '#c8452f'), -9, 2.42, Z + .08);
    for (let i = 0; i < 9; i++) { const o = add(mesh(new THREE.IcosahedronGeometry(.5 + i % 3 * .25, 2), K.cap), -14 + i * 2.6, 0, 3.6 + i % 2 * .5); o.scale.y = .35; if (i > 6) o.visible = false; } const s = K.cap; add(ball(.5, s, 22), -3.2, .42, 5); add(ball(.36, s, 22), -3.2, 1.05, 5); add(ball(.25, s, 22), -3.2, 1.53, 5); const n = add(mesh(new THREE.ConeGeometry(.05, .26, 8), std({ color: '#ef7a1f' })), -3.2, 1.53, 5.32); n.rotation.x = PI / 2; for (const k of [-1, 1]) add(ball(.03, mat.rubber, 8), -3.2 + k * .09, 1.6, 5.22); add(cyl(.17, .17, .22, std({ color: '#c8452f' }), 16), -3.2, 1.83, 5);
  },
};

export function buildShop() {
  use('town');
  const [still, add] = group(), w = G.x1 - G.x0, d = G.z1 - G.z0, xc = (G.x0 + G.x1) / 2, zc = (G.z0 + G.z1) / 2; outside(add, G.x0); town(add); add(mountains(), 0, -1, -62);
  add(slab(w, .06, d, std({ color: '#b9ada0', map: plaster('#cfc4b4'), roughness: .6 }), 3), xc, -.02, zc); const wall = std({ map: plaster('#c8874f') }), low = std({ map: plaster('#2f6d7a') });
  add(slab(w + .3, 4.6, .16, mat.stone, 2.6), xc, 2.3, G.z0 - .1); const p = add(slab(w, 3.3, .02, wall, 3), xc, 2.95, G.z0 + .012); p.castShadow = false; add(slab(w, 1.3, .02, low, 3), xc, .65, G.z0 + .014); add(slab(.16, 4.6, d, mat.stone, 2.6), G.x0 - .08, 2.3, zc); add(slab(.02, 3.3, d, wall, 3), G.x0 + .012, 2.95, zc); add(slab(.02, 1.3, d, low, 3), G.x0 + .014, .65, zc);
  add(block(w + .5, .16, .4, mat.cut, .03), xc, 4.66, G.z0 - .08); add(block(.4, .16, d + .2, mat.cut, .03), G.x0 - .08, 4.66, zc); for (const z of [G.z0 + .1, G.z1]) add(block(.28, 4.5, .28, mat.wood, .03), G.x1, 2.25, z); add(block(.28, .3, d + .3, mat.wood, .03), G.x1, 4.5, zc); for (let i = 0; i < 4; i++) add(block(.14, .2, d, mat.wood, .03), G.x0 + 1.9 + i * 3.8, 4.5, zc);
  const stripe = std({ color: '#f2b51f' }); for (const [x, z, a, b] of [[-1.7, 2.9, 12, .12], [-1.7, -2.9, 12, .12], [-7.7, 0, .12, 5.8], [4.3, 0, .12, 5.8]]) { const o = add(slab(a, .012, b, stripe), x, .016, z); o.castShadow = false; }
  /* workbench and tools */
  add(block(10, .1, .8, mat.planks, .02), -2.4, .87, G.z0 + .4); for (let i = 0; i < 6; i++) add(block(.12, .84, .12, mat.wood, .02), -7.2 + i * 1.92, .42, G.z0 + .7); add(block(4.4, 1.35, .05, std({ color: '#e7d3a7' }), .02), -4.6, 2.15, G.z0 + .05);
  const tool = (x, c, k) => { add(cyl(.03, .035, .5, std({ color: c, roughness: .5 }), 10), x, 1.95, G.z0 + .13); if (k === 0) add(block(.3, .11, .11, mat.metal, .02), x, 2.24, G.z0 + .13); else if (k === 1) { const o = add(mesh(new THREE.TorusGeometry(.08, .03, 8, 18, 5), mat.metal), x, 2.28, G.z0 + .13); o.rotation.z = 2; } else add(block(.16, .42, .02, mat.metal, .004), x, 2.4, G.z0 + .13); };
  [[-6.4, '#b8382e', 0], [-5.8, '#2f62a0', 1], [-5.2, '#e0a52e', 2], [-4.6, '#b8382e', 1], [-4, '#3f7f52', 0], [-3.4, '#2f62a0', 2], [-2.8, '#e0a52e', 1]].forEach(a => tool(...a));
  for (const [x, c] of [[-.6, '#c8452f'], [-.1, '#2f8f97'], [.4, '#e0a52e'], [.9, '#7a9c3f']]) { add(cyl(.17, .17, .34, std({ color: c, roughness: .35 }), 20), x, 1.1, G.z0 + .4); add(cyl(.18, .18, .03, mat.chrome, 20), x, 1.28, G.z0 + .4); } const tb = add(block(.8, .34, .4, std({ color: '#b8382e', roughness: .3 }), .04), -2, 1.1, G.z0 + .42); add(block(.3, .05, .05, mat.chrome, .02), -2, 1.32, G.z0 + .42);
  add(block(5, 1.36, .12, mat.wood, .04), 2.4, 3.1, G.z0 + .08); add(sign('وەرە وەرە', 4.8, 1.2, '#fff1d0', '#c8452f', 'گواستنەوە و چاککردنەوە'), 2.4, 3.1, G.z0 + .15);
  /* a corner for tea */
  add(rug(2, 1.5, '#8f1d2f', '#1c3f63'), 5.6, .02, -2.6); add(block(1.7, .3, .6, std({ color: '#b8382e', roughness: 1 }), .12), 5.6, .2, -3.4); for (const s of [-.55, .55]) add(block(.5, .4, .2, std({ color: '#e0a52e', roughness: 1 }), .1), 5.6 + s, .5, -3.6); add(cyl(.28, .24, .06, mat.metal, 24), 5.6, .3, -2.5); add(cyl(.09, .12, .2, mat.metal, 16), 5.55, .43, -2.55); for (const s of [0, 1]) add(cyl(.035, .028, .08, mat.glass, 12), 5.75, .37, -2.4 - s * .16);
  for (const x of [-5, 0, 4.4]) { add(cyl(.012, .012, .7, mat.dark, 6), x, 4.1, .2); add(cyl(.1, .34, .24, lampOn, 24), x, 3.7, .2); }
  return freeze(still);
}

const ice = std({ color: '#a9d8ee', roughness: .05, metalness: .2, transparent: true, opacity: .85 }), icyRoad = std({ map: mat.asphalt.map, color: '#dfe9f2', roughness: .6 }), pool = std({ color: '#ffd38a', emissive: '#ffb54a', emissiveIntensity: .8, transparent: true, opacity: .4, depthWrite: false });
/** The road for one drive. Returns the picture and the things on it that move. */
export function buildRoad(road, env) {
  use(env);
  const [still, add] = group(), { pts, at } = road, all = new THREE.Group(), rnd = (s => () => ((s = s * 16807 % 2147483647) / 2147483647))(4711);
  const ribbon = (o0, o1, y, m, from = 0, to = pts.length * 2 - 4, tile = 6) => {
    const pos = [], uv = [], idx = []; let n = 0; for (let s = from; s <= to; s += 2) { const a = at(s, o0), b = at(s, o1); pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(o0 / tile, s / tile, o1 / tile, s / tile); if (n) idx.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; still.add(o); return o;
  };
  const dirt = std({ color: E.dirt, roughness: 1 }); ribbon(-HALF - 1.6, HALF + 1.6, .015, dirt); ribbon(-HALF, HALF, .03, E.snow ? icyRoad : mat.asphalt); for (const s of [-1, 1]) ribbon(s * (HALF - .28) - .07, s * (HALF - .28) + .07, .04, mat.white); const last = pts.length * 2 - 6; for (let s = 0; s < last; s += 8) ribbon(-.07, .07, .04, mat.white, s, s + 2);
  const lots = (geo, m, list, shadow = true) => { if (!list.length) return; const o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); list.forEach((l, i) => { M.compose(new THREE.Vector3(l.x, l.y, l.z), Q.setFromAxisAngle(U, l.a || 0), new THREE.Vector3(...(l.s?.length ? l.s : [l.s, l.s, l.s]))); o.setMatrixAt(i, M); if (l.c) o.setColorAt(i, new THREE.Color(l.c)); }); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; all.add(o); };
  const free = (p, r) => pts.every(q => hypot(q.x - p.x, q.z - p.z) > r), trunks = [], crowns = [], caps = [], dots = [], walls = [], roofs = [], wins = [], stones = [], posts = [], bales = [], fields = [];
  for (let s = -10; s < last + 20; s += 5) for (const side of [-1, 1]) {
    if (rnd() < .5) { const p = at(max(0, s), side * (10.5 + rnd() * 16)), k = .8 + rnd() * .7; if (free(p, 9)) { trunks.push({ x: p.x, y: .9 * k * (E.tree === 'palm' ? 1.8 : 1), z: p.z, s: E.tree === 'palm' ? [k, k * 1.8, k] : k }); const c = E.leaves[rnd() * 3 | 0];
      if (E.tree === 'pine') for (let i = 0; i < 3; i++) { const r = (1.2 - i * .3) * k; crowns.push({ x: p.x, y: (1.5 + i * .8) * k, z: p.z, s: [r, k * 1.4, r], c }); caps.push({ x: p.x, y: (1.86 + i * .8) * k, z: p.z, s: [r * .7, k * .85, r * .7] }); }
      else if (E.tree === 'palm') for (let i = 0; i < 7; i++) crowns.push({ x: p.x + cos(i * .9) * .75 * k, y: 3.2 * k, z: p.z + sin(i * .9) * .75 * k, s: [1.05 * k, .14 * k, .3 * k], a: -i * .9, c });
      else for (const [a, b, d, r] of [[0, 2.5, 0, .95], [.6, 2.1, .2, .66], [-.55, 2.2, -.1, .7]]) crowns.push({ x: p.x + a * k, y: b * k, z: p.z + d * k, s: r * k, c }); } }
    if (E.flowers) for (let i = 0; i < 7; i++) { const p = at(max(0, s + rnd() * 5), side * (6.6 + rnd() * 12)); if (free(p, 6)) dots.push({ x: p.x, y: .12, z: p.z, s: .09 + rnd() * .05, c: E.flowers[rnd() * 4 | 0] }); }
    if (s % 10 === 0) { const p = at(max(0, s), side * 8.9); posts.push({ x: p.x, y: .35, z: p.z, s: 1 }); }
    if (rnd() < .35) { const p = at(max(0, s), side * (6.6 + rnd() * 2)), k = .14 + rnd() * .25; stones.push({ x: p.x, y: k * .4, z: p.z, s: [k * 1.4, k, k], a: rnd() * 6 }); }
    if (rnd() < .14) { const p = at(max(0, s), side * (17 + rnd() * 9)); if (free(p, 13)) { const w = 5 + rnd() * 3, h = rnd() < .5 ? 3 : 5.6, a = p.a; walls.push({ x: p.x, y: h / 2, z: p.z, s: [w, h, 5], a, c: E.walls[rnd() * 5 | 0] }); roofs.push({ x: p.x, y: h + .08, z: p.z, s: [w + .4, .22, 5.4], a }); for (let i = -1; i < 2; i++) for (let j = 0; j < h / 2.8 - .5; j++) for (const f of [-1, 1]) { const lx = i * w * .3, lz = f * 2.52; wins.push({ x: p.x + cos(a) * lx + sin(a) * lz, y: 1.6 + j * 2.5, z: p.z - sin(a) * lx + cos(a) * lz, s: [.9, 1, .08], a }); } } }
    else if (rnd() < (E.bales ? .34 : .1)) { const p = at(max(0, s), side * (15 + rnd() * 8)); if (free(p, 11)) fields.push({ x: p.x, y: .02, z: p.z, s: [13, .04, 9], a: p.a, c: E.fields[rnd() * 2 | 0] }); if (rnd() < .6) bales.push({ x: p.x, y: .5, z: p.z, s: 1, a: rnd() * 3 }); }
  }
  const one = new THREE.BoxGeometry(1, 1, 1), white = std({ color: '#ffffff' }); lots(new THREE.CylinderGeometry(.12, .19, 1.8, 8), K.trunk, trunks); lots(E.tree === 'pine' ? new THREE.ConeGeometry(1, 1, 9) : new THREE.IcosahedronGeometry(1, 2), std({ color: '#ffffff' }), crowns); lots(new THREE.ConeGeometry(1, 1, 9), K.cap, caps); lots(new THREE.IcosahedronGeometry(1, 1), std({ color: '#ffffff' }), dots, false);
  if (E.posts) { const p1 = [], p2 = []; for (let s = 4; s < last; s += 24) { const side = s % 48 < 24 ? 1 : -1, p = at(s, side * 6.7), q = at(s, side * 5.2); p1.push({ x: p.x, y: 2.6, z: p.z, s: 1 }); p2.push({ x: q.x, y: 5.15, z: q.z, s: [1.4, .35, .7], a: p.a }); ribbon(side > 0 ? 1 : -HALF, side > 0 ? HALF : -1, .036, pool, s - 2, s + 2); } lots(new THREE.CylinderGeometry(.06, .1, 5.2, 8), mat.dark, p1, false); lots(new THREE.IcosahedronGeometry(.3, 1), glow, p2, false); } lots(one, std({ map: plaster('#f4eee2') }), walls); lots(one, K.cap, roofs); lots(one, K.window, wins, false); lots(new THREE.IcosahedronGeometry(1, 1), std({ color: '#b3a797', flatShading: true }), stones); lots(new THREE.BoxGeometry(.12, .7, .12), white, posts, false); lots(new THREE.CylinderGeometry(.55, .55, 1, 18), std({ color: '#d8b45a', roughness: 1 }), bales); lots(one, white, fields, false);
  /* the workshop gate at the end */
  const e = at(road.length + 14), gate = put(new THREE.Group(), e.x, 0, e.z, still); gate.rotation.y = e.a; for (const s of [-1, 1]) { put(block(.4, 5, .4, mat.cut, .04), 0, 2.5, s * 5.4, gate); for (const k of [0, 1, 2]) put(block(.42, .3, .42, k % 2 ? mat.white : std({ color: '#2f9e4f' }), .03), 0, .7 + k * 1.4, s * 5.4, gate); }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#c8452f'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#fff1d0'; g.textAlign = 'center'; g.font = '900 120px Vazirmatn'; g.fillText('وەرە وەرە', 512, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; put(block(.3, 1.8, 11.2, mat.wood, .05), 0, 4.9, 0, gate); const o = put(new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5), std({ map: t })), -.17, 4.9, 0, gate); o.rotation.y = -PI / 2; }
  /* what is on the road */
  const holeM = std({ color: '#3a3632', roughness: 1 }), holeE = std({ color: '#8a7a66', roughness: 1 }), yellow = std({ color: '#f2b51f' }), movers = road.things.map(o => {
    const p = at(o.s, o.off); let g;
    if (o.kind === 'hole') { g = new THREE.Group(); const a = mesh(new THREE.CircleGeometry(1.02, 11).rotateX(-PI / 2), holeE, false), b = mesh(new THREE.CircleGeometry(.8, 9).rotateX(-PI / 2), holeM, false); a.position.y = .045; b.position.y = .055; g.add(a, b); }
    else if (o.kind === 'bump') { g = new THREE.Group(); for (let i = 0; i < 9; i++) { const k = put(cyl(.5, .5, HALF * 2 / 9, i % 2 ? yellow : mat.rubber, 20), 0, -.34, -HALF + (i + .5) * HALF * 2 / 9, g); k.rotation.x = PI / 2; } }
    else if (o.kind === 'ice') { g = new THREE.Group(); for (const [x, z, r] of [[0, 0, 2.2], [1.5, .7, 1.3], [-1.6, -.5, 1.4]]) { const a = mesh(new THREE.CircleGeometry(r, 18).rotateX(-PI / 2), ice, false); a.position.set(x, .05 + r * .004, z); g.add(a); } }
    else if (o.kind === 'cone') g = makeCone(); else if (o.look === 'rock') g = makeRock();
    else g = o.kind === 'sheep' ? o.look ? makeAnimal(o.look) : makeSheep() : makeCar(o.hue); g.position.set(p.x, 0, p.z); g.rotation.y = p.a + (o.turn || 0) + (o.kind === 'oncoming' ? PI : 0); all.add(g); return g;
  });
  freeze(still); all.add(still); return { group: all, movers };
}
