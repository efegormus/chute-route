# The tutorial test: random split, the same group after a reload, what each group sees, and the comparison
from ui import *
import tempfile
SAY = "document.getElementById('say').hidden?'':document.getElementById('sayT').textContent"
WIN = "async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));for(const m of o.V.solve(o.st)){while(o.busy)await W(20);o.act(m)}}"
BLOCK = """async stop=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));for(let k=0;k<60&&!o.st.over;k++){while(o.busy)await W(20);const bad=o.V.moves(o.st).find(m=>{const r=o.V.play(o.st,m),d=r.ev.trip?r.ev.trip.back:o.V.sail(r.s.deck,o.V.ferry(r.s)).back;return d.length});const m=bad||o.V.moves(o.st)[0];if(!m)return 0;o.act(m);await W(30);if(bad)break}while(o.busy)await W(20);await W(60);return 1}"""
def fresh(b, ab=None):
    pg = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block').new_page(); pg.set_default_timeout(20000); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    if ab: pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('chute-route-1',JSON.stringify({ab:'%s',pt:true,fast:true}))}" % ab)
    pg.goto(URL + '#playtest'); pg.wait_for_timeout(250); return pg
def main(b):
    seen = []; pgs = []
    for i in range(24): pg = fresh(b); seen.append(saved(pg)['ab']); pgs.append(pg)
    check('new playtesters land in both groups', set(seen) == {'A', 'B'}, seen); pg = pgs[0]; ok = True
    for _ in range(4): pg.reload(); pg.wait_for_timeout(200); ok &= saved(pg)['ab'] == seen[0]
    check('a player stays in one group', ok)
    n = page(b); check('normal players are not in the test', saved(n)['ab'] == ''); n.evaluate('__game.begin(0)'); check('normal players read the rule first', 'Look at the route' in n.evaluate(SAY), n.evaluate(SAY))
    old = page(b, {'open': 4, 'log': {'1': {'s': 1}}}); old.evaluate("location.hash='playtest'"); old.reload(); old.wait_for_timeout(300); check('people who already played stay out', saved(old)['ab'] == '' and saved(old)['pt'])
    a = fresh(b, 'A'); a.evaluate('__game.begin(0)'); t1 = a.evaluate(SAY); a.click('#sayB'); check('A: the rule comes first', 'Look at the route' in t1 and 'last in, first out' in a.evaluate(SAY), a.evaluate(SAY)); a.evaluate(SKIP); a.evaluate('__game.begin(1)'); a.evaluate(SKIP); a.wait_for_timeout(700); a.evaluate(BLOCK); check('A: no second explanation at a mistake', 'One rule' not in a.evaluate(SAY), a.evaluate(SAY))
    q = fresh(b, 'B'); q.evaluate('__game.begin(0)'); t = q.evaluate(SAY); q.screenshot(path=OUT + '/ab_b1.png'); q.click('#sayB'); check('B: no rule before level 1', 'Tap a traveler' in t and 'last in' not in t and q.evaluate(SAY) == '', t)
    q.wait_for_timeout(600); q.evaluate(WIN); q.wait_for_function("document.getElementById('end').open"); q.evaluate("document.getElementById('end').close()"); q.evaluate('__game.begin(1)'); t = q.evaluate(SAY); check('B: level 2 only shows how to step off', t.startswith('Boarded the wrong person'), t); q.evaluate(SKIP); q.wait_for_timeout(600)
    q.evaluate(BLOCK); q.wait_for_function("document.getElementById('end').open"); q.wait_for_timeout(300); q.click('#eA'); q.wait_for_timeout(700); q.screenshot(path=OUT + '/ab_b2.png'); check('B: the first mistake brings the rule', 'One rule: last in, first out' in q.evaluate(SAY), q.evaluate(SAY)); q.evaluate(SKIP); check('B: it can be closed and play goes on', q.evaluate(SAY) == '' and q.evaluate('__game.mode') == 'play')
    q.evaluate('__game.begin(1)'); q.evaluate(SKIP); q.wait_for_timeout(600); q.evaluate(BLOCK); check('B: the rule comes only once', 'One rule' not in q.evaluate(SAY), q.evaluate(SAY))
    z = fresh(b, 'B'); z.evaluate('__game.begin(1)'); z.evaluate(SKIP); z.wait_for_timeout(600); z.evaluate(BLOCK); z.wait_for_function("document.getElementById('end').open"); z.click('#eB'); z.wait_for_timeout(500); check('B: restarting also brings the rule', 'One rule' in z.evaluate(SAY), z.evaluate(SAY))
    w = fresh(b, 'B'); w.evaluate('__game.begin(2)'); w.evaluate(SKIP); w.wait_for_timeout(600); w.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),find=(s,k)=>{for(const m of o.V.moves(s)){const r=o.V.play(s,m);if(r.why||r.ev.trip)continue;if(o.V.sail(r.s.deck,o.V.ferry(r.s)).back.some(p=>o.V.ferry(r.s).route.includes(p.c)))return[m];if(k){const d=find(r.s,k-1);if(d)return[m,...d]}}return null};window.__p=find(o.st,2);for(const m of window.__p||[]){while(o.busy)await W(20);o.act(m);await W(60)}}"""); w.wait_for_timeout(200); check('B: a mistake on the ground brings the rule at once', w.evaluate('!!window.__p') and 'One rule' in w.evaluate(SAY), w.evaluate(SAY)); w.screenshot(path=OUT + '/ab_b3.png')
    z.evaluate(SKIP); z.evaluate("()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}}})}"); z.click('#bSet') if z.query_selector('#bSet') and z.is_visible('#bSet') else z.evaluate("document.getElementById('sRep').click()"); z.wait_for_timeout(200)
    if not z.evaluate('window.__c'): z.evaluate("document.getElementById('sRep').click()"); z.wait_for_timeout(200)
    check('the report names the group', '"ab":"B"' in (z.evaluate('window.__c') or ''), z.evaluate('window.__c'))
    def out(rows):
        with tempfile.NamedTemporaryFile('w', suffix='.txt') as f:
            for ab, hit in rows: f.write('CHUTE1 ' + json.dumps({'ab': ab, 'days': ['2026-12-31'], 'open': 5, 'log': {'1': {'s': 1, 'w': 1}, **({'5': {'s': 1}} if hit else {})}}) + '\n')
            f.flush(); r = subprocess.run(['node', os.path.join(HERE, '../../tools/playtest.mjs'), f.name], capture_output=True, text=True); return r.stdout + r.stderr
    o = out([('A', i < 6) for i in range(10)] + [('B', i < 8) for i in range(10)] + [('', True)] * 5); print(o); check('few players: not conclusive', 'Not conclusive' in o and '+20 points' in o); o = out([('A', i < 40) for i in range(100)] + [('B', i < 80) for i in range(100)]); check('a clear win is reported', 'larger than chance' in o, o); check('no groups, no comparison', 'Tutorial test' not in out([('', True)] * 3))
    e = sum([x.errs for x in pgs + [n, old, a, q, z, w]], []); check('no script errors', not e, e)
run(main)
