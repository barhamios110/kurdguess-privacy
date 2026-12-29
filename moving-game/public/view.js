// Builds the picture of the first house and follows the movers with the camera.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import * as L from './level.js';
import { mat, block, slab, put, rug, cyl, ball, plaster, makeItem, makePickup, makePerson, posePerson } from './art.js';
const { sin, cos, PI, max, min, abs, atan2, hypot, random } = Math;
const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });

/** Where grandma stands and watches. */
export const GRAN = [-1.1, 0, -1.25];
export function createView(canvas, box) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, .5, 220);
  { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42; }
  { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#5fa9d6'); k.addColorStop(.55, '#bfe0e6'); k.addColorStop(1, '#ffe9c4'); g.fillStyle = k; g.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.Fog('#f0dfc0', 45, 130);
  scene.add(new THREE.HemisphereLight('#dff0ff', '#b98f63', .75));
  const sun = new THREE.DirectionalLight('#ffe0b0', 3.1); sun.position.set(-3, 17, 19); sun.target.position.set(4.5, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -10, near: 4, far: 48 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun, sun.target);
  for (const [x, y, z, p] of [[-4.8, 5, .8, 7], [2, 5, .6, 7], [-3, 2.1, .8, 8], [3, 2.1, .9, 8]]) { const l = new THREE.PointLight('#ffc985', p, 7, 1.8); l.position.set(x, y, z); scene.add(l); }

  const H = L.HOUSE, F = L.FLOOR, S = L.STAIR, B = L.BED, still = new THREE.Group(); scene.add(still);
  const add = (o, x, y, z) => put(o, x, y, z, still);
  /* ground */
  add(slab(80, .1, 50, mat.grass, 3), 0, -.07, -4); add(slab(H.x1 - H.x0 + .4, .06, H.z1 - H.z0 + .2, mat.tiles, 1.7), 0, -.03, 0); add(slab(2.4, .06, 9.3, mat.paving, 1.6), 7.85, -.028, 1.4); add(slab(16.6, .06, 2.4, mat.paving, 1.6), -1.6, -.029, 4.6); add(slab(24, .06, 12, mat.asphalt, 4), 21, -.026, 1); add(block(.2, .1, 12, mat.slab, .03), 9.1, -.01, 1);
  for (let i = 0; i < 4; i++) add(slab(1.6, .01, .16, mat.white), 12 + i * 3.4, .006, 5.4);
  /* walls and floors */
  const inside = { stairs: std({ map: plaster('#e9d3a6') }), bed: std({ map: plaster('#7fb0a8') }), up: std({ map: plaster('#e6c08d') }), kitchen: std({ map: plaster('#e2b18f') }) };
  for (const s of L.solids) {
    const w = s.hx * 2, h = s.hy * 2, d = s.hz * 2;
    if (['ground', 'bed', 'bedside', 'cab', 'rail', 'counter', 'wardrobe'].includes(s.kind)) continue;
    if (s.kind === 'floor') { add(slab(w, h, d, mat.slab), s.x, s.y, s.z); const t = add(slab(w, .02, d, mat.planks, 2.2), s.x, F + .002, s.z); t.castShadow = false; continue; }
    if (s.kind === 'cut') { add(block(w, h, d, mat.stone, .02), s.x, s.y, s.z); add(block(w + .02, .06, d + .05, mat.wood, .02), s.x, s.y + s.hy, s.z); continue; }
    if (s.kind === 'inner') { add(slab(w, h, d, inside.up, 2), s.x, s.y, s.z); continue; }
    add(slab(w, h, d, mat.stone, 2.6), s.x, s.y, s.z);
  }
  const panel = (x0, x1, y, h, m) => { const o = add(slab(x1 - x0, h, .02, m, 3), (x0 + x1) / 2, y + h / 2, H.z0 + .012); o.castShadow = false; add(block(x1 - x0, .13, .04, mat.white, .012), (x0 + x1) / 2, y + .065, H.z0 + .035); };
  panel(H.x0, -2.95, F, 2.5, inside.bed); panel(-2.82, H.x1, F, 2.5, inside.up); panel(H.x0, S.x0, 0, F - .2, inside.kitchen); panel(S.x0, H.x1, 0, F - .2, inside.stairs);
  add(slab(.02, 2.5, 5, inside.bed, 3), H.x0 + .012, F + 1.25, 0); add(slab(.02, 2.5, 5, inside.up, 3), H.x1 - .012, F + 1.25, 0); add(slab(.02, 2.78, 5, inside.kitchen, 3), H.x0 + .012, 1.39, 0);
  add(slab(.012, 1.6, 1.8, inside.bed, 3), -2.957, F + .8, .5); add(block(H.x1 - H.x0 + .5, .12, .34, mat.cut, .03), 0, F + 2.55, H.z0 - .08); for (const x of [H.x0 - .08, H.x1 + .08]) add(block(.32, .12, 5.2, mat.cut, .03), x, F + 2.55, 0);
  const frame = (x, z0, z1, y, h) => { for (const z of [z0, z1]) add(block(.24, h, .08, mat.wood, .02), x, y + h / 2, z); add(block(.24, .1, z1 - z0 + .16, mat.wood, .02), x, y + h + .03, (z0 + z1) / 2); };
  frame(H.x1 + .08, -.35, 1.35, 0, 2.25); frame(-2.885, -2.35, -.7, F, 2.05);
  const door = add(block(.06, 2.15, 1.55, std({ color: '#2e6f8e', roughness: .5 }), .02), H.x1 + .95, 1.09, -.42); door.rotation.y = PI / 2; add(ball(.05, mat.chrome, 12), H.x1 + 1.55, 1.05, -.36);
  /* windows, curtains, pictures */
  const shine = std({ color: '#cdeaf5', emissive: '#bfe3f2', emissiveIntensity: .75, roughness: .2 });
  for (const [x, y, c] of [[-4.2, F + 1.05, '#d9853b'], [1.7, F + 1.2, '#b8433a'], [4.9, F + 1.2, '#b8433a'], [-3.3, 1.35, '#4d8a5b'], [5.35, 1.15, '#d9a441']]) {
    add(block(1.1, 1.05, .05, mat.white, .02), x, y + .5, H.z0 + .04); add(block(.94, .89, .03, shine, .01), x, y + .5, H.z0 + .06); add(block(.05, .9, .04, mat.white, .01), x, y + .5, H.z0 + .08); add(block(.94, .045, .04, mat.white, .01), x, y + .5, H.z0 + .08); add(block(1.24, .06, .16, mat.white, .02), x, y - .05, H.z0 + .08);
    const cm = std({ color: c, roughness: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(cyl(.05, .062, 1.22, cm, 10), x + s * (.42 + i * .075), y + .45, H.z0 + .13); const r = add(cyl(.018, .018, 1.5, mat.dark, 8), x, y + 1.08, H.z0 + .13); r.rotation.z = PI / 2;
  }
  for (const [x, y, w, h, c] of [[-1.9, F + 1.25, .5, .62, '#c94f37'], [3.4, F + 1.35, .66, .5, '#3f7fa3'], [-.95, 1.35, .46, .6, '#d6a13a']]) { add(block(w, h, .05, mat.dark, .015), x, y + .2, H.z0 + .04); add(block(w - .1, h - .1, .02, std({ color: '#f2e6cd' }), .005), x, y + .2, H.z0 + .065); const m = add(new THREE.Mesh(new THREE.ConeGeometry(w * .28, h * .42, 3), std({ color: c })), x - .03, y + .14, H.z0 + .076); m.scale.z = .02; add(ball(.045, std({ color: '#f0b429' }), 12), x + w * .22, y + .2 + h * .22, H.z0 + .075).scale.z = .1; }
  /* stairs */
  const n = 14, run = S.x1 - S.x0, wide = S.z1 - S.z0, zc = (S.z0 + S.z1) / 2;
  for (let i = 0; i < n; i++) { const h = F * (n - i - .35) / n, x = S.x0 + (i + .5) * run / n; add(slab(run / n, h - .05, wide - .02, mat.slab, 2), x, (h - .05) / 2, zc); add(block(run / n + .05, .05, wide, mat.planks, .015), x + .015, h - .025, zc); const r = add(block(run / n + .055, .012, .62, i % 2 ? std({ color: '#a3282c', roughness: 1 }) : std({ color: '#8d1f27', roughness: 1 }), .004), x + .017, h + .004, zc); r.castShadow = false; }
  const slope = atan2(F, run), len = hypot(F, run);
  const hand = add(block(len + .1, .075, .1, mat.wood, .035), (S.x0 + S.x1) / 2, F / 2 + .8, S.z1); hand.rotation.z = -slope;
  for (let i = 0; i <= 14; i++) { const x = S.x0 + i * run / 14, y = F * (1 - i / 14); add(cyl(.02, .02, .8, mat.white, 8), x, y + .4, S.z1); }
  add(block(run + .1, .07, .1, mat.wood, .03), (S.x0 + S.x1) / 2, F + .75, S.z1 + .06); for (let i = 0; i <= 18; i++) add(cyl(.018, .018, .74, mat.white, 8), S.x0 + i * run / 18, F + .37, S.z1 + .06);
  add(block(.1, .07, wide, mat.wood, .03), S.x1, F + .75, zc); for (let i = 0; i < 6; i++) add(cyl(.018, .018, .74, mat.white, 8), S.x1, F + .37, S.z0 + .1 + i * wide / 6);
  add(ball(.085, mat.wood, 16), S.x1 + .05, .92, S.z1); add(block(.11, .9, .11, mat.wood, .03), S.x1 + .05, .45, S.z1);
  /* furniture */
  add(block(2.2, .87, .65, std({ color: '#3f7a72', roughness: .5 }), .02), -3.3, .435, -2.17); add(block(2.26, .07, .7, mat.white, .02), -3.3, .92, -2.15); for (let i = 0; i < 4; i++) { add(block(.5, .7, .02, std({ color: '#4b8b82', roughness: .5 }), .01), -4.12 + i * .55, .42, -1.835); add(ball(.022, mat.chrome, 10), -3.94 + i * .55, .62, -1.815); }
  add(cyl(.13, .11, .2, mat.metal, 18), -3.7, 1.07, -2.2); add(cyl(.05, .07, .16, std({ color: '#c23b30', roughness: .3 }), 14), -3.1, 1.04, -2.15); for (const k of [-2.75, -2.55]) add(cyl(.04, .03, .07, mat.glass, 12), k, .99, -2.1);
  add(block(1.28, 1.9, .58, mat.wood, .03), -5.85, F + .95, -2.2); for (const s of [-1, 1]) { add(block(.58, 1.7, .03, mat.dark, .015), -5.85 + s * .31, F + .97, -1.9); add(ball(.028, mat.chrome, 10), -5.85 + s * .06, F + .95, -1.87); }
  add(rug(2.6, 1.6, '#9a1f33', '#17456e'), -4.6, F + .02, 1.1); add(rug(3.2, 1.7, '#17605a', '#8f1d2f'), 1.8, F + .02, .8); add(rug(3.4, 1.8, '#8f1d2f', '#1c3f63'), 1.2, .014, .9); add(rug(1.1, .65, '#c48a2a', '#7a1a28'), 7.4, .014, .5);
  for (const [x, y] of [[-4.8, F + 2.5], [2, F + 2.5]]) { add(cyl(.012, .012, .5, mat.dark, 6), x, y - .1, .4); add(cyl(.09, .24, .2, std({ color: '#e8a93c', emissive: '#ff9a2e', emissiveIntensity: .5, side: 2 }), 22), x, y - .42, .4); }
  /* outside */
  scene.add(makePickup(B)); const R = L.RAMP, ra = atan2(B.y, R.x1 - R.x0), rl = hypot(B.y, R.x1 - R.x0);
  for (let i = 0; i < 3; i++) { const o = add(block(rl + .08, .06, .56, mat.planks, .015), (R.x0 + R.x1) / 2, B.y / 2 - .025, R.z0 + .3 + i * .6); o.rotation.z = ra; }
  const leaf = [std({ color: '#5d8a3a' }), std({ color: '#7a9c3f' }), std({ color: '#c98a35' })];
  const tree = (x, z, s, k) => { add(cyl(.12 * s, .19 * s, 1.8 * s, mat.wood, 10), x, .9 * s, z); for (const [a, b, c, r] of [[0, 2.5, 0, .95], [.65, 2.15, .2, .66], [-.6, 2.2, -.1, .7], [.1, 3.1, -.1, .62]]) add(new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 2), leaf[(k + (a > 0)) % 3]), x + a * s, b * s, z + c * s).castShadow = true; };
  tree(-9.6, -1, 1.15, 0); tree(9.4, -6, 1.3, 1); tree(19, -5, 1.4, 2); tree(-12, 3.4, .9, 1); tree(24, -9, 1.6, 0);
  for (const [x, w, h, c] of [[-13, 7, 6, '#d8b083'], [11.5, 6, 4.6, '#c98d6b'], [18.5, 7, 6.6, '#e0c79b'], [27, 8, 5, '#b9806a'], [-22, 8, 5, '#c79d78']]) {
    const m = std({ map: plaster(c) }); add(slab(w, h, 5, m, 3), x, h / 2, -13); add(block(w + .3, .2, 5.3, mat.slab, .04), x, h, -13); const dk = std({ color: '#4f7f95', roughness: .2 }); for (let i = 0; i < w / 2 - 1; i++) for (let j = 0; j < h / 2.3 - 1; j++) { add(block(.85, 1.05, .1, mat.white, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.5); add(block(.7, .9, .1, dk, .02), x - w / 2 + 1.4 + i * 2, 1.7 + j * 2.4, -10.46); } add(cyl(.45, .45, .9, mat.metal, 16), x + w * .25, h + .6, -13);
  }
  { // mountains
    const g = new THREE.PlaneGeometry(260, 40, 90, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (p.getY(i) + 20) / 40; p.setZ(i, -u * 30 + sin(x * .9 + u * 9) * 1.2); p.setY(i, u * (9 + sin(x * .07) * 3.5 + sin(x * .19 + 1) * 2.6 + sin(x * .53) * 1.3)); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#9aa3ad', roughness: 1, flatShading: true, fog: false })); m.position.set(0, -1, -62); scene.add(m);
  }
  still.updateMatrixWorld(true); still.traverse(o => { o.matrixAutoUpdate = false; });

  const gran = makePerson({ shirt: '#5b3f77', trousers: '#4a3463', sash: '#8d6bb0', hair: '#d9d4cc', round: 1.12, woman: true }); scene.add(gran.root); gran.root.scale.setScalar(.92);
  const looks = [{ shirt: '#c8452f', trousers: '#6d5a45', sash: '#f0d9a8', cap: '#8f2a20', moustache: true, round: 1 }, { shirt: '#2f72b0', trousers: '#55604a', sash: '#e2a72e', round: 1.13 }];
  const people = looks.map(l => { const p = makePerson(l); scene.add(p.root); return p; });
  const things = L.items.map(it => { const g = makeItem(it); scene.add(g); return g; });
  const dust = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#e9dcc6', transparent: true, roughness: 1 })); m.visible = false; m.userData = { t: 9, v: new THREE.Vector3() }; scene.add(m); return m; }); let nd = 0;
  function puff(x, y, z, k = 8) { for (let i = 0; i < k; i++) { const m = dust[nd++ % dust.length], a = random() * 6.3; m.position.set(x, y, z); m.userData.v.set(cos(a) * (1 + random()), .6 + random(), sin(a) * (1 + random())); m.userData.t = 0; m.visible = true; } }
  const goal = new THREE.Mesh(new THREE.PlaneGeometry(B.x1 - B.x0 - .2, B.z1 - B.z0 - .2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: .25, depthWrite: false })); goal.position.set((B.x0 + B.x1) / 2, B.y + .02, (B.z0 + B.z1) / 2); scene.add(goal);

  const eye = new THREE.Vector3(3, 6, 26), look = new THREE.Vector3(4, 2, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), hands = [[0, 1].map(() => new THREE.Vector3()), [0, 1].map(() => new THREE.Vector3())]; let jolt = 0, aspect = 1.7, sharp = min(devicePixelRatio, 1.75), slow = 0;
  function resize() { const w = box.clientWidth, h = box.clientHeight; aspect = w / h; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); camera.aspect = aspect; camera.updateProjectionMatrix(); }
  resize(); new ResizeObserver(resize).observe(box);

  /** st: what main.js blended for this moment. */
  function draw(st, dt) {
    slow = dt > .026 ? slow + dt : max(0, slow - dt); if (slow > 2 && sharp > .7) { sharp *= .8; slow = 0; resize(); }   // a slow computer gets a softer picture, not a slower game
    st.items.forEach((s, i) => { const o = things[i]; o.position.copy(s.pos); o.quaternion.copy(s.q); if (o.doors) { v.set(0, 0, 1).applyQuaternion(s.q); const lean = max(0, -v.y) * 1.9 + s.shake * .5; o.doors.forEach((d, k) => { d.rotation.y += (-min(1.9, max(0, lean - .25) * (k ? 1 : 1.3)) - d.rotation.y) * min(1, dt * 7); }); } });
    st.players.forEach((s, i) => {
      if (s.grip) { const w = s.light ? s.half : .24, c = cos(s.yaw), n = sin(s.yaw); hands[i].forEach((h, k) => { const d = (k ? 1 : -1) * w; h.set(s.grip.x + c * d, s.grip.y - (s.light ? .1 : .12), s.grip.z - n * d); if (s.light) { h.x -= n * .1; h.z -= c * .1; } }); s.hands = hands[i]; }
      posePerson(people[i], s, dt);
    });
    posePerson(gran, { pos: v.set(...GRAN), yaw: st.granYaw, vx: 0, vz: 0, vy: 0, ground: true, stun: 0, strain: 0, time: st.time, talk: st.granTalk, hands: null }, dt);
    for (const m of dust) if (m.visible) { const u = m.userData; u.t += dt * 1.7; m.position.addScaledVector(u.v, dt); u.v.multiplyScalar(1 - dt * 3); m.scale.setScalar(.5 + u.t * 1.6); m.material.opacity = max(0, .7 - u.t * .7); if (u.t > 1) m.visible = false; }
    goal.material.opacity = st.carrying ? .24 + sin(st.time * 5) * .13 : 0;
    const [a, b] = st.players.map(p => p.pos), solo = st.intro, x0 = min(a.x, b.x), x1 = max(a.x, b.x), y0 = min(a.y, b.y), y1 = max(a.y, b.y);
    const wide = solo ? 29 : max(11.5, x1 - x0 + 7.5), tallView = solo ? 9 : max(6.2, y1 - y0 + 5.6), t = Math.tan(PI / 12), dist = max(wide / 2 / (t * aspect), tallView / 2 / t);
    const slope = .2 + .22 * max(0, min(1, (y0 + y1) / 2 / L.FLOOR)); v.set(solo ? 2.2 : (x0 + x1) / 2, solo ? 2.5 : (y0 + y1) / 2 + .9, solo ? 0 : max(-.6, min(1.4, (a.z + b.z) / 2 * .5))); const k = 1 - Math.exp(-dt * 2.6); look.lerp(v, st.cut ? 1 : k);
    v.set(look.x + (solo ? 3 : 0), look.y + dist * (solo ? .3 : slope), look.z + dist * .94); eye.lerp(v, st.cut ? 1 : k); jolt *= Math.exp(-dt * 7);
    camera.position.copy(eye); camera.position.y += sin(st.time * 70) * jolt; camera.position.x += sin(st.time * 57) * jolt; camera.lookAt(look); renderer.render(scene, camera);
  }
  const screen = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
  return { draw, puff, screen, shake: k => { jolt = max(jolt, min(.14, k)); }, info: () => renderer.info.render, renderer };
}
