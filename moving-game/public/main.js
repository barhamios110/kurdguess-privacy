// One job from start to end: the phone, the house, the road, the workshop, the money.
import * as THREE from './vendor/three.module.min.js';
import RAPIER from './vendor/rapier.js';
import { createSim, STEP } from './sim.js';
import { createHelper } from './helper.js';
import { house, workshop, PLANS } from './level.js';
import { JOBS, PLACES, PERKS, PAINTS, isOpen, calling, bill } from './jobs.js';
import { createDrive, ropeMan } from './drive.js';
import { createView } from './view.js';
import { setPaint } from './art.js';
import { wake, play, mute, engine } from './sound.js';

const $ = id => document.getElementById(id), { max, min, floor, random, round, hypot, abs } = Math, el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const KEYS = [{ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', grab: ['KeyE'], jump: ['Space'], high: 'KeyR', low: 'KeyF' }, { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', grab: ['Enter', 'NumpadEnter'], jump: ['Slash'], high: 'KeyP', low: 'KeyL' }];
const HINTS = {
  house: [[['W A S D', 'walk'], ['E', 'grab'], ['R', 'up'], ['F', 'down'], ['Space', 'jump']], [['Arrows', 'walk'], ['Enter', 'grab'], ['P', 'up'], ['L', 'down'], ['/', 'jump']]],
  drive: [[['W', 'go'], ['S', 'brake'], ['A D', 'steer'], ['Space', 'horn']], [['Enter', 'hold the ropes'], ['/', 'horn']]],
  shop: [[['W A S D', 'walk'], ['E', 'grab, hit'], ['R', 'up'], ['F', 'down'], ['Space', 'jump']], [['Arrows', 'walk'], ['Enter', 'grab, hit'], ['P', 'up'], ['L', 'down'], ['/', 'jump']]],
};
const LINES = {
  alone: ['زۆر قورسە! وەرە!', 'بە تەنها ناتوانم!', 'یارمەتیم بدە!'], both: ['یەک، دوو، سێ!', 'هەڵیگرە!', 'ئامادەی؟ با بڕۆین!'], hit: ['وای دیوارەکە!', 'ئاگات لێ بێت!', 'لای چەپ! نا، ڕاست!', 'هێواش!'],
  stuck: ['وەستە! گیری کردووە!', 'مەیڕاکێشە!', 'بگەڕێوە! بگەڕێوە!'], tumble: ['ئای پشتم!', 'خلیسکام!', 'وای دایکە!'], loaded: ['دەستت خۆش!', 'یەکی تر!', 'جێی خۆی گرت!'],
  up: ['بەرزی بکەرەوە!', 'بەرزتر! بەرزتر!'], down: ['هێواش دایبنێ!', 'نزمی بکەرەوە!'],
  fell: ['کەوت! کەوت!', 'وەستە! شتەکە کەوت!', 'بگەڕێوە!'], back: ['هێنامەوە!', 'تەواو، بڕۆ!'], bump: ['هێواش! پشتم!', 'چاڵ! چاڵ!'], crash: ['چاوت لە ڕێگا بێت!', 'وای ئۆتۆمبێلەکەم!'], rope: ['توند گرتوومە!', 'دەستم ماندوو بوو!'], sheep: ['مەڕ! مەڕ! هۆڕن لێدە!'], goat: ['بزن! بزن! هۆڕن لێدە!'], cow: ['مانگا! هۆڕن لێدە!'], hen: ['مریشک! مریشک!'], ice: ['سەهۆڵ! خلیسکاین!', 'وای! وای! وای!'], cone: ['ئەوە چی بوو؟', 'دوایی چاکی دەکەین!'], animal: ['بزنەکە بگرە!', 'هۆی! مەڕۆ!'],
  great: ['دەستم زێڕە!', 'وەستای ڕاستەقینە!'], ouch: ['ئای پەنجەم!', 'چەکوشەکە تاوانبارە!'], fixed: ['وەک نوێ!', 'تەواو! جوانە!'],
  guest: ['ئاگات لێ بێت!', 'وای ماڵم وێران بوو!', 'هێواش، هێواش!', 'ئەوە زۆر گرانە!'], hello: ['بەخێربێن! سەرەتا چا بخۆنەوە!', 'سوپاس کە هاتن!'], bye: ['خوا دەستتان خۆش بکات!'],
};
const saved = (() => { try { return JSON.parse(localStorage.getItem('wara1')) || {}; } catch { return {}; } })(), game = { money: saved.money || 0, stars: saved.stars || {}, perks: saved.perks || {}, paint: saved.paint || 'teal', paints: saved.paints || ['teal'] };
const paintNow = () => setPaint(PAINTS.find(p => p[0] === game.paint)?.[1] ?? PAINTS[0][1]); let town = 0;
const save = () => { try { localStorage.setItem('wara1', JSON.stringify(game)); } catch {} };
const iqd = v => round(v).toLocaleString('en-US') + ' IQD', clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;
const down = new Set(), hit = new Set(), padWas = {};
let view, sim, drive, helper, mode = 2, phase = 'menu', live = false, bank = 0, time = 0, last = 0, before, now, job = JOBS[0], load = [], spent = {}, after = {}, busy = false, ringing = 0;

