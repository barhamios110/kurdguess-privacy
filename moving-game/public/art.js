// Materials, props and people. Every texture is painted in code.
import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
const { sin, cos, PI, random, max, min, hypot, abs } = Math;
const rnd = (a, b) => a + random() * (b - a);

function paint(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const speckle = (g, w, h, n, a, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = random() < .5 ? `rgba(0,0,0,${a * random()})` : `rgba(255,255,255,${a * random()})`; g.fillRect(random() * w, random() * h, rnd(1, size), rnd(1, size)); } };
const blotch = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const x = random() * w, y = random() * h, r = rnd(30, 140), k = g.createRadialGradient(x, y, 0, x, y, r), c = random() < .5 ? '0,0,0' : '255,255,255'; k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(0, 0, w, h); } };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: .85, ...o });

export const plaster = color => paint(512, 512, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); blotch(g, w, h, 26, .035); speckle(g, w, h, 5000, .05); });
const planks = paint(1024, 512, (g, w, h) => {
  for (let r = 0; r < 8; r++) { let x = -rnd(0, 300); while (x < w) { const l = rnd(260, 480), s = rnd(-9, 9); g.fillStyle = `hsl(${27 + s * .3},${44 + s}%,${43 + s}%)`; g.fillRect(x, r * 64, l, 64);
    g.strokeStyle = 'rgba(70,32,8,.16)'; for (let k = 0; k < 7; k++) { const y = r * 64 + rnd(4, 60); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + rnd(-7, 7), x + l * .6, y + rnd(-7, 7), x + l, y); g.stroke(); }
    g.fillStyle = 'rgba(35,14,2,.55)'; g.fillRect(x, r * 64, 2, 64); x += l; } g.fillStyle = 'rgba(35,14,2,.5)'; g.fillRect(0, r * 64, w, 2); } speckle(g, w, h, 3000, .06); });
const tiles = paint(512, 512, (g, w, h) => { g.fillStyle = '#8f8472'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = rnd(-3, 3); g.fillStyle = (i + j) % 2 ? `hsl(36,38%,${80 + s}%)` : `hsl(14,40%,${52 + s}%)`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } blotch(g, w, h, 10, .04); speckle(g, w, h, 2500, .06); });
const stone = paint(1024, 512, (g, w, h) => { g.fillStyle = '#b7a488'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let x = -(r % 2) * 64; x < w; x += 128) { const s = rnd(-5, 5); g.fillStyle = `hsl(${36 + s},${32 + s}%,${70 + s}%)`; g.beginPath(); g.roundRect(x + 3, r * 64 + 3, 122, 58, 7); g.fill(); } blotch(g, w, h, 16, .05); speckle(g, w, h, 7000, .09, 3); });
const asphalt = paint(512, 512, (g, w, h) => { g.fillStyle = '#65625f'; g.fillRect(0, 0, w, h); blotch(g, w, h, 20, .06); speckle(g, w, h, 16000, .2, 3); });
const paving = paint(512, 512, (g, w, h) => { g.fillStyle = '#8d8375'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) { const s = rnd(-5, 5); g.fillStyle = `hsl(33,16%,${68 + s}%)`; g.fillRect(i * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60); } speckle(g, w, h, 6000, .1, 3); });
const grass = paint(512, 512, (g, w, h) => { g.fillStyle = '#8b9a4c'; g.fillRect(0, 0, w, h); blotch(g, w, h, 30, .07); for (let i = 0; i < 9000; i++) { g.strokeStyle = `hsla(${rnd(58, 88)},${rnd(30, 50)}%,${rnd(30, 55)}%,.5)`; const x = random() * w, y = random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-3, 3), y - rnd(3, 9)); g.stroke(); } });
const fabric = color => paint(256, 256, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 4) { g.fillStyle = `rgba(0,0,0,${rnd(.02, .09)})`; g.fillRect(i, 0, 2, h); g.fillStyle = `rgba(255,255,255,${rnd(.02, .08)})`; g.fillRect(0, i, w, 2); } }, 2, 2);
const kilim = (a, b) => paint(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); const d = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.fill(); };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 118 + i * 158, y = 156 + j * 200; d(x, y, 92, '#f3e2c0'); d(x, y, 72, b); d(x, y, 46, '#e2a72e'); d(x, y, 20, a); }
  for (const y of [0, h - 44]) { g.fillStyle = b; g.fillRect(0, y, w, 44); g.fillStyle = '#f3e2c0'; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(i * 40, y + 40); g.lineTo(i * 40 + 20, y + 6); g.lineTo(i * 40 + 40, y + 40); g.fill(); } } speckle(g, w, h, 9000, .1); });
