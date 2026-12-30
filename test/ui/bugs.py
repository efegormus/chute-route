from playwright.sync_api import sync_playwright
import subprocess,time
srv=subprocess.Popen(['python3','test/ui/serve.py']);time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},has_touch=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e.stack[:400]));pg.goto('http://127.0.0.1:8124/index.html');pg.wait_for_timeout(500)
    skip="()=>{for(let i=0;i<5;i++)document.getElementById('sayB').click()}"
    def beg(n,ms=1300): pg.evaluate("n=>{const e=document.getElementById('end');if(e.open)document.getElementById('eB').click();__game.begin(n)}",n);pg.evaluate(skip);pg.wait_for_timeout(ms)
    def chk(n,ok,x=''): print('TAMAM' if ok else 'HATA ',n,x)
    A="()=>typeof __game.acts==='undefined'?null:[...__game.acts.values()].map(a=>[a.p.id,a.sp,a.busy?1:0,Math.round(a.x),Math.round(a.y),+a.sc.toFixed(2)])"
    # 1 binerken geri al
    beg(9);pg.evaluate("()=>{const o=__game;const m=o.V.moves(o.st);o.act(m[0]);setTimeout(()=>o.undo(),120)}");pg.wait_for_timeout(1300)
    n=[a for a in pg.evaluate(A) if a[1]=='plane'];chk('binerken geri al: hayalet yolcu',not n,n)
    # 2 bölüm başı canlanırken geri al
    beg(9,30);pg.evaluate("()=>{const o=__game;o.act(o.V.moves(o.st)[0]);setTimeout(()=>o.undo(),60)}");pg.wait_for_timeout(1500)
    n=[a for a in pg.evaluate(A) if a[5]!=1];chk('açılışta geri al: küçük kalan yolcu',not n,n)
    # 3 sefer sırasında ekran boyutu
    beg(9);pg.evaluate("()=>{const o=__game;for(const m of o.V.solve(o.st)){if(o.busy)break;o.act(m)}}");pg.wait_for_timeout(900);k=len([a for a in pg.evaluate(A) if a[1]=='plane']);pg.set_viewport_size({'width':390,'height':780});pg.wait_for_timeout(60);k2=len([a for a in pg.evaluate(A) if a[1] in('plane','world')]);chk('sefer ortasında ekran değişimi: yolcular kaybolmasın',k2>=k,(k,k2));pg.set_viewport_size({'width':390,'height':844})
    # 4 sefer sırasında geri al
    pg.wait_for_timeout(100);dis=pg.evaluate("document.getElementById('bUndo').disabled");chk('sefer sırasında geri alınabilir',not dis)
    if not dis:
        pg.click('#bUndo');pg.wait_for_timeout(900);s=pg.evaluate("[__game.st.f,__game.busy,__game.st.deck.length]");f=len([a for a in pg.evaluate(A) if a[1]=='plane']);chk('  durum doğru',s[0]==0 and not s[1] and f==s[2],(s,f))
    # 5 vapurdaki yolcuya dokun
    beg(9);pg.evaluate("()=>{const o=__game;o.V.solve(o.st).slice(0,3).forEach(m=>o.act(m))}");pg.wait_for_timeout(1000)
    q=pg.evaluate("()=>{const o=__game;return o.seatXY?o.seatXY(1):null}")
    if q: pg.touchscreen.tap(*q);pg.wait_for_timeout(700);l=pg.evaluate("__game.st.deck.length");f=len([a for a in pg.evaluate(A) if a[1]=='plane']);chk('vapurdan indirme',l==1 and f==1,(l,f))
    else: chk('vapurdan indirme',False,'özellik yok')
    # 6 bitiş kartında Esc
    beg(0);pg.evaluate("()=>{const o=__game;o.V.solve(o.st).forEach(m=>o.act(m))}");pg.wait_for_function("document.getElementById('end').open",timeout=15000);pg.keyboard.press('Escape');pg.wait_for_timeout(200);pg.keyboard.press('Escape');pg.wait_for_timeout(200);chk('bitiş kartında Esc oyunu kilitlemesin',pg.evaluate("document.getElementById('end').open"))
    # 7 günlük, hikâye bölümünün kaydını silmesin; ipucu kaydı
    beg(9);pg.evaluate("()=>{const o=__game;o.act(o.V.solve(o.st)[0])}");pg.wait_for_timeout(600);pg.click('#bHint');pg.wait_for_timeout(100)
    pg.evaluate("()=>{const o=__game;o.begin(0,'2026-12-30')}");pg.wait_for_timeout(500);pg.reload();pg.wait_for_timeout(500);pg.click('#tPlay');pg.wait_for_timeout(900);r=pg.evaluate("[document.getElementById('hName').textContent,__game.st.deck.length,__game.hinted]");chk('günlük sefer yarım bölümü silmesin',r[0].startswith('Level 10') and r[1]>=1,r);chk('çıkıp girince ipucu unutulmasın',r[2] is True)
    # 8 kaybedince geri al, kazanılabilir ana dönsün
    beg(4);pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));let k=0;while(!o.st.over&&k++<60){while(o.busy)await W(40);if(o.st.over)break;const ms=o.V.moves(o.st);const bad=ms.find(m=>{const s=o.V.play(o.st,m).s;return !s.over||s.over==='lose'?o.V.solve(s)===null:false});o.act(bad||ms[0]||{h:1})}}""");pg.wait_for_function("document.getElementById('end').open",timeout=30000);pg.click('#eA');pg.wait_for_timeout(500);r=pg.evaluate("()=>{const r=__game.V.solve(__game.st);return r?r.length:null}");chk('kaybedince geri al kurtarılabilir ana döner',bool(r),r)
    # 9 el ele + şemsiye
    n=pg.evaluate("LEVELS.map((l,i)=>/ue\\d/.test(l.q.join(' '))?i+1:0).filter(x=>x)");chk('şemsiye altında gizli el ele çift yok',not n,n)
    # 10 dokununca yanlış mesaj
    beg(0);pg.evaluate("()=>{const o=__game;const s=o.V.solve(o.st);o.act(s[0]);o.act(s[1]);o.act({h:1})}");pg.wait_for_timeout(100);t=pg.inner_text('#live');chk('eğitim mesajı doğru','Tokyo' not in t,t)
    b.close()
srv.kill()