/* speech */
const bubbles = [0, 1, 2].map(i => { const d = el('div', '', 'say p' + i); $('says').append(d); return { d, left: 0, quiet: 0 }; });
function speak(who, kind, sure, text) { const b = bubbles[who]; if (!sure && (b.left > 0 || b.quiet > 0)) return; const l = LINES[kind]; b.d.textContent = text ?? l[floor(random() * l.length)]; b.left = text ? 2.8 : 1.9; b.quiet = 3.4; b.d.classList.add('on'); play('talk', [150, 205, job.person.woman ? 290 : 175][who]); }
const hush = () => bubbles.forEach(b => { b.left = b.quiet = 0; b.d.classList.remove('on'); });

/* pictures of a moment, to blend between two steps */
const V = t => new THREE.Vector3(t.x, t.y, t.z), Q = r => new THREE.Quaternion(r.x, r.y, r.z, r.w);
const snapRoom = () => ({ players: sim.players.map(p => { const t = p.body.translation(); return { p: new THREE.Vector3(t.x, t.y - .82, t.z), yaw: p.yaw, v: p.body.linvel() }; }), items: sim.items.map(i => ({ p: V(i.body.translation()), q: Q(i.body.rotation()) })) });
const Y = new THREE.Vector3(0, 1, 0);
const snapRoad = () => ({ truck: { ...drive.truck }, items: drive.items.map(i => i.body ? { inside: true, p: V(i.body.translation()), q: Q(i.body.rotation()) } : { p: V(i.ground), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1).applyAxisAngle(Y, i.ground.a), i.ground.turn).multiply(new THREE.Quaternion().setFromAxisAngle(Y, i.ground.a)) }) });

