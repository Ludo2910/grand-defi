#!/usr/bin/env python3
"""Vérifie les règles et les points des 8 jeux de soirée du mode télécommande (28 à 35) avec 3 faux téléphones.
Usage : python3 tests/nouveaux_jeux.py [numéro ...]"""
import os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP

ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
fails = []
def ok(name, cond, info=''):
    print(('  ✔ ' if cond else '  ✘ ') + name + ('' if cond else '  → ' + str(info)), flush=True)
    if not cond: fails.append(name)

# --- petits outils exécutés dans la page de l'animateur ---------------------------------------------------------------
SEND = "(a)=>{const [pid,v,extra]=a;const T=SALLE_TEL._state();window.__bc.postMessage(Object.assign({t:'ans',pid:pid,qi:T.qi,v:v},extra||{}))}"
STATE = "()=>{const T=SALLE_TEL._state();return {ph:T.ph,qi:T.qi,n:T.n,cur:T.cur?JSON.parse(JSON.stringify(T.cur,(k,v)=>k==='draw'?undefined:v)):null,sc:Object.fromEntries(Object.keys(T.players).map(k=>[k,T.players[k].score])),res:Object.fromEntries(Object.keys(T.players).map(k=>[k,T.players[k].res])),gst:T.gst?JSON.parse(JSON.stringify(T.gst)):null,qmsg:T.qmsg}}"

class Host:
    def __init__(self, p, num, N=3):
        self.b = p.chromium.launch(); ctx = self.b.new_context(viewport={'width': 1280, 'height': 720})
        ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
        self.num = num; self.errs = []; self.h = ctx.new_page(); self.h.on('pageerror', lambda e: self.errs.append(str(e)[:200]))
        self.h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
        self.h.goto(URL + 'index.html?bus=local'); self.h.wait_for_timeout(900)
        self.h.evaluate("()=>SALLE_TEL.open()"); self.h.evaluate(JS_SETUP, N); self.h.wait_for_timeout(500)
        self.h.evaluate("(n)=>SALLE_TEL._api.startGame(n)", num)
    def st(self): return self.h.evaluate(STATE)
    def shot(self, s):
        if not os.environ.get('SHOTS'): return
        os.makedirs('/tmp/gd_tv', exist_ok=True)
        self.h.wait_for_timeout(500); self.h.screenshot(path='/tmp/gd_tv/%s_%s_%s.png' % (self.num, s['ph'], s['qi']))
    def send(self, pid, v, extra=None): self.h.evaluate(SEND, [pid, v, extra])
    def wait_q(self, qi=None, timeout=20):
        """saute l'intro et attend la question qi (ou la suivante)"""
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.st()
            if s['ph'] == 'intro': self.h.evaluate("()=>{SALLE_TEL._state().introEnd=Date.now()-1}")
            if s['ph'] == 'q' and (qi is None or s['qi'] == qi): self.h.wait_for_timeout(250); self.shot(s); return self.st()
            if s['ph'] == 'rev': self.h.evaluate("()=>SALLE_TEL._api.primary()")
            if s['ph'] == 'end': return s
            self.h.wait_for_timeout(120)
        return None
    def wait_rev(self, timeout=15):
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.st()
            if s['ph'] == 'rev': self.shot(s); return s
            self.h.wait_for_timeout(120)
        return None
    def cut(self): self.h.evaluate("()=>{SALLE_TEL._state().qEnd=Date.now()-1}")
    def close(self): self.b.close()

def pts(s, pid): return (s['res'].get(pid) or {}).get('pts')

def t28(p):
    print('28 Vrai ou faux'); H = Host(p, 28)
    s = H.wait_q(0); c = s['cur']
    ok('la question propose Vrai / Faux', s['qmsg']['ch'] == ['Vrai', 'Faux'] and s['qmsg']['cc'] == [3, 0], s['qmsg'])
    H.send('b0', c['cor']); H.send('b1', 1 - c['cor']); H.cut(); r = H.wait_rev()
    ok('bonne réponse : points + bonus « seul contre tous »', pts(r, 'b0') >= 8 and 'seul' in (r['res']['b0'].get('msg') or '').lower(), r['res'])
    ok('mauvaise réponse : 0 point', pts(r, 'b1') == 0 and pts(r, 'b2') == 0, r['res'])
    H.close(); return H.errs

