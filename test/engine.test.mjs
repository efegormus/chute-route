import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../www/engine.js'; import { fisher, difference, needed } from '../tools/abtest.mjs';
const V = globalThis.Engine; globalThis.window = {}; (0, eval)(fs.readFileSync(new URL('../www/levels.js', import.meta.url), 'utf8'));
const unpack = r => { let id = 1; return { q: r.q.map(a => a.split(' ').map(x => { const m = /^(\d)(b?)(u?)(e\d+)?(?:t(\d))?$/.exec(x); assert.ok(m, 'bad token ' + x); return { id: id++, c: +m[1], w: m[2] ? 2 : 1, u: m[3] ? 1 : 0, l: m[4], d: +m[5] || 0 }; })), f: r.f.map(x => ({ t: x[0], cap: +x[1], route: [...x.slice(3)].map(Number) })), cat: r.cat || r.q.map(() => 0) }; };
const p = (c, more) => ({ id: Math.random(), c, w: 1, ...more });
test('A/B test maths match known values', () => {
  assert.ok(Math.abs(fisher(3, 4, 1, 4) - .4857) < .001); assert.ok(Math.abs(fisher(1, 10, 11, 14) - .00276) < .0001); assert.equal(fisher(5, 10, 5, 10), 1);
  const [d, lo, hi] = difference(48, 80, 56, 70); assert.ok(Math.abs(d - .2) < 1e-9 && Math.abs(lo - .0524) < .001 && Math.abs(hi - .3339) < .001, [d, lo, hi].join()); assert.equal(needed(.6, .75), 150);
});
test('normal plane: last in, first out', () => {
  assert.equal(V.sail([p(0), p(1)], { t: 'N', route: [1, 0] }).back.length, 0);
  assert.equal(V.sail([p(1), p(0)], { t: 'N', route: [1, 0] }).back.length, 1);
});
test('cargo plane: first in, first out', () => assert.equal(V.sail([p(1), p(0)], { t: 'C', route: [1, 0] }).back.length, 0));
test('stuck travelers return to the lounge and cost a life', () => {
  let s = V.start({ q: [[p(1), p(0)]], f: [{ t: 'N', cap: 2, route: [1, 0] }, { t: 'N', cap: 2, route: [1, 0] }], cat: [0] });
  const before = V.spare(s); s = V.play(s, { q: 0 }).s; s = V.play(s, { q: 0 }).s; assert.equal(s.bench.length, 1); assert.equal(V.spare(s), before - 1);
});
test('a missed flight limit loses the level', () => {
  let s = V.start({ q: [[p(0)], [p(0, { d: 1 })]], f: [{ t: 'N', cap: 1, route: [0] }, { t: 'N', cap: 2, route: [0] }], cat: [0, 0] });
  s = V.play(s, { q: 0 }).s; assert.equal(s.over, 'lose'); assert.equal(s.late, 1);
});
test('extra seat adds one seat to this plane only, and undo restores it', () => {
  const lv = { q: [[p(0), p(0), p(0)]], f: [{ t: 'N', cap: 2, route: [0] }, { t: 'N', cap: 2, route: [0] }], cat: [0] }, a = V.start(lv), b = V.play(a, { s: 1 }).s;
  assert.equal(V.ferry(b).cap, 3); assert.equal(b.lv.f[1].cap, 2); assert.equal(V.spare(b), V.spare(a) + 1); assert.equal(V.ferry(a).cap, 2); assert.equal(lv.f[0].cap, 2);
});
test('side door lets everyone jump once, whatever the order', () => {
  let s = V.start({ q: [[p(1), p(0), p(2)]], f: [{ t: 'N', cap: 2, route: [1, 0] }, { t: 'N', cap: 2, route: [2] }], cat: [0] });
  s = V.play(s, { o: 1 }).s; assert.equal(V.play(s, { o: 1 }).why, 'open'); s = V.play(s, { q: 0 }).s; s = V.play(s, { q: 0 }).s; assert.equal(s.home, 2); assert.equal(s.bench.length, 0); assert.ok(!V.ferry(s).o);
  assert.equal(V.play(V.start({ q: [[p(3)]], f: [{ t: 'N', cap: 1, route: [1] }], cat: [0] }), { o: 1 }).s.over, null);
});
test('gift seats never make three stars impossible, on any level', () => {
  window.LEVELS.forEach((r, i) => { const lv = unpack(r); for (const n of [1, 2]) { const g = { ...lv, f: lv.f.map((f, k) => k >= lv.f.length - n ? { ...f, cap: f.cap + 1, x: 1 } : f) }; let s = V.start(g); const path = V.solve(s); assert.ok(path, 'level ' + (i + 1)); for (const m of path) s = V.play(s, m).s; assert.equal(s.waste, 0, 'level ' + (i + 1)); } });
});
test('hints know about an open side door', () => {
  const lv = { q: [[p(1)], [p(0)], [p(1)]], f: [{ t: 'N', cap: 3, route: [1, 0] }], cat: [0, 0, 0] }; let s = V.play(V.start(lv), { o: 1 }).s; for (const q of [0, 1]) s = V.play(s, { q }).s; const path = V.solve(s); assert.ok(path); for (const m of path) s = V.play(s, m).s; assert.equal(s.over, 'win'); assert.equal(s.waste, 0);
});
test('nonstop: every stop has a perfect plan and the seed decides everything', () => {
  for (let seed = 1; seed < 400000; seed += 39119) for (let k = 0; k < 12; k++) { const lv = V.leg(seed, k); let s = V.start(lv); const path = V.solve(s); assert.ok(path, seed + ' stop ' + k); for (const m of path) s = V.play(s, m).s; assert.equal(s.over, 'win'); assert.equal(s.waste, 0, seed + ' stop ' + k); }
  assert.deepEqual(V.leg(77, 4), V.leg(77, 4)); assert.notDeepEqual(V.leg(77, 4), V.leg(78, 4));
});
test('nonstop: 10 points a traveler, multiplied by perfect flights up to five', () => {
  const t = { f: {}, stops: [{ off: [1, 2] }, { off: [3] }] }; assert.equal(V.score(t, 0), 30); assert.equal(V.score(t, 1), 30); assert.equal(V.score(t, 3), 90); assert.equal(V.score(t, 9), 150);
});
test('all 40 levels can be won without anyone flying back', () => {
  assert.equal(window.LEVELS.length, 40);
  window.LEVELS.forEach((r, i) => { let s = V.start(unpack(r)); for (const m of V.solve(s)) s = V.play(s, m).s; assert.equal(s.over, 'win', 'level ' + (i + 1)); assert.equal(s.waste, 0, 'level ' + (i + 1)); });
});
