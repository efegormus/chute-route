from ui import *
def main(b):
    pg=page(b,{'fast':True,'open':40})
    # play whole levels with the solver
    r=pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),cv=document.getElementById('c'),E=document.getElementById('end'),bad=[];const go=async(n,d)=>{if(E.open)document.getElementById('eB').click();o.begin(n,d);for(let i=0;i<6;i++)document.getElementById('sayB').click();for(const m of o.V.solve(o.st)){while(o.busy){cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(30)}o.act(m)}const t=performance.now();while(!E.open&&performance.now()-t<20000)await W(30);if(o.st.over!=='win'||o.st.waste||document.querySelectorAll('#eStars .on').length!==3)bad.push([n,d,o.st.over,o.st.waste])};
      for(const n of [0,1,4,9,14,19,24,29,30,34,39,40,47])await go(n);for(const d of ['2026-12-31','2027-01-01','2027-01-02','2027-01-03'])await go(0,d);return bad}""");check('solver wins every level with three stars',not r,r)
    r=pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),cv=document.getElementById('c'),E=document.getElementById('end');let n={act:0,off:0,undo:0,cut:0,size:0,rescue:0,end:0,check:0},bad=[];
      const check=tag=>{n.check++;const s=o.st,A=o.acts;for(const q of o.lv.q)for(const p of q){const a=A.get(p.id),w=s.deck.includes(p)?'plane':(s.bench.includes(p)||o.lv.q.some((q,i)=>q.indexOf(p)>=s.heads[i]))?'quay':'gone';if(a.sp!==w||a.busy||(w!=='gone'&&Math.abs(a.sc-1)>.01))bad.push([tag,p.id,a.sp,w,a.busy,a.sc])}};
      for(const lv of [9,19,29,36,39,42]){if(E.open)document.getElementById('eB').click();o.begin(lv);for(let i=0;i<6;i++)document.getElementById('sayB').click();
        for(let k=0;k<45;k++){const r=Math.random();if(E.open){n.end++;if(o.st.over==='win')break;document.getElementById('eA').click();n.rescue++;await W(500);check('rescue');continue}
          if(o.busy){if(r<.25){o.undo();n.cut++}else{cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(120);if(r>.93){window.dispatchEvent(new Event('resize'));n.size++}}}
          else if(o.st.over)await W(100);
          else if(r<.12&&o.st.deck.length){const i=Math.floor(Math.random()*o.st.deck.length);if(!o.acts.get(o.st.deck[i].id).busy){const[x,y]=o.seatXY(i);cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y}));n.off++}}
          else if(r<.2){o.undo();n.undo++}else{const m=o.V.moves(o.st);o.act(m.length?m[Math.floor(Math.random()*m.length)]:{h:1});n.act++}
          await W(Math.random()*160);if(k%6===5){let t=0;while(o.busy&&t++<200){cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(40)}await W(750);if(!o.busy&&!o.st.over)check('between')}}}
      return [n,bad.slice(0,6)]}""");print('    random play',r[0]);check('screen and state agree under random play',not r[1],r[1]);check('no script errors',not pg.errs,pg.errs[:3])
if __name__=='__main__': run(main)
