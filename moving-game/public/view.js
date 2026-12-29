// The camera, the light and everything that moves. The places themselves are built in sets.js.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { FLOOR, BED as B, PLANS } from './level.js';
import { PIVOT } from './drive.js';
import { ENVS, groundOf, buildHouse, buildShop, buildRoad, mountains } from './sets.js';
import { mat, std, cyl, slab, block, put, between, makeItem, makePickup, makePerson, posePerson } from './art.js';
const { sin, cos, PI, max, min, abs, random } = Math;

const LIGHTS = { shop: [[-5, 3.2, .4, 12], [0, 3.2, .4, 12], [4.4, 3.2, .4, 12], [5.6, 1.6, -2.6, 4]], road: [] };
export function createView(canvas, box) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, .5, 420);
  { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; }
  const skies = {}, sky = ([a, b, c]) => skies[a + b] ??= (() => { const e = document.createElement('canvas'); e.width = 512; e.height = 512; const g = e.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 512); k.addColorStop(0, a); k.addColorStop(.55, b); k.addColorStop(1, c); g.fillStyle = k; g.fillRect(0, 0, 512, 512); if (a < '#1') { g.fillStyle = '#fff'; for (let i = 0; i < 120; i++) { g.globalAlpha = .3 + random() * .7; g.fillRect(random() * 512, random() * 260, 1.6, 1.6); } g.globalAlpha = 1; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(400, 60, 17, 0, 7); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(393, 55, 15, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  scene.fog = new THREE.Fog('#f0dfc0', 45, 130); const hemi = new THREE.HemisphereLight('#dff0ff', '#b98f63', .75); scene.add(hemi);
  const beam = new THREE.SpotLight('#ffe2a6', 0, 46, .5, .6, 1.1); scene.add(beam, beam.target);
  const flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffffff', size: .13, transparent: true, opacity: .9, depthWrite: false })); { const p = new Float32Array(2100); for (let i = 0; i < 700; i++) { p[i * 3] = random() * 44 - 22; p[i * 3 + 1] = random() * 18; p[i * 3 + 2] = random() * 30 - 15; } flakes.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); flakes.frustumCulled = false; scene.add(flakes); }
  function weather(name) { const e = ENVS[name]; scene.background = sky(e.sky); scene.fog.color.set(e.fog); sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2]; scene.environmentIntensity = e.ibl; flakes.visible = !!e.snow; return e; }
  const sun = new THREE.DirectionalLight('#ffe0b0', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -12, near: 4, far: 56 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffc985', 0, 7, 1.8); scene.add(l); return l; });
  const shineOn = (x, z, dx = -7.5, dz = 19) => { sun.position.set(x + dx, 17, z + dz); sun.target.position.set(x, 0, z); }; shineOn(4.5, 0);

  /* people */
  const looks = [{ shirt: '#c8452f', trousers: '#6d5a45', sash: '#f0d9a8', cap: '#8f2a20', moustache: true, round: 1 }, { shirt: '#2f72b0', trousers: '#55604a', sash: '#e2a72e', round: 1.13 }];
  const people = looks.map(l => { const p = makePerson(l); scene.add(p.root); return p; }), guests = {}; let guest = null;
  const dust = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#e9dcc6', transparent: true, roughness: 1 })); m.visible = false; m.userData = { t: 9, v: new THREE.Vector3(), k: 1 }; scene.add(m); return m; }); let nd = 0;
  function puff(x, y, z, k = 8, size = 1) { for (let i = 0; i < k; i++) { const m = dust[nd++ % dust.length], a = random() * 6.3; m.position.set(x, y, z); m.userData.v.set(cos(a) * (1 + random()), .6 + random(), sin(a) * (1 + random())); m.userData.t = 0; m.userData.k = size; m.visible = true; } }
  function moveDust(dt) { for (const m of dust) if (m.visible) { const u = m.userData; u.t += dt * 1.7; m.position.addScaledVector(u.v, dt); u.v.multiplyScalar(max(0, 1 - dt * 3)); m.scale.setScalar((.5 + u.t * 1.6) * u.k); m.material.opacity = max(0, .7 - u.t * .7); if (u.t > 1) m.visible = false; } }
  const goal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: .25, depthWrite: false })); scene.add(goal);
  const hammers = [0, 1].map(() => { const g = new THREE.Group(); put(cyl(.022, .026, .34, mat.wood, 10), 0, .1, 0, g); put(block(.2, .09, .09, mat.metal, .02), 0, .28, 0, g); scene.add(g); return g; });

  /* the truck on the road, with the man in the roof hatch and his ropes */
  const truck = new THREE.Group(), hull = put(makePickup(B), -PIVOT[0], 0, -PIVOT[2], null); truck.add(hull); scene.add(truck);
  const hatch = put(block(.95, .06, .9, mat.rubber, .02), B.x1 + .75, 1.91, PIVOT[2], hull); hatch.castShadow = false; const ropes = [0, 1].map(() => { const o = cyl(.022, .022, 1, mat.tape, 8); scene.add(o); return o; });
  const meadow = slab(1100, .1, 900, mat.grass, 5); meadow.position.y = -.05; meadow.castShadow = false; const far = new THREE.Group(); let ridge; for (const [x, z, r] of [[210, 0, -PI / 2], [60, -210, 0], [60, 210, PI]]) { const m = mountains(460); if (ridge) m.material = ridge; ridge = m.material; m.position.set(x, -1, z); m.rotation.y = r; m.scale.y = 1.7; far.add(m); } scene.add(meadow, far);

  let guestAt = [0, 0, 0], plan = PLANS.house, env = 'town', place = null, set = null, movers = [], things = [], road = null; const built = new Map();
  /** Keeps the last few buildings and frees the rest. */
  function keep(key, make) { let s = built.get(key); if (s) built.delete(key); else s = make(); built.set(key, s); if (built.size > 4) { const [k, old] = built.entries().next().value; built.delete(k); toss(old); } return s; }
  function toss(g) { g.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  /** what: 'house' with a job, 'shop', or 'road' with a drive. */
  function show(what, { job, drive, items }) {
    if (set) scene.remove(set); if (place === 'road') toss(set); env = what === 'shop' ? 'town' : job.env || 'town'; plan = what === 'house' ? PLANS[job.plan || 'house'] : { top: 0, x0: -8 }; const E = weather(env), night = env === 'night';
    place = what; road = drive?.road; movers = [];
    if (what === 'road') { const r = buildRoad(drive.road, env); meadow.material = groundOf(env); ridge.color.set(E.hill); set = r.group; movers = r.movers; const m = road.pts[road.pts.length >> 1]; meadow.position.x = m.x; meadow.position.z = m.z; }
    else set = keep(what + (job?.id ?? ''), () => what === 'house' ? buildHouse(job) : buildShop());
    scene.add(set); for (const t of things) { scene.remove(t); } things = items.map(it => { const g = makeItem(it); scene.add(g); return g; });
    if (guest) guest.root.visible = false; guest = null; if (what === 'house') { guestAt = plan.guest; guest = guests[job.id] ??= (() => { const p = makePerson(job.person); scene.add(p.root); p.root.scale.setScalar(.92); if (job.person.ghost) p.root.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = .72; } }); return p; })(); guest.root.visible = true; }
    lamps.forEach((l, i) => { const p = (what === 'house' ? plan.lights : LIGHTS[what])[i]; l.intensity = p ? p[3] * E.lamp : 0; l.distance = plan.x0 < -8.5 ? 9 : 7; if (p) l.position.set(p[0], p[1], p[2]); });
    const onRoad = what === 'road'; beam.intensity = night ? 420 : 0; if (night && !onRoad) { beam.position.set(17.6, 1, .5); beam.target.position.set(27, 0, .5); beam.target.updateMatrixWorld(); } truck.visible = meadow.visible = far.visible = onRoad; ropes.forEach(r => { r.visible = onRoad; }); people[0].root.visible = !onRoad; goal.visible = !onRoad; hammers.forEach(h => { h.visible = false; });
    const g = what === 'shop' ? [-1.7, .02, 0, 11.8, 5.6] : [(B.x0 + B.x1) / 2, B.y + .02, (B.z0 + B.z1) / 2, B.x1 - B.x0 - .2, B.z1 - B.z0 - .2]; goal.position.set(g[0], g[1], g[2]); goal.scale.set(g[3], 1, g[4]);
    scene.fog.near = (onRoad ? 70 : 45) * (E.snow ? .6 : 1); scene.fog.far = (onRoad ? 230 : 130) * (E.snow ? .8 : 1); if (!onRoad) shineOn(plan.x0 < -8.5 ? 1.6 : 4.5, 0); for (const d of dust) d.visible = false; cut = true;
  }

  const eye = new THREE.Vector3(3, 6, 26), look = new THREE.Vector3(4, 2, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), hands = [0, 1].map(() => [new THREE.Vector3(), new THREE.Vector3()]); let jolt = 0, aspect = 1.7, sharp = min(devicePixelRatio, 1.75), slow = 0, cut = true;
  function resize() { const w = box.clientWidth, h = box.clientHeight; aspect = w / h; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); camera.aspect = aspect; camera.updateProjectionMatrix(); }
  resize(); new ResizeObserver(resize).observe(box);
  function lens(f) { if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } }
  function shoot(st, dt) {
    moveDust(dt); if (flakes.visible) { flakes.position.set(look.x, 0, look.z); const p = flakes.geometry.attributes.position, a = p.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.3 + i % 7 * .12); a[i] += sin(st.time + i) * dt * .5; if (a[i + 1] < 0) a[i + 1] += 18; } p.needsUpdate = true; } jolt *= Math.exp(-dt * 7); camera.position.copy(eye); camera.position.y += sin(st.time * 70) * jolt; camera.position.x += sin(st.time * 57) * jolt; camera.lookAt(look); renderer.render(scene, camera); cut = false;
    slow = dt > .026 ? slow + dt : max(0, slow - dt); if (slow > 2 && sharp > .7) { sharp *= .8; slow = 0; resize(); }   // a slow computer gets a softer picture, not a slower game
  }
  function placeItems(st, dt) {
    st.items.forEach((s, i) => { const o = things[i]; o.position.copy(s.pos); o.quaternion.copy(s.q); if (o.legs) o.legs.forEach((l, k) => { l.rotation.z = s.held ? sin(st.time * 15 + k * 1.7) * .6 : 0; }); if (o.doors) { v.set(0, 0, 1).applyQuaternion(s.q); const lean = max(0, -v.y) * 1.9 + s.shake * .5; o.doors.forEach((d, k) => { d.rotation.y += (-min(1.9, max(0, lean - .25) * (k ? 1 : 1.3)) - d.rotation.y) * min(1, dt * 7); }); } });
  }

  /** The house or the workshop. st: what main.js blended for this moment. */
  function drawRoom(st, dt) {
    lens(30); placeItems(st, dt);
    st.players.forEach((s, i) => {
      const c = cos(s.yaw), n = sin(s.yaw);
      if (s.grip) { const w = s.light ? s.half : .24; hands[i].forEach((h, k) => { const d = (k ? 1 : -1) * w; h.set(s.grip.x + c * d, s.grip.y - (s.light ? .1 : .12), s.grip.z - n * d); if (s.light) { h.x -= n * .1; h.z -= c * .1; } }); s.hands = hands[i]; }
      else if (s.fixing) { const up = s.swing > .2 ? 1 - (s.swing - .2) / .15 : s.swing > 0 ? s.swing / .2 : 0, hy = s.swing > .2 ? 1.0 - up * .45 : 1.0 - up * .45; hands[i][0].set(s.pos.x + n * .35 - c * .22, s.pos.y + .75, s.pos.z + c * .35 + n * .22); hands[i][1].set(s.pos.x + n * .42 + c * .2, s.pos.y + hy, s.pos.z + c * .42 - n * .2); s.hands = hands[i]; }
      posePerson(people[i], s, dt); const h = hammers[i]; h.visible = !!s.fixing && !s.grip && people[i].tip < .2; if (h.visible) { people[i].arms[1].hand.getWorldPosition(h.position); h.rotation.set(0, s.yaw - PI / 2, 0); h.rotateZ(-.5 - (1 - (h.position.y - s.pos.y)) * 1.8); }
    });
    if (guest) posePerson(guest, { pos: v.set(guestAt[0], (guest.ghost = plan === PLANS.castle && st.ghost) ? .12 + sin(st.time * 2) * .08 : guestAt[1], guestAt[2]), yaw: st.guestYaw, vx: 0, vz: 0, vy: 0, ground: true, stun: 0, strain: 0, time: st.time, talk: st.guestTalk, hands: null }, dt);
    goal.material.opacity = st.carrying ? .24 + sin(st.time * 5) * .13 : 0;
    const [a, b] = st.players.map(p => p.pos), idle = st.intro, x0 = min(a.x, b.x), x1 = max(a.x, b.x), y0 = min(a.y, b.y), y1 = max(a.y, b.y), shop = place === 'shop';
    const wide = idle ? (shop ? 24 : 29) : max(11.5, x1 - x0 + 7.5), tallView = idle ? 9 : max(6.2, y1 - y0 + 5.6), t = Math.tan(PI / 12), dist = max(wide / 2 / (t * aspect), tallView / 2 / t);
    const slope = shop ? .36 : .2 + .22 * max(0, min(1, ((y0 + y1) / 2 - plan.top) / FLOOR + 1)); v.set(idle ? (shop ? -3.5 : 2.2) : (x0 + x1) / 2, idle ? 2.2 : (y0 + y1) / 2 + .9, idle ? 0 : max(-.6, min(1.4, (a.z + b.z) / 2 * .5))); const k = cut ? 1 : 1 - Math.exp(-dt * 2.6); look.lerp(v, k);
    v.set(look.x + (idle ? 3 : 0), look.y + dist * (idle ? .28 : slope), look.z + dist * .94); eye.lerp(v, k); shoot(st, dt);
  }

  /** The road. st.truck: { x, z, a, v, roll, pitch, hop }, st.items already in the world. */
  function drawRoad(st, dt) {
    lens(44); const t = st.truck, c = cos(t.a), n = sin(t.a); truck.position.set(t.x, t.hop, t.z); truck.rotation.set(0, t.a, 0); hull.rotation.set(-t.roll, 0, t.pitch); hull.wheels.forEach((o, i) => { o.rotation.z -= t.v / .42 * dt; o.rotation.y = i % 2 ? t.steer * -.45 : 0; }); truck.updateMatrixWorld();
    st.items.forEach(s => { if (s.inside) { s.pos.sub(v.set(...PIVOT)).applyEuler(hull.rotation).applyAxisAngle(v.set(0, 1, 0), t.a).add(truck.position); s.q.premultiply(q.setFromEuler(hull.rotation)).premultiply(q.setFromAxisAngle(v.set(0, 1, 0), t.a)); } }); placeItems(st, dt);
    st.things.forEach((o, i) => { const g = movers[i]; if (o.kind === 'cone' && o.fly) { const f = o.fly, u = min(f.t, 1.3), p = road.at(o.s + f.v * u * .9, o.off + f.side * u * 3.2); g.position.set(p.x, max(.15, u * 5 - u * u * 5), p.z); g.rotation.set(u * 7, 0, f.side * u * 5); return; } if (o.kind !== 'sheep' && o.kind !== 'oncoming' || abs(o.s - t.s) > 100) return; const p = road.at(o.s, o.off); g.position.set(p.x, 0, p.z); if (o.kind === 'oncoming') { g.rotation.y = p.a + PI; return; }
      const going = o.go && !(o.dir * o.off > 9), run = o.scared || o.hop ? 3 : 1; g.rotation.y = p.a - o.dir * PI / 2 + (o.hop ? sin(o.hop * PI) * 2 : 0); g.position.y = o.hop ? sin(o.hop * PI) * 1.5 : going ? abs(sin(st.time * 7 * run + i)) * .05 * run : 0; g.legs.forEach((l, k) => { l.rotation.z = going ? sin(st.time * 9 * run + i + (k % 3 ? PI : 0)) * .5 : 0; }); g.head.rotation.z = going ? 0 : sin(st.time * 1.3 + i) * .25 - .2; });
    const at = (x, y, z, o) => o.set(x - PIVOT[0], y, z - PIVOT[2]).applyEuler(hull.rotation).applyAxisAngle(w.set(0, 1, 0), t.a).add(truck.position), pull = st.holding ? .34 : 0;
    at(B.x1 + .32 + pull * .7, 2.62 - pull * .3, PIVOT[2] + .3, hands[1][0]); at(B.x1 + .32 + pull * .7, 2.62 - pull * .3, PIVOT[2] - .3, hands[1][1]);
    posePerson(people[1], { pos: at(B.x1 + .75, 1.32, PIVOT[2], new THREE.Vector3()), yaw: t.a - PI / 2, vx: 0, vz: 0, vy: 0, ground: true, stun: 0, strain: st.holding ? .9 : .1, time: st.time, talk: st.talk, hands: hands[1] }, dt); people[1].legs.forEach(l => { l.up.visible = l.foot.visible = false; });
    ropes.forEach((r, i) => { const sag = st.holding ? 0 : .12; between(r, hands[1][i], at(B.x0 + .15, 1.28 - sag, i ? B.z0 : B.z1, v).clone()); r.scale.x = r.scale.z = st.holding ? 1.5 : 1; });
    if (abs(t.off) > 4.6 && abs(t.v) > 2 && random() < dt * 14) puff(t.x - c * 2.4, .2, t.z + n * 2.4, 2, 2.4);
    const k = cut ? 1 : 1 - Math.exp(-dt * 4.2), speed = max(0, t.v); v.set(t.x + c * (5 + speed * .25), .9, t.z - n * (5 + speed * .25)); look.lerp(v, k); const back = (aspect < 1 ? 16.5 : 11.8) + speed * .16; v.set(t.x - c * back, 6.6 + speed * .05, t.z + n * back); eye.lerp(v, k);
    shineOn(t.x + c * 6, t.z - n * 6); if (beam.intensity) { beam.position.set(t.x + c * 4.4, 1.3, t.z - n * 4.4); beam.target.position.set(t.x + c * 18, 0, t.z - n * 18); beam.target.updateMatrixWorld(); } far.position.set(t.x, 0, t.z); shoot(st, dt);
  }
  const leave = () => people[1].legs.forEach(l => { l.up.visible = l.foot.visible = true; });
  const screen = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2, v.z]; };
  return { show: (...a) => { leave(); show(...a); }, drawRoom, drawRoad, puff, screen, get place() { return place; }, head: i => people[i].head.getWorldPosition(new THREE.Vector3()), shake: k => { jolt = max(jolt, min(.14, k)); }, info: () => renderer.info.render, renderer };
}