/* the parts of a job */
const sheets = ['menu', 'calls', 'pay', 'perks'];
function sheet(id) { for (const s of sheets) $(s).hidden = s !== id; $('hud').hidden = !!id; if (id) { live = false; engine(-1); hush(); $(id).querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); } ringing = id === 'calls' ? .1 : 0; }
async function wipe(text, then) { if (busy) return; busy = true; live = false; engine(-1); $('wipe').firstElementChild.textContent = text; $('wipe').classList.add('on'); await new Promise(r => setTimeout(r, 480)); then(); await new Promise(r => setTimeout(r, 750)); $('wipe').classList.remove('on'); busy = false; bank = 0; }
function begin(next, tip) {
  phase = next; down.clear(); hit.clear(); hush(); bank = 0; $('tip').textContent = tip; tipLeft = 9; $('tip').classList.toggle('low', next === 'drive'); $('done').hidden = next !== 'shop'; $('rope').hidden = $('way').hidden = next !== 'drive'; $('p1').replaceChildren(...keyList(0)); $('p2').replaceChildren(...keyList(1)); $('p2').hidden = mode === 1; sheet(null); list(); live = true;
}
const keyList = n => HINTS[phase][n].flatMap(([k, t]) => [el('kbd', k), ` ${t} `]); let tipLeft = 0;
function room(level) { drive = null; sim = createSim(RAPIER, level, game.perks); helper = mode === 1 ? createHelper(sim, sim.players[1], sim.players[0]) : null; for (let i = 0; i < 20; i++) sim.step([{}, {}]); before = now = snapRoom(); }
function goHouse() { spent = {}; room(house(job)); view.show('house', { job, items: sim.items }); begin('house', 'Carry everything out and put it in the pickup.'); setTimeout(() => phase === 'house' && live && speak(2, 'hello', true), 1300); }
function goRoad() { sim = helper = null; drive = createDrive(RAPIER, job, load.map(l => ({ ...l })), game.perks); before = now = snapRoad(); view.show('road', { job, drive, items: drive.items }); begin('drive', 'Bring it to the workshop. If something falls off, stop beside it.'); }
function goShop() { room(workshop(after.load.map(l => ({ ...l })))); view.show('shop', { items: sim.items }); begin('shop', 'Carry it inside. Then hit when the pointer is green.'); }
const lying = () => sim.items.map(i => { const c = i.body.translation(); return { id: i.id, kind: i.kind, name: i.name, half: i.half, mass: i.mass, light: i.light, fragile: i.fragile, alive: i.alive, price: i.price, health: i.health, at: [c.x, c.y, c.z], q: { ...i.body.rotation() } }; });
function restart() { if (phase === 'house') wipe(job.who, goHouse); else if (phase === 'drive') wipe('Again, slowly', goRoad); else if (phase === 'shop') wipe('The workshop', goShop); }
function pay() {
  const things = load.map(l => { const a = after.all.find(i => i.id === l.id), b = sim?.items.find(i => i.id === l.id); return { name: l.name, price: l.price, care: a.health, lost: !b, health: b?.health ?? 0 }; }), seconds = spent.house + spent.drive + (spent.shop || 0), r = bill(job, things, seconds), first = !(job.id in game.stars);
  game.money += r.total; game.stars[job.id] = max(game.stars[job.id] || 0, r.stars); save(); play('cash'); phase = 'pay';
  $('stars').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars); $('verdict').textContent = ['Everything fell off. Everything.', 'The customer says: “Hmm.”', 'Good work!', 'Professional movers!'][r.stars];
  $('sum').replaceChildren(...things.map(t => row(t.name, t.lost ? 'lost on the road' : `${round(t.care)}% → ${round(t.health)}%`, iqd(t.lost ? 0 : round(t.price * t.health / 100 / 250) * 250))), row('Tip', r.tip ? 'for care and speed' : 'none', iqd(r.tip)), row('Total', clock(seconds), iqd(r.total), 'total'));
  const want = [!r.quick && `finish in ${clock(job.par)}`, r.care < 75 && 'arrive with 75% or more', things.some(t => t.lost) && 'lose nothing'].filter(Boolean); $('want').textContent = want.length ? `For three stars: ${want.join(', ')}.` : ''; $('want').hidden = !want.length;
  const n = PLACES.findIndex(p => p.id === job.place), all = JOBS.every(j => j.id in game.stars), before2 = { ...game.stars }; if (first) delete before2[job.id]; const opened = first && PLACES[n + 1] && isOpen(n + 1, game.stars) && !isOpen(n + 1, before2);
  $('all').hidden = !(first && all) && !opened; $('all').textContent = opened ? `New place on the map: ${PLACES[n + 1].name}!` : 'You helped all thirty customers. Now try to get three stars from each of them!'; sheet('pay');
}
function row(a, b, c, cls) { const r = el('tr', null, cls); r.append(el('th', a), el('td', b), el('td', c)); return r; }
function calls() {
  phase = 'calls'; const p = PLACES[town], ring = calling(p, game.stars), got = q => q.jobs.reduce((n, j) => n + (game.stars[j.id] || 0), 0);
  $('places').replaceChildren(...PLACES.map((q, n) => {
    const open = isOpen(n, game.stars), b = el('button', null, 'place ' + q.env + (n === town ? ' on' : '')), t = el('span'), k = el('em', q.ku); k.lang = 'ckb'; k.dir = 'rtl'; t.append(el('b', q.name), k); b.append(t, el('i', open ? `${got(q)}/15 ★` : 'Locked')); b.disabled = !open; b.setAttribute('aria-pressed', n === town);
    if (!open) b.title = `Help two people in ${PLACES[n - 1].name} first`; b.onclick = () => { town = n; play('click'); calls(); }; const li = el('li'); li.append(b); return li; }));
  $('list').replaceChildren(...p.jobs.map(j => { const s = game.stars[j.id], fresh = ring.includes(j), open = s != null || fresh, b = el('button', null, 'call' + (fresh ? ' new' : '')), t = el('span'); b.disabled = !open; t.append(el('b', open ? j.who : 'Nobody is calling yet')); if (open) { const k = el('em', j.call); k.lang = 'ckb'; k.dir = 'rtl'; t.append(k, el('small', j.say)); } b.append(t, el('i', s != null ? '★'.repeat(s) + '☆'.repeat(3 - s) : fresh ? 'Answer' : '')); b.onclick = () => { job = j; play('click'); wipe(j.who, goHouse); }; const li = el('li'); li.append(b); return li; }));
  const next = PLACES.findIndex((q, n) => !isOpen(n, game.stars)); $('hint').textContent = next > 0 ? `Help two people in ${PLACES[next - 1].name} to open ${PLACES[next].name}.` : ''; $('hint').hidden = next < 0;
  $('cash').textContent = iqd(game.money); if (view.place !== 'shop') showEmptyShop(); sheet('calls');
}
function showEmptyShop() { room(workshop([])); view.show('shop', { items: [] }); }
function perks() {
  $('cash2').textContent = iqd(game.money); $('buy').replaceChildren(...PERKS.map(p => { const have = game.perks[p.id], b = el('button', have ? 'Bought' : iqd(p.price)), li = el('li'), t = el('span'); t.append(el('b', p.name), el('small', p.what)); b.disabled = have || game.money < p.price; b.setAttribute('aria-label', `${p.name}, ${b.textContent}`); b.onclick = () => { game.money -= p.price; game.perks[p.id] = true; save(); play('cash'); perks(); }; li.append(t, b); return li; }));
  $('paints').replaceChildren(...PAINTS.map(([id, hex, price]) => { const have = game.paints.includes(id), b = el('button', have ? '' : `${price / 1000}k`, id === game.paint ? 'on' : ''); b.style.background = hex; b.disabled = !have && game.money < price; b.setAttribute('aria-label', `${id} pickup${have ? '' : ', ' + iqd(price)}`); b.title = b.getAttribute('aria-label'); b.onclick = () => { if (!have) { game.money -= price; game.paints.push(id); play('cash'); } else play('click'); game.paint = id; paintNow(); save(); perks(); }; return b; })); sheet('perks');
}

