"""Éléments communs aux tests avec faux joueurs (serveur local, scripts injectés dans la page)."""
import os, sys, time, socket, subprocess, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER = str(json.load(open(os.path.join(ROOT, 'version.json')))['v'])

def serveur():
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(port)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1); return p, port

JS_SETUP = """(N)=>{
  const T=SALLE_TEL._state(), code=T.code;
  window.__bots=[];window.__bc=new BroadcastChannel('gd-j-'+code);
  for(let i=0;i<N;i++){const pid='b'+i;window.__bots.push(pid);window.__bc.postMessage({t:'join',pid:pid,name:'Bot'+(i+1),mk:'hibou'})}
  window.__ans={};window.__cut={};window.__log=[];
  clearInterval(window.__hbT);window.__hbT=setInterval(()=>{(window.__bots||[]).forEach(pid=>{if(!window.__cut||!window.__cut['hb'+pid])window.__bc.postMessage({t:'hb',pid:pid})})},1500);
}"""
# un tour de la boucle : fait avancer le jeu de façon accélérée ; renvoie [phase, question, manche]
JS_STEP = """()=>{
  const T=SALLE_TEL._state(),A=SALLE_TEL._api;if(!T)return ['gone',0,0];
  const now=Date.now();
  if(T.ph==='intro'){T.introEnd=now-1}
  else if(T.ph==='q'){
    const k=T.qi;
    if(window.__ans[k]==null){window.__ans[k]=now;
      const kind=T.def&&T.def.kind, qm=T.qmsg||{};
      window.__bots.forEach((pid,i)=>{
        const opts=qm.opts||qm.choices||qm.options||[];
        let v;
        if(kind==='qcm')v=(i%Math.max(1,opts.length||4));
        else if(kind==='num')v=String(10+i);
        else if(kind==='tap')v=1;
        else if(kind==='order')v=[0,1,2,3];
        else v='essai'+i;
        window.__bc.postMessage({t:'ans',pid:pid,qi:k,v:v});
      });
    }
    if(now-window.__ans[k]>700&&!T.paused&&!window.__cut[k]){window.__cut[k]=1;T.qEnd=now-1}
    if(T.def&&T.def.kind==="txt"&&!T.paused){T.clueEnd=now-1}
  }
  else if(T.ph==='rev'||T.ph==='mid'){ if(!T.__w||T.__w.p!==T.ph+T.qi){T.__w={p:T.ph+T.qi,t:now}} else if(now-T.__w.t>400){A.primary()} }
  else if(T.ph==='road'){ A.primary() }
  return [T.ph,T.qi,T.par?T.par.m:-1];
}"""

