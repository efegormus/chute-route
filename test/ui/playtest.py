# The playtest log counts what happened, and tools/playtest.mjs can read it
from ui import *
import tempfile
def main(b):
    pg = page(b); pg.evaluate("location.hash='playtest'"); pg.reload(); pg.wait_for_timeout(400); pg.evaluate("()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}}})}")
    pg.evaluate('__game.begin(1)'); pg.evaluate(SKIP); pg.wait_for_timeout(1500); pg.evaluate("()=>{const o=__game;o.act(o.V.moves(o.st)[0]);o.undo()}"); pg.click('#bHint'); pg.wait_for_timeout(100)
    pg.evaluate("async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));for(const m of o.V.solve(o.st)){while(o.busy)await W(40);o.act(m)}}"); pg.wait_for_function("document.getElementById('end').open"); r = saved(pg)['log']['2']
    check('counts start, win, undo, hint and time', [r.get(k) for k in 'swuh'] == [1, 1, 1, 1] and r.get('t', 0) >= 2, r); pg.click('#eC'); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('dialog[open] [data-close]').click()"); pg.click('#tSet'); pg.click('#sRep'); pg.wait_for_timeout(200); t = pg.evaluate('window.__c')
    with tempfile.NamedTemporaryFile('w', suffix='.txt') as f: f.write('Ali: ' + t + '\n' + t + '\n'); f.flush(); out = subprocess.run(['node', os.path.join(HERE, '../../tools/playtest.mjs'), f.name], capture_output=True, text=True)
    print(out.stdout); check('the report tool reads it', '2 players' in out.stdout, out.stderr); p2 = page(b); p2.click('#tSet'); check('the button is hidden from normal players', not p2.is_visible('#sRep')); check('no script errors', not pg.errs, pg.errs)
run(main)
