#!/usr/bin/env python3
"""Vérifie les 12 jeux de réflexion du mode télécommande (48 à 59) avec 3 faux téléphones : règles, points, toutes les difficultés.
Usage : python3 tests/reflexion.py [numéro ...]   (SHOTS=1 pour garder des captures dans /tmp/gd_tv)"""
import os, sys, re
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nouveaux_jeux.py'), encoding='utf-8').read()
exec(_src[:_src.index('def t28(')].replace('ONLY = ', '_ONLY = '))

ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]

def passe(H, n=6):
    for _ in range(n):
        H.cut(); r = H.wait_rev(4)
        if r: return r
    return H.wait_rev(8)

def num_simple(p, num, name):
    print(num, name); H = Host(p, num)
    for qi in range(3):
        s = H.wait_q(qi); c = s['cur']
        a = c['a']; good = str(a).replace('.', ',')
        H.send('b0', good); H.send('b1', str(a + 1)); r = passe(H)
        ok('q%d : bonne réponse ≥ 5 points, fausse = 0, sans réponse = 0' % qi, (pts(r, 'b0') or 0) >= 5 and pts(r, 'b1') == 0 and pts(r, 'b2') == 0, (c.get('expl'), a, r['res']))
    H.close(); return H.errs

def qcm_simple(p, num, name, n=3):
    print(num, name); H = Host(p, num)
    for qi in range(n):
        s = H.wait_q(qi); c = s['cur']
        ch = s['qmsg']['ch']; cor = c['cor']
        ok('q%d : bonne réponse parmi les choix, choix tous différents' % qi, 0 <= cor < len(ch) and len(set(ch)) == len(ch), s['qmsg'])
        H.send('b0', cor); H.send('b1', (cor + 1) % len(ch)); r = passe(H)
        ok('q%d : bon ≥ 5, faux = 0' % qi, (pts(r, 'b0') or 0) >= 5 and pts(r, 'b1') == 0, r['res'])
    H.close(); return H.errs

def word_simple(p, num, name):
    print(num, name); H = Host(p, num)
    for qi in range(2):
        s = H.wait_q(qi); c = s['cur']
        H.send('b1', 'zzzzzz'); H.h.wait_for_timeout(200); H.send('b0', c['oks'][0]); r = passe(H)
        ok('q%d : bon mot ≥ 8 points (premier), faux = 0' % qi, (pts(r, 'b0') or 0) >= 8 and pts(r, 'b1') == 0, r['res'])
    H.close(); return H.errs

def t49(p):
    print(49, 'Le compte est bon'); H = Host(p, 49)
    for qi in range(3):
        s = H.wait_q(qi); c = s['cur']
        expr = c['sol'].split(' = ')[0]
        H.send('b1', str(c['pl'][0])); H.h.wait_for_timeout(150)
        H.send('b2', '999+999'); H.h.wait_for_timeout(150)
        H.send('b0', expr); r = passe(H)
        ok('q%d (%s) : la solution donnée est acceptée (≥ 10 pts)' % (qi, c['sol']), (pts(r, 'b0') or 0) >= 10, r['res'])
        d = abs(c['pl'][0] - c['tg']); exp = 5 if d <= 2 else 4 if d <= 5 else 2 if d <= 10 else 0
        ok('q%d : un calcul approché marque selon l\'écart' % qi, pts(r, 'b1') == exp, (d, r['res']))
        ok('q%d : plaque non autorisée refusée' % qi, pts(r, 'b2') == 0, r['res'])
    H.close(); return H.errs

def t52(p):
    print(52, 'Le nombre mystère'); H = Host(p, 52)
    s = H.wait_q(0); c = s['cur']; x = c['x']
    H.send('b1', str(x - 1 if x > 1 else x + 1)); H.h.wait_for_timeout(200)
    acks = H.h.evaluate("()=>1")
    lo, hi, n = 1, c['mx'], 0
    while True:
        g = (lo + hi) // 2; n += 1; H.send('b0', str(g)); H.h.wait_for_timeout(120)
        if g == x: break
        if g < x: lo = g + 1
        else: hi = g - 1
    r = passe(H)
    ok('recherche par moitié (%d essais) : au moins 10 points' % n, (pts(r, 'b0') or 0) >= 10, r['res'])
    ok('pas trouvé : 0 point', pts(r, 'b1') == 0, r['res'])
    H.close(); return H.errs

