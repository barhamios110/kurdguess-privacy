// Every sound is made in code.
let ac, out, noise, loud = .7; const last = {};
export function wake() {
  if (ac) return void ac.resume();
  try { ac = new AudioContext(); } catch { return; }
  out = ac.createGain(); out.gain.value = loud * .72; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
/** From 0 to 1. */
export const volume = v => { loud = v; if (out) out.gain.value = v * .72; };
const env = (vol, len, t) => { const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(out); return g; };
const tone = (a, b, len, vol, type = 'sine', wait = 0) => { const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(env(vol, len, t)); o.start(t); o.stop(t + len); };
const hiss = (a, b, len, vol, q = 1) => { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); s.connect(f).connect(env(vol, len, t)); s.start(t, Math.random() * .5, len); };
const kinds = {
  step: () => hiss(420, 180, .07, .16, 2), jump: () => tone(260, 520, .14, .14, 'triangle'), grab: () => { tone(180, 260, .1, .3, 'triangle'); hiss(900, 500, .06, .2); }, drop: () => tone(220, 130, .12, .25, 'triangle'),
  hit: k => { tone(150, 48, .2, .3 + k * .5); hiss(700, 160, .16, .3 + k * .5); if (k > .5) for (const f of [1900, 2600]) tone(f, f * .8, .14, .07, 'triangle', .03); },
  tumble: () => { tone(620, 150, .5, .22, 'triangle'); tone(110, 50, .2, .5, 'sine', .32); }, loaded: () => [523, 784].forEach((f, i) => tone(f, f, .22, .25, 'triangle', i * .1)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .3, .26, 'triangle', i * .13)),
  ring: () => { for (const w of [0, .28]) for (let i = 0; i < 6; i++) tone(i % 2 ? 1180 : 940, i % 2 ? 1180 : 940, .05, .16, 'square', w + i * .04); }, horn: () => { tone(392, 388, .4, .16, 'sawtooth'); tone(494, 490, .4, .13, 'sawtooth'); }, beep: () => { tone(587, 584, .18, .08, 'sawtooth'); tone(587, 584, .3, .08, 'sawtooth', .24); },
  coin: () => { tone(988, 988, .09, .2, 'square'); tone(1319, 1319, .32, .17, 'square', .08); }, kick: () => { tone(200, 70, .13, .5); hiss(900, 300, .07, .3); }, goal: () => { hiss(500, 1100, 1.4, .4, .6); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .25, .22, 'triangle', i * .09)); }, door: () => { tone(140, 80, .09, .4); hiss(500, 250, .08, .3); }, tea: () => { for (let i = 0; i < 3; i++) tone(700 + i * 160, 420, .09, .16, 'sine', i * .13); [659, 988].forEach((f, i) => tone(f, f, .25, .15, 'triangle', .45 + i * .1)); }, fly: () => tone(280, 900, .45, .16, 'triangle'),
  cluck: () => { for (const w of [0, .11, .2, .34]) tone(620 + w * 700, 480, .06, .14, 'square', w); }, slide: () => hiss(3200, 900, .6, .3),
  baa: () => { for (let i = 0; i < 9; i++) tone(i % 2 ? 420 : 360, i % 2 ? 390 : 330, .06, .15, 'sawtooth', i * .045); }, crash: () => { hiss(2400, 200, .5, .6); tone(120, 40, .35, .6); for (const f of [1300, 2100, 2900]) tone(f, f * .7, .3, .06, 'triangle', .04); }, bump: () => { tone(105, 50, .16, .45); hiss(300, 120, .1, .25); },
  nail: g => { tone(g === 2 ? 1250 : 820, 420, .08, .3, 'triangle'); hiss(3200, 1200, .05, .3); if (g === 2) tone(1760, 1760, .18, .12, 'triangle', .04); }, ouch: () => tone(520, 210, .35, .22, 'triangle'), fixed: () => [784, 988, 1319].forEach((f, i) => tone(f, f, .2, .2, 'triangle', i * .08)), cash: () => { hiss(5000, 3000, .1, .2); [1319, 1760, 2093].forEach((f, i) => tone(f, f, .22, .15, 'triangle', .06 + i * .07)); }, click: () => tone(660, 780, .06, .14, 'triangle'),
  talk: p => { for (let i = 0; i < 5; i++) tone(p * (1 + Math.random() * .35), p * (.85 + Math.random() * .3), .08, .13, 'sawtooth', i * .1); }, miss: () => tone(190, 150, .09, .15, 'square'),
};
export function play(name, arg = 0) { if (!ac || !loud) return; const n = performance.now(); if (n - (last[name] || 0) < 60) return; last[name] = n; kinds[name]?.(arg); }
let motor;
/** The motor of the pickup. speed below 0 switches it off. */
export function engine(speed, gas = 0) {
  if (!ac) return; const t = ac.currentTime;
  if (!motor) { const g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 320; a.type = 'sawtooth'; b.type = 'square'; a.connect(f); b.connect(f); f.connect(g).connect(out); a.start(); b.start(); motor = { g, f, a, b }; }
  const gear = speed < 5 ? speed / 5 : speed < 10 ? (speed - 3) / 7 : (speed - 5) / 10.5, hz = 38 + max0(gear) * 58; motor.g.gain.setTargetAtTime(speed < 0 ? 0 : .09 + gas * .06, t, .08); motor.a.frequency.setTargetAtTime(hz, t, .07); motor.b.frequency.setTargetAtTime(hz * .502, t, .07); motor.f.frequency.setTargetAtTime(240 + gas * 260 + max0(gear) * 200, t, .1);
}
const max0 = v => Math.max(0, v);