/* controls */
addEventListener('keydown', e => { wake(); if (!live) return; if (/^(Arrow|Space|Enter|Slash)/.test(e.code)) e.preventDefault(); if (e.repeat) return; hit.add(e.code); down.add(e.code); if (e.code === 'KeyM') $('mute').click(); if (e.code === 'KeyG' && phase === 'shop') $('done').click(); });
addEventListener('pointerdown', wake); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
function pad(i) {
  let g; try { g = [...navigator.getGamepads()].filter(Boolean)[i]; } catch {} if (!g) return {};
  const dz = v => abs(v || 0) < .2 ? 0 : v, b = g.buttons.map(x => x.pressed), was = padWas[i] || []; padWas[i] = b; const car = phase === 'drive';
  return { x: dz(g.axes[0]) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), z: car ? dz(g.axes[1]) + (b[6] ? 1 : 0) - (b[7] ? 1 : 0) : dz(g.axes[1]) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), grab: b[2] && !was[2], hold: b[2] || b[0], jump: b[0] && !was[0], horn: b[1] && !was[1], lift: (b[5] ? 1 : 0) - (b[4] ? 1 : 0) - dz(g.axes[3]) };
}
function keys(k, p) { const j = k.jump.some(c => hit.has(c)); return { x: (down.has(k.right) - down.has(k.left)) + (p.x || 0), z: (down.has(k.down) - down.has(k.up)) + (p.z || 0), grab: k.grab.some(c => hit.has(c)) || p.grab, jump: j || p.jump, lift: (down.has(k.high) - down.has(k.low)) + (p.lift || 0), hold: k.grab.some(c => down.has(c)) || p.hold, horn: j || p.horn }; }
function read() {
  const a = keys(KEYS[0], pad(0)), b = keys(KEYS[1], pad(1)); hit.clear();
  return mode === 1 ? [{ x: a.x + b.x, z: a.z + b.z, grab: a.grab || b.grab, jump: a.jump || b.jump, lift: a.lift + b.lift, hold: a.hold || b.hold, horn: a.horn || b.horn }] : [a, b];
}

