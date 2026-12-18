#!/usr/bin/env python3
"""Jeux à capteurs (60 Secoue !, 61 Équilibre, 62 Chasse aux objets) : un vrai téléphone simulé (secousses et inclinaison
envoyées comme de vrais événements du capteur, vraie photo choisie) et trois faux joueurs.
Vérifie les points, l'affichage du téléphone, et le refus d'une photo par l'animateur.  Captures dans /tmp/gd_cap/."""
import os, sys, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP
from playwright.sync_api import sync_playwright
OUT = '/tmp/gd_cap'; os.makedirs(OUT, exist_ok=True)
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
IMG = os.path.join(OUT, 'objet.jpg')
try:
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (1600, 1200), (60, 120, 200)); ImageDraw.Draw(im).ellipse((400, 200, 1200, 1000), fill=(250, 220, 40)); im.save(IMG, quality=92)
except Exception:
    open(IMG, 'wb').write(b'')
fails = []

def ok(c, m):
    print(('  ✔ ' if c else '  ✘ ') + m, flush=True)
    if not c: fails.append(m)

SHAKE = """()=>{const t=Date.now()%240<120;const v=t?{x:22,y:3,z:14}:{x:0,y:0,z:9.8};window.dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:v}))}"""
FLAT = """()=>{window.dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:{x:0.1,y:-0.1,z:9.8}}))}"""
PHCHK = """()=>{const W=innerWidth,H=innerHeight,d=document.documentElement,r=[];if(d.scrollHeight>H+2)r.push('défilement');
  document.querySelectorAll('#app *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width<1)return;if(b.right>W+2||b.bottom>H+2)r.push('dépasse : '+e.tagName+'.'+e.className)});return r.slice(0,3)}"""

def partie(p, num, W=390, H=760):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith(URL) else r.continue_())
    errs = []; h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:160]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(900)
    code = h.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}"); h.evaluate(JS_SETUP, 3)
    ph = ctx.new_page(); ph.set_viewport_size({'width': W, 'height': H}); ph.on('pageerror', lambda e: errs.append('tél ' + str(e)[:160]))
    ph.add_init_script("localStorage.setItem('gdj_me',JSON.stringify({pid:'pT',name:'Test',mk:'hibou'}));localStorage.setItem('gdefi_vu','%s')" % VER)
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(1600)
    ph.evaluate("()=>document.querySelector('button[data-a=keep]').click()"); ph.wait_for_timeout(1000)
    h.evaluate("(n)=>{SALLE_TEL._api.startGame(n);const T=SALLE_TEL._state();T.n=2}", num)
    h.wait_for_timeout(300); h.evaluate("()=>{const T=SALLE_TEL._state();if(T.ph==='intro')T.introEnd=Date.now()-1}")
    return b, h, ph, errs

def bots(h, f):
    h.evaluate("(vals)=>{const T=SALLE_TEL._state();window.__bots.forEach((pid,i)=>window.__bc.postMessage({t:'ans',pid:pid,qi:T.qi,v:vals[i]}))}", f)

