#!/usr/bin/env python3
"""Tests automatiques du Grand Défi.  Usage :  python3 tests/run.py [--rapide]
--rapide saute le test de salon calme (35 s).  Code de sortie 0 = tout est bon."""
import os, re, subprocess, sys, json, time, socket, glob
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAPIDE = '--rapide' in sys.argv
res = []

def ok(nom, cond, detail=''):
    res.append((nom, bool(cond), detail))
    print(('  ✔ ' if cond else '  ✘ ') + nom + ((' — ' + str(detail)) if (detail and not cond) else ''), flush=True)

def read(f): return open(os.path.join(ROOT, f), encoding='utf-8').read()

# ---------- 1. fichiers : syntaxe et numéros de version ----------
print('Fichiers')
bad = []
for f in glob.glob(ROOT + '/*.js'):
    r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
    if r.returncode: bad.append(os.path.basename(f) + ' : ' + r.stderr.strip().splitlines()[0][:120])
ok('syntaxe de tous les fichiers .js', not bad, bad)
bad = []
for f in ('index.html', 'jouer.html'):
    for i, m in enumerate(re.finditer(r'<script>(.*?)</script>', read(f), re.S)):
        open('/tmp/_gd_inline.js', 'w').write(m.group(1))
        r = subprocess.run(['node', '--check', '/tmp/_gd_inline.js'], capture_output=True, text=True)
        if r.returncode: bad.append(f + ' script ' + str(i))
ok('syntaxe des scripts dans index.html et jouer.html', not bad, bad)
vj = json.loads(read('version.json'))['v']
sw = int(re.search(r"const C='gd-v(\d+)'", read('sw.js')).group(1))
vs = set()
for f in ('index.html', 'jouer.html'):
    t = read(f); vs |= set(re.findall(r'\?v=(\d+)', t)); vs |= set(re.findall(r'GD_VERSION=(\d+)', t))
ok('même numéro de version partout (%s)' % vj, vs == {str(vj)} and sw == vj, 'version.json=%s sw=%s pages=%s' % (vj, sw, sorted(vs)))
miss = [u for u in re.findall(r"'([^']+\.(?:js|css|html|json|png|svg|woff2|jpg))'", re.search(r"const F=\[(.*?)\];", read('sw.js'), re.S).group(1)) if not u.startswith('http') and not os.path.exists(os.path.join(ROOT, u))]
ok('tous les fichiers du cache existent', not miss, miss[:5])
refs = []
for f in ('index.html', 'jouer.html'):
    for u in re.findall(r'(?:src|href)="([^"#]+?)(?:\?v=\d+)?"', read(f)):
        if u.startswith(('http', 'data:')) or "'" in u: continue
        if not os.path.exists(os.path.join(ROOT, u)): refs.append(f + ' → ' + u)
ok('tous les fichiers appelés par les pages existent', not refs, refs[:5])
ok('aucun fichier de maquette ni code d\'invitation dans le dépôt', not glob.glob(ROOT + '/maquettes-*.html'))