/* what happened */
const shakes = {}, who = e => e.item?.holders?.[0]?.n ?? floor(random() * 2);
function reactRoom(events) {
  for (const e of events) {
    const n = e.item && sim.items.indexOf(e.item), at = e.item && now.items[n].p;
    if (e.type === 'baa') { play(e.item.kind === 'hens' ? 'cluck' : 'baa'); if (random() < .4) speak(floor(random() * 2), 'animal'); }
    else if (e.type === 'grab') { play('grab'); if (e.item.alive) play(e.item.kind === 'hens' ? 'cluck' : 'baa'); if (!e.item.light) speak(e.n, e.item.holders.length > 1 ? 'both' : 'alone'); }
    else if (e.type === 'drop' || e.type === 'slip') play('drop'); else if (e.type === 'miss' || e.type === 'jump') play(e.type);
    else if (e.type === 'hit') { const k = min(1, e.kick / 5); play('hit', k); view.puff(at.x, at.y - .2, at.z, 3 + k * 8); view.shake(k * .1); shakes[n] = 1; if (e.harm > 1.5) speak(phase === 'house' && random() < .4 ? 2 : who(e), phase === 'house' && !e.item.holders.length ? 'guest' : 'hit'); list(e.item); }
    else if (e.type === 'tumble' || e.type === 'squash') { play('tumble'); const p = now.players[e.n].p; view.puff(p.x, p.y + .2, p.z, 9); view.shake(.05); speak(e.n, 'tumble', true); }
    else if (e.type === 'loaded') { play('loaded'); speak(floor(random() * 2), 'loaded'); list(); }
    else if (e.type === 'fix') { play(e.good ? 'nail' : 'ouch', e.good); view.puff(at.x, at.y + e.item.half[1] * .6, at.z, e.good ? 3 : 1, .6); shakes[n] = .6; if (!e.good) speak(e.n, 'ouch', true); else if (e.good === 2) speak(e.n, 'great'); list(e.item); }
    else if (e.type === 'fixed') { play('fixed'); view.puff(at.x, at.y, at.z, 12); speak(e.n, 'fixed', true); list(); }
    else if (e.type === 'win') finish();
  }
  sim.players.forEach((p, i) => { if (p.pull > .35) speak(1 - i, 'stuck'); if (p.item && !p.item.light && abs(p.lift - (p.told || 0)) > .5) { speak(i, p.lift > (p.told || 0) ? 'up' : 'down'); p.told = p.lift; } if (!p.item) p.told = 0; });
  if (phase === 'shop') $('done').disabled = !sim.items.every(i => i.loaded);
}
function finish() {
  if (phase === 'house') { load = lying(); spent.house = sim.time; play('win'); speak(2, 'bye', true); setTimeout(() => phase === 'house' && wipe('To the workshop!', goRoad), 2000); }
  else if (phase === 'shop') { spent.shop = sim.time; play('win'); setTimeout(() => phase === 'shop' && pay(), 1700); }
}
function reactRoad(events) {
  for (const e of events) {
    const t = drive.truck;
    if (['horn', 'beep', 'baa'].includes(e.type)) { play(e.type); if (e.type === 'baa') view.shake(.06); }
    else if (e.type === 'ice') { play('slide'); speak(1, 'ice'); } else if (e.type === 'cone') { play('jump'); play('hit', .3); speak(1, 'cone'); }
    else if (e.type === 'hit') { play('hit', min(1, e.kick / 5)); list(e.item); }
    else if (e.type === 'bump') { play('bump'); view.shake(e.hard ? .1 : .04); if (e.hard) speak(1, 'bump'); } else if (e.type === 'crash') { play('crash'); view.shake(.14); view.puff(t.x + Math.cos(t.a) * 3, 1, t.z - Math.sin(t.a) * 3, 12, 2.4); speak(1, 'crash', true); }
    else if (e.type === 'fell') { play('tumble'); speak(1, 'fell', true); list(e.item); } else if (e.type === 'thud') { play('hit', .8); view.puff(e.item.ground.x, .2, e.item.ground.z, 8, 2); } else if (e.type === 'back') { play('loaded'); speak(1, 'back', true); list(); }
    else if (e.type === 'arrived') { spent.drive = drive.time; after = { load: drive.load(), all: drive.items.map(i => ({ id: i.id, health: i.health })) }; play('win'); setTimeout(() => { if (phase !== 'drive') return; if (after.load.length) wipe('The workshop', goShop); else { sim = null; pay(); } }, 900); }
  }
  const lost = drive.items.filter(i => i.ground && i.far < 70).sort((a, b) => a.far - b.far)[0]; if (lost) { $('tip').textContent = lost.near > 0 ? `Picking up: ${lost.name}` : lost.far < 12 ? `${lost.name} is here. Stop!` : `${lost.name} fell off, ${round(lost.far)} m away. Go back and stop beside it.`; tipLeft = .4; }
  if (drive.tired) speak(1, 'rope'); const herd = drive.things.find(o => o.kind === 'sheep' && o.go && !o.seen && o.s > drive.truck.s); if (herd) { for (const o of drive.things) if (o.kind === 'sheep' && abs(o.s - herd.s) < 9) o.seen = true; speak(1, herd.look || 'sheep', true); }
}
function list(struck) {
  const items = (sim ?? drive).items; $('items').replaceChildren(...items.map(i => { const lost = drive && !i.body, li = el('li', null, (lost ? 'lost' : sim && i.loaded && (phase !== 'shop' || i.health === 100) ? 'ok' : '') + (i === struck ? ' struck' : '')), bar = el('i'), f = el('u'); f.style.width = i.health + '%'; f.style.background = i.health > 60 ? '#4f9a4a' : i.health > 30 ? '#e0a020' : '#c93a2a'; bar.append(f); li.append(el('b', i.name), bar); li.title = `${round(i.health)}%`; return li; }));
}