const cardboard = paint(256, 256, (g, w, h) => { g.fillStyle = '#c1905a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 6) { g.fillStyle = `rgba(80,40,10,${rnd(.02, .08)})`; g.fillRect(i, 0, 3, h); } speckle(g, w, h, 1500, .08); });

export const mat = {
  stone: std({ map: stone, bumpMap: stone, bumpScale: 1.2 }), planks: std({ map: planks, roughness: .52, bumpMap: planks, bumpScale: .5 }), tiles: std({ map: tiles, roughness: .35 }),
  cut: std({ color: '#9c4f35', roughness: .95 }), slab: std({ color: '#d9c7a8' }), wood: std({ color: '#7d4a25', roughness: .5 }), dark: std({ color: '#4a2a16', roughness: .55 }), white: std({ color: '#f5efe3', roughness: .5 }),
  metal: std({ color: '#c9ccd0', metalness: .85, roughness: .3 }), rubber: std({ color: '#26241f', roughness: .9 }), glass: std({ color: '#8fc4d8', roughness: .08, metalness: .3 }), paintCar: new THREE.MeshPhysicalMaterial({ color: '#2f8f97', roughness: .32, clearcoat: .8, clearcoatRoughness: .2 }), chrome: std({ color: '#e8e8e8', metalness: 1, roughness: .18 }),
  asphalt: std({ map: asphalt }), paving: std({ map: paving, bumpMap: paving, bumpScale: .8 }), grass: std({ map: grass, roughness: 1 }), cardboard: std({ map: cardboard }), tape: std({ color: '#dfc48e', roughness: .35 }),
};
const boxes = new Map();
export function block(w, h, d, m, r = .03) {
  const R = min(r, w / 2.01, h / 2.01, d / 2.01), key = [w, h, d, R].map(v => v.toFixed(3)).join(); if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 3, R));
  const o = new THREE.Mesh(boxes.get(key), m); o.castShadow = o.receiveShadow = true; return o;
}
export const put = (o, x, y, z, parent) => { o.position.set(x, y, z); parent?.add(o); return o; };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; };
/** A flat box whose texture keeps its real size. */
export function slab(w, h, d, m, size = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = dims[i >> 2]; uv.setXY(i, uv.getX(i) * a / size, uv.getY(i) * b / size); } return mesh(g, m);
}
export const rug = (w, d, a, b) => { const o = mesh(new RoundedBoxGeometry(w, .03, d, 1, .012), std({ map: kilim(a, b), roughness: 1 }), false); return o; };
export const cyl = (r0, r1, h, m, n = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m);
export const ball = (r, m, a = 24) => mesh(new THREE.SphereGeometry(r, a, a * .75 | 0), m);

