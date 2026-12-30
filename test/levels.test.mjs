// Generated levels: endless levels up to 200 and 130 days of daily flights must exist, be winnable without waste, and stay fast.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../www/engine.js';
const V = globalThis.Engine, read = f => fs.readFileSync(new URL('../www/' + f, import.meta.url), 'utf8'); globalThis.window = {}; (0, eval)(read('levels.js'));
const src = read('game.js'), a = src.indexOf('/* ---------- Levels ---------- */'), b = src.indexOf('/* ---------- State ---------- */'); assert.ok(a > 0 && b > a);
const { levelAt, dailyLevel } = new Function('V', 'LEVELS', src.slice(a, b) + ';return { levelAt, dailyLevel }')(V, window.LEVELS);
let slow = 0;
const good = (name, make) => { const t = performance.now(), l = make(); slow = Math.max(slow, performance.now() - t); assert.ok(l && l.q.every(q => q.length), name); let s = V.start(l); const p = V.solve(s, { nodes: 220000 }); assert.ok(p, name + ' has no solution'); for (const m of p) s = V.play(s, m).s; assert.equal(s.over, 'win', name); assert.equal(s.waste, 0, name); };
test('levels 41 to 200', () => { for (let n = 40; n < 200; n++) good('level ' + (n + 1), () => levelAt(n)); });
test('130 days of daily flights', () => { const d = new Date(2026, 11, 25, 12); for (let i = 0; i < 130; i++) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); good(k, () => dailyLevel(k)); d.setDate(d.getDate() + 1); } });
test('no level takes long to build', () => { console.log('slowest', Math.round(slow), 'ms'); assert.ok(slow < 1500); });