/* one picture */
const mixYaw = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, steps = [0, 0];
function frame(t) {
  requestAnimationFrame(frame); const dt = min(.1, max(0, (t - last) / 1000)); last = t; time += dt; if (!before) return;
  if (live) {
    const fast = window.wara.fast || 1; bank += dt * fast; let n = 0;
    while (bank >= STEP && n++ < 7 * fast) {
      bank -= STEP; const a = window.wara.pilot ? [window.wara.pilot(), {}] : read();
      if (drive) { const [r, b] = a, d = r; before = now; const ev = drive.step({ x: d.x, z: d.z, horn: r.horn || b?.horn, hold: b && !window.wara.pilot ? b.hold : r.hold || mode === 1 && ropeMan(drive) || !!window.wara.pilot && ropeMan(drive) }).slice(); now = snapRoad(); reactRoad(ev); }
      else { if (helper) a[1] = helper(); before = now; const ev = sim.step(a).slice(); now = snapRoom(); reactRoom(ev); }
      if (!live) break;
    }
    if (n >= 7 * fast) bank = 0; $('time').textContent = clock((phase === 'house' ? 0 : spent.house) + (phase === 'shop' ? spent.drive : 0) + (drive ?? sim).time); tipLeft -= dt; $('tip').classList.toggle('off', tipLeft < 0);
  }
  if (ringing > 0 && !$('calls').hidden && PLACES.some((p, n) => isOpen(n, game.stars) && calling(p, game.stars).length) && (ringing -= dt) <= 0) { play('ring'); ringing = 2.6; }
  const k = live ? min(1, bank / STEP) : 1; drive ? road(k, dt) : roomPicture(k, dt); talk(dt);
}
function roomPicture(k, dt) {
  const G = PLANS[job.plan || 'house'].guest, st = { time, ghost: job.person.ghost, intro: !live && $('hud').hidden, carrying: sim.players.some(p => p.item), guestTalk: bubbles[2].left, guestYaw: 0,
    items: now.items.map((o, i) => ({ pos: o.p.clone().lerpVectors(before.items[i].p, o.p, k), q: before.items[i].q.clone().slerp(o.q, k), held: sim.items[i].holders.length > 0, shake: shakes[i] = max(0, (shakes[i] || 0) - dt * 2) })),
    players: now.players.map((o, i) => { const p = sim.players[i], it = p.item, c = p.fix?.body.translation(); const pos = new THREE.Vector3().lerpVectors(before.players[i].p, o.p, k); if (c && !it && hypot(p.want[0], p.want[1]) < .1) p.yaw = mixYaw(p.yaw, Math.atan2(c.x - pos.x, c.z - pos.z), min(1, dt * 9)); return { pos, yaw: mixYaw(before.players[i].yaw, o.yaw, k), vx: o.v.x, vy: o.v.y, vz: o.v.z, ground: p.ground && !p.air, stun: p.stun, strain: p.strain, time, talk: bubbles[i].left, light: it?.light, half: it?.half[0], grip: null, fixing: !!p.fix, swing: p.swing || 0 }; }) };
  sim.players.forEach((p, i) => { if (!p.item) return; const s = st.items[sim.items.indexOf(p.item)]; st.players[i].grip = new THREE.Vector3(...p.grip).applyQuaternion(s.q).add(s.pos); });
  st.guestYaw = Math.atan2(st.players[0].pos.x - G[0], st.players[0].pos.z - G[2]); if (st.players[0].pos.y > 1.5) st.guestYaw = .3;
  st.players.forEach((p, i) => { if (live && p.ground && hypot(p.vx, p.vz) > .8 && (steps[i] += dt * hypot(p.vx, p.vz)) > 1) { steps[i] = 0; play('step'); } });
  view.drawRoom(st, dt);
  sim.players.forEach((p, i) => { const bar = $('fix' + i), on = live && p.fix && !p.stun; bar.hidden = !on; if (!on) return; const [x, y] = view.screen(st.players[i].pos.x, st.players[i].pos.y + 1.75, st.players[i].pos.z), z = sim.zone; bar.style.left = x * 100 + '%'; bar.style.top = y * 100 + '%'; bar.children[0].style.cssText = `left:${(.5 - z) * 100}%;width:${z * 200}%`; bar.children[1].style.left = sim.needle(p) * 100 + '%'; });
}
function road(k, dt) {
  const a = before.truck, b = now.truck, mix = q => a[q] + (b[q] - a[q]) * k;
  const st = { time, things: drive.things, holding: drive.holding, talk: bubbles[1].left, truck: { x: mix('x'), z: mix('z'), a: mix('a'), v: b.v, s: b.s, off: b.off, steer: mix('steer'), roll: mix('roll'), pitch: mix('pitch'), hop: mix('hop') }, items: now.items.map((o, i) => { const p = before.items[i], same = p.inside === o.inside; return { inside: o.inside, pos: same ? p.p.clone().lerp(o.p, k) : o.p.clone(), q: same ? p.q.clone().slerp(o.q, k) : o.q.clone(), shake: 0 }; }) };
  view.drawRoad(st, dt); if (live) engine(abs(b.v), drive.truck.ax > 1 ? 1 : 0); $('fix0').hidden = $('fix1').hidden = true;
  $('power').style.width = drive.power * 100 + '%'; $('rope').classList.toggle('tired', drive.tired); $('rope').classList.toggle('on', drive.holding); $('way').firstElementChild.style.width = max(0, min(100, b.s / drive.road.length * 100)) + '%';
}
function talk(dt) {
  bubbles.forEach((b, i) => { b.left -= dt; b.quiet -= dt; if (b.left <= 0) { b.d.classList.remove('on'); return; } const p = i === 2 ? (([x, y, z]) => ({ x, y: 1.25, z }))(PLANS[job.plan || 'house'].guest) : drive && i === 0 ? view.head(1) : view.head(i), [x, y] = view.screen(p.x, p.y + .48, p.z); const edge = (b.d.offsetWidth / 2 + 10) / $('stage').clientWidth; b.d.style.left = max(edge, min(1 - edge, x)) * 100 + '%'; b.d.style.top = max(.16, min(.95, y)) * 100 + '%'; b.d.style.marginTop = i < 2 && !$('fix' + i).hidden ? '-34px' : 0; });
}