/* ---- things to carry ---- */
export function makeItem(it) {
  const g = new THREE.Group(), [x, y, z] = it.half;
  if (it.id === 'box') {
    g.add(block(x * 2, y * 2, z * 2, mat.cardboard, .025)); put(block(x * 2 + .008, .008, .1, mat.tape, .002), 0, y, 0, g); put(block(.004, .16, .1, mat.tape, .001), x + .002, y - .08, 0, g); put(block(.004, .16, .1, mat.tape, .001), -x - .002, y - .08, 0, g);
    const label = paint(256, 160, (c, w, h) => { c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#a32020'; c.font = '900 58px Vazirmatn'; c.textAlign = 'center'; c.fillText('شووشە!', w / 2, 76); c.font = '700 34px Vazirmatn'; c.fillText('بە هێواشی', w / 2, 128); });
    for (const s of [1, -1]) { const l = put(mesh(new THREE.PlaneGeometry(.34, .21), std({ map: label }), false), 0, -.03, s * (z + .003), g); if (s < 0) l.rotation.y = PI; }
  } else if (it.id === 'fridge') {
    const body = new THREE.MeshPhysicalMaterial({ color: '#a9d8c5', roughness: .3, clearcoat: .5 });
    put(block(x * 2, y * 2, z * 2 - .08, body, .07), 0, 0, -.04, g); put(block(x * 2 - .1, y * 2 - .14, .02, mat.white, .01), 0, 0, z - .075, g);
    g.doors = [[.52, y - .3], [1.08, -y + .59]].map(([h, cy]) => { const hinge = put(new THREE.Group(), -x + .02, cy, z - .07, g), d = put(block(x * 2 - .04, h, .07, body, .03), x - .02, 0, .035, hinge); put(block(.035, h * .5, .04, mat.chrome, .015), x * .72, 0, .055, d); return hinge; });
    for (const [mx, my, c] of [[-.12, .1, '#d6322d'], [.05, .22, '#f2b51f'], [-.02, -.04, '#2d62b8']]) put(block(.09, .07, .012, std({ color: c, roughness: .4 }), .005), x - .02 + mx, my, .076, g.doors[1]);
    for (const [k, c] of [[-.2, '#e2582a'], [0, '#6aa636'], [.18, '#e9c02e']]) put(ball(.075, std({ color: c, roughness: .5 }), 12), k, -.2, z - .06, g);
  } else {
    const f = std({ map: fabric('#c2412f'), roughness: .95 }), f2 = std({ map: fabric('#d35a3c'), roughness: .95 });
    put(block(x * 2 - .1, .26, z * 2 - .06, f, .07), 0, -y + .22, 0, g); put(block(x * 2 - .16, .56, .24, f, .11), 0, .1, -z + .14, g);
    for (const s of [-1, 1]) { put(block(.25, .52, z * 2, f, .11), s * (x - .125), -.06, 0, g); put(block(x - .28, .19, z * 2 - .3, f2, .075), s * (x / 2 - .13), .02, .12, g); for (const k of [-1, 1]) put(cyl(.03, .022, .1, mat.dark, 10), s * (x - .14), -y + .05, k * (z - .12), g); }
    const p1 = put(block(.36, .36, .14, std({ map: kilim('#1f6fa6', '#7a1428') }), .065), -.52, .24, -.08, g); p1.rotation.set(-.35, .2, .12); const p2 = put(block(.36, .36, .14, std({ map: fabric('#e5b13a') }), .065), .5, .24, -.08, g); p2.rotation.set(-.35, -.2, -.1);
  }
  return g;
}

/* ---- the pickup ---- */
export function makePickup(B) {
  const g = new THREE.Group(), c = mat.paintCar, zc = (B.z0 + B.z1) / 2, w = B.z1 - B.z0 + .2, L = B.x1 - B.x0, mid = (B.x0 + B.x1) / 2;
  put(slab(L, .1, w - .2, std({ color: '#5d6a6c', metalness: .5, roughness: .5 })), mid, B.y - .05, zc, g); for (let i = 0; i < 12; i++) put(block(L - .1, .012, .05, mat.metal, .005), mid, B.y + .004, B.z0 + .1 + i * (w - .4) / 11, g);
  for (const s of [-1, 1]) { put(block(L, .74, .1, c, .035), mid, .9, zc + s * (w / 2 - .05), g); put(block(L + .02, .05, .13, mat.chrome, .02), mid, 1.27, zc + s * (w / 2 - .05), g); }
  put(block(2.5, .62, w, c, .14), B.x1 + 1.3, .86, zc, g); put(block(1.45, .8, w - .14, c, .2), B.x1 + .76, 1.5, zc, g);
  put(block(1.02, .42, w - .1, mat.glass, .1), B.x1 + .76, 1.6, zc, g); const ws = put(block(.05, .5, w - .4, mat.glass, .02), B.x1 + 1.5, 1.56, zc, g); ws.rotation.z = .16; put(block(.04, .4, w - .5, mat.glass, .02), B.x1 + .02, 1.6, zc, g);
  put(block(.16, .2, w + .06, mat.chrome, .06), B.x1 + 2.6, .56, zc, g); put(block(.06, .24, w - .8, mat.rubber, .02), B.x1 + 2.55, .9, zc, g);
  for (const s of [-1, 1]) { const l = put(cyl(.13, .13, .08, std({ color: '#fff3cf', emissive: '#ffdf9a', emissiveIntensity: .5 })), B.x1 + 2.56, .92, zc + s * (w / 2 - .24), g); l.rotation.z = PI / 2; put(block(.05, .2, .1, std({ color: '#c02a20', emissive: '#7a0d08' }), .02), B.x0 - .01, .9, zc + s * (w / 2 - .05), g);
    put(block(.1, .18, .14, c, .03), B.x1 + 1.35, 1.36, zc + s * (w / 2 + .1), g);
    for (const x of [B.x0 + 1.05, B.x1 + 1.85]) { const t = put(cyl(.42, .42, .26, mat.rubber, 28), x, .42, zc + s * (w / 2 - .06), g); t.rotation.x = PI / 2; const h = put(cyl(.23, .23, .275, mat.metal, 18), x, .42, zc + s * (w / 2 - .06), g); h.rotation.x = PI / 2; } }
  const cols = ['#d6322d', '#f2b51f', '#2f9e4f', '#f5efe3']; for (let i = 0; i < 15; i++) { const z = B.z0 + .1 + i * (w - .4) / 14; put(block(.03, .15, .07, std({ color: cols[i % 4] }), .012), B.x1 + 1.49, 1.79 - .06, z, g); }   // the fringe every proud driver has
  return g;
}

/* ---- people ---- */
const skin = '#d99a6c';
export function makePerson({ shirt, trousers, sash, hair = '#2a1a12', cap, moustache, round = 1, woman }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const S = std({ color: skin, roughness: .6 }), T = std({ map: fabric(trousers) }), C = std({ map: fabric(shirt) }), H = std({ color: hair, roughness: .8 }), shoe = std({ color: '#3a241a', roughness: .5 }), ink = std({ color: '#1a0f0a', roughness: .3 }), eye = std({ color: '#fffdf6', roughness: .25 });
  const seat = put(ball(.235, T), 0, .5, 0, body); seat.scale.set(1.08 * round, .86, 1);
  const chest = put(mesh(new THREE.CapsuleGeometry(.205, .22, 8, 24), C), 0, .82, 0, body); chest.scale.set(1.05 * round, 1, .92 * round);
  const belt = put(mesh(new THREE.TorusGeometry(.2, .062, 10, 28), std({ map: fabric(sash) })), 0, .635, 0, body); belt.rotation.x = PI / 2; belt.scale.set(1.08 * round, .98 * round, 1.35);
  const head = put(new THREE.Group(), 0, 1.24, 0, body); const skull = put(ball(.25, S, 32), 0, .02, 0, head); skull.scale.set(1, 1.04, .97);
  put(ball(.06, S), 0, -.02, .255, head).scale.set(1, .95, 1); for (const s of [-1, 1]) put(ball(.055, S), s * .245, .0, 0, head).scale.set(.55, 1, .8);
  const eyes = [-1, 1].map(s => { const e = put(new THREE.Group(), s * .092, .065, .205, head), w = put(ball(.056, eye, 18), 0, 0, 0, e); w.scale.set(1, 1.15, .7); put(ball(.03, ink, 14), 0, 0, .033, e); put(ball(.009, eye, 8), .011, .013, .061, e); return e; });
  const brows = [-1, 1].map(s => { const b = put(block(.1, .026, .03, H, .012), s * .092, .155, .222, head); b.rotation.z = -s * .08; return b; });
  const mouth = put(ball(.036, std({ color: '#6b1f1a' }), 14), 0, -.115, .222, head); mouth.scale.set(1.2, .4, .4);
  if (moustache) for (const s of [-1, 1]) { const m = put(mesh(new THREE.CapsuleGeometry(.026, .075, 4, 10), H), s * .05, -.075, .248, head); m.rotation.z = PI / 2 - s * .3; }
  if (woman) { const sc = std({ map: fabric('#f1ece0') }), h = put(ball(.29, sc, 28), 0, .05, -.055, head); h.scale.set(1, 1.05, .93); const v = put(ball(.25, sc), 0, -.23, -.07, head); v.scale.set(1.2, .8, .9); }
  else if (cap) { const m = std({ map: fabric(cap) }), top = put(mesh(new THREE.SphereGeometry(.262, 28, 14, 0, PI * 2, 0, PI * .375), m), 0, .05, -.005, head); top.scale.y = .92; const p = put(cyl(.17, .17, .022, m, 28), 0, .165, .185, head); p.scale.set(1, 1, .9); p.rotation.x = -.08; put(mesh(new THREE.SphereGeometry(.253, 24, 12, 0, PI * 2, PI * .3, PI * .3), H), 0, .03, -.035, head).scale.set(1.01, 1, .95); }
  else { put(mesh(new THREE.SphereGeometry(.262, 28, 14, 0, PI * 2, 0, PI * .42), H), 0, .055, -.03, head).rotation.x = -.18; for (let i = 0; i < 6; i++) put(ball(.075, H, 12), (i - 2.5) * .068, .235 - abs(i - 2.5) * .014, .085, head); put(mesh(new THREE.SphereGeometry(.256, 24, 12, 0, PI * 2, PI * .3, PI * .35), H), 0, .03, -.04, head); }
  const limb = (m, r) => { const o = mesh(new THREE.CylinderGeometry(r, r, 1, 12), m); root.add(o); return o; };
  const arms = [-1, 1].map(s => ({ s, up: limb(C, .068), low: limb(S, .05), elbow: root.add(ball(.069, C, 14)) && root.children.at(-1), hand: root.add(ball(.092, S, 18)) && root.children.at(-1) }));
  const legs = [-1, 1].map(s => { const up = limb(T, .1), foot = new THREE.Group(); const sh = put(ball(.1, shoe, 18), 0, .05, .045, foot); sh.scale.set(.85, .6, 1.45); root.add(foot); return { s, up, foot }; });
  const stars = new THREE.Group(), sm = std({ color: '#ffd23c', emissive: '#c98a00' }); for (let i = 0; i < 4; i++) put(mesh(new THREE.OctahedronGeometry(.05), sm, false), cos(i * PI / 2) * .32, 0, sin(i * PI / 2) * .32, stars); root.add(stars); stars.visible = false;
  return { root, body, head, eyes, brows, mouth, arms, legs, stars, chest, seat, walk: 0, look: 0, round, sq: 0, wasAir: false, tip: 0 };
}
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function between(o, p, q) { d.subVectors(q, p); const l = d.length() || .001; o.position.addVectors(p, q).multiplyScalar(.5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(up, d.multiplyScalar(1 / l)); }

/**
 * Moves one person. s: { pos: feet, yaw, vx, vz, vy, ground, stun, strain, hands: [left, right] in world space or null, time, talk }
 */
export function posePerson(m, s, dt) {
  const speed = hypot(s.vx, s.vz), run = min(1, speed / 3), S = sin(s.yaw), C = cos(s.yaw), fwd = s.vx * S + s.vz * C, side = s.vx * C - s.vz * S;
  m.walk += dt * (speed * 3.1 + (speed > .2 ? 2 : 0)) * (fwd < -.2 ? -1 : 1);
  m.root.position.copy(s.pos); m.root.rotation.y = s.yaw;
  if (s.ground && m.wasAir) m.sq = 1; m.wasAir = !s.ground; m.sq = max(0, m.sq - dt * 4);
  m.tip += ((s.stun > .25 ? 1 : 0) - m.tip) * min(1, dt * (s.stun > .25 ? 9 : 6));
  const shake = s.strain > .5 ? sin(s.time * 46) * .012 * s.strain : 0, breathe = sin(s.time * 2.2) * .008, bob = abs(sin(m.walk)) * .05 * run;
  m.root.rotation.x = -m.tip * 1.45; m.root.rotation.order = 'YXZ'; if (m.tip > .02) m.root.position.y += m.tip * .22;
  m.body.position.set(shake, bob - .05 * s.strain, 0); m.body.scale.set(1 + m.sq * .1, 1 - m.sq * .16 + breathe, 1 + m.sq * .1);
  m.body.rotation.set((s.hands ? (fwd < -.3 ? -.12 : .1) - s.strain * .16 : fwd * .035), 0, -side * .03 + sin(m.walk) * .045 * run);
  m.head.rotation.set(s.hands ? -.06 : 0, sin(s.time * .7 + m.round * 9) * .25 * (1 - run), sin(m.walk) * .05 * run);
  const blink = (s.time * .31 + m.round * 3) % 1 > .975, wide = s.stun > 0 || s.vy < -4; for (const e of m.eyes) e.scale.set(1, blink ? .1 : wide ? 1.35 : 1 - s.strain * .35, 1);
  m.brows.forEach((o, i) => { const k = i ? 1 : -1; o.position.y = .155 + (wide ? .05 : -s.strain * .022); o.rotation.z = k * (wide ? .22 : -s.strain * .42 - .06); });
  const open = s.talk > 0 ? .5 + abs(sin(s.time * 17)) * .9 : wide ? 1.5 : s.strain > .5 ? .55 : .3; m.mouth.scale.set(wide ? 1 : 1.25, open, .4);
  m.stars.visible = m.tip > .3; m.stars.position.set(0, 1.62, 0); m.stars.rotation.y = s.time * 5;
  m.legs.forEach((l, i) => {
    const t = m.walk + i * PI, k = s.ground ? run : 0; a.set(l.s * .115 * m.round, .46 + bob, 0);
    b.set(l.s * (.125 + (s.strain > .4 ? .035 : 0)), .1 + max(0, sin(t)) * .15 * k + (s.ground ? 0 : .12 + i * .08), cos(t) * .23 * k + (s.ground ? 0 : (i ? .14 : -.16)));
    l.foot.position.set(b.x, b.y - .1, b.z); l.foot.rotation.set(max(0, sin(t)) * .5 * k, l.s * .18, 0); between(l.up, a, b);
  });
  m.root.updateMatrixWorld();
  m.arms.forEach((r, i) => {
    a.set(r.s * .235 * m.round, .97 + m.body.position.y, 0);
    if (s.hands && m.tip < .2) { b.copy(s.hands[i]); m.root.worldToLocal(b); const l = b.distanceTo(a); if (l > .85) b.sub(a).multiplyScalar(.85 / l).add(a); }
    else if (!s.ground) b.set(r.s * .5, 1.3 + sin(s.time * 24 + i) * .08, .1);
    else if (m.tip > .2) b.set(r.s * .55, 1.0, .1); else { const t = m.walk + (i ? 0 : PI); b.set(r.s * (.33 + run * .03), .6 + run * .1, .06 + cos(t) * .27 * run); }
    r.hand.position.lerp(b, min(1, dt * 22)); const h = r.hand.position; d.copy(h).sub(a); const l = min(.68, d.length()), sag = Math.sqrt(max(0, .1156 - l * l / 4));
    b.copy(a).add(h).multiplyScalar(.5); b.x += r.s * sag * .75; b.y -= sag * .6; r.elbow.position.copy(b); const e = b.clone(), p = a.clone(); between(r.up, p, e); between(r.low, e, h);
  });
}
