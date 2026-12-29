import * as THREE from './vendor/three.module.min.js';
import RAPIER from './vendor/rapier.mjs';
import { createSim, STEP } from './sim.js';
import { createHelper } from './helper.js';
import { createView, GRAN } from './view.js';
import { wake, play, mute } from './sound.js';

const $ = id => document.getElementById(id), { max, min, floor, random } = Math;
const KEYS = [{ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', grab: ['KeyE'], jump: ['Space'] }, { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', grab: ['Enter', 'NumpadEnter'], jump: ['Slash'] }];
const down = new Set(), hit = new Set(), padWas = {};
let sim, helper, view, mode = 0, playing = false, bank = 0, time = 0, last = 0, cut = true, before, now;

const LINES = {
  alone: ['زۆر قورسە! وەرە!', 'بە تەنها ناتوانم!', 'یارمەتیم بدە!'], both: ['یەک، دوو، سێ!', 'هەڵیگرە!', 'ئامادەی؟ با بڕۆین!'], hit: ['وای دیوارەکە!', 'ئاگات لێ بێت!', 'لای چەپ! نا، ڕاست!', 'هێواش!'],
  stuck: ['وەستە! گیری کردووە!', 'مەیڕاکێشە!', 'بگەڕێوە! بگەڕێوە!'], tumble: ['ئای پشتم!', 'خلیسکام!', 'وای دایکە!'], loaded: ['دەستت خۆش!', 'یەکی تر!', 'جێی خۆی گرت!'], miss: ['هیچ لێرە نییە!'],
  gran: ['کوڕم، ئاگات لێ بێت!', 'ئەوە جیازی بووکێنیم بوو!', 'وای ماڵم وێران بوو!', 'هێواش کوڕم، هێواش!'], hello: ['بەخێربێن! سەرەتا چا بخۆنەوە!'], bye: ['خوا دەستتان خۆش بکات!'],
};
const bubbles = [0, 1, 2].map(i => { const d = document.createElement('div'); d.className = 'say p' + i; $('says').append(d); return { d, left: 0, quiet: 0 }; });
function speak(who, kind, sure) { const b = bubbles[who]; if (!sure && (b.left > 0 || b.quiet > 0)) return; const l = LINES[kind]; b.d.textContent = l[floor(random() * l.length)]; b.left = 1.9; b.quiet = 3.2; b.d.classList.add('on'); play('talk', [150, 205, 290][who]); }

const snap = () => ({ players: sim.players.map(p => { const t = p.body.translation(), v = p.body.linvel(); return { p: new THREE.Vector3(t.x, t.y - .82, t.z), yaw: p.yaw, v }; }), items: sim.items.map(i => { const t = i.body.translation(), r = i.body.rotation(); return { p: new THREE.Vector3(t.x, t.y, t.z), q: new THREE.Quaternion(r.x, r.y, r.z, r.w) }; }) });

function start(players) {
  mode = players; sim = createSim(RAPIER); helper = mode === 1 ? createHelper(sim, sim.players[1], sim.players[0]) : null;
  for (let i = 0; i < 20; i++) sim.step([{}, {}]);
  before = now = snap(); cut = true; playing = true; bank = 0; shakes.fill(0); $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('p2').hidden = mode === 1; list(); setTimeout(() => playing && speak(2, 'hello', true), 1200);
}
const shakes = [0, 0, 0];

/* controls */
addEventListener('keydown', e => { if (e.target.closest?.('button') && ['Enter', 'Space'].includes(e.code) && !playing) return; if (playing && /^(Arrow|Space|Enter|Slash)/.test(e.code)) e.preventDefault(); if (!e.repeat) hit.add(e.code); down.add(e.code); wake(); if (e.code === 'KeyR' && sim && !e.repeat) start(mode); if (e.code === 'KeyM' && !e.repeat) $('mute').click(); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
function pad(i) {
  let g; try { g = [...navigator.getGamepads()].filter(Boolean)[i]; } catch {} if (!g) return {};
  const dz = v => Math.abs(v) < .2 ? 0 : v, b = g.buttons.map(x => x.pressed), was = padWas[i] || []; padWas[i] = b;
  return { x: dz(g.axes[0]) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), z: dz(g.axes[1]) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), grab: (b[2] && !was[2]) || (b[7] && !was[7]), jump: b[0] && !was[0] };
}
function keys(k, p) { return { x: (down.has(k.right) - down.has(k.left)) + (p.x || 0), z: (down.has(k.down) - down.has(k.up)) + (p.z || 0), grab: k.grab.some(c => hit.has(c)) || p.grab, jump: k.jump.some(c => hit.has(c)) || p.jump }; }
function read() {
  const a = keys(KEYS[0], pad(0)), b = keys(KEYS[1], pad(1)); hit.clear();
  return mode === 1 ? [{ x: a.x + b.x, z: a.z + b.z, grab: a.grab || b.grab, jump: a.jump || b.jump }] : [a, b];
}

