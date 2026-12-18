#!/usr/bin/env python3
"""Vérifie la mémoire déjà vu par profil en mode télécommande."""
import sys,time
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/grand-defi/tests')
from _commun import serveur, VER, JS_SETUP, JS_STEP
srv,PORT=serveur()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost:%d'%PORT) else r.continue_())
    pg.add_init_script("window.__NOAUTH=true;localStorage.setItem('gdefi_vu','%s');localStorage.setItem('gdefi_espace','\"fam\"')"%VER)
    pg.goto('http://localhost:%d/index.html?bus=local'%PORT); pg.wait_for_timeout(1000)
    pg.evaluate("()=>chooseMode('tel')"); pg.evaluate(JS_SETUP,1); pg.wait_for_timeout(500)
    print('profils', pg.evaluate("()=>SALLE.u.profiles().map(p=>p.nom)"))
    played={}
    for num in (4,51,48,22):
        pg.evaluate("(n)=>{const T=SALLE_TEL._state();T.cfg=null;SALLE_TEL._api.startGame(n)}",num)
        ids=set(); t0=time.time()
        while time.time()-t0<40:
            st=pg.evaluate(JS_STEP)
            if st[0] in ('end','bilan','menu','gone'): break
            if st[0]=='q':
                k=pg.evaluate("()=>{const T=SALLE_TEL._state();const it=T.items&&T.items[T.qi];return it?String(T.def.seenId?T.def.seenId(it):''):String(T.cur&&T.cur.key)}")
                ids.add(k)
            pg.wait_for_timeout(60)
        played[num]=ids
        pg.evaluate("()=>{const T=SALLE_TEL._state();T.ph='menu';}")
        print(num,'joués',len(ids))
    # Bot1 présent : rien de ce qu'il a eu ne doit revenir
    chk="""(a)=>{const [num,ids]=a;return ids.filter(i=>SALLE.u.seen(num,i)).length}"""
    for num,ids in played.items():
        print(num,'vus par Bot1 :',pg.evaluate(chk,[num,list(ids)]),'/',len(ids))
    pg.evaluate("()=>{SALLE.u.profileAdd('Zed','hibou');SALLE.u.setRoster(()=>['Zed'])}")
    for num,ids in played.items():
        print(num,'vus par Zed (nouveau profil) :',pg.evaluate(chk,[num,list(ids)]))
    pg.evaluate("()=>SALLE.u.setRoster(()=>['Zed','Bot1'])")
    l=pg.evaluate("()=>{const L=DZ.tracks('all','m');return SALLE.u.drawN(4,L,40,x=>x.id).map(x=>x.id)}")
    print('blind test Zed+Bot1 : morceaux déjà eus par Bot1 retirés :', len(set(l)&played[4])==0)
    print(errs); b.close()
srv.terminate()
