/* Chute Route: all artwork. No image files, everything is drawn on canvas. */
(function () {
'use strict';
const TAU = Math.PI * 2;
// Color and hat stay with the slot; the city changes with the world. STOPS[c] is the active set.
const COL = [
  { c: '#FFC425', d: '#D98E00', k: '#5A3500' }, { c: '#EE4B42', d: '#B3262B', k: '#FFFFFF' }, { c: '#2F8DF2', d: '#175DB8', k: '#FFFFFF' },
  { c: '#9A5BE0', d: '#6A33AC', k: '#FFFFFF' }, { c: '#22B07A', d: '#0E7A52', k: '#FFFFFF' }
];
const NAMES = ['Cairo', 'Tokyo', 'New York', 'Paris', 'Rio', 'Agra', 'London', 'Sydney', 'Istanbul', 'Cusco'];
const CITIES = NAMES.map((name, i) => ({ name, id: i, ...COL[i % 5] }));
const STOPS = CITIES.slice(0, 5);
const useSet = n => { for (let i = 0; i < 5; i++) STOPS[i] = CITIES[n * 5 + i]; };
const THEMES = [
  { name: 'First Flight', sky: ['#3FA9E8', '#9ADCF5', '#FFF0CF'], sun: '#FFF6D0', far: '#B5D8E4', mid: '#86B7CC', near: '#5F97B2', win: '#EAF7FA', land: '#7CC576', land2: '#5BAA5E',
    sea: ['#4FC3DC', '#2191BE', '#14648F'], foam: '#DDF7FB', q: '#D9DEE4', q2: '#CBD2DA', ql: '#A7B1BE', qe: '#6D7A8C', lane: '#F1F4F7', road: '#5B6678', cloud: '#FFFFFF' },
  { name: 'Storm Season', sky: ['#51677F', '#8AA3B3', '#CBD6D6'], sun: null, far: '#8FA5B2', mid: '#6C8899', near: '#4F6B7C', win: '#FFE7A3', land: '#6E9A78', land2: '#537F63',
    sea: ['#6094A6', '#356A80', '#204A5E'], foam: '#CFE4E8', q: '#AEB5BD', q2: '#A0A8B1', ql: '#7F8994', qe: '#525D6B', lane: '#C6CCD3', road: '#434D5C', cloud: '#D9E2E8' },
  { name: 'Golden Hour', sky: ['#E0457B', '#FF8660', '#FFDC8C'], sun: '#FFF3BE', far: '#E98A86', mid: '#B9547C', near: '#8A3A6C', win: '#FFE09A', land: '#C77B5B', land2: '#A25B53',
    sea: ['#F7936F', '#B94F7D', '#612F6E'], foam: '#FFE3BE', q: '#EBC2A3', q2: '#DFB08F', ql: '#BF8A6D', qe: '#8A5147', lane: '#FBDCC2', road: '#7A4A5E', cloud: '#FFD0B5' },
  { name: 'Red-Eye', sky: ['#10174A', '#2A2E80', '#7450A4'], sun: '#F7F3D8', far: '#3B3F8D', mid: '#282C6E', near: '#1A1E52', win: '#FFD469', land: '#2B4A74', land2: '#1F3860',
    sea: ['#3C4CA4', '#1D2B74', '#0F184A'], foam: '#AFC0FF', q: '#6A6FA2', q2: '#5E6395', ql: '#484D7C', qe: '#2D3160', lane: '#8287BA', road: '#20254F', cloud: '#6264AE' }
];
const SKINS = [
  { name: 'Classic',    need: 0,   hull: '#FFFFFF', sh: '#D3DEE8', band: '#1D3557', trim: '#EE4B42', fun: '#EE4B42', cap: '#1D3557' },
  { name: 'Bumblebee',  need: 12,  hull: '#FFCB2E', sh: '#E5A50F', band: '#2A2530', trim: '#2A2530', fun: '#2A2530', cap: '#2A2530', deco: 'bee' },
  { name: 'Watermelon', need: 30,  hull: '#FF6B78', sh: '#DE4658', band: '#1F9D5B', trim: '#D9F7C9', fun: '#1F9D5B', cap: '#146B3E', deco: 'melon' },
  { name: 'Shark',      need: 52,  hull: '#7D95AC', sh: '#E9F1F6', band: '#4C6279', trim: '#4C6279', fun: '#5F7A93', cap: '#33475A', deco: 'shark' },
  { name: 'Moo',        need: 78,  hull: '#FFFFFF', sh: '#F3D9DC', band: '#2A2530', trim: '#FF9FB0', fun: '#FF9FB0', cap: '#2A2530', deco: 'cow' },
  { name: 'Solid Gold', need: 105, hull: '#FFDF7E', sh: '#DDA52B', band: '#8A5A00', trim: '#FFF6D2', fun: '#C98A12', cap: '#6B4400', deco: 'gold' }
];
const SKIN = ['#F6CFA8', '#E8B184', '#C98A5C', '#8F5B3A', '#FADCC0'], HAIR = ['#3B2618', '#1F1A1A', '#7A4A24', '#B98544', '#5B5B66'];

const el = (g, x, y, rx, ry, f) => { g.beginPath(); g.ellipse(x, y, rx, ry ?? rx, 0, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } };
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const poly = (g, a, f) => { g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
const grad = (g, y0, y1, cs) => { const l = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; };
const line = (g, a, w, c) => { g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };

/* City signs: pyramid, torii, skyscraper, tower, palm | dome, clock tower, sails, minarets, peaks. r = radius. s = active city id */
function glyph(g, c, x, y, r, col, city) {
  const n = city ?? STOPS[c].id, P = a => { poly(g, a); g.fill(); }, R = (a, b, w, h, q) => { rr(g, a, b, w, h, q || .5); g.fill(); };
  g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.fillStyle = g.strokeStyle = col; g.lineCap = g.lineJoin = 'round';
  if (n === 0) { P([-2, -6.6, 6.2, 6, -9.4, 6]); P([5.4, -.8, 9.6, 6, 7.6, 6, 4.2, .8]); }
  else if (n === 1) { g.beginPath(); g.moveTo(-9, -7.4); g.quadraticCurveTo(0, -4.6, 9, -7.4); g.lineTo(8, -3.6); g.quadraticCurveTo(0, -2, -8, -3.6); g.fill(); R(-6.6, -.6, 13.2, 2.4); R(-5.8, -4, 2.6, 11.6); R(3.2, -4, 2.6, 11.6); }
  else if (n === 2) { R(-.7, -9.6, 1.4, 4); R(-2.2, -6.6, 4.4, 4); R(-3.8, -3.6, 7.6, 5); R(-5.6, .6, 11.2, 7); }
  else if (n === 3) { R(-.7, -9.4, 1.4, 4); g.beginPath(); g.moveTo(-1.5, -6.6); g.lineTo(1.5, -6.6); g.quadraticCurveTo(2.4, 3, 7.4, 7.6); g.lineTo(3.6, 7.6); g.quadraticCurveTo(2.8, 3.6, 0, 3.6); g.quadraticCurveTo(-2.8, 3.6, -3.6, 7.6); g.lineTo(-7.4, 7.6); g.quadraticCurveTo(-2.4, 3, -1.5, -6.6); g.fill(); R(-4.2, .4, 8.4, 1.8); }
  else if (n === 4) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(1.4, 7.6); g.quadraticCurveTo(1.6, 1, -.6, -3); g.stroke(); g.lineWidth = 2.6; for (const [a, b] of [[-8, -1], [-6.4, -6.6], [2, -8.8], [7.4, -4.6], [6.4, 1]]) { g.beginPath(); g.moveTo(-.6, -3.2); g.quadraticCurveTo(a * .55, b * .5 - 4.4, a, b); g.stroke(); } R(-5, 6.4, 12, 2, 1); }
  else if (n === 5) { g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(1, -6.6, 3.6, -4.6); g.quadraticCurveTo(5.6, -2, 3.8, .4); g.lineTo(-3.8, .4); g.quadraticCurveTo(-5.6, -2, -3.6, -4.6); g.quadraticCurveTo(-1, -6.6, 0, -9); g.fill(); R(-5.2, .8, 10.4, 6.6); R(-9, -4.4, 1.9, 11.8); R(7.1, -4.4, 1.9, 11.8); }
  else if (n === 6) { P([0, -9.8, 3, -5.4, -3, -5.4]); R(-3.6, -5, 7.2, 12.6); el(g, 0, -1.6, 2.3, 2.3, STOPS[c].c); g.fillStyle = col; R(-5, 6, 10, 1.9); }
  else if (n === 7) { for (const [a, b, h] of [[-8.6, 1, 6.4], [-3.4, 4.4, 10], [3.4, 8.8, 6.8]]) { g.beginPath(); g.moveTo(a, 4.4); g.quadraticCurveTo(a + .6, 4.4 - h, b, 4.4 - h * 1.16); g.quadraticCurveTo(b + .6, 2, b - 1.6, 4.4); g.fill(); } R(-9, 5.2, 18, 2.2, 1); }
  else if (n === 8) { g.beginPath(); g.arc(0, .8, 4.8, Math.PI, 0); g.fill(); R(-5.6, 1.2, 11.2, 6.4); R(-.5, -7, 1, 3.4); for (const a of [-8.6, 6.8]) { R(a, -5, 1.8, 12.6); P([a - .5, -5, a + .9, -9.4, a + 2.3, -5]); } }
  else { P([-9.4, 7, -3.4, -4, -.6, -.4, 3, -8.4, 9.4, 7]); g.fillStyle = STOPS[c].c; P([1.4, -4.6, 3, -8.4, 5, -3.6, 3.4, -4.6, 2.4, -3.4]); }
  g.restore();
}
function disc(g, c, x, y, r, ring, ct) {
  if (ring) el(g, x, y, r + 2.4, r + 2.4, '#fff');
  el(g, x, y + 1.2, r, r, STOPS[c].d); el(g, x, y, r, r, STOPS[c].c); glyph(g, c, x, y, r * .74, STOPS[c].k, ct);
}

/* ---------- Traveler: feet at (0,0), about 50 tall ---------- */
function hat(g, c, S, hair) {
  if (c === 0) { // headphones
    g.fillStyle = hair; g.beginPath(); g.moveTo(-12, -33); g.quadraticCurveTo(-13, -45, -5, -46); g.lineTo(-3, -50); g.lineTo(1, -46.5); g.lineTo(5, -49); g.lineTo(6, -45); g.quadraticCurveTo(13, -43, 12, -33); g.quadraticCurveTo(6, -39, 0, -38.6); g.quadraticCurveTo(-7, -39, -12, -33); g.fill();
    g.beginPath(); g.arc(0, -34, 13.2, Math.PI * 1.04, -.04 * Math.PI); g.lineWidth = 3; g.strokeStyle = S.d; g.stroke(); rr(g, -16, -37, 5.5, 10, 2.6, S.c); rr(g, 10.5, -37, 5.5, 10, 2.6, S.c);
  } else if (c === 1) { // bucket hat
    g.fillStyle = S.d; g.beginPath(); g.moveTo(-16, -36); g.quadraticCurveTo(0, -43, 16, -36); g.quadraticCurveTo(15, -33.5, 12, -34); g.quadraticCurveTo(0, -38, -12, -34); g.quadraticCurveTo(-15, -33.5, -16, -36); g.fill();
    g.fillStyle = S.c; g.beginPath(); g.moveTo(-11, -38); g.quadraticCurveTo(-10, -49, -6, -49.5); g.quadraticCurveTo(0, -51, 6, -49.5); g.quadraticCurveTo(10, -49, 11, -38); g.quadraticCurveTo(0, -42.6, -11, -38); g.fill();
    line(g, [7, -44, 11, -51], 1.6, '#FFF3D6');
  } else if (c === 2) { // bobble hat
    g.fillStyle = S.c; g.beginPath(); g.moveTo(-12.6, -36); g.quadraticCurveTo(-13, -49, 0, -49.5); g.quadraticCurveTo(13, -49, 12.6, -36); g.closePath(); g.fill();
    rr(g, -13.6, -39.6, 27.2, 6.2, 3, '#fff'); el(g, 0, -51, 4.4, 4.4, '#fff'); line(g, [-5, -47, -6, -41], 1.4, S.d); line(g, [5, -47, 6, -41], 1.4, S.d); line(g, [0, -47, 0, -41], 1.4, S.d);
  } else if (c === 3) { // beret
    g.fillStyle = hair; g.beginPath(); g.moveTo(-13, -20); g.quadraticCurveTo(-16, -44, 0, -46); g.quadraticCurveTo(16, -44, 13, -20); g.quadraticCurveTo(9.4, -22, 10, -33); g.quadraticCurveTo(2, -36, -10, -33); g.quadraticCurveTo(-9.4, -22, -13, -20); g.fill();
    g.save(); g.translate(1, -43); g.rotate(-.14); el(g, 0, 0, 14.5, 6.4, S.d); el(g, 0, -1.6, 13.6, 5.6, S.c); line(g, [0, -7, 1.5, -10], 2.4, S.d); g.restore();
  } else { // straw hat
    g.fillStyle = hair; g.beginPath(); g.arc(0, -34, 12.6, Math.PI, 0); g.fill();
    el(g, 0, -37.6, 19, 5, '#D9A441'); el(g, 0, -38.6, 19, 4.6, '#F3CE73');
    g.fillStyle = '#F3CE73'; g.beginPath(); g.moveTo(-10, -39); g.quadraticCurveTo(-9, -51, 0, -51); g.quadraticCurveTo(9, -51, 10, -39); g.quadraticCurveTo(0, -36, -10, -39); g.fill();
    g.beginPath(); g.moveTo(-10, -39.4); g.quadraticCurveTo(0, -36.4, 10, -39.4); g.lineWidth = 3.4; g.strokeStyle = S.c; g.stroke();
  }
}
function person(g, p, o) {
  const S = STOPS[p.c], id = p.id, sk = SKIN[(id * 7) % 5], hair = HAIR[(id * 3 + p.c) % 5], w = o.walk || 0, t = o.t || 0;
  const step = Math.sin(w * TAU), lift = w ? Math.abs(step) * 3 : 0, br = w ? 0 : Math.sin(t * 2.2 + id) * .6, sq = o.squash || 0;
  if (o.shadow !== 0) el(g, 0, 0, 14, 4.4, 'rgba(20,15,50,.2)');
  g.save(); g.translate(0, -lift); g.scale(1 + sq * .22, 1 - sq * .22); g.rotate(w ? step * .06 : 0);
  if (p.w > 1) { // suitcase
    g.save(); g.translate(19, 0); line(g, [-4, -20, -4, -27, 4, -27, 4, -20], 2.2, '#5B4636'); rr(g, -9, -21, 18, 20, 4, '#9C5B34'); rr(g, -9, -21, 18, 9, [4, 4, 0, 0], '#B97043');
    rr(g, -5.6, -21, 2.4, 20, 0, '#6E3C1F'); rr(g, 3.2, -21, 2.4, 20, 0, '#6E3C1F'); el(g, -5, 0, 2, 2, '#2C2230'); el(g, 5, 0, 2, 2, '#2C2230'); g.restore();
  }
  rr(g, -9.4 , -5 + Math.max(0, step) * -2.5, 8, 5.6, 2.8, '#38304A'); rr(g, 1.4, -5 + Math.max(0, -step) * -2.5, 8, 5.6, 2.8, '#38304A');
  const body = () => { g.beginPath(); g.moveTo(-8, -25 - br); g.quadraticCurveTo(-13, -20, -14.4, -5.4); g.quadraticCurveTo(-14, -2.6, -11, -2.6); g.lineTo(11, -2.6); g.quadraticCurveTo(14, -2.6, 14.4, -5.4); g.quadraticCurveTo(13, -20, 8, -25 - br); g.closePath(); };
  const up = o.mood === 'happy' ? 1 : 0;
  line(g, up ? [-10, -19, -17, -29 + Math.sin(t * 14) * 2] : [-10.5, -19, -14.6, -10], 5.4, S.d); el(g, up ? -17.4 : -14.8, up ? -30.5 + Math.sin(t * 14) * 2 : -8.8, 2.9, 2.9, sk);
  line(g, up ? [10, -19, 17, -29 - Math.sin(t * 14) * 2] : [10.5, -19, 14.6, -10], 5.4, S.d); el(g, up ? 17.4 : 14.8, up ? -30.5 - Math.sin(t * 14) * 2 : -8.8, 2.9, 2.9, sk);
  body(); g.fillStyle = S.c; g.fill(); g.save(); body(); g.clip(); g.fillStyle = S.d; g.globalAlpha = .55; g.beginPath(); g.moveTo(16, -30); g.lineTo(16, 0); g.lineTo(3, 0); g.quadraticCurveTo(9, -12, 6.5, -30); g.fill(); g.restore();
  glyph(g, p.c, -.8, -12, 6, S.k);
  g.translate(0, -br * 1.4);
  if (p.c === 3) { g.fillStyle = hair; g.beginPath(); g.moveTo(-12.6, -18); g.quadraticCurveTo(-15, -40, 0, -44); g.quadraticCurveTo(15, -40, 12.6, -18); g.fill(); }
  el(g, 0, -33, 12.4, 11.8, sk);
  g.save(); el(g, 0, -33, 12.4, 11.8); g.clip(); el(g, 9.5, -29, 6, 14, 'rgba(120,50,40,.13)'); g.restore();
  el(g, -7.4, -29.4, 2.5, 1.7, 'rgba(238,90,90,.4)'); el(g, 7.4, -29.4, 2.5, 1.7, 'rgba(238,90,90,.4)');
  const blink = ((t * .37 + id * .713) % 1) < .035, lx = (o.look || 0) * 1.6, E = '#2A2036';
  if (o.mood === 'happy') { g.lineWidth = 1.9; g.strokeStyle = E; g.lineCap = 'round'; g.beginPath(); g.arc(-4.6, -31.8, 2.2, Math.PI * 1.1, -.1 * Math.PI); g.stroke(); g.beginPath(); g.arc(4.6, -31.8, 2.2, Math.PI * 1.1, -.1 * Math.PI); g.stroke(); g.beginPath(); g.arc(0, -28.8, 3.6, 0, Math.PI); g.fillStyle = '#A3303A'; g.fill(); }
  else {
    if (blink) { line(g, [-6.4, -32.4, -3, -32.4], 1.6, E); line(g, [3, -32.4, 6.4, -32.4], 1.6, E); }
    else { el(g, -4.6 + lx, -32.4, 1.9, 2.5, E); el(g, 4.6 + lx, -32.4, 1.9, 2.5, E); el(g, -4 + lx, -33.3, .7, .7, '#fff'); el(g, 5.2 + lx, -33.3, .7, .7, '#fff'); }
    g.lineWidth = 1.6; g.strokeStyle = E; g.lineCap = 'round'; g.beginPath();
    if (o.mood === 'sad') { g.arc(0, -24.6, 2.8, Math.PI * 1.2, -.2 * Math.PI); g.stroke(); line(g, [-7, -36.8, -3.4, -35.4], 1.5, E); line(g, [7, -36.8, 3.4, -35.4], 1.5, E); }
    else { g.arc(0, -29.4, 2.6, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  }
  hat(g, p.c, S, hair);
  if (o.mood === 'sad') { g.fillStyle = '#8FD8FF'; const y = -40 + (t * 9 % 6); g.beginPath(); g.moveTo(13.6, y - 4); g.quadraticCurveTo(17.4, y + 1, 13.6, y + 1.6); g.quadraticCurveTo(9.8, y + 1, 13.6, y - 4); g.fill(); }
  g.restore();
}
/* Tight connection: flights left on a little alarm clock */
function clock(g, t, n) {
  const hot = n <= 1, w = hot ? Math.sin(t * 22) * .12 : 0; g.save(); g.translate(13, -52); g.rotate(w); el(g, -5.4, -7.6, 3.4, 3.4, '#EE4B42'); el(g, 5.4, -7.6, 3.4, 3.4, '#EE4B42'); el(g, 0, 0, 9.8, 9.8, hot ? '#EE4B42' : '#1D3557'); el(g, 0, 0, 7.6, 7.6, '#fff'); g.fillStyle = hot ? '#C4282F' : '#1D3557'; g.font = "12px 'Paytone One'"; g.textAlign = 'center'; g.fillText(n, 0, 4.2); g.restore();
}
/* Parachute above a traveler. k: open 0..1 */
function chute(g, c, t, k, id) {
  if (k <= 0) return; const S = STOPS[c], w = 32 * k, h = 26 * k, y = -78; g.save(); g.lineWidth = 1; g.strokeStyle = 'rgba(40,40,80,.6)'; g.beginPath(); for (const x of [-1, -.4, .4, 1]) { g.moveTo(x * w * .94, y + 1); g.lineTo(x < 0 ? -8 : 8, -27); } g.stroke();
  const dome = () => { g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(-w, y - h * 1.35, 0, y - h * 1.35); g.quadraticCurveTo(w, y - h * 1.35, w, y); for (let i = 0; i < 4; i++) g.quadraticCurveTo(w - (i + .5) * w / 2, y - 7 * k, w - (i + 1) * w / 2, y); g.closePath(); };
  dome(); g.fillStyle = S.c; g.fill(); g.save(); dome(); g.clip(); g.fillStyle = '#fff'; for (const x of [-.5, .5]) { g.beginPath(); g.moveTo(0, y - h * 1.4); g.quadraticCurveTo(x * w * 1.2, y - h, x * w + w * .25, y + 2); g.lineTo(x * w - w * .25, y + 2); g.quadraticCurveTo(x * w * .6, y - h, 0, y - h * 1.4); g.fill(); } el(g, w * .95, y - h * .2, w * .5, h * 1.2, 'rgba(30,20,60,.14)'); g.restore(); g.restore();
}
/* Umbrella: hides who it is until they reach the front. k: opening 0..1 */
function umbrella(g, t, id, k) {
  const y = -k * 26, a = 1 - k; if (a <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, a * 1.6); g.translate(0, y); g.rotate(Math.sin(t * 1.6 + id) * .04 + k * .5); g.scale(1 + k * .3, 1 + k * .3);
  g.beginPath(); g.moveTo(-21, -26); g.quadraticCurveTo(-20, -53, 0, -54); g.quadraticCurveTo(20, -53, 21, -26); for (let i = 0; i < 4; i++) g.quadraticCurveTo(21 - i * 10.5 - 5.2, -31, 21 - (i + 1) * 10.5, -26); g.closePath();
  g.fillStyle = '#4A5573'; g.fill(); g.save(); g.clip(); el(g, 14, -34, 12, 26, 'rgba(20,20,50,.25)'); el(g, 0, -22, 9, 32, 'rgba(255,255,255,.1)'); g.restore();
  line(g, [0, -54, 0, -57.5], 2.2, '#39415A'); g.fillStyle = '#fff'; g.font = "17px 'Paytone One'"; g.textAlign = 'center'; g.fillText('?', 0, -34.5); g.restore();
}
function coat(g, t, id) { // grey figure under the umbrella
  el(g, 0, 0, 14, 4.4, 'rgba(20,15,50,.2)'); rr(g, -9.4, -5, 8, 5.6, 2.8, '#38304A'); rr(g, 1.4, -5, 8, 5.6, 2.8, '#38304A');
  g.beginPath(); g.moveTo(-9, -30); g.quadraticCurveTo(-13, -20, -14.4, -5.4); g.quadraticCurveTo(-14, -2.6, -11, -2.6); g.lineTo(11, -2.6); g.quadraticCurveTo(14, -2.6, 14.4, -5.4); g.quadraticCurveTo(13, -20, 9, -30); g.closePath(); g.fillStyle = '#7C86A3'; g.fill();
  g.beginPath(); g.moveTo(16, -30); g.lineTo(14.4, -5.4); g.quadraticCurveTo(14, -2.6, 11, -2.6); g.lineTo(4, -2.6); g.quadraticCurveTo(9, -14, 6, -30); g.fillStyle = 'rgba(30,30,70,.18)'; g.fill();
}
/* Sleeping cat; the tag says how many more flights it sleeps */
function cat(g, t, n, id, up) {
  const o = id % 2 ? '#F2994A' : '#6E7385', d = id % 2 ? '#CF7426' : '#4C5163', b = Math.sin(t * 1.8) * 1;
  el(g, 0, 1, 25, 5, 'rgba(20,15,50,.2)');
  g.beginPath(); g.moveTo(17, -5); g.quadraticCurveTo(29, -4, 25, -13 - (up ? Math.sin(t * 9) * 4 : 0)); g.lineWidth = 6; g.strokeStyle = d; g.lineCap = 'round'; g.stroke();
  g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(-22, -19 - b, 2, -21 - b); g.quadraticCurveTo(23, -19 - b, 21, 0); g.closePath(); g.fillStyle = o; g.fill();
  for (const x of [2, 9, 15]) line(g, [x, -20 - b + (x - 2) * .25, x + 1.6, -12], 2.6, d);
  g.save(); g.translate(-13, up ? -16 : -9); poly(g, [-10, -6, -10, -16, -2.6, -10], o); poly(g, [10, -6, 10, -16, 2.6, -10], o); poly(g, [-8.4, -8, -8.6, -13, -4.6, -9.8], '#FFC2B8'); poly(g, [8.4, -8, 8.6, -13, 4.6, -9.8], '#FFC2B8');
  el(g, 0, -2, 12, 9.6, o); el(g, 0, 2, 6, 4.4, '#FFF4E6'); const E = '#2A2036';
  if (up) { el(g, -4.6, -3.4, 1.8, 2.4, E); el(g, 4.6, -3.4, 1.8, 2.4, E); } else { g.lineWidth = 1.6; g.strokeStyle = E; g.beginPath(); g.arc(-4.8, -4, 2.2, .1 * Math.PI, .9 * Math.PI); g.stroke(); g.beginPath(); g.arc(4.8, -4, 2.2, .1 * Math.PI, .9 * Math.PI); g.stroke(); }
  poly(g, [-1.6, -.6, 1.6, -.6, 0, 1.2], '#E77474'); g.restore();
  if (n > 0) {
    el(g, 8, -8, 9.4, 9.4, '#fff'); el(g, 8, -8, 7.8, 7.8, '#E2483D'); g.fillStyle = '#fff'; g.font = "12px 'Paytone One'"; g.textAlign = 'center'; g.fillText(n, 8, -3.8);
    g.font = "800 11px Nunito"; for (let i = 0; i < 2; i++) { const k = (t * .45 + i * .5) % 1; g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(40,30,80,.55)'; g.lineWidth = 2.5; g.strokeText('z', -16 + k * 9, -25 - k * 15); g.fillText('z', -16 + k * 9, -25 - k * 15); } g.globalAlpha = 1;
  }
}
/* ---------- Captain Gus, the gull ---------- */
function gull(g, t, talk) {
  const b = Math.sin(t * 3) * 1.2; el(g, 0, 1, 20, 4, 'rgba(20,15,50,.18)');
  line(g, [-5, -10, -5, 0, -9, 0], 2.6, '#F2921D'); line(g, [6, -10, 6, 0, 2, 0], 2.6, '#F2921D'); g.save(); g.translate(0, b);
  poly(g, [16, -22, 34, -17, 17, -12], '#4A5568'); g.beginPath(); g.moveTo(-17, -36); g.quadraticCurveTo(-22, -9, 2, -8); g.quadraticCurveTo(22, -9, 20, -20); g.quadraticCurveTo(4, -30, 1, -42); g.closePath(); g.fillStyle = '#fff'; g.fill();
  g.beginPath(); g.moveTo(-2, -28); g.quadraticCurveTo(12, -30, 27, -16); g.quadraticCurveTo(8, -8, -2, -28); g.fillStyle = '#A9B8C9'; g.fill();
  el(g, -8, -44, 13, 12.4, '#fff'); el(g, -13, -45, 1.9, 2.4, '#1E2333'); el(g, -4, -45.4, 1.9, 2.4, '#1E2333'); el(g, -12.4, -45.8, .7, .7, '#fff'); el(g, -3.4, -46.2, .7, .7, '#fff');
  const m = talk ? Math.max(0, Math.sin(t * 16)) * 4 : 0; poly(g, [-17, -41, -9, -43, -5.6, -39.4, -16, -36 + m, -26, -36.5], '#F2921D'); if (m > 1) poly(g, [-22, -37, -8, -39, -13, -35 + m], '#A8431C');
  g.fillStyle = '#1D3557'; g.beginPath(); g.moveTo(-20, -51); g.quadraticCurveTo(-9, -57, 4, -51); g.lineTo(3, -48); g.quadraticCurveTo(-9, -52, -20, -48); g.fill(); rr(g, -18, -61, 20, 9, [6, 6, 2, 2], '#fff'); rr(g, -18, -55, 20, 3.4, 0, '#F2B705');
  g.restore();
}
function fly(g, t, s, col) { const f = Math.sin(t * 7) * 5 * s; g.beginPath(); g.moveTo(-11 * s, -f); g.quadraticCurveTo(-5 * s, -5 * s - f * .4, 0, 0); g.quadraticCurveTo(5 * s, -5 * s - f * .4, 11 * s, -f); g.lineWidth = 2.4 * s; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }

/* ---------- Planes: (0,0) = under the belly, on the ground. Nose right, exit always at the tail (left) ---------- */
function seats(f) { const pitch = Math.min(50, 246 / f.cap), w = pitch * f.cap, x0 = f.t === 'C' ? -w / 2 - 4 : -124; return { pitch, x0, x1: x0 + w }; }
/* Seat x for everyone on board. N fills from the nose back to the door; C fills from the tail forward. */
function deckX(f, deck) {
  const s = seats(f), out = []; let n = 0;
  for (const p of deck) { const m = n + p.w / 2; out.push(f.t === 'C' ? s.x0 + m * s.pitch : s.x1 - m * s.pitch); n += p.w; } return out;
}
function bunting(g, x0, y0, x1, y1, cs, t, lit) {
  const n = 11; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 4, x1, y1); g.lineWidth = 1; g.strokeStyle = 'rgba(40,40,70,.5)'; g.stroke();
  for (let i = 1; i < n; i++) { const k = i / n, q = 1 - k, x = q * q * x0 + 2 * q * k * (x0 + x1) / 2 + k * k * x1, y = q * q * y0 + 2 * q * k * (Math.max(y0, y1) + 4) + k * k * y1;
    if (lit) { el(g, x, y + 2, 5, 5, 'rgba(255,214,105,.25)'); el(g, x, y + 2, 2, 2, '#FFE9A8'); } else poly(g, [x - 3, y, x + 3, y, x + Math.sin(t * 3 + i) * 1.2, y + 7], cs[i % cs.length]); }
}
function prop(g, x, y, r, t, spin) { // propeller
  if (spin > .5) { g.globalAlpha = .28; el(g, x, y, r * .2, r, '#fff'); el(g, x, y, r * .12, r * .92, '#33405E'); g.globalAlpha = 1; const a = Math.sin(t * 40) * r; line(g, [x, y - a, x, y + a], 3, 'rgba(40,50,80,.5)'); }
  else { const a = Math.cos(t * 3 * spin + .4); line(g, [x, y - a * r, x, y + a * r], 5, '#3C4A68'); }
}
function wheel(g, x, k, r) { if (k <= .02) return; const y = -r - (1 - k) * 18; g.save(); g.beginPath(); g.rect(x - 30, -30, 60, 40); g.clip(); line(g, [x, -30 , x, y], 4.5, '#8793A8'); el(g, x, y, r, r, '#2B3044'); el(g, x, y, r * .45, r * .45, '#C9D2DE'); g.restore(); }
function fuselage(g) { g.beginPath(); g.moveTo(-154, -20); g.lineTo(104, -20); g.bezierCurveTo(152, -22, 184, -46, 186, -62); g.bezierCurveTo(184, -84, 142, -104, 96, -104); g.lineTo(-150, -104); g.quadraticCurveTo(-186, -104, -196, -98); g.quadraticCurveTo(-198, -90, -186, -72); g.quadraticCurveTo(-176, -26, -154, -20); g.closePath(); }
function deco(g, K, t) {
  if (K.deco === 'bee') for (let x = -176; x < 170; x += 44) poly(g, [x, -110, x + 20, -110, x + 12, -14, x - 8, -14], K.band);
  else if (K.deco === 'melon') { g.fillStyle = K.trim; g.fillRect(-200, -32, 400, 5); g.fillStyle = K.band; g.fillRect(-200, -27, 400, 12); for (let i = 0; i < 9; i++) { g.save(); g.translate(-172 + i * 41, -98 + (i % 2) * 3); g.rotate(.5); el(g, 0, 0, 2.4, 4, '#3A1B2B'); g.restore(); } for (const [x, y] of [[140, -80], [158, -60], [140, -42]]) el(g, x, y, 2.6, 4, '#3A1B2B'); }
  else if (K.deco === 'shark') { g.fillStyle = K.sh; g.beginPath(); g.moveTo(-200, -34); g.lineTo(60, -34); g.quadraticCurveTo(140, -40, 190, -56); g.lineTo(190, -10); g.lineTo(-200, -10); g.fill(); g.beginPath(); g.moveTo(182, -52); g.quadraticCurveTo(150, -30, 116, -36); g.quadraticCurveTo(140, -24, 172, -36); g.closePath(); g.fillStyle = '#7A1F2C'; g.fill(); for (let i = 0; i < 5; i++) poly(g, [124 + i * 11, -35.5 - i * 2.6, 133 + i * 11, -37 - i * 3, 129 + i * 11, -29.5 - i * 2.2], '#fff'); }
  else if (K.deco === 'cow') { for (const [x, y, a, b] of [[-170, -84, 18, 12], [-96, -101, 26, 7], [4, -103, 30, 7], [150, -72, 14, 12], [-150, -30, 16, 9], [-40, -24, 26, 7], [60, -26, 22, 8]]) el(g, x, y, a, b, K.band); el(g, 178, -56, 13, 15, K.trim); }
  else if (K.deco === 'gold') { g.globalAlpha = .6; for (const x of [-150, 40, 130]) poly(g, [x, -110, x + 16, -110, x - 14, -10, x - 30, -10], '#FFF6D2'); g.globalAlpha = 1; }
  else { g.fillStyle = K.band; g.fillRect(-200, -34, 400, 5); g.fillStyle = K.trim; g.fillRect(-200, -28, 400, 3); }
}
function cockpit(g, night) { // Captain Gus at the controls
  const W = () => { g.beginPath(); g.moveTo(131, -90); g.quadraticCurveTo(154, -84, 163, -69); g.quadraticCurveTo(150, -65, 131, -66); g.closePath(); };
  W(); g.fillStyle = night ? '#FFE08A' : '#A6E1F4'; g.fill(); g.save(); W(); g.clip(); el(g, 143, -70, 7.4, 8, '#fff'); el(g, 146, -72, 1.2, 1.6, '#1E2333'); poly(g, [149, -71, 157, -68.6, 148.6, -67], '#F2921D'); rr(g, 135.4, -80.6, 14, 4.4, 2, '#1D3557'); g.restore(); W(); g.lineWidth = 2.2; g.strokeStyle = 'rgba(30,45,80,.75)'; g.stroke();
}
function plane(g, f, K, th, t, o) {
  const night = th === THEMES[3], s = seats(f), full = o.full || 0, gear = o.gear ?? 1, spin = o.spin || 0;
  if (f.t === 'C') return cargo(g, f, K, th, t, o, s, night, gear, spin);
  // tail
  g.beginPath(); g.moveTo(-128, -100); g.quadraticCurveTo(-152, -112, -166, -154); g.quadraticCurveTo(-169, -161, -178, -161); g.lineTo(-192, -161); g.quadraticCurveTo(-198, -160, -197, -152); g.lineTo(-190, -96); g.closePath(); g.fillStyle = K.fun; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(20,10,50,.14)'; g.fillRect(-200, -165, 16, 80); g.fillStyle = K.hull; g.fillRect(-200, -146, 60, 6); g.restore();
  bunting(g, -176, -158, 96, -108, [K.trim, '#FFC425', '#fff', K.band], t, night);
  wheel(g, 128, gear, 7.5); wheel(g, -34, gear, 9.5); wheel(g, 30, gear, 9.5); prop(g, 189, -62, 30, t, spin);
  fuselage(g); g.fillStyle = K.hull; g.fill(); g.save(); fuselage(g); g.clip(); if (K.deco !== 'shark') { g.fillStyle = K.sh; g.fillRect(-200, -46, 400, 30); } deco(g, K, t); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-200, -104, 400, 5); g.restore();
  // cabin
  const x0 = s.x0 - 6, w = s.x1 - s.x0 + 12; cabin(g, x0, w, f, s, night, i => i >= f.cap - full, ['#FFE9C9', '#F4CF9E'], ['#FFD98E', '#D9964E'], '#4C7FC0', '#A9C6EA'); if (o.inside) o.inside(s); sill(g, x0, w, K, f.o);
  for (let x = s.x1 + 20; x < 124; x += 26) { el(g, x, -66, 9.4, 10.4, K.band); el(g, x, -66, 6.8, 7.8, night ? '#FFD469' : '#A6E1F4'); el(g, x - 2, -69, 2, 2.4, 'rgba(255,255,255,.75)'); }
  // wing + engine
  g.beginPath(); g.moveTo(-30, -34); g.lineTo(54, -34); g.quadraticCurveTo(62, -32, 58, -26); g.lineTo(26, -5); g.quadraticCurveTo(20, -2, 10, -2); g.lineTo(-46, -2); g.quadraticCurveTo(-56, -3, -52, -9); g.closePath(); g.fillStyle = K.fun; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(20,10,50,.16)'; g.fillRect(-60, -10, 130, 12); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-60, -34, 130, 3.4); g.restore();
  prop(g, 63, -17, 16, t + 1, spin); rr(g, 14, -26, 46, 17, [6, 9, 9, 6], K.hull); rr(g, 14, -17, 46, 8, [0, 4, 9, 6], K.sh); el(g, 62, -17, 4, 5, K.cap); el(g, 188, -62, 6.5, 8.5, K.cap); cockpit(g, night); door(g, -136, night, o.door);
}
function cabin(g, x, w, f, s, night, used, day, dusk, seat, seatOff) {
  rr(g, x, -96, w, 62, 13, '#2D3B5C'); g.save(); rr(g, x + 2.5, -93.5, w - 5, 60, 11); g.clip(); g.fillStyle = grad(g, -94, -36, night ? dusk : day); g.fillRect(x, -96, w, 64);
  for (let i = 0; i < f.cap; i++) { const a = s.x0 + i * s.pitch; rr(g, a + 5, -66, s.pitch - 10, 40, 8, used(i) ? seat : seatOff); rr(g, a + 8, -64, s.pitch - 16, 7, 3.5, 'rgba(255,255,255,.4)'); if (i) line(g, [a, -96, a, -30], 1.4, 'rgba(60,50,90,.14)'); } g.fillStyle = 'rgba(40,30,70,.14)'; g.fillRect(x, -96, w, 8); g.restore();
}
function sill(g, x, w, K, open) { if (open) { g.lineWidth = 5; g.strokeStyle = '#22B07A'; g.beginPath(); g.roundRect(x - 1, -97, w + 2, 64, 13); g.stroke(); } rr(g, x + 2, -40, w - 4, 8, 3, K.hull); rr(g, x - 1, -37, w + 2, 5, 2.5, K.band); }
function door(g, x, night, k) { rr(g, x - 11, -94, 22, 62, [9, 9, 3, 3], '#26304C'); rr(g, x - 8.4, -91, 16.8, 58, [7, 7, 0, 0], night ? '#FFD98A' : '#FFF0CE'); if (k) { rr(g, x - 8.4, -91, 16.8, 58, [7, 7, 0, 0], '#EE4B42'); el(g, x, -76, 4, 5, '#A6E1F4'); el(g, x - 5, -58, 1.6, 1.6, '#FFF0CE'); } }
function cargo(g, f, K, th, t, o, s, night, gear, spin) { // cargo plane: in through the nose, out through the tail
  const H = '#FF9F2E', D = '#DB7710', N = '#23324F';
  poly(g, [-150, -100, -166, -164, -190, -164, -192, -98], H); poly(g, [-178, -164, -190, -164, -192, -98, -184, -98], D); rr(g, -206, -170, 54, 8, 4, N); wheel(g, 124, gear, 9); for (const x of [-44, -18, 8]) wheel(g, x, gear, 9.5);
  const B = () => { g.beginPath(); g.moveTo(-150, -20); g.lineTo(120, -20); g.bezierCurveTo(166, -22, 186, -44, 186, -62); g.bezierCurveTo(184, -92, 150, -108, 112, -108); g.lineTo(-160, -108); g.quadraticCurveTo(-196, -108, -200, -100); g.closePath(); };
  B(); g.fillStyle = H; g.fill(); g.save(); B(); g.clip(); g.fillStyle = D; g.fillRect(-205, -34, 400, 20); g.fillStyle = '#FFC572'; g.fillRect(-205, -108, 400, 6); g.restore();
  const x0 = s.x0 - 6, w = s.x1 - s.x0 + 12; cabin(g, x0, w, f, s, night, i => i < (o.full || 0), ['#F4F7FB', '#D6DFEA'], ['#8D92C6', '#6A6FA8'], '#8796AB', '#C6D0DD'); if (o.inside) o.inside(s); sill(g, x0, w, { hull: H, band: N }, f.o);
  // moving arrows point to the exit
  for (let i = 0; i < 7; i++) { const x = 112 - i * 40 - (o.idle ? t * 24 % 40 : 0); if (x > -140 && x < 112) { g.globalAlpha = Math.min(1, (126 - Math.abs(x + 14)) / 26); line(g, [x + 5, -31, x - 2, -26, x + 5, -21], 3.6, '#fff'); g.globalAlpha = 1; } }
  // high wing
  g.beginPath(); g.moveTo(-54, -108); g.lineTo(66, -108); g.quadraticCurveTo(74, -110, 66, -116); g.lineTo(30, -127); g.lineTo(-40, -127); g.quadraticCurveTo(-66, -126, -62, -114); g.closePath(); g.fillStyle = D; g.fill(); g.fillStyle = H; g.fillRect(-46, -127, 82, 5); for (const x of [-22, 40]) { prop(g, x + 30, -124, 20, t + x, spin); rr(g, x - 16, -133, 44, 18, 8, N); rr(g, x - 16, -133, 44, 7, [8, 8, 0, 0], '#3D5076'); el(g, x + 29, -124, 4, 5, '#FFC572'); }
  cockpit(g, night); if (!o.air) { poly(g, [-150, -20, -184, 1, -190, -2, -166, -34], N); } else poly(g, [-150, -20, -186, -36, -184, -42, -156, -30], N); door(g, -140, night, o.door);
}
function miniPlane(g, f, K) {
  if (f.t === 'C') { poly(g, [-13, -8, -17, -19, -22, -19, -21, -7], '#DB7710'); rr(g, -21, -10, 41, 13, [4, 8, 7, 3], '#FF9F2E'); rr(g, -9, -14, 19, 4.4, 2, '#23324F'); rr(g, 11, -7, 5, 4, 1.4, '#fff'); }
  else { poly(g, [-12, -7, -17, -18, -22, -18, -20, -6], K.fun); rr(g, -21, -9, 41, 12, [4, 8, 7, 3], K.hull); g.lineWidth = 1.3; g.strokeStyle = 'rgba(30,50,90,.4)'; g.stroke(); poly(g, [-5, -1, 8, -1, 1, 6, -9, 6], K.fun); rr(g, 11, -6.4, 5, 4, 1.4, '#7FC4DA'); rr(g, -14, -5.6, 21, 2.6, 1.3, K.band); }
}

/* ---------- Airport skyline tile ---------- */
function skyline(g, W, base, th, layer, R) {
  const c = layer ? th.mid : th.far, sh = layer ? th.near : th.mid, night = th === THEMES[3], hy = x => base - (layer ? 0 : 14) - Math.sin(x / W * TAU * 2) * (layer ? 2 : 11) - Math.sin(x / W * TAU * 5 + 1) * (layer ? 1 : 5);
  if (!layer) { for (const [x, w, h] of [[120, 190, 92], [260, 150, 66], [560, 230, 104], [740, 170, 72]]) { poly(g, [x - w / 2, base, x, base - h, x + w / 2, base], c); poly(g, [x, base - h, x + w / 2, base, x + w * .1, base, x + w * .05, base - h * .5], sh); g.globalAlpha = .75; poly(g, [x, base - h, x + w * .11, base - h * .78, x + w * .03, base - h * .72, x - w * .03, base - h * .8, x - w * .1, base - h * .8], night ? '#8C90D0' : '#fff'); g.globalAlpha = 1; } return; }
  for (let x = 4; x < W - 26;) {
    const w = 14 + R() * 18, h = 14 + R() * R() * 62, y = hy(x) + 3, k = R(); rr(g, x, y - h, w, h + 8, [2, 2, 0, 0], c); g.globalAlpha = .4; rr(g, x + w * .66, y - h, w * .34, h + 8, 0, sh); g.globalAlpha = 1; if (k < .2) line(g, [x + w / 2, y - h, x + w / 2, y - h - 11], 1.6, c); else if (k < .35) poly(g, [x, y - h, x + w, y - h, x + w, y - h - 9], c);
    for (let a = x + 3; a < x + w - 4; a += 5.6) for (let b = y - h + 5; b < y - 3; b += 7) if (R() < (night ? .5 : .6)) { g.globalAlpha = night ? .9 : .5; rr(g, a, b, 2.8, 3.8, .6, th.win); g.globalAlpha = 1; } x += w + (R() < .3 ? 9 : 1);
  }
  // terminal and control tower
  const x = W * .3; rr(g, x - 8, base - 82, 16, 82, 2, c); poly(g, [x - 12, base - 82, x - 19, base - 100, x + 19, base - 100, x + 12, base - 82], night ? th.win : '#DDF3FA'); rr(g, x - 21, base - 105, 42, 6, 3, sh); line(g, [x, base - 105, x, base - 119], 2, sh); el(g, x, base - 120, 2.4, 2.4, '#EE4B42'); g.fillStyle = c; g.beginPath(); g.moveTo(x + 14, base + 2); g.lineTo(x + 14, base - 24); g.quadraticCurveTo(x + 80, base - 50, x + 150, base - 24); g.lineTo(x + 150, base + 2); g.fill(); g.globalAlpha = .8; for (let i = 0; i < 12; i++) rr(g, x + 22 + i * 10.6, base - 20, 7, 14, 1.5, night ? th.win : '#DDF3FA'); g.globalAlpha = 1;
}
/* ---------- City islands: (0,0) = middle of the island at sea level. n = city id ---------- */
function tree(g, x, y, s, a, b) { rr(g, x - 1.2 * s, y - 7 * s, 2.4 * s, 8 * s, 0, '#7A5236'); el(g, x, y - 13 * s, 7 * s, 8 * s, a); el(g, x + 2.4 * s, y - 12 * s, 4.4 * s, 6.6 * s, b); }
function palm(g, x, y, s) { g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * s, y - 12 * s, x - 1 * s, y - 24 * s); g.lineWidth = 3 * s; g.strokeStyle = '#8A5F3A'; g.stroke(); g.lineWidth = 3.4 * s; for (const [a, b, c] of [[-13, 3, '#2F9E5B'], [-11, -7, '#3DB56C'], [2, -10, '#2F9E5B'], [12, -5, '#3DB56C'], [12, 4, '#268A4E']]) { g.beginPath(); g.moveTo(x - s, y - 24 * s); g.quadraticCurveTo(x + a * .6 * s, y + (b * .6 - 31) * s, x + a * s, y + (b - 24) * s); g.strokeStyle = c; g.stroke(); } }
const LAND = {
  0(g, w) { // pyramids
    for (const [x, b, h] of [[44, 46, 50], [-10, 82, 84]]) { poly(g, [x - b / 2 - 8, 0, x, -h, x + b / 2 + 8, 0], '#F2C66D'); poly(g, [x, -h, x + b / 2 + 8, 0, x + b * .12, 0], '#D79F45'); for (let i = 1; i < 5; i++) { const y = -h * i / 5, z = (b / 2 + 8) * (1 - i / 5); line(g, [x - z, y, x + z * .2, y], 1, 'rgba(150,95,30,.25)'); } } poly(g, [-18, -70, -10, -84, -2, -70], '#FFE7A8'); palm(g, -58, 0, 1.05); palm(g, -48, 2, .8);
    el(g, 14, -5, 15, 6, '#D9A653'); rr(g, 20, -20, 10, 18, 4, '#E8B964'); el(g, 25, -20, 7.5, 7, '#E8B964'); poly(g, [17, -18, 25, -29, 33, -18, 31, -10, 19, -10], '#3C7FB8'); el(g, 25, -18, 5, 5.6, '#F2C98A');
  },
  1(g, w) { // Mount Fuji and a torii
    g.beginPath(); g.moveTo(-84, 0); g.quadraticCurveTo(-34, -28, -14, -84); g.lineTo(12, -84); g.quadraticCurveTo(34, -28, 84, 0); g.fillStyle = '#6C8FC4'; g.fill(); g.beginPath(); g.moveTo(12, -84); g.quadraticCurveTo(34, -28, 84, 0); g.lineTo(18, 0); g.quadraticCurveTo(12, -40, 2, -84); g.fillStyle = '#5475AB'; g.fill(); g.beginPath(); g.moveTo(-14, -84); g.lineTo(12, -84); g.quadraticCurveTo(17, -68, 25, -54); g.lineTo(14, -60); g.lineTo(6, -50); g.lineTo(-3, -60); g.lineTo(-12, -49); g.lineTo(-18, -57); g.lineTo(-26, -53); g.quadraticCurveTo(-18, -68, -14, -84); g.fillStyle = '#fff'; g.fill();
    for (const x of [-24, 16]) { rr(g, x, -42, 7, 44, 1, '#E2403A'); rr(g, x + 4, -42, 3, 44, 0, '#B32A2C'); rr(g, x - 1.5, -4, 10, 6, 1, '#3A2D3D'); } rr(g, -32, -34, 63, 6, 1, '#E2403A'); g.beginPath(); g.moveTo(-42, -54); g.quadraticCurveTo(0, -44, 41, -54); g.lineTo(38, -44); g.quadraticCurveTo(0, -36, -38, -44); g.fillStyle = '#E2403A'; g.fill(); g.beginPath(); g.moveTo(-42, -54); g.quadraticCurveTo(0, -44, 41, -54); g.lineTo(40, -50.6); g.quadraticCurveTo(0, -41, -41, -50.6); g.fillStyle = '#3A2D3D'; g.fill(); rr(g, -4, -44, 7, 11, 1, '#F2C14E'); for (const [x, y] of [[-58, 0], [56, 0], [68, 2]]) tree(g, x, y, 1, '#FFB3CC', '#F48FB3');
  },
  2(g, w) { // skyscrapers
    for (const [x, W2, h, c, d] of [[-66, 22, 52, '#C97F5E', '#A9634A'], [-42, 20, 70, '#8FA9C6', '#728EAF'], [22, 22, 82, '#A9C4D8', '#86A6BF'], [46, 24, 58, '#D89B6C', '#B87D52']]) { rr(g, x, -h, W2, h, 1, c); rr(g, x + W2 * .62, -h, W2 * .38, h, 0, d); for (let y = -h + 6; y < -6; y += 8) for (let i = 0; i < 3; i++) rr(g, x + 3 + i * 6, y, 3.4, 4.4, .6, w); }
    rr(g, -16, -78, 32, 78, 1, '#E7DCC8'); rr(g, 6, -78, 10, 78, 0, '#C9BBA2'); rr(g, -11, -102, 22, 26, 1, '#E7DCC8'); rr(g, 4, -102, 7, 26, 0, '#C9BBA2'); rr(g, -6.5, -115, 13, 14, 1, '#E7DCC8'); line(g, [0, -115, 0, -138], 2.4, '#8B96A8'); for (let y = -96; y < -6; y += 7.4) for (let i = -1; i < 2; i++) rr(g, i * 6.6 - 1.6, y, 3.2, 4.4, .6, w); el(g, 76, -40, 0, 0);
  },
  3(g, w) { // tower
    const c = '#B08150', d = '#8A6038'; g.beginPath(); g.moveTo(-4, -108); g.lineTo(4, -108); g.quadraticCurveTo(8, -44, 36, 0); g.lineTo(20, 0); g.quadraticCurveTo(14, -20, 0, -20); g.quadraticCurveTo(-14, -20, -20, 0); g.lineTo(-36, 0); g.quadraticCurveTo(-8, -44, -4, -108); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(1, -108); g.lineTo(4, -108); g.quadraticCurveTo(8, -44, 36, 0); g.lineTo(27, 0); g.quadraticCurveTo(4, -44, 1, -108); g.fillStyle = d; g.fill();
    line(g, [0, -108, 0, -126], 2.4, d); for (const [y, z] of [[-34, 20], [-66, 10.5]]) { rr(g, -z, y, z * 2, 6, 1.5, d); rr(g, -z, y, z * 2, 2.2, 1, '#D6A772'); } for (let i = 0; i < 6; i++) { const y = -100 + i * 11, z = 1.6 + i * i * .28 + i * .5; if (y < -36) { line(g, [-z, y, z, y + 8], 1, 'rgba(255,230,190,.5)'); line(g, [z, y, -z, y + 8], 1, 'rgba(255,230,190,.5)'); } } for (const x of [-62, -49, 50, 63]) tree(g, x, 1, .95, '#4FB36C', '#38995A');
  },
  4(g, w) { // sugarloaf, cable car, beach
    g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(2, -30, 8, -104, 36, -104); g.bezierCurveTo(62, -104, 64, -34, 82, 0); g.fillStyle = '#5C9A72'; g.fill(); g.beginPath(); g.moveTo(40, -104); g.bezierCurveTo(62, -100, 64, -34, 82, 0); g.lineTo(44, 0); g.bezierCurveTo(56, -40, 52, -84, 40, -104); g.fillStyle = '#437C5C'; g.fill(); g.beginPath(); g.moveTo(-84, 0); g.bezierCurveTo(-74, -30, -60, -54, -44, -52); g.bezierCurveTo(-24, -50, -18, -20, -4, 0); g.fillStyle = '#6FB07F'; g.fill();
    line(g, [-44, -56, 34, -108], 1.5, '#3E4C66'); rr(g, -50, -60, 13, 8, 2, '#fff'); rr(g, 28, -111, 14, 8, 2, '#fff'); g.save(); g.translate(-4, -80); line(g, [0, -3, 0, 3], 1.4, '#3E4C66'); rr(g, -9, 2, 18, 11, 4, '#EE4B42'); rr(g, -6.5, 4, 13, 4.4, 1.4, '#CDEFFB'); g.restore(); palm(g, -64, 2, 1.1); palm(g, -30, 3, .9); el(g, 6, 2, 34, 5, '#FBE3A9'); poly(g, [2, -2, 11, -16, 20, -2], '#FFC425'); poly(g, [8, -2, 11, -16, 14, -2], '#fff');
  },
  5(g, w) { // white dome with a reflecting pool
    for (const x of [-60, 55]) { rr(g, x, -76, 6.5, 78, 1, '#FBF7F0'); rr(g, x + 4, -76, 2.5, 78, 0, '#D9CFC4'); for (const y of [-54, -28]) rr(g, x - 1.6, y, 9.6, 3, 1, '#D9CFC4'); g.beginPath(); g.arc(x + 3.2, -76, 4.6, Math.PI, 0); g.fillStyle = '#FBF7F0'; g.fill(); }
    rr(g, -38, -44, 77, 46, 2, '#FBF7F0'); rr(g, 20, -44, 19, 46, 0, '#DFD5CA'); const dm = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r * 1.75); g.quadraticCurveTo(x + r * .2, y - r * 1.4, x + r * .75, y - r * 1.02); g.quadraticCurveTo(x + r * 1.25, y - r * .5, x + r * .85, y); g.lineTo(x - r * .85, y); g.quadraticCurveTo(x - r * 1.25, y - r * .5, x - r * .75, y - r * 1.02); g.quadraticCurveTo(x - r * .2, y - r * 1.4, x, y - r * 1.75); g.fillStyle = '#FFFDF8'; g.fill(); g.save(); g.clip(); el(g, x + r * .9, y - r * .5, r * .5, r, '#DFD5CA'); g.restore(); line(g, [x, y - r * 1.75, x, y - r * 2.05], 1.8, '#E2A93B'); };
    dm(-27, -44, 9); dm(27, -44, 9); dm(0, -46, 24); rr(g, -14, -36, 28, 38, [14, 14, 0, 0], '#DFD5CA'); rr(g, -9, -28, 18, 30, [9, 9, 0, 0], '#8FA3C4'); for (const x of [-30, 22]) for (const y of [-38, -18]) rr(g, x, y, 9, 15, [4.5, 4.5, 0, 0], '#A9B8D0'); for (const x of [-50, 48]) { g.beginPath(); g.ellipse(x, -9, 4.4, 13, 0, 0, TAU); g.fillStyle = '#3E9A62'; g.fill(); }
  },
  6(g, w) { // clock tower and a red bus
    rr(g, -76, -38, 56, 40, 1, '#D9B06C'); for (let i = 0; i < 6; i++) { rr(g, -73 + i * 9, -31, 4.4, 12, [2, 2, 0, 0], w); rr(g, -73 + i * 9, -14, 4.4, 10, [2, 2, 0, 0], w); poly(g, [-73 + i * 9, -38, -70.6 + i * 9, -46, -68.4 + i * 9, -38], '#B98F4D'); }
    rr(g, -13, -92, 26, 94, 1, '#E3BC7A'); rr(g, 4, -92, 9, 94, 0, '#C39A57'); for (const y of [-64, -36, -10]) rr(g, -14, y, 28, 2.6, 1, '#B98F4D'); for (let i = -1; i < 2; i++) for (const y of [-58, -30]) rr(g, i * 7 - 1.6, y, 3.4, 17, 1.4, '#A47C40'); rr(g, -15.5, -96, 31, 5, 1, '#B98F4D'); el(g, 0, -80, 9.8, 9.8, '#2F4A6B'); el(g, 0, -80, 8.2, 8.2, '#FFFBEF'); line(g, [0, -80, 0, -86], 1.6, '#222'); line(g, [0, -80, 4, -78], 1.6, '#222'); poly(g, [-13, -96, -8, -110, 8, -110, 13, -96], '#4E6B7C'); poly(g, [-7, -110, 0, -128, 7, -110], '#3C5666'); line(g, [0, -128, 0, -134], 1.6, '#E2A93B');
    rr(g, 26, -28, 46, 26, 4, '#E2362F'); rr(g, 26, -10, 46, 8, [0, 0, 4, 4], '#B8252A'); for (let i = 0; i < 4; i++) { rr(g, 29 + i * 10.6, -25, 8.4, 7, 1.4, '#CDEFFB'); if (i < 3) rr(g, 29 + i * 10.6, -14, 8.4, 6, 1.4, '#CDEFFB'); } el(g, 36, -2, 4, 4, '#2B2F42'); el(g, 62, -2, 4, 4, '#2B2F42'); tree(g, 82, 1, .8, '#4FB36C', '#38995A');
  },
  7(g, w) { // opera house and bridge
    g.lineWidth = 4; g.strokeStyle = '#7C8DA6'; g.beginPath(); g.moveTo(-88, 0); g.quadraticCurveTo(-54, -74, -20, 0); g.stroke(); line(g, [-90, -17, -10, -17], 4, '#8FA0B8'); for (let i = 0; i < 6; i++) { const x = -80 + i * 10.4, y = -37 * (1 - ((x + 54) / 34) ** 2); line(g, [x, y, x, -17], 1.5, '#8FA0B8'); } rr(g, -92, -26, 7, 28, 1, '#B9A98E'); rr(g, -23, -26, 7, 28, 1, '#B9A98E');
    rr(g, -14, -10, 94, 12, 3, '#C9A887'); rr(g, -14, -4, 94, 6, [0, 0, 3, 3], '#A98768'); for (const [x, W2, h] of [[-8, 26, 40], [12, 34, 66], [38, 26, 48], [58, 18, 32]]) { g.beginPath(); g.moveTo(x, -10); g.quadraticCurveTo(x + 1, -10 - h * .8, x + W2, -10 - h); g.quadraticCurveTo(x + W2 * 1.12, -10 - h * .4, x + W2 * .8, -10); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill(); g.beginPath(); g.moveTo(x + W2, -10 - h); g.quadraticCurveTo(x + W2 * 1.12, -10 - h * .4, x + W2 * .8, -10); g.lineTo(x + W2 * .5, -10); g.quadraticCurveTo(x + W2 * .84, -10 - h * .4, x + W2, -10 - h); g.fillStyle = '#D5DDE6'; g.fill(); line(g, [x + 3, -14, x + W2 * .72, -10 - h * .74], 1, 'rgba(120,140,165,.35)'); }
  },
  8(g, w) { mosque(g, 6, 2, 1.12, '#F0E6D6', '#8FA3AE', w); g.save(); g.translate(-66, 2); rr(g, -9, -48, 18, 48, 0, '#D9B98C'); rr(g, 2, -48, 7, 48, 0, '#BD9A6B'); rr(g, -11, -52, 22, 5, 1, '#A4835A'); rr(g, -9, -60, 18, 9, 0, '#D9B98C'); poly(g, [-12, -60, 0, -84, 12, -60], '#4F6E86'); for (let i = -1; i < 2; i++) rr(g, i * 5 - 1.4, -58, 2.8, 5, [1.4, 1.4, 0, 0], w); g.restore(); },
  9(g, w) { // terraces under a green peak, llama
    g.beginPath(); g.moveTo(-88, 0); g.bezierCurveTo(-60, -20, -56, -74, -36, -74); g.bezierCurveTo(-20, -74, -14, -48, 0, -46); g.bezierCurveTo(8, -84, 20, -120, 32, -120); g.bezierCurveTo(50, -118, 56, -34, 88, 0); g.fillStyle = '#4E9E68'; g.fill(); g.beginPath(); g.moveTo(34, -120); g.bezierCurveTo(50, -116, 56, -34, 88, 0); g.lineTo(40, 0); g.bezierCurveTo(50, -40, 46, -90, 34, -120); g.fillStyle = '#377E54'; g.fill();
    for (let i = 0; i < 4; i++) { const y = -8 - i * 12, z = 46 - i * 9; rr(g, -20 - z * .8, y, z * 1.6, 9, 3, '#8CCB78'); rr(g, -20 - z * .8, y + 5, z * 1.6, 4.6, 2, '#B9A68A'); } for (const [x, y] of [[-34, -52], [-16, -54]]) { rr(g, x, y, 13, 9, 0, '#D9C8AC'); poly(g, [x - 2, y, x + 6.5, y - 9, x + 15, y], '#B98F4D'); rr(g, x + 4.6, y + 2, 4, 7, 0, '#7A6248'); }
    g.save(); g.translate(44, 0); for (const x of [-6, -2, 6, 10]) rr(g, x, -10, 2.6, 11, 1, '#E8DCC8'); rr(g, -8, -19, 22, 11, 5, '#FFF6E6'); rr(g, 8, -35, 6.4, 20, 3, '#FFF6E6'); rr(g, 8, -36, 11, 7, 3, '#FFF6E6'); poly(g, [9, -35, 9.6, -41, 12, -35], '#FFF6E6'); el(g, 14.4, -33, .9, 1.1, '#222'); rr(g, -4, -20, 13, 6, 2, '#EE4B42'); rr(g, -1, -20, 3, 6, 0, '#FFC425'); rr(g, 4, -20, 3, 6, 0, '#2F8DF2'); g.restore();
  }
};
function mosque(g, x, y, s, c, sh, win) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const m of [-42, 42]) { rr(g, m - 2.6, -78, 5.2, 78, 0, c); poly(g, [m - 3.2, -78, m, -96, m + 3.2, -78], sh); rr(g, m - 4.4, -58, 8.8, 3, 1, sh); rr(g, m - 4.2, -38, 8.4, 3, 1, sh); }
  rr(g, -36, -26, 72, 26, 2, c); g.fillStyle = sh; for (const a of [[-22, -26, 12], [22, -26, 12], [0, -34, 21]]) { g.beginPath(); g.arc(a[0], a[1], a[2], Math.PI, 0); g.fill(); } rr(g, -21, -36, 42, 12, 0, c); line(g, [0, -54, 0, -62], 1.6, '#E2A93B');
  for (let i = -3; i <= 3; i++) rr(g, i * 10 - 2.4, -16, 4.8, 11, [2.4, 2.4, 0, 0], win); for (let i = -2; i <= 2; i++) rr(g, i * 7 - 1.4, -33, 2.8, 5, [1.4, 1.4, 0, 0], win); g.restore();
}
function island(g, n, th, t, plain) {
  const S = CITIES[n], night = th === THEMES[3], win = night ? '#FFD469' : '#6E9CB8';
  if (!plain) { g.globalAlpha *= .5; el(g, 0, 7, 106 + Math.sin(t * 2) * 2, 15, th.foam); g.globalAlpha *= 2; } el(g, 0, 5, 96, 15, '#D9B277'); el(g, 0, 1, 95, 13.5, '#F7DFA4'); el(g, 0, -2, 88, 11, n === 0 ? '#F0CF86' : '#7CC576'); if (n) el(g, 18, 0, 66, 8, '#69B567');
  g.save(); g.translate(0, -3); LAND[n](g, win); g.restore(); if (night && !plain) { g.globalAlpha *= .3; el(g, 0, -30, 96, 60, '#1A2060'); g.globalAlpha /= .3; }
  if (!plain) { g.save(); g.translate(0, 20); g.font = "16px 'Paytone One'"; const w = g.measureText(S.name).width + 30; rr(g, -w / 2, -11, w, 26, 9, 'rgba(20,20,60,.25)'); rr(g, -w / 2, -13, w, 26, 9, '#fff'); rr(g, -w / 2 + 2.5, -10.5, w - 5, 21, 7, S.c); g.fillStyle = S.k; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.name, 0, .9); g.restore(); }
}
/* Passport stamp */
function stamp(g, n, r, tier) {
  const S = CITIES[n], C = ['#C3CBD8', '#C9824A', '#9FB0C4', '#F2B705'][tier]; g.save(); el(g, 0, 0, r, r, C); for (let i = 0; i < 28; i++) el(g, Math.cos(i / 28 * TAU) * r, Math.sin(i / 28 * TAU) * r, r * .065, r * .065, C); el(g, 0, 0, r * .9, r * .9, '#fff'); g.beginPath(); g.arc(0, 0, r * .84, 0, TAU); g.clip(); g.fillStyle = grad(g, -r, r, tier ? THEMES[0].sky : ['#DCE3EA', '#EEF1F4']); g.fillRect(-r, -r, r * 2, r * 2); g.fillStyle = tier ? '#2191BE' : '#C9D2DB'; g.fillRect(-r, r * .42, r * 2, r); g.translate(0, r * .5); g.scale(r / 112, r / 112); island(g, n, THEMES[0], 0, 1); if (!tier) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(-200, -260, 400, 400); } g.restore();
}
function life(g, x, y, r) { const h = (q, c) => { g.beginPath(); g.moveTo(x, y + q); g.bezierCurveTo(x - q * 1.7, y - q * .15, x - q * .8, y - q * 1.25, x, y - q * .35); g.bezierCurveTo(x + q * .8, y - q * 1.25, x + q * 1.7, y - q * .15, x, y + q); g.fillStyle = c; g.fill(); }; h(r + 1.8, '#fff'); h(r, '#FF4F6D'); el(g, x - r * .42, y - r * .38, r * .2, r * .16, 'rgba(255,255,255,.8)'); }
function hand(g, x, y, t) {
  g.save(); g.translate(x, y + Math.sin(t * 6) * 5); g.rotate(-.35); g.scale(1.15, 1.15); const P = new Path2D('M-4 0V-19a4 4 0 0 1 8 0V-8l9 2.6a6 6 0 0 1 4.4 6.6l-1.6 9A9 9 0 0 1 7 18H0a9 9 0 0 1-7.4-4L-14 4.6a3.6 3.6 0 0 1 5.4-4.6L-4 4z'); g.translate(0, 22); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#2A2036'; g.stroke(P); g.fillStyle = '#fff'; g.fill(P); g.restore();
}
window.Art = { STOPS, CITIES, useSet, THEMES, SKINS, el, rr, poly, grad, line, glyph, disc, person, clock, chute, umbrella, coat, cat, gull, fly, seats, deckX, plane, miniPlane, skyline, island, stamp, life, hand };
})();