def t53(p):
    print(53, 'Code secret'); H = Host(p, 53)
    s = H.wait_q(0); c = s['cur']; code = c['code']
    q = s['qmsg']; ok('le téléphone demande %d chiffres avec essais' % c['len'], q.get('retry') and q.get('maxLen') == c['len'], q)
    H.send('b1', '1' * c['len']); H.h.wait_for_timeout(200); H.send('b1', '9' * c['len']); H.h.wait_for_timeout(200)
    st = H.st(); hist = (st['res'] or {})
    H.send('b0', code); r = passe(H)
    ok('code trouvé du premier coup : 13 points', pts(r, 'b0') == 13, r['res'])
    ok('pas trouvé : 0', pts(r, 'b1') == 0, r['res'])
    H.close(); return H.errs

def logic_check(p):
    print(56, 'Logique pure : toutes les difficultés')
    H = Host(p, 56); H.wait_q(0)
    res = H.h.evaluate("""()=>{const out=[];for(const d of ['Facile','Moyen','Difficile']){const T=SALLE_TEL._state();T.cfg.diff=d;for(let i=0;i<40;i++){const m=SALLE_TEL._games[56].ask();out.push([d,T.cur.prem.join(' '),T.cur.ask,T.cur.cor])}}return out}""")
    bad = [x for x in res if not x[1] or not x[2].endswith('?')]
    ok('120 questions de logique bien formées', not bad, bad[:3])
    print('    exemple :', res[5]); print('    exemple :', res[60]); print('    exemple :', res[110])
    H.close(); return H.errs

def gen_check(p):
    print('Générateurs : 200 tirages par jeu et par difficulté')
    H = Host(p, 48); H.wait_q(0)
    out = H.h.evaluate("""()=>{const G=SALLE_TEL._games,T=SALLE_TEL._state(),r={};for(const n of [48,50,54,55,57,59]){r[n]={n:0,bad:[]};for(const d of ['Facile','Moyen','Difficile']){T.cfg.diff=d;T.gst={used:{}};for(let i=0;i<200;i++){T.def=G[n];let m;try{m=G[n].ask()}catch(e){r[n].bad.push(String(e));continue}r[n].n++;const c=T.cur;
      if(n===50||n===57){if(!(c.cor>=0&&c.cor<m.ch.length)||new Set(m.ch).size!==m.ch.length)r[n].bad.push(m.q+' '+m.ch)}
      else if(!(typeof c.a==='number'&&isFinite(c.a)&&c.a>=0))r[n].bad.push(JSON.stringify(c).slice(0,120))}}}T.def=G[48];return r}""")
    for n, v in out.items(): ok('jeu %s : %d tirages valides' % (n, v['n']), not v['bad'], v['bad'][:3])
    ce = H.h.evaluate("""()=>{const G=SALLE_TEL._games,T=SALLE_TEL._state(),bad=[];T.def=G[49];for(const d of ['Facile','Moyen','Difficile']){T.cfg.diff=d;T.gst={used:{}};for(let i=0;i<60;i++){G[49].ask();const c=T.cur;const p={pid:'zz',q:{}};const r=G[49].answer(p,c.sol.split(' = ')[0]);if(!r||r.ok!==true)bad.push(c.sol+' '+JSON.stringify(r))}}T.def=G[48];return bad}""")
    ok('le compte est bon : 180 solutions vérifiées par le calculateur', not ce, ce[:3])
    H.close(); return H.errs

with sync_playwright() as p:
    tests = [(48, lambda p: num_simple(p, 48, 'Suites logiques')), (49, t49), (50, lambda p: qcm_simple(p, 50, 'Signes manquants')),
             (51, lambda p: word_simple(p, 51, 'Énigmes')), (52, t52), (53, t53), (54, lambda p: num_simple(p, 54, 'Pyramide')),
             (55, lambda p: num_simple(p, 55, 'Balance des fruits')), (56, lambda p: qcm_simple(p, 56, 'Logique pure')), (56, logic_check),
             (57, lambda p: qcm_simple(p, 57, 'Casse-tête du temps')), (58, lambda p: word_simple(p, 58, 'Le mot en commun')),
             (59, lambda p: num_simple(p, 59, 'Compte les formes')), (0, gen_check)]
    for num, fn in tests:
        if ONLY and num not in ONLY: continue
        try:
            errs = fn(p); ok('aucune erreur de script', not errs, errs)
        except Exception as e:
            ok('le test du jeu %d va au bout' % num, False, repr(e)[:300])
srv.terminate()
print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
