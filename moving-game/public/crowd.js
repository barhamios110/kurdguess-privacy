// People who walk beside the roads. Only for the eye: they are worked out from the clock, so everybody sees about the same ones.
import * as THREE from './vendor/three.module.min.js';
import { lines, HALF, pushOut } from './map.js';
const { sin, cos, PI, abs, hypot, max, min } = Math;
export function createCrowd() {
  const group = new THREE.Group(), walkers = []; let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const l of lines) { const n = l.closed ? (l.length > 400 ? 14 : 8) : 6, top = l.closed ? l.length : min(l.length - 12, 190); for (let i = 0; i < n; i++) walkers.push({ l, top, s: rnd() * top, dir: rnd() < .5 ? 1 : -1, off: (rnd() < .5 ? 1 : -1) * (HALF + 1.15 + rnd() * .5), v: .9 + rnd() * .7, k: rnd() * 9, size: .86 + rnd() * .2, away: 0, hop: 0 }); }
  const N = walkers.length, part = (g, colour) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .85 }), N); walkers.forEach((w, i) => m.setColorAt(i, new THREE.Color(colour(w, i)))); m.frustumCulled = false; group.add(m); return m; };
  const shirts = ['#b5533c', '#3f6f8f', '#7d8b45', '#c99a3a', '#7a4d78', '#e6dcc8', '#4a4f5c', '#2f7f74'], hats = ['#241a14', '#3b2a1c', '#f1ece0', '#8f2a20', '#2f4a63'];
  const body = part(new THREE.CapsuleGeometry(.25, .5, 5, 14), () => shirts[rnd() * shirts.length | 0]), head = part(new THREE.SphereGeometry(.23, 18, 14), () => ['#d99a6c', '#c98a5c', '#e2ab80'][rnd() * 3 | 0]), hair = part(new THREE.SphereGeometry(.245, 18, 10, 0, PI * 2, 0, PI * .5), () => hats[rnd() * hats.length | 0]), legs = [0, 1].map(() => part(new THREE.CapsuleGeometry(.085, .34, 4, 8), () => '#4b4238')), arms = [0, 1].map(() => part(new THREE.CapsuleGeometry(.06, .36, 4, 8), (w, i) => { const c = new THREE.Color(); body.getColorAt(i, c); return c; })); body.castShadow = true;
  const o = new THREE.Object3D(), base = new THREE.Matrix4(), m = new THREE.Matrix4(); o.rotation.order = 'YXZ'; const set = (mesh, i, x, y, z, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.updateMatrix(); mesh.setMatrixAt(i, m.multiplyMatrices(base, o.matrix)); };
  /** truck: { x, z, a, v }. Whoever stands in the way jumps aside. */
  function update(time, dt, truck, look) {
    walkers.forEach((w, i) => {
      const { l } = w; let s = w.s + w.dir * w.v * time, dir = w.dir; if (l.closed) s = ((s % w.top) + w.top) % w.top; else { const t = w.top - 14; s = ((s % (2 * t)) + 2 * t) % (2 * t); if (s > t) { s = 2 * t - s; dir = -dir; } s += 14; }
      const q = l.at(s, w.off + w.away * Math.sign(w.off)), dx = q.x - truck.x, dz = q.z - truck.z, near = hypot(dx, dz), seen = abs(q.x - look.x) + abs(q.z - look.z) < 120; let yaw = q.a + (dir < 0 ? -PI / 2 : PI / 2);
      if (near < 4.6 && abs(truck.v) > 2.5 && !w.hop) w.hop = 1; w.away += ((near < 6 ? 2.4 : 0) - w.away) * min(1, dt * (near < 6 ? 7 : .8)); w.hop = max(0, w.hop - dt * 1.7); if (near < 7) yaw = Math.atan2(-dx, -dz);
      const [x, z] = pushOut(q.x, q.z, .3), up = sin(w.hop * PI) * .7, step = near < 7 && !w.hop ? 0 : sin(time * w.v * 5.2 + w.k), scare = w.hop > 0 ? 1 : 0;
      o.position.set(x, up + abs(step) * .035, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(seen ? w.size : .0001); o.updateMatrix(); base.copy(o.matrix); o.scale.setScalar(1);
      set(body, i, 0, .86, 0); set(head, i, 0, 1.47, 0); set(hair, i, 0, 1.5, -.015, -.22); legs.forEach((g, k) => { const a = step * (k ? 1 : -1) * .55; set(g, i, k ? .12 : -.12, .28, sin(a) * -.2, a); }); arms.forEach((g, k) => { const a = scare ? 2.7 : step * (k ? -1 : 1) * .6; set(g, i, k ? .32 : -.32, scare ? 1.4 : .93, scare ? 0 : sin(a) * -.18, a, scare ? 0 : (k ? .16 : -.16)); });
    });
    for (const g of group.children) g.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}
