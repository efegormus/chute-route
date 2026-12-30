// Builds the 40 levels: makes hundreds of candidates per level and keeps the one whose simulated win rate is closest to target.
// Candidates that one simple trick (always board the farthest traveler first) solves too easily are penalised.
import '../www/engine.js'; import fs from 'fs'; const V=globalThis.Engine;
const T=[ // [target win rate, settings]
 [1,{colors:2,trips:1,route:[2,2],cap:[3,3],queues:2}],
 [.85,{colors:2,trips:2,route:[2,2],cap:[3,3],queues:2,spare:1}],
 [.8,{colors:3,trips:2,route:[3,3],cap:[4,4],queues:3,spare:1}],
 [.75,{colors:3,trips:3,route:[2,3],cap:[4,4],queues:3,spare:2}],
 [.6,{colors:3,trips:3,route:[3,3],cap:[4,4],queues:3,spare:2}],
 [.85,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:3,spare:3,bags:.3}], // 6 luggage
 [.7,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:4,spare:3,bags:.2}],
 [.6,{colors:4,trips:4,route:[3,3],cap:[4,5],queues:4,spare:4}],
 [.55,{colors:4,trips:4,route:[3,3],cap:[4,5],queues:4,spare:3,bags:.15}],
 [.32,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:4,spare:3,bags:.15}],
 [.8,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:3,spare:3,umb:.35}], // 11 umbrella
 [.65,{colors:4,trips:4,route:[3,3],cap:[4,5],queues:4,spare:4,umb:.3}],
 [.55,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:4,spare:4,umb:.3,bags:.15}],
 [.45,{colors:4,trips:5,route:[3,3],cap:[4,5],queues:4,spare:4,umb:.35}],
 [.75,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:3,spare:3,cats:1}], // 15 cat
 [.6,{colors:4,trips:4,route:[3,3],cap:[4,5],queues:4,spare:4,cats:1}],
 [.5,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:5,spare:4,cats:2}],
 [.6,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:4,spare:4,cats:1,umb:.2}],
 [.4,{colors:4,trips:5,route:[3,4],cap:[5,5],queues:5,spare:4,cats:1,umb:.2,bags:.15}],
 [.22,{colors:5,trips:5,route:[3,4],cap:[5,5],queues:5,spare:4,cats:2,umb:.2}],
 [.78,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:4,spare:3,pairs:1}], // 21 hand in hand
 [.65,{colors:4,trips:4,route:[3,3],cap:[5,5],queues:4,spare:4,pairs:2}],
 [.55,{colors:4,trips:4,route:[3,4],cap:[5,6],queues:5,spare:4,pairs:2,umb:.2}],
 [.45,{colors:4,trips:5,route:[3,4],cap:[5,5],queues:4,spare:4,pairs:1,bags:.2}],
 [.35,{colors:5,trips:5,route:[3,4],cap:[5,6],queues:5,spare:4,pairs:2,cats:1}],
 [.8,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:3,spare:3,car:1}], // 26 cargo plane
 [.65,{colors:4,trips:4,route:[3,3],cap:[5,5],queues:4,spare:4,car:1}],
 [.55,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:4,spare:4,car:2,bags:.15}],
 [.42,{colors:4,trips:5,route:[3,4],cap:[5,6],queues:5,spare:4,car:1,umb:.2,cats:1}],
 [.22,{colors:5,trips:5,route:[3,4],cap:[5,6],queues:5,spare:4,car:2,pairs:1,bags:.15}],
 [.75,{colors:3,trips:3,route:[3,3],cap:[4,5],queues:4,spare:3,clock:1}], // 31 tight connection
 [.6,{colors:4,trips:4,route:[3,3],cap:[5,5],queues:4,spare:4,clock:2}],
 [.5,{colors:4,trips:4,route:[3,4],cap:[5,5],queues:5,spare:4,clock:2,cats:1}],
 [.42,{colors:4,trips:5,route:[3,4],cap:[5,6],queues:5,spare:4,clock:2,car:1}],
 [.55,{colors:4,trips:4,route:[3,4],cap:[5,6],queues:5,spare:4,clock:1,pairs:2}],
 [.45,{colors:5,trips:5,route:[3,4],cap:[5,5],queues:5,spare:4,car:1,pairs:2}],
 [.35,{colors:5,trips:5,route:[3,4],cap:[5,6],queues:5,spare:4,clock:2,car:2,bags:.2}],
 [.42,{colors:4,trips:6,route:[3,4],cap:[5,6],queues:5,spare:5,car:1,umb:.2,cats:1,clock:1}],
 [.28,{colors:5,trips:6,route:[3,4],cap:[5,6],queues:5,spare:5,car:2,pairs:1,bags:.15,clock:1}],
 [.15,{colors:5,trips:6,route:[4,5],cap:[6,6],queues:5,spare:4,car:2,pairs:2,umb:.2,cats:1,clock:1}],
];
const EL={0:{q:['0 1','0'],f:['N3:10']},1:null};
const pack=l=>({q:l.q.map(a=>a.map(p=>[p.c,p.w>1?'b':'',p.u?'u':'',p.l?p.l:'',p.d?'t'+p.d:''].join('')).join(' ')),f:l.f.map(f=>f.t+f.cap+':'+f.route.join('')),...(l.cat.some(x=>x)?{cat:l.cat}:{})});
const out=[],rep=[];
T.forEach(([goal,p],i)=>{
  const r=V.rng(1000+i*77);let best=null;
  for(let k=0;k<900;k++){const l=V.make(p,r);if(!l)continue;
    const L=l.q.map(a=>a.length);if(Math.max(...L)-Math.min(...L)>3)continue;
    const a=V.rate(l,r,80);let e=Math.abs(a.win-goal);if(e>.12&&best)continue;
    const b=V.rate(l,r,500);e=Math.abs(b.win-goal);
    
    b.trick=i>3?V.rate(l,r,150,1).win:0;e+=Math.max(0,b.trick-goal-.12);
    const same=new Set(l.f.map(f=>f.route.join())).size;e+=same<Math.min(p.trips,3)&&i>3?.1:0;
    if(!best||e<best.e)best={e,l,b};if(best.e<.008)break}
  const s=V.solve(V.start(best.l));let st=V.start(best.l);for(const m of s)st=V.play(st,m).s;
  if(st.over!=='win'||st.waste)throw Error('L'+(i+1));
  out.push(EL[i]||pack(best.l));rep.push({n:i+1,target:goal,win:+best.b.win.toFixed(2),perfect:+best.b.clean.toFixed(2),trick:+best.b.trick.toFixed(2),people:best.l.q.flat().length,planes:best.l.f.length,moves:s.length,maxq:Math.max(...best.l.q.map(a=>a.length))});
});
fs.writeFileSync(new URL('../www/levels.js',import.meta.url),`/* Made by tools/build.mjs. Traveler: stop + b(ag) u(mbrella) e#(hand in hand) t#(flight limit). Plane: type+seats:route */\nwindow.LEVELS = [\n${out.map(x=>'  '+JSON.stringify(x)).join(',\n')}\n];\n`);
fs.writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify(rep));console.table(rep);
