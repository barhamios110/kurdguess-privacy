// Rules of the game: question -> answers -> wrong platforms break -> scores -> next question.
import { createWorld, face } from './world.js';
import { parseAnswer } from './answer.js';
import { loadQuestions, onQuestionsChanged } from './questions.js';
import { setSound, play, sayAnswerIs, voiceLength } from './sound.js';

const $ = id => document.getElementById(id);
const ku = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const shuffle = a => { for (let i = a.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = { get(k) { try { return localStorage.getItem('kgl.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('kgl.' + k, v); } catch {} } };

const params = new URLSearchParams(location.search);
const hasServer = ['localhost', '127.0.0.1'].includes(location.hostname) && !params.has('demo');
const set = { seconds: 30, grace: 4 };

await Promise.all([document.fonts.load('900 40px Vazirmatn', 'ڕۆ'), document.fonts.load('900 40px Vazirmatn', 'A')]).catch(() => {});
let bank = await loadQuestions();
async function newQuestions() { try { bank = await loadQuestions(); deck = []; } catch (e) { console.warn('Questions did not load', e); } }   // used from the next round
onQuestionsChanged(newQuestions);
const world = createWorld($('view'), $('stage'));

let phase = 'wait', left = 0, now = null, deck = [], rounds = 0, playing = false, bots = false, beat = 0, shown = -1;
const people = new Map();   // id -> { id, name, avatar, points, streak, wins }
const picks = new Map();    // id -> 1..4 for this question
const timers = [];
const after = (s, run) => timers.push({ s, run });

for (let i = 0; i < 4; i++) { const c = document.createElement('div'); c.className = 'count'; c.style.opacity = 0; $('counts').append(c); }
const chips = [...$('counts').children];
function counts() { const n = [0, 0, 0, 0]; for (const v of picks.values()) n[v - 1]++; chips.forEach((c, i) => { const t = ku(n[i]); if (c.textContent === t) return; c.textContent = t; if (n[i]) pop(c, 1.45, 260); }); }
const placeChips = () => chips.forEach((c, i) => { if (c.style.opacity === '0') return; const [x, y] = world.chipAt(i); c.style.left = x * 100 + '%'; c.style.top = y * 100 + '%'; });

/* motion of the flat parts */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim = (el, frames, o) => { if (!calm) el.animate(frames, { fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)', ...o }); };
const pop = (el, size, ms) => anim(el, [{ scale: 1 }, { scale: size }, { scale: 1 }], { duration: ms, easing: 'ease-out' });
function showQuestion(text) {
  anim($('panel'), [{ transform: 'perspective(900px) rotateX(-80deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650 });
  anim($('hint'), [{ translate: '0 100%' }, { translate: '0 0' }], { duration: 450, delay: 350 });
  $('q').replaceChildren(...text.split(' ').flatMap((w, i) => {
    const s = document.createElement('span'); s.textContent = w; s.style.display = 'inline-block';
    anim(s, [{ transform: 'translateY(.7em) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 380 + i * 95 });
    return i ? [' ', s] : [s];
  }));
}

function note(big, small, secs) {
  $('note').textContent = big; if (small) { const s = document.createElement('small'); s.textContent = small; $('note').append(s); }
  $('note').classList.add('on'); after(secs, () => $('note').classList.remove('on'));
}

/* one round */
function ask() {
  if (!deck.length) { deck = shuffle([...bank]); if (deck.at(-1) === now?.from) deck.unshift(deck.pop()); }
  const from = deck.pop(), order = shuffle([0, 1, 2, 3]);
  now = { from, q: from.q, options: order.map(i => from.options[i]), right: order.indexOf(from.answer - 1) + 1 };
  picks.clear(); counts(); phase = 'ask'; left = set.seconds; shown = -1; beat = 0; rounds++;
  $('topic').textContent = from.topic; showQuestion(now.q); $('q').className = now.q.length > 60 ? 'longer' : now.q.length > 34 ? 'long' : '';
  world.round(now.options, rounds - 1); chips.forEach(c => { c.style.opacity = 1; }); play('start');
  if (bots) planBots();
}
function hold() {           // TikTok shows the picture late, so answers still count while the platforms shake
  phase = 'hold'; world.shake(1); world.lean(); play('shake');
  const len = Math.max(set.grace, voiceLength() + .1);   // the platforms break right after "the right answer is...!"
  after(len - voiceLength() - .1, sayAnswerIs);
  note('وەڵامی ڕاست بریتییە لە...', '', len - .3); anim($('note'), [{ rotate: '-1.5deg' }, { rotate: '1.5deg' }, { rotate: '-1.5deg' }], { duration: 260, iterations: Math.ceil(len / .26), easing: 'linear' });
  for (let t = .5; t < len; t += .5) after(t, () => play('shake'));
  after(len, smash);
}
function smash() {
  phase = 'smash'; world.shake(0); chips.forEach((c, i) => { if (i !== now.right - 1) c.style.opacity = 0; });
  after(world.smash(now.right), result);
}
function result() {
  phase = 'result'; let win = 0, lose = 0;
  for (const [id, n] of picks) { const p = people.get(id); if (!p) continue; if (n === now.right) { win++; p.wins++; p.streak++; p.points += 10 + Math.min(p.streak - 1, 5) * 2; } else { lose++; p.streak = 0; } }
  world.cheer(now.right); for (let t = 1.3, i = 0; t < 4.3; t += .25, i++) after(t, () => play(i % 4 === 0 || i % 4 === 3 ? 'dum' : 'tek'));
  note(`وەڵامی ڕاست: ${now.options[now.right - 1]}`, `${ku(win)} کەس مانەوە، ${ku(lose)} کەس کەوتنە ئاو`, 4.2);
  const top = ranking(); if (top[0]) world.king(top[0].id);
  after(4.4, () => {
    chips.forEach(c => { c.style.opacity = 0; }); world.home(); after(1.1, world.hide);
    if (rounds % 3 === 0 && top.length) { board(top); after(6, () => $('board').classList.remove('on')); after(6.4, ask); } else after(2, ask);
  });
}
const ranking = () => [...people.values()].filter(p => p.points && (bots || !p.bot)).sort((a, b) => b.points - a.points).slice(0, 5);
const picture = p => { const i = new Image(); i.alt = ''; const own = () => { i.onerror = null; i.src = face(p.id).toDataURL(); }; i.onerror = own; if (p.avatar) i.src = p.avatar; else own(); return i; };
function board(top) {
  $('board').querySelector('ol').replaceChildren(...top.map((p, i) => { const li = document.createElement('li'), n = document.createElement('b'), s = document.createElement('span'), v = document.createElement('b'); n.textContent = ku(i + 1); s.textContent = p.name; s.dir = 'auto'; v.textContent = ku(p.points); v.style.width = 'auto'; li.append(n, picture(p), s, v); return li; }));
  $('board').classList.add('on'); [...$('board').querySelectorAll('li')].forEach((li, i, all) => anim(li, [{ transform: 'translateX(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: 250 + (all.length - 1 - i) * 220 }));
}

/* people */
function join(p) {
  let me = people.get(p.id);
  if (!me) { people.set(p.id, me = { points: 0, streak: 0, wins: 0, ...p }); if (people.size > 20000) for (const [id, x] of people) if (!x.points && !picks.has(id)) { people.delete(id); break; } }
  me.name = p.name; if (p.avatar) me.avatar = p.avatar;
  world.add(me); return me;
}
function comment(p, text) {
  if (!playing) return;
  join(p);
  if (phase !== 'ask' && phase !== 'hold') return;
  const n = parseAnswer(text, now.options); if (!n) return;
  picks.set(p.id, n); world.move(p.id, n); counts();
}
const toasts = []; let toasting = false;
function toast(p, text) { if (toasts.length < 6) toasts.push([p, text]); if (!toasting) nextToast(); }
function nextToast() {
  const t = toasts.shift(); toasting = !!t; if (!t) return;
  const d = document.createElement('div'), b = document.createElement('b'); b.textContent = t[0].name; b.dir = 'auto'; d.append(b, t[1]);
  $('toast').replaceChildren(picture(t[0]), d); $('toast').classList.add('on');
  after(2.6, () => $('toast').classList.remove('on')); after(3.1, nextToast);
}

/* demo crowd */
const NAMES = 'ئارام دلێر شیلان هێمن ڕێبین ژیان کاروان نازدار سەردار هێڤی ئاکۆ لانە بەرزان تارا ڕەوەند سۆزان دیار چرا هاوڕێ شنە زانا ئەڤین هۆشیار پەیام کەژاڵ ڕۆژان ئالان بێستون هانا ڕێژین مەریوان شەونم گۆران ئاوات نیان سۆران لاڤە ڕامیار'.split(' ');
const crowd = NAMES.map((name, i) => ({ id: 'bot' + i, name, avatar: '', bot: true }));
function planBots() {
  for (const b of crowd) if (Math.random() < .88) {
    const say = () => String(Math.random() < .42 ? now.right : 1 + Math.floor(Math.random() * 4)), t = 1 + Math.random() ** 1.5 * (set.seconds - 3), q = now;
    after(t, () => { if (bots && now === q) comment(b, say()); });
    if (Math.random() < .15) after(t + 2, () => { if (bots && now === q) comment(b, say()); });
  }
  if (Math.random() < .6) after(5, () => bots && toast(crowd[Math.floor(Math.random() * crowd.length)], 'فۆڵۆوی کرد، بەخێربێیت!'));
}

function begin(withBots) {
  bots = withBots;
  if (!withBots) { for (const b of crowd) { people.delete(b.id); picks.delete(b.id); } world.clear(id => people.has(id)); counts(); }
  if (withBots) crowd.slice(0, 22).forEach((b, i) => after(.05 * i, () => bots && join(b)));
  if (playing) return;
  playing = true; after(1.4, ask);
}

/* clock */
function step(dt) {
  if (!playing) return;
  for (const t of [...timers]) if ((t.s -= dt) <= 0) { timers.splice(timers.indexOf(t), 1); t.run(); }
  if (phase !== 'ask') return;
  left = Math.max(0, left - dt); beat -= dt;
  if (beat <= 0) { const fast = left < 10; beat = fast ? .25 : .42; const n = step.n = ((step.n || 0) + 1) % 8; if ([0, 3, 4].includes(n)) play('dum'); else if (n !== 1) play('tek'); }
  const s = Math.ceil(left);
  if (s !== shown) { shown = s; $('clock').textContent = ku(s); $('clock').classList.toggle('hot', s <= 5); $('clock').classList.toggle('off', !s); if (s <= 5 && s) { play('tick'); pop($('clock'), 1.35, 420); } }
  $('bar').firstElementChild.style.transform = `scaleX(${left / set.seconds})`;
  if (!left) hold();
}
let last = performance.now();
function frame(t) { const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; step(dt); world.draw(dt); placeChips(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);

/* controls */
if (hasServer) {
  const readSettings = () => { set.seconds = Math.min(120, Math.max(8, +$('seconds').value || 30)); set.grace = Math.min(15, Math.max(1, +$('grace').value || 4)); store.set('seconds', set.seconds); store.set('grace', set.grace); };
  for (const k of ['username', 'seconds', 'grace']) if (store.get(k)) $(k).value = store.get(k);
  $('host').hidden = false;
  const feed = new EventSource('/events');
  feed.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'comment') comment(m.player, m.text);
    else if (m.type === 'questions') newQuestions();
    else if (m.type === 'follow') { if (playing) join(m.player); toast(m.player, 'فۆڵۆوی کرد، بەخێربێیت!'); }
    else if (m.type === 'gift') { if (playing) join(m.player); toast(m.player, m.count > 1 ? `سوپاس بۆ دیارییەکەت × ${ku(m.count)}` : 'سوپاس بۆ دیارییەکەت!'); }
    else if (m.type === 'status') {
      $('state').textContent = { off: '', connecting: `Connecting to @${m.username}…`, live: `Connected to @${m.username}`, retrying: `Could not reach the LIVE. Trying again. ${m.message}` }[m.state];
      if (m.state === 'live') { readSettings(); $('host').hidden = true; begin(false); }
    }
  };
  $('setup').onsubmit = async e => {
    e.preventDefault(); setSound(true); readSettings(); store.set('username', $('username').value);
    if (!$('username').value.trim()) { $('state').textContent = 'Type your TikTok username first.'; return; }
    $('state').textContent = 'Connecting…';
    const r = await fetch('/connect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: $('username').value }) }).catch(() => null);
    if (!r?.ok) $('state').textContent = r ? 'That username does not look right.' : 'The game server is not running.';
  };
  $('demo').onclick = () => { setSound(true); readSettings(); $('host').hidden = true; begin(true); };
  addEventListener('keydown', e => { if (e.code === 'KeyH' && e.target.tagName !== 'INPUT') $('host').hidden = !$('host').hidden; });
} else {
  set.seconds = 14; set.grace = 2; $('say').hidden = false;
  const me = { id: 'you', name: 'You', avatar: '' };
  const say = t => { $('sayText').value = ''; comment(me, t); };
  $('say').onsubmit = e => { e.preventDefault(); if ($('sayText').value.trim()) say($('sayText').value); };
  for (const b of document.querySelectorAll('[data-n]')) b.onclick = () => say(b.dataset.n);
  let on = false; $('sound').onclick = () => { on = !on; setSound(on); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? 'Mute' : 'Sound'; };
  $('openQuestions').onclick = () => { $('dash').hidden = false; if (!$('dash').querySelector('iframe').src) $('dash').querySelector('iframe').src = 'dashboard.html'; };
  $('closeQuestions').onclick = () => { $('dash').hidden = true; };
  begin(true);
}
window.game = { get phase() { return phase; }, get now() { return now; }, picks, people, world, get left() { return left; } };