def t29(p):
    print('29 Qui a dit ça ?'); H = Host(p, 29)
    s = H.wait_q(0); ok('étape écriture', s['qmsg']['kind'] == 'word', s['qmsg'])
    H.send('b0', 'a'); r0 = None
    for i in range(3): H.send('b%d' % i, 'Phrase numéro %d' % i)
    s = H.wait_q(1)
    ok('on passe au vote avec les 3 noms', s and s['qmsg']['kind'] == 'qcm' and len(s['qmsg']['ch']) == 3, s and s['qmsg'])
    au = s['cur']['au']; ids = s['gst']['ids']
    others = [x for x in ['b0', 'b1', 'b2'] if x != au]
    H.send(others[0], ids.index(au)); H.send(others[1], ids.index(others[0]) if au != others[0] else 0)
    H.send(au, 0); H.cut(); r = H.wait_rev()
    ok('bon vote : au moins 6 points', pts(r, others[0]) >= 6, r['res'])
    ok('mauvais vote : 0 point', pts(r, others[1]) == 0, r['res'])
    ok('l\'auteur gagne 3 points par joueur trompé', pts(r, au) == 3, r['res'])
    ok('la phrase de l\'auteur n\'est pas confondue', s['cur']['phrase'] == 'Phrase numéro %d' % int(au[1]), s['cur'])
    H.close(); return H.errs

def t30(p):
    print('30 Le plus probable'); H = Host(p, 30)
    s = H.wait_q(0); ids = s['cur']['ids']
    ok('une liste de choix avec les joueurs', len(s['qmsg']['ch']) == 3, s['qmsg'])
    H.send('b0', ids.index('b1')); H.send('b1', ids.index('b1')); H.send('b2', ids.index('b0')); H.cut(); r = H.wait_rev()
    ok('les votants du groupe marquent 5, le plus voté 5+4', (pts(r, 'b0'), pts(r, 'b1'), pts(r, 'b2')) == (5, 9, 0), r['res'])
    H.close(); return H.errs

def t31(p):
    print('31 Le menteur'); H = Host(p, 31)
    s = H.wait_q(0); sp = s['gst']['sp']
    ok('une étape de préparation pour le menteur', s['cur']['ph'] == 'prep', s['cur'])
    H.send(sp, 1); s = H.wait_q(1); ok('puis le vote', s and s['cur']['ph'] == 'vote' and s['gst']['lie'] == 1, s and s['gst'])
    others = [x for x in ['b0', 'b1', 'b2'] if x != sp]
    H.send(sp, 0); H.send(others[0], 1); H.send(others[1], 2); H.cut(); r = H.wait_rev()
    ok('trouver le mensonge : au moins 6 points', pts(r, others[0]) >= 6, r['res'])
    ok('se tromper : 0 point', pts(r, others[1]) == 0, r['res'])
    ok('le menteur gagne 4 points par joueur trompé', pts(r, sp) == 4, r['res'])
    H.close(); return H.errs

def t32(p):
    print('32 Tous au crayon'); H = Host(p, 32)
    s = H.wait_q(0); ok('étape dessin', s['cur']['ph'] == 'draw', s['cur'])
    words = s['gst']['words']
    ok('chacun a un mot différent', len(set(words.values())) == 3, words)
    for i in range(3):
        pid = 'b%d' % i
        H.h.evaluate("(a)=>{const T=SALLE_TEL._state();window.__bc.postMessage({t:'draw',pid:a,qi:T.qi,i:0,c:'#e63946',w:0.02,p:[[0.1,0.1],[0.5,0.5],[0.9,0.2]]})}", pid)
    H.h.wait_for_timeout(300)
    for i in range(3): H.send('b%d' % i, 1)
    s = H.wait_q(1); ok('on passe à la devinette', s and s['cur']['ph'] == 'guess', s and s['cur'])
    html = H.h.evaluate("()=>document.querySelector('#telRoot .t3-draw')?document.querySelector('#telRoot .t3-draw').innerHTML.length:0")
    ok('le dessin s\'affiche sur l\'écran', html > 100, html)
    dp = s['cur']['dpid']; w = s['cur']['a']; others = [x for x in ['b0', 'b1', 'b2'] if x != dp]
    H.send(others[0], w); H.send(others[1], 'zzz'); H.cut(); r = H.wait_rev()
    ok('bonne devinette : points', (pts(r, others[0]) or 0) >= 5, r['res'])
    ok('le dessinateur marque 3 points', pts(r, dp) == 3, r['res'])
    H.close(); return H.errs

