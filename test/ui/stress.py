from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True);pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(e.stack[:400]));pg.goto('http://127.0.0.1:8124/index.html');pg.evaluate("localStorage.setItem('chute-route-1',JSON.stringify({fast:true,open:40}))");pg.reload();pg.wait_for_timeout(500)
    # çözücüyle uçtan uca
    r=pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),cv=document.getElementById('c'),E=document.getElementById('end'),bad=[];const go=async(n,d)=>{if(E.open)document.getElementById('eB').click();o.begin(n,d);for(let i=0;i<6;i++)document.getElementById('sayB').click();for(const m of o.V.solve(o.st)){while(o.busy){cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(30)}o.act(m)}const t=performance.now();while(!E.open&&performance.now()-t<20000)await W(30);if(o.st.over!=='win'||o.st.waste||document.querySelectorAll('#eStars .on').length!==3)bad.push([n,d,o.st.over,o.st.waste])};
      for(const n of [0,1,4,9,14,19,24,29,30,34,39,40,47])await go(n);for(const d of ['2026-12-31','2027-01-01','2027-01-02','2027-01-03'])await go(0,d);return bad}""");print('uçtan uca kötü:',r)
    r=pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),cv=document.getElementById('c'),E=document.getElementById('end');let n={act:0,off:0,undo:0,cut:0,size:0,rescue:0,end:0,check:0},bad=[];
      const check=tag=>{n.check++;const s=o.st,A=o.acts;for(const q of o.lv.q)for(const p of q){const a=A.get(p.id),w=s.deck.includes(p)?'plane':(s.bench.includes(p)||o.lv.q.some((q,i)=>q.indexOf(p)>=s.heads[i]))?'quay':'gone';if(a.sp!==w||a.busy||(w!=='gone'&&Math.abs(a.sc-1)>.01))bad.push([tag,p.id,a.sp,w,a.busy,a.sc])}};
      for(const lv of [9,19,29,36,39,42]){if(E.open)document.getElementById('eB').click();o.begin(lv);for(let i=0;i<6;i++)document.getElementById('sayB').click();
        for(let k=0;k<45;k++){const r=Math.random();if(E.open){n.end++;if(o.st.over==='win')break;document.getElementById('eA').click();n.rescue++;await W(500);check('rescue');continue}
          if(o.busy){if(r<.25){o.undo();n.cut++}else{cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(120);if(r>.93){window.dispatchEvent(new Event('resize'));n.size++}}}
          else if(o.st.over)await W(100);
          else if(r<.12&&o.st.deck.length){const i=Math.floor(Math.random()*o.st.deck.length);if(!o.acts.get(o.st.deck[i].id).busy){const[x,y]=o.seatXY(i);cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y}));n.off++}}
          else if(r<.2){o.undo();n.undo++}else{const m=o.V.moves(o.st);o.act(m.length?m[Math.floor(Math.random()*m.length)]:{h:1});n.act++}
          await W(Math.random()*160);if(k%6===5){let t=0;while(o.busy&&t++<200){cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}));await W(40)}await W(750);if(!o.busy&&!o.st.over)check('ara')}}}
      return [n,bad.slice(0,6)]}""");print('zorlama',r);print('hata',errs[:3])
    # görüntü: yolu kapanan yolcu uyarısı
    pg.evaluate("()=>{const e=document.getElementById('end');if(e.open)document.getElementById('eB').click();localStorage.clear()}");pg.reload();pg.wait_for_timeout(500);pg.evaluate("__game.begin(9)");pg.wait_for_timeout(1200)
    pg.evaluate("""()=>{const o=__game;for(let k=0;k<3;k++){const ms=o.V.moves(o.st),f=o.V.ferry(o.st);const m=ms.find(m=>{const s=o.V.play(o.st,m);return !s.ev.trip&&o.V.sail(s.s.deck,f).back.length})||ms[0];o.act(m);if(o.V.sail(o.st.deck,f).back.length)break}}""");pg.wait_for_timeout(1000);pg.screenshot(path='/tmp/x.png');b.close()
