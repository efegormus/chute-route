/* Rules engine and solver. Knows nothing about the screen: the game and the level builder (Node) share this file.

   Passenger : { id, c: stop, w: seats (1|2), u: under an umbrella, l: hand-in-hand id, d: must be home within d flights }
   Plane     : { cap, route: [stop...], t: 'N' one door | 'C' cargo plane, boards at the nose and drops at the tail }
   Level     : { q: [[passenger...]...], f: [plane...], cat: [queue locked for n flights...] }

   One rule: whoever is closest to the exit jumps first.
   N: the last one in is closest. C: the first one in is closest. */
(function (root) {
  'use strict';

  function start(level) {
    return { lv: level, heads: level.q.map(() => 0), bench: [], deck: [], f: 0, home: 0, waste: 0, over: null };
  }
  const copy = s => ({ ...s, heads: s.heads.slice(), bench: s.bench.slice(), deck: s.deck.slice() });

  const ferry = s => s.lv.f[s.f];
  const weight = a => { let n = 0; for (const p of a) n += p.w; return n; };
  const free = s => (ferry(s) ? ferry(s).cap - weight(s.deck) : 0);
  /* Empty seats that count as waste. Gift seats (x: tailwind, extra seat) may stay empty, so a gift can never cost a star */
  const empty = s => Math.max(0, free(s) - (ferry(s).x || 0));
  const locked = (s, i) => (s.lv.cat && s.lv.cat[i] ? Math.max(0, s.lv.cat[i] - s.f) : 0);
  const front = (s, i) => s.lv.q[i][s.heads[i]];

  const waiting = s => { const a = s.bench.slice(); s.lv.q.forEach((q, i) => { for (let k = s.heads[i]; k < q.length; k++) a.push(q[k]); }); return a; };
  function onPier(s) {
    let n = weight(s.bench);
    s.lv.q.forEach((q, i) => { for (let k = s.heads[i]; k < q.length; k++) n += q[k].w; });
    return n;
  }
  /* Lives = every seat left minus everyone still waiting. Below zero, someone is certain to be left behind. */
  function spare(s) {
    let seats = free(s);
    for (let k = s.f + 1; k < s.lv.f.length; k++) seats += s.lv.f[k].cap;
    return seats - onPier(s);
  }

  /* Flies the route: who jumps at each stop, who is stuck inside */
  function sail(deck, f) {
    let d = deck.slice(); const stops = [];
    for (const c of f.route) {
      let off = [];
      if (f.o) { off = d.filter(p => p.c === c); d = d.filter(p => p.c !== c); } // side door open: nobody is in anybody's way
      else
      while (d.length && (f.t === 'C' ? d[0] : d[d.length - 1]).c === c) off.push(f.t === 'C' ? d.shift() : d.pop());
      stops.push({ c, off });
    }
    return { stops, back: d };
  }

  /* Seats taken by everyone who would fly back. Same rule as sail, without building the stop list: the solver asks this constantly */
  function stuck(d, f) {
    let a = 0, b = d.length, n = 0;
    if (f.o) { for (const p of d) if (!f.route.includes(p.c)) n += p.w; return n; }
    for (const c of f.route) if (f.t === 'C') { while (a < b && d[a].c === c) a++; } else while (b > a && d[b - 1].c === c) b--;
    for (; a < b; a++) n += d[a].w;
    return n;
  }

  /* The passenger at the front of queue i, with their hand-in-hand partner if any */
  function group(s, i) {
    if (locked(s, i)) return { why: 'cat' };
    const p = front(s, i);
    if (!p) return { why: 'empty' };
    const from = [i], who = [p];
    if (p.l) {
      const j = s.lv.q.findIndex((q, k) => k !== i && q.some(x => x.l === p.l));
      const m = j >= 0 ? front(s, j) : null;
      if (!m || m.l !== p.l || locked(s, j)) return { why: 'pair', other: j };
      from.push(j); who.push(m);
    }
    if (weight(who) > free(s)) return { why: 'seat' };
    return { who, from };
  }

  /* Moves: {q:i} from a queue, {b:i} from the lounge, {h:1} take off now, {s:1} extra seat, {o:1} side door */
  function can(s, m) {
    if (s.over || !ferry(s)) return { why: 'over' };
    if (m.h) return { ok: 1 };
    if (m.s) return ferry(s).cap < 7 ? { ok: 1 } : { why: 'big' };
    if (m.o) return ferry(s).o ? { why: 'open' } : { ok: 1 };
    if (m.b !== undefined) {
      const p = s.bench[m.b];
      return !p ? { why: 'empty' } : p.w > free(s) ? { why: 'seat' } : { who: [p], from: ['b'] };
    }
    return group(s, m.q);
  }

  function play(s0, m) {
    const g = can(s0, m);
    if (g.why) return { s: s0, why: g.why, other: g.other };
    const s = copy(s0), ev = {};
    if (m.s || m.o) { // helpers change only the plane at the gate, in this state's own copy of the level, so undo just works
      s.lv = { ...s.lv, f: s.lv.f.map((f, i) => i !== s.f ? f : m.s ? { ...f, cap: f.cap + 1, x: (f.x || 0) + 1 } : { ...f, o: 1 }) }; ev.help = 1; return { s, ev };
    }
    if (!m.h) {
      ev.board = g.who; ev.from = g.from;
      if (m.b !== undefined) s.bench.splice(m.b, 1); else for (const i of g.from) s.heads[i]++;
      s.deck.push(...g.who);
    }
    if (m.h || free(s) === 0 || onPier(s) === 0) depart(s, ev);
    return { s, ev };
  }

  function depart(s, ev) {
    const f = ferry(s), left = onPier(s), r = sail(s.deck, f);
    ev.trip = { f, n: s.f, deck: s.deck.slice(), ...r };
    const back = weight(r.back);
    s.home += s.deck.length - r.back.length;
    s.waste += back + (left || back ? empty(s) : 0);
    s.bench.push(...r.back);
    s.deck = [];
    s.f++;
    if (waiting(s).some(p => p.d && s.f >= p.d)) { s.over = 'lose'; s.late = 1; }
    else if (onPier(s) === 0) s.over = 'win';
    else if (s.f >= s.lv.f.length || spare(s) < 0) s.over = 'lose';
  }

  function moves(s) {
    const out = [], seen = {};
    if (s.over) return out;
    s.lv.q.forEach((q, i) => { if (!group(s, i).why) out.push({ q: i }); });
    s.bench.forEach((p, i) => {
      const k = p.c + '/' + p.w + '/' + (p.d || 0);
      if (!seen[k] && p.w <= free(s)) { seen[k] = 1; out.push({ b: i }); }
    });
    return out;
  }

  const tag = p => p.c + (p.w > 1 ? 'x' : '') + (p.d ? 't' + p.d : '');
  const key = s => s.f + '|' + s.heads.join() + '|' + s.deck.map(tag).join('.') + '|' + s.bench.map(tag).sort().join('.');

  /* Finds the least wasteful win by raising the waste budget from 0. Returns moves | null (no win) | undefined (gave up) */
  function solve(s0, opt) {
    const o = opt || {}, max = Math.min(o.budget ?? 99, Math.max(0, spare(s0)));
    let nodes = 0;
    const limit = o.nodes || 150000;
    for (let budget = 0; budget <= max; budget++) {
      const dead = new Set(), path = [], cap = s0.waste + budget;
      const go = s => {
        if (s.over) return s.over === 'win' && s.waste <= cap;
        if (++nodes > limit) return false;
        const lost = s.waste + stuck(s.deck, ferry(s));
        if (lost > cap) return false;
        const k = key(s) + '|' + s.waste; // with gift seats two routes to the same board can differ in waste
        if (dead.has(k)) return false;
        const list = moves(s);
        if (lost + empty(s) <= cap) list.push({ h: 1 });
        for (const m of list) {
          path.push(m);
          if (go(play(s, m).s)) return true;
          path.pop();
        }
        dead.add(k);
        return false;
      };
      if (go(s0)) return path;
      if (nodes > limit) return undefined;
    }
    return null;
  }

  /* A simulated casual player. Avoids moves that trap someone; with probability `skill` also boards the
     farthest traveler first. Its win rate is how level difficulty is measured. */
  function bot(level, rnd, skill) {
    let s = start(level), n = 0;
    while (!s.over && n++ < 300) {
      const list = moves(s), f = ferry(s);
      if (!list.length) { s = play(s, { h: 1 }).s; continue; }
      const now = stuck(s.deck, f);
      const far = p => { const i = f.route.indexOf(p.c); return f.t === 'C' ? f.route.length - i : i; };
      const scored = list.map(m => {
        const who = can(s, m).who;
        return { m, hurt: stuck(s.deck.concat(who), f) - now, far: Math.min(...who.map(far)) };
      });
      let pick = scored.filter(x => x.hurt <= 0);
      if (!pick.length) pick = scored;
      else if (rnd() < skill) { const top = Math.max(...pick.map(x => x.far)); pick = pick.filter(x => x.far === top); }
      s = play(s, pick[Math.floor(rnd() * pick.length)].m).s;
    }
    return s;
  }
  function rate(level, rnd, n, skill) {
    let win = 0, clean = 0;
    for (let i = 0; i < n; i++) { const s = bot(level, rnd, skill ?? 0.8); if (s.over === 'win') { win++; if (!s.waste) clean++; } }
    return { win: win / n, clean: clean / n };
  }

  /* A perfect flight: full (gift seats aside) and nobody came back */
  const perfect = t => !t.back.length && weight(t.deck) >= t.f.cap - (t.f.x || 0);

  function rng(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* Level generator: builds perfect flights first, then deals that boarding order into the queues.
     Every level therefore has at least one solution where nobody flies back. */
  function make(p, rnd) {
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const all = shuffle([0, 1, 2, 3, 4]).slice(0, p.colors), f = [], seq = [];
    let id = 1;
    for (let k = 0; k < p.trips; k++) {
      const n = Math.min(p.colors, int(p.route[0], p.route[1])), route = shuffle(all.slice()).slice(0, n);
      const cap = int(p.cap[0], p.cap[1]), t = p.car && (k === p.trips - 1 ? p.car > 1 : rnd() < 0.45) ? 'C' : 'N';
      f.push({ cap, route, t });
      let seats = k === p.trips - 1 ? cap - (p.spare || 0) : cap;
      const load = [];
      for (let g = 0; seats > 0; g++) {
        const w = p.bags && seats > 1 && rnd() < p.bags ? 2 : 1;
        load.push({ c: g < n && g < cap - 1 ? route[g] : route[int(0, n - 1)], w, k }); seats -= w;
      }
      load.sort((a, b) => (route.indexOf(b.c) - route.indexOf(a.c)) * (t === 'C' ? -1 : 1));
      seq.push(...load);
    }
    const q = Array.from({ length: p.queues }, () => []), cat = q.map(() => 0);
    for (let i = 0; i < (p.cats || 0); i++) cat[p.queues - 1 - i] = int(1, Math.min(2, p.trips - 1));
    let pairs = p.pairs || 0, prev = null;
    for (const x of seq) {
      const o = x.o = { id: id++, c: x.c, w: x.w };
      const ok = q.map((a, i) => i).filter(i => cat[i] <= x.k && q[i].length < (p.max || 7));
      if (!ok.length) return null;
      ok.sort((a, b) => q[a].length - q[b].length);
      const at = ok[Math.floor(Math.pow(rnd(), 1.5) * ok.length)];
      if (pairs && prev && prev.k === x.k && prev.at !== at && !prev.o.l && prev.o.w + o.w < 4 && rnd() < 0.3) { prev.o.l = o.l = 'e' + pairs; pairs--; delete prev.o.u; }
      if (p.umb && q[at].length && rnd() < p.umb && !o.l) o.u = 1;
      q[at].push(o); prev = { o, at, k: x.k };
    }
    if (p.clock) { // tight connections: give a few travelers a flight limit the perfect plan still meets
      const late = seq.map((x, i) => ({ x, o: x.o })).filter(z => z.x.k < p.trips - 1 && !z.o.u && !z.o.l); shuffle(late);
      if (late.length < p.clock) return null; for (const z of late.slice(0, p.clock)) z.o.d = z.x.k + 1;
    }
    if (pairs || q.some(a => !a.length)) return null;
    if (p.umb && !q.some(a => a.some(x => x.u))) return null;
    if (p.bags && !q.some(a => a.some(x => x.w > 1))) return null;
    if (p.car && !f.some(x => x.t === 'C')) return null;
    return { q, f, cat };
  }

  /* Distance from the target difficulty. Levels that one simple trick solves are penalised. */
  function miss(l, r, goal) { const e = Math.abs(rate(l, r, 50).win - goal); return e > .15 ? e : e + Math.max(0, rate(l, r, 40, 1).win - goal - .15); }
  /* Stop k of a nonstop run. The seed decides everything, so two players with the same seed fly the same run.
     It starts gently, then grows, loses spare seats and mixes in the twists. */
  function leg(seed, k) {
    const r = rng((seed * 7919 + k * 104729 + 17) >>> 0), goal = [.9, .8, .7, .6, .5, .42, .36, .3, .26][k] ?? Math.max(.12, .24 - (k - 9) * .02);
    const mix = k < 3 ? {} : [{ bags: .2 }, { umb: .25 }, { car: 1 }, { cats: 1 }, { pairs: 1 }, { clock: 1 }, { car: 2, bags: .15 }, { cats: 2, umb: .2 }][Math.floor(r() * 8)];
    const p = { colors: k < 3 ? 3 : k < 8 ? 4 : 5, trips: k < 1 ? 2 : k < 5 ? 3 : 4, route: k < 1 ? [2, 3] : k < 6 ? [3, 3] : [3, 4], cap: k < 2 ? [4, 4] : k < 6 ? [4, 5] : [5, 6], queues: k < 3 ? 3 : k < 9 ? 4 : 5, spare: k < 1 ? 2 : k < 7 ? 3 : 2, ...mix };
    let best = null;
    for (let i = 0; i < 400 && (i < 40 || !best); i++) { const l = make(p, r); if (!l) continue; const e = miss(l, r, goal); if (!best || e < best.e) best = { e, l }; if (e < .04) break; }
    return best.l;
  }
  const POINTS = 10, TOP = 5; // a traveler is worth 10 points, times the perfect flights in a row, five at most
  const score = (t, row) => (t.f ? t.stops.reduce((n, s) => n + s.off.length, 0) : 0) * POINTS * Math.min(TOP, Math.max(1, row));

  root.Engine = { miss, leg, score, start, play, can, moves, solve, sail, spare, free, weight, onPier, perfect, waiting, locked, front, ferry, rate, bot, rng, make };
})(typeof globalThis !== 'undefined' ? globalThis : this);