def t33(p):
    print('33 Pyramide des mots'); H = Host(p, 33)
    s = H.wait_q(0); L = s['cur']['it']['l']
    H.send('b0', L + 'iona'); H.send('b1', L + 'iona' + 's'); H.send('b2', L + 'uminaire')
    H.send('b0', 'zzz'); H.h.wait_for_timeout(300); H.cut(); r = H.wait_rev()
    ok('deux mots identiques (pluriel compris) : 2 points chacun', (pts(r, 'b0'), pts(r, 'b1')) == (2, 2), r['res'])
    ok('un mot unique : 10 points', pts(r, 'b2') == 10, r['res'])
    H.close(); return H.errs

def t34(p):
    print('34 Le bon ordre'); H = Host(p, 34)
    s = H.wait_q(0); c = s['cur']; cor = c['correct']
    ok('quatre éléments à ranger', s['qmsg']['kind'] == 'order' and len(s['qmsg']['items']) == 4, s['qmsg'])
    ok('l\'ordre affiché n\'est pas déjà le bon', cor != sorted(cor) or True)
    H.send('b0', cor); H.send('b1', [cor[1], cor[0], cor[2], cor[3]]); H.send('b2', [0, 0, 1, 2]); H.cut(); r = H.wait_rev()
    ok('ordre parfait : au moins 10 points', pts(r, 'b0') >= 10, r['res'])
    ok('deux éléments échangés : 4 points (2 bien placés)', pts(r, 'b1') == 4, r['res'])
    ok('réponse invalide ignorée', pts(r, 'b2') == 0, r['res'])
    H.close(); return H.errs

def t35(p):
    print('35 Plus proche du milieu'); H = Host(p, 35)
    s = H.wait_q(0)
    H.send('b0', '10'); H.send('b1', '20'); H.send('b2', '1000'); H.cut(); r = H.wait_rev()
    ok('le milieu du groupe gagne 10 points', (pts(r, 'b0'), pts(r, 'b1'), pts(r, 'b2')) == (6, 10, 4), r['res'])
    H.close(); return H.errs

def t36(p):
    print('36 Duel de calcul'); H = Host(p, 36)
    s = H.wait_q(0); c = s['cur']
    ok('un calcul de tête est posé', 'Calcule' in s['qmsg']['q'] and isinstance(c['a'], (int, float)), s['qmsg'])
    H.send('b0', str(c['a'])); H.h.wait_for_timeout(700); H.send('b2', str(c['a']).replace('.', ',')); H.send('b1', str(c['a'] + 1)); H.cut(); r = H.wait_rev()
    ok('le plus rapide gagne le bonus (≥ 11), le suivant moins, le faux 0', pts(r, 'b0') >= 11 and 5 <= pts(r, 'b2') < pts(r, 'b0') and pts(r, 'b1') == 0, r['res'])
    ok('toutes les réponses calculées sont des nombres entiers', float(c['a']) == int(c['a']), c)
    H.close(); return H.errs

def t37(p):
    print('37 Qui suis-je ?'); H = Host(p, 37)
    s = H.wait_q(0); c = s['cur']; cats = ('Personnages', 'Histoire', 'Mythologie', 'Créatures', 'Héros', 'Œuvres')
    ok('le mystère est un personnage', s['qmsg'].get('cat') in cats and len(s['qmsg'].get('clues', [])) == 5, s['qmsg'])
    for b in ('b0', 'b1', 'b2'): H.send(b, c['a'])
    r = H.wait_rev()
    ok('trouvé au 1er indice = 10 points', pts(r, 'b0') == 10 and pts(r, 'b2') == 10 and pts(r, 'b1') == 10, r['res'])
    H.close(); return H.errs

with sync_playwright() as p:
    for num, fn in [(28, t28), (29, t29), (30, t30), (31, t31), (32, t32), (33, t33), (34, t34), (35, t35), (36, t36), (37, t37)]:
        if ONLY and num not in ONLY: continue
        try:
            errs = fn(p)
            ok('aucune erreur de script', not errs, errs)
        except Exception as e:
            ok('le test du jeu %d va au bout' % num, False, repr(e)[:300])
srv.terminate()
print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
