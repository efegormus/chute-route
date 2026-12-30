"""Makes the app icons, splash screen, store banner and store screenshots from the real game. Needs: pip install playwright pillow"""
import base64, functools, http.server, io, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}'
SOLVE = "k=>{const o=__game,s=o.V.solve(o.st);for(let i=0;i<k&&!o.busy;i++)o.act(s[i])}"
SKIP = "()=>{for(let i=0;i<6;i++)document.getElementById('sayB').click()}"
with sync_playwright() as p:
    b = p.chromium.launch(); art = b.new_page(); art.goto(URL + '/tools/store_art.html')
    def save(path):
        d = art.evaluate("document.getElementById('c').toDataURL('image/png')"); f = ROOT / path; f.parent.mkdir(parents=True, exist_ok=True); img = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))); (img if 'foreground' in path else img.convert('RGB')).save(f, optimize=True)  # the stores refuse transparency
    for size, kind, path in [((1024, 1024), 'icon', 'resources/icon-only.png'), ((1024, 1024), 'front', 'resources/icon-foreground.png'), ((1024, 1024), 'back', 'resources/icon-background.png'), ((2732, 2732), 'splash', 'resources/splash.png'), ((2732, 2732), 'splash', 'resources/splash-dark.png'),
                             ((192, 192), 'icon', 'www/icons/icon-192.png'), ((512, 512), 'icon', 'www/icons/icon-512.png'), ((512, 512), 'icon', 'docs/store/play-icon-512.png'), ((1024, 500), 'banner', 'docs/store/play-feature-1024x500.png')]:
        art.evaluate("([s,k])=>draw(s,k)", [list(size), kind]); save(path)
    c = b.new_context(viewport={'width': 430, 'height': 932}, device_scale_factor=3, has_touch=True); g = c.new_page()
    g.goto(URL + '/www/index.html'); g.evaluate("localStorage.setItem('chute-route-1',JSON.stringify({open:34,skin:3,seen:{off:9,fast:9},stars:Object.fromEntries(Array.from({length:30},(_,i)=>[i,i%4?3:2])),city:{0:104,1:62,2:45,3:120,4:41,5:38,6:12,7:44,8:15,9:6},stat:{home:480}}))"); g.reload(); g.wait_for_timeout(1500)
    def cap(text, name, setup):
        setup(); raw = g.screenshot(); img = 'data:image/png;base64,' + base64.b64encode(raw).decode()
        for (W, H), d in [((1290, 2796), 'ios'), ((1080, 2160), 'android')]: art.evaluate("([w,h,t,i])=>shot(w,h,t,i)", [W, H, text, img]); save(f'docs/store/{d}/{name}.png')
    def level(n, moves, wait):
        def f(): g.evaluate("n=>__game.begin(n)", n); g.evaluate(SKIP); g.wait_for_timeout(4600); g.evaluate(SOLVE, moves); g.wait_for_timeout(wait)
        return f
    cap('Last in,|first out!', '1-board', level(13, 3, 1100)); cap('Jump over|ten cities', '2-jump', level(9, 99, 2350)); cap('Flip the rule|with cargo planes', '3-cargo', level(33, 3, 1100))
    def passport(): g.evaluate("()=>{__game.back();document.getElementById('tPass').click()}"); g.wait_for_timeout(500)
    cap('Collect every|passport stamp', '4-passport', passport)
    def hangar(): g.evaluate("()=>{document.querySelector('#pass [data-close]').click();document.getElementById('tFleet').click();document.getElementById('fleet').scrollTop=430}"); g.wait_for_timeout(500)
    cap('Unlock|silly planes', '5-hangar', hangar); b.close()
srv.shutdown()
