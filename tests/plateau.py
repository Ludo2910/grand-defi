#!/usr/bin/env python3
"""Le Plateau : partie complète de 3 tours avec 3 faux joueurs + un vrai téléphone simulé.
Dé, carrefour, étoile, boutique, duel, mini-jeux, étoiles bonus, classement final. Captures dans /tmp/gd_plat/."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP, JS_STEP
from playwright.sync_api import sync_playwright
OUT = '/tmp/gd_plat'; os.makedirs(OUT, exist_ok=True)
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
fails = []
def ok(c, m):
    print(('  ✔ ' if c else '  ✘ ') + m, flush=True)
    if not c: fails.append(m)
BOT = """()=>{const T=SALLE_TEL._state(),P=T.plat;if(!P||T.ph!=='board')return;const s=(pid,a,v)=>window.__bc.postMessage({t:'pl',pid:pid,a:a,v:v});
 const cur=P.order[P.ci];
 if(P.sub==='roll'&&window.__bots.includes(cur)){ if(P.items[cur].length&&!P.use&&Math.random()<.5)s(cur,'use',P.items[cur][0]); s(cur,'roll') }
 if(P.sub==='ask'&&P.ask&&window.__bots.includes(P.ask.pid)){const k=P.ask.k;s(P.ask.pid,k,k==='path'?(Math.random()<.5?'s':'m'):k==='star'?1:k==='shop'?'ch':P.order.find(x=>x!==P.ask.pid))}
 if(P.sub==='duel'&&P.duel&&P.duel.go){[P.duel.a,P.duel.b].forEach(id=>{if(window.__bots.includes(id)&&Math.random()<.3)s(id,'tap')})}
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith(URL) else r.continue_())
    errs = []; h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:200]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(900)
    code = h.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}"); h.evaluate(JS_SETUP, 3)
    ph = ctx.new_page(); ph.set_viewport_size({'width': 390, 'height': 760}); ph.on('pageerror', lambda e: errs.append('tél ' + str(e)[:200]))
    ph.add_init_script("localStorage.setItem('gdj_me',JSON.stringify({pid:'pT',name:'Test',mk:'hibou'}));localStorage.setItem('gdefi_vu','%s')" % VER)
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(1500)
    ph.evaluate("()=>document.querySelector('button[data-a=keep]').click()"); ph.wait_for_timeout(900)
    h.evaluate("()=>{SALLE_TEL._api.primary()}"); h.wait_for_timeout(600)   # salon → menu
    h.screenshot(path=OUT + '/0_menu.png')
    h.evaluate("()=>document.querySelector('[data-t=plat]').click()"); h.wait_for_timeout(500)
    h.screenshot(path=OUT + '/1_setup.png'); ph.screenshot(path=OUT + '/t1_setup.png')
    h.evaluate("()=>SALLE_PLAT._start(2)"); h.wait_for_timeout(300)
    h.evaluate("()=>{const P=SALLE_TEL._state().plat;P.coins.pT=40;P.coins.b0=30}")
    shots = {}; t0 = time.time(); seen = set(); mg = 0
    while time.time() - t0 < 420:
        st = h.evaluate("()=>{const T=SALLE_TEL._state();const P=T.plat;return [T.ph,P?P.sub:'',P?P.order[P.ci]:'',P&&P.ask?P.ask.k+':'+P.ask.pid:'',P?!!P.final:false,P&&P.ev?P.ev.t:'']}")
        ph_, sub, cur, ask, fin, evt = st
        seen.add(ph_ + ':' + sub); 
        if evt: seen.add('ev:' + evt.split(' ')[0])
        if ph_ == 'board':
            h.evaluate(BOT)
            if sub == 'roll' and cur == 'pT':
                ph.wait_for_timeout(400)
                if 'roll' not in shots: shots['roll'] = 1; ph.screenshot(path=OUT + '/t2_roll.png'); h.screenshot(path=OUT + '/2_roll.png')
                ph.evaluate("()=>{const b=document.querySelector('[data-pl=roll]');if(b)b.click()}")
            if ask.endswith(':pT'):
                ph.wait_for_timeout(500); k = ask.split(':')[0]
                if k not in shots: shots[k] = 1; ph.screenshot(path=OUT + '/t3_%s.png' % k); h.screenshot(path=OUT + '/3_%s.png' % k)
                ph.evaluate("()=>{const b=[...document.querySelectorAll('[data-pl]')].find(x=>!x.disabled);if(b)b.click()}")
            if sub == 'duel' and 'duel' not in shots: shots['duel'] = 1; ph.wait_for_timeout(300); h.screenshot(path=OUT + '/4_duel.png'); ph.screenshot(path=OUT + '/t4_duel.png')
            if sub == 'duel': ph.evaluate("()=>{const b=document.querySelector('.pduel.go');if(b)b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}")
            if evt and 'ev' not in shots and sub in ('end',): shots['ev'] = 1; h.screenshot(path=OUT + '/5_ev.png')
            if sub not in ('roll', 'ask') and cur != 'pT' and 'wait' not in shots: shots['wait'] = 1; ph.wait_for_timeout(300); ph.screenshot(path=OUT + '/t5_wait.png')
        elif ph_ == 'mgsel':
            if 'mgsel' not in shots: shots['mgsel'] = 1; h.wait_for_timeout(1500); h.screenshot(path=OUT + '/6_mgsel.png')
            h.evaluate("()=>SALLE_TEL._api.primary()"); mg += 1
        elif ph_ in ('intro', 'q', 'rev', 'mid'):
            h.evaluate("()=>{const T=SALLE_TEL._state();if(T.n>2)T.n=2}")
            h.evaluate(JS_STEP)
        elif ph_ == 'mgres':
            if 'mgres' not in shots: shots['mgres'] = 1; h.wait_for_timeout(700); h.screenshot(path=OUT + '/7_mgres.png'); ph.screenshot(path=OUT + '/t7_mgres.png')
            h.wait_for_timeout(500); h.evaluate("()=>SALLE_TEL._api.primary()")
        elif ph_ == 'pend':
            if not fin:
                if 'bonus' not in shots: shots['bonus'] = 1; h.wait_for_timeout(3000); h.screenshot(path=OUT + '/8_bonus.png'); ph.screenshot(path=OUT + '/t8_bonus.png')
            else:
                h.wait_for_timeout(800); h.screenshot(path=OUT + '/9_fin.png'); ph.screenshot(path=OUT + '/t9_fin.png'); break
        else:
            print('phase inattendue', st); h.screenshot(path=OUT + '/x_%s.png' % ph_)
            if ph_ in ('end', 'menu', 'lobby'): break
        h.wait_for_timeout(150)
    print(sorted(seen))
    ok(mg >= 2, 'trois mini-jeux joués (%d)' % mg)
    ok(h.evaluate("()=>SALLE_TEL._state().ph") == 'pend' and h.evaluate("()=>!!SALLE_TEL._state().plat.final"), 'classement final atteint')
    r = h.evaluate("()=>{const P=SALLE_TEL._state().plat;return JSON.stringify({st:P.stars,co:P.coins,it:P.items,stat:P.stat})}")
    print(r)
    ok(not errs, 'aucune erreur : ' + '; '.join(errs[:3]))
    b.close()
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