# ---------- serveur local ----------
s = socket.socket(); s.bind(('', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = 'http://localhost:%d/' % PORT
VER = str(vj)

def phone(ctx, pid, name, code):
    ph = ctx.new_page(); ph.set_viewport_size({'width': 390, 'height': 760})
    ph.add_init_script("window.__st=0;localStorage.setItem('gdj_me',JSON.stringify({pid:'%s',name:'%s',mk:(window.SALLE_MASC&&SALLE_MASC.list&&SALLE_MASC.list[0].id)||'hibou'}));localStorage.setItem('gdefi_vu','%s')" % (pid, name, VER))
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(1200)
    for sel in ('.go', 'text=Continuer en tant que'):
        try: ph.click(sel, timeout=6000, no_wait_after=True); break
        except Exception: pass
    ph.wait_for_timeout(1500); return ph

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
        errs = []
        def host_page():
            h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:160]))
            h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER); return h

        print('Connexion')
        host = host_page(); host.goto(URL + 'index.html?bus=local'); host.wait_for_timeout(1200)
        code = host.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}")
        a = phone(ctx, 'pA', 'Ana', code)
        for _ in range(20):
            if host.evaluate("()=>Object.keys(SALLE_TEL._state().players)") == ['pA']: break
            host.wait_for_timeout(500)
        ok('un joueur rejoint le salon', host.evaluate("()=>Object.keys(SALLE_TEL._state().players)") == ['pA'])
        if not RAPIDE:
            a.evaluate("()=>{window.__st=0}")
            a.wait_for_timeout(35000)
            ok('salon calme 35 s : pas de « Connexion perdue »', not a.evaluate("()=>/connexion perdue/i.test(document.body.innerText)"))
        ok('mise à jour différée : pas « occupé » au salon', host.evaluate("()=>GD_BUSY()") is False)
        ok('mise à jour différée : « occupé » pendant une question', host.evaluate("()=>{const T=SALLE_TEL._state();T.ph='mid';const r=GD_BUSY();T.ph='lobby';return r}") is True)

        print('Parcours')
        r = host.evaluate("""()=>{const T=SALLE_TEL._state();T.players.pX={pid:'pX',name:'X',mk:'hibou',on:1,last:Date.now()+1e9,score:0};T.order=['pA','pX'];
          T.players.pA.on=0;T.players.pA.last=0;T.players.pA.bye=1;
          T.par={m:0,N:3,seq:[26,10,23],sel:[]};SALLE_TEL._api.fixNext(1);SALLE_TEL._api.fixNext(2);
          return T.par.seq.map(n=>[n,SALLE_TEL._games[n].min||1])}""")
        ok('jeu suivant remplacé si pas assez de joueurs', all(m <= 1 for n, m in r), r)

        print('Code de salon')
        h2 = host_page(); h2.goto(URL + 'index.html?bus=local'); h2.wait_for_timeout(1200)
        c2 = h2.evaluate("(c)=>{const o=TELBUS.newCode;let n=0;TELBUS.newCode=()=>{if(n++===0)return c;TELBUS.newCode=o;return o()};SALLE_TEL.open();return SALLE_TEL._state().code}", code)
        h2.wait_for_timeout(1500)
        c3 = h2.evaluate("()=>SALLE_TEL._state().code")
        ok('code déjà pris : le second écran en change', c2 == code and c3 != code, (code, c2, c3))
        h2.close()

        print('Dessin')
        host.evaluate("()=>{SALLE_TEL._state().order=['pA'];delete SALLE_TEL._state().players.pX}")
        dessin = host.evaluate("""()=>{const T=SALLE_TEL._state(),api=SALLE_TEL._api,G=SALLE_TEL._games[10];
          T.players.pB={pid:'pB',name:'Bob',mk:T.players.pA.mk,on:1,last:Date.now()+1e9,score:0,joined:2};T.order=['pA','pB'];
          T.players.pA.on=1;T.players.pA.bye=0;T.players.pA.last=Date.now()+1e9;
          T.cfg={n:'3',sec:'60',diff:'Tous'};T.def=G;T.g=10;T.n=3;T.qi=-1;T.used={};T.items=null;T.par=null;
          Object.values(T.players).forEach(p=>{p.score=0;p.priv=null});T.gst={};G.prep();api.nextQ();return T.ph}""")
        ok('une manche de Dessin démarre', dessin == 'q', dessin)
        a.wait_for_timeout(1500)
        ok('le téléphone affiche la zone de dessin ou le mot', a.evaluate("()=>!!document.getElementById('dcv')||/dessin|mot/i.test(document.body.innerText)"))
        ok('aucune erreur de script', not errs, errs[:3])
        b.close()
finally:
    srv.terminate()

echecs = [r for r in res if not r[1]]
print('\n%d vérifications, %d échec(s)' % (len(res), len(echecs)))
sys.exit(1 if echecs else 0)
