from playwright.sync_api import sync_playwright
from PIL import Image
import subprocess,time
srv=subprocess.Popen(['python3','test/ui/serve.py']);time.sleep(1);errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True);pg=c.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(e.stack[:400]));pg.goto('http://127.0.0.1:8124/index.html')
    pg.evaluate("localStorage.setItem('chute-route-1',JSON.stringify({open:9,stars:{0:3,1:3,2:2,3:3},city:{0:12,1:44,2:8},stat:{home:41,row:2,cats:3}}))");pg.reload();pg.wait_for_timeout(2500);S=[]
    def shot(n): pg.screenshot(path=f'/tmp/q_{n}.png');S.append(n)
    skip="()=>{for(let i=0;i<5;i++)document.getElementById('sayB').click()}"
    shot('title');pg.click('#tHow');pg.wait_for_timeout(400);shot('how1');pg.evaluate("document.getElementById('how').scrollTop=1000");pg.wait_for_timeout(200);shot('how2');pg.evaluate("document.getElementById('how').scrollTop=9000");pg.wait_for_timeout(200);shot('how3');pg.click('#how [data-close]')
    pg.click('#tPass');pg.evaluate("document.getElementById('pass').scrollTop=9000");pg.wait_for_timeout(300);shot('mis');pg.click('#pass [data-close]')
    pg.evaluate("__game.begin(4)");pg.wait_for_timeout(1100);shot('goal')
    pg.evaluate("""()=>{const o=__game;for(let k=0;k<3;k++){const ms=o.V.moves(o.st),f=o.V.ferry(o.st);const m=ms.find(m=>{const s=o.V.play(o.st,m);return !s.ev.trip&&o.V.sail(s.s.deck,f).back.length})||ms[0];o.act(m);if(o.V.sail(o.st.deck,f).back.length)break}}""");pg.wait_for_timeout(1000);shot('badge')
    pg.evaluate("__game.begin(4)");pg.wait_for_timeout(900);pg.evaluate("async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));for(const m of o.V.solve(o.st)){while(o.busy)await W(40);o.act(m)}}");pg.wait_for_function("document.getElementById('end').open",timeout=40000);pg.wait_for_timeout(1700);shot('win')
    pg.evaluate("document.getElementById('eA').click()");pg.wait_for_timeout(300);pg.evaluate(skip);pg.click('#bSet');pg.wait_for_timeout(500);shot('set');pg.click('#set .big')
    pg.evaluate("""async()=>{const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));o.begin(0,k);for(let i=0;i<6;i++)document.getElementById('sayB').click();for(const m of o.V.solve(o.st)){while(o.busy)await W(40);o.act(m)}}""");pg.wait_for_function("document.getElementById('end').open",timeout=60000);pg.wait_for_timeout(1500);shot('dailywin')
    b.close();o=Image.new('RGB',(5*400,((len(S)+4)//5)*866))
    for i,n in enumerate(S): o.paste(Image.open(f'/tmp/q_{n}.png').convert('RGB').resize((400,866)),(i%5*400,i//5*866))
    o.save('/tmp/q.png')
finally:
  srv.kill();print(len(errs),errs[:2])
