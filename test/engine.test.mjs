import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../www/engine.js';
const V = globalThis.Engine; globalThis.window = {}; (0, eval)(fs.readFileSync(new URL('../www/levels.js', import.meta.url), 'utf8'));
const unpack = r => { let id = 1; return { q: r.q.map(a => a.split(' ').map(x => { const m = /^(\d)(b?)(u?)(e\d+)?(?:t(\d))?$/.exec(x); assert.ok(m, 'bad token ' + x); return { id: id++, c: +m[1], w: m[2] ? 2 : 1, u: m[3] ? 1 : 0, l: m[4], d: +m[5] || 0 }; })), f: r.f.map(x => ({ t: x[0], cap: +x[1], route: [...x.slice(3)].map(Number) })), cat: r.cat || r.q.map(() => 0) }; };
const p = (c, more) => ({ id: Math.random(), c, w: 1, ...more });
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
test('all 40 levels can be won without anyone flying back', () => {
  assert.equal(window.LEVELS.length, 40);
  window.LEVELS.forEach((r, i) => { let s = V.start(unpack(r)); for (const m of V.solve(s)) s = V.play(s, m).s; assert.equal(s.over, 'win', 'level ' + (i + 1)); assert.equal(s.waste, 0, 'level ' + (i + 1)); });
});
