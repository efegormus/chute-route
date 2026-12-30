from playwright.sync_api import sync_playwright
from PIL import Image
import subprocess,time
srv=subprocess.Popen(['python3','test/ui/serve.py']);time.sleep(1);errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True);pg=c.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(e.stack[:400]));pg.goto('http://127.0.0.1:8124/index.html');pg.wait_for_timeout(5000);S=[]
    def shot(n): pg.screenshot(path=f'/tmp/p_{n}.png');S.append(n)
    skip="()=>{for(let i=0;i<5;i++)document.getElementById('sayB').click()}"
    fill="()=>{const o=__game;let k=0;const s=o.V.solve(o.st);while(!o.busy&&k<20)o.act(s[k++])}"
    shot('title');pg.click('#tPlay');pg.wait_for_timeout(1200);shot('l1');pg.evaluate(skip)
    pg.evaluate("__game.begin(9)");pg.wait_for_timeout(1200);pg.evaluate("()=>{const o=__game;const s=o.V.solve(o.st);for(let i=0;i<3;i++)o.act(s[i])}");pg.wait_for_timeout(1000);shot('l10')
    pg.evaluate(fill);pg.wait_for_timeout(2300);shot('fly1');pg.wait_for_timeout(800);shot('fly2')
    pg.evaluate("__game.begin(19)");pg.evaluate(skip);pg.wait_for_timeout(1200);shot('storm')
    pg.evaluate("__game.begin(29)");pg.evaluate(skip);pg.wait_for_timeout(1200);pg.evaluate(fill);pg.wait_for_timeout(2600);shot('fly3')
    pg.evaluate("__game.begin(33)");pg.evaluate(skip);pg.wait_for_timeout(1300);shot('night')
    pg.evaluate("__game.begin(0)");pg.evaluate(skip);pg.wait_for_timeout(900);pg.evaluate("()=>{const o=__game;o.V.solve(o.st).forEach(m=>o.act(m))}");pg.wait_for_function("document.getElementById('end').open");pg.wait_for_timeout(800);shot('win')
    pg.evaluate("document.getElementById('eC').click()");pg.wait_for_timeout(500);shot('map')
    pg.evaluate("()=>{document.querySelector('#map [data-close]').click();document.getElementById('tPass').click()}");pg.wait_for_timeout(400);shot('pass')
    pg.evaluate("()=>{document.querySelector('#pass [data-close]').click();document.getElementById('tFleet').click()}");pg.wait_for_timeout(400);shot('hangar');b.close()
    o=Image.new('RGB',(6*340,2*736))
    for i,n in enumerate(S): o.paste(Image.open(f'/tmp/p_{n}.png').convert('RGB').resize((340,736)),(i%6*340,i//6*736))
    o.save('/tmp/p.png')
finally:
  srv.kill();print(len(errs),errs[:2])
