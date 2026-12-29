// The game from start to end: the home screen, the town, the phone, the house, the road, the workshop, the money.
// One computer runs the rules and makes a plain picture of every moment (shot). The same picture is drawn here and at a friend's.
import * as THREE from './vendor/three.module.min.js';
import RAPIER from './vendor/rapier.js';
import { createSim, STEP, lying as layOf } from './sim.js';
import { createHelper } from './helper.js';
import { house, workshop, PLANS } from './level.js';
import { JOBS, PLACES, PERKS, PAINTS, isOpen, calling, bill, surprise, LEVELS, goalsOf, GOAL_PAY } from './jobs.js';
import { createTrouble, TROUBLES, KINDS_ as TROUBLE_IDS, POST, REWARD } from './trouble.js';
import { CARS, carOf } from './cars.js';
import { createTown, ropeMan } from './town.js';
import { SHOP, TEA, HALF, lots, coins, spokes, ring as RINGROAD, inner } from './map.js';
import { createView } from './view.js';
import { setPaint } from './art.js';
import { wake, play, volume, engine, music, tune, rain, voice, quiet, spoken } from './sound.js';
import { BUILDS, SHIRTS, HEADS, LOOKS, TWO, cleanLook, buildOf } from './people.js';
import { connect, newCode, cleanCode } from './net.js';

const $ = id => document.getElementById(id), { max, min, floor, random, round, hypot, abs, atan2, sin, cos } = Math, el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const KEYS = [{ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', grab: ['KeyE'], jump: ['Space'], high: 'KeyR', low: 'KeyF', turn: 'KeyQ', tip: 'KeyC' }, { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', grab: ['Enter', 'NumpadEnter'], jump: ['Slash'], high: 'KeyP', low: 'KeyL', turn: 'KeyO', tip: 'KeyK' }];
const NAMES = [{ move: 'W A S D', grab: 'E', high: 'R', low: 'F', jump: 'Space', turn: 'Q', tip: 'C' }, { move: 'Arrows', grab: 'Enter', high: 'P', low: 'L', jump: '/', turn: 'O', tip: 'K' }];
const hints = (n, where, near) => { const k = NAMES[n]; return { room: near === 4 || near === 5 ? [[k.move, 'walk'], [k.grab, near === 4 ? 'hit' : 'pet the dog'], [k.jump, 'jump']] : near > 1 ? [[k.grab, 'let go'], [k.high, 'up'], [k.low, 'down'], [k.turn, 'turn'], ...(near === 2 ? [[k.tip, 'tip over']] : [])] : [[k.move, 'walk'], [k.grab, near ? 'hit' : 'grab'], [k.jump, 'jump']], drive: [[k.move, 'drive'], [k.grab, 'turbo'], [k.high, 'handbrake'], [k.jump, 'horn'], [k.low, 'get out']], ropes: [[k.grab, 'hold the ropes'], [k.jump, 'horn'], [k.low, 'get out']], foot: [[k.move, 'walk'], [k.jump, 'jump'], ...(near === 1 ? [[k.grab, 'get in']] : near === 2 ? [[k.grab, 'drink tea']] : [[k.grab, 'kick the ball']])] }[where] ?? []; };
const LINES = {
  alone: ['زۆر قورسە! وەرە!', 'بە تەنها ناتوانم!', 'یارمەتیم بدە!'], both: ['یەک، دوو، سێ!', 'هەڵیگرە!', 'ئامادەی؟ با بڕۆین!'], hit: ['وای دیوارەکە!', 'ئاگات لێ بێت!', 'لای چەپ! نا، ڕاست!', 'هێواش!'],
  stuck: ['وەستە! گیری کردووە!', 'مەیڕاکێشە!', 'بگەڕێوە! بگەڕێوە!'], tumble: ['ئای پشتم!', 'خلیسکام!', 'وای دایکە!'], loaded: ['دەستت خۆش!', 'یەکی تر!', 'جێی خۆی گرت!'],
  up: ['بەرزی بکەرەوە!', 'بەرزتر! بەرزتر!'], down: ['هێواش دایبنێ!', 'نزمی بکەرەوە!'],
  fell: ['کەوت! کەوت!', 'وەستە! شتەکە کەوت!', 'بگەڕێوە!'], back: ['هێنامەوە!', 'تەواو، بڕۆ!'], bump: ['هێواش! پشتم!', 'چاڵ! چاڵ!'], crash: ['چاوت لە ڕێگا بێت!', 'وای ئۆتۆمبێلەکەم!'], rope: ['توند گرتوومە!', 'دەستم ماندوو بوو!'], sheep: ['مەڕ! مەڕ! هۆڕن لێدە!'], goat: ['بزن! بزن! هۆڕن لێدە!'], cow: ['مانگا! هۆڕن لێدە!'], hen: ['مریشک! مریشک!'], ice: ['سەهۆڵ! خلیسکاین!', 'وای! وای! وای!'], cone: ['ئەوە چی بوو؟', 'دوایی چاکی دەکەین!'], animal: ['بزنەکە بگرە!', 'هۆی! مەڕۆ!'],
  great: ['دەستم زێڕە!', 'وەستای ڕاستەقینە!'], ouch: ['ئای پەنجەم!', 'چەکوشەکە تاوانبارە!'], fixed: ['وەک نوێ!', 'تەواو! جوانە!'],
  mount: ['سواربە! بڕۆین!', 'من لێدەخوڕم!'], jump: ['دەفڕین!', 'هۆووو!'], tea: ['چایەکی خۆش!', 'ئۆخەی!'], goal: ['گۆڵ! گۆڵ!'], wait: ['چاوەڕێم بکە!'], coming: ['دێین! دێین!', 'ئێستا دێین!'],
  tip: ['با ڕاستی بکەینەوە!', 'بیسوڕێنە!'], spill: ['ئاوەکە ڕژا!', 'ماسییەکە! ماسییەکە!'], rattle: ['دەستم دەلەرزێت!'],
  puffed: ['ماندوو بووم!', 'با پشوویەک بدەم!'], cannot: ['ناتوانم بەرزی بکەمەوە!', 'زۆر قورسە بۆ من!'], drift: ['وەی وەی وەی!', 'چ خلیسکانێک!'],
  dark: ['کارەبا ڕۆیشت!', 'هیچ نابینم!'], light: ['کارەبا هاتەوە!'], rain: ['باران! باران!', 'تەڕ بووین!'], dog: ['سەگەکە! سەگەکە!'], steal: ['دزی کرد! بیگرە!', 'هۆی! ئەوە هی ئێمەیە!'], petted: ['ئای چەند جوانە!', 'سەگی باش!'], child: ['کێ لەناوەوەیە؟', 'ئەمە پێدەکەنێت!'], childout: ['دۆزیمیتەوە!', 'لێرە چی دەکەیت؟'],
  guest: ['ئاگات لێ بێت!', 'وای ماڵم وێران بوو!', 'هێواش، هێواش!', 'ئەوە زۆر گرانە!'], hello: ['بەخێربێن! سەرەتا چا بخۆنەوە!', 'سوپاس کە هاتن!'], bye: ['خوا دەستتان خۆش بکات!'],
};

