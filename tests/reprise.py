#!/usr/bin/env python3
"""Plantage de l'écran en pleine partie : pour chaque jeu, on recharge la page de l'animateur au milieu d'une question,
puis les faux joueurs se reconnectent. La partie doit reprendre toute seule et aller au bout.
Usage :  python3 tests/reprise.py [numéro_de_jeu ...]"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP, JS_STEP
from playwright.sync_api import sync_playwright
ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
RECO = """(N)=>{const T=SALLE_TEL._state();window.__bots=[];window.__bc=new BroadcastChannel('gd-j-'+T.code);
  for(let i=0;i<N;i++){const pid='b'+i;window.__bots.push(pid);window.__bc.postMessage({t:'join',pid:pid,name:'Bot'+(i+1),mk:'hibou'})}
  window.__ans={};window.__cut={};}"""
fails = []

def un_jeu(p, num):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    errs = []; h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:140]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s');localStorage.setItem('gdefi_act',JSON.stringify(Date.now()))" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(1000)
    h.evaluate("()=>SALLE_TEL.open()"); h.evaluate(JS_SETUP, 3); h.wait_for_timeout(600)
    h.evaluate("(n)=>{SALLE_TEL._api.startGame(n)}", num)
    h.evaluate("()=>{const T=SALLE_TEL._state();if(T&&T.def){T.n=Math.min(T.n,2)}}")
    t0 = time.time()
    while time.time() - t0 < 30:
        st = h.evaluate(JS_STEP)
        if st[0] == 'q': break
        if st[0] in ('end', 'bilan'): b.close(); return 'ok (saute : jeu sans question par défaut)'
        h.wait_for_timeout(150)
    else:
        b.close(); return 'n\'a pas atteint la question avant le plantage'
    h.wait_for_timeout(2200)   # la sauvegarde automatique se fait toutes les 1,5 s
    if not h.evaluate("()=>!!localStorage.getItem('gd_tel_run')"): b.close(); return 'aucune sauvegarde de la partie'
    h.reload(); h.wait_for_timeout(3500)
    if not h.evaluate("()=>typeof SALLE_TEL!=='undefined'&&SALLE_TEL.active()"): b.close(); return 'la télécommande ne revient pas après le plantage'
    paused = h.evaluate("()=>!!SALLE_TEL._state().paused")
    h.evaluate(RECO, 3); h.wait_for_timeout(1500)
    if h.evaluate("()=>!!SALLE_TEL._state().paused"): 
        h.evaluate("()=>{const T=SALLE_TEL._state();Object.values(T.players).forEach(p=>{p.skip=1});}")
        res = 'reste en pause après le retour des joueurs'
        b.close(); return res
    last = None; since = time.time(); t1 = time.time(); res = 'ok'
    while time.time() - t1 < 120:
        st = h.evaluate(JS_STEP)
        if st[0] in ('end', 'bilan'): break
        if st[0] in ('menu', 'lobby', 'gone'): res = 'retour inattendu au ' + st[0]; break
        k = tuple(st)
        if k != last: last = k; since = time.time()
        elif time.time() - since > 30: res = 'BLOQUÉ après reprise en phase %s' % st[0]; break
        h.wait_for_timeout(150)
    else: res = 'TROP LONG après reprise'
    if errs: res += ' | erreurs : ' + '; '.join(errs[:2])
    b.close(); return res if paused or res != 'ok' else 'ok (pas de pause détectée)'

with sync_playwright() as p:
    probe = p.chromium.launch(); pg = probe.new_context().new_page()
    pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    pg.goto(URL + 'index.html?bus=local'); pg.wait_for_timeout(1000)
    games = pg.evaluate("()=>Object.keys(SALLE_TEL._games).map(Number)"); probe.close()
    for num in games:
        if ONLY and num not in ONLY: continue
        r = un_jeu(p, num); bad = not r.startswith('ok')
        print(('  ✘ ' if bad else '  ✔ ') + 'jeu %2d : %s' % (num, r), flush=True)
        if bad: fails.append((num, r))
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
