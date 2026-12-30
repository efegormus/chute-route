# One check per bug found in the review: lost wins, damaged saves, counting, keyboard, midnight, small screens, reduced motion.
from ui import *
import sys
TAP = "document.getElementById('c').dispatchEvent(new PointerEvent('pointerdown',{clientX:5,clientY:300}))"
WIN = "async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));for(const m of o.V.solve(o.st)){while(o.busy){%s;await W(30)}o.act(m)}}" % TAP
LOSE = """async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),E=document.getElementById('end');let g=0;while(!E.open&&g++<1500){if(o.busy||o.st.over){%s;await W(20);continue}
  const v=m=>{const s=o.V.play(o.st,m).s;return o.V.spare(s)-(s.over||!s.deck.length?0:o.V.sail(s.deck,o.V.ferry(s)).back.length)},ms=o.V.moves(o.st).sort((a,b)=>v(a)-v(b));o.act(ms[0]||{h:1})}return o.st.over}""" % TAP
ENDED = "document.getElementById('end').open"
def begin(pg, n, day=None): pg.evaluate("([n,d])=>__game.begin(n,d)", [n, day]); pg.evaluate(SKIP)
def main(b):
    # wins
    pg = page(b, {'open': 1}); begin(pg, 0); pg.evaluate(WIN); pg.wait_for_timeout(600); pg.reload(); pg.wait_for_timeout(300)
    check('closing the game during the last flight keeps the win', saved(pg)['stars'].get('0') == 3)
    pg = page(b, {'open': 1}); begin(pg, 0); pg.evaluate(WIN); pg.wait_for_function("!__game.busy"); pg.keyboard.press('u'); pg.wait_for_timeout(100); check('U after a win does not undo it', pg.evaluate("__game.st.over") == 'win')
    pg = page(b, {'open': 40, 'fast': True}); begin(pg, 25)
    n = pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));let done=0;const land=async()=>{while(o.busy){%s;await W(30)}};for(const m of o.V.solve(o.st)){await land();const c=o.V.ferry(o.st).t;o.act(m);if(o.busy&&c==='C'&&!done&&o.st.over!=='win'){done=1;for(let i=0;i<3;i++){await land();o.undo();await W(400);o.act(m)}}}while(!%s){%s;await W(50)}return o.lv.f.filter(f=>f.t==='C').length}""" % (TAP, ENDED, TAP))
    check('repeating a cargo flight with undo counts it once', saved(pg)['stat'].get('cargo') == n, saved(pg)['stat'])
    pg = page(b, {'open': 20, 'fast': True}); begin(pg, 3)
    r = pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms));let t=0;for(const m of o.V.solve(o.st)){while(o.busy){%s;await W(30)}if(t===2)break;const f=o.st.f;o.act(m);if(o.st.f>f)t++}return o.st.row}""" % TAP); pg.reload(); pg.wait_for_timeout(300); pg.click('#tPlay'); pg.wait_for_timeout(400)
    check('perfect flights in a row survive a reload', pg.evaluate("__game.st.row") == r == 2, r)
    pg = page(b, {'open': 1}); begin(pg, 0); pg.click('#bHint'); pg.evaluate(WIN); pg.wait_for_function(ENDED); check('a hint in the tutorial costs no star', pg.locator('#eStars .on').count() == 3)
    # damaged saves
    for s in ['null', '5', '"abc"', '[1,2]', '{bad', '{"stars":null}', '{"stars":5,"city":null,"done":null}', '{"daily":null,"seen":null,"stat":null}', '{"open":"x"}', '{"open":1e9}', '{"open":-4}', '{"skin":"a"}', '{"stars":{"0":"3","1":99,"q":null}}', '{"cur":7}', '{"open":5,"cur":{"n":4,"v":1}}', '{"open":5,"cur":{"n":4,"v":1,"path":[{"q":77}]}}', '{"open":5,"cur":{"n":-3,"v":1,"path":[]}}']:
        bad = []
        try:
            pg = page(b, s)
            for i, d in [('tMap', 'map'), ('tFleet', 'fleet'), ('tPass', 'pass'), ('tDaily', 'daily')]:
                pg.evaluate("i=>document.getElementById(i).click()", i); t = pg.inner_text('#' + d)
                if 'NaN' in t or 'undefined' in t or not t: bad.append(d)
                pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
            pg.click('#tPlay'); pg.wait_for_timeout(150)
            if pg.evaluate("__game.mode") != 'play': bad.append('play')
            bad += pg.errs; pg.context.close()
        except Exception as e: bad.append(str(e)[:80])
        check('damaged save still plays: ' + s, not bad, bad)
    old = {'stars': {'0': 3, '1': 2}, 'skin': 0, 's': False, 'm': True, 'fast': True, 'all': False, 'open': 3, 'daily': {'2026-12-01': 2}, 'seen': {'off': 2, 'f1': 1}, 'cur': {'n': 2, 'day': None, 'path': [], 'h': True, 'x': False, 'v': 1}, 'curD': None, 'city': {'0': 7}, 'stat': {'home': 9}, 'done': {'trick': 1}, 'hap': True}
    pg = page(b, old); check('a healthy save loads unchanged', pg.evaluate("document.getElementById('sWipe')&&(document.getElementById('bSet').click(),document.getElementById('sFast').checked&&!document.getElementById('sSnd').checked)") is True); pg.evaluate("document.getElementById('sHap').click()"); o = saved(pg); check('a healthy save is written back complete', all(({**o, 'hap': True}).get(k) == v for k, v in old.items() if k != 'all'), o)
    pg = page(b, init="Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no','SecurityError')}})"); pg.click('#tPlay'); pg.wait_for_timeout(200); check('blocked storage still plays', pg.evaluate("__game.mode") == 'play' and not pg.errs, pg.errs)
    # input
    pg = page(b, {'open': 20}); begin(pg, 9); pg.wait_for_timeout(900)
    for _ in range(6): pg.keyboard.down('1')
    pg.keyboard.up('1'); check('holding a key boards one traveler', pg.evaluate("__game.st.deck.length") == 1 and pg.evaluate("__game.st.f") == 0)
    pg = page(b, {'open': 20}); pg.click('#tSet'); pg.wait_for_timeout(450); pg.dblclick('#sWipe'); pg.wait_for_timeout(150); check('a double tap does not erase progress', saved(pg)['open'] == 20); pg.wait_for_timeout(600); pg.click('#sWipe'); pg.wait_for_timeout(150); check('two separate taps do', saved(pg)['open'] == 1)
    pg = page(b, {'open': 20}); begin(pg, 9); pg.wait_for_timeout(300); pg.evaluate("__game.act(__game.V.solve(__game.st)[0])"); pg.wait_for_timeout(500); begin(pg, 2); pg.click('#bMap'); c = saved(pg)['cur']; check('only looking at another level keeps the half-played one', c and c['n'] == 9, c)
    pg = page(b, {'open': 20}); pg.evaluate("()=>{window.n=0;const f=Sound.play;Sound.play=(k,a)=>{if(k==='stuck')n++;f(k,a)}}"); begin(pg, 9); pg.wait_for_timeout(900)
    r = pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),V=o.V,blocked=m=>{const s=V.play(o.st,m);return !s.ev.trip&&V.sail(s.s.deck,V.ferry(o.st)).back.length};let k=0;while(!V.sail(o.st.deck,V.ferry(o.st)).back.length&&k++<4){o.act(V.moves(o.st).find(blocked)||V.moves(o.st)[0]);await W(800)}const a=n;for(let i=0;i<4;i++){dispatchEvent(new Event('resize'));await W(30)}return [o.busy,a,n]}"""); check('the blocked warning sounds once', not r[0] and r[1] >= 1 and r[1] == r[2], r)
    # what the player is told
    pg = page(b, {'open': 20}); begin(pg, 2); pg.wait_for_timeout(300); t = pg.inner_text('#live'); check('screen readers hear the route and the lines', 'route' in t and 'Front of each line' in t, t); pg.click('#bHint'); check('screen readers hear the hint', 'Hint: board line' in pg.inner_text('#live'), pg.inner_text('#live'))
    pg = page(b, {'open': 40, 'fast': True}); r = pg.evaluate("""async()=>{const o=__game,W=ms=>new Promise(r=>setTimeout(r,ms)),V=o.V,R=V.rng(3);for(let g=0;g<400;g++){o.begin(20+g%20);let s=o.st,p=[];while(!s.over){const m=V.moves(s);if(!m.length){if(s.deck.length)break;p=0;break}const x=m[Math.floor(R()*m.length)];p.push(x);s=V.play(s,x).s}if(!p||s.over||p.length>4)continue;for(let i=0;i<6;i++)document.getElementById('sayB').click();for(const m of p){while(o.busy)await W(30);o.act(m)}return [document.getElementById('live').textContent,V.spare(o.st)<V.free(o.st)]}return ['none',0]}"""); check('the player is told when nobody else can board', r[0].startswith('Nobody'), r)
    # midnight
    pg = b.new_context(service_workers='block').new_page(); pg.clock.install(time='2027-01-05T23:58:00'); pg.goto(URL); pg.clock.run_for(500); pg.click('#tDaily'); pg.clock.run_for(100); pg.clock.set_system_time('2027-01-06T00:02:00'); pg.click('#dGo'); pg.clock.run_for(100); check('the daily card opened before midnight moves to the new day', pg.evaluate("document.getElementById('daily').open") and 'January 6' in pg.inner_text('#dDate'))
    # clipboard refusal
    pg = page(b, {'open': 40, 'fast': True}, init="Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('no'))}});Document.prototype.execCommand=()=>false"); begin(pg, 0, '2026-12-31'); pg.evaluate(WIN); pg.wait_for_function(ENDED); pg.click('#eS'); pg.wait_for_timeout(100); check('a refused copy says so', 'blocked' in pg.inner_text('#eS') and not pg.errs, pg.inner_text('#eS'))
    # reduced motion plays through
    pg = page(b, {'open': 40}, reduced_motion='reduce'); begin(pg, 14); pg.evaluate(WIN); pg.wait_for_function(ENDED); check('reduced motion: a level can be finished', pg.locator('#eStars .on').count() == 3 and not pg.errs, pg.errs); pg.click('#eA'); check('reduced motion: next level opens', pg.evaluate("__game.mode") == 'play')
    # keyboard focus can be seen on the board
    pg = page(b, {'open': 5}); begin(pg, 2); pg.keyboard.press('Tab'); pg.evaluate("document.getElementById('c').focus()"); check('focus on the board is visible', pg.evaluate("getComputedStyle(document.getElementById('c')).outlineStyle") == 'solid')
    # every size: buttons on screen and big enough, dialogs inside the window
    AUDIT = """()=>{const H=innerHeight,W=innerWidth,d=[...document.querySelectorAll('dialog[open]')].pop(),o=[];if(d){const r=d.getBoundingClientRect();if(r.top<-1||r.bottom>H+1)o.push(d.id+' leaves the screen')}for(const e of(d||document).querySelectorAll('button')){if(!e.checkVisibility()||!d&&e.closest('dialog'))continue;const scroll=d&&d.scrollHeight>d.clientHeight+1&&getComputedStyle(d).overflowY==='auto';if(scroll)e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),n=e.id||e.ariaLabel||e.textContent;if(r.width<43.5||r.height<43.5)o.push(n+' small');if(!e.closest('dialog.full')&&(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1))o.push(n+' off screen')}const q=[...document.querySelectorAll('#dWeek li')].map(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()});if(d&&d.id==='daily')for(let i=1;i<q.length;i++)if(q[i].left<q[i-1].right)o.push('week days overlap');return o}"""
    for w, h in [(320, 568), (360, 640), (390, 844), (430, 932), (768, 1024), (1280, 720), (844, 390)]:
        pg = page(b, {'open': 34, 'fast': True, 'stat': {'home': 45, 'row': 2}, 'stars': {str(i): 3 for i in range(4)}}, size=(w, h)); bad = []
        def look(n): pg.wait_for_timeout(450); bad.extend(n + ': ' + x for x in pg.evaluate(AUDIT))
        look('title')
        for i in ['tHow', 'tMap', 'tPass', 'tFleet', 'tDaily', 'tSet']: pg.evaluate("i=>document.getElementById(i).click()", i); look(i); pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        pg.evaluate("__game.begin(20)"); look('intro'); begin(pg, 4); look('level'); pg.evaluate(WIN); pg.wait_for_function(ENDED); look('win'); pg.evaluate("document.getElementById('eB').click()")
        begin(pg, 0, '2026-12-31'); pg.evaluate(WIN); pg.wait_for_function(ENDED); look('daily win'); pg.evaluate("document.getElementById('eB').click()"); begin(pg, 3); pg.evaluate(LOSE); look('lose'); check(f'{w}x{h}: everything fits and can be tapped', not bad and not pg.errs, bad or pg.errs); pg.context.close()
if __name__ == '__main__': run(main)