$('one').onclick = () => { mode = 1; play('click'); calls(); }; $('two').onclick = () => { mode = 2; play('click'); calls(); }; $('toCalls').onclick = $('leave').onclick = () => { if (busy) return; const n = PLACES.findIndex(p => p.id === job.place); town = n >= 0 && !calling(PLACES[n], game.stars).length && isOpen(n + 1 < 6 ? n + 1 : 0, game.stars) ? (n + 1) % 6 : max(0, n); showEmptyShop(); calls(); }; $('toPerks').onclick = $('shopping').onclick = () => perks(); $('perksBack').onclick = calls; $('again').onclick = () => wipe(job.who, goHouse); $('callsBack').onclick = () => { phase = 'menu'; job = JOBS[0]; view.show('house', { job: JOBS[0], items: (room(house(JOBS[0])), sim.items) }); sheet('menu'); };
$('done').onclick = e => { e.currentTarget.blur(); if (live && phase === 'shop' && !$('done').disabled) { spent.shop = sim.time; pay(); } }; let quiet = false; $('mute').onclick = e => { quiet = !quiet; mute(quiet); $('mute').textContent = quiet ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); }; $('restart').onclick = e => { e.currentTarget.blur(); restart(); };
try {
  await Promise.all([RAPIER.init(), document.fonts.load('900 40px Vazirmatn', 'شو').catch(() => {})]);
  view = createView($('view'), $('stage')); room(house(JOBS[0])); view.show('house', { job: JOBS[0], items: sim.items });
  $('one').disabled = $('two').disabled = false; $('loading').hidden = true;
  paintNow(); window.wara = { go: (id, what = 'house') => { job = JOBS.find(j => j.id === id); goHouse(); }, get sim() { return sim; }, get drive() { return drive; }, get view() { return view; }, get phase() { return phase; }, get live() { return live; }, game }; requestAnimationFrame(frame);
} catch (e) { console.error(e); $('loading').textContent = 'The game could not start in this browser. Try Chrome on a computer.'; }