/* what happened */
function react(events) {
  for (const e of events) {
    const at = e.item && now.items[sim.items.indexOf(e.item)].p;
    if (e.type === 'grab') { play('grab'); if (!e.item.light) speak(e.n, e.item.holders.length > 1 ? 'both' : 'alone'); }
    else if (e.type === 'drop' || e.type === 'slip') play('drop');
    else if (e.type === 'miss') { play('miss'); }
    else if (e.type === 'jump') play('jump');
    else if (e.type === 'hit') { const k = min(1, e.kick / 5); play('hit', k); view.puff(at.x, at.y - .2, at.z, 3 + k * 8); view.shake(k * .1); shakes[sim.items.indexOf(e.item)] = 1; if (e.harm > 1.5) { speak(random() < .4 ? 2 : e.item.holders[0]?.n ?? 0, random() < .5 || !e.item.holders.length ? 'gran' : 'hit'); } list(e.item); }
    else if (e.type === 'tumble' || e.type === 'squash') { play('tumble'); const p = now.players[e.n].p; view.puff(p.x, p.y + .2, p.z, 9); view.shake(.05); speak(e.n, 'tumble', true); }
    else if (e.type === 'loaded') { play('loaded'); speak(floor(random() * 2), 'loaded'); list(); }
    else if (e.type === 'win') finish();
  }
  for (const p of sim.players) if (p.pull > .35) speak(1 - p.n, 'stuck');
}
function list(struck) {
  $('items').replaceChildren(...sim.items.map(i => { const li = document.createElement('li'); li.className = (i.loaded ? 'ok' : '') + (i === struck ? ' struck' : ''); const n = document.createElement('b'), bar = document.createElement('i'), f = document.createElement('u'); n.textContent = i.name; f.style.width = i.health + '%'; f.style.background = i.health > 60 ? '#4f9a4a' : i.health > 30 ? '#e0a020' : '#c93a2a'; bar.append(f); li.append(n, bar); li.title = `${Math.round(i.health)}%`; return li; }));
}
const clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;
function finish() {
  play('win'); speak(2, 'bye', true); const care = sim.items.reduce((s, i) => s + i.health, 0) / sim.items.length, stars = 1 + (care > 55) + (care > 75 && sim.time < 150);
  setTimeout(() => { playing = false; $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('result').textContent = `${clock(sim.time)} and everything is ${Math.round(care)}% in one piece.`; $('verdict').textContent = care > 75 ? 'Professional movers!' : care > 55 ? 'Not bad. Grandma noticed.' : 'Grandma is calling your mother.'; $('end').hidden = false; $('again').focus(); }, 2300);
}

/* one picture */
const lerpYaw = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; let steps = [0, 0];
function frame(t) {
  requestAnimationFrame(frame); const dt = min(.1, max(0, (t - last) / 1000)); last = t; time += dt;
  if (!before) return;
  if (playing) {
    bank += dt; let n = 0;
    while (bank >= STEP && n++ < 7) { bank -= STEP; const a = window.wara.pilot ? [window.wara.pilot(), {}] : read(); if (helper) a[1] = helper(); before = now; const ev = sim.step(a).slice(); now = snap(); react(ev); }
    if (n >= 7) bank = 0; $('time').textContent = clock(sim.time);
  }
  const k = playing ? bank / STEP : 1;
  const st = { time, cut, intro: !$('menu').hidden, carrying: sim.players.some(p => p.item), granTalk: bubbles[2].left, granYaw: 0,
    items: now.items.map((o, i) => ({ pos: o.p.clone().lerpVectors(before.items[i].p, o.p, k), q: before.items[i].q.clone().slerp(o.q, k), shake: shakes[i] = max(0, shakes[i] - dt * 2) })),
    players: now.players.map((o, i) => { const p = sim.players[i], it = p.item; return { pos: new THREE.Vector3().lerpVectors(before.players[i].p, o.p, k), yaw: lerpYaw(before.players[i].yaw, o.yaw, k), vx: o.v.x, vy: o.v.y, vz: o.v.z, ground: p.ground && !p.air, stun: p.stun, strain: p.strain, time, talk: bubbles[i].left, light: it?.light, half: it?.half[0], grip: null }; }) };
  sim.players.forEach((p, i) => { if (!p.item) return; const j = sim.items.indexOf(p.item), s = st.items[j]; st.players[i].grip = new THREE.Vector3(...p.grip).applyQuaternion(s.q).add(s.pos); });
  st.granYaw = Math.atan2(st.players[0].pos.x - GRAN[0], st.players[0].pos.z - GRAN[2]); if (st.players[0].pos.y > 1.5) st.granYaw = .3;
  st.players.forEach((p, i) => { if (p.ground && Math.hypot(p.vx, p.vz) > .8) { steps[i] += dt * Math.hypot(p.vx, p.vz); if (steps[i] > 1) { steps[i] = 0; play('step'); } } });
  view.draw(st, dt); cut = false;
  bubbles.forEach((b, i) => { b.left -= dt; b.quiet -= dt; if (b.left <= 0) b.d.classList.remove('on'); const p = i < 2 ? st.players[i].pos : { x: GRAN[0], y: -.05, z: GRAN[2] }, [x, y] = view.screen(p.x, p.y + 1.75, p.z); b.d.style.left = max(.08, min(.92, x)) * 100 + '%'; b.d.style.top = max(.12, y) * 100 + '%'; });
}

$('one').onclick = () => { wake(); start(1); }; $('two').onclick = () => { wake(); start(2); }; $('again').onclick = () => start(mode); $('back').onclick = () => { $('end').hidden = true; $('hud').hidden = true; $('menu').hidden = false; };
let quiet = false; $('mute').onclick = e => { quiet = !quiet; mute(quiet); $('mute').textContent = quiet ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); }; $('restart').onclick = e => { e.currentTarget.blur(); start(mode); };
try {
  await Promise.all([RAPIER.init(), document.fonts.load('900 40px Vazirmatn', 'شو').catch(() => {})]);
  sim = createSim(RAPIER); view = createView($('view'), $('stage')); for (let i = 0; i < 40; i++) sim.step([{}, {}]); before = now = snap();
  $('one').disabled = $('two').disabled = false; $('loading').hidden = true; requestAnimationFrame(frame);
  window.wara = { get sim() { return sim; }, get view() { return view; }, get playing() { return playing; }, down, hit };
} catch (e) { console.error(e); $('loading').textContent = 'The game could not start in this browser. Try Chrome on a computer.'; }