const read1 = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, saved = read1('wara1'), set = { sound: 70, music: 45, picture: 'auto', keys: true, voices: true, ...read1('wara1set') };
const game = { money: saved.money || 0, stars: saved.stars || {}, perks: saved.perks || {}, paint: saved.paint || 'teal', paints: saved.paints || ['teal'], car: saved.car || 'pickup', cars: saved.cars || ['pickup'], turn: saved.turn || 0, coins: saved.coins || [], xp: saved.xp || 0, goals: saved.goals || {}, looks: LOOKS.map((d, i) => cleanLook(saved.looks?.[i], d)) };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, save = () => store('wara1', game), paintNow = (id = game.paint) => setPaint(PAINTS.find(p => p[0] === id)?.[1] ?? PAINTS[0][1]);
const iqd = v => round(v).toLocaleString('en-US') + ' IQD', clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`, jobOf = id => JOBS.find(j => j.id === id), placeOf = j => PLACES.find(p => p.id === j.place);
const down = new Set(), hit = new Set(), padWas = {};
/** mode: 'solo' (a helper plays the second person), 'same' (two people here), 'host' (a friend may come), 'guest' (the friend's side). */
let view, sim, town, helper, mode = 'solo', phase = 'home', live = false, fuss = null, wet = false, thanked = false, clops = 0, bank = 0, time = 0, last = 0, before, now, job = JOBS[0], load = [], spent = {}, after = {}, stat = {}, busy = false;
let link = null, code = '', friend = false, scene = { n: 0, what: 'home', job: null, ids: [], text: '' }, items = [], ui = {}, payNews = null, openSheet = 'home';
/** What the two wear now: a friend brings their own look. */
let friendLook = LOOKS[1], hostLook = LOOKS[0]; const looks = () => mode === 'guest' ? [hostLook, game.looks[0]] : mode === 'host' && friend ? [game.looks[0], friendLook] : game.looks, builds = () => looks().map(buildOf), dressUp = () => looks().forEach((l, i) => view.setLook(i, l));
/** Every level needs a little more than the one before. */
const levelOf = xp => floor((Math.sqrt(1 + xp / 12.5) - 1) / 2) + 1, needFor = n => 50 * (n - 1) * n;
const online = () => mode === 'host' || mode === 'guest', me = () => mode === 'guest' ? 1 : 0, lonely = () => mode === 'solo' || mode === 'host' && !friend;

/* everything that is heard and seen for a moment also goes to the friend */
const out = []; let seq = 0;
const bubbles = [0, 1, 2].map(i => { const d = el('div', '', 'say p' + i); d.lang = 'ckb'; $('says').append(d); return { d, left: 0, quiet: 0 }; });
const doers = { play, flash: () => view.flash(), puff: (...a) => view.puff(...a), shake: k => view.shake(k), knock: n => { shakes[n] = 1; }, say: (who, text, tone, long) => { const b = bubbles[who]; const said = set.voices ? voice(who < 2 ? ['aha', 'jaha'][who] : sexOf(job), text, who === 2 && job.person.pitch) : 0; b.d.textContent = text; b.left = Math.max(long, said + .3); b.d.classList.add('on'); if (!said) play('talk', tone); } };
function fx(name, ...a) { doers[name](...a); if (mode === 'host') { out.push([++seq, name, ...a.map(v => typeof v === 'number' ? round(v * 100) / 100 : v)]); if (out.length > 14) out.shift(); } }
const sexOf = j => j.person.woman ? 'woman' : 'man';
function speak(who, kind, sure, text) { const b = bubbles[who]; if (!sure && (b.left > 0 || b.quiet > 0)) return; const l = LINES[kind].length > 1 ? LINES[kind].filter(t => t !== b.last) : LINES[kind]; b.quiet = 3.4; fx('say', who, b.last = text ?? l[floor(random() * l.length)], [150, 205, job.person.woman ? 290 : 175][who], text ? 2.8 : 1.9); }
const hush = () => quiet() || bubbles.forEach(b => { b.left = b.quiet = 0; b.d.classList.remove('on'); }), shakes = {};

/* the picture of a moment, as plain numbers */
const roomShot = () => ({ t: sim.time, z: sim.zone,
  p: sim.players.map(p => { const t = p.body.translation(), v = p.body.linvel(), it = p.item; return [t.x, t.y - .82, t.z, p.yaw, v.x, v.y, v.z, (p.ground && !p.air ? 1 : 0) + (it?.light ? 2 : 0) + (p.fix ? 4 : 0), p.stun, p.strain, p.swing || 0, it ? it.light && p.wide || it.half[0] : 0, it ? sim.items.indexOf(it) : -1, ...(it ? p.grip : [0, 0, 0]), p.fix && !p.stun ? sim.needle(p) : -1, p.build.tires ? p.breath : 1]; }),
  i: sim.items.map(i => { const t = i.body.translation(), q = i.body.rotation(); return [t.x, t.y, t.z, q.x, q.y, q.z, q.w, i.holders.length ? 1 : 0]; }), ...(fuss ? { x: fuss.shot() } : {}) });
const Y = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ax = new THREE.Vector3(), codeOf = o => o.fly ? 3 : o.hop ? 2 : o.go && !(o.dir * o.off > 9) ? 1 : 0;
function townShot() {
  const t = town.truck, o = {}; town.things.forEach((g, i) => { if (g.kind !== 'car' && g.kind !== 'sheep' && !g.fly || abs(g.x - t.x) + abs(g.z - t.z) > (friend ? 130 : 190)) return; const f = g.fly, u = f && min(f.t, 1.2); o[i] = [f ? f.x + f.vx * u : g.x, f ? f.z + f.vz * u : g.z, g.yaw, codeOf(g), f ? f.t : g.hop || (g.scared ? 1 : 0)]; });
  return { t: town.time, r: wet ? 1 : 0, T: [t.x, t.y, t.z, t.a, t.v, t.steer, t.roll, t.pitch, t.hop, t.off ? 1 : 0, town.holding ? 1 : 0, t.ax > 1 ? 1 : 0, t.brake ? 1 : 0, t.nitro, t.w, t.boost ? 1 : 0], o, b: [town.ball.x, town.ball.y, town.ball.z], g: town.goal ? [town.goal.x, town.goal.z] : 0,
    p: town.players.map(p => [p.seat ?? -1, p.x, p.y, p.z, p.yaw, p.vx, p.vy, p.vz, p.stun, p.cam, p.tip === 'car' ? 1 : p.tip === 'tea' ? 2 : 0, p.build.tires ? p.breath : 1]),
    i: town.items.map(i => { if (i.body) { const c = i.body.translation(), q = i.body.rotation(); return [1, c.x, c.y, c.z, q.x, q.y, q.z, q.w]; } const g = i.ground; qa.setFromAxisAngle(ax.set(0, 0, 1).applyAxisAngle(Y, g.a), g.turn).multiply(qb.setFromAxisAngle(Y, g.a)); return [0, g.x, g.y, g.z, qa.x, qa.y, qa.z, qa.w]; }) };
}
const shot = () => town ? townShot() : roomShot();

/* sheets and steps of the game */
const sheets = ['home', 'choose', 'friends', 'settings', 'pause', 'calls', 'perks', 'pay', 'waiting', 'levels'];
function sheet(id) { openSheet = id; for (const s of sheets) $(s).hidden = s !== id; $('hud').hidden = !!id && phase !== 'home' ? true : !!id; if (id) { if (mode !== 'guest') live = false; engine(-1); hush(); down.clear(); $(id).querySelector('button:not(:disabled),input')?.focus({ preventScroll: true }); } }
async function wipe(text, then) { if (busy) return; busy = true; live = false; engine(-1); $('wipe').firstElementChild.textContent = text; $('wipe').classList.add('on'); await new Promise(r => setTimeout(r, 480)); then(); await new Promise(r => setTimeout(r, 650)); $('wipe').classList.remove('on'); busy = false; bank = 0; }
function begin(next, tip, list) { phase = next; items = list; scene = { n: scene.n + 1, what: next, job: job.id, ids: list.map(i => i.id), text: $('wipe').firstElementChild.textContent }; down.clear(); hit.clear(); hush(); bank = 0; tell(tip, 9); payNews = null; before = now = shot(); view.show(next, { job, items: list }); dressUp(); sheet(null); live = true; }
let tip = '', tipLeft = 0; const tell = (text, long = 5) => { tip = text; tipLeft = long; };
function room(level) { town = null; fuss = null; sim = createSim(RAPIER, level, game.perks, builds()); helper = mode === 'same' ? null : createHelper(sim, sim.players[1], sim.players[0]); for (let i = 0; i < 20; i++) sim.step([{}, {}]); }
function goHouse() { spent = {}; stat = { knocks: 0, falls: 0, drift: 0 }; load = []; room(house(job)); wet = false; { const kind = window.wara.trouble ?? surprise(job, Object.keys(game.stars).length, game.turn); if (TROUBLES[kind]) fuss = createTrouble(RAPIER, sim, kind); } begin('house', $('stage').classList.contains('touch') ? 'Carry everything out to the pickup. Turn and Tip help it through a door.' : 'Carry everything out to the pickup. Q turns what you hold, C tips it over.', sim.items); setTimeout(() => phase === 'house' && live && speak(2, 'hello', true), 1300); }
function goTown(at = 'shop', cargo = []) {
  sim = helper = fuss = null; if (!cargo.length) wet = false; if (cargo.length) stat = { ...(stat.start ?? stat), start: stat.start ?? { ...stat } }; load = cargo; town = createTown(RAPIER, { at, load: cargo.map(l => ({ ...l })), perks: game.perks, alone: lonely(), shared: mode === 'same', got: game.coins, builds: builds(), car: carOf(game.car), wet }); aim(); callWait = queue.length || cargo.length ? 18 + random() * 14 : 3.5;
  begin('town', cargo.length ? 'Drive it to the workshop. If something falls off, stop beside it.' : queue.length ? `Drive to ${jobOf(queue[0]).who}.` : 'This is your town. Drive around, the phone will ring soon.', town.items);
}
function goShop() { room(workshop(after.load.map(l => ({ ...l })))); wet = false; begin('shop', 'Carry it inside. Then hit when the pointer is green.', sim.items); }
/** Where the pickup should go: home with a load, or to the customer who waits longest. */
function aim() { if (town) town.goal = load.length ? SHOP.spot : queue.length ? lots[queue[0]].spot : null; }
const lying = () => layOf(sim), level = () => levelOf(game.xp), mortal = n => n === 0 || !lonely();
/** The three goals of this job right now. 0: still possible, 1: missed, 2: earned before, 3: earned now (only at the end). */
function goalsNow(end) {
  const care = end ? end.care : (phase === 'shop' ? after.all : (town ?? sim).items).reduce((s, i, _, l) => s + i.health / l.length, 0), s = { ...stat, care, lost: end ? end.lost : phase === 'shop' && after.load.length < after.all.length, seconds: end ? end.seconds : spentNow() }, had = game.goals[job.id] || 0;
  return goalsOf(job).map((g, i) => had >> i & 1 ? 2 : g.ok(s) ? end || g.later ? 3 : 0 : end || !g.later || phase === 'shop' ? 1 : 0);
}
const spentNow = () => (phase === 'house' ? 0 : spent.house || 0) + (phase === 'shop' ? spent.drive || 0 : 0) + (town ?? sim).time;
function restart() { if (phase === 'house') wipe(job.who, goHouse); else if (phase === 'town') wipe(load.length ? 'Again, slowly' : 'The workshop', () => load.length ? goTown(job.id, load) : goTown()); else if (phase === 'shop') wipe('The workshop', goShop); }

/* the phone */
const queue = []; let talkAt, call = null, callWait = 4, ringIn = 0;
function phone(dt) {
  if (call) { call.left -= dt; if ((ringIn -= dt) < 0) { fx('play', 'ring', 0); ringIn = call.rang ? 2.4 : 1.6 + (set.voices && spoken(sexOf(call.job), call.job.call, call.job.person.pitch)); call.rang = true; } if (call.left < 0) { tell(`You missed a call from ${call.job.who}.`); endCall(); } return; }
  if ((callWait -= dt) > 0 || queue.length > 2) return; const busyWith = j => queue.includes(j.id) || j.id === job.id && (phase !== 'town' || load.length), fresh = PLACES.flatMap((p, n) => isOpen(n, game.stars) ? calling(p, game.stars, level()) : []).filter(j => !busyWith(j)), old = JOBS.filter(j => j.id in game.stars && !busyWith(j)), from = fresh.length ? fresh : old;
  if (!from.length) return void (callWait = 10); const j = from.find(j => j.boss && !(j.id in game.stars)) ?? from[floor(random() * from.length)]; call = { job: j, left: j.boss ? 26 : 17 }; ringIn = 0;
}
function endCall() { call = null; callWait = queue.length || phase !== 'town' ? 30 + random() * 25 : 5 + random() * 4; }
function answer(yes) {
  if (mode === 'guest') return void keysOut[yes ? 'a' : 'd']++; if (!call || !live) return; const j = call.job; if (yes) take(j); else tell(`${j.who} will call again.`); endCall();
}
function take(j) { if (queue.includes(j.id)) return; queue.push(j.id); fx('play', 'loaded', 0); speak(floor(random() * 2), 'coming', true); aim(); tell(queue.length === 1 && phase === 'town' && !load.length ? `Drive to ${j.who}. Follow the arrow.` : `${j.who} is waiting. That makes ${queue.length} ${queue.length > 1 ? 'customers' : 'customer'}.`, 7); }

function pay() {
  const things = load.map(l => { const a = after.all.find(i => i.id === l.id), b = sim?.items.find(i => i.id === l.id); return { name: l.name, price: l.price, care: a.health, lost: !b, health: b?.health ?? 0 }; }), seconds = spent.house + spent.drive + (spent.shop || 0), r = bill(job, things, seconds), first = !(job.id in game.stars);
  game.money += r.total; game.stars[job.id] = max(game.stars[job.id] || 0, r.stars); const goals = goalsNow({ care: r.care, lost: things.some(t => t.lost), seconds }), won = goals.filter(g => g === 3).length; goals.forEach((g, i) => { if (g > 1) game.goals[job.id] = (game.goals[job.id] || 0) | 1 << i; }); game.money += won * GOAL_PAY; game.turn++;
  const from = level(); gain(40 + r.stars * 30 + (job.boss ? 100 : 0) + won * 20); save(); fx('play', 'cash', 0); phase = 'pay'; const next = LEVELS.find(l => l.n > level()), came = LEVELS.filter(l => l.n > from && l.n <= level());
  const want = [!r.quick && `finish in ${clock(job.par)}`, r.care < 75 && 'arrive with 75% or more', things.some(t => t.lost) && 'lose nothing'].filter(Boolean);
  const n = PLACES.findIndex(p => p.id === job.place), all = JOBS.every(j => j.id in game.stars), was = { ...game.stars }; if (first) delete was[job.id]; const opened = first && PLACES[n + 1] && isOpen(n + 1, game.stars) && !isOpen(n + 1, was);
  payNews = { stars: r.stars, rows: [...things.map(t => [t.name, t.lost ? 'lost on the road' : `${round(t.care)}% → ${round(t.health)}%`, iqd(t.lost ? 0 : round(t.price * t.health / 100 / 250) * 250)]), ['Tip', r.tip ? job.boss ? 'big job, half as much again' : 'for care and speed' : 'none', iqd(r.tip)], ...(won ? [['Goals', `${won} of 3 new`, iqd(won * GOAL_PAY)]] : []), ['Total', clock(seconds), iqd(r.total + won * GOAL_PAY)]], goals: goalsOf(job).map((g, i) => [g.text, goals[i]]), next: came.length ? `Level ${level()}! New: ${came.map(l => l.what).join(', ')}.` : next ? `Level ${next.n} brings: ${next.what}.` : '', want: want.length ? `For three stars: ${want.join(', ')}.` : '', news: opened ? `People in a new place will call you now: ${PLACES[n + 1].name}!` : first && all ? `You helped all ${JOBS.length} customers. Now try to reach every goal!` : '' };
  load = []; scene = { ...scene, n: scene.n + 1, what: 'pay' }; showPay(payNews); sheet('pay');
}
/** Experience. A new level brings a present. */
function gain(n) { const a = levelOf(game.xp); game.xp += n; const b = levelOf(game.xp); if (b > a) { const gift = b * 5000; game.money += gift; fx('play', 'level', 0); const l = LEVELS.filter(l => l.n > a && l.n <= b); tell(`Level ${b}! ${l.length ? l.map(q => q.what).join('. ') + '. And' : 'A present of'} ${iqd(gift)}.`, 8); } save(); }
function showPay(d) {
  $('stars').textContent = '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars); $('verdict').textContent = ['Everything fell off. Everything.', 'The customer says: “Hmm.”', 'Good work!', 'Professional movers!'][d.stars]; $('sum').replaceChildren(...d.rows.map((r, i) => row(...r, i === d.rows.length - 1 ? 'total' : '')));
  $('payGoals').replaceChildren(...(d.goals || []).map(([t, s]) => goalLine(t, s, true))); $('payNext').textContent = d.next || ''; $('payNext').hidden = !d.next;
  $('want').textContent = d.want; $('want').hidden = !d.want; $('all').textContent = d.news; $('all').hidden = !d.news; $('payRow').hidden = mode === 'guest'; $('payWait').hidden = mode !== 'guest';
}
const goalLine = (text, s, end) => { const li = el('li', text, ['', 'missed', 'had', 'got'][s]); li.prepend(el('i', s > 1 ? '✓' : s ? '✕' : '○')); li.append(el('span', ['', end ? ', not this time' : ', missed', ', done before', end ? ` +${iqd(GOAL_PAY)}` : ''][s], end ? '' : 'sr')); return li; };
/** What the levels bring. */
function levels(back) { $('levelsBack').onclick = back; const n = level(); $('levelNow').textContent = `Level ${n}`; $('levelMore').textContent = `${needFor(n + 1) - game.xp} points to level ${n + 1}. Jobs, stars, goals, coins, drifts and jumps bring points.`; $('levelList').replaceChildren(...LEVELS.map(l => { const li = el('li', null, (l.n <= n ? 'have ' : '') + l.icon); li.append(el('b', l.n), el('span', l.what), el('i', l.n <= n ? '✓' : '')); return li; })); sheet('levels'); }
function row(a, b, c, cls) { const r = el('tr', null, cls); r.append(el('th', a), el('td', b), el('td', c)); return r; }
/** The address book: who can call, who is waiting, and old customers to visit again. */
let page = 0;
function calls() {
  const p = PLACES[page], got = q => q.jobs.reduce((n, j) => n + (game.stars[j.id] || 0), 0);
  $('places').replaceChildren(...PLACES.map((q, n) => {
    const open = isOpen(n, game.stars), b = el('button', null, 'place ' + q.env + (n === page ? ' on' : '')), t = el('span'), k = el('em', q.ku); k.lang = 'ckb'; k.dir = 'rtl'; t.append(el('b', q.name), k); b.append(t, el('i', open ? `${got(q)}/${q.jobs.length * 3} ★` : 'Locked')); b.disabled = !open; b.setAttribute('aria-pressed', n === page);
    if (!open) b.title = `Help two people in ${PLACES[n - 1].name} first`; b.onclick = () => { page = n; play('click'); calls(); }; const li = el('li'); li.append(b); return li; }));
  $('list').replaceChildren(...p.jobs.map(j => {
    const s = game.stars[j.id], waits = queue.includes(j.id), open = s != null || waits, b = el('button', null, 'call' + (waits ? ' new' : '') + (j.boss ? ' boss' : '')), t = el('span'), had = [0, 1, 2].filter(i => (game.goals[j.id] || 0) >> i & 1).length; b.disabled = !open; t.append(el('b', open ? j.who : j.boss > level() ? `Big job, calls at level ${j.boss}` : 'Has not called yet')); if (open) { const k = el('em', j.call); k.lang = 'ckb'; k.dir = 'rtl'; t.append(k, el('small', s != null ? `${j.boss ? 'Big job. ' : ''}Goals: ${had} of 3` : j.say)); }
    b.append(t, el('i', waits ? queue[0] === j.id ? 'Next' : 'Waiting' : s != null ? '★'.repeat(s) + '☆'.repeat(3 - s) : '')); b.onclick = () => { play('click'); const i = queue.indexOf(j.id); if (i >= 0) queue.splice(i, 1); else if (queue.length > 2) queue.pop(); queue.unshift(j.id); aim(); tell(`Drive to ${j.who}. Follow the arrow.`, 7); calls(); }; const li = el('li'); li.append(b); return li; }));
  const next = PLACES.findIndex((q, n) => !isOpen(n, game.stars)); $('hint').textContent = next > 0 ? `Help two people in ${PLACES[next - 1].name}, and ${PLACES[next].name} will call you.` : 'Choose anybody to visit them again.'; $('cash').textContent = iqd(game.money); sheet('calls');
}
function perks() {
  $('cars').replaceChildren(...CARS.map(c => { const have = !c.price || game.cars.includes(c.id), on_ = game.car === c.id, b = el('button', on_ ? 'Driving' : have ? 'Drive' : iqd(c.price), have ? 's' : ''), li = el('li', null, on_ ? 'on' : ''), t = el('span'), k = el('em', c.ku); k.lang = 'ckb'; k.dir = 'rtl'; k.style.textAlign = 'start'; t.append(el('b', c.name), k, el('small', c.what)); b.disabled = on_ || !have && game.money < c.price; b.setAttribute('aria-label', `${c.name}, ${b.textContent}`);
    b.onclick = () => { if (!have) { game.money -= c.price; game.cars.push(c.id); play('cash'); } else play(c.id === 'donkey' ? 'bray' : 'horn'); game.car = c.id; view.setCar(c.id); if (town) town.car = c; save(); perks(); }; li.append(t, b); return li; }));
  $('cash2').textContent = iqd(game.money); $('buy').replaceChildren(...PERKS.map(p => { const have = game.perks[p.id], b = el('button', have ? 'Bought' : iqd(p.price)), li = el('li'), t = el('span'); t.append(el('b', p.name), el('small', p.what)); b.disabled = have || game.money < p.price; b.setAttribute('aria-label', `${p.name}, ${b.textContent}`); b.onclick = () => { game.money -= p.price; game.perks[p.id] = true; save(); play('cash'); perks(); }; li.append(t, b); return li; }));
  $('paints').replaceChildren(...PAINTS.map(([id, hex, price, lv]) => { const locked = lv > level(), have = !locked && lv > 0 || game.paints.includes(id), b = el('button', locked ? `Lv ${lv}` : have ? '' : `${price / 1000}k`, id === game.paint ? 'on' : ''); b.style.background = hex; b.disabled = locked || !have && game.money < price; b.setAttribute('aria-label', `${id} pickup${locked ? `, comes at level ${lv}` : have ? '' : ', ' + iqd(price)}`); b.title = b.getAttribute('aria-label'); b.onclick = () => { if (!have) { game.money -= price; game.paints.push(id); play('cash'); } else play('click'); game.paint = id; paintNow(); save(); perks(); }; return b; })); 
}

const equipment = back => { $('perksBack').onclick = back; perks(); sheet('perks'); };

/* home, settings, pause */
function backdrop() { mode = 'solo'; queue.length = 0; call = null; job = JOBS[0]; load = []; sim = helper = null; fuss = null; wet = false; town = createTown(RAPIER, { got: game.coins, alone: true }); items = []; view.show('town', { job, items: [] }); before = now = shot(); }
function home(why) { link?.close(); link = null; friend = false; code = ''; out.length = 0; phase = 'home'; live = false; scene = { n: 0, what: 'home', job: null, ids: [], text: '' }; ui = {}; paintNow(); view.setCar(game.car); backdrop(); dressUp(); $('news').textContent = why || ''; $('news').hidden = !why; sheet('home'); }
function start(m) { mode = m; queue.length = 0; call = null; load = []; job = JOBS[0]; wipe('وەرە وەرە', () => goTown()); }
/* who you are */
let whose = 0, chosen = () => {};
/** then: what the big button does, and its words. */
function choose(words, then) { whose = 0; chosen = then; $('chosen').textContent = words; $('chooseBack').onclick = () => { play('click'); sheet(then === toFriends ? 'friends' : 'home'); }; $('whose').hidden = then === toFriends || words === 'Done'; mirror(); sheet('choose'); }
const toFriends = () => { namePick(); sheet('friends'); }, namePick = () => { $('myLook').textContent = `Your character: ${buildOf(game.looks[0]).name}`; };
function mirror() {
  const l = game.looks[whose], pick = (i, v) => { l[i] = v; save(); play('click'); dressUp(); mirror(); }, press = (b, on) => { b.setAttribute('aria-pressed', on); if (on) b.classList.add('on'); return b; };
  $('whose').replaceChildren(...[`${TWO[0]} (${chosen.two ? 'player 1' : 'you'})`, `${TWO[1]} (${chosen.two ? 'player 2' : 'helper'})`].map((t, i) => { const b = press(el('button', t, 's'), i === whose); b.onclick = () => { whose = i; play('click'); mirror(); }; return b; }));
  $('bodies').replaceChildren(...BUILDS.map((B, i) => { const b = press(el('button', null, 'body'), l[0] === i), n = el('b', B.name), k = el('em', B.ku), t = el('table'); k.lang = 'ckb'; k.dir = 'rtl'; for (const [q, name] of ['Speed', 'Strength', 'Energy'].entries()) { const r = el('tr'), d = el('td'); const bar = el('i'), f = el('u'); f.style.width = B.bars[q] * 20 + '%'; bar.append(f); d.append(bar); r.append(el('td', name), d); t.append(r); } b.append(n, k, el('small', B.what), t); b.onclick = () => pick(0, i); return b; }));
  $('shirts').replaceChildren(...SHIRTS.map((c, i) => { const b = press(el('button'), l[1] === i); b.style.background = c; b.setAttribute('aria-label', `Shirt ${i + 1}`); b.onclick = () => pick(1, i); return b; })); $('heads').replaceChildren(...HEADS.map(([n, , lv], i) => { const locked = lv > level(), b = press(el('button', locked ? `${n}, level ${lv}` : n, 's'), l[2] === i); b.disabled = locked; b.onclick = () => pick(2, i); return b; }));
}
let setBack = 'home'; const openSettings = back => { setBack = back; $('tuneVol').value = set.music; $('vol').value = set.sound; $('picture').value = set.picture; $('showKeys').checked = set.keys; $('realVoices').checked = set.voices; sheet('settings'); };
function apply() { volume(set.sound / 100); music(set.music / 100); view.sharp = { auto: 0, high: 2, low: .7 }[set.picture]; $('stage').classList.toggle('nokeys', !set.keys); store('wara1set', set); }
function pause() { if (busy || !scene.n || openSheet || phase === 'home') return; $('where').textContent = mode === 'host' ? `Code for your friend: ${code}` : mode === 'guest' ? 'You are playing with a friend.' : ''; $('where').hidden = !online(); $('invite').hidden = mode !== 'host' || !code || !!window.claude; $('again2').hidden = mode === 'guest'; $('again2').textContent = phase === 'town' && !load.length ? 'Tow me to the workshop' : phase === 'town' ? 'Try this drive again' : 'Start this part again'; $('book').hidden = mode === 'guest'; sheet('pause'); }
function goOn() { sheet(null); if (mode !== 'guest') { live = true; bank = 0; } }

/* playing with a friend */
const keysOut = { g: 0, j: 0, h: 0, a: 0, d: 0, o: 0, t: 0 }, keysIn = { x: 0, z: 0, lift: 0, hold: 0, turn: 0, g: 0, j: 0, h: 0, a: 0, d: 0, o: 0, t: 0 }, done = { g: 0, j: 0, h: 0, a: 0, d: 0, o: 0, t: 0 }; let sendIn = 0, fresh = true;
function friendCame(here, weak) { friend = here; if (here) fresh = true; else friendLook = LOOKS[1]; reshape(); if (town && phase === 'town') town.alone = lonely(); keysIn.x = keysIn.z = keysIn.lift = keysIn.hold = keysIn.turn = 0; if (phase !== 'home') tell(here ? `${TWO[1]} is here!` : weak ? 'The connection is weak. Trying again…' : `${TWO[1]} left. A helper takes over.`, 5); if (here) play('fixed'); }
function reshape() { if (!view) return; dressUp(); const s = town ?? sim; if (s) builds().forEach((b, i) => { s.players[i].build = b; }); }
const inviteLink = () => `${location.origin}${location.pathname}?code=${code}`;
async function host() {
  $('friendNews').textContent = 'Connecting…'; $('make').disabled = $('join').disabled = true; const c = newCode();
  try { link = await connect(c, 'host', { friend: friendCame, message: readKeys, end: why => { link = null; friendCame(false); code = ''; tell(why + ' A helper takes over.', 8); } }); code = c; start('host'); $('codeBig').textContent = c; $('friendNews').textContent = ''; } catch (e) { $('friendNews').textContent = e.message; } $('make').disabled = $('join').disabled = false;
}
async function join() {
  const c = cleanCode($('code').value); $('code').value = c; if (c.length < 5) { $('friendNews').textContent = 'The code has five letters or numbers.'; return; } $('friendNews').textContent = 'Connecting…'; $('make').disabled = $('join').disabled = true; snaps.length = 0; heard = -1;
  try { mode = 'guest'; link = await connect(c, 'guest', { friend: () => {}, message: hear, end: why => home(why) }); phase = 'wait'; if (!snaps.length) sheet('waiting'); $('friendNews').textContent = ''; } catch (e) { mode = 'solo'; $('friendNews').textContent = e.message; } $('make').disabled = $('join').disabled = false;
}
const num = (v, m = 1) => Number.isFinite(v) ? max(-m, min(m, v)) : 0;
/** The host hears which keys the friend presses. Presses are counted, so none gets lost. */
function readKeys(m) { if (m?.v) { const l = cleanLook(m.v, LOOKS[1]); if (l.join() !== friendLook.join()) { friendLook = l; reshape(); } } const k = m?.k; if (!Array.isArray(k) || k.length < 10) return; [keysIn.x, keysIn.z, keysIn.lift] = k.slice(0, 3).map(v => num(v)); keysIn.hold = !!k[3]; keysIn.turn = num(k[10]); ['g', 'j', 'h', 'a', 'd', 'o', 't'].forEach((n, i) => { keysIn[n] = num(k[n === 't' ? 11 : 4 + i], 1e9); if (fresh) done[n] = keysIn[n]; }); fresh = false; }
const pressed = n => { if (keysIn[n] === done[n]) return false; done[n] = keysIn[n] > done[n] ? done[n] + 1 : keysIn[n]; return true; };
const thin = v => typeof v === 'number' ? round(v * 1000) / 1000 : Array.isArray(v) ? v.map(thin) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, thin(x)])) : v;
function send(dt) {
  if (!link || (sendIn -= dt) > 0) return; sendIn = .045;
  if (mode === 'guest') { const a = mine(); return link.send({ v: game.looks[0], k: [a.x, a.z, a.lift, a.hold ? 1 : 0, keysOut.g, keysOut.j, keysOut.h, keysOut.a, keysOut.d, keysOut.o, a.turn, keysOut.t].map(v => round(v * 100) / 100) }); }
  if (!friend) return; const d = { s: scene, u: ui, p: thin(now), e: out, l: live ? 1 : 0, c: game.paint, b: game.car, v: looks()[0], w: phase === 'pay' ? payNews : 0 }; if (JSON.stringify(d).length > 3300) { d.e = out.slice(-5); for (const k of ['o']) if (d.p[k]) d.p[k] = Object.fromEntries(Object.entries(d.p[k]).slice(0, 16).map(([i, v]) => [i, v.map(x => round(x * 100) / 100)])); } link.send(d);
}
/** The friend's side: keep the last pictures and show them a moment later, so that they move smoothly. */
const snaps = []; let heard = -1, shown = 0;
function hear(m) {
  if (!m?.s || !m.p || mode !== 'guest') return;
  if (m.s.n !== scene.n && !busy) { const first = !scene.n; wipe(m.s.text || 'وەرە وەرە', () => enter(m)); if (first) heard = m.e.at(-1)?.[0] ?? 0; return; } if (m.s.n !== scene.n || busy) return;
  if (snaps.length && m.p.t < snaps.at(-1).t) snaps.length = 0; if (m.p.t !== snaps.at(-1)?.t) snaps.push(m.p); if (snaps.length > 12) snaps.shift(); ui = m.u; if (m.v) { hostLook = cleanLook(m.v); dressUp(); } view.setCar(carOf(m.b).id); live = !!m.l; for (const [n, name, ...a] of m.e) if (n > heard) { heard = n; if (Object.hasOwn(doers, name)) doers[name](...a); }
}
function enter(m) {
  scene = m.s; job = jobOf(scene.job) ?? JOBS[0]; phase = scene.what; ui = m.u; paintNow(m.c); view.setCar(carOf(m.b).id); hush(); down.clear(); snaps.length = 0; snaps.push(m.p); before = now = m.p; shown = m.p.t;
  if (phase === 'pay') { showPay(m.w || { stars: 0, rows: [], want: '', news: '' }); return sheet('pay'); } items = scene.ids.map(id => job.items.find(i => i.id === id)).filter(Boolean); view.show(phase, { job, items }); hostLook = cleanLook(m.v); dressUp(); sheet(null); live = true;
}

/* controls */
addEventListener('keydown', e => {
  wake(); if (e.code === 'Escape') { if (openSheet === null) pause(); else if (openSheet === 'pause') goOn(); else if (openSheet === 'settings') $('setDone').click(); else if (openSheet === 'friends') sheet('home'); else if (openSheet === 'choose') $('chooseBack').click(); else if (openSheet === 'levels') $('levelsBack').click(); return; } if (openSheet !== null) return;
  if (/^(Arrow|Space|Enter|Slash|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; hit.add(e.code); down.add(e.code); if (e.code === 'KeyT') answer(true); if (e.code === 'KeyY') answer(false); if (e.code === 'KeyG' && phase === 'shop') $('done').click(); if (e.code === 'Tab' && mode !== 'guest' && !busy) { page = max(0, PLACES.findIndex(p => p.jobs.some(j => j.id === queue[0]))); calls(); }
});
addEventListener('pointerdown', wake); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
function pad(i) {
  let g; try { g = [...navigator.getGamepads()].filter(Boolean)[i]; } catch {} if (!g) return {};
  const dz = v => abs(v || 0) < .2 ? 0 : v, b = g.buttons.map(x => x.pressed), was = padWas[i] || []; padWas[i] = b; const car = town && (now?.p[mode === 'same' ? i : me()]?.[0] ?? -1) === 0; if (b[3] && !was[3]) answer(true); if (b[8] && !was[8]) answer(false); if (b[9] && !was[9]) openSheet ? openSheet === 'pause' && goOn() : pause();
  return { x: dz(g.axes[0]) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), z: car ? (b[6] ? 1 : 0) - (b[7] ? 1 : 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0) : dz(g.axes[1]) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), grab: b[2] && !was[2], hold: b[2] || b[0], jump: b[0] && !was[0], horn: b[1] && !was[1], lift: (b[5] ? 1 : 0) - (b[4] ? 1 : 0) - dz(g.axes[3]), turn: b[7] ? 1 : 0, tip: b[6] && !was[6] };
}
/* a phone: a stick on the left, buttons on the right. The buttons press the same keys. */
const stick = { x: 0, z: 0, id: null };
function touchPad() {
  const s = $('stick'), nub = s.firstElementChild, move = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, z = (e.clientY - r.top - R) / R; const l = hypot(x, z); if (l > 1) { x /= l; z /= l; } stick.x = abs(x) < .16 ? 0 : x; stick.z = abs(z) < .16 ? 0 : z; nub.style.transform = `translate(${x * R * .6}px,${z * R * .6}px)`; }, end = () => { stick.x = stick.z = 0; stick.id = null; nub.style.transform = ''; };
  s.onpointerdown = e => { stick.id = e.pointerId; s.setPointerCapture(e.pointerId); move(e); }; s.onpointermove = e => { if (e.pointerId === stick.id) move(e); }; s.onpointerup = s.onpointercancel = s.onlostpointercapture = end;
  for (const b of $('pads').children) { const c = b.dataset.key, off = () => { down.delete(c); b.classList.remove('on'); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down.add(c); hit.add(c); b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off; b.oncontextmenu = e => e.preventDefault(); }
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') $('stage').classList.add('touch'); }, true); if (matchMedia('(hover:none) and (pointer:coarse)').matches) $('stage').classList.add('touch');
}
const PADS = { room: ['Grab', 'Up', 'Down', 'Jump'], pet: ['Pet', 'Up', 'Down', 'Jump'], carry: ['Let go', 'Up', 'Down', 'Jump', 'Turn', 'Tip'], alive: ['Let go', 'Up', 'Down', 'Jump', 'Turn'], fix: ['Hit', 'Up', 'Down', 'Jump'], drive: ['Turbo', 'Drift', 'Get out', 'Horn'], ropes: ['Ropes', '', 'Get out', 'Horn'], foot: ['Kick', '', '', 'Jump'], car: ['Get in', '', '', 'Jump'], tea: ['Tea', '', '', 'Jump'] };
function keys(k, p) { const j = k.jump.some(c => hit.has(c)); return { x: (down.has(k.right) - down.has(k.left)) + (p.x || 0), z: (down.has(k.down) - down.has(k.up)) + (p.z || 0), grab: k.grab.some(c => hit.has(c)) || p.grab, jump: j || p.jump, lift: ((down.has(k.high) || hit.has(k.high)) - (down.has(k.low) || hit.has(k.low))) + (p.lift || 0), hold: k.grab.some(c => down.has(c)) || p.hold, turn: down.has(k.turn) || p.turn ? 1 : 0, tip: hit.has(k.tip) || p.tip, horn: j || p.horn }; }
/** Alone at this computer, both halves of the keyboard move the same person. */
function mine() { const a = keys(KEYS[0], pad(0)), b = keys(KEYS[1], pad(1)); hit.clear(); return { x: a.x + b.x + stick.x, z: a.z + b.z + stick.z, grab: a.grab || b.grab, jump: a.jump || b.jump, lift: a.lift + b.lift, turn: a.turn || b.turn, tip: a.tip || b.tip, hold: a.hold || b.hold, horn: a.horn || b.horn }; }
function read() {
  if (mode === 'same') { const a = keys(KEYS[0], pad(0)), b = keys(KEYS[1], pad(1)); hit.clear(); return [a, b]; }
  const a = mine(); if (lonely()) return [a, town ? { hold: ropeMan(town) } : helper()]; if (pressed('a')) answer(true); if (pressed('d')) answer(false); return [a, { x: keysIn.x, z: keysIn.z, lift: pressed('o') ? -1 : keysIn.lift, turn: keysIn.turn, tip: pressed('t'), hold: keysIn.hold, grab: pressed('g'), jump: pressed('j'), horn: pressed('h') }];
}

/* what happened */
/** Is there something of the surprise to hit (4) or to pet (5) here? */
const nearFuss = p => { const x = now.x; if (!x || !x[1] || x[0] !== 0 && x[0] !== 2 || x[8]) return 0; const [a, , c] = x[0] ? x.slice(3) : POST; return hypot(a - p[0], c - p[2]) < 1.5 ? x[0] ? 5 : 4 : 0; };
function thank(text) { if (thanked) return void tell(text, 5); thanked = true; game.money += REWARD; gain(10); fx('play', 'coin', 0); tell(`${text} +${iqd(REWARD)}`, 5); }
function reactFuss(e) {
  const t = e.type, any = floor(random() * 2), k = e.kind, at = e.item && now.i[sim.items.indexOf(e.item)];
  if (t === 'trouble') { if (k === 'child') return; tell($('stage').classList.contains('touch') ? TROUBLES[k].tip : TROUBLES[k].tip.replace('Hit the fuse box', 'Press E at the fuse box'), 9); if (k === 'rain') wet = true; if (k === 'dark') fx('play', 'dark', 0); if (k === 'dog') fx('play', 'bark', 0); speak(any, k, true); }
  else if (t === 'spark') { fx('play', 'spark', 0); fx('puff', POST[0], 1.3, POST[2] + .2, 5, .7); fx('shake', .05); if (e.left) tell(`${e.left} more!`, 3); }
  else if (t === 'light') { fx('play', 'light', 0); speak(any, 'light', true); if (e.n != null) thank('The light is back!'); else tell('The light is back.', 4); }
  else if (t === 'thunder') { fx('flash'); fx('play', 'thunder', 0); if (random() < .4) speak(any, 'rain'); } else if (t === 'bark') fx('play', 'bark', 0);
  else if (t === 'steal') { fx('play', 'bark', 0); speak(any, 'steal', true); tell(`The dog has the ${e.item.name.toLowerCase()}! Go to it and pet it with empty hands.`, 5); } else if (t === 'letgo') { fx('play', 'drop', 0); }
  else if (t === 'petted') { fx('play', 'giggle', 0); fx('puff', now.x[3], now.x[4] + .5, now.x[5], 7, .8); speak(e.n, 'petted', true); thank('The dog is your friend now!'); }
  else if (t === 'giggle') { fx('play', 'giggle', 0); fx('knock', sim.items.indexOf(e.item)); if (!e.item.holders.length || random() < .3) speak(e.item.holders[0]?.n ?? any, 'child'); if (e.item.holders.length) tell($('stage').classList.contains('touch') ? 'Somebody is in there! Press Tip.' : 'Somebody is in there! Press C to tip it over.', 3); else if (tipLeft <= 0) tell(`The ${e.item.name.toLowerCase()} is giggling. Pick it up!`, 3); }
  else if (t === 'childout') { fx('play', 'giggle', 0); fx('puff', at[0], at[1], at[2], 12, 1); speak(e.item.holders[0]?.n ?? any, 'childout', true); thank('You found the child!'); } else return false; return true;
}
const who = e => e.item?.holders?.[0]?.n ?? floor(random() * 2);
const cry = it => ({ hens: 'cluck', parrot: 'squawk' })[it.kind] ?? 'baa';
function reactRoom(events) {
  for (const e of events) {
    if (reactFuss(e) !== false) continue; const n = e.item && sim.items.indexOf(e.item), at = e.item && now.i[n];
    if (e.type === 'baa') { fx('play', cry(e.item), 0); if (random() < .4) speak(floor(random() * 2), 'animal'); }
    else if (e.type === 'grab') { fx('play', 'grab', 0); if (e.item.alive) fx('play', cry(e.item), 0); if (!e.item.light) speak(e.n, e.item.holders.length > 1 ? 'both' : 'alone'); }
    else if (e.type === 'drop' || e.type === 'slip') fx('play', 'drop', 0); else if (e.type === 'miss' || e.type === 'jump') fx('play', e.type, 0);
    else if (e.type === 'hit') { const k = min(1, e.kick / 5); fx('play', 'hit', k); fx('puff', at[0], at[1] - .2, at[2], 3 + k * 8, 1); if (k > .3) fx('shake', k * .1); fx('knock', n); if (e.harm > 1.5 && phase === 'house') stat.knocks++; if (e.harm > 1.5) speak(phase === 'house' && random() < .4 ? 2 : who(e), phase === 'house' && !e.item.holders.length ? 'guest' : 'hit'); }
    else if (e.type === 'tumble' || e.type === 'squash') { if (phase === 'house' && mortal(e.n)) stat.falls++; fx('play', 'tumble', 0); const p = now.p[e.n]; fx('puff', p[0], p[1] + .2, p[2], 9, 1); fx('shake', .05); speak(e.n, 'tumble', true); }
    else if (e.type === 'puffed' || e.type === 'cannot') { fx('play', e.type === 'puffed' ? 'puffed' : 'miss', 0); speak(e.n, e.type, true); if (e.n === 0 || mode !== 'solo') tell(e.type === 'puffed' ? 'Out of breath! Stand still for a moment.' : 'Slim people cannot raise things. Let somebody else do it.', 4); }
    else if (e.type === 'tip') { fx('play', 'turn', 0); if (!e.item.light) speak(e.n, 'tip'); } else if (e.type === 'spill') { fx('play', 'spill', 0); fx('puff', at[0], at[1] - e.item.half[1], at[2], 4, .8); speak(who(e), 'spill'); tell(`${e.item.name}: the water runs out. Keep it level!`, 2); } else if (e.type === 'rattle') { fx('play', 'rattle', 0); if (random() < .1) speak(who(e), 'rattle'); }
    else if (e.type === 'loaded') { fx('play', 'loaded', 0); speak(floor(random() * 2), 'loaded'); }
    else if (e.type === 'fix') { fx('play', e.good ? 'nail' : 'ouch', e.good); fx('puff', at[0], at[1] + e.item.half[1] * .6, at[2], e.good ? 3 : 1, .6); fx('knock', n); if (!e.good) speak(e.n, 'ouch', true); else if (e.good === 2) speak(e.n, 'great'); }
    else if (e.type === 'fixed') { fx('play', 'fixed', 0); fx('puff', at[0], at[1], at[2], 12, 1); speak(e.n, 'fixed', true); }
    else if (e.type === 'win') finish();
  }
  sim.players.forEach((p, i) => { if (p.pull > .35) speak(1 - i, 'stuck'); if (p.item && !p.item.light && abs(p.lift - (p.told || 0)) > .5) { speak(i, p.lift > (p.told || 0) ? 'up' : 'down'); p.told = p.lift; } if (!p.item) p.told = 0; if (p.fix && !p.item && hypot(...p.want) < .1) { const a = p.body.translation(), c = p.fix.body.translation(), w = atan2(c.x - a.x, c.z - a.z) - p.yaw; p.yaw += atan2(sin(w), cos(w)) * STEP * 9; } });
}
function finish() {
  if (phase === 'house') { load = lying(); spent.house = sim.time; fx('play', 'win', 0); speak(2, 'bye', true); const s = sim; setTimeout(function go() { if (sim !== s || phase !== 'house') return; if (!live) return void setTimeout(go, 300); wipe('To the workshop!', () => goTown(job.id, load)); }, 2000); }
  else if (phase === 'shop') { spent.shop = sim.time; fx('play', 'win', 0); const s = sim; setTimeout(() => sim === s && phase === 'shop' && pay(), 1700); }
}
function reactTown(events) {
  const t = town.truck;
  for (const e of events) {
    const p = town.players[e.n];
    if (e.type === 'horn' || e.type === 'beep') fx('play', e.type === 'horn' && game.car === 'donkey' ? 'bray' : e.type, 0); else if (e.type === 'baa') { fx('play', e.look === 'hen' ? 'cluck' : 'baa', 0); fx('shake', .06); } else if (e.type === 'ice') { fx('play', 'slide', 0); speak(1, 'ice'); } else if (e.type === 'cone') { fx('play', 'jump', 0); fx('play', 'hit', .3); speak(1, 'cone'); }
    else if (e.type === 'hit') { fx('play', 'hit', min(1, e.kick / 5)); fx('knock', town.items.indexOf(e.item)); } else if (e.type === 'bump') { fx('play', 'bump', 0); fx('shake', e.hard ? .1 : .04); if (e.hard) speak(1, 'bump'); } else if (e.type === 'crash') { fx('play', 'crash', 0); fx('shake', .14); fx('puff', t.x + cos(t.a) * 3, 1, t.z - sin(t.a) * 3, 12, 2.4); speak(1, 'crash', true); }
    else if (e.type === 'jump') { fx('play', 'fly', 0); speak(1, 'jump', true); } else if (e.type === 'land') { fx('play', 'crash', 0); fx('shake', .12); fx('puff', t.x, .2, t.z, 14, 2.2); if (e.air > .6) { const won = round(e.air * 4) * 1000; game.money += won; gain(6); tell(`${e.air.toFixed(1)} seconds in the air! +${iqd(won)}`, 3); } }
    else if (e.type === 'drift') { if (load.length) stat.drift = max(stat.drift, e.long); const won = min(6, round(e.long * 2)) * 500; game.money += won; gain(4); speak(1, 'drift'); fx('play', 'coin', 0); tell(`Drift! ${e.long.toFixed(1)} seconds, +${iqd(won)}`, 2.5); }
    else if (e.type === 'fell') { fx('play', 'tumble', 0); speak(1, 'fell', true); } else if (e.type === 'thud') { fx('play', 'hit', .8); fx('puff', e.item.ground.x, .2, e.item.ground.z, 8, 2); } else if (e.type === 'back') { fx('play', 'loaded', 0); speak(1, 'back', true); }
    else if (e.type === 'herd') { if (e.first) speak(1, { hen: 'hen', goat: 'goat', cow: 'cow' }[e.look] || 'sheep', true); } else if (e.type === 'in') { fx('play', 'door', 0); speak(e.n, 'mount'); } else if (e.type === 'out') fx('play', 'door', 0); else if (e.type === 'hop') fx('play', 'jump', 0); else if (e.type === 'kick') fx('play', 'kick', 0); else if (e.type === 'tea') { fx('play', 'tea', 0); speak(e.n, 'tea', true); tell('Strong tea! You run faster now.', 4); } else if (e.type === 'pulled') speak(e.n, 'wait', true);
    else if (e.type === 'tumble') { if (load.length && mortal(e.n)) stat.falls++; fx('play', 'tumble', 0); fx('puff', p.x, .3, p.z, 9, 1); speak(e.n, 'tumble', true); } else if (e.type === 'goal') { fx('play', 'goal', 0); speak(floor(random() * 2), 'goal', true); tell(`Goal! ${e.score[0]} : ${e.score[1]}`, 4); }
    else if (e.type === 'coin') { const c = coins[e.id]; fx('play', 'coin', 0); fx('puff', c.x, 1, c.z, 6, 1); game.coins.push(e.id); game.money += 5000; gain(15); save(); tell(game.coins.length === coins.length ? 'You found every gold coin in the town!' : `Gold coin ${game.coins.length} of ${coins.length}: 5,000 IQD`, 4); }
    else if (e.type === 'arrived') arrive();
  }
  const lost = town.items.filter(i => i.ground && i.far < 90).sort((a, b) => a.far - b.far)[0]; if (lost) tell(lost.near > 0 ? `Picking up: ${lost.name}` : lost.far < 12 ? `${lost.name} is here. Stop!` : `${lost.name} fell off, ${round(lost.far)} m away. Go back and stop beside it.`, .4);
  if (t.boost && !t.blown) fx('play', 'boost', 0); t.blown = t.boost; if (town.tired) speak(1, 'rope'); town.players.forEach(p => { if (p.puffed && !p.said) { fx('play', 'puffed', 0); speak(p.n, 'puffed', true); } p.said = p.puffed; });
}
function arrive() {
  if (load.length) { spent.drive = town.time; after = { load: town.load(), all: town.items.map(i => ({ id: i.id, health: i.health })) }; fx('play', 'win', 0); if (after.load.length) wipe('The workshop', goShop); else { town.goal = null; pay(); } return; }
  job = jobOf(queue.shift()); thanked = false; fx('play', 'door', 0); wipe(job.who, goHouse);
}

/* the words and bars on the screen. The friend gets the same ones. */
function news() {
  const s = town ?? sim, list = s.items.map(i => [i.name, round(i.health), town ? i.body ? '' : 'lost' : i.loaded && (phase !== 'shop' || i.health === 100) ? 'ok' : '']), doing = phase !== 'town' || load.length;
  return { i: list, tip: tipLeft > 0 ? tip : '', c: doing ? floor(spentNow()) : -1, o: doing ? goalsNow() : 0, d: phase !== 'shop' ? 0 : sim.items.every(i => i.loaded) ? 2 : 1, r: town && load.length ? [round(town.power * 100), town.tired ? 1 : 0] : 0, k: call ? [call.job.id, round(call.left)] : 0, g: town?.goal ? load.length ? 'Workshop' : jobOf(queue[0])?.who ?? '' : '', q: queue.length, m: game.money, f: game.coins, x: [levelOf(game.xp), round((game.xp - needFor(levelOf(game.xp))) / (needFor(levelOf(game.xp) + 1) - needFor(levelOf(game.xp))) * 100)], w: mode === 'host' && !friend ? 1 : 0 };
}
let drawn = {}; const changed = (k, v) => { const j = JSON.stringify(v); if (drawn[k] === j) return false; drawn[k] = j; return true; };
function paper() {
  const u = ui, p = now?.p; if (!u.i || !p) return;
  if (changed('i', u.i)) $('items').replaceChildren(...u.i.map(([name, h, cls]) => { const li = el('li', null, cls), bar = el('i'), f = el('u'); f.style.width = h + '%'; f.style.background = h > 60 ? '#4f9a4a' : h > 30 ? '#e0a020' : '#c93a2a'; bar.append(f); li.append(el('b', name), bar); li.title = `${h}%`; return li; }));
  if (changed('tip', u.tip)) { if (u.tip) $('tip').textContent = u.tip; $('tip').classList.toggle('off', !u.tip); } if (changed('c', u.c)) { $('time').hidden = u.c < 0; $('time').textContent = clock(max(0, u.c)); } if (changed('m', u.m)) $('money').textContent = iqd(u.m);
  if (changed('d', u.d)) { $('done').hidden = !u.d || mode === 'guest'; $('done').disabled = u.d !== 2; }
  if (u.x && changed('x', u.x)) { $('level').firstElementChild.textContent = `Level ${u.x[0]}`; $('xp').style.width = u.x[1] + '%'; } $('codeChip').hidden = !u.w || mode !== 'host' || !code;
  { const small = !!now.T && ($('stage').classList.contains('touch') || innerHeight < 620); if (changed('o', [u.o, job.id, small])) { $('goals').hidden = !u.o || !!small; if (u.o) $('goals').replaceChildren(...goalsOf(job).map((g, i) => goalLine(g.text, u.o[i]))); } }
  const drives = now.T && (mode === 'same' ? p.some(q => q[0] === 0) : p[me()][0] === 0); $('nitro').hidden = !drives; if (drives) { $('gas').style.width = now.T[13] * 100 + '%'; $('nitro').classList.toggle('on', !!now.T[15]); $('speed').textContent = round(abs(now.T[4]) * 5); }
  $('rope').hidden = !u.r; if (u.r) { $('power').style.width = u.r[0] + '%'; $('rope').classList.toggle('tired', !!u.r[1]); $('rope').classList.toggle('on', !!now.T?.[10]); }
  if (changed('k', u.k && u.k[0])) { $('ringing').hidden = !u.k; clearTimeout(talkAt); quiet('phone'); if (u.k && set.voices) { const j = jobOf(u.k[0]); talkAt = setTimeout(() => { if (openSheet === null) voice(sexOf(j), j.call, j.person.pitch, true); }, 900); } if (u.k) { const j = jobOf(u.k[0]); $('caller').textContent = j.who; $('callKu').textContent = j.call; $('callEn').textContent = j.say; $('callFrom').textContent = `${j.boss ? 'Big job! ' : ''}${placeOf(j).name}, ${j.items.length} things`; $('ringing').classList.toggle('boss', !!j.boss); } }
  const mans = mode === 'same' ? [0, 1] : [me()], modes = mans.map(i => now.T ? [i, ['drive', 'ropes'][p[i][0]] ?? 'foot', p[i][10]] : [i, 'room', p[i][12] >= 0 ? items[p[i][12]]?.alive || items[p[i][12]]?.ball ? 3 : 2 : phase === 'shop' && p[i][16] >= 0 ? 1 : nearFuss(p[i])]);
  if (changed('h', [modes, set.keys, mode])) [0, 1].forEach(n => { const m = modes[n], b = $('p' + (n + 1)); b.hidden = !m || !set.keys; if (m) b.replaceChildren(...hints(n, m[1], m[2]).flatMap(([k, t]) => [el('kbd', k), ` ${t} `])); });
  { const m = modes[0], where = m[1] === 'foot' ? ['foot', 'car', 'tea'][m[2]] : m[1] === 'room' ? ['room', 'fix', 'carry', 'alive', 'fix', 'pet'][m[2]] : m[1]; if (changed('pads', where)) [...$('pads').children].forEach((b, i) => { b.textContent = PADS[where][i]; b.hidden = !PADS[where][i]; }); }
  $('map').hidden = !now.T; if (now.T) radar(u); else $('goal').hidden = true;
}
const pen = $('map').getContext('2d');
function radar(u) {
  const D = 168, c = pen, me_ = now.p[me()], on = me_[0] < 0, x0 = on ? me_[1] : now.T[0], z0 = on ? me_[3] : now.T[2], a = me_[9], k = .62, at = (x, z) => { const dx = x - x0, dz = z - z0, f = dx * cos(a) - dz * sin(a), r = dx * sin(a) + dz * cos(a); return [D / 2 + r * k, D * .6 - f * k]; };
  c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, D, D); c.save(); c.beginPath(); c.arc(D / 2, D / 2, D / 2 - 3, 0, 7); c.fillStyle = '#e9d6a5'; c.fill(); c.clip(); c.lineCap = c.lineJoin = 'round';
  for (const [w, col] of [[8.5, '#b99e69'], [6, '#fffaf0']]) { c.strokeStyle = col; c.lineWidth = w; for (const l of [...spokes, RINGROAD, inner]) { c.beginPath(); for (let i = 0; i < l.pts.length; i += 4) c.lineTo(...at(l.pts[i].x, l.pts[i].z)); c.lineTo(...at(l.pts.at(-1).x, l.pts.at(-1).z)); if (l.closed) c.closePath(); c.stroke(); } }
  c.fillStyle = '#c8452f'; const s = at(SHOP.x, SHOP.z); c.fillRect(s[0] - 5, s[1] - 4, 10, 8);
  if (on) { c.fillStyle = '#2f8f97'; const t = at(now.T[0], now.T[2]); c.beginPath(); c.arc(...t, 4.5, 0, 7); c.fill(); } c.restore(); c.strokeStyle = '#2c1408'; c.lineWidth = 4; c.beginPath(); c.arc(D / 2, D / 2, D / 2 - 3, 0, 7); c.stroke();
  if (now.g) { let [x, y] = at(...now.g); const dx = x - D / 2, dy = y - D / 2, d = hypot(dx, dy), R = D / 2 - 10; if (d > R) { x = D / 2 + dx / d * R; y = D / 2 + dy / d * R; } c.fillStyle = '#e8930c'; c.strokeStyle = '#2c1408'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = '#c8452f'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(D / 2, D * .6 - 9); c.lineTo(D / 2 + 6, D * .6 + 6); c.lineTo(D / 2, D * .6 + 3); c.lineTo(D / 2 - 6, D * .6 + 6); c.closePath(); c.fill(); c.stroke();
  $('goal').hidden = !now.g; if (now.g) { const dx = now.g[0] - x0, dz = now.g[1] - z0, f = dx * cos(a) - dz * sin(a), r = dx * sin(a) + dz * cos(a); $('arrow').style.transform = `rotate(${atan2(r, f)}rad)`; if (changed('g', [u.g, round(hypot(dx, dz) / 5)])) $('goalText').textContent = `${u.g}, ${round(hypot(dx, dz) / 5) * 5} m`; }
}

/* one picture */
const mixYaw = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k, steps = [0, 0], lerp = (a, b, k) => a + (b - a) * k, vec = (a, b, i, k) => new THREE.Vector3(lerp(a[i], b[i], k), lerp(a[i + 1], b[i + 1], k), lerp(a[i + 2], b[i + 2], k)), turn = (a, b, i, k) => new THREE.Quaternion(a[i], a[i + 1], a[i + 2], a[i + 3]).normalize().slerp(qb.set(b[i], b[i + 1], b[i + 2], b[i + 3]).normalize(), k);
function frame(t) {
  requestAnimationFrame(frame); const dt = min(.1, max(0, (t - last) / 1000)); last = t; time += dt; if (!before) return; let k = 1;
  if (mode === 'guest' && phase !== 'home') {
    if (openSheet === null) for (const [n, c] of [['g', 'grab'], ['j', 'jump'], ['h', 'jump'], ['o', 'low'], ['t', 'tip']]) if (KEYS.some(q => [q[c]].flat().some(x => hit.has(x)))) keysOut[n]++;
    { const g = pad(0); if (g.grab) keysOut.g++; if (g.jump) keysOut.j++; if (g.horn) keysOut.h++; if (g.tip) keysOut.t++; } hit.clear();
    if (snaps.length) { const end = snaps.at(-1).t; shown += live ? dt : 0; const want = end - .1; shown += (want - shown) * (abs(want - shown) > .5 ? 1 : min(1, dt * 3)); while (snaps.length > 2 && snaps[1].t <= shown) snaps.shift(); before = snaps[0]; now = snaps[1] ?? snaps[0]; k = now.t > before.t ? max(0, min(1, (shown - before.t) / (now.t - before.t))) : 1; }
  } else if (live || phase === 'home' && !busy) {
    const fast = window.wara.fast || 1; bank += dt * fast; let n = 0;
    while (bank >= STEP && n++ < 7 * fast) {
      bank -= STEP; const a = phase === 'home' ? [{}, {}] : window.wara.pilot ? [window.wara.pilot(), town ? { hold: ropeMan(town) } : lonely() ? helper() : read()[1]] : read(); before = now;
      if (phase === 'home') { town.step(a); now = shot(); continue; } if (town) { const ev = town.step(a).slice(); now = shot(); reactTown(ev); } else { const ev = (fuss ?? sim).step(a).slice(); now = shot(); reactRoom(ev); }
      if (live) phone(STEP); tipLeft -= STEP; if (!live) break;
    }
    if (n >= 7 * fast) bank = 0; k = live || phase === 'home' ? min(1, bank / STEP) : 1; if (live) ui = news();
  }
  tune(live && openSheet === null || phase === 'home', phase !== 'town' || openSheet !== null); send(dt); if (!now || !before || !!now.T !== !!before.T || !!now.T !== (view.place === 'town')) return; now.T ? townPicture(k, dt) : roomPicture(k, dt); if (openSheet === null) paper(); talk(dt); for (const n in shakes) shakes[n] = max(0, shakes[n] - dt * 2);
}
function roomPicture(k, dt) {
  const A = before, B = now, G = PLANS[phase === 'house' ? job.plan || 'house' : 'house'].guest, st = { time, ghost: job.person.ghost, intro: false, carrying: B.p.some(p => p[12] >= 0), guestTalk: bubbles[2].left, guestYaw: 0, fuss: B.x && (A.x?.length === B.x.length && B.x.length > 3 ? B.x.map((v, i) => i < 3 || i > 6 ? v : i === 6 ? mixYaw(A.x[6], v, k) : lerp(A.x[i], v, k)) : B.x),
    items: B.i.map((b, i) => { const a = A.i[i] ?? b; return { pos: vec(a, b, 0, k), q: turn(a, b, 3, k), held: !!b[7], shake: shakes[i] || 0 }; }),
    players: B.p.map((b, i) => { const a = A.p[i], f = b[7]; return { pos: vec(a, b, 0, k), yaw: mixYaw(a[3], b[3], k), vx: b[4], vy: b[5], vz: b[6], ground: !!(f & 1), stun: b[8], strain: b[9], time, talk: bubbles[i].left, light: !!(f & 2), half: b[11], grip: null, fixing: !!(f & 4), swing: b[10] }; }) };
  B.p.forEach((b, i) => { const s = st.items[b[12]]; if (s) st.players[i].grip = new THREE.Vector3(b[13], b[14], b[15]).applyQuaternion(s.q).add(s.pos); });
  st.guestYaw = atan2(st.players[0].pos.x - G[0], st.players[0].pos.z - G[2]); if (st.players[0].pos.y > 1.5) st.guestYaw = .3; footsteps(st.players, dt); view.drawRoom(st, dt); engine(-1); rain(live && B.x?.[0] === 1 && B.x[1] ? 1 : 0); breaths(st.players, B.p.map(b => b[17]));
  B.p.forEach((b, i) => { const bar = $('fix' + i), on = live && openSheet === null && phase === 'shop' && b[16] >= 0; bar.hidden = !on; if (!on) return; const [x, y] = view.screen(st.players[i].pos.x, st.players[i].pos.y + 1.75, st.players[i].pos.z), z = B.z; bar.style.left = x * 100 + '%'; bar.style.top = y * 100 + '%'; bar.children[0].style.cssText = `left:${(.5 - z) * 100}%;width:${z * 200}%`; bar.children[1].style.left = lerp(A.p[i][16] < 0 ? b[16] : A.p[i][16], b[16], k) * 100 + '%'; });
}
/** A little bar over the head of somebody who is losing breath. */
function breaths(list, left) { list.slice(0, 2).forEach((p, i) => { const t = $('name' + i), on = live && openSheet === null && p.seat !== 0 && !bubbles[i].d.classList.contains('on'); t.hidden = !on; if (!on) return; const h = view.head(i), [x, y] = view.screen(h.x, h.y + .5, h.z); t.style.left = x * 100 + '%'; t.style.top = y * 100 + '%'; }); left.forEach((v, i) => { const b = $('breath' + i), on = live && openSheet === null && v < .97 && list[i].seat !== 0; b.hidden = !on; if (!on) return; const h = view.head(i), [x, y] = view.screen(h.x, h.y + .42, h.z); b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; b.firstElementChild.style.width = v * 100 + '%'; b.classList.toggle('low', v < .3); }); }
const footsteps = (list, dt) => list.forEach((p, i) => { if (live && p.ground && p.seat == null && hypot(p.vx, p.vz) > .8 && (steps[i] += dt * hypot(p.vx, p.vz)) > 1) { steps[i] = 0; play('step'); } });
function townPicture(k, dt) {
  const a = before.T, b = now.T, m = i => lerp(a[i], b[i], k), things = {}; for (const i in now.o) { const q = now.o[i], p = before.o[i] ?? q; things[i] = [lerp(p[0], q[0], k), lerp(p[1], q[1], k), mixYaw(p[2], q[2], k), q[3], q[4]]; }
  const eyes = mode === 'same' ? [0, 1] : [me()], donkey = view.car === 'donkey', st = { time, wet: !!now.r, home: phase === 'home', things, eyes, cam: mixYaw(before.p[eyes[0]][9], now.p[eyes[0]][9], k), goal: now.g || null, ball: vec(before.b, now.b, 0, k).toArray(), left: { has: i => !(ui.f ?? game.coins).includes(i) }, holding: !!b[10], truck: { x: m(0), y: m(1), z: m(2), a: mixYaw(a[3], b[3], k), v: b[4], steer: m(5), roll: m(6), pitch: m(7), hop: m(8), off: !!b[9], brake: !!b[12], w: m(14) || 0, boost: !!b[15], slide: !!b[12] && abs(b[14] || 0) > 1 },
    players: now.p.map((q, i) => { const p = before.p[i]; return { seat: q[0] < 0 ? null : q[0], pos: p[0] === q[0] ? vec(p, q, 1, k) : new THREE.Vector3(q[1], q[2], q[3]), yaw: mixYaw(p[4], q[4], k), vx: q[5], vy: q[6], vz: q[7], ground: q[2] < .02, stun: q[8], time, talk: bubbles[i].left }; }),
    items: now.i.map((q, i) => { const p = before.i[i]?.[0] === q[0] ? before.i[i] : q; return { inside: !!q[0], pos: vec(p, q, 1, k), q: turn(p, q, 4, k), shake: 0 }; }) };
  if (openSheet === 'choose') { const P = [9, 0, 13]; st.pick = P; st.truck.v = 0; [0, 1].forEach(i => { const me_ = i === whose; Object.assign(st.players[i], { seat: null, pos: new THREE.Vector3(P[0] + (me_ ? 0 : 1.25), 0, P[2] - (me_ ? 0 : 2.4)), yaw: me_ ? sin(time * .7) * .5 : -.2, vx: 0, vy: 0, vz: 0, ground: true, stun: 0 }); }); }
  footsteps(st.players, dt); view.drawTown(st, dt); breaths(st.players, now.p.map(q => q[11])); $('fix0').hidden = $('fix1').hidden = true; rain(live && now.r ? 1 : 0); if (donkey && live && !b[1] && (clops += abs(b[4]) * dt) > 1.1) { clops = 0; play('clop'); } engine(!donkey && live && openSheet === null && st.players.some(p => p.seat === 0) ? abs(b[4]) : -1, b[11], b[9] ? 0 : abs(b[14] || 0), b[15]);
}
function talk(dt) {
  bubbles.forEach((b, i) => { b.left -= dt; b.quiet -= dt; if (b.left <= 0) { b.d.classList.remove('on'); return; } const p = i === 2 ? (([x, y, z]) => ({ x, y: y + 1.25, z }))(PLANS[job.plan || 'house'].guest) : now.T && now.p[i][0] === 0 ? { x: now.T[0], y: 1.9, z: now.T[2] } : view.head(i), [x, y] = view.screen(p.x, p.y + .48, p.z); const edge = (b.d.offsetWidth / 2 + 10) / $('stage').clientWidth; b.d.style.left = max(edge, min(1 - edge, x)) * 100 + '%'; b.d.style.top = max(.16, min(.95, y)) * 100 + '%'; b.d.style.marginTop = i < 2 && !$('fix' + i).hidden ? '-34px' : 0; });
}

/* buttons */
const on = (id, f) => { $(id).onclick = e => { e.currentTarget.blur(); play('click'); f(e); }; };
on('play', () => choose('Start', () => start('solo'))); on('chosen', () => chosen()); on('myLook', () => choose('Done', toFriends)); on('toLook', () => choose('Done', () => sheet('home'))); on('withFriends', () => { $('friendNews').textContent = ''; toFriends(); }); on('toSettings', () => openSettings('home')); on('toLevels', () => levels(() => { play('click'); sheet('home'); })); on('pauseLevels', () => levels(() => { play('click'); sheet('pause'); })); const both = () => start('same'); both.two = true; on('same', () => choose('Start', both)); $('tuneVol').oninput = e => { set.music = +e.target.value; apply(); }; on('invite', async () => { const b = $('invite'); try { await navigator.clipboard.writeText(inviteLink()); b.textContent = 'Copied! Send it to your friend'; } catch { b.textContent = inviteLink(); } }); touchPad(); on('make', host); on('join', join); on('friendsBack', () => sheet('home')); $('code').oninput = e => { e.target.value = cleanCode(e.target.value); }; $('code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(); } };
$('vol').oninput = e => { set.sound = +e.target.value; apply(); }; $('vol').onchange = () => play('coin'); $('picture').onchange = e => { set.picture = e.target.value; apply(); }; $('showKeys').onchange = e => { set.keys = e.target.checked; apply(); }; $('realVoices').onchange = e => { set.voices = e.target.checked; apply(); }; on('setDone', () => sheet(setBack));
on('stop', pause); on('goOn', goOn); on('again2', restart); on('book', () => { page = max(0, PLACES.findIndex(p => p.jobs.some(j => j.id === queue[0]))); calls(); }); on('pauseSet', () => openSettings('pause')); on('toHome', () => home()); on('leaveWait', () => home());
on('callsBack', goOn); on('shopping', () => equipment(calls)); on('yes', () => answer(true)); on('no', () => answer(false)); on('next', () => wipe('The town', () => goTown())); on('toPerks', () => equipment(() => { play('click'); sheet('pay'); })); on('again', () => { const i = queue.indexOf(job.id); if (i >= 0) queue.splice(i, 1); queue.unshift(job.id); wipe('The town', () => goTown()); });
on('done', () => { if (live && phase === 'shop' && !$('done').disabled) { spent.shop = sim.time; pay(); } });
try {
  await Promise.all([RAPIER.init(), document.fonts.load('900 40px Vazirmatn', 'شو').catch(() => {})]);
  view = createView($('view'), $('stage')); view.setCar(game.car); apply(); paintNow(); backdrop(); for (const id of ['play', 'withFriends']) $(id).disabled = false; $('loading').hidden = true; dressUp(); TWO.forEach((n, i) => { $('name' + i).textContent = n; }); { const kept = read1('wara1code'); try { localStorage.removeItem('wara1code'); } catch {} const c = cleanCode(new URLSearchParams(location.search).get('code') || (Date.now() - kept[1] < 36e5 ? kept[0] : '') || ''); if (c.length === 5) { $('code').value = c; toFriends(); $('friendNews').textContent = 'Your friend invited you. Press Join.'; history.replaceState(null, '', location.pathname); } }
  window.wara = { take: id => take(jobOf(id)), go: (what, id, cargo) => { job = jobOf(id) ?? job; what === 'house' ? goHouse() : goTown(id ?? 'shop', cargo); }, get sim() { return sim; }, get town() { return town; }, get view() { return view; }, get phase() { return phase; }, get live() { return live; }, get now() { return now; }, get code() { return code; }, get friend() { return friend; }, get load() { return load; }, get fuss() { return fuss; }, set car(id) { game.car = id; view.setCar(id); if (town) town.car = carOf(id); }, set callIn(v) { callWait = v; }, game, queue }; requestAnimationFrame(frame);
} catch (e) { console.error(e); $('loading').textContent = 'The game could not start in this browser. Try Chrome on a computer.'; }