with sync_playwright() as p:
    # ---- 60 Secoue ! ------------------------------------------------------------------------------------------------------
    b, h, ph, errs = partie(p, 60)
    h.wait_for_timeout(1200); ph.screenshot(path=OUT + '/60_prep.png')
    h.wait_for_function("()=>SALLE_TEL._state().gst&&SALLE_TEL._state().gst.go", timeout=9000)
    t0 = time.time(); k = 0
    while time.time() - t0 < 4:
        ph.evaluate(SHAKE); ph.wait_for_timeout(60); k += 1
        if k % 8 == 0: bots(h, [int((time.time() - t0) * 6), int((time.time() - t0) * 3), 2])
    h.screenshot(path=OUT + '/60_tv.png'); ph.screenshot(path=OUT + '/60_tel.png')
    v = h.evaluate("()=>SALLE_TEL._state().players.pT.q.v||0")
    ok(10 <= v <= 60, 'Secoue ! : secousses du téléphone comptées à l\'écran (%d)' % v)
    bots(h, [9999, 9999, 9999])
    h.wait_for_timeout(400)
    capd = h.evaluate("()=>SALLE_TEL._state().players.b0.q.v")
    ok(capd <= 12 * 6 + 10, 'Secoue ! : triche impossible (%d secousses au plus)' % capd)
    h.evaluate("()=>{const T=SALLE_TEL._state();T.qEnd=Date.now()-1000}"); h.wait_for_timeout(900)
    ok(h.evaluate("()=>SALLE_TEL._state().ph") == 'rev', 'Secoue ! : fin de manche')
    h.screenshot(path=OUT + '/60_rev.png')
    pts = h.evaluate("()=>Object.values(SALLE_TEL._state().players).map(p=>p.res&&p.res.pts)")
    ok(max(pts) == 10 and all(x is not None for x in pts), 'Secoue ! : points sur 10 selon le meilleur %s' % pts)
    ok(not errs, 'Secoue ! : aucune erreur ' + '; '.join(errs[:2])); b.close()

    # ---- 61 Équilibre -----------------------------------------------------------------------------------------------------
    b, h, ph, errs = partie(p, 61, 320, 568)
    h.wait_for_function("()=>SALLE_TEL._state().gst&&SALLE_TEL._state().gst.go", timeout=9000)
    t0 = time.time()
    while time.time() - t0 < 2.5:
        ph.evaluate(FLAT); ph.wait_for_timeout(40)
    bots(h, [[1200, 1], [300, 0], [0, 0]])
    h.wait_for_timeout(300)
    h.screenshot(path=OUT + '/61_tv.png'); ph.screenshot(path=OUT + '/61_tel.png')
    v = h.evaluate("()=>SALLE_TEL._state().players.pT.q.v||0")
    ok(300 <= v <= 3000, 'Équilibre : temps dans le cercle mesuré (%d ms)' % v)
    pr = ph.evaluate(PHCHK); ok(not pr, 'Équilibre : téléphone 320x568 sans débordement ' + ' '.join(pr))
    bots(h, [[999999, 1], [0, 0], [0, 0]]); h.wait_for_timeout(400)
    ok(h.evaluate("()=>SALLE_TEL._state().players.b0.q.v") < 6000, 'Équilibre : temps plafonné au temps réel')
    ok(not errs, 'Équilibre : aucune erreur ' + '; '.join(errs[:2])); b.close()

    # ---- 62 Chasse aux objets ---------------------------------------------------------------------------------------------
    b, h, ph, errs = partie(p, 62)
    h.wait_for_function("()=>SALLE_TEL._state().ph==='q'", timeout=9000); ph.wait_for_timeout(700)
    ph.screenshot(path=OUT + '/62_tel0.png')
    pr = ph.evaluate(PHCHK); ok(not pr, 'Chasse : écran du téléphone sans débordement ' + ' '.join(pr))
    small = h.evaluate("""()=>{const c=document.createElement('canvas');c.width=200;c.height=200;const x=c.getContext('2d');x.fillStyle='#e33';x.fillRect(0,0,200,200);return c.toDataURL('image/jpeg',0.6)}""")
    bots(h, [small, small, None]); h.wait_for_timeout(500)
    ph.set_input_files('#pin', IMG); ph.wait_for_timeout(1200)
    ph.screenshot(path=OUT + '/62_tel1.png')
    pr = ph.evaluate(PHCHK); ok(not pr, 'Chasse : aperçu de la photo sans débordement ' + ' '.join(pr))
    ph.evaluate("()=>document.querySelector('[data-a=psend]').click()"); ph.wait_for_timeout(900)
    ph.screenshot(path=OUT + '/62_tel2.png')
    n = h.evaluate("()=>(SALLE_TEL._state().players.pT.q.img||'').length")
    ok(1000 < n < 80000, 'Chasse : photo reçue par l\'écran, réduite (%d octets)' % n)
    h.screenshot(path=OUT + '/62_tv.png')
    h.evaluate("()=>{const T=SALLE_TEL._state();T.qEnd=Date.now()-1}"); h.wait_for_timeout(900)
    ok(h.evaluate("()=>SALLE_TEL._state().ph") == 'rev', 'Chasse : révélation')
    h.screenshot(path=OUT + '/62_rev.png')
    s0 = h.evaluate("()=>[SALLE_TEL._state().players.b0.score,SALLE_TEL._state().players.b1.score,SALLE_TEL._state().players.pT.score]")
    h.evaluate("()=>document.querySelector('[data-t=gclick][data-v=b0]').click()"); h.wait_for_timeout(500)
    s1 = h.evaluate("()=>[SALLE_TEL._state().players.b0.score,SALLE_TEL._state().players.b1.score,SALLE_TEL._state().players.pT.score]")
    h.screenshot(path=OUT + '/62_refus.png')
    ok(s0 == [10, 8, 6] and s1 == [0, 10, 8], 'Chasse : photo refusée → points recalculés %s → %s' % (s0, s1))
    h.evaluate("()=>document.querySelector('[data-t=gclick][data-v=b0]').click()"); h.wait_for_timeout(400)
    s2 = h.evaluate("()=>[SALLE_TEL._state().players.b0.score,SALLE_TEL._state().players.b1.score,SALLE_TEL._state().players.pT.score]")
    ok(s2 == s0, 'Chasse : refus annulé %s' % s2)
    ph.screenshot(path=OUT + '/62_tel_rev.png')
    h.evaluate("()=>SALLE_TEL._api.primary()"); h.wait_for_timeout(600)
    ok(not h.evaluate("()=>Object.values(SALLE_TEL._state().players).some(p=>p.q&&p.q.img)"), 'Chasse : photos effacées à la manche suivante')
    ok(not errs, 'Chasse : aucune erreur ' + '; '.join(errs[:2])); b.close()
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
