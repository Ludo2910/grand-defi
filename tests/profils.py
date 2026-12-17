#!/usr/bin/env python3
"""Profils sur téléphone : après le scan, choix « Déjà joué » / « Nouveau joueur », date de dernière partie,
et impossible de créer deux profils avec le même nom.   Usage : python3 tests/profils.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER
from playwright.sync_api import sync_playwright
srv, PORT = serveur(); URL = 'http://localhost:%d/' % PORT
bad = []
def ok(t, c, d=''):
    print('  %s %s%s' % ('✔' if c else '✘', t, '' if c else ' ' + str(d)))
    if not c: bad.append(t)
def tel(ctx, code, ident=None, W=390, H=760):
    ph = ctx.new_page(); ph.set_viewport_size({'width': W, 'height': H}); errs = []
    ph.on('pageerror', lambda e: errs.append(str(e)[:140]))
    ph.add_init_script("localStorage.setItem('gdefi_vu','%s');" % VER + ("localStorage.setItem('gdj_me',JSON.stringify(%s));" % ident if ident else ''))
    ph.goto(URL + 'jouer.html?c=%s&bus=local' % code); ph.wait_for_timeout(2500); ph.errs = errs; return ph
txt = lambda ph: ph.evaluate("()=>document.body.innerText")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
        h = ctx.new_page(); errs = []; h.on('pageerror', lambda e: errs.append(str(e)[:140]))
        h.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s');localStorage.setItem('gdefi_espace','\"fam\"')" % VER)
        h.goto(URL + 'index.html?bus=local'); h.wait_for_timeout(1200)
        code = h.evaluate("()=>{SALLE_TEL.open();return SALLE_TEL._state().code}")
        print('Aucun profil enregistré')
        a = tel(ctx, code)
        ok('sans profil : on passe directement au prénom', 'Comment tu t' in txt(a), txt(a)[:80])
        print('Avec des profils')
        h.evaluate("""()=>{const U=SALLE_TEL._api.U;U.profileAdd('Marie','');U.profileAdd('Théo','');U.profileAdd('Léa','')}""")
        h.evaluate("""()=>{const k='gdefi_salle_log';
          const pl=JSON.parse(localStorage.getItem('gdefi_salle_players'));
          const m=pl.filter(x=>x.nom==='Marie')[0],t=pl.filter(x=>x.nom==='Théo')[0];
          const lg=[{at:Date.now()-864e5,num:26,dur:60,pid:m.id,nom:'Marie',rk:1,n:3,sc:50,mode:'tel'},{at:Date.now()-5*864e5,num:26,dur:60,pid:t.id,nom:'Théo',rk:2,n:3,sc:30,mode:'tel'}];
          localStorage.setItem(k,JSON.stringify(lg))}""")
        b1 = tel(ctx, code)
        t1 = txt(b1)
        ok('écran de choix : « Déjà joué » et « Nouveau joueur »', 'Déjà joué' in t1 and 'Nouveau joueur' in t1, t1[:120])
        b1.click('text=Déjà joué'); b1.wait_for_timeout(500)
        t2 = txt(b1)
        ok('liste avec les trois profils', all(n in t2 for n in ('Marie', 'Théo', 'Léa')), t2[:200])
        ok('date de dernière partie : hier / jamais joué', 'hier' in t2 and 'Pas encore joué' in t2, t2[:300])
        ok('le plus récent est en haut', t2.index('Marie') < t2.index('Théo') < t2.index('Léa'))
        ok('pas de défilement de la page', not b1.evaluate("()=>document.documentElement.scrollHeight>innerHeight+2"))
        b1.screenshot(path='/tmp/gd_profils_liste.png')
        b1.click('text=Retour'); b1.wait_for_timeout(300)
        b1.click('text=Nouveau joueur'); b1.wait_for_timeout(400)
        b1.fill('#name', 'marie'); b1.click('.go >> text=Suivant'); b1.wait_for_timeout(400)
        ok('nouveau joueur « marie » refusé (existe déjà)', 'existe déjà' in txt(b1) and 'Ta mascotte' not in txt(b1), txt(b1)[:150])
        b1.screenshot(path='/tmp/gd_profils_doublon.png')
        b1.fill('#name', 'Zoé'); b1.click('.go >> text=Suivant'); b1.wait_for_timeout(400)
        ok('nom différent accepté', 'Ta mascotte' in txt(b1), txt(b1)[:100])
        b1.click('.mg button >> nth=0'); b1.click(".go >> text=C'est parti"); b1.wait_for_timeout(1800)
        ok('Zoé a rejoint le salon', 'Zoé' in h.evaluate("()=>Object.values(SALLE_TEL._state().players).map(x=>x.name).join(',')"))
        ok('et son profil est créé', h.evaluate("()=>SALLE_TEL._api.U.profileHas('zoe')") is True)
        # un second téléphone essaie « Zoé » comme nouveau joueur (client qui a chargé la liste trop tôt : refus côté écran)
        c1 = tel(ctx, code, None)
        c1.click('text=Nouveau joueur'); c1.wait_for_timeout(300)
        c1.evaluate("()=>{}")
        c1.fill('#name', 'Léa'); c1.click('.go >> text=Suivant'); c1.wait_for_timeout(400)
        ok('« Léa » existe : refusé', 'existe déjà' in txt(c1))
        r = c1.evaluate("""(code)=>new Promise(res=>{const got=[];const b=TELBUS.open(code,m=>{if(m&&m.pid==='pZ')got.push(m.t)},st=>{if(st==='ok'){b.send({t:'join',pid:'pZ',name:'THÉO',mk:'hibou',nw:1,claim:0});setTimeout(()=>res(got),1200)}})})""", code)
        ok("côté écran : « THÉO » en nouveau joueur refusé (même sans la liste)", 'dup' in r and 'joined' not in r, r)
        print('Profil retrouvé')
        d = tel(ctx, code)
        d.click('text=Déjà joué'); d.wait_for_timeout(400)
        d.click('text=Théo'); d.wait_for_timeout(300); d.click('text=Oui, c'); d.wait_for_timeout(1800)
        ok('Théo retrouvé et connecté', 'Théo' in h.evaluate("()=>Object.values(SALLE_TEL._state().players).map(x=>x.name).join(',')"))
        print('Téléphone déjà connu')
        e = tel(ctx, code, '{pid:"pE",name:"Marie",mk:"hibou"}')
        te = txt(e)
        ok('choix : continuer / déjà joué / nouveau joueur', 'Continuer en tant que Marie' in te and 'Déjà joué' in te and 'Nouveau joueur' in te, te[:150])
        for W, H in ((320, 568), (390, 760), (667, 375)):
            e.set_viewport_size({'width': W, 'height': H}); e.wait_for_timeout(200)
            ok('écran de choix %dx%d : rien ne dépasse' % (W, H), not e.evaluate("()=>document.documentElement.scrollHeight>innerHeight+2||[...document.querySelectorAll('#app button')].some(b=>{const r=b.getBoundingClientRect();return r.bottom>innerHeight+2||r.right>innerWidth+2})"))
        e.screenshot(path='/tmp/gd_profils_choix.png')
        ok('aucune erreur de script', not errs and not e.errs and not b1.errs, (errs + e.errs + b1.errs)[:3])
        b.close()
finally:
    srv.terminate()
print('\n%d problème(s)' % len(bad)); sys.exit(1 if bad else 0)
