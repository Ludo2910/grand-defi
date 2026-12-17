#!/usr/bin/env python3
"""Joueurs automatiques : fait jouer chaque jeu de la télécommande par de faux téléphones (messages réels du salon)
avec 1, 2, 5 et 15 joueurs, en accéléré, et signale les blocages et les erreurs.
Usage :  python3 tests/bots.py [numéro_de_jeu ...]      (sans argument : tous les jeux)"""
import os, sys, time, socket, subprocess, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]
NS = [int(x) for x in os.environ.get('BOTS_N', '1,2,5,15').split(',')]

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP, JS_STEP
srv, PORT = serveur()
URL = 'http://localhost:%d/' % PORT

fails = []
def run_one(p, num, N):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    errs = []
    h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:160]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(1000)
    h.evaluate("()=>SALLE_TEL.open()")
    h.evaluate(JS_SETUP, N); h.wait_for_timeout(600)
    got = h.evaluate("()=>SALLE_TEL._api.online().length")
    if got != N: errs.append('seulement %d/%d bots connectés' % (got, N))
    gdef = h.evaluate("(n)=>{const g=SALLE_TEL._games[n];return g?{min:g.min||1,title:g.title}:null}", num)
    if gdef and N < gdef['min']:
        b.close(); return 'saute (minimum %d joueurs)' % gdef['min']
    h.evaluate("(n)=>{SALLE_TEL._api.startGame(n)}", num)
    h.evaluate("()=>{const T=SALLE_TEL._state();if(T&&T.def){T.n=Math.min(T.n,2)}}")
    t0 = time.time(); last = None; since = time.time(); res = 'ok'; qs = 0
    while time.time() - t0 < 120:
        try: st = h.evaluate(JS_STEP)
        except Exception as e: errs.append('évaluation : ' + str(e)[:100]); break
        if st[0] == 'end' or st[0] == 'bilan': break
        if st[0] == 'menu' or st[0] == 'lobby' or st[0] == 'gone': res = 'retour inattendu au ' + st[0]; break
        key = tuple(st)
        if key != last: last = key; since = time.time()
        elif time.time() - since > 30: res = 'BLOQUÉ en phase %s (question %s)' % (st[0], st[1]); break
        h.wait_for_timeout(150)
    else:
        res = 'TROP LONG (>120 s)'
    if errs: res += ' | erreurs : ' + '; '.join(errs[:2])
    b.close(); return res

with sync_playwright() as p:
    probe = p.chromium.launch(); c = probe.new_context(); pg = c.new_page()
    pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    pg.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    pg.goto(URL + 'index.html?bus=local'); pg.wait_for_timeout(1000)
    games = pg.evaluate("()=>Object.keys(SALLE_TEL._games).map(Number)"); probe.close()
    for num in games:
        if ONLY and num not in ONLY: continue
        for N in NS:
            r = run_one(p, num, N)
            bad = not (r == 'ok' or r.startswith('saute'))
            print(('  ✘ ' if bad else '  ✔ ') + 'jeu %2d · %2d joueur(s) : %s' % (num, N, r), flush=True)
            if bad: fails.append((num, N, r))
srv.terminate()
print('\n%d problème(s)' % len(fails))
sys.exit(1 if fails else 0)
