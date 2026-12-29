// The 3D scene: lake, mountains, four platforms, the raft and the players.
import * as THREE from './vendor/three.module.min.js';
import { play } from './sound.js';

const { sin, cos, min, max, floor, ceil, random, PI } = Math;
const rnd = (a, b) => a + random() * (b - a);
const W = 3.62, H = .92, D = 2, NX = 6, NZ = 3, MAX = 160, G = 11;
const KILIM = ['#d7263d', '#1f6fd6', '#13945a', '#ee8a12'];
const DARK = ['#6b0f20', '#0e3672', '#07492c', '#7c4103'];
const FONT = 'Vazirmatn,Tahoma,sans-serif';
const digits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const MOODS = [
  { sky: ['#2467b5', '#7cc0e8', '#ffe9bd'], deep: '#0b6f86', light: '#3cc6c0', sun: '#fff0cf', hemi: 2.1 },
  { sky: ['#5a3a9a', '#e8708a', '#ffd08a'], deep: '#4a3f86', light: '#e88f96', sun: '#ffc48f', hemi: 1.9 },
  { sky: ['#0d7a86', '#69cbb0', '#fff0b0'], deep: '#0a6b62', light: '#55d1a4', sun: '#fff3c4', hemi: 2.1 },
  { sky: ['#101f5e', '#3f58b8', '#f0a4b4'], deep: '#142a72', light: '#5b83dd', sun: '#d5dcff', hemi: 1.8 },
];

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

function kilim(g, x, y, w, h, main, dark) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = main; g.fillRect(x, y, w, h);
  const dia = (cx, cy, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * .8, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r * .8, cy); g.fill(); };
  const n = Math.round(w / 170), s = w / n, m = Math.round((h - 90) / 150), v = (h - 90) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const cx = x + (i + .5) * s, cy = y + 45 + (j + .5) * v;
    dia(cx, cy, 74, '#fff3da'); dia(cx, cy, 58, dark); dia(cx, cy, 36, '#ffc52e'); dia(cx, cy, 16, main);
  }
  for (const [yy, dir] of [[y, 1], [y + h, -1]]) {
    g.fillStyle = dark; g.fillRect(x, dir > 0 ? yy : yy - 38, w, 38);
    g.fillStyle = '#fff3da';
    for (let i = 0; i < w / 40; i++) { g.beginPath(); g.moveTo(x + i * 40, yy + dir * 36); g.lineTo(x + i * 40 + 20, yy + dir * 8); g.lineTo(x + i * 40 + 40, yy + dir * 36); g.fill(); }
  }
  g.restore();
}

