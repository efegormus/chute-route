# Shared by the UI checks: starts the server, opens pages, counts failures. PORT changes the port.
import subprocess, sys, os, time, json, urllib.request
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); URL = 'http://127.0.0.1:%s/index.html' % os.environ.get('PORT', 8124); OUT = os.environ.get('OUT', '/tmp')
SKIP = "()=>{for(let i=0;i<6;i++)document.getElementById('sayB').click()}"
failed = []
def check(name, ok, info=''):
    print('ok  ' if ok else 'FAIL', name, str(info)[:300] if not ok else '')
    if not ok: failed.append(name)
def run(fn):
    srv = subprocess.Popen([sys.executable, os.path.join(HERE, 'serve.py')])
    try:
        for _ in range(50):
            try: urllib.request.urlopen(URL, timeout=1); break
            except OSError: time.sleep(.1)
        assert srv.poll() is None, 'the server did not start: is the port in use?'
        with sync_playwright() as p:
            b = p.chromium.launch(); fn(b); b.close()
    finally: srv.terminate(); srv.wait()
    print(len(failed), 'failed'); sys.exit(1 if failed else 0)
def page(b, save=None, init='', size=(390, 844), **k):
    pg = b.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=True, service_workers='block', **k).new_page(); pg.set_default_timeout(20000); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append((e.stack or str(e))[:300]))
    if init: pg.add_init_script(init)
    if save is not None: pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('chute-route-1',%s)}" % json.dumps(save if isinstance(save, str) else json.dumps(save)))
    pg.goto(URL); pg.wait_for_timeout(400); return pg
saved = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('chute-route-1'))")
