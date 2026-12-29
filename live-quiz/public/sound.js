// All sounds are made in code, so there are no audio files and no music rights to worry about.
let ac, out, noise, on = false, last = {};
export function setSound(v) {
  on = v;
  if (v && !ac) {
    ac = new AudioContext();
    out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ac?.[v ? 'resume' : 'suspend']();
}
function env(vol, len, at) {
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); g.connect(out);
  return g;
}
function tone(f0, f1, len, vol, type = 'sine', wait = 0) {
  const t = ac.currentTime + wait, o = ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  o.connect(env(vol, len, t)); o.start(t); o.stop(t + len);
}
function hiss(f0, f1, len, vol, q = 1) {
  const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter();
  s.buffer = noise; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len);
  s.connect(b).connect(env(vol, len, t)); s.start(t, Math.random() * .4, len);
}
const kinds = {
  jump: () => tone(300, 720, .14, .16, 'triangle'),
  tick: () => tone(1300, 1200, .06, .3, 'square'),
  dum: () => tone(120, 55, .28, .7),
  tek: () => hiss(3200, 2200, .07, .3, 3),
  shake: () => tone(48, 62, .5, .6, 'sawtooth'),
  crack: () => { hiss(900, 200, .22, .9); tone(170, 60, .14, .4, 'square'); },
  fall: () => tone(900, 240, .55, .1, 'triangle'),
  splash: () => hiss(1500, 380, .45, .5),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .4, .28, 'triangle', i * .11)),
  start: () => [392, 587].forEach((f, i) => tone(f, f, .25, .25, 'triangle', i * .12)),
};
export function play(name) {
  if (!on || !ac) return;
  const now = performance.now();
  if (now - (last[name] || 0) < 55) return;
  last[name] = now; kinds[name]();
}
