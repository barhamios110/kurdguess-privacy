// Every sound is made in code, except the voices: they are recordings (say-….mp3), cut into lines by spoken.js.
import { SPOKEN } from './spoken.js';
let ac, out, noise, loud = .7; const last = {};
export function wake() {
  if (ac) return void ac.resume();
  try { ac = new AudioContext(); } catch { return; }
  out = ac.createGain(); out.gain.value = loud * .72; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const who in SPOKEN) fetch(`say-${who}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { tapes[who] = b; }).catch(e => console.warn('No voice for', who, e));
}
/** From 0 to 1. */
export const volume = v => { loud = v; if (out) out.gain.value = v * .72; };
const tapes = {}, mouths = {};
/** Is there a recording of this line, ready to be heard? Its length in seconds, or 0. */
export const spoken = (who, text, pitch = 1) => ac && loud && tapes[who] ? (SPOKEN[who]?.[text]?.[1] || 0) / pitch : 0;
/** Says a line in a real voice: aha, jaha, woman or man. pitch makes customers sound young (above 1) or old, phone sounds like a telephone. Gives its length in seconds, or 0 when there is no recording (yet). */
export function voice(who, text, pitch, phone) {
  const cut = SPOKEN[who]?.[text], tape = tapes[who]; if (!ac || !loud || !cut || !tape) return 0;
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, rate = pitch || .97 + Math.random() * .07, mouth = phone ? 'phone' : who, len = cut[1] / rate;
  const old = mouths[mouth]; if (old) { old.g.gain.setTargetAtTime(0, t, .02); old.s.stop(t + .1); }
  s.buffer = tape; s.playbackRate.value = rate; g.gain.value = phone ? 1.9 : 1.5; let last = s; if (phone) for (const [type, hz] of [['highpass', 480], ['lowpass', 2900]]) { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = hz; last = last.connect(f); } last.connect(g).connect(out); s.start(t, cut[0], cut[1]); const me = mouths[mouth] = { s, g }; s.onended = () => { if (mouths[mouth] === me) mouths[mouth] = null; };
  if (band && playing) { band.gain.setTargetAtTime(tuneVol * .22, t, .08); band.gain.setTargetAtTime(tuneVol * .5, t + len, .35); } return len;
}
/** Nobody speaks any more, or only the phone goes quiet. */
export function quiet(only) { for (const k in mouths) if (!only || k === only) { mouths[k]?.s.stop(); mouths[k] = null; } }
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
  spill: () => { hiss(1500, 500, .28, .3); tone(700, 260, .12, .12); }, rattle: () => { for (const w of [0, .06, .12]) tone(92, 70, .05, .22, 'square', w); }, squawk: () => { tone(900, 1500, .09, .16, 'sawtooth'); tone(1400, 800, .14, .16, 'sawtooth', .1); }, turn: () => hiss(500, 1300, .14, .2),
  baa: () => { for (let i = 0; i < 9; i++) tone(i % 2 ? 420 : 360, i % 2 ? 390 : 330, .06, .15, 'sawtooth', i * .045); }, crash: () => { hiss(2400, 200, .5, .6); tone(120, 40, .35, .6); for (const f of [1300, 2100, 2900]) tone(f, f * .7, .3, .06, 'triangle', .04); }, bump: () => { tone(105, 50, .16, .45); hiss(300, 120, .1, .25); },
  nail: g => { tone(g === 2 ? 1250 : 820, 420, .08, .3, 'triangle'); hiss(3200, 1200, .05, .3); if (g === 2) tone(1760, 1760, .18, .12, 'triangle', .04); }, ouch: () => tone(520, 210, .35, .22, 'triangle'), fixed: () => [784, 988, 1319].forEach((f, i) => tone(f, f, .2, .2, 'triangle', i * .08)), cash: () => { hiss(5000, 3000, .1, .2); [1319, 1760, 2093].forEach((f, i) => tone(f, f, .22, .15, 'triangle', .06 + i * .07)); }, click: () => tone(660, 780, .06, .14, 'triangle'),
  talk: p => { for (let i = 0; i < 5; i++) tone(p * (1 + Math.random() * .35), p * (.85 + Math.random() * .3), .08, .13, 'sawtooth', i * .1); }, miss: () => tone(190, 150, .09, .15, 'square'),
};
export function play(name, arg = 0) { if (!ac || !loud) return; const n = performance.now(); if (n - (last[name] || 0) < 60) return; last[name] = n; kinds[name]?.(arg); }
let wetness;
/** The sound of rain, from 0 to 1. */
export function rain(k) { if (!ac || !wetness && !k) return; if (!wetness) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); wetness = ac.createGain(); wetness.gain.value = 0; s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 1800; s.connect(f).connect(wetness).connect(out); s.start(); } wetness.gain.setTargetAtTime(k * .09, ac.currentTime, .4); }
let motor;
/** The motor of the pickup. speed below 0 switches it off. */
export function engine(speed, gas = 0, slip = 0, boost = 0) {
  if (!ac) return; const t = ac.currentTime;
  if (!motor) { const g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 320; a.type = 'sawtooth'; b.type = 'square'; a.connect(f); b.connect(f); f.connect(g).connect(out); a.start(); b.start(); const run = (freq, q) => { const s = ac.createBufferSource(), w = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; w.type = 'bandpass'; w.frequency.value = freq; w.Q.value = q; v.gain.value = 0; s.connect(w).connect(v).connect(out); s.start(); return { w, v }; }; motor = { g, f, a, b, tyre: run(1150, 5), wind: run(500, .7), jet: run(2100, .9) }; }
  { const on = speed >= 0; motor.tyre.v.gain.setTargetAtTime(on ? Math.min(.5, max0(slip - 1.4) * .13) : 0, t, .05); motor.tyre.w.frequency.setTargetAtTime(950 + slip * 70, t, .1); motor.wind.v.gain.setTargetAtTime(on ? max0(speed - 6) * .008 : 0, t, .2); motor.jet.v.gain.setTargetAtTime(on && boost ? .2 : 0, t, .07); }
  const gear = speed < 4.5 ? speed / 4.5 : speed < 9 ? (speed - 2) / 7 : speed < 14 ? (speed - 5) / 9 : (speed - 8) / 14, hz = 38 + boost * 8 + max0(gear) * 58; motor.g.gain.setTargetAtTime(speed < 0 ? 0 : .09 + gas * .06, t, .08); motor.a.frequency.setTargetAtTime(hz, t, .07); motor.b.frequency.setTargetAtTime(hz * .502, t, .07); motor.f.frequency.setTargetAtTime(240 + gas * 260 + max0(gear) * 200, t, .1);
}
const max0 = v => Math.max(0, v);

/* ---- music ---- a small endless dance: a frame drum, a bass and a plucked string that makes up its own tune */
let band, tuneVol = .35, beat = 0, nextAt = 0, noteAt = 4, playing = false;
const SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13], PARTS = [['D...t.D.t.t.', 146.8], ['D..tt.D.t.tt', 146.8], ['D...t.D.D.t.', 130.8], ['D.t.t.D.t.t.', 116.5]];
export const music = v => { tuneVol = v; if (band) band.gain.setTargetAtTime(playing ? v * .5 : 0, ac.currentTime, .3); };
/** Call it every picture. on: is somebody playing now. calm: slower and softer, for indoors. */
export function tune(on, calm) {
  if (!ac || !out) return; if (!band) { band = ac.createGain(); band.gain.value = 0; band.connect(out); } if (on !== playing) { playing = on; music(tuneVol); } if (!on || !tuneVol) { nextAt = 0; return; }
  const t = ac.currentTime, step = calm ? .165 : .142; if (nextAt < t) nextAt = t + .05;
  while (nextAt < t + .25) {
    const bar = beat / 12 | 0, i = beat % 12, [drum, root] = PARTS[[0, 1, 0, 2, 3, 1, 2, 0][bar % 8]], at = nextAt, hitIt = drum[i];
    const note = (hz, len, vol, type, lp) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.setValueAtTime(lp, at); f.frequency.exponentialRampToValueAtTime(lp * .3, at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(f).connect(g).connect(band); o.start(at); o.stop(at + len); return o; };
    if (hitIt === 'D') { const o = note(118, .26, .5, 'sine', 900); o.frequency.exponentialRampToValueAtTime(62, at + .2); note(root / 2, .34, .3, 'triangle', 420); } else if (hitIt === 't') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.4; g.gain.setValueAtTime(.16, at); g.gain.exponentialRampToValueAtTime(.001, at + .07); s.connect(f).connect(g).connect(band); s.start(at, Math.random() * .5, .08); }
    if (bar % 8 !== 7 && (i % 2 === 0 ? Math.random() < (calm ? .5 : .68) : Math.random() < .16)) { noteAt = i === 0 && bar % 2 === 0 ? [0, 4, 7][Math.random() * 3 | 0] : Math.max(0, Math.min(8, noteAt + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); note(293.7 * 2 ** (SCALE[noteAt] / 12), .3, .17, 'sawtooth', 2300); }
    beat++; nextAt += step;
  }
}
kinds.boost = () => { hiss(600, 3800, .45, .35); tone(120, 260, .3, .2, 'sawtooth'); }; kinds.level = () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, .3, .22, 'triangle', i * .08)); kinds.puffed = () => { for (const w of [0, .3, .6]) tone(260 - w * 60, 170, .2, .16, 'triangle', w); };

kinds.bark = () => { for (const w of [0, .2]) { tone(520, 210, .11, .26, 'sawtooth', w); tone(260, 130, .1, .2, 'square', w); } }; kinds.giggle = () => { for (let i = 0; i < 6; i++) tone(720 + (i % 2) * 190 + Math.random() * 60, 640 + (i % 2) * 150, .07, .13, 'triangle', i * .09); };
kinds.thunder = () => { hiss(260, 45, 1.5, .8, .6); tone(70, 32, 1.3, .5); }; kinds.spark = () => { hiss(5200, 2400, .12, .5, 3); hiss(6500, 3000, .1, .35, 4); tone(120, 90, .16, .25, 'square'); }; kinds.dark = () => { tone(420, 40, .9, .3, 'sawtooth'); }; kinds.light = () => { tone(60, 420, .4, .22, 'sawtooth'); tone(880, 880, .3, .16, 'triangle', .4); };
kinds.bray = () => { for (const w of [0, .5]) { tone(640, 900, .2, .2, 'sawtooth', w); tone(300, 190, .26, .26, 'sawtooth', w + .22); } }; kinds.clop = () => { tone(760, 420, .05, .16, 'triangle'); hiss(1600, 900, .03, .1, 3); };
