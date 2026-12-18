#!/usr/bin/env python3
"""Jeux de mouvement 63 à 70 : un vrai téléphone simulé (événements du capteur rejoués) + 3 faux joueurs.
Vérifie qu'il n'y a pas d'erreur, que le téléphone envoie bien sa progression, que l'écran donne des points.
Captures dans /tmp/gd_mouv/.   Usage : python3 tests/mouvement.py [numéros]"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP
from playwright.sync_api import sync_playwright
ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]
OUT = '/tmp/gd_mouv'; os.makedirs(OUT, exist_ok=True)
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
fails = []
def ok(c, m):
    print(('  ✔ ' if c else '  ✘ ') + m, flush=True)
    if not c: fails.append(m)

# gestes rejoués sur le téléphone (accelerationIncludingGravity, toutes les 30 ms)
SIM = {
 63: "(t)=>({x:0.05,y:0.02,z:9.8})",
 64: "(t)=>({x:5*Math.sin(t/700),y:0,z:8.3})",
 65: "(t)=>({x:0,y:0,z:9.8})",
 66: "(t)=>({x:0.8*Math.sin(t/900),y:0.4,z:9.7})",
 67: "(t)=>{const a=(Math.floor(t/1500)%2)?1:-1;return {x:3*a,y:-3*a*0+2.5,z:8.8}}",
 68: "(t)=>{const a=t/90;return {x:5*Math.cos(a),y:5*Math.sin(a),z:9.8}}",
 69: "(t)=>({x:0,y:0,z:9.8})",
 70: "(t)=>{const a=(Math.floor(t/550)%2)?1:-1;return {x:5.5*a,y:0,z:8.1}}",
}
BOTS = {
 63: "[[3000,1],[1500,1],[800,1]]", 64: "[[300,1],[200,2],[100,0]]", 65: "[[2,400],[2,900],[3,0]]",
 66: "[[18,[[0.1,0.1],[0.2,0],[0.3,0.3]]],[9,[[0.5,0.5]]],[0,[]]]", 67: "[[9000,100,0],[0,60,1],[0,20,2]]",
 68: "[[1200,8000],[700,0],[300,0]]", 69: "[[25,3,0],[12,3,1],[5,3,0]]", 70: "[[80,30],[60,25],[30,12]]",
}

def un(p, num):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith(URL) else r.continue_())
    errs = []; h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:160]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(900)
    code = h.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}"); h.evaluate(JS_SETUP, 3)
    ph = ctx.new_page(); ph.set_viewport_size({'width': 390, 'height': 760}); ph.on('pageerror', lambda e: errs.append('tél ' + str(e)[:160]))
    ph.add_init_script("localStorage.setItem('gdj_me',JSON.stringify({pid:'pT',name:'Test',mk:'hibou'}));localStorage.setItem('gdefi_vu','%s')" % VER)
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(1500)
    ph.evaluate("()=>document.querySelector('button[data-a=keep]').click()"); ph.wait_for_timeout(900)
    ph.evaluate("(f)=>{const F=eval(f),t0=Date.now();window.__spk=0;window.__sim=setInterval(()=>{let v=F(Date.now()-t0);if(window.__spk>0){window.__spk--;v={x:v.x+16,y:v.y+4,z:v.z+10}}window.dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:v}))},30)}", SIM[num])
    h.evaluate("(n)=>{SALLE_TEL._api.startGame(n);const T=SALLE_TEL._state();T.n=1}", num)
    h.wait_for_timeout(300); h.evaluate("()=>{const T=SALLE_TEL._state();if(T.ph==='intro')T.introEnd=Date.now()-1}")
    h.wait_for_function("()=>SALLE_TEL._state().gst&&SALLE_TEL._state().gst.go", timeout=12000)
    bots = lambda: h.evaluate("(vals)=>{const T=SALLE_TEL._state();window.__bots.forEach((pid,i)=>window.__bc.postMessage({t:'ans',pid:pid,qi:T.qi,v:vals[i]}))}", eval(BOTS[num]))
    t0 = time.time(); shot = False
    while time.time() - t0 < 14:
        st = h.evaluate("()=>[SALLE_TEL._state().ph,!!(SALLE_TEL._state().gst||{}).frz,!!(SALLE_TEL._state().gst||{}).bite]")
        if st[0] != 'q': break
        el = time.time() - t0
        if num == 65 and el > 0.6 and el < 0.8: ph.evaluate("()=>{window.__spk=3}")      # lancer
        if num == 65 and st[2] and not getattr(un, 'f', 0): un.f = 1; ph.wait_for_timeout(500); ph.evaluate("()=>{window.__spk=3}")
        if num == 66 and el > 1.5: ph.evaluate("()=>{const b=document.getElementById('mvB');if(b&&!b.disabled)b.click()}")
        if num == 69: ph.evaluate("()=>{const r=document.querySelector('.mvin');if(r)r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}")
        if num == 63 and st[1] and el > 9: ph.evaluate("()=>{window.__spk=4}")
        if el > 3.5: bots()
        if el > 4.5 and not shot:
            shot = True; h.screenshot(path='%s/%d_tv.png' % (OUT, num)); ph.screenshot(path='%s/%d_tel.png' % (OUT, num))
        h.wait_for_timeout(250)
    un.f = 0
    v = h.evaluate("()=>JSON.stringify(SALLE_TEL._state().players.pT.q&&SALLE_TEL._state().players.pT.q.v)")
    ok(v not in (None, 'null', 'undefined'), 'jeu %d : le téléphone envoie sa progression %s' % (num, v))
    h.evaluate("()=>{const T=SALLE_TEL._state();if(T.ph==='q'){T.qEnd=Date.now()-1000}}"); h.wait_for_timeout(1300)
    ph_ = h.evaluate("()=>SALLE_TEL._state().ph")
    ok(ph_ == 'rev', 'jeu %d : révélation (%s)' % (num, ph_))
    pts = h.evaluate("()=>Object.values(SALLE_TEL._state().players).map(p=>p.res?p.res.pts:null)")
    ok(any(x for x in pts), 'jeu %d : points %s' % (num, pts))
    h.screenshot(path='%s/%d_rev.png' % (OUT, num))
    pr = ph.evaluate("""()=>{const W=innerWidth,H=innerHeight,r=[];if(document.documentElement.scrollHeight>H+2)r.push('défilement');return r}""")
    ok(not errs and not pr, 'jeu %d : aucune erreur %s %s' % (num, '; '.join(errs[:2]), pr))
    b.close()

with sync_playwright() as p:
    for n in range(63, 71):
        if ONLY and n not in ONLY: continue
        un(p, n)
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
