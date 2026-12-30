"""Records the README clip from the real game. Needs: pip install playwright, and ffmpeg"""
import functools, http.server, pathlib, shutil, subprocess, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'www'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
frames = pathlib.Path(tempfile.mkdtemp())
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 760}, service_workers='block'); g = c.new_page()
    # A fake clock makes every frame exactly 1/15 s apart, so the clip is smooth however slow this computer is
    g.add_init_script("let n=0;const q=[];window.requestAnimationFrame=f=>q.push(f);window.__step=()=>{n+=1000/60;const a=q.splice(0);for(const f of a)f(n)};localStorage.setItem('chute-route-1',JSON.stringify({open:10,skin:0,seen:{off:9,fast:9,t_bags:1}}))")
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_timeout(300); i = 0
    def roll(sec):
        global i
        for _ in range(round(sec * 15)):
            for _ in range(4): g.evaluate("async()=>{__step();await 0;await 0}")
            g.screenshot(path=str(frames / f'{i:04d}.png')); i += 1
    g.evaluate("__game.begin(8)"); g.evaluate("()=>{for(let i=0;i<6;i++)document.getElementById('sayB').click()}"); roll(1.4)
    sol = g.evaluate("__game.V.solve(__game.st)")
    for m in sol:
        if g.evaluate("__game.st.f") > 1: break
        while g.evaluate("__game.busy"): roll(.2)
        g.evaluate("m=>__game.act(m)", m); roll(.5)
    while g.evaluate("__game.busy"): roll(.2)
    roll(.5); b.close()
srv.shutdown(); out = ROOT / 'docs/play.gif'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '15', '-i', str(frames / '%04d.png'), '-vf', 'scale=300:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', str(out)], check=True)
print(i, 'frames', round(out.stat().st_size / 1e6, 1), 'MB'); shutil.rmtree(frames)
