// Every sound is made in code.
let ac, out, noise, muted = false; const last = {};
export function wake() {
  if (ac) return void ac.resume();
  try { ac = new AudioContext(); } catch { return; }
  out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export const mute = v => { muted = v; if (out) out.gain.value = v ? 0 : .5; };
const env = (vol, len, t) => { const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(out); return g; };
const tone = (a, b, len, vol, type = 'sine', wait = 0) => { const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(env(vol, len, t)); o.start(t); o.stop(t + len); };
const hiss = (a, b, len, vol, q = 1) => { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); s.connect(f).connect(env(vol, len, t)); s.start(t, Math.random() * .5, len); };
const kinds = {
  step: () => hiss(420, 180, .07, .16, 2), jump: () => tone(260, 520, .14, .14, 'triangle'), grab: () => { tone(180, 260, .1, .3, 'triangle'); hiss(900, 500, .06, .2); }, drop: () => tone(220, 130, .12, .25, 'triangle'),
  hit: k => { tone(150, 48, .2, .3 + k * .5); hiss(700, 160, .16, .3 + k * .5); if (k > .5) for (const f of [1900, 2600]) tone(f, f * .8, .14, .07, 'triangle', .03); },
  tumble: () => { tone(620, 150, .5, .22, 'triangle'); tone(110, 50, .2, .5, 'sine', .32); }, loaded: () => [523, 784].forEach((f, i) => tone(f, f, .22, .25, 'triangle', i * .1)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .3, .26, 'triangle', i * .13)),
  talk: p => { for (let i = 0; i < 5; i++) tone(p * (1 + Math.random() * .35), p * (.85 + Math.random() * .3), .08, .13, 'sawtooth', i * .1); }, miss: () => tone(190, 150, .09, .15, 'square'),
};
export function play(name, arg = 0) { if (!ac || muted) return; const n = performance.now(); if (n - (last[name] || 0) < 60) return; last[name] = n; kinds[name]?.(arg); }