const TW = 1024, TOP = 566, FRONT = 260, TH = TOP + FRONT + 8;
function paintPlatform(g, i, label) {
  kilim(g, 0, 0, TW, TOP, KILIM[i], DARK[i]);
  g.fillStyle = '#ffc52e'; g.fillRect(0, TOP, TW, FRONT);
  g.fillStyle = DARK[i]; g.fillRect(12, TOP + 12, TW - 24, FRONT - 24);
  g.fillStyle = '#5b3517'; g.fillRect(0, TOP + FRONT, TW, 8);
  const cy = TOP + FRONT / 2;
  g.fillStyle = '#ffc52e'; g.beginPath(); g.arc(TW - 140, cy, 112, 0, 7); g.fill();
  g.fillStyle = KILIM[i]; g.beginPath(); g.arc(TW - 140, cy, 98, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = 'rtl';
  const centred = (s, x) => { const b = g.measureText(s); g.fillText(s, x, cy + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); };
  g.font = `900 160px ${FONT}`; centred(digits(i + 1), TW - 140);
  let size = 164; do g.font = `900 ${size}px ${FONT}`; while (g.measureText(label).width > 690 && (size -= 4) > 40);
  centred(label, 380);
}

/** A small drawn portrait, used for demo players and anyone without a photo. */
export function face(seed) {
  let h = 7; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  const pick = (a, k) => a[(h >>> k) % a.length], c = canvas(128, 128), g = c.getContext('2d');
  const dot = (x, y, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const hair = pick(['#1d1512', '#3a2417', '#5b3a20', '#111827', '#7a4a22'], 5);
  g.fillStyle = pick(['#f4b740', '#4ba3c7', '#e4636f', '#6cb27b', '#8f7bd1', '#f08a4b'], 1); g.fillRect(0, 0, 128, 128);
  dot(64, 134, 50, 34, pick(['#fff', '#22303c', '#b3202f', '#1e6b4b'], 9));
  if ((h >>> 12) % 3 === 0) { dot(64, 66, 40, 46, hair); g.fillStyle = hair; g.fillRect(24, 64, 80, 50); }
  const skin = pick(['#f2c6a0', '#e0a878', '#c98d5e', '#f7d4b4'], 3);
  dot(64, 98, 13, 18, skin); dot(64, 66, 28, 33, skin);
  dot(64, 41, 30, 17, hair); dot(40, 52, 8, 14, hair); dot(88, 52, 8, 14, hair);
  if ((h >>> 12) % 3 === 1) { g.fillStyle = hair; g.beginPath(); g.arc(64, 72, 28, .1, 3.04); g.quadraticCurveTo(64, 76, 92, 74); g.fill(); }
  dot(53, 66, 3.6, 4.4, '#20140e'); dot(75, 66, 3.6, 4.4, '#20140e');
  g.strokeStyle = '#8c2f2a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.arc(64, 76, 10, .4, 2.74); g.stroke();
  return c;
}

export function createWorld(view, stage) {
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 9 / 16, .5, 260);
  const PITCH = 14 * PI / 180, SHIFT = .15;
  camera.position.set(0, 12.2, 25); camera.rotation.x = -PITCH;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setPixelRatio(min(devicePixelRatio, 1600 / h, 2) || 1);
    renderer.setSize(w, h, false);
    camera.setViewOffset(1000, 1000, 0, SHIFT * 1000, 1000, 1000); // look level enough to keep the mountains in view
    camera.aspect = 9 / 16; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  resize(); new ResizeObserver(resize).observe(stage);

  // Where a point of the screen (0-1 from the top left) lands on a plane of the scene
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, home0 = camera.position.clone();
  const cam = { goal: new THREE.Vector3(), off: new THREE.Vector3(), jolt: 0 };
  /** Moves the camera part of the way towards a point; no point means back to the start. */
  const focus = (to, amount = 0) => { if (still) return; if (to) cam.goal.copy(to).sub(home0).multiplyScalar(amount); else cam.goal.set(0, 0, 0); };
  function moveCamera(dt) {
    if (still) return;
    cam.off.lerp(cam.goal, 1 - Math.exp(-dt * 2.2)); cam.jolt *= Math.exp(-dt * 5);
    camera.position.copy(home0).add(cam.off);
    camera.position.x += sin(clock * .35) * .12 + sin(clock * 61) * cam.jolt; camera.position.y += sin(clock * .5) * .07 + sin(clock * 47) * cam.jolt;
    camera.updateMatrixWorld();
  }
  const ray = new THREE.Raycaster(), P = (x, y, axis, at) => {
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
    return ray.ray.intersectPlane(new THREE.Plane(axis, -at), new THREE.Vector3());
  };
  const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  const chipV = new THREE.Vector3(), screen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; };

  /* sky, lights */
  const skyC = canvas(16, 512), skyT = texture(skyC); scene.background = skyT;
  scene.fog = new THREE.Fog('#fff', 48, 150);
  const hemi = new THREE.HemisphereLight('#fff', '#7a8c70', 2), sun = new THREE.DirectionalLight('#fff', 2.6);
  sun.position.set(-9, 14, 12); scene.add(hemi, sun);

  /* water */
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, deep: { value: new THREE.Color() }, light: { value: new THREE.Color() }, far: { value: new THREE.Color() }, sun: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 p;uniform float t;uniform vec3 deep,light,far,sun;
      float wave(vec2 q){return sin(q.x*1.1+t*.9+sin(q.y*.7+t*.5)*1.6)*sin(q.y*1.7-t*.7+sin(q.x*.6-t*.3)*1.4);}
      void main(){float d=length(p-cameraPosition);float w=wave(p.xz*vec2(.7,1.5))*.6+wave(p.xz*vec2(1.7,3.3)+7.)*.4;
        float near=1.-smoothstep(24.,60.,d);
        vec3 c=mix(deep,light,.32+.22*w*near+smoothstep(18.,70.,d)*.3);
        c+=sun*smoothstep(.62,.8,w)*.26*near;
        float s=exp(-pow((p.x+6.)*.09,2.))*smoothstep(24.,60.,d);c+=sun*s*(.16+.22*step(.12,wave(p.xz*vec2(.8,1.1))));
        gl_FragColor=vec4(mix(c,far,smoothstep(55.,150.,d)*.75),1.);
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -PI / 2; water.position.z = -70; scene.add(water);

  /* mountains */
  {
    const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
    const noise = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
      return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    let geo = new THREE.PlaneGeometry(130, 80, 90, 46); geo.rotateX(-PI / 2); geo = geo.toNonIndexed();
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), back = (40 - z) / 80; let h = 0, a = 1, f = .055;
      for (let o = 0; o < 4; o++) { h += (1 - Math.abs(noise(x * f + 9, z * f + 4) * 2 - 1)) * a; a *= .5; f *= 2.1; }
      p.setY(i, max(-1, (h - .55) * (2.2 + back * 19) - 1.2));
    }
    geo.computeVertexNormals();
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 + rnd(-.5, .5), up = geo.attributes.normal.getY(i);
      c.set(y > 9 ? '#fbf7ee' : y > 6.5 || up < .5 ? '#a88f72' : y > 2.5 ? '#8c9a50' : '#5f8a45');
      for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    m.position.set(0, 0, -62); scene.add(m);
  }

  /* birds and jumping fish */
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.16, 0, 0, .16, .75, 0, -.05], 3));
  const white = new THREE.MeshBasicMaterial({ color: '#fff', side: 2 });
  const sky = P(.5, .335, Z, -9), birds = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(), l = new THREE.Mesh(wing, white), r = new THREE.Mesh(wing, white); g.add(l, r); g.scale.setScalar(.75); scene.add(g);
    return { g, l, r, x: -14 - Math.abs(i - 2) * 1.1, y: (i - 2) * .22, k: i * .7 };
  });
  const fish = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6).scale(1.9, .8, .5), new THREE.MeshLambertMaterial({ color: '#ffb13b' })); fish.visible = false; scene.add(fish);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.2, .3, 4).rotateZ(-PI / 2).translate(-.5, 0, 0), fish.material); fish.add(tail);
  const leap = { t: -4, x: 0, z: 0, d: 1 };
  function nature(dt) {
    for (const b of birds) { b.x += dt * 1.7; if (b.x > 24) b.x -= 48; b.g.position.set(b.x, sky.y + b.y + sin(clock * .8 + b.k) * .15, -9); const f = sin(clock * 9 + b.k) * .6 + .15; b.r.rotation.z = f; b.l.rotation.z = PI - f; }
    leap.t += dt;
    if (leap.t > 0 && !fish.visible) { leap.x = rnd(-2.6, 2.6); leap.z = rnd(-9, -6); leap.d = random() < .5 ? -1 : 1; fish.visible = true; splash(leap.x, leap.z, false, true); }
    if (fish.visible) { const t = leap.t / 1.1; fish.position.set(leap.x + leap.d * t * 2.2, sin(t * PI) * 2.1, leap.z); fish.rotation.z = leap.d * (.95 - t * 1.9); fish.scale.x = leap.d; if (t >= 1) { fish.visible = false; splash(fish.position.x, leap.z, false, true); leap.t = -rnd(3, 8); } }
  }

  function mood(i) {
    const m = MOODS[i % MOODS.length], g = skyC.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 512);
    [0, .22, .37].forEach((s, k) => grad.addColorStop(s, m.sky[k])); g.fillStyle = grad; g.fillRect(0, 0, 16, 512); skyT.needsUpdate = true;
    const u = water.material.uniforms;
    u.deep.value.set(m.deep); u.light.value.set(m.light); u.far.value.set(m.sky[2]); u.sun.value.set(m.sun);
    scene.fog.color.set(m.sky[2]).lerp(new THREE.Color(m.sky[1]), .35); sun.color.set(m.sun); hemi.intensity = m.hemi;
  }

  /* platforms: each is 18 tiles that share one painted picture */
  const stone = new THREE.MeshLambertMaterial({ color: '#b39b7d', flatShading: true });
  const platforms = [0, 1, 2, 3].map(i => {
    const front = i > 1, z = front ? 0 : -2.6;
    const at = P(i % 2 ? .262 : .738, front ? .645 : .455, Z, z + D / 2);
    const g = new THREE.Group(); g.position.set(at.x, at.y + H / 2, z); scene.add(g);
    const c = canvas(TW, TH), map = texture(c), mat = new THREE.MeshLambertMaterial({ map });
    const tiles = [], tw = W / NX, td = D / NZ;
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NX; j++) {
      const geo = new THREE.BoxGeometry(tw, H, td), uv = geo.attributes.uv;
      for (let n = 0; n < 24; n++) {
        const side = floor(n / 4), a = uv.getX(n), b = uv.getY(n); let u = .5, v = 3 / TH;
        if (side === 2) { u = (j + a) / NX; v = 1 - (k + 1 - b) / NZ * TOP / TH; }
        else if (side === 4 && k === NZ - 1) { u = (j + a) / NX; v = 1 - (TOP + (1 - b) * FRONT) / TH; }
        uv.setXY(n, u, v);
      }
      const m = new THREE.Mesh(geo, mat);
      m.userData = { x: (j + .5) * tw - W / 2, y: -H / 2, z: (k + .5) * td - D / 2, v: new THREE.Vector3(), w: new THREE.Vector3(), drop: 0 };
      g.add(m); tiles.push(m);
    }
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.05, 9, 9), stone);
    pillar.position.y = -H - 4.5; g.add(pillar);
    return { mat, glow: 0, g, c, map, tiles, pillar, y: g.position.y, rise: 1, up: true, broken: false };
  });

  /* raft */
  const raftAt = P(.5, .835, Y, .45), RW = 6.3, RD = 1.9;
  const raft = new THREE.Group(); raft.position.copy(raftAt); scene.add(raft);
  {
    const wood = new THREE.MeshLambertMaterial({ color: '#8a5a2c' }), log = new THREE.CylinderGeometry(.24, .24, RW + .5, 9); log.rotateZ(PI / 2);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(log, wood); m.position.set(rnd(-.12, .12), -.26, (i - 2) * .48); raft.add(m); }
    const c = canvas(1536, 470); kilim(c.getContext('2d'), 0, 0, 1536, 470, '#a3182f', '#0e3672');
    const rug = new THREE.Mesh(new THREE.BoxGeometry(RW, .06, RD), new THREE.MeshLambertMaterial({ map: texture(c) })); raft.add(rug);
  }

  /* players: bodies are instanced, heads are their photos */
  const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 10);
  // baggy trousers: a wide seat, two legs and dark shoes in one shape
  const trousers = (() => {
    const list = [[lathe([[.001, .14], [.13, .15], [.215, .23], [.2, .33], [.15, .42]]), 1]];
    for (const x of [-.1, .1]) {
      const leg = lathe([[.05, .05], [.065, .06], [.115, .15], [.1, .24]]), shoe = new THREE.SphereGeometry(.075, 8, 5); leg.translate(x, 0, 0); shoe.scale(1, .6, 1.5); shoe.translate(x, .045, .04);
      list.push([leg, 1], [shoe, .12]);
    }
    const pos = [], nor = [], col = [];
    for (const [g, shade] of list) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count * 3; i++) col.push(shade); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  })();
  const arm = new THREE.CapsuleGeometry(.05, .2, 3, 7); arm.translate(0, -.12, 0);
  const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MAX); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const cloth = () => new THREE.MeshLambertMaterial();
  const parts = {
    legs: inst(trousers, new THREE.MeshLambertMaterial({ vertexColors: true })),
    body: inst(lathe([[.15, .38], [.18, .5], [.17, .62], [.07, .7], [.001, .7]]), cloth()),
    sash: inst(lathe([[.165, .35], [.19, .37], [.19, .45], [.165, .47]]), cloth()),
    armL: inst(arm, cloth()), armR: inst(arm, cloth()),
    ring: inst(new THREE.CircleGeometry(.29, 28), new THREE.MeshBasicMaterial({ color: '#fff' })),
    shade: inst(new THREE.CircleGeometry(.24, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false })),
  };
  const headGeo = new THREE.CircleGeometry(.255, 28), actors = new Map();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .15, 7, 1, true), new THREE.MeshLambertMaterial({ color: '#ffc52e', emissive: '#7a4a00', side: 2, flatShading: true }));
  crown.visible = false; scene.add(crown);
  let kingId = null;

  function nameTag(name) {
    const c = canvas(320, 64), g = c.getContext('2d'); g.font = `800 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = [...name].slice(0, 22).join(''); while (g.measureText(s).width > 270) s = [...s].slice(0, -1).join('');
    const w = g.measureText(s).width + 32;
    g.fillStyle = '#1b0b10d9'; g.beginPath(); g.roundRect(160 - w / 2, 6, w, 52, 26); g.fill(); g.fillStyle = '#fff'; g.fillText(s, 160, 33);
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), depthTest: false, transparent: true })); m.scale.set(1.7, .34, 1); m.renderOrder = 5; m.visible = false;
    return m;
  }
  function photo(a, src) {
    const c = canvas(128, 128), g = c.getContext('2d'); g.drawImage(face(a.id), 0, 0);
    const map = texture(c); a.head = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ map })); a.head.visible = false; scene.add(a.head);
    if (!src) return;
    const im = new Image(); im.onload = () => { if (!actors.has(a.id)) return; const s = min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128); map.needsUpdate = true; }; im.src = src;
  }
  function remove(a) {
    actors.delete(a.id); scene.remove(a.head, a.tag);
    for (const m of [a.head, a.tag]) { m.material.map.dispose(); m.material.dispose(); }
  }
  const spotOf = s => [...actors.values()].filter(a => a.spot === s);

  function add(p) {
    if (actors.has(p.id)) return;
    if (actors.size >= MAX) { const old = spotOf(0).sort((a, b) => a.seen - b.seen)[0]; if (!old) return; remove(old); }
    const side = random() < .5 ? -1 : 1;
    const a = { id: p.id, spot: 0, seen: clock, mode: 'stand', pos: new THREE.Vector3(side * 5, .4, raftAt.z), to: new THREE.Vector3(), from: new THREE.Vector3(), v: new THREE.Vector3(), roll: 0, tilt: 0, land: 0, act: 0, actAt: clock + rnd(1, 7), spin: 0, t: 0, s: .8, ts: .8, phase: random() * 6, tagUntil: 0,
      legs: new THREE.Color().setHSL(rnd(.05, .12), .3, rnd(.2, .5)), top: new THREE.Color().setHSL(random(), .55, .45), sash: new THREE.Color(KILIM[floor(random() * 4)]) };
    photo(a, p.avatar); a.tag = nameTag(p.name); scene.add(a.tag); actors.set(a.id, a);
    layout(0); jump(a, .7);
  }
  function jump(a, len = .75) { a.flip = random() < .45 ? (a.to.x < a.pos.x ? 1 : -1) : 0; a.from.copy(a.pos); a.mode = 'jump'; a.t = 0; a.len = len; a.seen = clock; }
  /** Finds the largest size at which everybody fits, then gives each a place. */
  function layout(s) {
    const list = spotOf(s), w = s ? W - .3 : RW - .4, d = s ? D - .35 : RD - .3, base = s ? platforms[s - 1].g.position : raftAt;
    let k = s ? 1 : .8, cols, rows;
    for (; ; k -= .03) { cols = max(1, floor(w / (.64 * k))); rows = max(1, floor(d / (.42 * k))); if (cols * rows >= list.length || k < .2) break; }
    const used = min(rows, ceil(list.length / cols));
    list.forEach((a, i) => {
      const r = floor(i / cols), n = min(cols, list.length - r * cols), gap = min(w / cols, .95);
      a.ts = k; a.row = r;
      a.to.set(base.x + (i % cols - (n - 1) / 2) * gap + (r % 2 && n === cols ? .12 * k : 0), (s ? platforms[s - 1].y : raftAt.y + .03), base.z + ((r + .5) / used - .5) * d * (used < rows ? .75 : 1) + (used === 1 ? .1 : 0));
    });
  }
  function move(id, spot) {
    const a = actors.get(id); if (!a || a.spot === spot || a.mode === 'fall') return;
    const was = a.spot; a.spot = spot; layout(was); layout(spot); jump(a); a.tagUntil = clock + 3; play('jump');
  }

  /* splashes, drops, confetti */
  const rings = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); m.visible = false; m.userData.t = 9; scene.add(m); return m; });
  const BITS = 700, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .03), new THREE.MeshBasicMaterial(), BITS); bits.frustumCulled = false; scene.add(bits);
  const bit = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: random() * 6, life: 0, g: 9, drag: 0 }));
  let nextBit = 0, nextRing = 0; const tmpC = new THREE.Color();
  for (let i = 0; i < BITS; i++) bits.setColorAt(i, tmpC.set('#fff'));
  function burst(x, y, z, n, color, v, up, g, life, drag = 0) {
    for (let i = 0; i < n; i++) { const b = bit[nextBit], a = random() * 6.28, r = random() * v; b.p.set(x, y, z); b.v.set(cos(a) * r, rnd(.4, 1) * up, sin(a) * r); b.g = g; b.life = life; b.drag = drag;
      bits.setColorAt(nextBit, tmpC.set(typeof color === 'string' ? color : color[floor(random() * color.length)])); nextBit = (nextBit + 1) % BITS; }
    bits.instanceColor.needsUpdate = true;
  }
  function splash(x, z, big, quiet) {
    const r = rings[nextRing++ % rings.length]; r.position.set(x, .05, z); r.userData.t = 0; r.userData.s = big ? 1.5 : .8; r.visible = true;
    burst(x, .1, z, big ? 14 : 5, ['#ffffff', '#d8fbff', '#a9ecf2'], 1.6, big ? 5.5 : 3.5, 11, 1.4); if (big) burst(x, .1, z, 9, '#ffffff', .35, 8.5, 12, 1.5); if (!quiet) play('splash');
  }

  let clock = 0, shaking = 0; const drops = [], events = [];
  function round(options, m) {
    mood(m); focus();
    platforms.forEach((p, i) => {
      p.glow = 0; events.push({ at: clock + .3 + i * .12, run: () => { splash(p.g.position.x - .8, p.g.position.z + 1.2, true, true); splash(p.g.position.x + .8, p.g.position.z + 1.2, true, true); } });
      paintPlatform(p.c.getContext('2d'), i, options[i]); p.map.needsUpdate = true;
      for (const t of p.tiles) { const u = t.userData; u.state = 0; t.visible = true; t.position.set(u.x, u.y, u.z); t.rotation.set(0, 0, 0); t.scale.setScalar(1); }
      p.broken = false; p.sink = 0; p.pillar.visible = true; p.pillar.position.y = -H - 4.5; p.g.visible = true; p.rise = -i * .12; p.up = true; p.g.position.y = -9;
    });
  }
  const hide = () => platforms.forEach(p => { if (p.up) { p.up = false; p.rise = 0; } });

  /** Breaks the wrong platforms one after another. Players go with the tile they stand on. Returns seconds taken. */
  function smash(right, onFall) {
    let start = clock + .1;
    [0, 1, 2, 3].filter(i => i !== right - 1).forEach(i => {
      const p = platforms[i], people = spotOf(i + 1), len = min(4.2, 1.5 + people.length * .11);
      const corner = random() < .5 ? -1 : 1;
      const order = [...p.tiles].sort((a, b) => (a.userData.x - b.userData.x) * corner + rnd(-1.1, 1.1));
      events.push({ at: start, run() { p.broken = true; play('crack'); cam.jolt = .16; focus(new THREE.Vector3(p.g.position.x * .3, p.y, p.g.position.z), .04); burst(p.g.position.x, p.y - .5, p.g.position.z + 1, 26, ['#e8d3ae', '#b39b7d', '#fff3da'], 2.4, 3, 8, 1.1); for (const t of p.tiles) t.scale.set(.93, .97, .93); } });
      order.forEach((t, n) => { t.userData.drop = start + .3 + n / order.length * len; t.userData.state = 1; });
      const near = new Map();
      for (const a of people) { let best, bd = 1e9; for (const t of p.tiles) { const d = (p.g.position.x + t.userData.x - a.to.x) ** 2 + (p.g.position.z + t.userData.z - a.to.z) ** 2; if (d < bd) { bd = d; best = t; } } near.set(best, [...(near.get(best) || []), a]); }
      for (const [t, list] of near) list.forEach((a, n) => drops.push({ at: t.userData.drop + n * .07, a, onFall }));
      events.push({ at: start + .3 + len, run() { p.sink = 1; cam.jolt = .09; } });
      start += len * .8 + .35;
    });
    return start - clock + 1.4;
  }
  function cheer(right) {
    const p = platforms[right - 1].g.position; platforms[right - 1].glow = 1; focus(new THREE.Vector3(p.x * 1.6, p.y + .4, p.z), .17);
    for (let i = 0; i < 3; i++) events.push({ at: clock + .5 + i * .75, run: () => firework(rnd(-3, 3), p.y + rnd(2.2, 3.6), -4) });
    for (const a of spotOf(right)) { a.mode = 'cheer'; a.t = 0; a.tagUntil = clock + 5; }
    for (let i = 0; i < 4; i++) events.push({ at: clock + i * .35, run: () => burst(p.x + rnd(-1.5, 1.5), p.y + 1, p.z + .5, 45, [...KILIM, '#ffc52e', '#fff'], 2.4, 6.5, 5, 3.2, 1.2) });
    play('win');
  }
  function firework(x, y, z) {
    const c = [KILIM[floor(random() * 4)], '#ffc52e', '#ffffff'];
    for (let i = 0; i < 46; i++) { const b = bit[nextBit], a = random() * 6.28, u = rnd(-1, 1), r = Math.sqrt(1 - u * u) * 5; b.p.set(x, y, z); b.v.set(cos(a) * r, u * 5, sin(a) * r * .4); b.g = 2.2; b.life = rnd(.9, 1.5); b.drag = 2; bits.setColorAt(nextBit, tmpC.set(c[i % 3])); nextBit = (nextBit + 1) % BITS; }
    bits.instanceColor.needsUpdate = true; play('boom');
  }
  function home() { focus();
    const back = [...actors.values()].filter(a => a.spot); for (const a of back) { a.spot = 0; a.roll = a.tilt = 0; }
    layout(0); back.forEach(a => jump(a, rnd(.7, 1.15)));
  }

  /* frame */
  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), headQ = new THREE.Quaternion();
  const ease = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
  const ease2 = x => x * x * (3 - 2 * x);
  function stepActor(a, dt) {
    a.s += (a.ts - a.s) * min(1, dt * 8); let lift = 0, arms = .25, armR; a.squash = 1; a.slide = 0; if (a.land > 0) { a.land = max(0, a.land - dt * 3.4); a.squash = 1 - sin(a.land * PI * 2) * .24 * a.land; }
    if (a.mode === 'jump') {
      a.t = min(1, a.t + dt / a.len); a.pos.lerpVectors(a.from, a.to, a.t);
      a.pos.y += 4 * a.t * (1 - a.t) * (1 + Math.abs(a.to.y - a.from.y) * .3); arms = 2.6 * sin(a.t * PI) + .25;
      a.roll = a.flip * ease2(a.t) * PI * 2; a.squash = 1 + sin(a.t * PI) * .14;
      if (a.t === 1) { a.mode = 'stand'; a.roll = 0; a.land = 1; burst(a.pos.x, a.pos.y + .08, a.pos.z + .1, 4, '#fff3da', 1.5, 1.1, 5, .45); }
    } else if (a.mode === 'fall') {
      a.v.y -= G * dt; a.pos.addScaledVector(a.v, dt); a.roll += a.spin * dt; arms = 2.4 + sin(clock * 28 + a.phase) * .6;
      if (a.pos.y < -.3 && a.v.y < 0) { splash(a.pos.x, a.pos.z, true); a.mode = 'swim'; a.t = 0; a.roll = 0; a.pos.y = -2; }
    } else if (a.mode === 'swim') {
      a.t += dt; a.pos.y += ((-.42 * a.s + sin(clock * 3 + a.phase) * .05) - a.pos.y) * min(1, max(0, a.t - .35) * dt * 9); arms = 2.3 + sin(clock * 9 + a.phase) * .4; a.roll = sin(clock * 2 + a.phase) * .12;
    } else {
      a.pos.lerp(a.to, min(1, dt * 7));
      if (a.mode === 'cheer') {
        a.t += dt;
        if (a.t < 1.3) { lift = Math.abs(sin(clock * 7 + a.phase)) * .42 * a.s; arms = 2.7; a.roll *= .8; }
        else { // halparkê: hands joined, everyone on the same beat
          const b = a.t * PI * 2; lift = Math.abs(sin(b)) * .15 * a.s; a.slide = sin(b / 2) * .2 * a.s; a.roll = -sin(b / 2) * .13; arms = 1.42 + sin(b) * .22; a.squash = 1 - Math.abs(cos(b)) * .07;
        }
      } else if (a.spot && platforms[a.spot - 1].broken) { lift = Math.abs(sin(clock * 13 + a.phase)) * .13; arms = 2.2 + sin(clock * 27 + a.phase) * .7; a.roll = sin(clock * 21 + a.phase) * .16; }
      else if (clock > a.actAt) {   // now and then somebody waves or hops
        if (!a.act) a.act = random() < .6 ? 1 : 2; const t = clock - a.actAt;
        if (a.act === 1) armR = 2.6 + sin(t * 15) * .4; else lift = Math.abs(sin(t * 6)) * .24 * a.s;
        if (t > 1.05) { a.act = 0; a.actAt = clock + rnd(3, 11); }
      } else { lift = Math.abs(sin(clock * 3 + a.phase)) * .025; arms = .25 + sin(clock * 3 + a.phase) * .06; }
      if (shaking && a.spot) { a.roll = sin(clock * 34 + a.phase) * .05; arms = 1.6 + sin(clock * 24 + a.phase) * .3; } else if (a.mode === 'stand' && !(a.spot && platforms[a.spot - 1].broken)) a.roll *= .8;
    }
    return [lift, arms, armR ?? arms];
  }
  function draw(dt) {
    clock += dt; moveCamera(dt); nature(dt); water.material.uniforms.t.value = clock;
    for (let i = events.length; i--;) if (events[i].at <= clock) events.splice(i, 1)[0].run();
    for (let i = drops.length; i--;) if (drops[i].at <= clock) { const { a, onFall } = drops.splice(i, 1)[0]; if (actors.get(a.id) !== a) continue; a.mode = 'fall'; a.v.set(rnd(-.7, .7), 3.6, rnd(.1, .9)); a.spin = rnd(3, 7) * (random() < .5 ? -1 : 1); a.tagUntil = clock + .75; play('fall'); onFall?.(a.id); }

    platforms.forEach((p, i) => {
      if (p.up && p.rise < 1) { p.rise = min(1, p.rise + dt / .9); p.g.position.y = p.y - 9 * (1 - (p.rise > 0 ? ease(p.rise) : 0)); }
      else if (!p.up && p.rise < 1) { p.rise = min(1, p.rise + dt / .7); p.g.position.y = p.y - 9 * p.rise ** 2; if (p.rise === 1) p.g.visible = false; }
      const x = shaking && !p.broken ? sin(clock * 55 + i * 2) * .035 : 0;
      p.mat.emissive.set('#ffb51e').multiplyScalar(p.glow ? .2 + .16 * sin(clock * 7) : 0);
      if (p.sink) p.pillar.position.y -= dt * 7;
      for (const t of p.tiles) { const u = t.userData; if (!u.state) { t.position.x = u.x + x; continue; }
        if (u.state === 1) { const left = u.drop - clock; t.position.x = u.x + x; if (left < .3) t.position.x = u.x + sin(clock * 70) * .03; if (left <= 0) { u.state = 2; u.v.set(rnd(-.8, .8), rnd(0, 1.4), rnd(-.2, .8)); u.w.set(rnd(-4, 4), rnd(-2, 2), rnd(-4, 4)); play('crack'); burst(p.g.position.x + u.x, p.g.position.y - .4, p.g.position.z + u.z, 3, [KILIM[i], DARK[i], '#ffc52e'], 1.5, 2, 9, 1); } }
        else if (u.state === 2) { u.v.y -= G * dt; t.position.addScaledVector(u.v, dt); t.rotation.x += u.w.x * dt; t.rotation.y += u.w.y * dt; t.rotation.z += u.w.z * dt; if (p.g.position.y + t.position.y < -.6) { u.state = 3; t.visible = false; splash(p.g.position.x + t.position.x, p.g.position.z + t.position.z, false); } } }
    });
    raft.position.y = raftAt.y + sin(clock * 1.3) * .03; raft.rotation.z = sin(clock * .9) * .006;

    let n = 0; const per = [0, 0, 0, 0, 0]; for (const a of actors.values()) per[a.spot]++;
    crown.visible = false;
    for (const a of actors.values()) {
      const [lift, arms, wave] = stepActor(a, dt), s = a.s, sq = a.squash, y = a.pos.y + lift, x = a.pos.x + a.slide;
      q.setFromEuler(e.set(0, 0, a.roll)); M.compose(v.set(x, y + .5 * s * sq, a.pos.z), q, sc.set(s * (2 - sq), s * sq, s * (2 - sq))); B.multiplyMatrices(M, L.makeTranslation(0, -.5, 0));
      for (const k of ['legs', 'body', 'sash']) parts[k].setMatrixAt(n, B);
      parts.legs.setColorAt(n, a.legs); parts.body.setColorAt(n, a.top); parts.sash.setColorAt(n, a.sash);
      for (const [k, d] of [['armL', -1], ['armR', 1]]) { L.makeRotationZ(d * (d > 0 ? wave : arms)).setPosition(d * .19, .62, .02); parts[k].setMatrixAt(n, M.multiplyMatrices(B, L)); parts[k].setColorAt(n, a.top); }
      v.set(0, .94, .06).applyMatrix4(B); headQ.copy(camera.quaternion).multiply(q);
      a.head.position.copy(v); a.head.quaternion.copy(headQ); a.head.scale.setScalar(s); a.head.visible = true;
      a.head.position.z += .012; parts.ring.setMatrixAt(n, M.compose(v, headQ, sc.setScalar(s)));
      const ground = a.mode === 'stand' || a.mode === 'cheer'; parts.shade.setMatrixAt(n, M.compose(v.set(a.pos.x, a.to.y + .015, a.pos.z), q.identity(), sc.setScalar(ground ? s : 0)));
      a.tag.visible = clock < a.tagUntil && (per[a.spot] <= 10 || a.mode === 'fall') || (a.spot > 0 && per[a.spot] <= 3 && a.mode !== 'swim');
      if (a.tag.visible) a.tag.position.set(a.pos.x, y + 1.42 * s + (per[a.spot] > 2 && a.phase > 3 ? .3 : 0), a.pos.z + .1);
      if (a.id === kingId) { crown.visible = true; crown.position.set(x - sin(a.roll) * .75 * s, y + 1.27 * s * sq, a.pos.z + .1); crown.scale.setScalar(s * 1.1); crown.rotation.z = a.roll; }
      n++;
    }
    for (const m of Object.values(parts)) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const r of rings) if (r.visible) { r.userData.t += dt * 1.5; const t = r.userData.t; r.scale.setScalar(.2 + t * r.userData.s); r.material.opacity = max(0, .8 - t * .8); if (t > 1) r.visible = false; }
    bit.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.v.y -= b.g * dt; if (b.drag) b.v.multiplyScalar(1 - b.drag * dt); b.p.addScaledVector(b.v, dt); b.r += dt * 6; if (b.p.y < 0) b.life = 0; }
      M.compose(b.p, q.setFromEuler(e.set(b.r, b.r * .7, 0)), sc.setScalar(b.life > 0 ? min(1, b.life * 2) : 0)); bits.setMatrixAt(i, M); }); bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  mood(0); platforms.forEach(p => { p.g.visible = false; });
  return { draw, round, hide, smash, cheer, home, add, move, has: id => actors.has(id), shake: x => { shaking = x; }, king: id => { kingId = id; },
    clear: keep => { for (const a of [...actors.values()]) if (!keep(a.id)) remove(a); layout(0); },
    lean: () => focus(new THREE.Vector3(0, 2.5, 0), .06),
    chipAt: i => { const p = platforms[i]; return screen(chipV.set(p.g.position.x - W / 2 + .3, p.y - H, D / 2 + p.g.position.z)); },
    inside: () => Object.fromEntries([...actors.values()].map(a => [a.id, [a.spot, a.mode]])) };
}
