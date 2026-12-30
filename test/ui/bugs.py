from ui import *
def main(b):
    pg=page(b)
    skip="()=>{for(let i=0;i<5;i++)document.getElementById('sayB').click()}"
    def beg(n,ms=1300): pg.evaluate("n=>{const e=document.getElementById('end');if(e.open)document.getElementById('eB').click();__game.begin(n)}",n);pg.evaluate(skip);pg.wait_for_timeout(ms)
    A="()=>typeof __game.acts==='undefined'?null:[...__game.acts.values()].map(a=>[a.p.id,a.sp,a.busy?1:0,Math.round(a.x),Math.round(a.y),+a.sc.toFixed(2)])"
    # 1 undo while boarding
    beg(9);pg.evaluate("()=>{const o=__game;const m=o.V.moves(o.st);o.act(m[0]);setTimeout(()=>o.undo(),120)}");pg.wait_for_timeout(1300)
    n=[a for a in pg.evaluate(A) if a[1]=='plane'];check('undo while boarding leaves no ghost traveler',not n,n)
    # 2 undo during the opening animation
    beg(9,30);pg.evaluate("()=>{const o=__game;o.act(o.V.moves(o.st)[0]);setTimeout(()=>o.undo(),60)}");pg.wait_for_timeout(1500)
    n=[a for a in pg.evaluate(A) if a[5]!=1];check('undo at the start leaves nobody shrunken',not n,n)
    # 3 resize during a flight
    beg(9);pg.evaluate("()=>{const o=__game;for(const m of o.V.solve(o.st)){if(o.busy)break;o.act(m)}}");pg.wait_for_timeout(900);k=len([a for a in pg.evaluate(A) if a[1]=='plane']);pg.set_viewport_size({'width':390,'height':780});pg.wait_for_timeout(60);k2=len([a for a in pg.evaluate(A) if a[1] in('plane','world')]);check('resize during a flight keeps the travelers',k2>=k,(k,k2));pg.set_viewport_size({'width':390,'height':844})
    # 4 undo during a flight
    pg.wait_for_timeout(100);dis=pg.evaluate("document.getElementById('bUndo').disabled");check('a flight can be undone',not dis)
    if not dis:
        pg.click('#bUndo');pg.wait_for_timeout(900);s=pg.evaluate("[__game.st.f,__game.busy,__game.st.deck.length]");f=len([a for a in pg.evaluate(A) if a[1]=='plane']);check('undoing a flight restores the state',s[0]==0 and not s[1] and f==s[2],(s,f))
    # 5 tap a traveler on board
    beg(9);pg.evaluate("()=>{const o=__game;o.V.solve(o.st).slice(0,3).forEach(m=>o.act(m))}");pg.wait_for_timeout(1000)
    q=pg.evaluate("()=>{const o=__game;return o.seatXY?o.seatXY(1):null}")
    if q: pg.touchscreen.tap(*q);pg.wait_for_timeout(700);l=pg.evaluate("__game.st.deck.length");f=len([a for a in pg.evaluate(A) if a[1]=='plane']);check('tapping someone on board lets them off',l==1 and f==1,(l,f))
    else: check('tapping someone on board lets them off',False,'missing')
    # 6 Esc on the end card
    beg(0);pg.evaluate("()=>{const o=__game;o.V.solve(o.st).forEach(m=>o.act(m))}");pg.wait_for_function("document.getElementById('end').open",timeout=15000);pg.keyboard.press('Escape');pg.wait_for_timeout(200);pg.keyboard.press('Escape');pg.wait_for_timeout(200);check('Esc on the end card does not strand the player',pg.evaluate("document.getElementById('end').open"))
    # 7 the daily keeps the half-played story level; hints are remembered
    beg(9);pg.evaluate("()=>{const o=__game;o.act(o.V.solve(o.st)[0])}");pg.wait_for_timeout(600);pg.click('#bHint');pg.wait_for_timeout(100)
    pg.evaluate("()=>{const o=__game;o.begin(0,'2026-12-30')}");pg.wait_for_timeout(500);pg.reload();pg.wait_for_timeout(500);pg.click('#tPlay');pg.wait_for_timeout(900);r=pg.evaluate("[document.getElementById('hName').textContent,__game.st.deck.length,__game.hinted]");check('the daily keeps the half-played level',r[0].startswith('Level 10') and r[1]>=1,r);check('a used hint survives a reload',r[2] is True)
    # 8 undo after losing goes back to a winnable moment
    beg(4);pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));let k=0;while(!o.st.over&&k++<60){while(o.busy)await W(40);if(o.st.over)break;const ms=o.V.moves(o.st);const bad=ms.find(m=>{const s=o.V.play(o.st,m).s;return !s.over||s.over==='lose'?o.V.solve(s)===null:false});o.act(bad||ms[0]||{h:1})}}""");pg.wait_for_function("document.getElementById('end').open",timeout=30000);pg.click('#eA');pg.wait_for_timeout(500);r=pg.evaluate("()=>{const r=__game.V.solve(__game.st);return r?r.length:null}");check('undo after losing reaches a winnable state',bool(r),r)
    # 9 hand in hand + umbrella
    n=pg.evaluate("LEVELS.map((l,i)=>/ue\\d/.test(l.q.join(' '))?i+1:0).filter(x=>x)");check('no hidden pair under an umbrella',not n,n)
    # 10 wrong message on tap
    beg(0);pg.evaluate("()=>{const o=__game;const s=o.V.solve(o.st);o.act(s[0]);o.act(s[1]);o.act({h:1})}");pg.wait_for_timeout(100);t=pg.inner_text('#live');check('the tutorial message is right','Tokyo' not in t,t)
    check('no script errors',not pg.errs,pg.errs)
if __name__=='__main__': run(main)
