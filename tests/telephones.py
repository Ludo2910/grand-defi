#!/usr/bin/env python3
"""Téléphones : joue chaque jeu avec un vrai écran de téléphone simulé (3 tailles) et contrôle l'affichage :
pas de défilement de page, rien qui dépasse de l'écran, boutons assez grands, pas de boutons superposés.
Les captures sont enregistrées dans /tmp/gd_tel/.   Usage :  python3 tests/telephones.py [numéro_de_jeu ...]"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER, JS_SETUP, JS_STEP
from playwright.sync_api import sync_playwright
ONLY = [int(a) for a in sys.argv[1:] if a.isdigit()]
TAILLES = [tuple(int(v) for v in x.split('x')) for x in os.environ.get('TEL_TAILLES', '320x568,390x760,667x375').split(',')]
OUT = '/tmp/gd_tel'; os.makedirs(OUT, exist_ok=True)
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT

CHECK = """()=>{
  const W=innerWidth,H=innerHeight,r=[],d=document.documentElement;
  if(d.scrollHeight>H+2||document.body.scrollHeight>H+2) r.push('défilement vertical ('+Math.max(d.scrollHeight,document.body.scrollHeight)+' > '+H+')');
  if(d.scrollWidth>W+2) r.push('défilement horizontal');
  const vis=e=>{const b=e.getBoundingClientRect();if(b.width<1||b.height<1)return null;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0)return null;return b};
  const name=e=>e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+(e.tagName==='BUTTON'?'«'+(e.textContent||'').trim().slice(0,12)+'»':'');
  let n=0;
  document.querySelectorAll('#app *').forEach(e=>{if(n>3)return;const b=vis(e);if(!b)return;
    if(e.closest('svg')&&e.tagName.toLowerCase()!=='svg')return;
    if(b.right>W+2||b.left<-2||b.bottom>H+2||b.top<-2){ if(e.closest('.scroll,[data-scroll]'))return; n++;r.push('dépasse de l\\'écran : '+name(e)+' ['+Math.round(b.left)+','+Math.round(b.top)+','+Math.round(b.right)+','+Math.round(b.bottom)+']')}});
  const bt=[...document.querySelectorAll('#app button,#app .btn,#app [role=button]')].map(e=>[e,vis(e)]).filter(x=>x[1]);
  bt.forEach(([e,b])=>{if(b.height<28||b.width<28){if(!e.closest('.dtools'))r.push('bouton trop petit : '+name(e)+' '+Math.round(b.width)+'x'+Math.round(b.height))}});
  for(let i=0;i<bt.length;i++)for(let j=i+1;j<bt.length;j++){const a=bt[i][1],b=bt[j][1];if(bt[i][0].contains(bt[j][0])||bt[j][0].contains(bt[i][0]))continue;
    const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>6&&h>6)r.push('boutons superposés : '+name(bt[i][0])+' / '+name(bt[j][0]))}
  return r.slice(0,6)}"""
fails = []

def un_jeu(p, num, W, H):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    errs = []; h = ctx.new_page(); h.on('pageerror', lambda e: errs.append(str(e)[:140]))
    h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s')" % VER)
    h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(1000)
    code = h.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}")
    h.evaluate(JS_SETUP, 2)
    ph = ctx.new_page(); ph.set_viewport_size({'width': W, 'height': H}); ph.on('pageerror', lambda e: errs.append('tél ' + str(e)[:140]))
    ph.add_init_script("localStorage.setItem('gdj_me',JSON.stringify({pid:'pT',name:'Test',mk:(window.SALLE_MASC&&SALLE_MASC.list&&SALLE_MASC.list[0].id)||'hibou'}));localStorage.setItem('gdefi_vu','%s')" % VER)
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(1800)
    ph.wait_for_selector('button[data-a=keep]', timeout=4000)
    ph.evaluate("()=>document.querySelector('button[data-a=keep]').click()")
    ph.wait_for_timeout(1200)
    nn = h.evaluate("()=>SALLE_TEL._api.online().length")
    if nn < 3: tx = ph.evaluate("()=>document.body.innerText.slice(0,80)"); b.close(); return ['le téléphone ne rejoint pas (%d en ligne) : %r' % (nn, tx)]
    h.evaluate("(n)=>{SALLE_TEL._api.startGame(n)}", num)
    h.evaluate("()=>{const T=SALLE_TEL._state();if(T&&T.def){T.n=Math.min(T.n,2)}}")
    probs = []; seen = set(); t0 = time.time()
    while time.time() - t0 < 60:
        try: st = h.evaluate(JS_STEP)
        except Exception: break
        if st[0] in ('end', 'bilan', 'gone'): break
        key = (st[0], st[1])
        if st[0] in ('q', 'rev', 'intro') and key not in seen:
            # on attend l'affichage du téléphone, puis on contrôle (la boucle a pu déjà avancer : on garde le jeu en pause pendant le contrôle)
            ph.wait_for_timeout(450)
            for pr in ph.evaluate(CHECK):
                probs.append('%s q%s : %s' % (st[0], st[1], pr))
            if st[0] == 'q' and not any(k[0] == 'q' for k in seen): ph.screenshot(path='%s/jeu%02d_%dx%d.png' % (OUT, num, W, H))
            seen.add(key)
        h.wait_for_timeout(120)
    if errs: probs.append('erreurs : ' + '; '.join(errs[:2]))
    b.close(); return sorted(set(probs))

with sync_playwright() as p:
    probe = p.chromium.launch(); pg = probe.new_context().new_page()
    pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    pg.goto(URL + 'index.html?bus=local'); pg.wait_for_timeout(1000)
    games = pg.evaluate("()=>Object.keys(SALLE_TEL._games).map(Number)"); probe.close()
    for num in games:
        if ONLY and num not in ONLY: continue
        for (W, H) in TAILLES:
            r = un_jeu(p, num, W, H)
            print(('  ✘ ' if r else '  ✔ ') + 'jeu %2d · %dx%d%s' % (num, W, H, (' : ' + ' | '.join(r)) if r else ''), flush=True)
            if r: fails.append((num, W, H, r))
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
