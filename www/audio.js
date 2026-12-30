/* Chute Route: every sound is synthesised with WebAudio, no audio files. */
(function () {
'use strict';
let ac, sfx, mus, noise, timer, beat = 0, next = 0, chapter = 0, rain;
const on = { s: true, m: true };
const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 7, 9, 11], [0, 2, 3, 7, 9]];
const ROOT = [60, 57, 53, 57], CH = [[0, -5, -3, -7], [0, -4, 3, -2], [0, -5, 2, -7], [0, -4, -7, -2]];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { ac = new C(); } catch (e) { return; }
  const out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
  sfx = ac.createGain(); mus = ac.createGain(); sfx.gain.value = on.s ? .8 : 0; mus.gain.value = on.m ? .34 : 0; sfx.connect(out); mus.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * .06) / 1.02; d[i] = b * 3.4; }
  // wind
  const w = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); w.buffer = noise; w.loop = true; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = .07; l.frequency.value = .13; lg.gain.value = .06; l.connect(lg); lg.connect(g.gain); w.connect(f); f.connect(g); g.connect(sfx); w.start(); l.start();
  // rain
  const r = ac.createBufferSource(), rf = ac.createBiquadFilter(); rain = ac.createGain(); r.buffer = noise; r.loop = true; r.playbackRate.value = 1.7; rf.type = 'highpass'; rf.frequency.value = 2200; rain.gain.value = 0; r.connect(rf); rf.connect(rain); rain.connect(sfx); r.start(); setChapter(chapter);
  next = ac.currentTime + .3; timer = setInterval(sched, 90);
}
function tone(m, t, d, v, type, bus, slide) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(hz(m), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(m + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus || sfx); o.start(t); o.stop(t + d + .03);
}
function hiss(t, d, v, f0, f1, q) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random()); s.stop(t + d + .02);
}
function pluck(m, t, v) { tone(m, t, 1.1, v, 'triangle', mus); tone(m + 12, t, .5, v * .32, 'sine', mus); tone(m + 24, t, .12, v * .16, 'square', mus); }
let mel = 3;
function sched() {
  if (!ac || ac.state !== 'running' || document.hidden) { if (ac) next = Math.max(next, ac.currentTime + .1); return; }
  const st = 60 / (chapter === 3 ? 76 : 88) / 2;
  while (next < ac.currentTime + .3) {
    const S = SCALES[chapter], bar = Math.floor(beat / 8), i = beat % 8, root = ROOT[chapter] + CH[chapter][bar % 4], sec = Math.floor(bar / 4) % 4;
    if (on.m) {
      if (i === 0) { tone(root - 12, next, 1.7, .34, 'sine', mus); } if (i === 5) tone(root - 5, next, .6, .16, 'sine', mus);
      if (i === 2 || i === 6) { pluck(root + 7, next, .1); pluck(root + 12, next + .02, .09); }
      const dens = [.45, .7, .55, .3][sec];
      if (i === 0 || Math.random() < dens * (i % 2 ? .6 : 1)) { mel += Math.floor(Math.random() * 5) - 2; mel = Math.max(0, Math.min(S.length * 2 - 1, mel)); const n = ROOT[chapter] + 12 + S[mel % S.length] + 12 * Math.floor(mel / S.length); pluck(n, next, .2); if (Math.random() < .14) pluck(n, next + st / 2, .11); }
    }
    next += st; beat++;
  }
}
function setChapter(c) { chapter = c; if (rain) rain.gain.setTargetAtTime(c === 1 ? .16 : 0, ac.currentTime, .6); }
const P = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const F = {
  tap() { tone(76, ac.currentTime, .07, .12, 'sine'); },
  board(n) { const t = ac.currentTime; tone(64 + P[Math.min(n, 8)], t + .2, .16, .2, 'triangle'); hiss(t + .2, .07, .5, 900, 300); },
  off(n) { const t = ac.currentTime, m = 72 + P[n % 9]; hiss(t, .22, .5, 700, 2600, .8); tone(m, t, .42, .2, 'triangle'); tone(m + 12, t + .02, .3, .07, 'sine'); },
  no() { const t = ac.currentTime; tone(52, t, .1, .2, 'square'); tone(49, t + .09, .14, .17, 'square'); },
  stuck() { const t = ac.currentTime; tone(63, t, .2, .18, 'triangle', 0, -3); tone(57, t + .16, .28, .16, 'triangle', 0, -3); },
  takeoff() { const t = ac.currentTime; tone(84, t, .22, .12, 'sine'); tone(79, t + .16, .34, .11, 'sine'); for (const [m, v] of [[33, .13], [40, .07]]) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m), t + .15); o.frequency.exponentialRampToValueAtTime(hz(m + 13), t + 1); f.type = 'lowpass'; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(1100, t + .9); g.gain.setValueAtTime(.0001, t + .15); g.gain.linearRampToValueAtTime(v, t + .4); g.gain.linearRampToValueAtTime(.0001, t + 1.25); o.connect(f); f.connect(g); g.connect(sfx); o.start(t + .15); o.stop(t + 1.3); } hiss(t + .3, .9, .5, 500, 1900, .6); },
  land(n) { const t = ac.currentTime; tone(60 + P[n % 9], t, .12, .1, 'sine', 0, -5); hiss(t, .08, .3, 700, 300); },
  lose1() { const t = ac.currentTime; tone(70, t, .16, .15, 'triangle', 0, -4); tone(64, t + .14, .3, .14, 'triangle', 0, -5); },
  full() { const t = ac.currentTime; [72, 76, 79, 84].forEach((m, i) => tone(m, t + i * .06, .3, .13, 'triangle')); },
  combo(n) { const t = ac.currentTime; for (let i = 0; i < 3 + Math.min(4, n); i++) tone(72 + P[Math.min(8, i + Math.min(3, n - 1))], t + i * .055, .32, .13, 'triangle'); },
  open() { const t = ac.currentTime; hiss(t, .16, .8, 500, 2400); tone(79, t + .05, .15, .11, 'sine', 0, 5); },
  meow() { const t = ac.currentTime; tone(74, t, .16, .14, 'triangle', 0, 5); tone(79, t + .15, .3, .13, 'triangle', 0, -7); },
  gull() { const t = ac.currentTime; for (let i = 0; i < 3; i++) tone(88 - i, t + i * .17, .14, .05, 'triangle', 0, -6); },
  undo() { const t = ac.currentTime; tone(72, t, .12, .13, 'sine', 0, -7); },
  star(i) { const t = ac.currentTime; [0, 4, 7].forEach((k, j) => tone(76 + i * 3 + k, t + j * .05, .5, .15, 'triangle')); },
  win() { const t = ac.currentTime; [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(m, t + i * .085, .6, .17, 'triangle')); [48, 55].forEach(m => tone(m, t, 1.2, .18, 'sine')); },
  lose() { const t = ac.currentTime; [67, 63, 60, 55].forEach((m, i) => tone(m, t + i * .17, .4, .16, 'triangle')); }
};
window.Sound = {
  wake, setChapter, on,
  play(n, a) { if (ac && ac.state === 'running' && on.s) try { F[n](a); } catch (e) {} },
  set(k, v) { on[k] = v; if (ac) (k === 's' ? sfx : mus).gain.setTargetAtTime(v ? (k === 's' ? .8 : .34) : 0, ac.currentTime, .05); }
};
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
