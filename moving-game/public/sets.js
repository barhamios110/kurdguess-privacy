// The places: the customer's house, the road, and our workshop.
import * as THREE from './vendor/three.module.min.js';
import { FLOOR as F, HOUSE as H, STAIR as S, RAMP as R, BED as B, SHOP as G, house } from './level.js';
import { HALF } from './drive.js';
import { mat, block, slab, put, rug, cyl, ball, plaster, std, mesh, makePickup, makeSheep, makeCar, stoneMap } from './art.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math;
const freeze = g => { g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; }); return g; };
const leaf = ['#5d8a3a', '#7a9c3f', '#c98a35'].map(c => std({ color: c })), windowDark = std({ color: '#4f7f95', roughness: .2 });
const shine = std({ color: '#cdeaf5', emissive: '#bfe3f2', emissiveIntensity: .75, roughness: .2 }), lampOn = std({ color: '#e8a93c', emissive: '#ff9a2e', emissiveIntensity: .5, side: 2 });

function tree(add, x, z, s, k) { add(cyl(.12 * s, .19 * s, 1.8 * s, mat.wood, 10), x, .9 * s, z); for (const [a, b, c, r] of [[0, 2.5, 0, .95], [.65, 2.15, .2, .66], [-.6, 2.2, -.1, .7], [.1, 3.1, -.1, .62]]) add(mesh(new THREE.IcosahedronGeometry(r * s, 2), leaf[(k + (a > 0)) % 3]), x + a * s, b * s, z + c * s); }
function town(add) {
  for (const [x, w, h, c] of [[-13, 7, 6, '#d8b083'], [11.5, 6, 4.6, '#c98d6b'], [18.5, 7, 6.6, '#e0c79b'], [27, 8, 5, '#b9806a'], [-22, 8, 5, '#c79d78']]) {
    add(slab(w, h, 5, std({ map: plaster(c) }), 3), x, h / 2, -13); add(block(w + .3, .2, 5.3, mat.slab, .04), x, h, -13); for (let i = 0; i < w / 2 - 1; i++) for (let j = 0; j < h / 2.3 - 1; j++) { add(block(.85, 1.05, .1, mat.white, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.5); add(block(.7, .9, .1, windowDark, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.46); } add(cyl(.45, .45, .9, mat.metal, 16), x + w * .25, h + .6, -13);
  }
}
export function mountains(wide = 260) {
  const g = new THREE.PlaneGeometry(wide, 40, 90, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (p.getY(i) + 20) / 40; p.setZ(i, -u * 30 + sin(x * .9 + u * 9) * 1.2); p.setY(i, u * (9 + sin(x * .07) * 3.5 + sin(x * .19 + 1) * 2.6 + sin(x * .53) * 1.3)); } g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#9aa3ad', roughness: 1, flatShading: true, fog: false }));
}
function outside(add) {
  add(slab(80, .1, 50, mat.grass, 3), 0, -.07, -4); add(slab(2.4, .06, 9.3, mat.paving, 1.6), 7.85, -.028, 1.4); add(slab(16.6, .06, 2.4, mat.paving, 1.6), -1.6, -.029, 4.6); add(slab(24, .06, 12, mat.asphalt, 4), 21, -.026, 1); add(block(.2, .1, 12, mat.slab, .03), 9.1, -.01, 1);
  for (let i = 0; i < 4; i++) add(slab(1.6, .01, .16, mat.white), 12 + i * 3.4, .006, 5.4);
  add(makePickup(B), 0, 0, 0); const ra = atan2(B.y, R.x1 - R.x0), rl = hypot(B.y, R.x1 - R.x0); for (let i = 0; i < 3; i++) { const o = add(block(rl + .08, .06, .56, mat.planks, .015), (R.x0 + R.x1) / 2, B.y / 2 - .025, R.z0 + .3 + i * .6); o.rotation.z = ra; }
  tree(add, 9.4, -6, 1.3, 1); tree(add, 19, -5, 1.4, 2); tree(add, 24, -9, 1.6, 0);
}
const group = () => { const g = new THREE.Group(); return [g, (o, x, y, z) => put(o, x, y, z, g)]; };

export function buildHouse(job) {
  const [still, add] = group(), L = house(job), [c0, c1, c2, c3] = job.walls, [k0, k1, k2] = job.curtains; outside(add); town(add);
  const stone = std({ map: stoneMap, bumpMap: stoneMap, bumpScale: 1.2, color: job.stone }), inside = { bed: std({ map: plaster(c0) }), up: std({ map: plaster(c1) }), kitchen: std({ map: plaster(c2) }), stairs: std({ map: plaster(c3) }) };
  add(slab(H.x1 - H.x0 + .4, .06, H.z1 - H.z0 + .2, mat.tiles, 1.7), 0, -.03, 0);
  for (const s of L.solids) {
    const w = s.hx * 2, h = s.hy * 2, d = s.hz * 2; if (['ground', 'bed', 'bedside', 'cab', 'rail', 'counter', 'wardrobe'].includes(s.kind)) continue;
    if (s.kind === 'floor') { add(slab(w, h, d, mat.slab), s.x, s.y, s.z); const t = add(slab(w, .02, d, mat.planks, 2.2), s.x, F + .002, s.z); t.castShadow = false; }
    else if (s.kind === 'cut') { add(block(w, h, d, stone, .02), s.x, s.y, s.z); add(block(w + .02, .06, d + .05, mat.wood, .02), s.x, s.y + s.hy, s.z); }
    else add(slab(w, h, d, s.kind === 'inner' ? inside.up : stone, s.kind === 'inner' ? 2 : 2.6), s.x, s.y, s.z);
  }
  const panel = (x0, x1, y, h, m) => { const o = add(slab(x1 - x0, h, .02, m, 3), (x0 + x1) / 2, y + h / 2, H.z0 + .012); o.castShadow = false; add(block(x1 - x0, .13, .04, mat.white, .012), (x0 + x1) / 2, y + .065, H.z0 + .035); };
  panel(H.x0, -2.95, F, 2.5, inside.bed); panel(-2.82, H.x1, F, 2.5, inside.up); panel(H.x0, S.x0, 0, F - .2, inside.kitchen); panel(S.x0, H.x1, 0, F - .2, inside.stairs);
  add(slab(.02, 2.5, 5, inside.bed, 3), H.x0 + .012, F + 1.25, 0); add(slab(.02, 2.5, 5, inside.up, 3), H.x1 - .012, F + 1.25, 0); add(slab(.02, 2.78, 5, inside.kitchen, 3), H.x0 + .012, 1.39, 0);
  add(slab(.012, 1.6, 1.8, inside.bed, 3), -2.957, F + .8, .5); add(block(H.x1 - H.x0 + .5, .12, .34, mat.cut, .03), 0, F + 2.55, H.z0 - .08); for (const x of [H.x0 - .08, H.x1 + .08]) add(block(.32, .12, 5.2, mat.cut, .03), x, F + 2.55, 0);
  const frame = (x, z0, z1, y, h) => { for (const z of [z0, z1]) add(block(.24, h, .08, mat.wood, .02), x, y + h / 2, z); add(block(.24, .1, z1 - z0 + .16, mat.wood, .02), x, y + h + .03, (z0 + z1) / 2); };
  frame(H.x1 + .08, -.35, 1.35, 0, 2.25); frame(-2.885, -2.35, -.7, F, 2.05);
  const door = add(block(.06, 2.15, 1.55, std({ color: k2, roughness: .5 }), .02), H.x1 + .95, 1.09, -.42); door.rotation.y = PI / 2; add(ball(.05, mat.chrome, 12), H.x1 + 1.55, 1.05, -.36);
  for (const [x, y, c] of [[-4.2, F + 1.05, k0], [1.7, F + 1.2, k1], [4.9, F + 1.2, k1], [-3.3, 1.35, k2], [5.35, 1.15, k0]]) {
    add(block(1.1, 1.05, .05, mat.white, .02), x, y + .5, H.z0 + .04); add(block(.94, .89, .03, shine, .01), x, y + .5, H.z0 + .06); add(block(.05, .9, .04, mat.white, .01), x, y + .5, H.z0 + .08); add(block(.94, .045, .04, mat.white, .01), x, y + .5, H.z0 + .08); add(block(1.24, .06, .16, mat.white, .02), x, y - .05, H.z0 + .08);
    const cm = std({ color: c, roughness: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(cyl(.05, .062, 1.22, cm, 10), x + s * (.42 + i * .075), y + .45, H.z0 + .13); const r = add(cyl(.018, .018, 1.5, mat.dark, 8), x, y + 1.08, H.z0 + .13); r.rotation.z = PI / 2;
  }
  for (const [x, y, w, h, c] of [[-1.9, F + 1.25, .5, .62, k1], [3.4, F + 1.35, .66, .5, k0], [-.95, 1.35, .46, .6, k2]]) { add(block(w, h, .05, mat.dark, .015), x, y + .2, H.z0 + .04); add(block(w - .1, h - .1, .02, std({ color: '#f2e6cd' }), .005), x, y + .2, H.z0 + .065); const m = add(mesh(new THREE.ConeGeometry(w * .28, h * .42, 3), std({ color: c }), false), x - .03, y + .14, H.z0 + .076); m.scale.z = .02; add(ball(.045, std({ color: '#f0b429' }), 12), x + w * .22, y + .2 + h * .22, H.z0 + .075).scale.z = .1; }
  const n = 14, run = S.x1 - S.x0, wide = S.z1 - S.z0, zc = (S.z0 + S.z1) / 2, red = [std({ color: '#a3282c', roughness: 1 }), std({ color: '#8d1f27', roughness: 1 })];
  for (let i = 0; i < n; i++) { const h = F * (n - i - .35) / n, x = S.x0 + (i + .5) * run / n; add(slab(run / n, h - .05, wide - .02, mat.slab, 2), x, (h - .05) / 2, zc); add(block(run / n + .05, .05, wide, mat.planks, .015), x + .015, h - .025, zc); const r = add(block(run / n + .055, .012, .62, red[i % 2], .004), x + .017, h + .004, zc); r.castShadow = false; }
  const slope = atan2(F, run), len = hypot(F, run), hand = add(block(len + .1, .075, .1, mat.wood, .035), (S.x0 + S.x1) / 2, F / 2 + .8, S.z1); hand.rotation.z = -slope;
  for (let i = 0; i <= 14; i++) { const x = S.x0 + i * run / 14, y = F * (1 - i / 14); add(cyl(.02, .02, .8, mat.white, 8), x, y + .4, S.z1); }
  add(block(run + .1, .07, .1, mat.wood, .03), (S.x0 + S.x1) / 2, F + .75, S.z1 + .06); for (let i = 0; i <= 18; i++) add(cyl(.018, .018, .74, mat.white, 8), S.x0 + i * run / 18, F + .37, S.z1 + .06);
  add(block(.1, .07, wide, mat.wood, .03), S.x1, F + .75, zc); for (let i = 0; i < 6; i++) add(cyl(.018, .018, .74, mat.white, 8), S.x1, F + .37, S.z0 + .1 + i * wide / 6); add(ball(.085, mat.wood, 16), S.x1 + .05, .92, S.z1); add(block(.11, .9, .11, mat.wood, .03), S.x1 + .05, .45, S.z1);
  const cup = new THREE.Color(k2), kit = std({ color: cup.clone().multiplyScalar(.85), roughness: .5 }), kit2 = std({ color: cup, roughness: .5 });
  add(block(2.2, .87, .65, kit, .02), -3.3, .435, -2.17); add(block(2.26, .07, .7, mat.white, .02), -3.3, .92, -2.15); for (let i = 0; i < 4; i++) { add(block(.5, .7, .02, kit2, .01), -4.12 + i * .55, .42, -1.835); add(ball(.022, mat.chrome, 10), -3.94 + i * .55, .62, -1.815); }
  add(cyl(.13, .11, .2, mat.metal, 18), -3.7, 1.07, -2.2); add(cyl(.05, .07, .16, std({ color: '#c23b30', roughness: .3 }), 14), -3.1, 1.04, -2.15); for (const k of [-2.75, -2.55]) add(cyl(.04, .03, .07, mat.glass, 12), k, .99, -2.1);
  add(block(1.28, 1.9, .58, mat.wood, .03), -5.85, F + .95, -2.2); for (const s of [-1, 1]) { add(block(.58, 1.7, .03, mat.dark, .015), -5.85 + s * .31, F + .97, -1.9); add(ball(.028, mat.chrome, 10), -5.85 + s * .06, F + .95, -1.87); }
  add(rug(2.6, 1.6, '#9a1f33', '#17456e'), -4.6, F + .02, 1.1); add(rug(3.2, 1.7, k2, k1), 1.8, F + .02, .8); add(rug(3.4, 1.8, k1, '#1c3f63'), 1.2, .014, .9); add(rug(1.1, .65, '#c48a2a', '#7a1a28'), 7.4, .014, .5);
  for (const [x, y] of [[-4.8, F + 2.5], [2, F + 2.5]]) { add(cyl(.012, .012, .5, mat.dark, 6), x, y - .1, .4); add(cyl(.09, .24, .2, lampOn, 22), x, y - .42, .4); }
  tree(add, -9.6, -1, 1.15, 0); tree(add, -12, 3.4, .9, 1); add(mountains(), 0, -1, -62); return freeze(still);
}

export function buildShop() {
  const [still, add] = group(), w = G.x1 - G.x0, d = G.z1 - G.z0, xc = (G.x0 + G.x1) / 2, zc = (G.z0 + G.z1) / 2; outside(add); town(add); add(mountains(), 0, -1, -62);
  add(slab(w, .06, d, std({ color: '#b9ada0', map: plaster('#cfc4b4'), roughness: .6 }), 3), xc, -.02, zc); const wall = std({ map: plaster('#c8874f') }), low = std({ map: plaster('#2f6d7a') });
  add(slab(w + .3, 4.6, .16, mat.stone, 2.6), xc, 2.3, G.z0 - .1); const p = add(slab(w, 3.3, .02, wall, 3), xc, 2.95, G.z0 + .012); p.castShadow = false; add(slab(w, 1.3, .02, low, 3), xc, .65, G.z0 + .014); add(slab(.16, 4.6, d, mat.stone, 2.6), G.x0 - .08, 2.3, zc); add(slab(.02, 3.3, d, wall, 3), G.x0 + .012, 2.95, zc); add(slab(.02, 1.3, d, low, 3), G.x0 + .014, .65, zc);
  add(block(w + .5, .16, .4, mat.cut, .03), xc, 4.66, G.z0 - .08); add(block(.4, .16, d + .2, mat.cut, .03), G.x0 - .08, 4.66, zc); for (const z of [G.z0 + .1, G.z1]) add(block(.28, 4.5, .28, mat.wood, .03), G.x1, 2.25, z); add(block(.28, .3, d + .3, mat.wood, .03), G.x1, 4.5, zc); for (let i = 0; i < 4; i++) add(block(.14, .2, d, mat.wood, .03), G.x0 + 1.9 + i * 3.8, 4.5, zc);
  const stripe = std({ color: '#f2b51f' }); for (const [x, z, a, b] of [[-1.7, 2.9, 12, .12], [-1.7, -2.9, 12, .12], [-7.7, 0, .12, 5.8], [4.3, 0, .12, 5.8]]) { const o = add(slab(a, .012, b, stripe), x, .016, z); o.castShadow = false; }
  /* workbench and tools */
  add(block(10, .1, .8, mat.planks, .02), -2.4, .87, G.z0 + .4); for (let i = 0; i < 6; i++) add(block(.12, .84, .12, mat.wood, .02), -7.2 + i * 1.92, .42, G.z0 + .7); add(block(4.4, 1.35, .05, std({ color: '#e7d3a7' }), .02), -4.6, 2.15, G.z0 + .05);
  const tool = (x, c, k) => { add(cyl(.03, .035, .5, std({ color: c, roughness: .5 }), 10), x, 1.95, G.z0 + .13); if (k === 0) add(block(.3, .11, .11, mat.metal, .02), x, 2.24, G.z0 + .13); else if (k === 1) { const o = add(mesh(new THREE.TorusGeometry(.08, .03, 8, 18, 5), mat.metal), x, 2.28, G.z0 + .13); o.rotation.z = 2; } else add(block(.16, .42, .02, mat.metal, .004), x, 2.4, G.z0 + .13); };
  [[-6.4, '#b8382e', 0], [-5.8, '#2f62a0', 1], [-5.2, '#e0a52e', 2], [-4.6, '#b8382e', 1], [-4, '#3f7f52', 0], [-3.4, '#2f62a0', 2], [-2.8, '#e0a52e', 1]].forEach(a => tool(...a));
  for (const [x, c] of [[-.6, '#c8452f'], [-.1, '#2f8f97'], [.4, '#e0a52e'], [.9, '#7a9c3f']]) { add(cyl(.17, .17, .34, std({ color: c, roughness: .35 }), 20), x, 1.1, G.z0 + .4); add(cyl(.18, .18, .03, mat.chrome, 20), x, 1.28, G.z0 + .4); } const tb = add(block(.8, .34, .4, std({ color: '#b8382e', roughness: .3 }), .04), -2, 1.1, G.z0 + .42); add(block(.3, .05, .05, mat.chrome, .02), -2, 1.32, G.z0 + .42);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff1d0'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#c8452f'; g.lineWidth = 16; g.strokeRect(14, 14, 996, 228); g.textAlign = 'center'; g.fillStyle = '#c8452f'; g.font = '900 120px Vazirmatn'; g.fillText('وەرە وەرە', 512, 138); g.fillStyle = '#2a6aa6'; g.font = '700 50px Vazirmatn'; g.fillText('گواستنەوە و چاککردنەوە', 512, 210); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    add(block(5, 1.36, .12, mat.wood, .04), 2.4, 3.1, G.z0 + .08); const o = add(new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), std({ map: t })), 2.4, 3.1, G.z0 + .15); o.receiveShadow = true; }
  /* a corner for tea */
  add(rug(2, 1.5, '#8f1d2f', '#1c3f63'), 5.6, .02, -2.6); add(block(1.7, .3, .6, std({ color: '#b8382e', roughness: 1 }), .12), 5.6, .2, -3.4); for (const s of [-.55, .55]) add(block(.5, .4, .2, std({ color: '#e0a52e', roughness: 1 }), .1), 5.6 + s, .5, -3.6); add(cyl(.28, .24, .06, mat.metal, 24), 5.6, .3, -2.5); add(cyl(.09, .12, .2, mat.metal, 16), 5.55, .43, -2.55); for (const s of [0, 1]) add(cyl(.035, .028, .08, mat.glass, 12), 5.75, .37, -2.4 - s * .16);
  for (const x of [-5, 0, 4.4]) { add(cyl(.012, .012, .7, mat.dark, 6), x, 4.1, .2); add(cyl(.1, .34, .24, lampOn, 24), x, 3.7, .2); }
  tree(add, -10.5, 1, 1.1, 0); return freeze(still);
}

/** The road for one drive. Returns the picture and the things on it that move. */
export function buildRoad(road) {
  const [still, add] = group(), { pts, at } = road, all = new THREE.Group(), rnd = (s => () => ((s = s * 16807 % 2147483647) / 2147483647))(4711);
  const ribbon = (o0, o1, y, m, from = 0, to = pts.length * 2 - 4, tile = 6) => {
    const pos = [], uv = [], idx = []; let n = 0; for (let s = from; s <= to; s += 2) { const a = at(s, o0), b = at(s, o1); pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(o0 / tile, s / tile, o1 / tile, s / tile); if (n) idx.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; still.add(o); return o;
  };
  const dirt = std({ color: '#c3a273', roughness: 1 }); ribbon(-HALF - 1.6, HALF + 1.6, .015, dirt); ribbon(-HALF, HALF, .03, mat.asphalt); for (const s of [-1, 1]) ribbon(s * (HALF - .28) - .07, s * (HALF - .28) + .07, .04, mat.white); const last = pts.length * 2 - 6; for (let s = 0; s < last; s += 8) ribbon(-.07, .07, .04, mat.white, s, s + 2);
  const lots = (geo, m, list, shadow = true) => { const o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); list.forEach((l, i) => { M.compose(new THREE.Vector3(l.x, l.y, l.z), Q.setFromAxisAngle(U, l.a || 0), new THREE.Vector3(...(l.s?.length ? l.s : [l.s, l.s, l.s]))); o.setMatrixAt(i, M); if (l.c) o.setColorAt(i, new THREE.Color(l.c)); }); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; all.add(o); };
  const free = (p, r) => pts.every(q => hypot(q.x - p.x, q.z - p.z) > r), trunks = [], crowns = [], walls = [], roofs = [], wins = [], stones = [], posts = [], bales = [], fields = [];
  for (let s = -10; s < last + 20; s += 5) for (const side of [-1, 1]) {
    if (rnd() < .5) { const p = at(max(0, s), side * (10.5 + rnd() * 16)), k = .8 + rnd() * .7; if (free(p, 9)) { trunks.push({ x: p.x, y: .9 * k, z: p.z, s: k }); const c = ['#5d8a3a', '#7a9c3f', '#6c9440', '#c98a35'][rnd() * 4 | 0]; for (const [a, b, d, r] of [[0, 2.5, 0, .95], [.6, 2.1, .2, .66], [-.55, 2.2, -.1, .7]]) crowns.push({ x: p.x + a * k, y: b * k, z: p.z + d * k, s: r * k, c }); } }
    if (s % 10 === 0) { const p = at(max(0, s), side * 8.9); posts.push({ x: p.x, y: .35, z: p.z, s: 1 }); }
    if (rnd() < .35) { const p = at(max(0, s), side * (6.6 + rnd() * 2)), k = .14 + rnd() * .25; stones.push({ x: p.x, y: k * .4, z: p.z, s: [k * 1.4, k, k], a: rnd() * 6 }); }
    if (rnd() < .14) { const p = at(max(0, s), side * (17 + rnd() * 9)); if (free(p, 13)) { const w = 5 + rnd() * 3, h = rnd() < .5 ? 3 : 5.6, a = p.a; walls.push({ x: p.x, y: h / 2, z: p.z, s: [w, h, 5], a, c: ['#d8b083', '#c98d6b', '#e0c79b', '#b9806a', '#9fb7b0'][rnd() * 5 | 0] }); roofs.push({ x: p.x, y: h + .08, z: p.z, s: [w + .4, .22, 5.4], a }); for (let i = -1; i < 2; i++) for (let j = 0; j < h / 2.8 - .5; j++) for (const f of [-1, 1]) { const lx = i * w * .3, lz = f * 2.52; wins.push({ x: p.x + cos(a) * lx + sin(a) * lz, y: 1.6 + j * 2.5, z: p.z - sin(a) * lx + cos(a) * lz, s: [.9, 1, .08], a }); } } }
    else if (rnd() < .1) { const p = at(max(0, s), side * (15 + rnd() * 8)); if (free(p, 11)) fields.push({ x: p.x, y: .02, z: p.z, s: [13, .04, 9], a: p.a, c: rnd() < .5 ? '#d9b455' : '#b99a5e' }); if (rnd() < .6) bales.push({ x: p.x, y: .5, z: p.z, s: 1, a: rnd() * 3 }); }
  }
  const one = new THREE.BoxGeometry(1, 1, 1), white = std({ color: '#ffffff' }); lots(new THREE.CylinderGeometry(.12, .19, 1.8, 8), mat.wood, trunks); lots(new THREE.IcosahedronGeometry(1, 2), std({ color: '#ffffff' }), crowns); lots(one, std({ map: plaster('#f4eee2') }), walls); lots(one, mat.slab, roofs); lots(one, windowDark, wins, false); lots(new THREE.IcosahedronGeometry(1, 1), std({ color: '#b3a797', flatShading: true }), stones); lots(new THREE.BoxGeometry(.12, .7, .12), white, posts, false); lots(new THREE.CylinderGeometry(.55, .55, 1, 18), std({ color: '#d8b45a', roughness: 1 }), bales); lots(one, white, fields, false);
  /* the workshop gate at the end */
  const e = at(road.length + 14), gate = put(new THREE.Group(), e.x, 0, e.z, still); gate.rotation.y = e.a; for (const s of [-1, 1]) { put(block(.4, 5, .4, mat.cut, .04), 0, 2.5, s * 5.4, gate); for (const k of [0, 1, 2]) put(block(.42, .3, .42, k % 2 ? mat.white : std({ color: '#2f9e4f' }), .03), 0, .7 + k * 1.4, s * 5.4, gate); }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#c8452f'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#fff1d0'; g.textAlign = 'center'; g.font = '900 120px Vazirmatn'; g.fillText('وەرە وەرە', 512, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; put(block(.3, 1.8, 11.2, mat.wood, .05), 0, 4.9, 0, gate); const o = put(new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5), std({ map: t })), -.17, 4.9, 0, gate); o.rotation.y = -PI / 2; }
  /* what is on the road */
  const holeM = std({ color: '#3a3632', roughness: 1 }), holeE = std({ color: '#8a7a66', roughness: 1 }), yellow = std({ color: '#f2b51f' }), movers = road.things.map(o => {
    const p = at(o.s, o.off); let g;
    if (o.kind === 'hole') { g = new THREE.Group(); const a = mesh(new THREE.CircleGeometry(1.02, 11).rotateX(-PI / 2), holeE, false), b = mesh(new THREE.CircleGeometry(.8, 9).rotateX(-PI / 2), holeM, false); a.position.y = .045; b.position.y = .055; g.add(a, b); }
    else if (o.kind === 'bump') { g = new THREE.Group(); for (let i = 0; i < 9; i++) { const k = put(cyl(.5, .5, HALF * 2 / 9, i % 2 ? yellow : mat.rubber, 20), 0, -.34, -HALF + (i + .5) * HALF * 2 / 9, g); k.rotation.x = PI / 2; } }
    else g = o.kind === 'sheep' ? makeSheep() : makeCar(o.hue); g.position.set(p.x, 0, p.z); g.rotation.y = p.a + (o.kind === 'oncoming' ? PI : 0); all.add(g); return g;
  });
  freeze(still); all.add(still); return { group: all, movers };
}
