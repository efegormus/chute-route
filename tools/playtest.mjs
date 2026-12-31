// Reads play reports (Settings > Copy play report, one per line in a text file) and shows where people get stuck or stop.
// node tools/playtest.mjs reports.txt
import fs from 'node:fs'; import { fisher, difference, needed } from './abtest.mjs';
const all = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l.includes('CHUTE1 ')).map(l => JSON.parse(l.slice(l.indexOf('CHUTE1 ') + 7)));
if (!all.length) throw Error('No reports found. Each one starts with CHUTE1.');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '-', rows = [], levels = [...new Set(all.flatMap(r => Object.keys(r.log)))].filter(k => k !== 'd' && k !== 'r').map(Number).sort((a, b) => a - b);
for (const n of levels) {
  const r = all.map(p => p.log[n]).filter(x => x && x.s), sum = k => r.reduce((a, x) => a + (x[k] || 0), 0), won = r.filter(x => x.w).length;
  const quit = all.filter(p => p.log[n] && p.log[n].s && !p.log[n].w && !Object.keys(p.log).some(k => +k > n && p.log[k].s)).length;
  rows.push({ level: n, players: r.length, finished: pct(won, r.length), 'losses each': (sum('l') / r.length).toFixed(1), 'undos each': (sum('u') / r.length).toFixed(1), 'used a hint': pct(r.filter(x => x.h).length, r.length), 'seconds each': Math.round(sum('t') / r.length), 'stopped here': quit || '' });
}
console.log(`${all.length} players`); console.table(rows);
const next = d => { const x = new Date(d + 'T12:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
console.log('Came back the next day:', pct(all.filter(p => p.days.length && p.days.includes(next(p.days[0]))).length, all.length), '(only counts if everyone had the game for at least two days)');
const worst = rows.filter(r => r.players > 2).sort((a, b) => b['losses each'] - a['losses each'])[0]; if (worst) console.log('Hardest so far: level', worst.level);

/* A/B test of the two tutorials. The result to compare was chosen before the test: did the player reach level 5? See docs/EXPERIMENT.md */
const group = g => { const r = all.filter(p => p.ab === g); return { n: r.length, hit: r.filter(p => p.log[5] && p.log[5].s).length, lost: r.reduce((a, p) => a + [1, 2, 3, 4].reduce((s, n) => s + ((p.log[n] || {}).l || 0), 0), 0) }; }, A = group('A'), B = group('B');
if (A.n && B.n) {
  const [d, lo, hi] = difference(A.hit, A.n, B.hit, B.n), f = x => (x > 0 ? '+' : '') + Math.round(x * 100), p = fisher(A.hit, A.n, B.hit, B.n);
  console.log('\nTutorial test, players who reached level 5'); console.table({ 'A: rule first': { players: A.n, 'reached level 5': pct(A.hit, A.n), 'losses each, levels 1-4': (A.lost / A.n).toFixed(1) }, 'B: rule at first mistake': { players: B.n, 'reached level 5': pct(B.hit, B.n), 'losses each, levels 1-4': (B.lost / B.n).toFixed(1) } });
  console.log(`B minus A: ${f(d)} points, 95% interval ${f(lo)} to ${f(hi)}, p = ${p.toFixed(3)}`);
  console.log(p < .05 ? 'The difference is larger than chance would usually give.' : `Not conclusive. Seeing 60% become 75% takes about ${needed(.6, .75)} players in each group.`);
}
