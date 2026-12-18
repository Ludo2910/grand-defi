#!/usr/bin/env python3
"""Vérifie la mémoire partagée entre appareils (table defi_salle) avec une fausse base : un 2e appareil récupère profils et « déjà vu »."""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _commun import serveur, VER
srv, PORT = serveur()
FAKE = """()=>{window.__DB=window.__DB||{};const db=()=>JSON.parse(localStorage.getItem('__fakedb')||'{}'),save=d=>localStorage.setItem('__fakedb',JSON.stringify(d));
 const q={select(){const self={_in:null,in(c,ks){this._in=ks;return this},then(ok,ko){const d=db();const rows=Object.keys(d).filter(k=>!this._in||this._in.includes(k)).map(k=>({k,data:d[k]}));return Promise.resolve({data:rows}).then(ok,ko)}};return self},
  upsert(rows){const d=db();rows.forEach(r=>d[r.k]=r.data);save(d);return Promise.resolve({error:null})}};
 window.GD_SB=()=>({from:()=>q})}"""
fails = []
def ok(n, c, i=''):
    print(('  ✔ ' if c else '  ✘ ') + n + ('' if c else '  → ' + str(i))); c or fails.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context()
    ctx.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d' % PORT) else r.continue_())
    pg = ctx.new_page(); pg.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s');localStorage.setItem('gdefi_espace','\"fam\"')" % VER)
    pg.goto('http://localhost:%d/index.html?bus=local' % PORT); pg.wait_for_timeout(1000)
    pg.evaluate(FAKE)
    # appareil A : un profil qui a entendu 3 morceaux
    pg.evaluate("()=>{SALLE.u.profileAdd('Ludo','hibou');SALLE.u.setRoster(()=>['Ludo']);['dz:a','dz:b','dz:c'].forEach(i=>SALLE.u.seenMarkN(4,i))}")
    pg.wait_for_timeout(6500)
    keys = pg.evaluate("()=>Object.keys(JSON.parse(localStorage.getItem('__fakedb')||'{}'))")
    ok('les profils et la mémoire partent en ligne', any('salle_players' in k for k in keys) and any('salle_ps_' in k for k in keys), keys)
    # appareil B : on efface tout sauf la fausse base, on se reconnecte
    pg.evaluate("()=>{const d=localStorage.getItem('__fakedb');localStorage.clear();localStorage.setItem('__fakedb',d);localStorage.setItem('gdefi_espace','\"fam\"')}")
    pg.reload(); pg.wait_for_timeout(1000); pg.evaluate(FAKE)
    ok('appareil vierge : aucun profil avant connexion', pg.evaluate("()=>SALLE.u.profiles().length") == 0)
    pg.evaluate("()=>SALLE_CLOUD.pull()"); pg.wait_for_timeout(800)
    ok('après connexion : le profil est là', pg.evaluate("()=>SALLE.u.profiles().map(p=>p.nom)") == ['Ludo'])
    pg.evaluate("()=>SALLE.u.setRoster(()=>['Ludo'])")
    ok('après connexion : ses morceaux déjà entendus sont reconnus', pg.evaluate("()=>['dz:a','dz:b','dz:c'].every(i=>SALLE.u.seen(4,i))"))
    # B ajoute un souvenir, A (en ligne) ne doit pas perdre les siens
    pg.evaluate("()=>SALLE.u.seenMarkN(4,'dz:z')"); pg.wait_for_timeout(6500)
    n = pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('__fakedb'));const k=Object.keys(d).find(k=>k.includes('salle_ps_'));return d[k].length}")
    ok('les souvenirs s\'additionnent (4 en ligne)', n == 4, n)
    b.close()
srv.terminate(); print('\n%d problème(s)' % len(fails)); sys.exit(1 if fails else 0)
