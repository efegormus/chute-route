/* Chute Route: game flow, animation, input, saving.
   engine.js settles every move at once; this file only plays back the result. */
{
'use strict';
const V = window.Engine, A = window.Art, $ = i => document.getElementById(i), { el, rr, poly, line } = A;
const cv = $('c'), g = cv.getContext('2d'), RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CHAP = ['Learn the ropes over five famous cities.', 'Umbrellas up, cats asleep.', 'New cities, held hands and cargo planes.', 'Tight connections under the stars.'];
const HARD = [13, 18, 23, 24, 28, 33, 35, 36, 37, 38], TIERS = [10, 40, 100], TIER = ['', 'bronze', 'silver', 'gold'];
const BOX = '<svg class="box" viewBox="0 0 24 24"><path fill="#c98a4b" d="M3 8h18v12H3z"/><path fill="#e2a868" d="M2 5h20v5H2z"/><path fill="#ee4b42" d="M10 5h4v15h-4z"/></svg>';
const STAR = '<svg viewBox="0 0 24 24"><path d="m12 2.4 2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.5l-6 3.3 1.300-6.700-5-4.700 6.800-.800z"/></svg>';

/* ---------- Save ---------- */
const KEY = 'chute-route-1';
const FRESH = () => ({ stars: {}, skin: 0, s: true, m: true, fast: false, open: 1, daily: {}, seen: {}, cur: null, curD: null, curR: null, log: {}, days: [], pt: false, ab: '', items: {}, wind: 0, crates: 0, week: {}, remind: false, city: {}, stat: {}, done: {}, hap: true });
/* A damaged save must never stop the game: keep every value of the right kind, replace the rest */
const LV = 1, TOP = 2000; // LV: level file version; when it changes, half-played levels are dropped
function tidy(o) {
  const F = FRESH(), d = { ...F, ...(o && typeof o === 'object' && !Array.isArray(o) ? o : {}) }, int = (v, lo, hi, or) => { v = Math.floor(+v); return v >= lo ? Math.min(v, hi) : or; };
  for (const k in F) if (typeof F[k] === 'boolean' && typeof d[k] !== 'boolean') d[k] = F[k];
  for (const [k, hi] of [['stars', 3], ['daily', 3], ['seen', 1e9], ['city', 1e9], ['stat', 1e9], ['done', 1], ['items', 999]]) { const m = {}; if (d[k] && typeof d[k] === 'object') for (const i in d[k]) { const v = int(d[k][i], 1, hi, 0); if (v) m[i] = v; } d[k] = m; }
  if (!d.log || typeof d.log !== 'object' || Array.isArray(d.log)) d.log = {}; d.days = Array.isArray(d.days) ? d.days.filter(x => typeof x === 'string').slice(-60) : [];
  d.wind = int(d.wind, 0, 1e6, 0); d.crates = int(d.crates, 0, 1e6, 0); d.week = d.week && typeof d.week === 'object' && typeof d.week.id === 'string' ? { id: d.week.id, n: int(d.week.n, 0, 1e6, 0), got: d.week.got ? 1 : 0 } : {};
  if (d.ab !== 'A' && d.ab !== 'B') d.ab = '';
  d.open = int(d.open, 1, TOP, 1); d.skin = int(d.skin, 0, A.SKINS.length - 1, 0);
  const half = c => c && typeof c === 'object' && c.v === LV && Number.isInteger(c.n) && c.n >= 0 && c.n < TOP && Array.isArray(c.path) ? c : null; d.cur = half(d.cur); if (d.cur && d.cur.day) d.cur = null; d.curD = half(d.curD); { const c = half(d.curR), r = c && c.run; d.curR = r && int(r.seed, 1, 999999, 0) && int(r.k, 0, 9999, -1) >= 0 ? { ...c, run: { seed: int(r.seed, 1, 999999, 1), k: int(r.k, 0, 9999, 0), base: int(r.base, 0, 1e7, 0), row: int(r.row, 0, 1e5, 0), home: int(r.home, 0, 1e6, 0), goal: int(r.goal, 0, 1e7, 0), top: int(r.top, 0, 1e7, 0), got: Array.isArray(r.got) ? r.got.filter(x => typeof x === 'string').slice(0, 9) : [] } } : null; }
  return d;
}
let D = FRESH();
try { D = tidy(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { const j = JSON.stringify(D); try { localStorage.setItem(KEY, j); } catch (e) {} if (window.Native) window.Native.save(j); };
const total = () => [...Object.values(D.stars), ...Object.values(D.daily)].reduce((a, b) => a + b, 0) + Object.keys(D.done).length * 3;
const tier = n => TIERS.filter(t => (D.city[n] || 0) >= t).length; // passport stamp level of a city
const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = () => dayKey(new Date());

/* Missions: each one pays three stars, once. val reads the live progress. */
const stat = k => D.stat[k] || 0, bump = (k, n) => D.stat[k] = stat(k) + (n ?? 1), best = (k, n) => D.stat[k] = Math.max(stat(k), n);
const MISSIONS = [
  { id: 'crowd', name: 'Warm welcome', text: 'Bring 50 travelers home', goal: 50, val: () => stat('home') },
  { id: 'class', name: 'First class', text: 'Finish 5 levels with three stars', goal: 5, val: () => Object.values(D.stars).filter(n => n === 3).length },
  { id: 'trick', name: 'Hat trick', text: 'Fly 3 perfect flights in a row', goal: 3, val: () => stat('row') },
  { id: 'regret', name: 'No regrets', text: 'Win 3 levels past level 5 without undo', goal: 3, val: () => stat('clean') },
  { id: 'cat', name: 'Cat person', text: 'Let 5 sleeping cats wake up', goal: 5, val: () => stat('cats') },
  { id: 'cargo', name: 'Heavy lifting', text: 'Fly 6 perfect cargo flights', goal: 6, val: () => stat('cargo') },
  { id: 'daily', name: 'Commuter', text: 'Finish the daily flight 3 days in a row', goal: 3, val: () => stat('streak') },
  { id: 'globe', name: 'Globetrotter', text: 'Earn a stamp in all 10 cities', goal: 10, val: () => A.CITIES.filter((c, i) => tier(i)).length },
  { id: 'clock', name: 'On the dot', text: 'Get 8 travelers with a clock home', goal: 8, val: () => stat('clock') },
  { id: 'haul', name: 'Long haul', text: 'Score 1,000 in one nonstop run', goal: 1000, val: () => stat('run') },
  { id: 'legend', name: 'Sky legend', text: 'Bring 600 travelers home', goal: 600, val: () => stat('home') }
];
const Shop = window.Shop, nextPlane = () => { const t = total(); return Shop.own.planes ? undefined : A.SKINS.find(k => k.need > t); };
const skin = () => { const k = A.SKINS[D.skin]; return k && (k.need <= total() || Shop.own.planes) ? k : A.SKINS[0]; };

/* ---------- Extras: helpers, crates, tailwind, weekly charter ----------
   All of it is earned by playing and worked out on the device, with no server. The daily flight uses none of it, so it stays the same for everyone. */
const HELP = { door: 'side door', seat: 'extra seat' }, have = k => D.items[k] || 0, give = (k, n) => D.items[k] = have(k) + n;
const gifts = o => Object.keys(o).filter(k => o[k]).map(k => o[k] + ' ' + HELP[k] + (o[k] > 1 ? 's' : '')).join(' and ');
const CRATE = 5, crate = i => (i + 1) % 4 === 0 ? { door: 2, seat: 2 } : i % 2 ? { seat: 2 } : { door: 1, seat: 1 }; // one crate for every five new levels
const lift = () => D.wind >= 5 ? 2 : D.wind >= 3 ? 1 : 0; // tailwind: levels won in a row carry extra lives into the next one
const weekKey = d => { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dayKey(x); };
function charter() { // the week's Monday picks the task, so every player gets the same one
  const id = weekKey(new Date()), n = Math.round(Date.parse(id + 'T12:00Z') / 6048e5), k = n % 6; if (D.week.id !== id) D.week = { id, n: 0, got: 0 };
  const w = k === 5 ? { text: 'Fly 15 perfect flights', goal: 15, flights: 1 } : { text: 'Bring home 40 travelers in ' + ['yellow', 'red', 'blue', 'purple', 'green'][k], goal: 40, c: k };
  const left = Math.max(1, 7 - (new Date().getDay() + 6) % 7); return { ...w, left, prize: { door: 2, seat: 2 } };
}

/* ---------- Levels ---------- */
function unpack(r) {
  let id = 1;
  return {
    q: r.q.map(a => a.split(' ').map(x => { const m = /^(\d)(b?)(u?)(e\d+)?(?:t(\d))?$/.exec(x); return { id: id++, c: +m[1], w: m[2] ? 2 : 1, u: m[3] ? 1 : 0, l: m[4], d: +m[5] || 0 }; })),
    f: r.f.map(x => ({ t: x[0], cap: +x[1], route: [...x.slice(3)].map(Number) })), cat: r.cat || r.q.map(() => 0)
  };
}
const { miss } = V;
function dailyLevel(day) {
  const n = +day.replace(/-/g, ''), r = V.rng(n), w = new Date(day + 'T12:00').getDay();
  const mix = [{ car: 2, bags: .2 }, { umb: .3 }, { cats: 2 }, { bags: .3 }, { pairs: 2 }, { car: 1, clock: 1 }, { clock: 2, cats: 1 }][w];
  const p = { colors: 4, trips: 5, route: [3, 4], cap: [5, 6], queues: 4 + (w % 2), spare: 4, ...mix }; let best = null;
  for (let k = 0; k < 90; k++) { const l = V.make(p, r); if (!l) continue; const e = miss(l, r, .45); if (!best || e < best.e) best = { e, l }; if (e < .03) break; }
  return best.l;
}

/* Past level 40 the level number is the seed, so everyone gets the same level. A breather every 5, a peak every 10. */
const N = LEVELS.length, made = {};
function levelAt(n) {
  if (n < N) return unpack(LEVELS[n]); if (made[n]) return made[n];
  const r = V.rng(9000 + n * 131), i = n % 10, goal = [.7, .6, .5, .45, .32, .7, .55, .45, .38, .2][i];
  const mix = [{ umb: .25 }, { car: 1 }, { bags: .25, cats: 1 }, { pairs: 2 }, { car: 2, umb: .2 }, { cats: 2 }, { bags: .2, pairs: 1 }, { car: 1, cats: 1 }, { clock: 2, pairs: 1 }, { car: 2, clock: 1, bags: .15 }][(n * 7 + Math.floor(n / 10)) % 10];
  const p = { colors: i > 3 ? 5 : 4, trips: 4 + (i > 2) + (i > 7), route: [3, 4], cap: [5, 6], queues: 4 + (n % 2 || i > 7 ? 1 : 0), spare: 4, ...mix }; let best = null;
  for (let k = 0; k < 90; k++) { const l = V.make(p, r); if (!l) continue; const e = miss(l, r, goal); if (!best || e < best.e) best = { e, l }; if (e < .03) break; }
  return made[n] = best.l;
}

/* ---------- Nonstop ---------- */
/* One stop after another until a stop is lost. The seed decides the whole run, so a link is enough to give a friend the same travelers and planes.
   run: seed, k = stop, base = points before this stop, now = points so far, row = perfect flights in a row before this stop, home = travelers, goal = a friend's score, top = own best at the start */
const SITE = 'https://efegormus.github.io/chute-route/', NONSTOP = 5; // open after level 5
let run = null, dare = null;
const num = n => n.toLocaleString('en-US'), newSeed = () => 1 + Math.floor(Math.random() * 999999), times = n => Math.min(5, Math.max(1, n));
const readDare = () => { const m = /^#fly=(\d{1,6})-(\d{1,7})$/.exec(location.hash); if (m && +m[1]) dare = { seed: +m[1], goal: +m[2] }; return !!m; };
const startRun = (seed, goal) => { run = { seed, k: 0, base: 0, now: 0, row: 0, home: 0, goal: goal || 0, top: stat('run'), got: [] }; begin(0, 'run'); };
const again = () => day === 'run' ? startRun(run.seed, run.goal) : begin(no, day);
function runHud() { $('hName').innerHTML = num(run.now) + ' points<small>Stop ' + (run.k + 1) + (st && st.row > 1 ? ', next ×' + times(st.row + 1) : '') + (run.goal > run.now ? ', beat ' + num(run.goal) : '') + '</small>'; }
/* Points for one flight. Passing the friend's score or the own best is worth a cheer, once. */
function runScore(r) { const n = V.score(r.ev.trip, r.s.row), was = run.now; run.now += n; run.gain = n; run.cheer = run.goal && was <= run.goal && run.now > run.goal ? 'You passed ' + num(run.goal) + '!' : run.top && was <= run.top && run.now > run.top ? 'New personal best!' : ''; best('run', run.now); }

/* ---------- State ---------- */
let mode = 'title', no = 0, day = null, lv = null, st = null, hist = [], path = [], hinted = false, hint = null, losses = {}, busy = false, gen = 0, spd = 1;
let T = 0, theme = 0, scr = 0, cam = 1, isles = [], acts = new Map(), parts = [], toast = null, shown = 0, catGo = [], say = [], nextJump = 1, jid = 100, homeN = 0, undone = false;
const F = { x: 0, f: null, full: 0, dy: 0, door: 0, alt: 0, spin: .15, tilt: 0 }; // the plane on screen
let side = false; // phone on its side: the buttons move next to the board, so the board can be bigger
let W, HH, K = 1, dpr = 1, X0, X1, VH, Y = {}, cache = {};
const world = (n, d) => { theme = d === 'run' ? (run.seed + run.k) % 4 : d ? new Date(d + 'T12:00').getDay() % 4 : Math.floor(n / 10) % 4; A.useSet(theme > 1 ? 1 : 0); Sound.setChapter(theme); };

function resize() {
  W = Math.max(1, innerWidth); HH = Math.max(1, innerHeight); dpr = Math.min(2.5, devicePixelRatio || 1); K = Math.min(W / 400, HH / 760, 1.5); side = HH < 560 && W > HH * 1.3; if (side) K = Math.min(HH / 610, W / 900); VH = HH / K; X0 = 200 - W / 2 / K; X1 = 200 + W / 2 / K;
  cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr); document.documentElement.style.setProperty('--k', K); cache = {}; layout();
}
function layout() {
  const hb = side && mode === 'play' ? 2 : $('hud').hidden ? 58 : $('hud').getBoundingClientRect().bottom / K, tb = side && mode === 'play' ? VH : $('tools').hidden ? VH - 70 : $('tools').getBoundingClientRect().top / K, e = Math.max(0, VH - 760 - Math.max(0, hb - 58));
  Y.strip = hb + 6; Y.route = Y.strip + 66; Y.sea = Y.route + 236 + e * .3; Y.quay = Y.sea + 24; Y.bench = Y.quay + 72 + e * .06; Y.q = Y.bench + 60 + e * .06; Y.end = tb - 10; Y.slide = Math.max(90, Math.min(200, VH - Y.quay - 150));
  Y.gap = 54; if (lv) lv.q.forEach((q, i) => { Y.gap = Math.min(Y.gap, (Y.end - Y.q - (lv.cat[i] ? 46 : 0)) / Math.max(1, q.length - 1)); });
  Y.hz = Y.sea + Y.slide * .22; Y.isl = Math.min(Y.sea + Y.slide * .8, Y.quay + Y.slide - 38); // name signs stay above the gate
  if (mode === 'title') { const low = $('title').querySelector('p').getBoundingClientRect().top / K; Y.isl = low - 44; Y.hz = Y.isl - 62; Y.sea = Y.isl - 118; const h = $('title').querySelector('h1').getBoundingClientRect(), s = (Y.sea + 14 - h.bottom / K) / 161; F.px = 200; F.fit = Math.max(.5, Math.min(.92, s)); // the plane shrinks to fit under the logo
    if (s < .4) { F.px = X0 + (h.left + 60) / 2 / K; F.fit = .7; Y.sea = Math.max(Y.sea, 130); } } // no room at all: it flies beside the logo
  if (lv && st && !busy) place(0); // mid-flight the travelers settle by themselves when it ends
}
const qx = i => 200 + (i - (lv.q.length - 1) / 2) * Math.min(80, 372 / lv.q.length);

/* ---------- Time and tweens ---------- */
let tws = [];
const ease = { io: k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, out: k => 1 - (1 - k) ** 3, in: k => k * k, back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, lin: k => k, drop: k => 1 - (1 - k) ** 1.35 };
function tw(o, to, d, e, arc) {
  return new Promise(res => {
    tws = tws.filter(t => { if (t.o === o && Object.keys(to).some(k => k in t.to)) { t.res(); return false; } return true; });
    if (d <= 0) { Object.assign(o, to); return res(); }
    const from = {}; for (const k in to) from[k] = o[k]; tws.push({ o, to, from, t: 0, d, e: ease[e || 'io'], arc: arc || 0, res });
  });
}
const buzz = n => { if (!D.hap) return; const C = window.Capacitor, H = C && C.Plugins && C.Plugins.Haptics; if (H) H.impact({ style: n > 10 ? 'MEDIUM' : 'LIGHT' }); else if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
const wait = d => tw({ z: 0 }, { z: 1 }, d, 'lin');
function stepTw(dt) {
  const done = [];
  for (const t of tws) { t.t = Math.min(t.d, t.t + dt); const k = t.t / t.d, v = t.e(k); for (const p in t.to) t.o[p] = t.from[p] + (t.to[p] - t.from[p]) * v; if (t.arc) t.o.z = Math.sin(k * Math.PI) * t.arc; if (t.t >= t.d) done.push(t); }
  if (done.length) { tws = tws.filter(t => !done.includes(t)); for (const t of done) { if (t.arc) t.o.z = 0; t.res(); } }
}
const cx = { sky: 0 };
function camSet(v, d) { cx.v = cam; return tw(cx, { v }, d, 'io'); }

/* ---------- Travelers on screen ---------- */
const planePos = () => mode === 'title' ? { x: F.px || 200, y: Y.sea + Math.sin(T * 1.3) * 5, s: F.fit || .92 }
  : { x: 200 + F.x + cam * 34, y: Y.sea + F.dy - F.alt * 64 + (RM ? 0 : Math.sin(T * 1.9) * 3 * F.alt), s: 1 - F.alt * .38 };
function spot(p) {
  let i;
  if ((i = st.bench.indexOf(p)) >= 0) { let n = -V.weight(st.bench) / 2; for (let k = 0; k < i; k++) n += st.bench[k].w; const sp = Math.min(44, 350 / Math.max(1, V.weight(st.bench))); return { sp: 'quay', x: 200 + (n + p.w / 2) * sp - (p.w > 1 ? 9 : 0), y: Y.bench }; }
  if ((i = st.deck.indexOf(p)) >= 0) return { sp: 'plane', x: A.deckX(V.ferry(st), st.deck)[i] - (p.w > 1 ? 9 : 0), y: -35 };
  for (let q = 0; q < lv.q.length; q++) { const k = lv.q[q].indexOf(p); if (k >= st.heads[q]) return { sp: 'quay', x: qx(q) - (p.w > 1 ? 7 : 0), y: Y.q + (k - st.heads[q]) * Y.gap + (V.locked(st, q) ? 46 : 0), q, first: k === st.heads[q] }; }
  return null;
}
function place(d) {
  for (const q of lv.q) for (const p of q) {
    const a = acts.get(p.id), s = spot(p); if (!s) { a.sp = 'gone'; continue; }
    if (a.busy) continue;
    const pop = a.sp === 'gone' || a.sp === 'world';
    const rev = !p.u || a.seen || s.first && s.sp === 'quay' && !V.locked(st, s.q) || s.sp === 'plane' || st.bench.includes(p) ? 1 : 0;
    if (rev && a.rev < 1) { a.seen = 1; if (d) { Sound.play('open'); tw(a, { rev: 1 }, .4, 'out'); } else a.rev = 1; }
    if (d && a.sp === 'plane' && s.sp === 'quay') { const P = planePos(); a.x = P.x + a.x * P.s; a.y = P.y + a.y * P.s; a.sp = 'quay'; a.walk = 1; a.mood = ''; tw(a, { x: s.x, y: s.y }, .34, 'io', 44).then(() => a.walk = 0); continue; }
    if (d && !pop && a.sp === s.sp) { if (Math.abs(a.x - s.x) + Math.abs(a.y - s.y) > .5) { a.walk = 1; tw(a, { x: s.x, y: s.y }, d, 'io').then(() => a.walk = 0); } }
    else { tw(a, { x: s.x, y: s.y }, 0); a.sp = s.sp; a.walk = 0; a.z = 0; if (pop && d) { a.sc = 0; tw(a, { sc: 1 }, .3, 'back'); } }
    if (s.sp !== 'plane') a.mood = ''; // mood() sets the ones on board; clearing them here would repeat the warning on every tap
  }
  mood();
}
function mood() {
  if (!st || !V.ferry(st)) return; const b = V.sail(st.deck, V.ferry(st)).back;
  for (const p of st.deck) { const a = acts.get(p.id), m = b.includes(p) ? 'sad' : ''; if (m && a.mood !== 'sad') { a.note = .9; Sound.play('stuck'); if (!busy && (D.seen.off || 0) < 4) { D.seen.off = (D.seen.off || 0) + 1; if (V.ferry(st).route.includes(p.c) && D.ab === 'B' && !day && !D.seen.rule) { D.seen.miss = 1; setTimeout(rule, 0); } else tell(V.ferry(st).route.includes(p.c) ? 'Their way out is blocked! Tap them to step off.' : 'This plane skips their city. Tap them to step off.', 3.4); } } a.mood = m; a.ok = !b.includes(p); }
}

/* Playtest log: per level how often it was started, won, lost, undone, hinted, and for how many seconds. It stays on this device.
   Opening the game once at #playtest adds a button in Settings that copies it, so testers can send it to you. tools/playtest.mjs reads the reports. */
let since = null;
const note = (k, n) => { if (mode !== 'play') return; const id = day ? day === 'run' ? 'r' : 'd' : String(no + 1), r = D.log[id] = D.log[id] || {}; r[k] = (r[k] || 0) + (n ?? 1); };
const clockOut = () => { if (since !== null) note('t', Math.round(T - since)); since = null; };
/* A/B test (docs/EXPERIMENT.md): new playtesters are split at random. A reads the rule before the first level, B meets it at the first mistake. Everyone else plays A. */
if (location.hash === '#playtest') { if (!D.ab && D.open === 1 && !Object.keys(D.log).length) D.ab = Math.random() < .5 ? 'A' : 'B'; D.pt = true; save(); }
{ const d = today(); if (!D.days.includes(d)) { D.days.push(d); save(); } }

/* ---------- Flow ---------- */
function title() {
  clockOut(); broke(); gen++; mode = 'title'; tws = []; lv = st = null; world(D.open > 20 ? 20 : 0); theme = 0; cam = 1; busy = false; toast = null; parts = []; hint = null; say = []; showSay(); acts = new Map();
  Object.assign(F, { x: 0, dy: 0, door: 0, alt: 1, spin: 1, tilt: 0, trip: null, pos: null, at: -1, full: 5, f: { t: 'N', cap: 5, route: [0] } });
  [2, 0, 1, 3, 4].forEach((c, i) => acts.set(i, { p: { c, id: i + 2, w: 1 }, sp: 'plane', x: A.deckX(F.f, [1, 1, 1, 1, 1].map(() => ({ w: 1 })))[i], y: -35, z: 0, sc: 1, rev: 1, mood: i % 2 ? 'happy' : '' }));
  isles = []; for (let i = -2; i < 5; i++) isles.push({ c: (i + 8) % 5, x: scr + 210 + i * 250, n: 0 });
  $('tRun').hidden = D.open <= NONSTOP && !stat('run'); $('tRun').classList.toggle('new', !D.seen.nonstop); $('tRun').innerHTML = 'Nonstop' + (stat('run') ? '<small>Best ' + num(stat('run')) + '</small>' : ''); $('tDaily').classList.toggle('new', !D.daily[today()]); { let n = D.open - 1; for (let i = 0; i < D.open; i++) if (!D.stars[i]) { n = i; break; } if (D.cur && D.cur.v === LV) n = D.cur.n; $('tPlay').textContent = D.open > 1 || D.cur ? 'Play level ' + (n + 1) : 'Play'; const np = nextPlane(); $('tNext').textContent = D.open < 2 || !np ? 'Last in, first out. Drop everyone home.' : np.need - total() + (np.need - total() > 1 ? ' more stars' : ' more star') + ' for ' + np.name; } $('title').hidden = false; $('hud').hidden = $('tools').hidden = true; resize();
}
/* Walking away from a lost level ends the tailwind. Going back a few moves and winning keeps it. */
let lifted = 0;
function broke() { if (mode === 'play' && st && st.over === 'lose' && !day) { D.wind = 0; save(); } }
function begin(n, daily, cur) {
  clockOut(); broke();
  const replay = cur && cur.path;
  gen++; tws = []; mode = 'play'; no = n; day = daily || null; lv = daily === 'run' ? V.leg(run.seed, run.k) : daily ? made[daily] ||= dailyLevel(daily) : levelAt(n); lifted = daily ? 0 : cur ? cur.g || 0 : lift(); if (lifted) lv = { ...lv, f: lv.f.map((f, i) => i >= lv.f.length - lifted && f.cap < 7 ? { ...f, cap: f.cap + 1, x: 1 } : f) }; st = V.start(lv); if (daily === 'run') { st.row = run.row; run.now = run.base; } hist = []; path = []; hinted = !!(cur && cur.h); hint = null; busy = false; spd = 1; parts = []; isles = []; catGo = []; toast = null; hover = -1;
  world(n, daily); cam = 0; cx.v = 0; if (daily === 'run' && run.k && !replay && !RM) { cam = 1; camSet(0, .7); } acts = new Map();
  for (const q of lv.q) for (const p of q) acts.set(p.id, { p, x: 0, y: 0, z: 0, sc: 1, rev: p.u ? 0 : 1, sp: 'gone', walk: 0, mood: '', sh: 0 });
  if (replay) for (const m of replay) { if (!m || !(m.h || m.s || m.o || lv.q[m.q] || st.bench[m.b])) break; const r = V.play(st, m); if (r.why || r.s.over) break; hist.push(st); path.push(m); st = streakUp(r); if (daily === 'run' && r.ev.trip) { hist = []; runScore(r); } }
  $('title').hidden = true; $('hud').hidden = $('tools').hidden = false; if (daily === 'run') runHud(); else $('hName').innerHTML = daily ? 'Daily flight' : 'Level ' + (n + 1) + (n % 10 === 9 ? '<small>Very hard</small>' : (n < N ? HARD.includes(n) : n % 10 === 4 || n % 10 === 8) ? '<small>Hard</small>' : '');
  Object.assign(F, { f: V.ferry(st), x: X0 - 420, dy: 0, door: 0, alt: 0, spin: .15, tilt: 0, full: V.weight(st.deck), trip: null, pos: null, at: -1 }); shown = V.spare(st); homeN = st.home; undone = !!(cur && cur.x);
  layout(); place(0); tw(F, { x: 0 }, RM ? 0 : .7, 'out'); if (!replay || !replay.length) for (const a of acts.values()) if (a.sp === 'quay') { a.sc = 0; const d = .1 + (a.y - Y.q) / 900 + (a.x / 2600); wait(d).then(() => tw(a, { sc: 1 }, .32, 'back')); }
  since = T; if (!replay || !replay.length) note('s'); store(); say = replay && replay.length ? [] : intro(n, daily); showSay(); buttons();
}
/* A half-played story level and the daily are kept apart */
const keep = v => { if (day === 'run') { if (v || !st || st.over !== 'win') D.curR = v && { ...v, run: { ...run } }; } /* a won stop already saved the next one */ else if (day) D.curD = v; else D.cur = v; };
const store = () => { if (mode === 'play' && !day && !path.length && D.cur && D.cur.n !== no && D.cur.path.length) return save(); /* only looking: keep the other half-played level */ keep(mode === 'play' && !st.over ? { n: no, day, path, h: hinted, x: undone, g: lifted, v: LV } : null); save(); };
/* Each twist is explained once, with its picture, wherever the player first meets it (skipping ahead and the daily included) */
const LESSON = {
  bags: [5, 0, 'Whoa, big suitcase! Travelers with luggage take two seats.'],
  umb: [10, 1, 'You only see who’s under an umbrella when they reach the front of the line.'],
  cats: [14, 2, 'Shh, the cat’s asleep. Its tag says how many more planes have to leave before it wakes up.'],
  pairs: [20, 3, 'Travelers joined by a heart board together, once both are at the front. The one you tap goes in first.'],
  car: [25, 4, 'Meet the cargo plane! You board at the nose and jump from the tail. So here it’s first in, first out.'],
  clock: [30, 5, 'Tight connection! The clock shows how many flights that traveler has left. Get them home in time.']
};
const RULE = 'Someone’s way out was blocked. One rule: last in, first out! Whoever leaves first should board last.';
function rule() { if (D.ab !== 'B' || day || mode !== 'play' || st.over || !D.seen.miss || D.seen.rule) return; D.seen.rule = 1; say = [RULE]; showSay(); save(); }
function intro(n, daily) {
  const all = lv.q.flat(), has = { bags: all.some(p => p.w > 1), umb: all.some(p => p.u), cats: lv.cat.some(x => x), pairs: all.some(p => p.l), car: lv.f.some(f => f.t === 'C'), clock: all.some(p => p.d) }, out = daily ? [] : ({
    0: ['Hi, I’m Captain Gus! Look at the route at the top. We fly to Tokyo first, then Cairo.', 'One rule: last in, first out! So board the Cairo travelers first and keep the door free for Tokyo.'],
    1: ['If someone’s way out is blocked, they can’t jump. They fly back with us and cost you a life.', 'Boarded the wrong person? Tap them on the plane and they’ll step off.'],
    3: ['The small cards at the top are the next planes. Their routes differ, so think one flight ahead.'],
    6: ['The red button takes off before the plane is full. Every empty seat costs a life, though.'],
    20: ['Welcome to five new cities!']
  }[n] || []).slice();
  if (D.ab === 'B' && !daily) { if (n === 0) out.splice(0, 2, 'Hi, I’m Captain Gus! Tap a traveler to board. Get everyone home!'); if (n === 1) out.splice(0, 1); if (D.seen.miss && !D.seen.rule) { D.seen.rule = 1; out.unshift(RULE); } }
  for (const k in LESSON) { const [lvl, pic, text] = LESSON[k]; if (has[k] && !D.seen['t_' + k] && (D.open <= lvl + 1 || daily === 'run' && D.open <= lvl + 5)) { D.seen['t_' + k] = 1; out.push({ text, pic }); } }
  if (daily === 'run' && !D.seen.run) { D.seen.run = 1; if (D.open < 2) out.unshift('Hi, I’m Captain Gus! The route at the top shows which city comes first.', 'One rule: last in, first out! So board the last city first and keep the door free for the first one.'); out.push('Nonstop! We fly until a stop goes wrong. Undo works until takeoff, so check the badges before the plane is full.'); }
  if (!daily && !D.seen.help && (have('door') || have('seat'))) { D.seen.help = 1; out.push('You have helpers now, at the top right. Side door: for one flight everyone can jump, whatever the order. Extra seat: this plane gets one more seat.'); }
  if (lifted && !D.seen.wind) { D.seen.wind = 1; out.push('You have a tailwind! Three wins in a row give you an extra life, five give you two. It lasts until you leave a lost level.'); }
  return out;
}
function showSay() { $('say').hidden = !say.length; if (say.length) { $('live').textContent = $('sayT').textContent = say[0].text || say[0]; $('sayB').textContent = say.length > 1 ? 'Next' : 'Got it'; } else if (mode === 'play' && !st.over) { if (no === 0 && !day) guide(); else if (day === 'run') { if (!path.length) tell(run.k ? 'Stop ' + (run.k + 1) + '. Get all ' + acts.size + ' home.' : run.goal ? 'Same run as your friend. Beat ' + num(run.goal) + '!' : 'Get everyone home. Perfect flights in a row multiply your points.', 2.6); } else if (!hist.length) tell(lifted ? 'Tailwind: +' + lifted + (lifted > 1 ? ' lives. ' : ' life. ') + 'Get all ' + acts.size + ' home.' : 'Goal: get all ' + acts.size + ' travelers home in ' + lv.f.length + ' flights.', 3); $('live').textContent = (hist.length || !toast || no === 0 && !day ? '' : toast.s + ' ') + status(); } }
const nextSay = () => { say.shift(); Sound.play('tap'); showSay(); };
function guide() { const r = V.solve(st); hint = r && r[0] || null; }
function buttons() {
  const p = mode === 'play' && !busy && st && !st.over; document.body.classList.toggle('fly', mode === 'play' && busy); $('bUndo').disabled = !(mode === 'play' && st && hist.length && (busy ? st.over !== 'win' : !st.over)); $('bHint').disabled = !p; $('bHorn').disabled = !p; $('bHint').hidden = day === 'run';
  for (const k in HELP) { const b = $(k === 'door' ? 'bDoor' : 'bSeat'), n = have(k); b.hidden = !!day || !(D.seen.help || n); b.disabled = !p; b.classList.toggle('none', !n); b.querySelector('b').textContent = n; b.setAttribute('aria-label', (k === 'door' ? 'Side door' : 'Extra seat') + ', ' + n + ' left'); }
  $('bHorn').style.animation = p && (hint && hint.h || !V.moves(st).length) ? 'bob .7s ease-in-out infinite' : '';
}
function tell(s, d) { toast = { s, t: d || 2.2 }; $('live').textContent = s; }

function help(k) {
  if (mode !== 'play' || busy || st.over || day) return; if (say.length) return nextSay(); const m = k === 'door' ? { o: 1 } : { s: 1 };
  if (!have(k)) { Sound.play('no'); return tell('Crates and the weekly charter give you more of these.', 3); }
  const r = V.play(st, m); if (r.why) { Sound.play('no'); return tell(r.why === 'open' ? 'The side door is already open.' : 'This plane has no room for another seat.'); }
  D.items[k]--; hist.push(st); path.push(m); st = r.s; st.row = hist[hist.length - 1].row; hint = null; F.f = V.ferry(st); shown = V.spare(st); Sound.play('full'); buzz(14); place(.25); mood(); burst(200, Y.sea - 70, k === 'door' ? '#22B07A' : '#FFC425', 14);
  tell(k === 'door' ? 'Side door open! Everyone can jump on this flight.' : 'One more seat on this plane.', 2.6); store(); buttons();
}
function act(m) {
  if (mode !== 'play' || busy || st.over) return;
  if (say.length) return nextSay();
  if (no === 0 && !day && hint && JSON.stringify(hint) !== JSON.stringify(m) && !(m.q !== undefined && hint.q !== undefined && V.front(st, m.q)?.c === V.front(st, hint.q).c)) { Sound.play('no'); return tell('Tap the traveler the hand points to.'); }
  if (m.h && !st.deck.length && V.moves(st).length) { Sound.play('no'); return tell('The plane is empty. Board someone first.'); }
  if (m.h && V.moves(st).length && V.spare(st) < V.free(st)) { Sound.play('no'); return tell(st.f === lv.f.length - 1 ? 'This is the last plane. Everyone has to board.' : 'Too many empty seats. Someone would be left behind.'); }
  const r = V.play(st, m);
  if (r.why) {
    if (r.why === 'empty') return; Sound.play('no');
    const shake = p => { const a = p && acts.get(p.id); if (a) { a.sh = .35; } };
    if (r.why === 'cat') { catGo[m.q] = { sh: .35 }; const k = V.locked(st, m.q); tell(k === 1 ? 'The cat wakes up after this flight.' : 'The cat sleeps for ' + k + ' more flights.'); }
    else if (r.why === 'pair') { shake(V.front(st, m.q)); if (r.other >= 0) { shake(lv.q[r.other].find(x => x.l === V.front(st, m.q).l)); } tell('They board together. Both must be at the front.'); }
    else { shake(m.b !== undefined ? st.bench[m.b] : V.front(st, m.q)); tell('Not enough seats. You can take off now.'); }
    return;
  }
  hist.push(st); path.push(m); const old = st; st = streakUp(r); hint = null; buzz(8); if (day === 'run' && r.ev.trip) { hist = []; runScore(r); }
  if (st.over === 'win') award(); // before the last flight is shown, so closing the game mid-air cannot lose the win
  const ev = r.ev;
  if (ev.board) {
    const f = V.ferry(old), deck = old.deck.concat(ev.board), xs = A.deckX(f, deck); F.full = V.weight(deck);
    ev.board.forEach((p, i) => board(acts.get(p.id), xs[old.deck.length + i] - (p.w > 1 ? 9 : 0), f, i * .12, old.deck.length + i));
    const names = ev.board.map(p => A.STOPS[p.c].name).join(', '); $('live').textContent = 'Boarded: ' + names;
  } else Sound.play('tap');
  if (ev.trip) trip(ev, old); else { place(.22); if (no === 0 && !day) guide(); if (!V.moves(st).length) stranded(); }
  store(); buttons();
}
/* Perfect flights in a row, carried on the state so undo and resume keep it right */
function streakUp(r) { const c = r.ev.trip, s = r.s; if (c) { s.row = !c.back.length && (V.perfect(c) || s.over === 'win') ? (s.row || 0) + 1 : 0; best('row', s.row); } return s; }
/* No one can board: either leave with empty seats, or that would already lose the level */
const stranded = () => tell(V.spare(st) < V.free(st) ? day === 'run' && !hist.length ? 'Nobody can board. Taking off ends the run.' : 'Nobody can board, and leaving now loses. Undo a move.' : 'Nobody else can board. Take off now.', 3.2);
/* For screen readers: where things stand and who is at the front of each line */
const status = () => st.home + ' of ' + acts.size + ' home. Next route: ' + V.ferry(st).route.map(c => A.STOPS[c].name).join(', ') + '. Front of each line: ' + lv.q.map((q, i) => V.locked(st, i) ? 'sleeping cat' : V.front(st, i) ? A.STOPS[V.front(st, i).c].name : 'empty').join(', ') + '.';
async function board(a, x, f, delay, n) {
  const my = gen; a.busy = 1; a.mood = ''; if (delay) await wait(delay); if (my !== gen) return;
  a.seen = 1; if (a.rev < 1) tw(a, { rev: 1 }, .2, 'out'); a.walk = 1; Sound.play('board', n);
  const gx = f.t === 'C' ? 338 : 64; await tw(a, { x: gx, y: Y.quay + 10 }, .2, 'io', 16); if (my !== gen) return;
  const P = planePos(), dx = f.t === 'C' ? 134 : -136; await tw(a, { x: P.x + dx * P.s, y: P.y - 35 * P.s }, .16, 'out', 16); if (my !== gen) return;
  a.sp = 'plane'; a.x = dx; a.y = -35; await tw(a, { x }, .1 + Math.abs(dx - x) / 1500, 'out'); if (my !== gen) return;
  a.walk = 0; a.busy = 0; a.sq = 1; tw(a, { sq: 0 }, .25, 'out'); mood();
}

/* One flight: take off, fly the route, drop everyone whose way is clear, bring the rest back. */
async function trip(ev, old) {
  const my = gen, ok = () => my === gen, t = ev.trip, f = t.f, D0 = 300; busy = true; buttons(); spd = 1;
  const cats = lv.q.map((q, i) => V.locked(old, i));
  await wait(ev.board ? .55 + (ev.board.length - 1) * .12 : [...acts.values()].some(a => a.busy) ? .55 : .1); if (!ok()) return;
  for (const p of t.back) acts.get(p.id).mood = 'sad';
  F.door = 1; Sound.play('takeoff'); tw(F, { spin: 1 }, .3); if (V.perfect(t)) Sound.play('full');
  await wait(.3); if (!ok()) return;
  isles = t.stops.map((s, i) => ({ c: s.c, x: scr + 176 + D0 * (i + 1), n: 0 })); F.trip = t; F.at = -1;
  tw(F, { tilt: -.1 }, .25).then(() => ok() && tw(F, { tilt: 0 }, .5)); tw(F, { alt: 1 }, .75, 'io'); camSet(1, .7);
  if (!D.fast && (D.seen.fast || 0) < 3) { D.seen.fast = (D.seen.fast || 0) + 1; tell('Tap anywhere to speed up.', 2.4); }
  let combo = 0; const base = scr, pos = { v: scr }; F.pos = pos;
  for (let i = 0; i < t.stops.length; i++) {
    const s = t.stops[i], stuck = t.back.filter(p => p.c === s.c), stop = s.off.length || stuck.length;
    await tw(pos, { v: base + D0 * (i + 1) }, i ? stop ? .6 : .42 : .85, 'io'); if (!ok()) return; F.at = i;
    if (!stop) continue; F.door = 0;
    s.off.forEach((p, k) => { const n = combo++; wait(k * .15).then(() => ok() && jump(acts.get(p.id), isles[i], n)); });
    if (s.off.length) await wait(.36 + s.off.length * .15); if (!ok()) return;
    if (stuck.length) { for (const p of stuck) { const a = acts.get(p.id); a.sh = .5; a.note = 1; } Sound.play('stuck'); await wait(.45); if (!ok()) return; }
    F.door = 1;
  }
  F.at = 9; const last = st.over === 'win', n = st.row || 0;
  await wait(last ? .75 : combo ? .45 : .05); if (!ok()) return;
  if (day === 'run') runHud();
  if (!t.back.length && (n || last)) { tell(day === 'run' ? run.cheer || '+' + num(run.gain) + (times(n) > 1 ? ', perfect ×' + times(n) + '!' : ' points') : last ? 'Everyone made it!' : n > 1 ? n + ' perfect flights in a row!' : 'Perfect flight!', 1.3); Sound.play('combo', n); for (let i = 0; i < Math.min(3, n); i++) wait(i * .12).then(() => ok() && confetti()); for (const a of acts.values()) if (a.sp === 'world') a.hop = 1; }
  if (t.back.length && day === 'run' && run.gain) tell(run.cheer || '+' + num(run.gain) + ' points', 1.3);
  if (t.back.length && !day) D.seen.miss = 1;
  if (t.back.length) { // land and let the stuck ones off at the lounge
    tw(pos, { v: pos.v + 460 }, .8, 'io'); tw(F, { alt: 0 }, .75, 'io').then(() => ok() && dust()); await camSet(0, .78); if (!ok()) return; F.door = 0; F.spin = .15;
    for (const p of t.back) { const a = acts.get(p.id), P = planePos(), s = spot(p); a.x = P.x + a.x * P.s; a.y = P.y + a.y * P.s; a.sp = 'quay'; a.busy = 1; Sound.play('undo'); tw(a, { x: s.x, y: s.y }, .36, 'io', 46).then(() => { a.busy = 0; a.sq = 1; tw(a, { sq: 0 }, .3, 'out'); }); await wait(.13); if (!ok()) return; }
    await wait(.2); if (!ok()) return; F.door = 1; F.spin = 1;
  }
  const lost = Math.max(0, shown) - Math.max(0, V.spare(st)); if (!last) { if (lost > 0) loseLives(lost); shown = V.spare(st); } /* after a win no seats are left, which is not "no lives left" */ F.trip = null;
  if (!last) {
    camSet(0, .5); await tw(F, { x: X1 + 60 }, .5, 'in'); if (!ok()) return;
    for (const a of acts.values()) if (a.sp === 'world') a.sp = 'gone'; isles = [];
    if (V.ferry(st) && !st.over) {
      Object.assign(F, { f: V.ferry(st), x: X0 - 420, full: 0, door: 0, alt: 0, spin: .15, tilt: 0 });
      cats.forEach((c, i) => { if (c && !V.locked(st, i)) { catGo[i] = { x: 0, up: 1 }; Sound.play('meow'); wait(.35).then(() => ok() && tw(catGo[i], { x: 1 }, .8, 'in')).then(() => ok() && (catGo[i] = null)); } });
      wait(.15).then(() => ok() && place(.3)); await tw(F, { x: 0 }, .55, 'out'); if (!ok()) return;
    }
  }
  F.pos = null; busy = false; spd = 1; homeN = st.home; buttons();
  if (st.over) finish(); else { if (no === 0 && !day) guide(); rule(); }
  if (!st.over) { $('live').textContent = status(); if (!V.moves(st).length) stranded(); }
}
/* Out of the door, chute open, down to the island */
async function jump(a, isle, n) {
  if (!a) return; const my = gen; a.mood = 'happy'; a.walk = 1; const out = F.trip && F.trip.f.o ? a.x : -140; if (out === -140) await tw(a, { x: -136 }, .12, 'in'); if (my !== gen) return; // through the side door they jump right from their seat
  const P = planePos(), k = isle.n++; a.x = P.x + out * P.s + scr; a.y = P.y - 35 * P.s; a.sp = 'world'; a.walk = 0; a.ch = 0; a.sc = P.s; Sound.play('off', n);
  wait(.1).then(() => my === gen && tw(a, { ch: 1 }, .25, 'back')); const x = isle.x - 52 + (k % 6) * 21;
  await tw(a, { x, y: Y.isl + 2 - (k % 2) * 5, sc: .72 }, RM ? .4 : 1.05, 'drop'); if (my !== gen) return;
  homeN++; a.sq = 1; tw(a, { sq: 0 }, .3, 'out'); tw(a, { ch: 0 }, .22, 'in'); Sound.play('land', n); burst(x - scr, a.y - 24, A.STOPS[a.p.c].c, 7);
}
function loseLives(n) { const s = Math.max(0, shown); for (let i = 0; i < n; i++) { const p = lifeAt(s - 1 - i); parts.push({ k: 'life', x: p.x, y: p.y, vx: -30 + Math.random() * 60, vy: -210, g: 560, t: 0, d: 1, r: 0 }); } Sound.play('lose1'); }
/* Rewinds k moves. Cuts a flight short if one is playing. */
function rewind(k) {
  if (mode !== 'play' || !hist.length || k < 1 || st.over === 'win') return; const o = st, cut = !!(busy || F.trip); gen++;
  note('u'); if (since === null) since = T; while (k-- && hist.length) { st = hist.pop(); const m = path.pop(); if (m.s) give('seat', 1); if (m.o) give('door', 1); } // an undone helper goes back in the box
  const old = tws; tws = []; for (const t of old) t.res(); hint = null; say = []; $('say').hidden = true; toast = null; catGo = []; isles = []; busy = false; spd = 1; cam = 0; cx.v = 0;
  for (const a of acts.values()) Object.assign(a, { busy: 0, sc: 1, sq: 0, walk: 0, z: 0, hop: 0, sh: 0, note: 0, ch: 0 });
  Object.assign(F, { f: V.ferry(st), full: V.weight(st.deck), door: 0, dy: 0, x: 0, trip: null, pos: null, at: -1, alt: 0, spin: .15, tilt: 0 }); shown = V.spare(st); homeN = st.home; undone = true; Sound.play('undo');
  if (cut || o.f !== st.f) { F.x = -30; tw(F, { x: 0 }, .3, 'out'); } place(.2); store(); buttons(); if (no === 0 && !day) guide(); rule();
}
const undo = () => rewind(1); // a win is final, rewind refuses it
/* Tap someone on board: they and everyone who boarded after them go back where they came from */
function unboard(p) {
  if (busy || !st.deck.includes(p)) return; let k = 0, i = hist.length, n = st.deck.length; while (i > 0 && hist[i - 1].f === st.f) { k++; i--; if (!hist[i].deck.includes(p)) break; }
  D.seen.off = 9; rewind(k); if (n - st.deck.length > (p.l ? 2 : 1)) tell('Everyone behind them stepped off too.');
}
/* How many moves back was the level still winnable? */
function rescue() { let k = 0; for (let i = hist.length - 1; i >= 0; i--) { k++; if (V.solve(hist[i], { nodes: 60000 })) break; } return k; }
function askHint() {
  if (day === 'run' || busy || mode !== 'play' || st.over) return; if (say.length) return nextSay();
  const r = V.solve(st, { nodes: 220000 }); Sound.play('tap');
  if (r === null) { const k = rescue(); return tell('No way to win from here. Undo ' + k + (k > 1 ? ' moves.' : ' move.'), 3.5); } if (!r) return tell('No hint found from here. Undo a few moves.', 3);
  note('h'); const free = no === 0 && !day, first = !hinted && !free; hinted = hinted || !free; hint = r[0]; store(); buttons(); // the tutorial points anyway, so a hint there costs nothing
  if (hint.h) tell('Take off now.'); else if (first) tell('With a hint, this level gives two stars at most.', 3); $('live').textContent = hintText() + (first && !hint.h ? ' With a hint, this level gives two stars at most.' : '');
}
const hintText = () => hint.h ? 'Hint: take off now.' : hint.b !== undefined ? 'Hint: board the ' + A.STOPS[st.bench[hint.b].c].name + ' traveler from the lounge.' : 'Hint: board line ' + (hint.q + 1) + ', ' + A.STOPS[V.front(st, hint.q).c].name + '.';
let stamps = [], gain = null, lastPath = [], won = 0;
const lossKey = () => day || no;
/* Settles a win: stars, stamps, missions. Cats and cargo flights are counted from the final path, so undoing and repeating a flight cannot count twice */
function award() {
  if (day === 'run') return runWin();
  const sp = V.spare(V.start(lv)), all = lv.q.flat(); let n = st.waste === 0 ? 3 : st.waste <= Math.ceil(sp / 2) ? 2 : 1; if (hinted) n = Math.min(2, n); won = n; lastPath = path.slice();
  gain = { stars: Math.max(0, n - ((day ? D.daily[day] : D.stars[no]) || 0)), t0: total(), done: [] }; bump('home', all.length); bump('clock', all.filter(p => p.d).length); if (!undone && !day && no > 4) bump('clean');
  bump('cats', lv.cat.filter(k => k && k < st.f).length); let s = V.start(lv); for (const m of path) { const r = V.play(s, m), t = r.ev.trip; s = r.s; if (t && t.f.t === 'C' && !t.back.length && (V.perfect(t) || s.over === 'win')) bump('cargo'); }
  const first = day && !D.daily[day]; if (day) { D.daily[day] = Math.max(D.daily[day] || 0, n); best('streak', streak()); } else { D.stars[no] = Math.max(D.stars[no] || 0, n); D.open = Math.max(D.open, no + 2); } delete losses[lossKey()];
  if (!day) D.wind++;
  gain.open = []; if (!day) { if (Object.keys(D.stars).length && D.open > NONSTOP && !D.seen.nonOpen) { D.seen.nonOpen = 1; if (no === NONSTOP - 1) gain.open.push('New on the title screen: Nonstop, a run for points'); } } if (!day) while (Object.keys(D.stars).length >= (D.crates + 1) * CRATE) { const o = crate(D.crates++); for (const k in o) give(k, o[k]); gain.open.push('Crate opened: ' + gifts(o)); }
  if (first) { give('door', 1); gain.open.push('Daily gift: ' + gifts({ door: 1 })); }
  tally(all);
}
/* What every win counts towards, whatever the mode: weekly charter, passport stamps, missions */
function tally(all) {
  { const w = charter(); let perfect = 0, s = V.start(lv); for (const m of path) { const r = V.play(s, m), t = r.ev.trip; s = r.s; if (t && !t.back.length && (V.perfect(t) || s.over === 'win')) perfect++; } D.week.n += w.flights ? perfect : all.filter(p => p.c === w.c).length; if (!D.week.got && D.week.n >= w.goal) { D.week.got = 1; for (const k in w.prize) give(k, w.prize[k]); gain.open.push('Weekly charter done: ' + gifts(w.prize)); } }
  stamps = []; for (const p of all) { const c = A.STOPS[p.c].id, t0 = tier(c); D.city[c] = (D.city[c] || 0) + 1; if (tier(c) > t0) stamps.push(c); }
  for (const m of MISSIONS) if (!D.done[m.id] && m.val() >= m.goal) { D.done[m.id] = 1; gain.done.push(m); }
}
/* A finished stop: bank the points and set up the next one before the last flight is even shown */
function runWin() {
  const all = lv.q.flat(); gain = { stars: 0, t0: total(), done: [], open: [] }; bump('home', all.length); bump('clock', all.filter(p => p.d).length); tally(all);
  for (const c of stamps) run.got.push('New ' + TIER[tier(c)] + ' stamp: ' + A.CITIES[c].name); for (const m of gain.done) run.got.push('Mission done: ' + m.name + ', +3 stars'); run.got.push(...gain.open);
  run.done = run.home + all.length; D.curR = { n: 0, day, path: [], v: LV, run: { ...run, k: run.k + 1, base: run.now, row: st.row, home: run.done } };
}
function runCard() {
  const A1 = $('eA'), B = $('eB'), C = $('eC'), beat = run.goal && run.now > run.goal, rec = run.now > run.top, home = run.home + st.home, m = MISSIONS.find(m => m.id === 'haul'), rows = run.got.slice(0, 4).map(t => `<li>${STAR}<span>${t}</span></li>`);
  if (!D.done.haul && stat('run') >= m.goal) { D.done.haul = 1; save(); rows.unshift(`<li>${STAR}<span>Mission done: ${m.name}, +3 stars</span></li>`); }
  $('eStars').innerHTML = `<b class="score">${num(run.now)}</b>`; $('eT').textContent = beat ? 'You beat ' + num(run.goal) + '!' : rec && run.top ? 'New best!' : 'End of the run';
  const short = (a, b) => num(a) + (a > 1 ? ' points' : ' point') + ' short of ' + b; $('eP').textContent = run.k + (run.k === 1 ? ' stop' : ' stops') + ' cleared, ' + home + (home === 1 ? ' traveler' : ' travelers') + ' home. ' + (run.goal && !beat ? short(run.goal + 1 - run.now, 'beating your friend.') : !rec && run.top ? short(run.top + 1 - run.now, 'a new best.') : rec && run.top ? 'Your old best was ' + num(run.top) + '.' : '');
  $('eGain').innerHTML = rows.join(''); $('eGain').hidden = !rows.length; $('eS').hidden = !run.now; $('eS').textContent = beat ? 'Send it back' : 'Challenge a friend';
  A1.textContent = run.goal && !beat ? 'Try again' : 'New run'; A1.onclick = () => { shut(); run.goal && !beat ? again() : startRun(newSeed()); }; B.textContent = run.goal && !beat ? 'New run' : 'Same run'; B.onclick = () => { shut(); run.goal && !beat ? startRun(newSeed()) : startRun(run.seed, beat ? run.goal : 0); }; C.textContent = 'Home'; C.onclick = () => { shut(); title(); };
  if (rec || beat) { Sound.play('win'); for (let i = 0; i < 4; i++) wait(i * .2).then(confetti); } ended = true; $('end').showModal(); A1.focus();
}
const dareText = () => 'I scored ' + num(run.now) + ' nonstop in Chute Route. You get the same travelers and the same planes. Can you beat me?\n' + SITE + '#fly=' + run.seed + '-' + run.now;
function openRun() {
  Sound.play('tap'); const c = D.curR, on = c && c.v === LV, d = dare, top = stat('run'); D.seen.nonstop = 1; save();
  $('rT').textContent = d ? 'You’re challenged!' : 'Nonstop'; $('rP').textContent = d ? 'A friend scored ' + num(d.goal) + '. You get the same travelers and the same planes. Can you beat it?' : 'Stop after stop, until one goes wrong. How far can you get?';
  $('rBest').textContent = top ? 'Your best: ' + num(top) : 'No score yet'; $('rGo').textContent = d ? 'Accept' : on ? 'Continue at stop ' + (c.run.k + 1) : 'Take off'; $('rNew').hidden = d || !on;
  $('rGo').onclick = () => { shut(); Sound.play('takeoff'); if (d) { dare = null; return startRun(d.seed, d.goal); } if (on) { run = c.run; run.now = run.base; begin(0, 'run', c); } else startRun(newSeed()); };
  $('rNew').onclick = () => { shut(); Sound.play('takeoff'); startRun(newSeed()); }; $('run').showModal(); $('rGo').focus();
}
$('tRun').onclick = openRun; $('run').addEventListener('close', () => { if (dare && mode === 'title') { dare = null; } });
function finish() {
  if (day === 'run') {
    const my = gen, win = st.over === 'win'; note(win ? 'w' : 'l'); clockOut(); if (!win) { D.curR = null; Sound.play('lose'); } save();
    return void setTimeout(() => { if (my !== gen) return; if (!win) return runCard(); Object.assign(run, { k: run.k + 1, base: run.now, row: st.row, home: run.done }); begin(0, 'run'); }, win ? 650 : 700);
  }
  const win = st.over === 'win', my = gen; note(win ? 'w' : 'l'); clockOut(); save(); if (win) { Sound.play('win'); for (let i = 0; i < 5; i++) setTimeout(() => my === gen && confetti(), i * 220); } else { losses[lossKey()] = (losses[lossKey()] || 0) + 1; Sound.play('lose'); }
  setTimeout(() => my === gen && endCard(win, win ? won : 0), win ? 950 : 500);
}
/* Days played in a row. One missed day in seven is forgiven: a streak should reward coming back, not punish a busy day. */
function streak() { let n = 0, since = 7; const d = new Date(), back = () => d.setDate(d.getDate() - 1), on = () => D.daily[dayKey(d)]; if (!on()) back(); for (;;) { if (on()) { n++; since++; back(); continue; } if (since < 7) return n; back(); if (!on()) return n; since = 0; } }
function endCard(win, n) {
  const back = lv.q.flat().length - st.home, A1 = $('eA'), B = $('eB'), C = $('eC'), skin = win && A.SKINS.find((s, i) => i && s.need <= total() && !D.seen['f' + i]);
  if (win) {
    $('eStars').innerHTML = [1, 2, 3].map(i => STAR.replace('<svg', '<svg class="' + (n >= i ? 'on' : '') + '"')).join(''); for (let i = 0; i < n; i++) setTimeout(() => Sound.play('star', i), 150 + i * 180);
    $('eT').textContent = n === 3 ? 'Perfect!' : st.waste && n === 1 ? 'Just made it!' : 'Everyone’s home';
    let s = st.waste === 0 ? hinted ? 'Nobody flew back. Win without hints for three stars.' : 'Nobody had to fly back.' : st.waste + (st.waste > 1 ? ' seats' : ' seat') + ' wasted. Waste none for three stars.';
    if (stamps.length) s = 'New ' + TIER[tier(stamps[0])] + ' passport stamp: ' + A.CITIES[stamps[0]].name + '!' + (stamps.length > 1 ? ' And ' + (stamps.length - 1) + ' more.' : '');
    if (skin) { D.seen['f' + A.SKINS.indexOf(skin)] = 1; save(); s = 'New plane unlocked: ' + skin.name + '! Pick it in the hangar.'; }
    if (day) { const k = streak(); s += k > 1 ? ' That’s ' + k + ' days in a row.' : day === today() ? ' Come back tomorrow for a new one.' : ' Today’s flight is ready too.'; } if (!day && no === N - 1) s = 'You finished the world tour, Captain! From here the flights never end.';
    $('eP').textContent = s; const more = !day, np = nextPlane(), rows = [];
    rows.push(gain.stars ? `<li>${STAR}<span>+${gain.stars} ${gain.stars > 1 ? 'stars' : 'star'}</span></li>` : `<li class="dim">${STAR}<span>No new stars. Your best stays.</span></li>`);
    for (const m of gain.done) rows.push(`<li>${STAR}<span>Mission done: ${m.name}, +3 stars</span></li>`);
    for (const t of gain.open) rows.push(`<li>${BOX}<span>${t}</span></li>`);
    { const w = charter(), c = Object.keys(D.stars).length % CRATE, cell = (name, v, max) => `<div><b>${name}</b><small>${v}</small><i><u style="width:${Math.min(100, max * 100)}%"></u></i></div>`; if (!day) rows.push('<li class="chips">' + cell('Tailwind', D.wind >= 5 ? '+2 lives' : D.wind >= 3 ? '+1 life' : D.wind + ' of 3 wins', D.wind / (D.wind < 3 ? 3 : 5)) + cell('Next crate', c + ' of ' + CRATE + ' levels', c / CRATE) + cell('This week', D.week.got ? 'Done' : D.week.n + ' of ' + w.goal, D.week.got ? 1 : D.week.n / w.goal) + '</li>'); }
    if (np) { const from = Math.max(0, ...A.SKINS.filter(k => k.need < np.need).map(k => k.need)), pc = v => Math.max(0, Math.min(100, (v - from) / (np.need - from) * 100)); rows.push(`<li class="np"><canvas width="240" height="130"></canvas><span>${np.need - total()} more ${np.need - total() > 1 ? 'stars' : 'star'} for ${np.name}<i><u style="width:${pc(gain.t0)}%" data-w="${pc(total())}"></u></i></span></li>`); }
    $('eGain').innerHTML = rows.join(''); $('eGain').hidden = false; const pc = $('eGain').querySelector('canvas'); if (pc) { const x = pc.getContext('2d'); x.scale(.6, .6); x.translate(200, 190); A.plane(x, { t: 'N', cap: 5 }, np, A.THEMES[0], 1, { full: 0 }); } const u = $('eGain').querySelector('.np u'); if (u) setTimeout(() => u.style.width = u.dataset.w + '%', 500);
    $('eS').hidden = !day; $('eS').textContent = 'Copy my result'; A1.textContent = more ? 'Next level' : 'Home'; A1.onclick = () => { shut(); more ? begin(no + 1) : title(); };
    B.textContent = 'Play again'; B.onclick = () => { shut(); begin(no, day); }; C.textContent = skin ? 'Hangar' : stamps.length ? 'Passport' : 'Levels'; C.onclick = () => { const s = stamps.length; shut(); title(); skin ? openFleet() : s ? openPass() : openMap(); };
  } else {
    $('eGain').hidden = $('eS').hidden = true; $('eStars').innerHTML = '<canvas width="240" height="240"></canvas>'; const c = $('eStars').firstChild.getContext('2d'); c.translate(125, 214); c.scale(3, 3); A.gull(c, 1); const early = st.f < lv.f.length;
    $('eT').textContent = st.late ? 'Missed connection' : early ? 'Not enough seats' : 'Left behind'; const who = back + (back > 1 ? ' travelers' : ' traveler'), k = rescue();
    $('eP').textContent = (st.late ? 'A traveler with a clock ran out of flights.' : early ? 'The seats left can’t fit the ' + who + ' still waiting.' : who + ' missed the last plane.') + (k > 1 ? ' It went wrong ' + k + ' moves ago.' : '') + (!day && D.wind > 1 ? ' Go back and win to keep your ' + D.wind + '-win tailwind.' : '');
    A1.textContent = k > 1 ? 'Go back to that move' : 'Undo'; A1.onclick = () => { shut(); rewind(k); }; B.textContent = 'Restart'; B.onclick = () => { shut(); begin(no, day); };
    const skip = !day && losses[no] >= 3; C.textContent = skip ? 'Skip level' : 'Levels'; C.onclick = () => { shut(); if (skip) { D.open = Math.max(D.open, no + 2); save(); begin(no + 1); } else { title(); openMap(); } };
  }
  ended = true; $('end').showModal(); A1.focus();
}
const copy = async (txt, box) => { try { await navigator.clipboard.writeText(txt); return true; } catch (e) { const a = document.createElement('textarea'); a.value = txt; box.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; } };
$('sRep').onclick = async () => { const ok = await copy('CHUTE1 ' + JSON.stringify({ ab: D.ab, days: D.days, open: D.open, log: D.log }), $('set')); $('sRep').textContent = ok ? 'Copied. Send it to the developer.' : 'Copying is blocked here'; setTimeout(() => $('sRep').textContent = 'Copy play report', 2600); };
/* Spoiler-free daily result to paste anywhere: one square per flight */
$('eS').onclick = async () => {
  if (day === 'run') { const t = dareText(), was = $('eS').textContent; if (navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } const ok = await copy(t, $('end')); $('eS').textContent = ok ? 'Copied. Send it to a friend!' : 'Copying is blocked here'; return void setTimeout(() => { if (day === 'run') $('eS').textContent = was; }, 2200); }
  let s = V.start(lv), t = ''; for (const m of lastPath) { const r = V.play(s, m); s = r.s; if (r.ev && r.ev.trip) t += r.ev.trip.back.length ? '🟨' : '🟩'; } const n = D.daily[day] || 0, txt = 'Chute Route, daily flight ' + day + '\n' + t + ' ' + '★'.repeat(n) + '☆'.repeat(3 - n); let ok = false;
  ok = await copy(txt, $('end'));
  $('eS').textContent = ok ? 'Copied. Paste it anywhere!' : 'Copying is blocked here'; setTimeout(() => $('eS').textContent = 'Copy my result', 2200);
};
let ended = false; $('end').addEventListener('cancel', e => e.preventDefault()); $('end').addEventListener('close', () => { if (ended) $('end').showModal(); }); // Esc must not strand the player without the end card
const shut = () => { ended = false; for (const d of document.querySelectorAll('dialog[open]')) d.close(); };

/* ---------- World tour, hangar, passport, settings ---------- */
const postcards = {};
function postcard(i) { if (postcards[i]) return postcards[i]; const c = document.createElement('canvas'), t = A.THEMES[i], set = i > 1 ? 5 : 0; c.width = 1350; c.height = 300; const x = c.getContext('2d'); x.scale(1.5, 1.5); x.fillStyle = A.grad(x, 0, 150, t.sky); x.fillRect(0, 0, 900, 200); x.fillStyle = A.grad(x, 130, 200, [t.sea[0], t.sea[1]]); x.fillRect(0, 132, 900, 70); for (let k = 0; k < 5; k++) { x.save(); x.translate(90 + k * 180, 166); x.scale(.86, .86); A.island(x, set + k, t, 1); x.restore(); } return postcards[i] = c.toDataURL('image/jpeg', .88); }
/* An offer card: says what you get, that playing earns it for free, and what the store charges */
const offer = (k, name, text) => Shop.own[k] ? '' : `<section class="offer"><div><b>${name}</b><p>${text}</p></div>${Shop.on ? `<button data-buy="${k}" ${Shop.price[k] ? '' : 'disabled'}>${Shop.price[k] || 'Loading'}</button>` : '<small>In the phone app</small>'}</section>`;
Shop.onchange = () => { if ($('map').open) openMap(); if ($('fleet').open) openFleet(); $('sBack').hidden = !Shop.on; };
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return; const k = b.dataset.buy, p = b.parentNode.querySelector('p'); b.disabled = true; b.textContent = 'One moment'; const how = await Shop.buy(k);
  if (how === 'ok') { Sound.play('win'); return; } b.disabled = false; b.textContent = Shop.price[k]; p.textContent = { cancel: 'No problem, nothing was charged.', pending: 'Payment is pending. It unlocks as soon as it clears.', fail: 'That didn’t work and nothing was unlocked. Please try again.' }[how];
});
$('sBack').onclick = async () => { $('sBack').disabled = true; $('sBack').textContent = 'Checking the store'; const ok = await Shop.restore(); $('sBack').textContent = !ok ? 'Couldn’t reach the store' : Shop.own.levels || Shop.own.planes ? 'Purchases restored' : 'No purchases found'; setTimeout(() => { $('sBack').disabled = false; $('sBack').textContent = 'Restore purchases'; }, 2600); };
function openMap() {
  $('mStars').innerHTML = total() + ' ' + STAR; const top = Shop.own.levels ? Math.max(N, D.open) : D.open, pages = Math.max(4, Math.ceil(Math.max(top, 1) / 10));
  $('mList').innerHTML = offer('levels', 'Skip ahead', 'Open all ' + N + ' levels now. Playing opens them for free, too.') + Array.from({ length: pages }, (_, c) => [A.THEMES[c % 4], c]).map(([t, c]) => `<section class="chap" style="background-color:${t.sea[1]};background-image:url(${postcard(c % 4)})"><h3>${c < 4 ? t.name : 'Endless Skies ' + (c - 3)}</h3><p>${CHAP[c] || 'Flights without end, every twist mixed in.'}</p><ol>${Array.from({ length: 10 }, (_, i) => { const n = c * 10 + i, s = D.stars[n] || 0; return `<li><button class="lv${i === 9 ? ' hard' : ''}${n === D.open - 1 && !s ? ' now' : ''}" data-n="${n}" ${n < top ? '' : 'disabled'} aria-label="Level ${n + 1}${s ? ', ' + s + ' stars' : n < top ? '' : ', locked'}">${n + 1}${s ? '<span>' + STAR.repeat(s) + '</span>' : TWISTS.some(t => t[2] === n) ? '<span class="nw">New</span>' : ''}</button></li>`; }).join('')}</ol></section>`).join('');
  if (!$('map').open) $('map').showModal(); const b = $('mList').querySelector('.now'); if (b) b.scrollIntoView({ block: 'center' });
}
$('mList').onclick = e => { const b = e.target.closest('.lv'); if (b) { Sound.play('tap'); shut(); begin(+b.dataset.n); } };
function openFleet() {
  const s = total(); $('fStars').innerHTML = s + ' ' + STAR; A.SKINS.forEach((k, i) => { if (k.need <= s) D.seen['f' + i] = 1; });
  $('fOffer').innerHTML = offer('planes', 'Fly them all', 'Get every plane now. Stars unlock them for free, too.'); $('fList').innerHTML = A.SKINS.map((k, i) => `<button class="fs${D.skin === i ? ' on' : ''}" data-i="${i}" ${k.need <= s || Shop.own.planes ? '' : 'disabled'}><canvas width="720" height="389"></canvas>${k.name}<small>${D.skin === i ? 'Flying now' : k.need <= s || Shop.own.planes ? 'Choose' : (k.need - s) + ' more stars'}</small></button>`).join('');
  $('fList').querySelectorAll('canvas').forEach((c, i) => { const x = c.getContext('2d'); x.scale(1.75, 1.75); x.translate(209, 190); A.plane(x, { t: 'N', cap: 5 }, A.SKINS[i], A.THEMES[0], 1, { full: 0 }); }); if (!$('fleet').open) $('fleet').showModal();
}
$('fList').onclick = e => { const b = e.target.closest('.fs'); if (b) { D.skin = +b.dataset.i; save(); Sound.play('takeoff'); openFleet(); } };
function openPass() {
  $('pTotal').textContent = Object.values(D.city).reduce((a, b) => a + b, 0) + ' flown'; $('pList').innerHTML = A.CITIES.map((c, i) => { const n = D.city[i] || 0, k = tier(i); return `<div class="stamp"><canvas width="260" height="260"></canvas><b>${c.name}</b><small>${k > 2 ? n + ' travelers' : n + ' of ' + TIERS[k] + ' for ' + TIER[k + 1]}</small><i><u style="width:${Math.min(100, n / TIERS[Math.min(2, k)] * 100)}%"></u></i></div>`; }).join('');
  $('pList').querySelectorAll('canvas').forEach((c, i) => { const x = c.getContext('2d'); x.translate(130, 130); A.stamp(x, i, 118, tier(i)); }); $('mis').innerHTML = MISSIONS.map(m => { const v = Math.min(m.goal, m.val()), ok = D.done[m.id]; return `<li class="${ok ? 'ok' : ''}">${STAR}<div><b>${m.name}</b><small>${m.text}</small><i><u style="width:${v / m.goal * 100}%"></u></i></div><em>${ok ? 'Done' : v + '/' + m.goal}</em></li>`; }).join(''); $('pass').showModal();
}
/* ---------- How to play: the same art, one idea per picture ---------- */
const TWISTS = [['Luggage', 'Takes two seats.', 5, g => A.person(g, { c: 1, id: 2, w: 2 }, { t: 1 })], ['Umbrella', 'Hides who it is until they reach the front.', 10, g => { A.coat(g, 1, 1); A.umbrella(g, 1, 1, 0); }], ['Sleeping cat', 'Blocks its line until that many planes have left.', 14, g => { g.translate(0, -8); g.scale(1.1, 1.1); A.cat(g, 1, 2, 1); }], ['Holding hands', 'Board together, once both are at the front.', 20, g => { for (const [x, c] of [[-19, 0], [19, 2]]) { g.save(); g.translate(x, 0); A.person(g, { c, id: c + 3, w: 1 }, { t: 1 }); g.restore(); } A.life(g, 0, -12, 6); }], ['Cargo plane', 'First in, first out. The rule flips.', 25, g => { g.scale(1.7, 1.7); g.translate(0, -14); A.miniPlane(g, { t: 'C' }); }], ['Tight connection', 'Must be home within that many flights.', 30, g => { A.person(g, { c: 4, id: 5, w: 1 }, { t: 1 }); A.clock(g, 1, 2); }]];
const at = (x, px, py, s, f) => { x.save(); x.translate(px, py); x.scale(s, s); f(x); x.restore(); };
const SCENES = [
  ['Your goal', 'Get every traveler home. The color and the sign on their coat show their city.', x => { at(x, 215, 128, .82, g => A.island(g, 3, A.THEMES[0], 1)); at(x, 80, 112, 1.35, g => A.person(g, { c: 3, id: 5, w: 1 }, { t: 1, mood: 'happy' })); }],
  ['Tap to board', 'Tap the front of a line. They take the free seat deepest in the plane.', x => { at(x, 205, 104, .56, g => A.plane(g, { t: 'N', cap: 5, route: [0] }, A.SKINS[0], A.THEMES[0], 1, { full: 1, inside: () => { g.save(); g.translate(98, -35); A.person(g, { c: 4, id: 3, w: 1 }, { t: 1 }); g.restore(); } })); at(x, 60, 150, .95, g => A.person(g, { c: 1, id: 4, w: 1 }, { t: 1 })); at(x, 72, 128, .8, g => A.hand(g, 0, 0, 0)); }],
  ['Last in, first out', 'There is one door, at the tail. Whoever boarded last jumps first. So board the last city on the route first.', x => { at(x, 170, 128, .8, g => { const f = { t: 'N', cap: 5, route: [0, 1, 2] }, d = [{ c: 2, id: 4, w: 1 }, { c: 1, id: 2, w: 1 }, { c: 0, id: 3, w: 1 }], X = A.deckX(f, d); A.plane(g, f, A.SKINS[0], A.THEMES[0], 1, { full: 3, gear: 0, inside: () => d.forEach((p, i) => { g.save(); g.translate(X[i], -35); A.person(g, p, { t: 1 }); g.restore(); el(g, X[i] - 13, -92, 9, 9, '#16294D'); g.fillStyle = '#fff'; g.font = "12px 'Paytone One'"; g.textAlign = 'center'; g.fillText(3 - i, X[i] - 13, -87.8); }) }); }); }],
  ['Watch the badges', 'A green tick means they can jump. A red mark means someone blocks them. Tap anyone on board to let them step off again.', x => { [[95, 0, ''], [225, 1, 'sad']].forEach(([px, bad, mood]) => at(x, px, 128, 1.55, g => { A.person(g, { c: bad ? 2 : 0, id: 3, w: 1 }, { t: 1, mood }); el(g, -15, -52, 9, 9, '#fff'); el(g, -15, -52, 7.4, 7.4, bad ? '#EE4B42' : '#22B07A'); if (bad) { rr(g, -16.1, -56.4, 2.2, 5.4, 1, '#fff'); el(g, -15, -48.6, 1.3, 1.3, '#fff'); } else line(g, [-18.4, -52, -16, -49.2, -11.4, -54.6], 2.2, '#fff'); })); }],
  ['Lives', 'A stuck traveler flies back and costs a life. So does every empty seat when you take off early. Run out and someone stays behind.', x => { for (let i = 0; i < 3; i++) at(x, 105 + i * 56, 84, 2.6, g => { if (i === 2) g.globalAlpha = .28; A.life(g, 0, 0, 8); }); }],
  ['Helpers', 'Every five new levels open a crate. Side door: everyone can jump on that flight, whatever the order. Extra seat: one more seat on that plane.', x => { for (const [px, c, id] of [[95, 4, 3], [225, 1, 4]]) at(x, px, 150, 1.05, g => { A.chute(g, c, 1, 1, id); A.person(g, { c, id, w: 1 }, { t: 1, mood: 'happy', shadow: 0 }); }); at(x, 160, 128, 1, g => { rr(g, -26, -34, 52, 34, 3, '#C98A4B'); rr(g, -30, -44, 60, 13, 3, '#E2A868'); rr(g, -6, -44, 12, 44, 0, '#EE4B42'); }); }],
  ['Tailwind', 'Win three levels in a row and the next one gives you an extra life. Win five and you get two. Leaving a lost level ends it.', x => { at(x, 190, 122, .62, g => A.plane(g, { t: 'N', cap: 5 }, A.SKINS[0], A.THEMES[0], 1, { full: 0, gear: 0 })); for (const [a, b, l] of [[18, 52, 44], [8, 74, 40], [22, 96, 36]]) line(x, [a, b, a + l, b], 5, '#fff'); }],
  ['Nonstop', 'Opens after level 5. Stop after stop, until one goes wrong. Each traveler is worth 10 points, and perfect flights in a row multiply that, up to ×5. Undo works until takeoff. Send your run to a friend and they get the same one.', x => { x.fillStyle = '#16294D'; x.textAlign = 'center'; x.font = "46px 'Paytone One'"; x.fillText('1,240', 160, 84); x.font = "24px 'Paytone One'"; ['×1', '×2', '×3', '×4', '×5'].forEach((t, i) => { x.globalAlpha = .4 + i * .15; x.fillStyle = i === 4 ? '#EE4B42' : '#16294D'; x.fillText(t, 60 + i * 50, 126); }); x.globalAlpha = 1; x.textAlign = 'start'; }],
  ['What you earn', 'Three stars: nobody flies back and no hints. Stars unlock new planes. Travelers fill your passport with stamps, and missions pay extra stars.', x => { at(x, 215, 122, .62, g => A.plane(g, { t: 'N', cap: 4 }, A.SKINS[3], A.THEMES[0], 1, { full: 0 })); at(x, 55, 88, 1, g => A.stamp(g, 1, 38, 3)); }]
];
function openHow() {
  $('hList').innerHTML = SCENES.map(([t, d]) => `<section><canvas width="640" height="336"></canvas><h3>${t}</h3><p>${d}</p></section>`).join('') + '<h3 class="tw">Twists on the way</h3>' + TWISTS.map(([t, d, n]) => `<div class="twist"><canvas width="180" height="180"></canvas><div><b>${t}</b><p>${d}</p><small>${D.open > n ? 'You know this one' : 'From level ' + (n + 1)}</small></div></div>`).join('');
  $('hList').querySelectorAll('section canvas').forEach((c, i) => { const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = A.grad(x, 0, 168, ['#7CCBEE', '#D8F1F7']); x.fillRect(0, 0, 320, 168); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 150, 320, 18); SCENES[i][2](x); }); $('hList').querySelectorAll('.twist canvas').forEach((c, i) => { const x = c.getContext('2d'); x.scale(2, 2); x.translate(45, 78); x.scale(1.15, 1.15); TWISTS[i][3](x); });
  for (const d of document.querySelectorAll('dialog[open]')) if (d.id !== 'end') d.close(); $('how').showModal(); $('how').scrollTop = 0;
}
$('tHow').onclick = $('sHow').onclick = () => { Sound.play('tap'); openHow(); };
$('tPass').onclick = () => { Sound.play('tap'); openPass(); };
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => { Sound.play('tap'); b.closest('dialog').close(); };
for (const [i, k] of [['sSnd', 's'], ['sMus', 'm'], ['sFast', 'fast'], ['sHap', 'hap'], ['sRem', 'remind']]) { $(i).checked = D[k]; $(i).onchange = e => { D[k] = e.target.checked; save(); if (k === 's' || k === 'm') Sound.set(k, D[k]); if (k === 'remind') Native.remind(D.remind, true).then(ok => { if (!ok) { D.remind = e.target.checked = false; save(); } }); }; }
Sound.on.s = D.s; Sound.on.m = D.m;
if (D.remind && window.Native) Native.remind(true); // move the reminders on: someone who played today hears nothing until tomorrow
let sure = 0; // time of the first tap; a double tap is one tap
$('sWipe').onclick = () => { if (sure && Date.now() - sure < 600) return; if (!sure) { sure = Date.now(); $('sWipe').textContent = 'Tap again to erase everything'; setTimeout(() => { sure = 0; $('sWipe').textContent = 'Reset progress'; }, 3500); return; } try { localStorage.removeItem(KEY); } catch (e) {} D = { ...FRESH(), s: D.s, m: D.m, hap: D.hap, fast: D.fast }; save(); shut(); sure = 0; $('sWipe').textContent = 'Reset progress'; title(); };
$('sRe').onclick = () => { shut(); again(); };
$('tSet').onclick = $('bSet').onclick = e => { $('sRe').hidden = mode !== 'play'; $('sRe').textContent = day === 'run' ? 'Restart this run' : 'Restart level'; $('sBack').hidden = !Shop.on; $('sRep').hidden = !D.pt; $('sRem').closest('label').hidden = !(window.Native && Native.reminders); Sound.play('tap'); $('set').showModal(); }; $('bMap').onclick = () => { Sound.play('tap'); const r = day === 'run'; title(); if (!r) openMap(); };
$('bDoor').onclick = () => help('door'); $('bSeat').onclick = () => help('seat'); $('bUndo').onclick = undo; $('bHint').onclick = askHint; $('bHorn').onclick = () => act({ h: 1 }); $('sayB').onclick = nextSay;
$('tPlay').onclick = () => { Sound.wake(); Sound.play('takeoff'); const c = D.cur; if (c && !c.day && c.v === LV) return begin(c.n, null, c); let n = D.open - 1; for (let i = 0; i < D.open; i++) if (!D.stars[i]) { n = i; break; } begin(n); };
function openDaily() {
  Sound.play('tap'); const now = new Date(), d = dayKey(now), c = D.curD, got = D.daily[d] || 0, mid = c && c.day === d && c.v === LV && c.path.length, n = streak(), L = (x, o) => x.toLocaleDateString('en-US', o);
  $('dDate').textContent = L(now, { day: 'numeric', month: 'long', weekday: 'long' });
  $('dWeek').innerHTML = Array.from({ length: 7 }, (_, i) => { const x = new Date(now); x.setDate(x.getDate() - 6 + i); const s = D.daily[dayKey(x)]; return `<li class="${s ? 'ok ' : ''}${i === 6 ? 'now' : ''}" aria-label="${L(x, { weekday: 'long' })}: ${s ? s + ' stars' : 'not played'}"><i>${STAR}</i>${i === 6 ? 'Today' : L(x, { weekday: 'short' })}</li>`; }).join('');
  $('dInfo').textContent = got ? `You earned ${got} ${got > 1 ? 'stars' : 'star'} today.` + (n > 1 ? ` ${n} days in a row!` : ' See you tomorrow.') : n ? `You’re on a ${n}-day streak. Keep it going!` : 'Fly every day to build a streak.';
  { const w = charter(), v = Math.min(w.goal, D.week.n); $('wText').textContent = w.text; $('wBar').style.width = v / w.goal * 100 + '%'; $('wInfo').textContent = D.week.got ? 'Done! A new one starts on Monday.' : v + ' of ' + w.goal + '. ' + (w.left > 1 ? w.left + ' days left.' : 'Last day.') + ' Prize: ' + gifts(w.prize) + '.'; }
  $('dGo').textContent = mid ? 'Continue' : got ? 'Play again' : 'Board now'; $('dGo').onclick = () => { shut(); if (d !== today()) return openDaily(); /* left open past midnight */ Sound.play('takeoff'); begin(0, d, mid ? c : null); }; $('daily').showModal(); $('dGo').focus();
}
$('tDaily').onclick = openDaily; $('tMap').onclick = () => { Sound.play('tap'); openMap(); }; $('tFleet').onclick = () => { Sound.play('tap'); openFleet(); };

/* ---------- Input ---------- */
addEventListener('pointerdown', () => Sound.wake(), true); addEventListener('keydown', () => Sound.wake(), true);
let hover = -1;
function hit(e) {
  const x = e.clientX / K + X0, y = e.clientY / K; if (mode !== 'play') return null;
  if (y > Y.bench - 56 && y < Y.bench + 14 && st.bench.length) { let b = -1, bd = 30; st.bench.forEach((p, i) => { const d = Math.abs(acts.get(p.id).x - x); if (d < bd) { bd = d; b = i; } }); if (b >= 0) return { b }; }
  if (!busy && st.deck.length) { const P = planePos(); if (y > P.y - 100 * P.s && y < P.y - 22 * P.s) { let b = null, bd = 27; for (const p of st.deck) { const d = Math.abs(P.x + acts.get(p.id).x * P.s - x); if (d < bd) { bd = d; b = p; } } if (b) return { off: b }; } }
  if (y > Y.q - 58) { let b = -1, bd = 42; lv.q.forEach((q, i) => { const d = Math.abs(qx(i) - x); if (d < bd) { bd = d; b = i; } }); if (b >= 0) return { q: b }; } return null;
}
cv.addEventListener('pointerdown', e => { if (e.button) return; if (busy) { spd = 3; return; } if (mode === 'play' && say.length) return nextSay(); const m = hit(e); if (m) return m.off ? unboard(m.off) : act(m); const t = what(e); if (t) { Sound.play('tap'); tell(t, 3.4); } });
/* Tap anything on the board that isn't a move and it explains itself */
function what(e) {
  if (mode !== 'play') return; const y = e.clientY / K, x = e.clientX / K + X0, c = V.ferry(st) && V.ferry(st).t === 'C', B = pill();
  if (y > Y.route - 16 && y < Y.route + 62) return V.ferry(st) && V.ferry(st).o ? 'The side door is open: everyone can jump on this flight.' : c ? 'Cargo plane: whoever boards first jumps first.' : 'The plane visits these cities from left to right.';
  if (y > Y.strip - 2 && y < Y.strip + 48 && st.f < lv.f.length - 1) return 'Coming up: seats and route of the next planes.';
  if (y > Y.quay && y < Y.quay + 38 && x > B.x - 12 && x < B.x + B.w + 12) return B.has && x < B.x + B.a + 10 ? 'You lose a life for every seat that is wasted.' : homeN + ' of ' + acts.size + ' travelers are home. Bring them all.';
  if (y > Y.bench - 40 && y < Y.bench + 12) return 'Travelers who fly back wait here. Tap to board them.';
}
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const m = hit(e); hover = m && m.q !== undefined ? m.q : -1; cv.style.cursor = m && !busy ? 'pointer' : ''; });
addEventListener('keydown', e => { if (mode !== 'play' || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (busy) { spd = 3; return; } if (e.repeat) return; // a held key is one move
  if (k >= '1' && k <= '9') { const i = +k - 1; if (i < lv.q.length) act({ q: i }); else if (st.bench[i - lv.q.length]) act({ b: i - lv.q.length }); } else if (k === 't') act({ h: 1 }); else if (k === 'u' || k === 'z') undo(); else if (k === 'h') askHint(); else if (k === 'enter' && say.length && document.activeElement.tagName !== 'BUTTON') nextSay(); });

/* ---------- Particles ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
function trail() { const P = planePos(); if (P.x > X1 + 150 || P.x < X0 - 150) return; parts.push({ k: 'puff', x: P.x - 196 * P.s, y: P.y - rnd(56, 84) * P.s, vx: rnd(-150, -90), vy: rnd(-6, 6), g: 0, t: 0, d: rnd(.5, 1), r: rnd(3, 6) * P.s }); }
function dust() { if (!RM) for (let i = 0; i < 12; i++) parts.push({ k: 'puff', x: 200 + rnd(-60, 90), y: Y.sea, vx: rnd(-90, 20), vy: rnd(-30, -4), g: 0, t: 0, d: rnd(.4, .8), r: rnd(4, 9) }); }
function burst(x, y, c, n) { if (!RM) for (let i = 0; i < n; i++) parts.push({ k: i % 3 ? 'dot' : 'heart', x, y, vx: rnd(-90, 90), vy: rnd(-150, -40), g: 260, t: 0, d: rnd(.5, .9), r: rnd(2.4, 4.6), c, w: 1 }); }
function confetti() { if (RM) return; const x = rnd(X0 + 60, X1 - 60), y = rnd(90, Y.sea - 60); for (let i = 0; i < 42; i++) { const a = rnd(0, 6.28), v = rnd(60, 250); parts.push({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 210, t: 0, d: rnd(1, 1.9), r: rnd(3, 6), c: A.STOPS[i % 5].c, a: rnd(0, 6) }); } }
function drawParts(dt) {
  parts = parts.filter(p => { p.t += dt; p.vy += p.g * dt; p.vx *= p.k === 'conf' ? .985 : 1; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < p.d; });
  for (const p of parts) {
    const k = p.t / p.d;
    if (p.k === 'puff') { g.globalAlpha = (1 - k) * .75; el(g, p.x, p.y, p.r * (1 + k * 1.8), p.r * (1 + k * 1.8), '#fff'); }
    else if (p.k === 'dot') { g.globalAlpha = 1 - k * k; el(g, p.x, p.y, p.r, p.r, p.c); }
    else if (p.k === 'heart') { g.globalAlpha = 1 - k * k; heart(p.x, p.y, p.r * 1.5, '#FF5C7A'); }
    else if (p.k === 'conf') { g.globalAlpha = Math.min(1, (1 - k) * 3); g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 5); g.scale(1, Math.cos(p.t * 9 + p.a)); rr(g, -p.r / 2, -p.r / 3, p.r, p.r * .7, 1, p.c); g.restore(); }
    else if (p.k === 'life') { g.globalAlpha = 1 - k * k; g.save(); g.translate(p.x, p.y); g.rotate(p.t * 3); A.life(g, 0, 0, 9); g.restore(); }
    g.globalAlpha = 1;
  }
}
function heart(x, y, r, c) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .7, y - r * 1.1, x, y - r * .3); g.bezierCurveTo(x + r * .7, y - r * 1.1, x + r * 1.6, y - r * .1, x, y + r); g.fillStyle = c; g.fill(); }

/* ---------- Drawing ---------- */
function layer(key, w, h, fn) { if (cache[key]) return cache[key]; const c = document.createElement('canvas'), s = K * dpr; c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const x = c.getContext('2d'); x.scale(s, s); fn(x); return cache[key] = c; }
const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 190 + (i * 67 % 90), y: 26 + (i * 53 % 90), s: .7 + (i * 37 % 60) / 100, v: 3 + i % 3 * 2 })), puffs = Array.from({ length: 5 }, (_, i) => ({ x: i * 263, y: (i * 71) % 130, s: 1.1 + i % 3 * .35 }));
const mod = (a, n) => ((a % n) + n) % n, sunX = () => theme === 3 ? 318 : theme === 2 ? 118 : 306;
function cloud(x, y, s, c) { g.fillStyle = c; g.beginPath(); for (const [a, b, w, h] of [[0, 0, 34, 13], [-20, 5, 22, 9], [22, 5, 26, 9], [8, -8, 18, 13], [-8, -5, 14, 10]]) { g.moveTo(x + (a + w) * s, y + b * s); g.ellipse(x + a * s, y + b * s, w * s, h * s, 0, 0, 7); } g.fill(); }
function sky(t) {
  const w = X1 - X0, low = Y.hz; g.fillStyle = A.grad(g, 0, low, t.sky); g.fillRect(X0, 0, w, low + 3);
  if (t.sun) { const sx = sunX(), sy = mode === 'title' ? VH * .2 : theme === 2 ? Y.sea - 92 : Y.route - 4; g.globalAlpha = .16; el(g, sx, sy, 78, 78, t.sun); el(g, sx, sy, 54, 54, t.sun); g.globalAlpha = 1; el(g, sx, sy, 32, 32, t.sun); if (theme === 3) { g.globalAlpha = .25; el(g, sx - 9, sy - 6, 6, 6, '#B9A98A'); el(g, sx + 10, sy + 8, 8, 8, '#B9A98A'); g.globalAlpha = 1; } }
  if (theme === 3) for (let i = 0; i < 60; i++) { g.globalAlpha = .35 + .5 * Math.abs(Math.sin(T * .8 + i)); el(g, X0 + mod(i * 137.5, w), (i * 71) % (low - 60), 1 + i % 3 * .45, 1 + i % 3 * .45, '#fff'); }
  g.globalAlpha = theme === 1 ? .8 : .66; for (const c of clouds) cloud(X0 - 80 + mod(c.x + T * c.v - scr * .06, Math.max(w + 160, 1140)), 70 + c.y, c.s, t.cloud); g.globalAlpha = 1;
}
function sea(t) { // seen only in flight
  const y0 = Y.hz, title = mode === 'title', end = title ? VH : Y.quay + Y.slide, al = g.globalAlpha; g.fillStyle = A.grad(g, y0, end + 30, t.sea); g.fillRect(X0, y0, X1 - X0, VH + 4 - y0); g.fillStyle = t.foam; g.globalAlpha = al * .5; g.fillRect(X0, y0, X1 - X0, 1.6);
  if (t.sun) { g.fillStyle = t.sun; for (let i = 0; i < (title ? 22 : 8); i++) { g.globalAlpha = al * .36 * (1 - i / 24); const w = (26 + i * 3) * (.55 + .45 * Math.sin(T * 1.6 + i * 1.9)); rr(g, sunX() - w / 2 + Math.sin(T + i) * 4, y0 + 5 + i * 8 + i * i * .25, w, 2.2, 1.1); g.fill(); } }
  g.strokeStyle = t.foam; g.lineCap = 'round';
  for (let y = y0 + 9, r = 0; y < end; y += 12 + r * 2, r++) { const sp = 84 + r * 11, ln = 10 + r * 1.6; g.lineWidth = 1.4 + r * .1; g.globalAlpha = al * .24; g.beginPath(); for (let x = X0 - mod(scr * (.5 + r * .06) + r * 41 + Math.sin(T * .7 + r) * 9 - X0, sp); x < X1 + ln; x += sp) { const q = y + Math.sin(T * 1.3 + x * .02 + r) * 1.6; g.moveTo(x - ln / 2, q); g.quadraticCurveTo(x, q - 3.2, x + ln / 2, q); } g.stroke(); }
  g.globalAlpha = al;
}
function airport(t, sl) { // skyline, grass and runway; slides away below as the plane climbs
  const a = Math.max(0, Math.min(1, 1.25 - cam * 1.7)); if (a <= 0) return; const hz = Y.sea - 36, w = X1 - X0; g.save(); g.globalAlpha = a; g.translate(0, sl);
  [[0, .16], [1, .34]].forEach(([l, p]) => { const c = layer('sky' + theme + l, 900, 190, x => A.skyline(x, 900, 189, t, l, V.rng(theme * 7 + l + 3))); for (let x = X0 - mod(scr * p - X0 + l * 300, 900); x < X1; x += 899.5) g.drawImage(c, x, hz - 187, 900, 190); });
  g.fillStyle = t.land; g.fillRect(X0, hz, w, 40); g.fillStyle = t.land2; g.fillRect(X0, hz + 13, w, 30); g.fillStyle = t.road; g.fillRect(X0, Y.sea - 14, w, 60); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(X0, Y.sea - 14, w, 2.5);
  g.fillStyle = '#FFD24A'; for (let x = X0 - mod(scr - X0, 46); x < X1; x += 46) g.fillRect(x, Y.sea + 9, 25, 3.4); for (let x = X0 - mod(scr - X0, 92); x < X1; x += 92) { el(g, x, Y.sea - 16, 5, 5, 'rgba(255,230,140,.25)'); el(g, x, Y.sea - 16, 2.1, 2.1, theme === 3 ? '#FFE9A8' : '#fff'); } g.restore();
}
function person(a, x, y, s) {
  const sh = a.sh > 0 ? Math.sin(a.sh * 60) * 4 * a.sh * 2 : 0, sw = a.ch > 0 ? Math.sin(T * 3.2 + a.p.id) * .1 * a.ch : 0; g.save(); g.translate(x + sh, y - (a.z || 0)); g.scale(s * a.sc, s * a.sc); if (sw) { g.translate(0, -90); g.rotate(sw); g.translate(0, 90); }
  if (a.ch > 0) A.chute(g, a.p.c, T, a.ch, a.p.id); const o = { t: T, mood: a.mood, walk: a.walk ? T * 3.4 : 0, squash: a.sq || 0, shadow: a.sp === 'plane' || a.z > 2 || a.ch > 0 ? 0 : 1 };
  if (a.rev < .35) A.coat(g, T, a.p.id); else A.person(g, a.p, o); if (a.rev < 1) A.umbrella(g, T, a.p.id, a.rev); if (a.p.d && st && a.sp !== 'world') A.clock(g, T, Math.max(0, a.p.d - (F.trip ? F.trip.n : st.f))); g.restore();
  if (mode === 'play' && a.sp === 'plane' && !F.trip && !a.busy) { // live preview: tick = will jump, ! = stuck
    const X = x - 13 * s, Yb = y - 58 * s, ok = a.ok; el(g, X, Yb, 8, 8, '#fff'); el(g, X, Yb, 6.6, 6.6, ok ? '#22B07A' : '#EE4B42'); if (ok) line(g, [X - 3, Yb + .2, X - .8, Yb + 2.6, X + 3.2, Yb - 2.4], 2, '#fff'); else { rr(g, X - 1, Yb - 4, 2, 4.8, 1, '#fff'); el(g, X, Yb + 3, 1.2, 1.2, '#fff'); }
  } else if (a.note > 0) { g.save(); g.translate(x - 13 * s, y - 58 * s); g.scale(Math.min(1, a.note * 4), Math.min(1, a.note * 4)); el(g, 0, 0, 9, 9, '#fff'); el(g, 0, 0, 7.4, 7.4, '#EE4B42'); g.fillStyle = '#fff'; g.font = "12px 'Paytone One'"; g.textAlign = 'center'; g.fillText('!', 0, 4.3); g.restore(); }
}
function drawPlane(t, sl) {
  if (!F.f) return; const P = planePos(); if (P.x > X1 + 240 || P.x < X0 - 240) return;
  if (mode === 'play' && F.alt < .9) { g.globalAlpha = .26 * (1 - F.alt); el(g, P.x, Y.sea + 1 + sl, 150 * P.s, 6, '#0A1030'); g.globalAlpha = 1; }
  g.save(); g.translate(P.x, P.y); g.scale(P.s, P.s); g.translate(0, -60); g.rotate(F.tilt + (RM ? 0 : Math.sin(T * 1.2) * .012 * F.alt)); g.translate(0, 60);
  A.plane(g, F.f, skin(), t, T, { full: F.full, idle: !RM, door: F.door, spin: F.spin, gear: Math.max(0, 1 - F.alt * 1.6), air: F.alt > .2 && F.door, inside: () => { for (const a of acts.values()) if (a.sp === 'plane') person(a, a.x, a.y, .95); } }); g.restore();
}
/* Status pill: lives left, then how many travelers are home */
const pill = () => { const L = Math.max(0, shown), has = L || V.spare(V.start(lv)), a = has ? L * 23 + (L ? 46 : 92) : 0, w = a + 92 + (has ? 14 : 0); return { L, has, a, w, x: 200 - w / 2 }; };
const lifeAt = i => ({ x: pill().x + 11 + i * 23, y: Y.quay + 19 });
function gate(t, sl) { // where the travelers wait
  const h = VH - Y.quay + 20; g.save(); g.translate(0, sl); const n = lv.q.length, lw = Math.min(66, 340 / n);
  const c = layer('gate' + theme + '-' + n + '-' + Math.round(Y.quay) + '-' + Math.round(Y.q), X1 - X0, h, x => {
    x.fillStyle = t.q; x.fillRect(0, 6, X1 - X0, h); const R = V.rng(3); x.save(); x.beginPath(); x.rect(0, 6, X1 - X0, h); x.clip();
    for (let y = 16, r = 0; y < h; y += 58, r++) for (let i = -30; i < X1 - X0; i += 72) { if (R() < .4) rr(x, i + 1, y + 1, 70, 56, 2, t.q2); x.globalAlpha = .35; x.strokeStyle = t.ql; x.lineWidth = 1.3; x.strokeRect(i, y, 72, 58); x.globalAlpha = 1; } x.restore();
    for (let i = -13; i < X1 - X0 + 13; i += 26) { poly(x, [i, 4, i + 13, 4, i + 6, 13, i - 7, 13], '#FFC425'); poly(x, [i + 13, 4, i + 26, 4, i + 19, 13, i + 6, 13], '#2A2F45'); } x.fillStyle = 'rgba(20,15,50,.12)'; x.fillRect(0, 13, X1 - X0, 5);
    x.translate(-X0, -Y.quay); lv.q.forEach((q, i) => { rr(x, qx(i) - lw / 2, Y.q - 46, lw, VH - Y.q + 90, 16, t.lane); x.lineWidth = 2; x.globalAlpha = .55; x.strokeStyle = t.ql; x.stroke(); x.globalAlpha = 1; poly(x, [qx(i) - 7, Y.q - 50, qx(i), Y.q - 59, qx(i) + 7, Y.q - 50], t.qe); });
    for (let i = 0; i <= n; i++) { const a = 200 + (i - n / 2) * (n > 1 ? qx(1) - qx(0) : 80); el(x, a, Y.q - 30, 6, 2.6, 'rgba(20,15,50,.22)'); rr(x, a - 1.6, Y.q - 58, 3.2, 28, 1, '#3B4668'); el(x, a, Y.q - 59, 3.6, 3.6, '#EE4B42'); }
    rr(x, 62, Y.bench - 9, 276, 4, 2, '#3B4668'); for (const b of [80, 200, 320]) rr(x, b - 2, Y.bench - 8, 4, 9, 1, '#3B4668'); for (let i = 0; i < 6; i++) { const a = 64 + i * 46; rr(x, a, Y.bench - 32, 41, 21, 6, '#3E6FB0'); rr(x, a, Y.bench - 32, 41, 6, [6, 6, 0, 0], '#5C8DCE'); rr(x, a - 1, Y.bench - 14, 43, 7, 3.5, '#2F5A94'); } // lounge seats
  });
  g.drawImage(c, X0, Y.quay, X1 - X0, h);
  if (hover >= 0 && !busy) { g.globalAlpha = .4; rr(g, qx(hover) - lw / 2, Y.q - 46, lw, VH - Y.q + 90, 16, '#fff'); g.globalAlpha = 1; }
  if (F.f && !F.trip && F.alt < .02 && Math.abs(F.x) < 8) { // boarding stairs
    const x = F.f.t === 'C' ? 338 : 64, top = Y.sea - 36, bot = Y.quay + 12; poly(g, [x - 15, bot, x + 15, bot, x + 10, top, x - 10, top], '#C7D0DC'); for (let i = 0; i < 7; i++) { const k = i / 7, w = 14 - k * 4.4; rr(g, x - w, bot - 5 - k * (bot - top), w * 2, 4.6, 1, i % 2 ? '#8F9BAE' : '#A9B4C5'); } line(g, [x - 15, bot - 12, x - 10.5, top - 10], 3, '#EE4B42'); line(g, [x + 15, bot - 12, x + 10.5, top - 10], 3, '#EE4B42'); }
  const B = pill(); rr(g, B.x - 8, Y.quay + 5, B.w + 16, 28, 14, 'rgba(22,41,77,.92)'); g.fillStyle = '#fff'; g.font = '800 14px Nunito'; g.textAlign = 'left';
  if (B.has) { for (let i = 0; i < B.L; i++) { const p = lifeAt(i); A.life(g, p.x, p.y, 7.6); } g.fillStyle = '#fff'; g.fillText(B.L ? B.L === 1 ? 'life' : 'lives' : 'no lives left', B.x + B.L * 23 + 4, Y.quay + 24); g.globalAlpha = .35; g.fillRect(B.x + B.a + 5, Y.quay + 11, 1.6, 16); g.globalAlpha = 1; }
  const hx = B.x + B.a + (B.has ? 24 : 10), all = acts.size; poly(g, [hx - 8, Y.quay + 19, hx, Y.quay + 11.5, hx + 8, Y.quay + 19], '#FFC425'); rr(g, hx - 5.4, Y.quay + 18, 10.8, 8, 1, '#FFC425'); rr(g, hx - 1.8, Y.quay + 20.5, 3.6, 5.5, .5, '#16294D'); g.fillStyle = '#fff'; g.fillText(homeN + '/' + all, hx + 13, Y.quay + 24);
  lv.q.forEach((q, i) => { const k = V.locked(st, i), c = catGo[i]; if (!k && !(c && c.up)) return; const sh = c && c.sh > 0 ? Math.sin(c.sh * 60) * 3 : 0, x = qx(i) + sh + (c && c.up ? c.x * (X1 - qx(i) + 60) : 0); g.save(); g.translate(x, Y.q - 8 - (c && c.up ? Math.abs(Math.sin(c.x * 20)) * 6 : 0)); if (c && c.up) g.scale(-1, 1); A.cat(g, T, k, i, c && c.up); g.restore(); });
  const ls = [...acts.values()].filter(a => a.sp === 'quay').sort((a, b) => a.y - b.y); for (const a of ls) if (!a.busy) person(a, a.x, a.y, 1);
  const pair = {}; for (const a of ls) if (a.p.l && a.rev > .5) (pair[a.p.l] ||= []).push(a);
  for (const k in pair) { const [p, q] = pair[k].sort((a, b) => a.x - b.x); if (!q || st.bench.includes(p.p) || st.bench.includes(q.p)) continue; const x1 = p.x + 14, y1 = p.y - 10, x2 = q.x - 14, y2 = q.y - 10, mx = (x1 + x2) / 2, my = x2 - x1 > 90 ? Math.min(y1, y2) - 84 : Math.max(y1, y2) + 14; // pass over anyone in between
    for (const [w2, c2] of [[6, '#fff'], [3, '#FF5C7A']]) { g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.lineWidth = w2; g.strokeStyle = c2; g.lineCap = 'round'; g.stroke(); } const hx = (x1 + x2) / 4 + mx / 2, hy = (y1 + y2) / 4 + my / 2, b = 6.5 + Math.sin(T * 4) * .6; heart(hx, hy, b + 2.4, '#fff'); heart(hx, hy, b, '#FF5C7A'); }
  if (cam > .01) { g.globalAlpha = cam * .34; g.fillStyle = '#121640'; g.fillRect(X0, Y.quay + 4, X1 - X0, h); g.globalAlpha = 1; } for (const a of ls) if (a.busy) person(a, a.x, a.y, 1); g.restore();
}
function panels() {
  const rest = st.lv.f.slice(st.f + (busy && F.f !== V.ferry(st) ? 0 : 1)), K0 = skin(), wd = rest.map(f => Math.max(60, f.route.length * 14 + 10)), sum = wd.reduce((a, b) => a + b + 5, 0) - 5 + 42;
  g.textAlign = 'left'; if (rest.length) {
    const z = Math.min(1, 392 / sum); g.save(); g.translate(200 - sum * z / 2, Y.strip); g.scale(z, z); g.fillStyle = '#fff'; g.font = '800 14px Nunito'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(20,25,60,.45)'; g.lineJoin = 'round'; g.strokeText('Next', 0, 28); g.fillText('Next', 0, 28); let x = 42;
    rest.forEach((f, i) => { rr(g, x, 0, wd[i], 46, 11, 'rgba(255,255,255,.94)'); g.save(); g.translate(x + wd[i] / 2 - 9, 21); g.scale(.86, .86); A.miniPlane(g, f, K0); g.restore(); g.fillStyle = '#16294D'; g.font = "15px 'Paytone One'"; g.fillText(f.cap, x + wd[i] / 2 + 13, 22); f.route.forEach((c, k) => { const q = x + wd[i] / 2 + (k - (f.route.length - 1) / 2) * 14; el(g, q, 36, 6.3, 6.3, A.STOPS[c].c); A.glyph(g, c, q, 36, 4.7, A.STOPS[c].k); }); x += wd[i] + 5; }); g.restore();
  }
  const f = F.trip ? F.trip.f : V.ferry(st) || F.f; if (!f) return; const n = f.route.length, w = n * 74 + 14, x0 = 200 - w / 2, y = Y.route, car = f.t === 'C';
  rr(g, x0, y + 3, w, 60, 17, 'rgba(20,25,60,.2)'); rr(g, x0, y, w, 60, 17, 'rgba(255,255,255,.95)');
  f.route.forEach((c, i) => { const x = x0 + 44 + i * 74, on = F.trip && F.at === i, past = F.trip && i < F.at; if (i) { line(g, [x - 47, y + 25, x - 27, y + 25], 2.6, '#A9B4C8'); poly(g, [x - 30, y + 20, x - 23, y + 25, x - 30, y + 30], '#A9B4C8'); } g.globalAlpha = past ? .4 : 1; const s = on ? 1.2 + Math.sin(T * 9) * .06 : 1; A.disc(g, c, x, y + 25, 14.5 * s); g.fillStyle = '#1B2340'; g.font = '800 13px Nunito'; g.textAlign = 'center'; g.fillText(A.STOPS[c].name, x, y + 54); g.globalAlpha = 1; });
  g.font = '800 13px Nunito'; const s = f.o ? 'Side door: everyone can jump' : car ? 'First in, first out' : 'Last in, first out', tw2 = g.measureText(s).width + 22; rr(g, 200 - tw2 / 2, y - 14, tw2, 21, 10.5, f.o ? '#22B07A' : car ? '#FF9F2E' : '#16294D'); g.fillStyle = car && !f.o ? '#3A2300' : '#fff'; g.fillText(s, 200, y + 1);
}
function attract(raw) { // title screen: the plane never lands and someone is always jumping
  scr += raw * (RM ? 0 : 62); for (const p of isles) if (p.x - scr < X0 - 160) p.x += isles.length * 250; while (isles.length * 250 < X1 - X0 + 500) isles.push({ c: isles.length % 5, x: Math.max(...isles.map(p => p.x)) + 250, n: 0 });
  for (const [k, a] of acts) if (a.sp === 'world' && a.x - scr < X0 - 60) acts.delete(k); if (RM || (nextJump -= raw) > 0) return; nextJump = rnd(.5, 1.1); const P = planePos(), dx = P.x - 136 * P.s, isle = isles.find(i => i.x - scr > dx + 40 && i.x - scr < dx + 190); if (!isle) return;
  const a = { p: { c: isle.c, id: jid, w: 1 }, sp: 'world', x: dx + scr, y: P.y - 34, z: 0, sc: .9, rev: 1, mood: 'happy', ch: 0 }, my = gen; acts.set(jid++, a); wait(.1).then(() => tw(a, { ch: 1 }, .3, 'back')); tw(a, { x: isle.x + rnd(-52, 52), y: Y.isl + rnd(-4, 4), sc: .74 }, 1.7, 'drop').then(() => { if (my !== gen) return; tw(a, { ch: 0 }, .25, 'in'); burst(a.x - scr, a.y - 24, A.STOPS[a.p.c].c, 6); });
}
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(.05, (now - (frame.p || now)) / 1000); frame.p = now; T += raw; const dt = raw * (busy ? spd * (D.fast ? 1.8 : 1) : 1); stepTw(dt);
  if (cx.v !== undefined && mode === 'play') cam = cx.v; if (F.pos) scr = F.pos.v; if (mode === 'title') attract(raw);
  for (const a of acts.values()) { if (a.hop && a.sp === 'world' && !a.ch) a.z = Math.abs(Math.sin(T * 9 + a.p.id)) * 9; if (a.sh > 0) a.sh -= dt; if (a.note > 0) a.note -= dt; } for (const c of catGo) if (c && c.sh > 0) c.sh -= dt;
  if (!RM && F.f && F.alt > .3 && Math.random() < raw * 16) trail();
  if (document.querySelector('dialog.full[open]')) return; // covered by a full page: nothing to draw
  const t = A.THEMES[theme], sl = mode === 'play' ? cam * Y.slide : 0, fade = Math.min(1, cam * 1.6); g.setTransform(K * dpr, 0, 0, K * dpr, -X0 * K * dpr, 0); sky(t);
  if (cam > .01) {
    g.globalAlpha = fade; sea(t); for (const p of [...isles].sort((a, b) => a.x - b.x)) { const x = p.x - scr; if (x < X0 - 130 || x > X1 + 130) continue; g.save(); g.translate(x, Y.isl); g.scale(.9, .9); A.island(g, A.STOPS[p.c].id, t, T); g.restore(); }
    g.globalAlpha = fade * .55; for (const c of puffs) cloud(X0 - 90 + mod(c.x - scr * .62, Math.max(X1 - X0 + 180, 1320)), (mode === 'title' ? VH * .2 : Y.route + 76) + c.y, c.s, t.cloud); g.globalAlpha = 1;
  }
  if (mode === 'play') airport(t, sl); drawPlane(t, sl); g.globalAlpha = fade; for (const a of acts.values()) if (a.sp === 'world') person(a, a.x - scr, a.y, 1); g.globalAlpha = 1; if (mode === 'play') gate(t, sl);
  if (theme === 1 && !RM) { g.strokeStyle = 'rgba(230,242,248,.4)'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 80; i++) { const x = X0 + mod(i * 97.3 - T * 90 - scr * .5, X1 - X0 + 40), y = mod(i * 61.7 + T * (620 + i % 5 * 60), VH + 40) - 20; g.moveTo(x, y); g.lineTo(x - 2.6 - cam * 5, y + 15); } g.stroke(); }
  drawParts(dt); if (mode === 'play') panels();
  if (hint && !busy && mode === 'play' && !hint.h && !say.length) { const p = hint.b !== undefined ? st.bench[hint.b] : V.front(st, hint.q), a = p && acts.get(p.id); if (a) A.hand(g, a.x + 9, a.y - 4, T); }
  if (toast) { toast.t -= raw; const k = Math.min(1, toast.t * 4); g.globalAlpha = Math.max(0, k); g.font = "16px 'Paytone One'"; const w = g.measureText(toast.s).width + 34, z = Math.min(Math.max(1, .85 / K), Math.min(X1 - X0, side ? 560 : 400) * .975 / w); g.save(); g.translate(200, busy && cam > .4 ? Y.quay + Y.slide + 56 : Y.sea - 128); g.scale(z, z); rr(g, -w / 2, -18, w, 36, 18, '#16294D'); g.fillStyle = '#FFE08A'; g.textAlign = 'center'; g.fillText(toast.s, 0, 5.6); g.restore(); g.globalAlpha = 1; if (toast.t <= 0) toast = null; }
  if (say.length) { const x = $('sayG').getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 150, 150); if (say[0].text) { x.translate(75, 118); x.scale(1.75, 1.75); TWISTS[say[0].pic][3](x); } else { x.translate(74, 144); x.scale(-2.2, 2.2); A.gull(x, T, 1); } }
}

/* ---------- Start ---------- */
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (!document.hidden) $('tDaily').classList.toggle('new', !D.daily[today()]); });
title(); requestAnimationFrame(frame);
/* A challenge link: #fly=seed-score */
const dared = () => { if (!readDare()) return; history.replaceState(null, '', location.pathname + location.search); if (dare) { shut(); if (mode !== 'title') title(); openRun(); } }; dared(); addEventListener('hashchange', dared);
 if (document.fonts) document.fonts.ready.then(() => { cache = {}; });
/* Android back button: close what's open, then leave the level, then the app. Returns false when there is nothing left to close. */
const back = () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { if (d.id === 'end') { shut(); title(); } else d.close(); return true; } if (mode === 'play') { title(); return true; } return false; };
window.__game = { back, get st() { return st; }, get busy() { return busy; }, get mode() { return mode; }, get lv() { return lv; }, get run() { return run; }, startRun, get acts() { return acts; }, get hinted() { return hinted; }, act, begin, undo, V, seatXY(i) { const P = planePos(), a = acts.get(st.deck[i].id); return [(P.x + a.x * P.s - X0) * K, (P.y - 60 * P.s) * K]; } };
}
