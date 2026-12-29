// The camera, the light and everything that moves. The places themselves are built in sets.js.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { FLOOR, BED as B, PLANS } from './level.js';
import { PIVOT } from './town.js';
import { land, indoors } from './map.js';
import { createCrowd } from './crowd.js';
import { BUILDS, SHIRTS, HEADS, LOOKS } from './people.js';
import { ENVS, groundOf, buildHouse, buildShop, buildTown, mountains } from './sets.js';
import { mat, std, cyl, slab, block, put, between, makeItem, makePickup, makePerson, posePerson } from './art.js';
const { sin, cos, PI, max, min, abs, random } = Math;

const round2 = v => Math.round(v * 4) / 4;
const LIGHTS = { shop: [[-5, 3.2, .4, 12], [0, 3.2, .4, 12], [4.4, 3.2, .4, 12], [5.6, 1.6, -2.6, 4]], town: [] };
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
  /* in the town the weather changes on the way */
  const airC = document.createElement('canvas'); airC.width = 8; airC.height = 256; const airG = airC.getContext('2d'), airT = new THREE.CanvasTexture(airC); airT.colorSpace = THREE.SRGBColorSpace; const ca = new THREE.Color(), cb = new THREE.Color(), mix = (a, b, k) => '#' + ca.set(a).lerp(cb.set(b), k).getHexString(), num = (a, b, k) => a + (b - a) * k; let airKey = '', airK = 0, airEnv = 'town';
  function air(x, z, dt) {
    const l = land(x, z), to = l.env === 'town' ? 0 : l.k; if (l.env !== airEnv) { airK = max(0, airK - dt * 1.5); if (airK > 0 && !cut) return paintAir(); airEnv = l.env; airK = 0; } airK += cut ? to - airK : max(-dt * .7, min(dt * .7, to - airK)); paintAir();
  }
  function paintAir() {
    const k = airK, key = airEnv + k.toFixed(2); beam.intensity = airEnv === 'night' ? 420 * k : 0; flakes.visible = airEnv === 'snow' && k > .15; flakes.material.opacity = .9 * k; if (key === airKey) return; airKey = key; const a = ENVS.town, b = ENVS[airEnv];
    const g = airG.createLinearGradient(0, 0, 0, 256); [0, .55, 1].forEach((p, i) => g.addColorStop(p, mix(a.sky[i], b.sky[i], k))); airG.fillStyle = g; airG.fillRect(0, 0, 8, 256); airT.needsUpdate = true; scene.background = airT;
    scene.fog.color.set(mix(a.fog, b.fog, k)); scene.fog.near = num(90, b.snow ? 45 : 80, k); scene.fog.far = num(260, b.snow ? 190 : 240, k); sun.color.set(mix(a.sun[0], b.sun[0], k)); sun.intensity = num(a.sun[1], b.sun[1], k); hemi.color.set(mix(a.hemi[0], b.hemi[0], k)); hemi.groundColor.set(mix(a.hemi[1], b.hemi[1], k)); hemi.intensity = num(a.hemi[2], b.hemi[2], k); scene.environmentIntensity = num(a.ibl, b.ibl, k); ridge.color.set(mix(a.hill, b.hill, k));
  }
  const sun = new THREE.DirectionalLight('#ffe0b0', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -12, near: 4, far: 56 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffc985', 0, 7, 1.8); scene.add(l); return l; });
  const shineOn = (x, z, dx = -7.5, dz = 19) => { sun.position.set(x + dx, 17, z + dz); sun.target.position.set(x, 0, z); }; shineOn(4.5, 0);

  /* people */
  const dress = ([b, s, h], i) => { const { cap, ...head } = HEADS[h][1], B = BUILDS[b]; return makePerson({ shirt: SHIRTS[s], trousers: i ? '#55604a' : '#6d5a45', sash: i ? '#e2a72e' : '#f0d9a8', ...head, cap: cap && (i ? '#23406e' : '#8f2a20'), round: B.round, tall: B.tall }); }, wears = LOOKS.map(l => l.join());
  const people = LOOKS.map((l, i) => { const p = dress(l, i); scene.add(p.root); return p; });
  /** Another body or other clothes for one of the two. */
  function setLook(i, look) { if (wears[i] === look.join()) return; wears[i] = look.join(); const old = people[i], p = dress(look, i); p.root.position.copy(old.root.position); p.root.visible = old.root.visible; scene.remove(old.root); old.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); scene.add(p.root); people[i] = p; }
  const guests = {}; let guest = null;
  const dust = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#e9dcc6', transparent: true, roughness: 1 })); m.visible = false; m.userData = { t: 9, v: new THREE.Vector3(), k: 1 }; scene.add(m); return m; }); let nd = 0;
  function puff(x, y, z, k = 8, size = 1) { for (let i = 0; i < k; i++) { const m = dust[nd++ % dust.length], a = random() * 6.3; m.position.set(x, y, z); m.userData.v.set(cos(a) * (1 + random()), .6 + random(), sin(a) * (1 + random())); m.userData.t = 0; m.userData.k = size; m.visible = true; } }
  function moveDust(dt) { for (const m of dust) if (m.visible) { const u = m.userData; u.t += dt * 1.7; m.position.addScaledVector(u.v, dt); u.v.multiplyScalar(max(0, 1 - dt * 3)); m.scale.setScalar((.5 + u.t * 1.6) * u.k); m.material.opacity = max(0, .7 - u.t * .7); if (u.t > 1) m.visible = false; } }
  const goal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: .25, depthWrite: false })); scene.add(goal);
  const hammers = [0, 1].map(() => { const g = new THREE.Group(); put(cyl(.022, .026, .34, mat.wood, 10), 0, .1, 0, g); put(block(.2, .09, .09, mat.metal, .02), 0, .28, 0, g); scene.add(g); return g; });

  /* the truck on the road, with the man in the roof hatch and his ropes */
  const truck = new THREE.Group(), hull = put(makePickup(B), -PIVOT[0], 0, -PIVOT[2], null); truck.add(hull); scene.add(truck);
  const hatch = put(block(.95, .06, .9, mat.rubber, .02), B.x1 + .75, 1.91, PIVOT[2], hull); hatch.castShadow = false; const ropes = [0, 1].map(() => { const o = cyl(.022, .022, 1, mat.tape, 8); scene.add(o); return o; });
  /* tyre marks, the flame of the turbo, walkers */
  const MARKS = 420, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#1d1916', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MARKS); marks.frustumCulled = false; marks.renderOrder = 1; let nm = 0, was = [null, null]; const mm = new THREE.Object3D(); { mm.scale.setScalar(.0001); mm.updateMatrix(); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, mm.matrix); } scene.add(marks);
  function track(i, x, z, on) { const p = was[i]; if (!on) { was[i] = null; return; } if (!p) { was[i] = [x, z]; return; } const dx = x - p[0], dz = z - p[1], l = Math.hypot(dx, dz); if (l < .28) return; if (l < 3) { mm.position.set((x + p[0]) / 2, .035, (z + p[1]) / 2); mm.rotation.set(0, Math.atan2(-dz, dx), 0); mm.scale.set(l + .05, 1, .24); mm.updateMatrix(); marks.setMatrixAt(nm++ % MARKS, mm.matrix); marks.instanceMatrix.needsUpdate = true; } was[i] = [x, z]; }
  const flame = new THREE.Group(); for (const [r, l, col, o] of [[.13, 1.3, '#ff7a1a', .75], [.075, .8, '#fff2b0', .95]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 14, 1, true).translate(0, l / 2, 0).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 })); flame.add(m); } flame.position.set(...hull.pipe); hull.add(flame);
  let crowd = null, wide = 0;
  const meadow = slab(1100, .1, 900, mat.grass, 5); meadow.position.y = -.09; meadow.castShadow = false; const far = new THREE.Group(); let ridge; for (const [x, z, r] of [[210, 0, -PI / 2], [0, -210, 0], [0, 210, PI]]) { const m = mountains(460); if (ridge) m.material = ridge; ridge = m.material; m.position.set(x, -1, z); m.rotation.y = r; m.scale.y = 1.7; far.add(m); } { const m = mountains(460); m.material = ridge; m.position.set(-210, -1, 0); m.rotation.y = PI / 2; m.scale.y = 1.7; far.add(m); } scene.add(meadow, far);

  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.24, 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5 })); { const g = ball.geometry, c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 9; i++) { const d = i % 9 < 2 ? .12 : 1; c.fill(d, i * 9, i * 9 + 9); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); ball.material.vertexColors = true; ball.castShadow = true; scene.add(ball); }
  const markM = new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: .5, depthWrite: false, side: 2, fog: false }), mark = new THREE.Group(), ringM = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-PI / 2), markM), pole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(1.,.78,.15,pow(1.-h,2.)*.3);}' })), tipM = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.6, 4).rotateX(PI), new THREE.MeshBasicMaterial({ color: '#ffc21f', fog: false })); pole.position.y = 4; ringM.position.y = .07; mark.add(ringM, pole, tipM); mark.traverse(o => { o.frustumCulled = false; }); scene.add(mark);
  let guestAt = [0, 0, 0], plan = PLANS.house, env = 'town', place = null, set = null, things = [], town = null; const built = new Map();
  /** Keeps the last few buildings and frees the rest. */
  function keep(key, make) { let s = built.get(key); if (s) built.delete(key); else s = make(); built.set(key, s); if (built.size > 4) { const [k, old] = built.entries().next().value; built.delete(k); toss(old); } return s; }
  function toss(g) { g.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  /** what: 'house' with a job, 'shop', or 'road' with a drive. */
  function show(what, { job, items }) {
    if (set) scene.remove(set); env = what !== 'house' ? 'town' : job.env || 'town'; plan = what === 'house' ? PLANS[job.plan || 'house'] : { top: 0, x0: -8 }; const E = weather(env), night = env === 'night'; place = what; airKey = ''; flakes.material.opacity = .9;
    if (what === 'town') { if (!town) { town = buildTown(); crowd = createCrowd(); town.group.add(crowd.group); } meadow.material = groundOf('town'); set = town.group; } else set = keep(what + (job?.id ?? ''), () => what === 'house' ? buildHouse(job) : buildShop());
    scene.add(set); for (const t of things) { scene.remove(t); } things = items.map(it => { const g = makeItem(it); scene.add(g); return g; });
    if (guest) guest.root.visible = false; guest = null; if (what === 'house') { guestAt = plan.guest; guest = guests[job.id] ??= (() => { const p = makePerson(job.person); scene.add(p.root); p.root.scale.setScalar(.92); if (job.person.ghost) p.root.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = .72; } }); return p; })(); guest.root.visible = true; }
    lamps.forEach((l, i) => { const p = (what === 'house' ? plan.lights : LIGHTS[what])[i]; l.intensity = p ? p[3] * E.lamp : 0; l.distance = plan.x0 < -8.5 ? 9 : 7; if (p) l.position.set(p[0], p[1], p[2]); });
    const onRoad = what === 'town'; beam.intensity = night ? 420 : 0; if (night && !onRoad) { beam.position.set(17.6, 1, .5); beam.target.position.set(27, 0, .5); beam.target.updateMatrixWorld(); } truck.visible = meadow.visible = far.visible = onRoad; ropes.forEach(r => { r.visible = onRoad; }); marks.visible = onRoad; was = [null, null]; hull.lamps.brake.emissiveIntensity = .35; people.forEach(p => { p.root.visible = true; }); ball.visible = mark.visible = onRoad; goal.visible = !onRoad; hammers.forEach(h => { h.visible = false; });
    const g = what === 'shop' ? [-1.7, .02, 0, 11.8, 5.6] : [(B.x0 + B.x1) / 2, B.y + .02, (B.z0 + B.z1) / 2, B.x1 - B.x0 - .2, B.z1 - B.z0 - .2]; goal.position.set(g[0], g[1], g[2]); goal.scale.set(g[3], 1, g[4]);
    scene.fog.near = (onRoad ? 70 : 45) * (E.snow ? .6 : 1); scene.fog.far = (onRoad ? 230 : 130) * (E.snow ? .8 : 1); if (!onRoad) shineOn(plan.x0 < -8.5 ? 1.6 : 4.5, 0); for (const d of dust) d.visible = false; cut = true;
  }

  const eye = new THREE.Vector3(3, 6, 26), look = new THREE.Vector3(4, 2, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), hands = [0, 1].map(() => [new THREE.Vector3(), new THREE.Vector3()]); let jolt = 0, aspect = 1.7, sharp = min(devicePixelRatio, 1.75), slow = 0, cut = true, limit = 0;
  function resize() { const w = box.clientWidth, h = box.clientHeight; aspect = w / h; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); camera.aspect = aspect; camera.updateProjectionMatrix(); }
  resize(); new ResizeObserver(resize).observe(box);
  function lens(f) { if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } }
  function shoot(st, dt) {
    moveDust(dt); if (flakes.visible) { flakes.position.set(look.x, 0, look.z); const p = flakes.geometry.attributes.position, a = p.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.3 + i % 7 * .12); a[i] += sin(st.time + i) * dt * .5; if (a[i + 1] < 0) a[i + 1] += 18; } p.needsUpdate = true; } jolt *= Math.exp(-dt * 7); camera.position.copy(eye); camera.position.y += sin(st.time * 70) * jolt; camera.position.x += sin(st.time * 57) * jolt; camera.lookAt(look); renderer.render(scene, camera); cut = false;
    slow = dt > .026 ? slow + dt : max(0, slow - dt); if (slow > 2 && sharp > .7 && !limit) { sharp *= .8; slow = 0; resize(); }   // a slow computer gets a softer picture, not a slower game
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

  /** The camera comes closer instead of standing in a house. */
  function clearView(p, x, z) { let k = 1; for (let i = 1; i <= 12; i++) if (indoors(x + (p.x - x) * i / 12, z + (p.z - z) * i / 12, .7)) { k = max(.3, (i - 1) / 12); break; } if (k < 1) { p.x = x + (p.x - x) * k; p.z = z + (p.z - z) * k; p.y += (1 - k) * 4; } }
  /** The town. st.truck, st.items (in the pickup or on the ground), st.players, st.things: { index: [x, z, yaw, mode, t] }, st.eyes: whom to follow. */
  function drawTown(st, dt) {
    const t = st.truck; wide += ((st.home ? 0 : max(0, abs(t.v) - 9) * .7 + (t.boost ? 7 : 0)) - wide) * min(1, dt * 4); lens(round2(44 + wide)); const c = cos(t.a), n = sin(t.a); truck.position.set(t.x, t.hop + t.y, t.z); truck.rotation.set(0, t.a, 0); hull.rotation.set(-t.roll, 0, t.pitch); hull.position.set(-PIVOT[0], 0, -PIVOT[2]).applyEuler(hull.rotation); hull.wheels.forEach((o, i) => { if (i < 2 && t.slide) return; o.rotation.z -= t.v / .42 * dt; o.rotation.y = i > 1 ? t.steer * -.45 : 0; }); hull.lamps.brake.emissiveIntensity = t.brake ? 3.2 : .35; hull.lamps.back.emissiveIntensity = t.v < -.3 ? 1.6 : 0; flame.visible = !!t.boost; flame.scale.set(.7 + random() * .6, 1, 1);
    { const skid = !t.y && !t.off && (abs(t.w) > 1.5 || t.slide || t.brake && abs(t.v) > 7); [-.92, .92].forEach((d, i) => { const x = t.x - c * 2.35 + n * d, z = t.z + n * 2.35 + c * d; track(i, x, z, skid); if (skid && abs(t.v) > 3 && random() < dt * (6 + abs(t.w) * 5)) puff(x, .15, z, 1, 2.6); }); } crowd.update(st.time, dt, t, look); truck.updateMatrixWorld();
    st.items.forEach(s => { if (s.inside) { s.pos.sub(v.set(...PIVOT)).applyEuler(hull.rotation).applyAxisAngle(v.set(0, 1, 0), t.a).add(truck.position); s.q.premultiply(q.setFromEuler(hull.rotation)).premultiply(q.setFromAxisAngle(v.set(0, 1, 0), t.a)); } }); placeItems(st, dt);
    town.movers.forEach((g, i) => { const o = st.things[i]; if (o) { g.position.set(o[0], 0, o[1]); g.rotation.set(0, o[2], 0); if (o[3] === 3) { const u = min(o[4], 1.2); g.position.y = max(.15, u * 5 - u * u * 5); g.rotation.set(u * 7, 0, u * 5); } else if (g.legs) { const hop = o[3] === 2, go = o[3] === 1, run = hop || o[4] ? 3 : 1; if (hop) g.rotation.y += sin(o[4] * PI) * 2; g.position.y = hop ? sin(o[4] * PI) * 1.5 : go ? abs(sin(st.time * 7 * run + i)) * .05 * run : 0; g.legs.forEach((l, k) => { l.rotation.z = go || hop ? sin(st.time * 9 * run + i + (k % 3 ? PI : 0)) * .5 : 0; }); g.head.rotation.z = go ? 0 : sin(st.time * 1.3 + i) * .25 - .2; } } g.visible = abs(g.position.x - look.x) + abs(g.position.z - look.z) < 190; });
    town.money.forEach((g, i) => { g.visible = st.left.has(i) && abs(g.position.x - look.x) + abs(g.position.z - look.z) < 150; g.rotation.y = st.time * 2.4 + i; g.position.y = 1 + sin(st.time * 2 + i) * .12; });
    ball.position.set(...st.ball); ball.rotation.x += st.ball[0] - (ball.userData.x ?? 0); ball.rotation.z -= st.ball[2] - (ball.userData.z ?? 0); ball.userData = { x: st.ball[0], z: st.ball[2] };
    mark.visible = !!st.goal; if (st.goal) { mark.position.set(st.goal[0], 0, st.goal[1]); const near = Math.hypot(st.goal[0] - look.x, st.goal[1] - look.z), k = 4.4 + sin(st.time * 4) * .25; ringM.scale.set(k, 1, k); pole.scale.set(k * .86, 8, k * .86); tipM.position.y = 7 + sin(st.time * 3) * .4 + min(12, near * .06); tipM.rotation.y = st.time * 1.5; tipM.scale.setScalar(1 + near * .008); }
    const at = (x, y, z, o) => o.set(x - PIVOT[0], y, z - PIVOT[2]).applyEuler(hull.rotation).applyAxisAngle(w.set(0, 1, 0), t.a).add(truck.position), pull = st.holding ? .34 : 0; let manned = -1;
    st.players.forEach((s, i) => { const p = people[i], seat = s.seat; p.root.visible = true; p.legs.forEach(l => { l.up.visible = l.foot.visible = seat === null; }); 
      if (seat === 0) { const [x, y, z] = hull.wheelAt, turnW = t.steer * .11; at(x, y + turnW, z - .15, hands[i][0]); at(x, y - turnW, z + .15, hands[i][1]); return posePerson(p, { pos: at(...hull.cabin, new THREE.Vector3()), yaw: t.a + PI / 2, vx: 0, vz: 0, vy: 0, ground: true, stun: 0, strain: 0, time: st.time, talk: s.talk, hands: hands[i] }, dt); }
      if (seat === 1) { manned = i; at(B.x1 + .32 + pull * .7, 2.62 - pull * .3, PIVOT[2] + .3, hands[i][0]); at(B.x1 + .32 + pull * .7, 2.62 - pull * .3, PIVOT[2] - .3, hands[i][1]); posePerson(p, { pos: at(B.x1 + .75, 1.32, PIVOT[2], new THREE.Vector3()), yaw: t.a - PI / 2, vx: 0, vz: 0, vy: 0, ground: true, stun: 0, strain: st.holding ? .9 : .1, time: st.time, talk: s.talk, hands: hands[i] }, dt); }
      else posePerson(p, { ...s, strain: 0, hands: null }, dt); });
    ropes.forEach((r, i) => { r.visible = manned >= 0; if (!r.visible) return; const sag = st.holding ? 0 : .12; between(r, hands[manned][i], at(B.x0 + .15, 1.28 - sag, i ? B.z0 : B.z1, v).clone()); r.scale.x = r.scale.z = st.holding ? 1.5 : 1; });
    if (t.off && abs(t.v) > 2 && !t.y && random() < dt * 14) puff(t.x - c * 2.4, .2, t.z + n * 2.4, 2, 2.4);
    const eyes = st.eyes.map(i => st.players[i]), k = cut ? 1 : 1 - Math.exp(-dt * 4.2); let sx = t.x, sz = t.z;
    if (st.home && !st.pick) { const a = st.time * .035 + 1.1; sx = -2; sz = -2; eye.set(sin(a) * 34, 13, cos(a) * 34); v.set(cos(a), 0, -sin(a)).multiplyScalar(aspect > 1.2 ? -9 : 0); look.set(-3, 2.5, -4).add(v); }
    else if (st.pick) { const [x, , z] = st.pick, off = aspect > 1.2 ? 1.3 * aspect / 1.78 : 0; v.set(x - off * 1.45, 1.02 - (off ? 0 : .7), z); look.lerp(v, k); v.set(x - off * 1.45 + .4, 1.55, z + (aspect > 1.2 ? 5.2 : 7)); eye.lerp(v, k); sx = x; sz = z; }
    else if (eyes.some(p => p.seat === 0) || eyes.every(p => p.seat !== null)) { const speed = max(0, t.v), ahead = 5 + speed * .25, back = (aspect < 1 ? 16.5 : 11.8) + speed * .16, cy = cos(st.cam), sy = sin(st.cam); v.set(t.x + cy * ahead, .9 + t.y * .6, t.z - sy * ahead); look.lerp(v, k); v.set(t.x - cy * back, 6.6 + speed * .05 + t.y * .5, t.z + sy * back); clearView(v, t.x, t.z); eye.lerp(v, k); sx += c * 6; sz -= n * 6; }
    else { const f = eyes.filter(p => p.seat === null), a = f[0].pos, b = (f[1] ?? f[0]).pos, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, back = 8.6 + Math.hypot(a.x - b.x, a.z - b.z) * .85, cy = cos(st.cam), sy = sin(st.cam); v.set(x + cy * 1.6, 1.3, z - sy * 1.6); look.lerp(v, k); v.set(x - cy * back, 1.6 + back * .42, z + sy * back); clearView(v, x, z); eye.lerp(v, k); sx = x + cy * 6; sz = z - sy * 6; }
    air(sx, sz, dt); shineOn(sx, sz); if (beam.intensity) { beam.position.set(t.x + c * 4.4, 1.3, t.z - n * 4.4); beam.target.position.set(t.x + c * 18, 0, t.z - n * 18); beam.target.updateMatrixWorld(); } far.position.set(look.x, 0, look.z); shoot(st, dt);
  }
  const leave = () => people.forEach(p => p.legs.forEach(l => { l.up.visible = l.foot.visible = true; }));
  const screen = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2, v.z]; };
  return { show: (...a) => { leave(); show(...a); }, drawRoom, drawTown, set sharp(v) { limit = v; sharp = min(devicePixelRatio, v || 1.75); resize(); }, puff, setLook, screen, get place() { return place; }, head: i => people[i].head.getWorldPosition(new THREE.Vector3()), shake: k => { jolt = max(jolt, min(.14, k)); }, info: () => renderer.info.render, renderer };
}
