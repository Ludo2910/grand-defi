{
const MATS=['Maths','Français','Histoire-Géo-EMC','SVT','Physique-Chimie','Technologie','Anglais','Culture générale'];
const NIVS=['6e','5e','4e','3e'];
const VALS=[10,20,30,40,50];
const CHR=[20,30,40,50,60],ADUR=30;
function revealNow(o){if(!o.rev){o.rev=true;o.ans=Date.now()}o.vis=true;o.go=true;if(o.run){o.left=tLeft(o);o.run=null}}
function aLeft(o){return o&&o.rev&&o.ans?Math.max(0,ADUR-((Date.now()-(PROJ?CLKOFF:0))-o.ans)/1000):null}
function drawAns(){const o=O();const L=aLeft(o);
  const b=$('ansBar');if(b&&!PROJ){b.hidden=L==null||!!o.to;if(L!=null){b.classList.toggle('over',L<=0);b.querySelector('b').textContent=L>0?Math.ceil(L)+' s':'Terminé';b.querySelector('span').textContent=L>0?'Temps de correction':'Correction terminée : donne les points et passe à la suite';b.querySelector('i').style.width=(L/ADUR*100)+'%'}}
  const a=$('aclock');if(a){a.textContent=L>0?Math.ceil(L):'0';const rf=$('aringFill');if(rf)rf.style.strokeDashoffset=(326.7*(1-L/ADUR)).toFixed(1)}
  if(L!=null){const s=Math.ceil(L);if(drawAns.k!==o.k+'|'+o.ans){drawAns.k=o.k+'|'+o.ans;drawAns.last=s}else if(s!==drawAns.last){drawAns.last=s;if(s===0&&(stageOn()||!screenOn()))try{SNDX.ding()}catch(e){}}}
}
const PCOL=['#FB923C','#60A5FA','#2DD4BF','#C084FC','#F472B6','#A3E635','#22D3EE','#FDE047','#D6A77A','#94A3B8'];
const TCOL=PCOL.slice(0,6);
function pcol(g,id){if(g.equipes){const t=teamOf(g,id);return t>=0?TCOL[t]:'#ffd23f'}const i=g.joueurs.findIndex(j=>j.id===id);return i>=0?(g.joueurs[i].col||PCOL[i%PCOL.length]):'#ffd23f'}
let CLKOFF=0;
function gLeft(g){if(!g||!g.duree)return null;const now=g.mt==='on'&&g.mtStart?g.mtStart:Date.now()-(PROJ?CLKOFF:0);return g.duree*60-(now-g.start)/1000}
function gTimerTxt(g){const L=gLeft(g);if(L==null)return'';return L>0?mmss(Math.ceil(L)):'Temps écoulé'}
function gTimerCls(g){const L=gLeft(g);return L==null?'':L<=0?'over':L<=300?'low':''}
const TNOM=['Rouges','Bleus','Verts','Violets','Oranges','Roses'];
const TIDEAS=['Les Éclairs','Les Cerveaux','Les Lynx','Les Fusées','Les Phénix','Les Hiboux','Les Titans','Les Comètes','Les Requins','Les Volcans','Les Aigles','Les Génies','Les Tornades','Les Loups'];
const QB=window.QB||{};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid8=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fdate=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+' à '+new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const mmss=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')};

/* ---------- données et sauvegarde ---------- */
let ST={eleves:[],custom:[]},GAMES=[],CUR=null,LAST=null;
let db=null,base=null;
function lsGet(k){try{return JSON.parse(localStorage.getItem('gdefi_'+k))}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem('gdefi_'+k,JSON.stringify(v))}catch(e){}}
const chains={};let sb=null,uid=null;window.GD_SB=()=>sb&&uid&&!window.__NOAUTH?sb:null;
let PEND=lsGet('pend')||{};
function rWrite(path,data){
  if(!sb||!uid){PEND[path]=data;lsSet('pend',PEND);return}
  chains[path]=(chains[path]||Promise.resolve()).then(async()=>{
    let r;
    if(path.endsWith('/store'))r=await sb.from('defi_store').upsert({user_id:uid,data,updated_at:new Date().toISOString()});
    else if(path.endsWith('/current'))r=await sb.from('defi_current').upsert({user_id:uid,data:data&&data.live?data:(data&&data.g?data.g:null),updated_at:new Date().toISOString()});
    else{const id=path.split('/').pop();r=data===null?await sb.from('defi_games').delete().eq('id',id):await sb.from('defi_games').upsert({id,user_id:uid,data,played_at:new Date(data.date||Date.now()).toISOString()})}
    if(r&&r.error)throw r.error;
    if(PEND[path]!==undefined){delete PEND[path];lsSet('pend',PEND)}
    setSync(Object.keys(PEND).length?'off':'ok');
  }).catch(()=>{PEND[path]=data;lsSet('pend',PEND);setSync('off')});
}
function flushPend(){if(!sb||!uid)return;Object.keys(PEND).forEach(p=>rWrite(p,PEND[p]))}
window.addEventListener('online',flushPend);
setInterval(()=>{if(Object.keys(PEND).length)flushPend()},20000);
function saveStore(){lsSet('store',ST);rWrite(base+'/store',ST)}
function saveGames(){lsSet('games',GAMES)}
function saveGame(g){saveGames();rWrite(base+'/store/games/'+g.id,g)}
function delGame(id){GAMES=GAMES.filter(g=>g.id!==id);saveGames();rWrite(base+'/store/games/'+id,null)}
function saveCur(){if(CUR&&!PROJ)try{syncTurn(CUR)}catch(e){}lsSet('cur',CUR);if(PROJ)return;if(SOLO()){try{projEffects(SNAP,CUR)}catch(e){}SNAP=CUR?JSON.parse(JSON.stringify(CUR)):null}if(!(CUR&&CUR.test))rWrite(base+'/current',liveState());pushLive()}
function setSync(s){
  const m={off:'Hors ligne : les points sont gardés et seront envoyés au retour du réseau',ok:'Tout est enregistré en ligne automatiquement',local:'Sauvegarde sur cet appareil uniquement',slow:'La sauvegarde en ligne ne répond pas encore : les données restent sur cet appareil',err:'Dernière sauvegarde en ligne échouée : les données restent sur cet appareil',full:'Espace de sauvegarde plein : supprime de vieilles parties dans l\'historique'};
  $('sync').textContent=m[s]||'';$('sync2').textContent=s==='ok'?'Enregistré':s==='local'?'Sur cet appareil':s==='slow'||s==='err'||s==='off'?'Hors ligne':'';
}

/* ---------- questions ---------- */
const nq=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const hashS=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)};
const GEN=window.GEN||{};
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const themeHit=(q,th)=>{const w=norm(th).trim();return !!w&&norm(q.q+' '+q.a+' '+(q.x||'')).includes(w)};
function pool(niv,mat,tier,all){
  const out=[],arr=(QB[niv]&&QB[niv][mat])||[];
  const tg=(window.QT&&QT[niv]&&QT[niv][mat])||'';
  for(let i=(tier-1)*10;i<tier*10&&i<arr.length;i++){const e=arr[i];out.push({qid:niv+'|'+mat+'|'+hashS(e[0]),q:e[0],a:e[1],h:e[2]||'',x:e[3]||'',t:+(tg[i]||0)})}
  ((window.QX&&QX[niv]&&QX[niv][mat])||[]).forEach(e=>{if(e[0]===tier)out.push({qid:niv+'|'+mat+'|'+hashS(e[2]),q:e[2],a:e[3],h:e[4]||'',x:e[5]||'',t:e[1]||0})});
  (window.QIMG||[]).forEach(x=>{if(x.mat===mat&&x.tier===tier&&x.niv.includes(niv))out.push({qid:'img|'+x.img,q:x.q,a:x.a,h:x.h||'',x:x.x||'',img:x.img,t:x.t||0})});
  if(mat==='Maths'&&GEN[niv]){const fs=GEN[niv][tier-1],vu={};const tm=(window.QTM&&QTM[niv]&&QTM[niv][tier-1])||[];for(let i=0;i<36;i++){const o=fs[i%fs.length]();const id='gm|'+niv+'|'+o.k;if(!vu[id]){vu[id]=1;out.push({qid:id,q:o.q,a:o.a,h:o.h,x:o.x,gen:1,t:tm[i%fs.length]||0})}}}
  ST.custom.filter(c=>c.niveau===niv&&c.matiere===mat&&c.tier===tier).forEach(c=>out.push({qid:c.id,q:c.q,a:c.a,h:c.h||'',x:c.x||'',custom:1,t:c.t||0}));
  const E=ST.edits||{};out.forEach(q=>{if(E[q.qid])Object.assign(q,E[q.qid])});
  const dk={};for(let i=out.length-1;i>=0;i--){if(out[i].gen)continue;const k=nq(out[i].q);if(dk[k])out.splice(i,1);else dk[k]=1}
  const TR=TRSEL||(CUR&&CUR.trims);
  return all?out:out.filter(q=>!(ST.hidden&&ST.hidden[q.qid])&&(!TR||!TR.length||TR.length>=3||!q.t||TR.includes(q.t)));
}
function seenData(){
  const cls={},stu={};
  const add=(g,ev,cur)=>{if(ev.malus)return;const c=ev.k&&g.cells[ev.k];const qid=ev.qid||(c&&c.qid);if(!qid)return;cls[qid]=(cls[qid]||0)+1;const w=ev.w||ev.e;if(w&&(cur||!/^j\d+$/.test(w)))(stu[w]=stu[w]||{})[qid]=1};
  GAMES.forEach(g=>g.events.forEach(ev=>add(g,ev)));
  if(CUR)CUR.events.forEach(ev=>add(CUR,ev,1));
  return{cls,stu};
}
function pick(list,classeId,who,ex){
  if(!list.length)return null;
  const sd=seenData(),st=who?sd.stu[who]||{}:{};
  const sc=x=>(st[x.qid]?1e6:0)+(ex&&(ex[x.qid]||ex['t:'+nq(x.q)])?1e5:0)+(sd.cls[x.qid]||0);
  const min=Math.min(...list.map(sc)),c=list.filter(x=>sc(x)===min);
  return c[Math.floor(Math.random()*c.length)];
}
function migrate(g){if(!g||g.pv===2)return false;g.events.forEach(ev=>{ev.p=Math.round(ev.p/10)});g.pv=2;return true}

/* ---------- calculs ---------- */
const HOLD=g=>!!(g&&g.hold&&!g.final&&!g.round);
function scores(g){
  const T=g.equipes?g.equipes.map(()=>0):null,P={};
  (HOLD(g)?g.events.slice(0,Math.max(0,g.events.length-g.hold.n)):g.events).forEach(ev=>{if(T&&ev.t!=null)T[ev.t]+=ev.p;if(ev.e!=null)P[ev.e]=(P[ev.e]||0)+ev.p});
  return{T,P};
}
function nivOf(g,id){const e=(g.eleves||[]).find(x=>x.id===id)||(g.joueurs||[]).find(x=>x.id===id);return(e&&e.niveau)||g.niveau}
function nameOf(g,id){const e=(g.eleves||[]).find(x=>x.id===id)||(g.joueurs||[]).find(x=>x.id===id);return e?e.nom:'?'}
function winner(g){
  const sc=scores(g);
  if(g.equipes){const m=Math.max(...sc.T);return{names:g.equipes.filter((t,i)=>sc.T[i]===m).map(t=>t.nom),score:m}}
  const m=Math.max(0,...g.joueurs.map(j=>sc.P[j.id]||0));
  return{names:g.joueurs.filter(j=>(sc.P[j.id]||0)===m).map(j=>j.nom),score:m};
}
function lvls(g){const l=[...new Set((g.eleves||[]).map(e=>e.niveau).concat((g.joueurs||[]).map(j=>j.niveau)).filter(Boolean))].sort();return(l.length?l.join(', '):g.niveau)+trLab(g.trims)}
const TRN={1:'1er trimestre',2:'2e trimestre',3:'3e trimestre'};
function trLab(t){return t&&t.length&&t.length<3?' · '+(t.length===1?TRN[t[0]]:t.map(x=>'T'+x).join(' + ')):''}
let TRSEL=null;
function inGame(g,sid){return g.mode==='solo'?(g.joueurs||[]).some(j=>j.id===sid):(g.equipes||[]).some(t=>t.membres.includes(sid))}
function stuStats(sid){
  const r={parties:0,perso:0,equipe:0,bonnes:0,mat:{},rows:[]};
  GAMES.forEach(g=>{
    if(!inGame(g,sid))return;
    r.parties++;const sc=scores(g),p=sc.P[sid]||0;r.perso+=p;
    let ti=-1,ts=null,rank;
    if(g.equipes){ti=g.equipes.findIndex(t=>t.membres.includes(sid));ts=sc.T[ti];r.equipe+=ts;rank=1+sc.T.filter(x=>x>ts).length}
    else rank=1+g.joueurs.filter(j=>(sc.P[j.id]||0)>p).length;
    g.events.forEach(ev=>{if(ev.e===sid&&ev.p>0&&!ev.bonus){r.mat[ev.m]=(r.mat[ev.m]||0)+ev.p;r.bonnes++}});
    r.rows.push({g,p,ti,ts,rank});
  });
  return r;
}
function normStore(v){
  v=v||{};const out={eleves:Array.isArray(v.eleves)?v.eleves.slice():[],custom:v.custom||[],flags:v.flags||{},hidden:v.hidden||{},edits:v.edits||{}};
  (v.classes||[]).forEach(c=>(c.eleves||[]).forEach(e=>{if(!out.eleves.some(x=>x.id===e.id))out.eleves.push({id:e.id,nom:e.nom,classe:c.nom||'',niveau:e.niveau||c.niveau||'5e'})}));
  return out;
}

/* ---------- réglages d'apparence ---------- */
function skinOf(k){k=k||'auto';if(k==='bleu'||k==='nuit')k='cielsombre';if(k==='blanc')k='ciel';if(k==='auto')k=matchMedia('(prefers-color-scheme:dark)').matches?'cielsombre':'ciel';return k}
try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>applySkin())}catch(e){}
function applySkin(){const r=lsGet('reglages')||{};document.documentElement.dataset.skin=skinOf(r.skin);document.documentElement.style.setProperty('--ts',String((r.ts||100)/100));document.body.classList.toggle('rm',!!r.calm)}
applySkin();
/* ---------- navigation ---------- */
const ESP=()=>lsGet('espace')==='fam'?'fam':'col';
let V=ESP()==='fam'?'salle':'jouer';
function espFix(){const c=ESP()==='col';document.body.dataset.esp=c?'col':'fam';const ok=c?['jouer','resultat','eleves','bilan','histo','hsalle','questions','buzzers','joueurs','reglages']:['salle','hsalle','buzzers','joueurs','reglages'];if(!ok.includes(V))V=c?'jouer':'salle';document.querySelectorAll('#espBox button').forEach(b=>b.classList.toggle('on',b.dataset.esp===ESP()))}
let FROMHOME=0;
function backCtx(){
  if(PROJ)return null;
  const sh=$('sheet');if(sh&&!sh.hidden)return closeSheet;
  if($('ov').classList.contains('on'))return closeQ;
  if(!$('home').hidden)return null;
  if(V==='reglages'&&FROMHOME)return()=>{FROMHOME=0;showHome()};
  const SA=window.SALLE;
  if(V==='salle'&&SA){
    const st=SA._state&&SA._state();
    if(st)return null;
    const ui=SA._ui;
    if(ui&&ui.pick!=null&&ui.setup&&(ui.step||0)>0&&!window.__NOWIZ){return()=>{ui.step--;ui.anim='b';render()}}
    if(ui&&(ui.info!=null||ui.pick!=null||ui.setup)){return()=>{if(ui.pick!=null){ui.info=ui.pick;ui.pick=null;ui.setup=null}else{ui.info=null;ui.pick=null;ui.setup=null}render()}}
    if(ui&&ui.fam&&ui.fam!=='all')return()=>{ui.fam='all';render()};
    return goHome;
  }
  if(V!=='jouer')return()=>{V=ESP()==='fam'?'salle':'jouer';render()};
  if(!CUR&&SU.side)return()=>{SU.side=null;render()};
  if(!CUR&&SU.step>0)return()=>{SU.step--;render()};
  if(CUR&&CUR.open)return closeQ;
  return goHome;
}
{const sd=document.querySelector('.side');if(sd&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty('--navh',Math.ceil(sd.getBoundingClientRect().height)+'px')).observe(sd)}
function backUpd(){const b=$('gback');if(!b)return;const f=backCtx();b.hidden=!f;b._f=f;document.body.classList.toggle('hasback',!!f)}
$('gback').addEventListener('click',()=>{const f=backCtx();if(f){f();setTimeout(backUpd,60)}});
setInterval(()=>{if(!document.hidden)backUpd()},500);
document.addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowLeft'){const f=backCtx();if(f){e.preventDefault();f()}}});
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;FROMHOME=0;V=b.dataset.v;render()});
function render(){
  document.body.classList.remove('gopen');
  espFix();syncMasc();applyCols();
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===V||(V==='resultat'&&b.dataset.v==='jouer')||(V==='bilan'&&b.dataset.v==='eleves')||(V==='hsalle'&&b.dataset.v==='histo'&&ESP()==='col')));
  const m=$('main'),salleStage=!PROJ&&SOLO()&&V==='salle'&&window.SALLE&&SALLE.running(),stage=PROJ||salleStage||(SOLO()&&((CUR&&V==='jouer')||(V==='resultat'&&LAST)));
  if(!(salleStage||(PROJ&&window.SALLE&&SCR.salle&&SCR.salle.on)))document.body.removeAttribute('data-slth');
  document.body.classList.toggle('ecran',!!stage);document.body.classList.toggle('solomode',SOLO());if(window.COURSE&&(!stage||salleStage))COURSE.hide();
  if(PROJ){const o=CUR&&CUR.open,nr=o&&o.vis!==false&&(!REVEAL||REVEAL.k!==o.k);if(nr)REVEAL={k:o.k,t0:Date.now()};m.innerHTML=projHTML();stageAfter();if(window.SALLE&&SCR.salle&&SCR.salle.on)SALLE.screenAfter();if(nr)requestAnimationFrame(revealLoop);return}
  if(salleStage){m.innerHTML=SALLE.soloHTML();SALLE.mount(m);SALLE.screenAfter();return}
  if(stage){m.innerHTML=soloHTML();if(CUR&&CUR.open&&!$('ov').classList.contains('on'))renderQ();stageAfter();return}
  if(V==='jouer')m.innerHTML=CUR?gameHTML():setupHTML();
  else if(V==='resultat')m.innerHTML=resultHTML();
  else if(V==='eleves')m.innerHTML=elevesHTML();
  else if(V==='bilan')m.innerHTML=bilanHTML();
  else if(V==='histo')m.innerHTML=htabs('histo')+histoHTML();
  else if(V==='salle'){m.innerHTML=window.SALLE?SALLE.html():'<p class="mut">La salle de jeux n\'est pas disponible.</p>';if(window.SALLE)SALLE.mount(m)}
  else if(V==='joueurs'){m.innerHTML=window.SALLE?SALLE.playersHTML():'';if(window.SALLE)SALLE.mount(m)}
  else if(V==='hsalle'){m.innerHTML=(ESP()==='col'?htabs('hsalle'):'')+(window.SALLE?SALLE.histHTML():'');if(window.SALLE)SALLE.mount(m)}
  else if(V==='reglages'){m.innerHTML=window.SALLE?(h=>window.GDTEST?h.replace(/<\/div>\s*$/,GDTEST.cardHTML()+'</div>'):h)(SALLE.settingsHTML()):'<p class="mut">Réglages indisponibles.</p>';if(window.SALLE)SALLE.mount(m);m.insertAdjacentHTML('afterbegin','<div class="seg htabs"><button data-goto="buzzers">Buzzers</button><button data-goto="joueurs">Joueurs</button></div>')}
  else if(V==='buzzers'){m.innerHTML=window.BZ?BZ.html():'<p class="mut">Les buzzers ne sont pas disponibles.</p>';if(window.BZ)BZ.mount(m)}
  else m.innerHTML=questionsHTML();
  if(CUR&&CUR.open&&V==='jouer'&&!$('ov').classList.contains('on'))renderQ();
}

const htabs=k=>`<div class="seg htabs"><button class="${k==='histo'?'on':''}" data-goto="histo">Défis</button><button class="${k==='hsalle'?'on':''}" data-goto="hsalle">Jeux</button></div>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-goto]');if(b){V=b.dataset.goto;render()}});
/* ---------- préparation ---------- */
let SU={step:0,sel:{},q:'',f:'',niveau:'5e',mode:'equipes',nb:2,equipes:null,noms:(lsGet('teamNames')||TNOM).slice(),mats:MATS.slice(),tiers:[0,1,2,3,4],trims:(lsGet('trims')||[1,2,3]),dureeP:'60',theme:'',chrono:'90',malus:false,nbJ:4,nomsJ:[],lvlJ:[]};
const stu=id=>ST.eleves.find(e=>e.id===id);
const classesList=()=>[...new Set(ST.eleves.map(e=>e.classe).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
const byName=(a,b)=>a.nom.localeCompare(b.nom,'fr');
const match=(e,q,f)=>(!f||e.classe===f)&&(!q||e.nom.toLowerCase().includes(q.toLowerCase()));
function presentIds(){return ST.eleves.filter(e=>SU.sel[e.id]).sort(byName).map(e=>e.id)}
function makeTeams(){const ids=shuffle(presentIds());SU.equipes=Array.from({length:SU.nb},()=>[]);ids.forEach((id,i)=>SU.equipes[i%SU.nb].push(id))}
function lastTeamsOk(p){const L=lsGet('lastTeams');return !!(L&&L.length===SU.nb&&p.filter(id=>L.some(t=>t.includes(id))).length>=Math.min(2,p.length))}
function useLastTeams(){const L=lsGet('lastTeams'),p=presentIds();SU.equipes=Array.from({length:SU.nb},(_,i)=>p.filter(id=>(L[i]||[]).includes(id)));p.filter(id=>!SU.equipes.some(t=>t.includes(id))).forEach(id=>{const m=SU.equipes.reduce((a,t,i)=>t.length<SU.equipes[a].length?i:a,0);SU.equipes[m].push(id)})}
function teamLv(i){if(SU.tniv&&SU.tniv[i])return SU.tniv[i];const ids=(SU.equipes&&SU.equipes[i])||[];if(!ids.length)return SU.niveau;const c={};ids.forEach(id=>{const n=(stu(id)||{}).niveau;if(n)c[n]=(c[n]||0)+1});return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||SU.niveau}
function syncTurn(g){if(!g||!g.equipes)return;const k=nextKey(g),c=k&&g.cells[k];if(c&&c.t!=null)g.turn=c.t}
function teamsOk(){const p=presentIds();if(!SU.equipes||SU.equipes.length!==SU.nb)return false;const all=SU.equipes.flat();return all.length===p.length&&p.every(id=>all.includes(id))}
function nbCases(){return SU.mats.length&&SU.tiers.length?nbQuestions():0}
const DUREES=['15','30','45','60','75','90','105','120'],MAXSOLO=10,MAXEQ=4;
const durLab=k=>{const m=+k,h=Math.floor(m/60),r=m%60;return !h?m+' min':h+' h'+(r?' '+String(r).padStart(2,'0'):'')};
/* 1 question = 2 min ; réparties sur les 5 niveaux, les matières tournent d'un niveau à l'autre */
/* Répartition équitable : des « tours » où chaque équipe reçoit une question de la même matière et du même niveau */
const LVPICK={1:[2],2:[1,3],3:[0,2,4],4:[0,1,3,4]};
function planSlots(N,mats,tiers,T){
  T=Math.max(1,T||1);let Rn=Math.max(1,Math.floor(N/T));
  const lv=Rn>=tiers.length?tiers.slice():(LVPICK[Rn]||[2]).map(i=>tiers[Math.min(i,tiers.length-1)]);
  const nl=lv.length,base=Math.floor(Rn/nl),rest=Rn%nl,out=[];let pos=0;
  lv.forEach((ti,li)=>{const c=base+(li>=nl-rest?1:0);
    for(let r=0;r<c;r++){const m=mats[pos%mats.length];pos++;for(let t=0;t<T;t++)out.push({m,ti,o:r*T+t,t:T>1?t:null})}});
  return out;
}
function nbQuestions(){const T=SU.mode==='equipes'?SU.nb:1,N=durInfo(SU.dureeP||'60').q;return Math.max(1,Math.floor(N/T))*T}

function weakMats(ids){
  const agg={};ids.forEach(id=>{const d=stuDetail(id);MATS.forEach(m=>{const x=d.mat[m];if(x&&x.q){const a=agg[m]=agg[m]||{q:0,ok:0};a.q+=x.q;a.ok+=x.ok}})});
  return Object.entries(agg).filter(([m,a])=>a.q>=2).sort((a,b)=>a[1].ok/a[1].q-b[1].ok/b[1].q).slice(0,4).map(x=>x[0]);
}
function lvlSelect(cls,id,val,label){return`<select class="${cls}" data-id="${esc(id)}" aria-label="${esc(label)}" style="width:76px;min-height:38px;padding:4px 8px">${NIVS.map(n=>`<option ${n===val?'selected':''}>${n}</option>`).join('')}</select>`}
function wzSteps(){return['eleves','equipes','jeu']}
const chSec=()=>SU.chrono==='auto'?28:SU.chrono==='0'?90:(+SU.chrono||90);
function durInfo(k){return{q:Math.max(1,Math.floor(+k*60/(chSec()+30))),l:durLab(k)}}
function mixTiers(Rn){
  /* 50 % faciles, 25 % moyennes, 25 % difficiles — dans l'ordre : toutes les faciles, puis les moyennes, puis les difficiles */
  const e=Rn<4?Math.round(Rn/2):Math.floor(Rn/2),r=Rn-e,m=Math.ceil(r/2),h=r-m,out=[];
  [e,m,h].forEach((n,t)=>{for(let j=0;j<n;j++)out.push(t)});
  return out;
}
function planMix(N,mats,T){
  /* difficulté progressive, matières tirées au hasard question par question : sac mélangé (même nombre de chaque matière à la fin, à 1 près) sans répéter la même matière deux fois de suite */
  T=Math.max(1,T||1);const Rn=Math.max(1,Math.floor(N/T)),tl=mixTiers(Rn),out=[];let bag=[],last=null;
  const next=()=>{if(!bag.length){bag=shuffle(mats.slice());if(mats.length>1&&bag[bag.length-1]===last){const i=Math.floor(Math.random()*(bag.length-1));[bag[i],bag[bag.length-1]]=[bag[bag.length-1],bag[i]]}}const m=bag.pop();last=m;return m};
  tl.forEach((ti,r)=>{for(let t=0;t<T;t++)out.push({m:next(),ti,o:r*T+t,t:T>1?t:null})});
  return out;
}
/* mascottes et couleurs choisies avant la partie */
function mEnts(){
  const pres=presentIds(),L=window.SALLE_MASC?SALLE_MASC.list:[];let r;
  if(SU.mode==='equipes')r=Array.from({length:SU.nb},(_,i)=>({k:'T'+i,nom:(SU.noms[i]||'').trim()||TNOM[i],m:L.length?L[(i*3+1)%L.length].id:'',c:PCOL[i]}));
  else if(pres.length)r=pres.map((id,i)=>({k:id,nom:stu(id).nom,m:SALLE_MASC.auto(id),c:PCOL[i%PCOL.length]}));
  else r=Array.from({length:SU.nbJ},(_,i)=>({k:'j'+i,nom:(SU.nomsJ[i]||'').trim()||'Joueur '+(i+1),m:SALLE_MASC.auto('j'+i),c:PCOL[i%PCOL.length]}));
  return r.map(e=>({k:e.k,nom:e.nom,m:(SU.mm&&SU.mm[e.k])||e.m,c:(SU.mc&&SU.mc[e.k])||e.c}));
}
let _mascLast='';
function syncMasc(){
  if(PROJ)return;
  const on=!CUR&&V==='jouer'&&SU.side==='mascottes'&&window.SALLE_MASC,had=SCR.masc&&SCR.masc.on;
  if(on){const E=mEnts();SU.mi=Math.max(0,Math.min(SU.mi||0,E.length-1));const m={on:1,sel:SU.mi,items:E.map(e=>({nom:e.nom,m:e.m,c:e.c}))},j=JSON.stringify(m);if(j!==_mascLast){_mascLast=j;SCR.masc=m;saveScr()}}
  else if(had){SCR.masc=null;_mascLast='';saveScr()}
}
function applyCols(){const E=CUR&&CUR.equipes;for(let i=0;i<TCOL.length;i++)TCOL[i]=(E&&E[i]&&E[i].col)||(!CUR&&SU.mc&&SU.mc['T'+i])||PCOL[i]}
function mascScreen(){
  const M=SCR.masc,all=SALLE_MASC.list;
  return`<div class="mscr"><div class="mscr-top">${M.items.map((it,i)=>`<div class="me ${i===M.sel?'on':''}" style="--c:${it.c}"><span class="mf">${mkM(it.m,170)}</span><b>${esc(it.nom)}</b></div>`).join('')}</div><div class="mscr-all">${all.map(x=>{const it=M.items.find(t=>t.m===x.id);return`<span class="${it?'used':''}" ${it?`style="--c:${it.c}"`:''}>${mkM(x.id,80)}</span>`}).join('')}</div></div>`;
}
function setupHTML(){
  const pres=presentIds(),steps=wzSteps();
  if(SU.step==null||SU.step>=steps.length)SU.step=0;
  const key=SU.side||steps[SU.step],n=steps.length;
  if(SU.mode==='equipes'&&pres.length&&!teamsOk())makeTeams();
  let title='',sub='',body='',next='Suivant',nextOk=true,extra='';
  if(key==='eleves'){
    const cl=classesList(),vis=ST.eleves.filter(e=>match(e,SU.q,SU.f)).sort(byName);
    title='Qui joue ?';sub=pres.length?pres.length+' élève'+(pres.length>1?'s':'')+' choisi'+(pres.length>1?'s':''):'';
    const LS=lsGet('lastSetup');if(LS&&(LS.sel||[]).length&&LS.sel.every(id=>stu(id))){const nm=LS.sel.map(id=>stu(id).nom);body+=`<button class="again" id="suAgain"><b>Rejouer comme la dernière fois</b><span>${esc(nm.slice(0,4).join(', '))}${nm.length>4?' +'+(nm.length-4):''} · ${LS.mode==='equipes'?LS.nb+' équipes':'chacun pour soi'} · ${durLab(LS.dureeP||'60')}</span></button>`}
    if(ST.eleves.length){
      if(ST.eleves.length>8)body+=`<input id="suQ" type="search" placeholder="Rechercher un élève" value="${esc(SU.q)}">`;
      if(cl.length>1)body+=`<div class="row wzf" id="suF"><button class="chip ${SU.f?'':'on'}" data-f="">Toutes</button>${cl.map(c=>`<button class="chip ${SU.f===c?'on':''}" data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
      body+=`<div class="wzpick${vis.length>16?' dense':''}" id="suList">${vis.map(e=>`<button class="pick2 ${SU.sel[e.id]?'on':''}" data-id="${esc(e.id)}" aria-pressed="${SU.sel[e.id]?'true':'false'}"><b>${esc(e.nom)}</b>${!SU.f&&cl.length>1&&e.classe?`<small>${esc(e.classe)}</small>`:''}</button>`).join('')||'<p class="mut">Aucun élève ne correspond.</p>'}</div>`;
      body+=`<div class="wzlinks"><button class="link" id="suAll">Tout sélectionner</button>${pres.length?'<button class="link" id="suNone">Tout désélectionner</button>':''}</div>`;
    }
    body+=`<details class="wzadd" id="suAddBox" ${SU.addOpen||!ST.eleves.length?'open':''}><summary>+ Ajouter un élève</summary><div class="wzform"><input id="qaNom" placeholder="Prénom" maxlength="40"><input id="qaCl" placeholder="Classe (ex. 5E)" maxlength="12" list="dlCl">${lvlSelect('qaNiv','',SU.niveau,'Niveau')}<button class="blu" id="qaGo">Ajouter</button></div><datalist id="dlCl">${cl.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></details>`;
    nextOk=pres.length>0;next=pres.length?`Suivant · ${pres.length} élève${pres.length>1?'s':''}`:'Choisis au moins un élève';
    extra=`<button class="link" id="wzAnon">Jouer sans fiches élèves (points non suivis)</button>`;
  }
  else if(key==='niveaux'){
    if(pres.length){title='Le niveau de chacun';
      body=`<div class="wzlist">${pres.map(id=>{const e=stu(id);return`<div class="wzrow"><span><b>${esc(e.nom)}</b><small>${esc(e.classe||'')}</small></span><div class="seg lvlseg" data-id="${esc(id)}">${NIVS.map(x=>`<button class="${x===e.niveau?'on':''}" data-lv="${x}">${x}</button>`).join('')}</div></div>`}).join('')}</div>`;
    }else{title='Quel programme ?';sub='Les questions seront de ce niveau.';
      body=`<div class="wzbig four" id="suN">${NIVS.map(x=>`<button class="${x===SU.niveau?'on':''}" data-n="${x}"><b>${x}</b></button>`).join('')}</div>`;}
  }
  else if(key==='mascottes'){
    const E=mEnts(),cur=E[Math.min(SU.mi||0,E.length-1)];
    title='Mascottes et couleurs';
    body=`<div class="mqe">${E.map((e,i)=>`<button class="${i===(SU.mi||0)?'on':''}" data-mi="${i}" style="--c:${e.c}"><span>${mkM(e.m,38)}</span><b>${esc(e.nom)}</b></button>`).join('')}</div>
    <div class="mqg">${SALLE_MASC.list.map(x=>`<button class="${cur&&cur.m===x.id?'on':''} ${E.some(e=>e!==cur&&e.m===x.id)?'pris':''}" data-mm="${x.id}" aria-label="${esc(x.nom)}">${mkM(x.id,46)}</button>`).join('')}</div>
    <div class="mqc">${PCOL.map(c=>`<button class="${cur&&cur.c===c?'on':''}" data-mc="${c}" style="background:${c}" aria-label="couleur"></button>`).join('')}</div>`;
  }
  else if(key==='equipes'){
    const TT=SU.mode==='equipes';
    if(pres.length>MAXSOLO&&SU.mode==='solo')SU.mode='equipes';
    const E=mEnts();
    title=SU.mode==='equipes'?'Les équipes':'Les joueurs';
    body=`<div class="wzseg" id="suM"><button class="${SU.mode==='equipes'?'on':''}" data-m="equipes">En équipes</button><button class="${SU.mode==='solo'?'on':''}" data-m="solo" ${pres.length>MAXSOLO?'disabled':''}>Chacun pour soi</button></div>`;
    if(SU.mode==='equipes'){
      body+=`<div class="wzseg"><div class="grp" id="suNb">${[2,3,4].map(x=>`<button class="${x===SU.nb?'on':''}" data-n="${x}">${x}</button>`).join('')}</div>${pres.length?'<button id="suShuf" class="wide">🎲 Au hasard</button>':''}</div>`;
      body+=`<div class="tms${SU.nb>=3?' g2':''}">${Array.from({length:SU.nb},(_,i)=>{const e=E[i]||{m:'',c:PCOL[i]};
        return`<div class="tm" style="--c:${e.c}"><div class="tmh"><button class="tmm" data-tm="${i}" aria-label="Mascotte de l'équipe ${i+1}">${e.m?mkM(e.m,30):''}</button><input id="tn${i}" data-t="${i}" class="tname" maxlength="24" value="${esc(SU.noms[i])}" placeholder="${esc(TNOM[i])}" autocomplete="off" aria-label="Nom de l'équipe ${i+1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg></div>${pres.length?`<div class="tmc">${(SU.equipes&&SU.equipes[i]||[]).map(id=>`<button class="tchip" data-mv="${esc(id)}" data-t="${i}" aria-label="${esc(stu(id).nom)} : changer d'équipe">${esc(stu(id).nom)}</button>`).join('')}</div>`:''}</div>`}).join('')}</div>`;
      if(pres.length)body+=`<div class="wzlinks">${lastTeamsOk(pres)?'<button class="link" id="suLast">Mêmes équipes que la dernière fois</button>':''}<button class="link" id="suIdeas">Idées de noms</button><button class="link" id="suDefN">Noms par défaut</button></div>`;
      if(pres.length&&SU.equipes&&SU.equipes.some(x=>!x.length)){nextOk=false;next='Chaque équipe doit avoir au moins un élève'}
    }else if(pres.length){
      body+=`<div class="tms"><div class="tm" style="--c:${E[0]?E[0].c:PCOL[0]}"><div class="tmc" style="margin-top:0">${E.map((e,i)=>`<button class="tchip" data-tm="${i}" style="--c:${e.c}" aria-label="${esc(e.nom)} : mascotte">${esc(e.nom)}</button>`).join('')}</div></div></div>`;
    }else{
      for(let i=0;i<SU.nbJ;i++)if(SU.nomsJ[i]==null)SU.nomsJ[i]='Joueur '+(i+1);
      body+=`<div class="wzseg nbrow"><button class="nbm" data-d="-1">−</button><b class="nbv">${SU.nbJ}</b><button class="nbm" data-d="1">+</button></div><div class="wzlist">${Array.from({length:SU.nbJ},(_,i)=>`<div class="wzrow"><input class="jname" data-i="${i}" maxlength="24" value="${esc(SU.nomsJ[i])}" aria-label="Nom du joueur ${i+1}"></div>`).join('')}</div>`;
    }
  }
  else{
    const nc=nbCases();
    title='La partie';
    const TT=SU.mode==='equipes'?SU.nb:1;
    const DL=[['15','courte'],['30','classique'],['60','longue']];
    if(SU.dureeP&&!DL.some(x=>x[0]===SU.dureeP))DL.push([SU.dureeP,'']);
    const CH=[['30','30 s'],['45','45 s'],['60','1 min'],['90','1m30'],['auto','Auto']];
    body=`<p class="wzlab">Durée</p><div class="wzdur" id="suDur">${DL.map(([k,t])=>`<button class="${SU.dureeP===k?'on':''}" data-d="${k}"><b>${durLab(k)}</b>${t?`<span>${t}</span>`:''}</button>`).join('')}</div>
    <p class="wzlab">Temps pour répondre</p><div class="wzseg five" id="suChB">${CH.map(([v,l])=>`<button class="${SU.chrono===v?'on':''}" data-c="${v}">${l}</button>`).join('')}</div>`
    +(!pres.length?`<p class="wzlab">Programme</p><div class="wzseg" id="suN">${NIVS.map(x=>`<button class="${x===SU.niveau?'on':''}" data-n="${x}">${x}</button>`).join('')}</div>`:'')
    +`<div class="wzlinks"><button class="link" data-go="mascottes">Mascottes et couleurs</button>${pres.length?'<button class="link" data-go="niveaux">Niveau de chacun</button>':''}</div>
    <details class="wzadd" ${SU.advOpen?'open':''} id="suAdv"><summary>Réglages avancés (facultatif)</summary><div class="adv">
      <p class="wzlab">Programme travaillé</p><div class="trs" id="suTr">${[1,2,3].map(t=>`<button class="trb ${SU.trims.length<3&&SU.trims.includes(t)?'on':''}" data-t="${t}">${t===1?'1er':t+'e'} trimestre</button>`).join('')}<button class="trb ${SU.trims.length===3?'on':''}" data-t="0">Toute l'année</button></div>
      <p class="wzlab">Thème de révision</p><input id="suTh" type="search" value="${esc(SU.theme)}" placeholder="Un mot : Pythagore, Révolution, cellule…">
      <label class="row" style="margin-top:12px"><input type="checkbox" id="suMal" style="width:22px;min-height:22px" ${SU.malus?'checked':''}> Retirer des points en cas de mauvaise réponse</label>
    </div></details><p class="small" id="suErr" style="color:var(--bad)"></p>`;
    next='Lancer la partie';nextOk=nc>0;
  }
  return`<div class="wz"><div class="wzhead"><div class="wzdots">${steps.map((_,i)=>`<i class="${i===SU.step?'on':''}"></i>`).join('')}</div></div>
  <h1>${title}</h1>${sub?`<p class="wzsub">${sub}</p>`:''}<div class="wzbody">${body}</div>${extra&&!SU.side?`<div class="wzextra">${extra}</div>`:''}
  <div class="wzfoot">${SU.side?'<button class="pri" id="wzOk">OK</button>':next?`<button class="pri" id="${key==='jeu'?'suGo':'wzNext'}" ${nextOk?'':'disabled'}>${next}${key==='jeu'?'':' →'}</button>`:''}</div></div>`;
}
function startGame(){
  SU.mats=MATS.slice();SU.tiers=[0,1,2];
  const pres=presentIds(),el=pres.map(stu);
  const cnt={};el.forEach(e=>cnt[e.niveau]=(cnt[e.niveau]||0)+1);
  const niv=el.length?Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]:SU.niveau;
  const cls=[...new Set(el.map(e=>e.classe).filter(Boolean))];
  const g={id:'g'+uid8(),date:Date.now(),classeId:null,classeNom:el.length?(cls.length?cls.join(', '):'Permanence'):'Partie libre',niveau:niv,mode:SU.mode,malus:SU.malus,chrono:SU.chrono,mats:SU.mats.slice(),
    eleves:el.map(e=>({id:e.id,nom:e.nom,niveau:e.niveau,classe:e.classe||''})),equipes:null,joueurs:null,cells:{},events:[],turn:0,draws:{},rep:null,start:Date.now()};
  if(window.__GDTESTNEW)g.test=1;
  if(SU.mode==='equipes'){
    if(pres.length&&!teamsOk())makeTeams();
    {const E=mEnts();g.equipes=Array.from({length:SU.nb},(_,i)=>({nom:(SU.noms[i]||'').trim()||TNOM[i],membres:pres.length?SU.equipes[i].slice():[],niveau:teamLv(i),masc:E[i].m,col:E[i].c}))}
    if(pres.length)lsSet('lastTeams',SU.equipes.map(t=>t.slice()));
  }else{
    {const E=mEnts();g.joueurs=pres.length?g.eleves.map((e,i)=>({id:e.id,nom:e.nom,niveau:e.niveau,masc:E[i]&&E[i].m,col:E[i]&&E[i].c})):Array.from({length:SU.nbJ},(_,i)=>({id:'j'+i,nom:(SU.nomsJ[i]||'').trim()||'Joueur '+(i+1),niveau:SU.lvlJ[i]||niv,masc:E[i]&&E[i].m,col:E[i]&&E[i].c}))}
  }
  g.pv=2;g.tiers=SU.tiers.slice().sort();const th=SU.theme.trim();if(th)g.theme=th;const ex={};
  g.duree=+(SU.dureeP||60);g.mats=MATS.slice();
  TRSEL=SU.trims.length&&SU.trims.length<3?SU.trims.slice():null;if(TRSEL)g.trims=TRSEL.slice();
  const poolT=(lv,m,t)=>{let L=pool(lv,m,t+1);if(th)L=NIVS.flatMap(n=>pool(n,m,t+1)).filter(q=>themeHit(q,th));return L};
  const fresh=L=>L.filter(q=>!ex[q.qid]&&!ex['t:'+nq(q.q)]);
  const getQ=(m,ti,lv)=>{
    const ord=[ti,...[0,1,2,3,4].filter(x=>x!==ti).sort((a,b)=>Math.abs(a-ti)-Math.abs(b-ti))];
    for(const t of ord){const L=fresh(poolT(lv,m,t));if(L.length)return pick(L,null,null,ex)}
    return pick(poolT(lv,m,ti),null,null,ex)};
  const TT=g.equipes?g.equipes.length:1;
  g.mix=1;planMix(durInfo(SU.dureeP||'60').q,SU.mats,TT).forEach(sl=>{const lv=sl.t!=null?g.equipes[sl.t].niveau:niv;let m=sl.m,q=getQ(m,sl.ti,lv);
    if((!q||ex[q.qid])&&(th||TRSEL)){for(const m2 of shuffle(MATS)){const q2=getQ(m2,sl.ti,lv);if(q2&&!ex[q2.qid]){q=q2;m=m2;break}}}
    if(!q)return;ex[q.qid]=1;ex['t:'+nq(q.q)]=1;let k=MATS.indexOf(m)+'-'+sl.ti,r=1;while(g.cells[k])k=MATS.indexOf(m)+'-'+sl.ti+'-'+(++r);
    g.cells[k]={m,d:sl.ti+1,n:lv,o:sl.o,qid:q.qid,q:q.q,a:q.a,h:q.h,x:q.x,img:q.img||'',done:null};if(sl.t!=null)g.cells[k].t=sl.t});
  g.half=Math.ceil(Object.keys(g.cells).length/TT/2)*TT;
  TRSEL=null;
  syncTurn(g);
  const keys=Object.keys(g.cells);
  if(!keys.length){const er=$('suErr');if(er)er.textContent=th?'Aucune question ne contient « '+th+' ». Essaie un autre mot.':'Aucune question disponible avec ces réglages.';return}
  const nsp=keys.length>=30?3:keys.length>=15?2:1,types=shuffle(['double','vol','joker','double','vol']);g.special={};shuffle(keys).slice(0,nsp).forEach((k,i)=>{let t=types[i];if(t==='vol'&&(g.equipes?g.equipes.length:g.joueurs.length)<2)t='double';g.special[k]=t});
  if(pres.length)lsSet('lastSetup',{sel:pres.slice(),mode:SU.mode,nb:SU.nb,noms:SU.noms.slice(),equipes:SU.equipes?SU.equipes.map(t=>t.slice()):null,nbJ:SU.nbJ,nomsJ:SU.nomsJ.slice(),niveau:SU.niveau,dureeP:SU.dureeP,chrono:SU.chrono,malus:SU.malus});
  CUR=g;SU.step=0;SU.side=null;SCR.masc=null;_mascLast='';SCR.fin=null;SCR.mode='auto';lsSet('scr',SCR);saveCur();wake();render();
}
function addStudent(nom,classe,niveau){const e={id:'e'+uid8(),nom:nom.slice(0,40),classe:(classe||'').trim().toUpperCase().slice(0,12),niveau};ST.eleves.push(e);return e}
function bindSetup(e){
  const t=e.target,b=t.closest('button');
  if(t.id==='suQ'&&e.type==='input'){SU.q=t.value;const pos=t.selectionStart;render();const n=$('suQ');n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}return}
  if(t.id==='suChr'&&e.type==='change'){SU.chrono=t.value;return}
  if(t.id==='suMal'&&e.type==='change'){SU.malus=t.checked;return}
  if(t.id==='suNbJ'&&e.type==='change'){SU.nbJ=Math.max(2,Math.min(MAXSOLO,+t.value||2));render();return}
  if(t.classList.contains('tname')&&e.type==='input'){const i=+t.dataset.t;SU.noms[i]=t.value;lsSet('teamNames',SU.noms);document.querySelectorAll(`.as[data-t="${i}"]`).forEach(b=>{b.textContent=(t.value.trim()||TNOM[i]).slice(0,10)});return}
  if(t.classList.contains('jname')&&e.type==='input'){SU.nomsJ[+t.dataset.i]=t.value;return}
  if(t.classList.contains('jlvl')&&e.type==='change'){SU.lvlJ[+t.dataset.id]=t.value;return}
  if(t.classList.contains('lvl')&&e.type==='change'){const st=stu(t.dataset.id);if(st){st.niveau=t.value;saveStore();render()}return}
  if(t.id==='suTh'&&e.type==='input'){SU.theme=t.value;return}
  if(e.type!=='click'||!b)return;
  const go=d=>{SU.step=Math.max(0,SU.step+d);render();window.scrollTo&&window.scrollTo(0,0)};
  SU.nb=Math.min(SU.nb,MAXEQ);SU.nbJ=Math.min(SU.nbJ,MAXSOLO);
  if(b.id==='wzNext'){go(1);return}
  if(b.id==='wzOk'){SU.side=null;render();return}
  if(b.id==='suAgain'){const L=lsGet('lastSetup');SU.sel={};L.sel.forEach(id=>SU.sel[id]=1);Object.assign(SU,{mode:L.mode,nb:L.nb,noms:L.noms,nbJ:L.nbJ,nomsJ:L.nomsJ,niveau:L.niveau,dureeP:L.dureeP||'60',chrono:L.chrono,malus:!!L.malus,theme:'',equipes:L.equipes,side:null});startGame();return}
  if(b.id==='wzAnon'){SU.sel={};go(1);return}
  if(b.dataset.go){const k=b.dataset.go;if(k==='niveaux'||k==='mascottes'){SU.side=k}else{SU.side=null;SU.step=wzSteps().indexOf(k)}render();return}
  if(b.dataset.tm!=null){SU.mi=+b.dataset.tm;SU.side='mascottes';render();return}
  if(b.dataset.mv){const id=b.dataset.mv,cur=+b.dataset.t,to=(cur+1)%SU.nb;SU.equipes=SU.equipes.map(t=>t.filter(x=>x!==id));SU.equipes[to].push(id);render();return}
  if(b.closest('#suAdv summary')){SU.advOpen=!b.closest('details').open;return}
  if(b.classList.contains('nbm')){SU.nbJ=Math.max(2,Math.min(MAXSOLO,SU.nbJ+ +b.dataset.d));render();return}
  if(b.dataset.mi!=null&&b.closest('.mqe')){SU.mi=+b.dataset.mi;render();return}
  if(b.dataset.mm&&b.closest('.mqg')){const en=mEnts()[SU.mi||0];if(en){SU.mm=SU.mm||{};SU.mm[en.k]=b.dataset.mm;render()}return}
  if(b.dataset.mc&&b.closest('.mqc')){const en=mEnts()[SU.mi||0];if(en){SU.mc=SU.mc||{};SU.mc[en.k]=b.dataset.mc;render()}return}
  if(b.closest('.lvlseg')){const st=stu(b.closest('.lvlseg').dataset.id);if(st){st.niveau=b.dataset.lv;saveStore();render()}return}
  if(b.closest('#suTr')){const t=+b.dataset.t;let a;if(t===0)a=[1,2,3];else{a=SU.trims.length===3?[t]:(SU.trims.includes(t)?SU.trims.filter(x=>x!==t):SU.trims.concat(t));if(!a.length)a=[1,2,3]}SU.trims=a.sort();lsSet('trims',SU.trims);render();return}
  if(b.closest('#suChB')){SU.chrono=b.dataset.c;render();return}
  if(b.closest('#suDur')){SU.dureeP=b.dataset.d;SU.tiers=[0,1,2,3,4];render();return}
  if(b.closest('#suTier')){const i=+b.dataset.t;SU.tiers=SU.tiers.includes(i)?SU.tiers.filter(x=>x!==i):SU.tiers.concat(i).sort();SU.dureeP='';render();return}
  if(b.id==='suWeak'){const w=weakMats(presentIds());if(w.length){SU.mats=MATS.filter(m=>w.includes(m));SU.dureeP='';render();$('weakMsg').textContent='Matières choisies : '+w.join(', ')}else $('weakMsg').textContent='Pas encore assez de parties pour repérer les matières faibles.';return}
  if(b.closest('#suN')){SU.niveau=b.dataset.n;render()}
  else if(b.closest('#suM')){SU.mode=b.dataset.m;render()}
  else if(b.closest('#suNb')){SU.nb=+b.dataset.n;SU.equipes=null;render()}
  else if(b.closest('#suF')){SU.f=b.dataset.f;render()}
  else if(b.classList.contains('pick2')){const id=b.dataset.id;if(SU.sel[id])delete SU.sel[id];else SU.sel[id]=1;render()}
  else if(b.id==='suAll'){ST.eleves.filter(x=>match(x,SU.q,SU.f)).forEach(x=>SU.sel[x.id]=1);render()}
  else if(b.id==='suNone'){SU.sel={};render()}
  else if(b.id==='qaGo'){const n=$('qaNom').value.trim();if(!n){toast('Écris d\'abord le prénom de l\'élève');$('qaNom').focus();return}const st=addStudent(n,$('qaCl').value,document.querySelector('.qaNiv').value);SU.sel[st.id]=1;SU.addOpen=true;saveStore();render();$('qaNom').focus()}
  else if(b.id==='suMat'||b.closest('#suMat')){const m=b.dataset.m;SU.mats=SU.mats.includes(m)?SU.mats.filter(x=>x!==m):MATS.filter(x=>x===m||SU.mats.includes(x));render()}
  else if(b.id==='suShuf'){makeTeams();render()}
  else if(b.dataset.as){const ti=+b.dataset.t,id=b.dataset.as;SU.equipes=SU.equipes.map(t=>t.filter(x=>x!==id));SU.equipes[ti].push(id);render()}
  else if(b.id==='suLast'){useLastTeams();render()}
  else if(b.closest('.tniv')){const i=+b.closest('.tniv').dataset.t;SU.tniv=SU.tniv||[];SU.tniv[i]=b.dataset.tn;render()}
  else if(b.id==='suIdeas'){SU.noms=shuffle(TIDEAS).slice(0,6);lsSet('teamNames',SU.noms);render()}
  else if(b.id==='suDefN'){SU.noms=TNOM.slice();lsSet('teamNames',SU.noms);render()}
  else if(b.id==='suGo')startGame();
}

/* ---------- sons et effets ---------- */
let AC=null;
const sonOn=()=>PROJ?SCR.son!==false:(screenOn()?false:lsGet('son')!==false);
function beep(f,t,d,type,vol){if(!sonOn())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),gn=AC.createGain(),s=AC.currentTime+t,v=(vol||.08)*((lsGet('reglages')||{}).vol??100)/100;o.type=type||'sine';o.frequency.value=f;gn.gain.setValueAtTime(v,s);gn.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(gn);gn.connect(AC.destination);o.start(s);o.stop(s+d+.03)}catch(e){}}
const SND=window.SNDX={
  tick:()=>beep(880,0,.07,'square',.035),
  good:()=>{beep(523,0,.15);beep(659,.12,.15);beep(784,.24,.32)},
  bad:()=>{beep(220,0,.18,'sawtooth',.045);beep(165,.16,.3,'sawtooth',.045)},
  surprise:()=>{[392,523,659,784,1047].forEach((f,i)=>beep(f,i*.08,.2,'triangle',.07))},
  end:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>beep(f,i*.14,.26,'triangle',.07))},
  ding:()=>{beep(1318,0,.5,'sine',.07);beep(1760,.08,.6,'sine',.05)},
  roll:()=>{for(let i=0;i<44;i++)noise(i*.045,.05,.03+i*.0025,500);noise(2.05,.9,.2,3000);beep(523,2.05,.5,'triangle',.06);beep(784,2.05,.6,'triangle',.05)},
  cd:()=>{beep(660,0,.14,'square',.05);beep(330,0,.2,'sine',.06)},
  go:()=>{beep(988,0,.12,'square',.05);beep(1319,.08,.3,'triangle',.07)},
  type:()=>beep(1800+Math.random()*400,0,.025,'square',.012),
  heart:()=>{beep(62,0,.13,'sine',.45);beep(55,.17,.12,'sine',.32)},
  gong:()=>{[98,196,294,392].forEach((f,i)=>beep(f,0,2.6-i*.4,'sine',.16/(i+1)));noise(0,.5,.12,300)},
  streak:()=>{[440,554,659,880,1109].forEach((f,i)=>beep(f,i*.06,.18,'sawtooth',.03))},
  fanfare:()=>{[[523,0],[523,.15],[523,.3],[659,.45],[784,.75]].forEach(([f,t])=>{beep(f,t,.22,'square',.04);beep(f/2,t,.22,'triangle',.05)});[523,659,784,1047].forEach(f=>beep(f,1.05,1.1,'triangle',.04))},
  open:()=>{[392,523,659,784].forEach((f,i)=>beep(f,i*.11,.3,'triangle',.06));[523,659,784,1047].forEach(f=>beep(f,.5,1.2,'sine',.035));noise(.5,.6,.06,4000)},
  win:()=>{const m=[[523,0,.2],[659,.2,.2],[784,.4,.2],[1047,.6,.5],[784,1.1,.18],[1047,1.3,1.4]];m.forEach(([f,t,d])=>{beep(f,t,d,'square',.035);beep(f*1.5,t,d,'triangle',.025)});[262,330,392].forEach(f=>beep(f,1.3,1.6,'triangle',.05));for(let i=0;i<60;i++)noise(1.3+Math.random()*1.8,.03+Math.random()*.05,.03+Math.random()*.06,1500+Math.random()*2000)},
  applause:()=>{for(let i=0;i<140;i++)noise(Math.random()*2.6,.03+Math.random()*.05,.04+Math.random()*.09,1200+Math.random()*2000)}
};
function noise(t,d,vol,f){if(!sonOn())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const n=Math.max(1,Math.floor(AC.sampleRate*d)),buf=AC.createBuffer(1,n,AC.sampleRate),a=buf.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const src=AC.createBufferSource(),fl=AC.createBiquadFilter(),gn=AC.createGain(),s=AC.currentTime+t;src.buffer=buf;fl.type='bandpass';fl.frequency.value=f||1500;gn.gain.setValueAtTime(vol,s);gn.gain.exponentialRampToValueAtTime(.0001,s+d);src.connect(fl);fl.connect(gn);gn.connect(AC.destination);src.start(s)}catch(e){}}
function toast(txt,kind){if(SOLO()&&(kind==='good'||kind==='bad'))return;const t=document.createElement('div');t.className='toast '+(kind||'');t.textContent=txt;document.body.appendChild(t);setTimeout(()=>t.remove(),1900)}

/* ---------- effets de scène : suspense, chrono, séries, musique ---------- */
const stageOn=()=>PROJ||SOLO();
let REVEAL=null,ZK=null;
const CDMS=2400,TYPMS=28;
function rvState(k,full){
  if(!REVEAL||REVEAL.k!==k)return{txt:full};
  const dt=Date.now()-REVEAL.t0;
  if(dt<0)return{txt:'',wait:1};
  if(dt<CDMS)return{txt:'',cd:3-Math.floor(dt/800)};
  const n=Math.floor((dt-CDMS)/TYPMS);
  return n>=full.length?{txt:full}:{txt:full.slice(0,n),typing:1,n};
}
function rvHTML(k,full){const st=rvState(k,full);if(st.txt===full)return esc(full);return esc(st.txt)+'<span class="rvh">'+esc(full.slice(st.txt.length))+'</span>'}
function startReveal(k,delay){REVEAL={k,t0:Date.now()+(delay||0)};requestAnimationFrame(revealLoop)}
function revealLoop(){
  const o=O();
  if(!REVEAL||!o||o.k!==REVEAL.k){const cd=$('cdown');if(cd)cd.remove();return}
  const c=CUR.cells[o.k],st=rvState(o.k,c.q),el=document.querySelector(PROJ?'.pq .q':'#ov.on #qText');
  if(el){const h=rvHTML(o.k,c.q);if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
  if(el)el.classList.toggle('typing',!!st.typing);
  let cd=$('cdown');
  if(st.cd){
    if(!cd){cd=document.createElement('div');cd.id='cdown';document.body.appendChild(cd)}
    if(cd.dataset.n!=String(st.cd)){cd.dataset.n=st.cd;cd.innerHTML=`<span>${st.cd}</span>`;SNDX.cd()}
  }else if(cd){cd.remove();if(!REVEAL.go){REVEAL.go=1;SNDX.go()}}
  if(st.typing&&st.n!==REVEAL.lastN){if(st.n%3===0)SNDX.type();REVEAL.lastN=st.n}
  if(st.cd||st.typing||st.wait)requestAnimationFrame(revealLoop);
}
function zoomFrom(k,box){
  const cell=document.querySelector(`[data-k="${k}"]`);if(!cell||!box||!box.animate)return;
  const a=cell.getBoundingClientRect(),b=box.getBoundingClientRect();if(!b.width||!a.width)return;
  const dx=(a.left+a.width/2)-(b.left+b.width/2),dy=(a.top+a.height/2)-(b.top+b.height/2);
  box.animate([{transform:`translate(${dx}px,${dy}px) scale(${a.width/b.width},${a.height/b.height})`,opacity:.3},{transform:'none',opacity:1}],{duration:650,easing:'cubic-bezier(.2,.9,.25,1)'});
}
/* après chaque rendu de la scène */
function stageAfter(){
  courseSync();holdSync();
  if(!stageOn())return;
  const o=CUR&&CUR.open;
  if(PROJ&&o&&ZK!==o.k){ZK=o.k;zoomFrom(o.k,document.querySelector('.pq .ovin'))}
  if(!o)ZK=null;
  if(PROJ&&o&&o.vis!==false&&o.go!==false&&(!REVEAL||REVEAL.k!==o.k))startReveal(o.k,0);
  musicTick();
}
/* séries */
function streakOf(g,key){
  let n=0;const isT=key[0]==='t',id=key.slice(1);
  for(let i=g.events.length-1;i>=0;i--){
    const e=g.events[i];if(!e.k||e.link||e.final)continue;
    const mine=isT?(e.t===+id||(e.t==null&&e.turn===+id)):(e.e===id||(e.e==null&&e.w===id));
    if(!mine)continue;
    if(e.p>0&&(isT?e.t===+id:e.e===id))n++;else break;
  }
  return n;
}
function leaderOf(g){const L=comps(g).sort((x,y)=>y.s-x.s);return L.length>1&&L[0].s>L[1].s?L[0]:null}
/* feux d'artifice */
function fireworks(n,ms){
  n=n||5;ms=ms||2600;
  const cv=document.createElement('canvas');cv.className='fwork';cv.width=innerWidth;cv.height=innerHeight;document.body.appendChild(cv);
  let ctx=null;try{ctx=cv.getContext('2d')}catch(e){}if(!ctx){cv.remove();return}const P=[],cols=['#ffd23f','#ff5d6c','#4f8cff','#3ddc84','#a46bff','#ff7a45','#ffffff'];
  for(let b=0;b<n;b++)setTimeout(()=>{const x=innerWidth*(.12+Math.random()*.76),y=innerHeight*(.12+Math.random()*.38),c=cols[b%cols.length],c2=cols[(b+3)%cols.length];
    for(let i=0;i<80;i++){const a=Math.random()*Math.PI*2,v=1.5+Math.random()*5.5;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:i%3?c:c2})}
    noise(0,.35,.1,500);beep(180,0,.25,'sine',.05)},b*400);
  const t0=performance.now();
  (function f(t){ctx.clearRect(0,0,cv.width,cv.height);
    P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.055;p.vx*=.985;p.vy*=.985;p.l-=.011;if(p.l>0){ctx.globalAlpha=p.l;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,2.8,0,7);ctx.fill()}});
    if(t-t0<ms+n*400)requestAnimationFrame(f);else cv.remove()})(t0);
}
/* musique d'ambiance (synthétisée) */
const musicOn=()=>PROJ?SCR.music===true:lsGet('music')===true;
const MUSIC={on:false,gain:null,timer:null,next:0,step:0};
const PROG=[[261.6,329.6,392,523.3],[220,261.6,329.6,440],[174.6,220,261.6,349.2],[196,246.9,293.7,392]];
const ARP=[0,1,2,3,2,1,2,1];
function mnote(f,t,d,type,vol){try{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(MUSIC.gain);o.start(t);o.stop(t+d+.05)}catch(e){}}
function musicSchedule(){
  const spb=60/100/2;
  while(MUSIC.next<AC.currentTime+.4){
    const s=MUSIC.step,bar=Math.floor(s/8)%PROG.length,ch=PROG[bar],t=MUSIC.next;
    mnote(ch[ARP[s%8]]*(s%16>=8?1:1),t,spb*1.6,'triangle',.05);
    if(s%4===0)mnote(ch[0]/2,t,spb*3.6,'sine',.09);
    if(s%8===0)ch.slice(0,3).forEach(f=>mnote(f,t,spb*7.5,'sine',.018));
    if(s%2===1){try{const n=Math.floor(AC.sampleRate*.03),buf=AC.createBuffer(1,n,AC.sampleRate),a=buf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const src=AC.createBufferSource(),fl=AC.createBiquadFilter(),gn=AC.createGain();src.buffer=buf;fl.type='highpass';fl.frequency.value=7000;gn.gain.value=.05;src.connect(fl);fl.connect(gn);gn.connect(MUSIC.gain);src.start(t)}catch(e){}}
    MUSIC.next+=spb;MUSIC.step++;
  }
}
function musicSet(want){
  if(want===MUSIC.on)return;
  try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){return}
  if(want){
    MUSIC.gain=AC.createGain();MUSIC.gain.gain.setValueAtTime(.0001,AC.currentTime);MUSIC.gain.gain.exponentialRampToValueAtTime(.6,AC.currentTime+1.5);MUSIC.gain.connect(AC.destination);
    MUSIC.next=AC.currentTime+.1;MUSIC.step=0;MUSIC.timer=setInterval(musicSchedule,100);MUSIC.on=true;
  }else{
    const g=MUSIC.gain,tm=MUSIC.timer;MUSIC.on=false;clearInterval(tm);
    if(g){g.gain.cancelScheduledValues(AC.currentTime);g.gain.setValueAtTime(g.gain.value||.6,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.8);setTimeout(()=>{try{g.disconnect()}catch(e){}},1000)}
  }
}
function musicTick(){
  const busy=CUR&&(CUR.open||(CUR.round&&CUR.round.stage==='jeu')||(CUR.final&&CUR.final.stage==='question'))||document.querySelector('.splash,#cdown');
  const visible=PROJ?(!$('pStart')&&(SCR.mode==='auto'||SCR.mode==='accueil'||SCR.mode==='scores'||SCR.mode==='classement')):(SOLO()&&document.body.classList.contains('ecran'));
  musicSet(!!(stageOn()&&visible&&sonOn()&&musicOn()&&!busy));
}
setInterval(()=>{if(stageOn())musicTick()},700);

/* ---------- cases spéciales ---------- */
const SPEC={
  double:{nom:'Double ou rien',desc:'Bonne réponse : les points sont doublés. Mauvaise réponse : on perd la mise.'},
  vol:{nom:'Vol de points',desc:'Bonne réponse : on gagne les points et on les prend à un adversaire.'},
  joker:{nom:'Joker',desc:'L\'élève peut demander l\'aide d\'un coéquipier (en solo : il a droit à un deuxième essai).'}
};
const tiersOf=g=>g.tiers||[0,1,2,3,4];
function comps(g){const sc=scores(g);return g.equipes?g.equipes.map((t,i)=>({key:'t'+i,nom:t.nom,s:sc.T[i],col:TCOL[i]})):g.joueurs.map(j=>({key:'e'+j.id,nom:j.nom,s:sc.P[j.id]||0,col:pcol(g,j.id)}))}
function tLeft(o){if(!o||!o.dur)return 0;const r=PROJ&&o._run?o._run:o.run;return r?Math.max(0,o.left-(Date.now()-r)/1000):o.left}

/* ---------- partie en cours (télécommande) ---------- */
let PREVSC={};
const mkM=(id,size,mood)=>window.SALLE_MASC&&id?SALLE_MASC.svg(id,size,mood||''):'';
const mkT=(i,g)=>{const t=g&&g.equipes&&g.equipes[i];return(t&&t.masc)||(window.SALLE_MASC?SALLE_MASC.list[(i*3+1)%SALLE_MASC.list.length].id:'')};
const mkP=(id,g)=>{const j=g&&g.joueurs&&g.joueurs.find(x=>x.id===id);return(j&&j.masc)||(window.SALLE_MASC?SALLE_MASC.auto(id):'')};
function scoreSide(g){
  const sc=scores(g);
  const bump=(k,v)=>{const ch=PREVSC[k]!==undefined&&PREVSC[k]!==v;PREVSC[k]=v;return ch?' bump':''};
  if(g.equipes){const mx=Math.max(...sc.T),mn=Math.min(...sc.T),md=i=>sc.T[i]===mx&&mx>0?'joie':(i===g.turn&&!g.final?'pense':(sc.T[i]===mn&&mx-mn>=20?'triste':'pense'));return`<div class="scores">${g.equipes.map((t,i)=>`<div class="team ${i===g.turn&&!g.final?'turn':''}" data-sc="t${i}" style="--tc:${TCOL[i]}"><span class="tm">${mkM(mkT(i,g),52,md(i))}</span><b><span class="dot" style="background:${TCOL[i]}"></span>${esc(t.nom)}</b><span class="big${bump(g.id+'t'+i,sc.T[i])}">${sc.T[i]}</span></div>`).join('')}</div>`}
  const ord=g.joueurs.slice().sort((a,b)=>(sc.P[b.id]||0)-(sc.P[a.id]||0));const top=sc.P[ord[0].id]||0;
  return`<div class="solo">${ord.map(j=>`<span class="${top>0&&(sc.P[j.id]||0)===top?'top1':''}" style="--pc:${pcol(g,j.id)}"><span class="tm">${mkM(mkP(j.id,g),30,top>0&&(sc.P[j.id]||0)===top?'joie':'pense')}</span>${esc(j.nom)}<b>${sc.P[j.id]||0}</b></span>`).join('')}</div>`;
}
const LVN=['Facile','Moyen','Difficile','Très difficile','Expert'];
function seqKeys(g){const T=tiersOf(g);if(g.mix)return Object.keys(g.cells).sort((a,b)=>(g.cells[a].o??0)-(g.cells[b].o??0));return Object.keys(g.cells).filter(k=>T.includes(+k.split('-')[1])).sort((a,b)=>{const A=a.split('-'),B=b.split('-');return T.indexOf(+A[1])-T.indexOf(+B[1])||((g.cells[a].o??+A[0])-(g.cells[b].o??+B[0]))||((+A[2]||1)-(+B[2]||1))})}
function nextKey(g){return seqKeys(g).find(k=>!g.cells[k].done)||null}
function curTier(g){const k=nextKey(g);return k?+k.split('-')[1]:null}
function mtHTML(g,clickable){
  const cs=comps(g).slice().sort((a,b)=>b.s-a.s);
  return`<div class="lvl mtbox"><div class="lvhead"><span class="lvn">Pause</span><h2>Mi-temps</h2><span class="lvp">${Object.values(g.cells).filter(c=>c.done).length} questions jouées sur ${Object.keys(g.cells).length}</span></div><div class="mtrank">${cs.map((c,i)=>`<div class="mtr"><span class="rk">${i+1}</span><b>${esc(c.nom)}</b><span class="pt">${c.s} pts</span></div>`).join('')}</div>${clickable?'<button class="pri big" id="gMtGo">Reprendre la 2e mi-temps</button>':''}</div>`;
}
function mixBoard(g,clickable){
  const keys=seqKeys(g),nk=nextKey(g),tot=keys.length,dn=keys.filter(k=>g.cells[k].done).length;
  const T=[0,1,2],cur=nk?g.cells[nk].d-1:-1;
  const steps=`<div class="lvsteps">${T.map(t=>{const a=keys.filter(k=>g.cells[k].d-1===t),d=a.filter(k=>g.cells[k].done).length;return`<div class="lvs ${t===cur?'cur':(a.length&&d===a.length?'done':'')}"><b>${t+1}</b><span>${LVN[t]}</span><small>${VALS[t]} pts · ${d}/${a.length}</small></div>`}).join('')}</div>`;
  if(!nk)return`<div class="lvl">${steps}<div class="lvend"><h2>Toutes les questions sont posées</h2><p class="mut">Lance la manche finale, ou affiche directement le classement.</p>${clickable?'<button class="pri big" id="gEndNow">Afficher le Top final</button>':''}</div></div>`;
  const c=g.cells[nk],up=keys.filter(k=>!g.cells[k].done).slice(0,6);
  return`<div class="lvl">${steps}
  <div class="lvhead"><span class="lvn">Question ${dn+1} sur ${tot}</span><h2>${LVN[cur]}</h2><span class="lvp">${VALS[cur]} points${!g.mt&&g.half?` · mi-temps après la question ${g.half}`:''}</span></div>
  <div class="lvw"><div class="lvmats">${up.map(k=>{const x=g.cells[k],cu=k===nk;return`<div class="lvm ${cu?'cur':''}" data-k="${k}"><span>${esc(x.m)}</span><small>${cu?'À suivre':VALS[x.d-1]+' pts'}</small></div>`}).join('')}</div></div>
  ${clickable?`<button class="pri big" id="gNext" data-k="${nk}">Question suivante : ${esc(c.m)}</button>`:''}</div>`;
}
function boardHTML(g,clickable){
  if(clickable&&HOLD(g)){const R=resInfo(g,g.events.slice(Math.max(0,g.events.length-g.hold.n)));return`<div class="lvl"><div class="lvend"><h2>${R?esc(R.lab):''}</h2>${R&&(R.big||R.who)?`<p class="mut">${esc((R.who?R.who+' · ':'')+R.big)}</p>`:''}<button class="pri big" id="gHold">Suivant</button></div></div>`}
  if(g.mt==='on')return mtHTML(g,clickable);
  if(g.mix)return mixBoard(g,clickable);
  const T=tiersOf(g),nk=nextKey(g),ct=nk?+nk.split('-')[1]:null,keys=seqKeys(g).filter(k=>+k.split('-')[1]===ct);
  const steps=`<div class="lvsteps">${T.map((ti,i)=>{const st=ct==null||T.indexOf(ct)>i?'done':ti===ct?'cur':'';return`<div class="lvs ${st}"><b>${st==='done'?'✓':i+1}</b><span>${LVN[ti]}</span><small>${VALS[ti]} pts</small></div>`}).join('')}</div>`;
  if(!nk)return`<div class="lvl">${steps}<div class="lvend"><h2>Toutes les questions sont posées</h2><p class="mut">Lance la manche finale, ou affiche directement le classement.</p>${clickable?'<button class="pri big" id="gEndNow">Afficher le Top final</button>':''}</div></div>`;
  const pos=T.indexOf(ct)+1,c=g.cells[nk];
  return`<div class="lvl">${steps}
  <div class="lvhead"><span class="lvn">Niveau ${pos} sur ${T.length}</span><h2>${LVN[ct]}</h2><span class="lvp">${VALS[ct]} points par question</span></div>
  <div class="lvw"><div class="lvmats">${keys.map(k=>{const x=g.cells[k],d=!!x.done,cur=k===nk;return`<div class="lvm ${d?'done':''} ${cur?'cur':''}" data-k="${k}"><span>${esc(x.m)}</span><small>${d?esc(x.done):cur?'À suivre':''}</small></div>`}).join('')}</div></div>
  ${clickable?`<button class="pri big" id="gNext" data-k="${nk}">Question suivante : ${esc(c.m)}</button>`:''}</div>`;
}
function gameHTML(){
  const g=CUR,total=Object.keys(g.cells).length,done=Object.values(g.cells).filter(c=>c.done).length;
  const canDraw=g.equipes?g.equipes[g.turn].membres.length>0:true;
  const sonV=screenOn()?SCR.son!==false:sonOn();
  let h=`<div class="game"><div class="gmain"><div class="gbar"><div class="ginf"><div class="gnm"><span class="big">${esc(g.classeNom)}</span><span class="tag2" style="margin-left:8px;vertical-align:3px">${esc(lvls(g))}</span>${g.theme?`<span class="tag2" style="margin-left:6px;vertical-align:3px">Thème : ${esc(g.theme)}</span>`:''}</div><div class="mut small gst"><span class="livest">${liveStHTML()}</span> · ${done} / ${total} questions</div>${g.duree?`<div class="gtimer reg ${gTimerCls(g)}" id="gTimer"><small>Temps restant · ${g.duree} min</small><b>${gTimerTxt(g)}</b></div>`:`<span class="mut small" id="elapsed">${mmss((Date.now()-g.start)/1000)}</span>`}<button class="ghost" id="gMenu" aria-label="Options de la partie">Options</button></div>
  <div class="row gtools"><div class="gtst mut"><span class="livest">${liveStHTML()}</span></div><button id="gUndo" ${g.events.length&&!g.final?'':'disabled'}>Annuler le point</button><button id="gFree" class="ghost">± Points libres</button><button id="gSon" class="ghost"><span class="lg">${screenOn()?(sonV?'Son écran : oui':'Son écran : non'):(sonV?'Son : oui':'Son : non')}</span><span class="sh">${sonV?'Son : oui':'Son : non'}</span></button><button id="gEnd" class="ghost">Abandon</button>${g.final||g.round?'':'<button class="blu" id="gRound">Manches spéciales</button>'}${g.final?'':`<button class="yel" id="gFinal">Manche finale</button>`}</div></div>`;
  if(g.final)h+=finalHTML(g);
  else if(g.round)h+=roundHTML(g);
  else{
    h+=`<div class="turnbar">${g.equipes?`<span class="tl">Au tour des <b><span class="dot" style="background:${TCOL[g.turn]}"></span> ${esc(g.equipes[g.turn].nom)}</b>${g.equipes[g.turn].niveau?` <span class="tag2">${esc(g.equipes[g.turn].niveau)}</span>`:''}</span>`:''}
    ${canDraw?'<button class="blu" id="gDraw">Tirer un élève au sort</button>':''}${g.rep?`<span>Répond : <span class="rep" style="--pc:${pcol(g,g.rep)}"><i class="dot" style="background:${pcol(g,g.rep)}"></i>${esc(nameOf(g,g.rep))}</span> <span class="tag2">${esc(nivOf(g,g.rep))}</span>${repTag(g)}</span>`:''}</div>`;
    h+=boardHTML(g,true);
  }
  h+=`</div><aside class="gside"><h3>Scores</h3>${scoreSide(g)}</aside></div>`;
  return h;
}
let curK=null;
const O=()=>CUR&&CUR.open;
function drawStudent(){
  const g=CUR;let ids=g.equipes?g.equipes[g.turn].membres.slice():g.joueurs.map(j=>j.id);
  if(!ids.length)return;
  const nk=nextKey(g),nc=nk&&g.cells[nk];
  const min=Math.min(...ids.map(id=>g.draws[id]||0));const all0=ids.slice();ids=ids.filter(id=>(g.draws[id]||0)===min);
  if(nc){if(ids.some(x=>availFor(g,x,nc)))ids=ids.filter(x=>availFor(g,x,nc));else{const alt=all0.filter(x=>availFor(g,x,nc));if(alt.length)ids=alt}}
  const id=ids[Math.floor(Math.random()*ids.length)];g.draws[id]=(g.draws[id]||0)+1;g.rep=id;g.repEmpty=!!nc&&!availFor(g,id,nc);if(g.repEmpty)toast('Plus de question disponible pour '+nameOf(g,id),'bad');
  if(screenOn()){const all=g.equipes?g.equipes[g.turn].membres:g.joueurs.map(j=>j.id);SCR.fx={id:rid(),type:'draw',at:Date.now(),names:all.map(x=>nameOf(g,x)),pick:nameOf(g,id),team:g.equipes?g.equipes[g.turn].nom:''};lsSet('scr',SCR)}
  else if(SOLO()){const all=g.equipes?g.equipes[g.turn].membres:g.joueurs.map(j=>j.id);setTimeout(()=>runFx({type:'draw',names:all.map(x=>nameOf(g,x)),pick:nameOf(g,id),team:g.equipes?g.equipes[g.turn].nom:''}),50)}
  saveCur();render();
}
const basePts=()=>{const o=O(),v=VALS[CUR.cells[o.k].d-1];return o.hint?v/2:v};
const winPts=()=>basePts()*(O().sp==='double'?2:1);
function repick(c,niv){
  const g=CUR,o=O(),who=o?o.who:null,ex={};Object.values(g.cells).forEach(x=>{ex[x.qid]=1;ex['t:'+nq(x.q)]=1});
  const th=L=>{if(g.theme){const f=L.filter(q=>themeHit(q,g.theme));if(f.length)return f}return L};
  const take=(q,m,n)=>{c.n=n;c.m=m;c.qid=q.qid;c.q=q.q;c.a=q.a;c.h=q.h||'';c.x=q.x||'';c.img=q.img||''};
  if(!who){const q=pick(th(pool(niv,c.m,c.d)),null,null,ex);if(q)take(q,c.m,niv);return true}
  const vu=seenData().stu[who]||{},fresh=L=>L.filter(q=>!vu[q.qid]&&!ex[q.qid]&&!ex['t:'+nq(q.q)]);
  const tiers=[c.d,...[1,2,3,4,5].filter(x=>x!==c.d).sort((a,b)=>Math.abs(a-c.d)-Math.abs(b-c.d))];
  const mats=[c.m,...(g.mats||MATS).filter(x=>x!==c.m&&x!=='Maths')];
  for(const m of mats){for(const t of (m===c.m?tiers:[c.d])){const L=fresh(th(pool(niv,m,t)));if(L.length){take(pick(L,null,who,ex),m,niv);return true}}}
  return false;
}
function availFor(g,id,c){
  const niv=nivOf(g,id),vu=seenData().stu[id]||{},ex={};Object.values(g.cells).forEach(x=>{if(x.qid!==c.qid){ex[x.qid]=1;ex['t:'+nq(x.q)]=1}});
  const tiers=[c.d,1,2,3,4,5];
  for(const m of [c.m,...(g.mats||MATS).filter(x=>x!==c.m&&x!=='Maths')]){for(const t of (m===c.m?tiers:[c.d])){if(pool(niv,m,t).some(q=>!vu[q.qid]&&!ex[q.qid]&&!ex['t:'+nq(q.q)]))return true}}
  return false;
}
const AVC={};
function repTag(g){return g.rep&&g.repEmpty?' <span class="noq">Plus de question disponible pour cet élève</span>':''}
function qBody(c,o,priv){
  const sp=o.sp?SPEC[o.sp]:null;
  return{
    sp:sp?`<div class="spbox"><b>Case surprise : ${esc(sp.nom)} !</b><br>${esc(sp.desc)}</div>`:'',
    img:c.img?`<div class="qimg">${imgHTML(c.img)}</div>`:'',
    hint:o.hint&&c.h?`<div class="hint on">Indice : ${esc(c.h)}</div>`:'',
    ans:(o.rev||priv)?`<div class="ans on ${o.rev?'':'priv'}">${o.rev?'':'<span class="privlab">Visible seulement sur ton écran</span>'}${esc(c.a)}${c.x?`<small><b>Explication :</b> ${esc(c.x)}</small>`:''}</div>`:''
  };
}
function renderQ(){
  const g=CUR,o=O();if(!o||!$('home').hidden){$('ov').classList.remove('on');document.body.style.overflow='';return}
  const c=g.cells[o.k],solo=SOLO(),b=qBody(c,o,false);
  $('ov').querySelector('.ovin').style.setProperty('--mc',MCOL[c.m]||'#ffd23f');
  $('ov').classList.toggle('regie',!solo);
  $('qCat').textContent=c.m+' · '+LVN[c.d-1];
  $('qPts').textContent=winPts()+' points'+(o.hint?' (indice)':'')+(o.sp==='double'?' (doublés)':'');
  const nq=id=>{const k=id+'|'+c.qid+'|'+g.events.length;if(!(k in AVC))AVC[k]=!availFor(g,id,c);return AVC[k]?' ⚠ plus de question':''};
  const people=g.equipes?g.equipes.map(t=>t.membres.length?`<optgroup label="${esc(t.nom)}">${t.membres.map(id=>`<option value="${esc(id)}" ${id===o.who?'selected':''}>${esc(nameOf(g,id))} (${esc(nivOf(g,id))})${nq(id)}</option>`).join('')}</optgroup>`:'').join(''):g.joueurs.map(j=>`<option value="${esc(j.id)}" ${j.id===o.who?'selected':''}>${esc(j.nom)} (${esc(nivOf(g,j.id))})${nq(j.id)}</option>`).join('');
  $('whoZone').innerHTML=(people?`<label for="whoSel" class="lab" style="margin:0">Élève interrogé :</label><select id="whoSel" style="width:auto"><option value="">— personne en particulier —</option>${people}</select>`:'')+
    `<div class="seg" id="lvlSeg"><span class="lab" style="margin:0 4px 0 6px;align-self:center">Programme :</span>${NIVS.map(n=>`<button data-n="${n}" class="${n===c.n?'on':''}">${n}</button>`).join('')}<button data-other="1">Autre question</button></div>`;
  const who=o.who?`${nameOf(g,o.who)} (${nivOf(g,o.who)})`:'';
  $('whoSum').innerHTML=who?`Répond : <b>${esc(who)}</b> · <span class="mut">changer d'élève ou de question</span>`:`<span class="mut">Choisir l'élève interrogé, le programme ou une autre question</span>`;
  if(screenOn()){
    const st=(on,id,n,lab,sub)=>`<button class="step ${on?'done':''}" id="${id}" ${on?'disabled':''}><i>${on?'✓':n}</i><span><b>${lab}</b><small>${on?'visible sur l\'écran':sub}</small></span></button>`;
    $('scrZone').innerHTML=`<div class="scrbox"><p class="lab"><span class="ldot on"></span>Ce que voient les élèves</p><div class="steps3">${st(o.vis!==false,'visGo',1,'Question','touche pour l\'afficher')}${c.h?st(o.hint,'stHint',2,'Indice','points ÷ 2'):''}${st(o.rev,'stRev',c.h?3:2,'Réponse','touche pour la montrer')}</div>${o.vis!==false&&!o.rev?'<button class="ghost small" id="visOff">Recacher la question</button>':''}</div>`;
  }else $('scrZone').innerHTML='';
  const gate=o.empty&&!o.ack,wn=o.who?esc(nameOf(g,o.who)):'';
  $('spZone').innerHTML=(gate?`<div class="noqbox gate"><b>Attention : ${wn} ne peut pas répondre à cette question</b><br>${wn} a déjà eu toutes les questions disponibles pour ce programme. La question n'est pas encore affichée.<div class="row" style="margin-top:10px"><button class="yel" id="noqOther">Choisir un autre élève</button><button class="ghost" id="noqGo">Poser quand même</button></div></div>`:'')+b.sp+(o.empty&&o.ack?`<div class="noqbox"><b>${wn} a déjà vu cette question.</b></div>`:'');$('qImg').innerHTML=gate?'':b.img;$('qText').textContent=gate?'':(stageOn()?rvState(o.k,c.q).txt:c.q);$('hintZone').innerHTML=b.hint;
  if(solo){
    $('ficheZone').innerHTML='';$('ansZone').innerHTML=b.ans;
    $('hintB').textContent='Donner un indice (points ÷ 2)';$('show').textContent='Révéler la réponse';
    $('hintB').style.display=c.h&&!o.hint?'':'none';$('show').style.display=o.rev?'none':'';
  }else{
    $('hintZone').innerHTML='';$('ansZone').innerHTML='';
    $('ficheZone').innerHTML=`<div class="fiche"><div class="frep"><span class="flab">Réponse</span><b>${esc(c.a)}</b></div>${c.h?`<div class="find ${o.hint?'given':''}"><span class="flab">Indice${o.hint?' · donné':''}</span>${esc(c.h)}</div>`:''}${c.x?`<div class="fexp"><span class="flab">Raisonnement à expliquer</span>${esc(c.x)}</div>`:''}</div>`;
    $('hintB').textContent=o.hint?'':'Indice donné à l\'élève (points ÷ 2)';
    $('hintB').style.display=!screenOn()&&c.h&&!o.hint?'':'none';$('show').style.display='none';
  }
  $('peekB').hidden=true;
  $('flagZone').innerHTML=ST.flags&&ST.flags[c.qid]?`<span class="small mut">Question signalée : ${esc(ST.flags[c.qid].r)}</span>`:`<details class="flag"><summary class="small">Signaler cette question</summary><div class="row" style="margin-top:6px">${['Trop facile','Trop difficile','Réponse fausse','Mal formulée'].map(r=>`<button class="ghost fl" data-r="${r}">${r}</button>`).join('')}</div></details>`;
  const bp=basePts(),wp=winPts();
  const cs=comps(g);let h='<div class="labrow"><p class="lab">Qui a bien répondu ?</p><button class="ghost fpb" id="fpOpen">± Points libres</button></div>';
  if(o.sp==='vol'&&cs.length>1){
    const lead=cs.slice().sort((a,b)=>b.s-a.s)[0];
    h+=`<div class="row" style="margin-bottom:10px"><label for="volSel" class="lab" style="margin:0">Points pris à :</label><select id="volSel" style="width:auto">${cs.map(x=>`<option value="${esc(x.key)}" ${x.key===(o.victim||lead.key)?'selected':''}>${esc(x.nom)} (${x.s})</option>`).join('')}</select></div>`;
  }
  if(g.equipes)h+=`<div class="award">${g.equipes.map((t,i)=>`<button data-t="${i}"><span class="dot" style="background:${TCOL[i]}"></span>${esc(t.nom)} +${wp}</button>`).join('')}<button data-none="1" class="ghost" style="flex:0 1 auto">Personne</button></div>${people?'<p class="small mut" style="margin:8px 0 0">Les points perso vont à l\'élève interrogé choisi en haut.</p>':''}`;
  else h+=`<div class="award solo2">${g.joueurs.slice().sort((a,b)=>a.nom.localeCompare(b.nom,'fr')).map(j=>`<button data-e="${esc(j.id)}" class="${j.id===o.who?'pick':''}"><span class="dot" style="background:${pcol(g,j.id)}"></span>${esc(j.nom)} +${wp}</button>`).join('')}<button data-none="1">Personne</button></div>`;
  if(g.malus||o.sp==='double'){
    const lose=o.sp==='double'?bp:VALS[c.d-1];
    let def='';if(o.who){if(g.equipes){const ti=g.equipes.findIndex(t=>t.membres.includes(o.who));if(ti>=0)def='t'+ti}else def='e'+o.who}else if(g.equipes)def='t'+g.turn;
    h+=`<div class="row" style="margin-top:12px"><label for="malSel">Mauvaise réponse :</label><select id="malSel" style="width:auto">${cs.map(x=>`<option value="${esc(x.key)}" ${x.key===def?'selected':''}>${esc(x.nom)}</option>`).join('')}</select><button class="ghost" id="malGo">Retirer ${lose} points</button></div>`;
  }
  $('awardZone').innerHTML=h;
  $('tStart').textContent=o.run?'Pause':(o.left<o.dur&&o.left>0?'Reprendre':(o.left<=0?'Relancer':'Début'));
  document.querySelector('#ov .timer').style.display=o.dur?'':'none';
  drawClock();
  $('ov').classList.add('on');document.body.style.overflow='hidden';
}
function drawClock(){
  const o=O();if(!o||!o.dur)return;const l=tLeft(o),s=Math.ceil(l);
  const ck=$('clock'),bf=$('barFill');if(!ck)return;
  ck.textContent=(PROJ||SOLO())&&s<=0&&o.run?'Fini !':s;const rf=$('ringFill');if(rf){rf.style.strokeDashoffset=(326.7*(1-l/o.dur)).toFixed(1);rf.classList.toggle('low',s<=10)}ck.classList.toggle('low',s<=10);ck.classList.toggle('over',PROJ&&s<=0&&!!o.run);bf.style.width=(l/o.dur*100)+'%';
  const st=stageOn();if(st)document.body.classList.toggle('hurry',!!o.run&&s<=5&&s>0);
  if(o.run&&s!==drawClock.last){if(s<=5&&s>0)(st?SND.heart:SND.tick)();if(s===0){if(st){SND.gong();document.body.classList.add('timeup');setTimeout(()=>document.body.classList.remove('timeup'),900)}else SND.bad()}drawClock.last=s}
  if(o.run&&l<=0&&!PROJ){o.left=0;o.run=null;revealNow(o);o.to=null;saveCur();renderQ();if(SOLO())ck.textContent='Fini !'}
  const am=$('autoMsg');
  if(o.to&&!PROJ){const r=(o.to-Date.now())/1000;if(am){am.hidden=false;am.textContent='Question suivante dans '+Math.max(0,Math.ceil(r))+' s'}if(r<=0){o.to=null;autoNext()}}else if(am)am.hidden=true;
}
setInterval(()=>{if(O()&&(PROJ||$('ov').classList.contains('on'))){drawClock();drawAns()}else document.body.classList.remove('hurry')},250);
function openQ(k){
  const g=CUR,c=g.cells[k],sp=(g.special||{})[k]||null;delete g.hold;
  const dur=g.chrono==='auto'?CHR[c.d-1]:+g.chrono;
  g.open={k,who:g.rep||null,hint:false,rev:false,peek:false,run:null,left:dur,dur,sp,vis:!screenOn(),go:!dur};
  c.n=c.n||g.niveau;
  const want=g.equipes&&c.t!=null&&g.equipes[c.t].niveau?g.equipes[c.t].niveau:o_who()?nivOf(g,o_who()):c.n,vu=o_who()?(seenData().stu[o_who()]||{}):{};
  if(want!==c.n||vu[c.qid]){const ok=repick(c,want);g.open.empty=!ok&&!!o_who()}
  saveCur();renderQ();if(sp)SND.surprise();
  if(SOLO()){zoomFrom(k,$('ov').querySelector('.ovin'));if(g.open.go)startReveal(k,sp?3200:650)}
}
const o_who=()=>O()&&O().who;
function closeQ(){if(CUR&&CUR.open){CUR.open=null;saveCur()}$('ov').classList.remove('on');document.body.style.overflow=''}
$('whoZone').addEventListener('change',e=>{
  if(e.target.id!=='whoSel'||!O())return;
  const o=O(),c=CUR.cells[o.k];o.who=e.target.value||null;
  if(o.who){const n=nivOf(CUR,o.who),vu=seenData().stu[o.who]||{};if(n!==c.n||vu[c.qid]){const ok=repick(c,n);o.empty=!ok}else o.empty=false}else o.empty=false;o.ack=false
  saveCur();renderQ();
});
$('whoZone').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!O())return;const o=O(),c=CUR.cells[o.k];
  {const ok=repick(c,b.dataset.n||c.n);o.empty=!!o.who&&!ok}o.ack=false;o.hint=false;o.rev=false;o.peek=false;o.run=null;o.left=o.dur;saveCur();renderQ();
});
$('tStart').addEventListener('click',()=>{
  const o=O();if(!o)return;const first=o.go===false;o.vis=true;o.go=true;o.to=null;
  if(first&&SOLO())startReveal(o.k,o.sp?3200:650);
  if(o.run){o.left=tLeft(o);o.run=null}else{if(o.left<=0)o.left=o.dur;o.run=Date.now()}
  saveCur();renderQ();
});
$('spZone').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!O())return;if(b.id==='noqGo'){O().ack=true;saveCur();renderQ()}else if(b.id==='noqOther'){const w=$('whoSel');if(w){w.focus();try{w.showPicker&&w.showPicker()}catch(_){}}}});
$('hintB').addEventListener('click',()=>{const o=O();if(!o)return;o.hint=true;saveCur();renderQ()});
$('peekB').addEventListener('click',()=>{const o=O();if(!o)return;o.peek=!o.peek;renderQ()});
$('show').addEventListener('click',()=>{const o=O();if(!o)return;revealNow(o);saveCur();renderQ()});
$('closeQ').addEventListener('click',closeQ);
document.addEventListener('click',e=>{if(document.body.classList.contains('gopen')&&!e.target.closest('.gtools,#gMenu')){e.stopPropagation();e.preventDefault();document.body.classList.remove('gopen')}},true);
$('scrZone').addEventListener('click',e=>{const o=O();if(!o)return;const b=e.target.closest('button');if(!b)return;
  if(b.id==='visGo'){o.vis=true;o.go=true}else if(b.id==='visOff')o.vis=false;else if(b.id==='stHint'){o.hint=true;o.vis=true;o.go=true}else if(b.id==='stRev'){revealNow(o)}else return;
  saveCur();renderQ()});
$('flagZone').addEventListener('click',e=>{
  const b=e.target.closest('.fl');if(!b||!O())return;const c=CUR.cells[O().k];
  ST.flags=ST.flags||{};ST.flags[c.qid]={r:b.dataset.r,q:c.q,a:c.a,n:c.n,m:c.m,d:c.d,date:Date.now(),gen:String(c.qid).startsWith('gm|')};saveStore();renderQ();toast('Question signalée');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('ov').classList.contains('on')&&!PROJ)closeQ()});
function evTarget(key,ev){if(key[0]==='t')ev.t=+key.slice(1);else ev.e=key.slice(1)}
$('awardZone').addEventListener('change',e=>{if(e.target.id==='volSel'&&O())O().victim=e.target.value});
$('awardZone').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!O())return;const g=CUR,o=O(),c=g.cells[o.k];
  if(b.id==='fpOpen'){openFree();return}
  if(b.id==='malGo'){
    const lose=o.sp==='double'?basePts():VALS[c.d-1];
    const ev={p:-lose,qid:c.qid,m:c.m,d:c.d,n:c.n,ts:Date.now(),malus:1,q:c.q};evTarget($('malSel').value,ev);
    g.events.push(ev);SND.bad();toast('−'+lose+' points','bad');
    if(o.sp==='double'){c.done='Raté';closeQ();g.events[g.events.length-1].k=o.k;if(o.who)g.events[g.events.length-1].w=o.who;if(g.equipes)g.turn=(g.turn+1)%g.equipes.length;g.rep=null;checkMT(g);saveCur();if(Object.values(g.cells).every(x=>x.done))return askFinal();render();return}
    saveCur();b.disabled=true;b.textContent='Points retirés';render();return;
  }
  const pts=winPts(),auto=!!(o.to||o.auto);
  const ev={k:o.k,p:0,m:c.m,d:c.d,n:c.n,ts:Date.now(),q:c.q,qid:c.qid};if(o.who)ev.w=o.who;if(g.equipes)ev.turn=g.turn;if(o.hint)ev.h=1;if(o.sp)ev.sp=o.sp;
  let wkey=null;
  if(b.dataset.none){c.done='Personne'}
  else if(b.dataset.t!=null){ev.t=+b.dataset.t;ev.p=pts;wkey='t'+ev.t;if(o.who)ev.e=o.who;c.done=g.equipes[ev.t].nom+(o.who?' · '+nameOf(g,o.who):'')}
  else if(b.dataset.e!=null){ev.e=b.dataset.e;ev.p=pts;wkey='e'+ev.e;c.done=nameOf(g,ev.e)}
  const n0=g.events.length;g.events.push(ev);
  if(o.sp==='vol'&&wkey){const vk=($('volSel')&&$('volSel').value)||o.victim;if(vk&&vk!==wkey){const ve={p:-basePts(),m:c.m,d:c.d,qid:c.qid,ts:Date.now(),malus:1,vol:1,link:1,q:c.q};evTarget(vk,ve);g.events.push(ve)}}
  if(ev.p>0){SND.good();toast('+'+ev.p+' '+(g.equipes?g.equipes[ev.t].nom:nameOf(g,ev.e)),'good')}
  if(g.equipes)g.turn=(g.turn+1)%g.equipes.length;g.rep=null;
  if(!auto&&!g.round&&!g.final&&(screenOn()||SOLO()))g.hold={id:rid(),n:g.events.length-n0};
  closeQ();const mt=g.hold?false:checkMT(g);saveCur();
  const allDone=Object.values(g.cells).every(x=>x.done);
  if(allDone&&!g.hold)askFinal();else render();
  if(auto&&!mt&&!allDone&&!g.round&&!g.final){const nk=nextKey(g);if(nk)openQ(nk)}
});

/* ---------- points libres : donner ou retirer n'importe quel nombre de points à n'importe qui, à tout moment ---------- */
let FP=null;
function fpDraw(){
  const g=CUR,w=$('fpW');if(!g||!w||!FP)return;const cs=comps(g);
  $('fpWho').innerHTML=cs.length>6?`<select id="fpSel"><option value="">Choisir…</option>${cs.map(x=>`<option value="${esc(x.key)}" ${x.key===FP.key?'selected':''}>${esc(x.nom)} (${x.s})</option>`).join('')}</select>`:`<div class="fpteams">${cs.map(x=>`<button class="fpt ${x.key===FP.key?'on':''}" data-k="${esc(x.key)}" style="--c:${x.col}"><span class="dot" style="background:${x.col}"></span>${esc(x.nom)}<small>${x.s} pts</small></button>`).join('')}</div>`;
  const v=$('fpV');v.textContent=(FP.p>0?'+':FP.p<0?'−':'')+Math.abs(FP.p);v.className=FP.p>0?'pos':FP.p<0?'neg':'';
  $('fpQ').innerHTML=[5,10,15,20,25,30,40,50].map(n=>`<button class="ghost" data-n="${n}">${n}</button>`).join('');
  $('fpOk').disabled=!FP.key||!FP.p;
}
function openFree(){
  const g=CUR;if(!g||PROJ)return;
  if(!$('fpW')){const d=document.createElement('div');d.id='fpW';d.className='fpw';d.hidden=true;d.innerHTML='<div class="fpc"><div class="fph"><b>Points libres</b><button class="ghost" id="fpX" aria-label="Fermer">✕</button></div><div id="fpWho"></div><div class="fpamt"><button id="fpM" aria-label="Moins">−</button><b id="fpV">+10</b><button id="fpP" aria-label="Plus">+</button></div><div class="fpq" id="fpQ"></div><div class="fpact"><button class="ghost" id="fpCancel">Annuler</button><button class="pri" id="fpOk">Valider</button></div></div>';document.body.appendChild(d);
    d.addEventListener('click',e=>{
      const b=e.target.closest('button');if(e.target===d){closeFree();return}if(!b||!FP)return;
      if(b.id==='fpX'||b.id==='fpCancel'){closeFree();return}
      if(b.id==='fpM')FP.p=Math.max(-200,FP.p-5);else if(b.id==='fpP')FP.p=Math.min(200,FP.p+5);
      else if(b.dataset.n)FP.p=(FP.p<0?-1:1)*(+b.dataset.n);
      else if(b.classList.contains('fpt'))FP.key=b.dataset.k;
      else if(b.id==='fpOk'){applyFree();return}
      fpDraw()});
    d.addEventListener('change',e=>{if(e.target.id==='fpSel'&&FP){FP.key=e.target.value;fpDraw()}});
  }
  FP={key:null,p:10};fpDraw();$('fpW').hidden=false;
  const gm=document.body.classList;gm.remove('gopen');
}
function closeFree(){FP=null;const w=$('fpW');if(w)w.hidden=true}
function applyFree(){
  const g=CUR;if(!g||!FP||!FP.key||!FP.p)return;
  const ev={p:FP.p,m:'Points libres',d:1,ts:Date.now(),malus:1,bonus:1,q:''};evTarget(FP.key,ev);g.events.push(ev);
  const c=comps(g).find(x=>x.key===FP.key);
  if(FP.p>0)SND.good();else SND.bad();
  toast((FP.p>0?'+':'−')+Math.abs(FP.p)+' · '+(c?c.nom:''),FP.p>0?'good':'bad');
  closeFree();saveCur();render();if(O())renderQ();
}
function checkMT(g){if(!g.mix||g.mt||!g.half)return false;const n=Object.values(g.cells).filter(c=>c.done).length;if(n>=g.half&&n<Object.keys(g.cells).length){g.mt='on';g.mtStart=Date.now();return true}return false}
function mtResume(){const g=CUR;if(!g||g.mt!=='on')return;g.start+=Date.now()-g.mtStart;g.mt='done';delete g.mtStart;saveCur();render()}
function autoNext(){const o=O();if(!o)return;o.auto=1;const nb=$('awardZone').querySelector('[data-none]');if(nb)nb.click()}
function askFinal(){render();toast('Plateau terminé : lance la manche finale ou termine la partie')}
function undo(){
  const g=CUR;delete g.hold;let ev=g.events.pop();if(!ev)return;if(g.mt==='on'){g.start+=Date.now()-g.mtStart;g.mt=null;delete g.mtStart}
  if(ev.link)ev=g.events.pop();
  if(ev&&ev.k){g.cells[ev.k].done=null;if(g.equipes)g.turn=(g.turn-1+g.equipes.length)%g.equipes.length}
  saveCur();render();
}
/* ---------- manches spéciales : éclair, duel, bonus pour tous ---------- */
const RND={
  eclair:{nom:'Manche éclair',ico:'⚡',desc:'60 secondes pour enchaîner un maximum de bonnes réponses. +10 par bonne réponse.'},
  duel:{nom:'Duel',ico:'⚔️',desc:'Deux élèves face à face, même question : le premier qui trouve gagne 30 points.'},
  bonus:{nom:'Question bonus pour tous',ico:'🎁',desc:'Toutes les équipes répondent sur papier. Chaque bonne réponse rapporte 20 points.'}
};
const rLeft=r=>r&&r.end?Math.max(0,((PROJ&&r._end)||r.end)-Date.now())/1000:0;
function teamOf(g,id){return g.equipes?g.equipes.findIndex(t=>t.membres.includes(id)):-1}
function keyOfStudent(g,id){const t=teamOf(g,id);return t>=0?'t'+t:'e'+id}
function roundQ(g,niv,tiers){
  const used={};Object.values(g.cells).forEach(c=>{used[c.qid]=1;used['t:'+nq(c.q)]=1});(g.used||[]).forEach(q=>used[q]=1);
  for(let i=0;i<12;i++){const m=g.mats[Math.floor(Math.random()*g.mats.length)],t=tiers[Math.floor(Math.random()*tiers.length)];
    let L=pool(niv,m,t).filter(q=>!q.img);if(g.theme){const f=L.filter(q=>themeHit(q,g.theme));if(f.length)L=f}
    const q=pick(L,null,null,used);if(q){g.used=(g.used||[]).concat(q.qid);return{m,d:t,n:niv,q:q.q,a:q.a,h:q.h||'',x:q.x||'',qid:q.qid}}}
  return null;
}
function compKeys(g){return g.equipes?g.equipes.map((t,i)=>({key:'t'+i,nom:t.nom,col:TCOL[i]})):g.joueurs.map(j=>({key:'e'+j.id,nom:j.nom,col:pcol(g,j.id)}))}
function keyName(g,k){return k[0]==='t'?g.equipes[+k.slice(1)].nom:nameOf(g,k.slice(1))}
function roundStart(type){
  const g=CUR;
  if(type==='eclair')g.round={type,stage:'pret',who:g.equipes?'t'+g.turn:compKeys(g)[0].key,ok:0,n:0};
  else if(type==='duel'){
    const pool2=g.equipes?g.equipes.map(t=>shuffle(t.membres)[0]).filter(Boolean):shuffle((g.joueurs||[]).map(j=>j.id));
    const a=pool2[0]||null,b=pool2.find(x=>x!==a&&(!g.equipes||teamOf(g,x)!==teamOf(g,a)))||null;
    g.round={type,stage:'pret',a,b};
  }else{const q=roundQ(g,g.niveau,[3,4]);if(!q){toast('Plus de question disponible');return}g.round={type,stage:'jeu',q,ok:{},rev:false}}
  saveCur();render();
}
function roundNext(){const g=CUR,r=g.round,niv=g.equipes?g.niveau:(r.who[0]==='e'?nivOf(g,r.who.slice(1)):g.niveau);r.q=roundQ(g,niv,[1,2]);if(!r.q)r.end=Date.now()}
function roundEv(g,key,p,r,extra){const ev=Object.assign({p,m:r.q.m,d:r.q.d,n:r.q.n,qid:r.q.qid,q:r.q.q,ts:Date.now(),round:r.type},extra||{});evTarget(key,ev);g.events.push(ev);return ev}
function roundEnd(msg){const g=CUR,r=g.round;r.stage='fin';r.msg=msg;r.end=null;saveCur();render()}
function roundClose(){const g=CUR;if(g.round&&g.round.type!=='bonus'&&g.equipes&&g.round.stage==='fin')g.turn=(g.turn+1)%g.equipes.length;g.round=null;g.rep=null;saveCur();render()}
/* régie et ordinateur seul */
function roundHTML(g){
  const r=g.round,R=RND[r.type],solo=SOLO();
  const fiche=q=>solo?'':`<div class="fiche"><div class="frep"><span class="flab">Réponse</span><b>${esc(q.a)}</b></div>${q.x?`<div class="fexp"><span class="flab">Raisonnement</span>${esc(q.x)}</div>`:''}</div>`;
  let h=`<div class="card rcard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${R?R.ico+' '+R.nom:'Manches spéciales'}</h2>${r.stage==='fin'?'':'<button class="ghost" id="rCancel">Annuler la manche</button>'}</div>`;
  if(r.stage==='choix'){
    h+=`<p class="mut">Choisis une manche. Elle s'ajoute au plateau, puis on y revient.</p><div class="wzbig">${Object.entries(RND).filter(([k])=>k!=='duel'||(g.equipes?g.equipes.filter(t=>t.membres.length).length>=2:(g.joueurs||[]).length>=2)).map(([k,v])=>`<button data-rnd="${k}"><b>${v.ico} ${v.nom}</b><span>${v.desc}</span></button>`).join('')}</div>`;
  }else if(r.type==='eclair'){
    if(r.stage==='pret')h+=`<p>${R.desc}</p><label class="f">Qui joue la manche ?</label><select id="rWho">${compKeys(g).map(c=>`<option value="${c.key}" ${c.key===r.who?'selected':''}>${esc(c.nom)}</option>`).join('')}</select><button class="pri big" id="rGo" style="margin-top:14px;width:100%">Lancer les 60 secondes</button>`;
    else if(r.stage==='jeu')h+=`<div class="rtop"><span class="rclk" id="rClock">${Math.ceil(rLeft(r))}</span><span><b>${esc(keyName(g,r.who))}</b> · ${r.ok} bonne${r.ok>1?'s':''} réponse${r.ok>1?'s':''} · +${r.ok*10}</span></div>${r.q?`<p class="tag">${MICO[r.q.m]||''} ${esc(r.q.m)}</p><h2 class="q">${esc(r.q.q)}</h2>${fiche(r.q)}<div class="rbtns"><button class="okb big" id="rOk">Juste · +10</button><button class="big" id="rNo">Faux ou passe</button></div>`:'<p>Plus de questions disponibles.</p>'}`;
    else h+=`<p class="rmsg">${esc(r.msg||'')}</p><button class="pri big" id="rBack" style="width:100%">Retour au plateau</button>`;
  }else if(r.type==='duel'){
    const opts=sel=>(g.equipes?g.equipes.flatMap((t,i)=>t.membres.map(id=>`<option value="${esc(id)}" ${id===sel?'selected':''}>${esc(nameOf(g,id))} (${esc(t.nom)})</option>`)):(g.joueurs||[]).map(j=>`<option value="${esc(j.id)}" ${j.id===sel?'selected':''}>${esc(j.nom)}</option>`)).join('');
    if(r.stage==='pret')h+=`<p>${R.desc}</p><div class="duelsel"><select id="rA">${opts(r.a)}</select><b>contre</b><select id="rB">${opts(r.b)}</select></div><button id="rShuf">Tirer deux élèves au hasard</button><button class="pri big" id="rGo" style="margin-top:14px;width:100%" ${r.a&&r.b&&r.a!==r.b?'':'disabled'}>Lancer le duel</button>`;
    else if(r.stage==='jeu')h+=`<div class="rtop"><span class="rclk" id="rClock">${r.end?Math.ceil(rLeft(r)):20}</span><span><b>${esc(nameOf(g,r.a))}</b> contre <b>${esc(nameOf(g,r.b))}</b></span></div><p class="tag">${MICO[r.q.m]||''} ${esc(r.q.m)} · 30 points</p><h2 class="q">${esc(r.q.q)}</h2>${fiche(r.q)}${solo&&r.rev?`<div class="ans on">${esc(r.q.a)}</div>`:''}<div class="rbtns">${r.end?'':'<button class="yel" id="rClk">Lancer le chrono (20 s)</button>'}${solo&&!r.rev?'<button id="rRev">Révéler la réponse</button>':''}</div><div class="rbtns"><button class="okb big" data-win="a">${esc(nameOf(g,r.a))} gagne</button><button class="okb big" data-win="b">${esc(nameOf(g,r.b))} gagne</button><button class="big" data-win="">Personne</button></div>`;
    else h+=`<p class="rmsg">${esc(r.msg||'')}</p><button class="pri big" id="rBack" style="width:100%">Retour au plateau</button>`;
  }else{
    if(r.stage==='jeu')h+=`<p class="mut">${R.desc}</p><div class="rtop"><span class="rclk" id="rClock">${r.end?Math.ceil(rLeft(r)):30}</span><span class="tag">${MICO[r.q.m]||''} ${esc(r.q.m)}</span></div><h2 class="q">${esc(r.q.q)}</h2>${fiche(r.q)}${r.rev&&solo?`<div class="ans on">${esc(r.q.a)}</div>`:''}<div class="rbtns">${r.end?'':'<button class="yel" id="rClk">Lancer le chrono (30 s)</button>'}${r.rev?'':`<button id="rRev">${screenOn()||solo?'Montrer la réponse':'Réponse donnée'}</button>`}</div><label class="f">Qui a trouvé ?</label><div class="rteams">${compKeys(g).map(c=>`<button class="rt ${r.ok[c.key]?'on':''}" data-k="${c.key}"><span class="dot" style="background:${c.col}"></span>${esc(c.nom)}</button>`).join('')}</div><button class="pri big" id="rVal" style="margin-top:12px;width:100%">Valider (+20 par bonne réponse)</button>`;
    else h+=`<p class="rmsg">${esc(r.msg||'')}</p><button class="pri big" id="rBack" style="width:100%">Retour au plateau</button>`;
  }
  return h+'</div>';
}
function bindRound(b){
  const g=CUR,r=g&&g.round;
  if(b.id==='gRound'){g.round={stage:'choix'};saveCur();render();return true}
  if(!r)return false;
  if(b.dataset.rnd){roundStart(b.dataset.rnd);return true}
  if(b.id==='rCancel'){g.round=null;saveCur();render();return true}
  if(b.id==='rBack'){roundClose();return true}
  if(r.type==='eclair'){
    if(b.id==='rGo'){r.who=($('rWho')||{}).value||r.who;r.stage='jeu';r.ok=0;r.n=0;roundNext();r.end=Date.now()+60000;saveCur();render();return true}
    if(b.id==='rOk'||b.id==='rNo'){if(b.id==='rOk'){r.ok++;roundEv(g,r.who,10,r);SND.good()}else SND.bad();r.n++;roundNext();saveCur();render();return true}
  }
  if(r.type==='duel'){
    if(b.id==='rShuf'){const all=g.equipes?g.equipes.flatMap(t=>t.membres):(g.joueurs||[]).map(j=>j.id),a=shuffle(all)[0],b2=shuffle(all).find(x=>x!==a&&(!g.equipes||teamOf(g,x)!==teamOf(g,a)));r.a=a;r.b=b2||null;saveCur();render();return true}
    if(b.id==='rGo'){r.a=$('rA').value;r.b=$('rB').value;if(r.a===r.b)return true;const na=nivOf(g,r.a),nb=nivOf(g,r.b),niv=NIVS.indexOf(na)<NIVS.indexOf(nb)?na:nb;r.q=roundQ(g,niv,[3]);if(!r.q){toast('Plus de question disponible');return true}r.stage='jeu';saveCur();render();return true}
    if(b.id==='rClk'){r.end=Date.now()+20000;saveCur();render();return true}
    if(b.id==='rRev'){r.rev=true;saveCur();render();return true}
    if(b.dataset.win!=null){const w=b.dataset.win?r[b.dataset.win]:null;r.rev=true;if(w){roundEv(g,keyOfStudent(g,w),30,r,{e:w,w});SND.good();roundEnd(nameOf(g,w)+' remporte le duel : +30 points'+(g.equipes?' pour les '+g.equipes[teamOf(g,w)].nom:'')+' !')}else{SND.bad();roundEnd('Personne n\'a trouvé. La réponse était : '+r.q.a)}return true}
  }
  if(r.type==='bonus'){
    if(b.id==='rClk'){r.end=Date.now()+30000;saveCur();render();return true}
    if(b.id==='rRev'){r.rev=true;saveCur();render();return true}
    if(b.classList.contains('rt')){const k=b.dataset.k;if(r.ok[k])delete r.ok[k];else r.ok[k]=true;r.rev=true;saveCur();render();return true}
    if(b.id==='rVal'){const ks=Object.keys(r.ok);ks.forEach(k=>roundEv(g,k,20,r));if(ks.length)SND.good();else SND.bad();roundEnd(ks.length?ks.map(k=>keyName(g,k)).join(', ')+' : +20 points !':'Personne n\'a trouvé. La réponse était : '+r.q.a);return true}
  }
  return false;
}
/* chrono des manches */
setInterval(()=>{
  const r=CUR&&CUR.round;if(!r||!r.end||r.stage!=='jeu')return;
  const l=rLeft(r),s=Math.ceil(l);document.querySelectorAll('#rClock').forEach(e=>{e.textContent=s>0?s:'Fini !';e.classList.toggle('low',s<=10)});
  if(s!==bindRound.last){bindRound.last=s;if(stageOn()){if(s<=5&&s>0)SND.heart();if(s===0)SND.gong()}else if(s<=5&&s>0)SND.tick()}
  if(stageOn())document.body.classList.toggle('hurry',s<=5&&s>0);
  if(!PROJ&&l<=0){r.end=null;if(r.type==='eclair')roundEnd('Temps écoulé ! '+keyName(CUR,r.who)+' : '+r.ok+' bonne'+(r.ok>1?'s':'')+' réponse'+(r.ok>1?'s':'')+', +'+(r.ok*10)+' points.');else{saveCur();render()}}
},250);
/* écran élèves */
function roundBig(g){
  const r=g.round;if(!r||r.stage==='choix')return null;const R=RND[r.type];
  let h=`<div class="pfull pround"><div class="rbadge">${R.ico} ${R.nom}</div>`;
  if(r.stage==='fin')return h+`<p class="pq2">${esc(r.msg||'')}</p></div>`;
  if(r.type==='eclair'){
    if(r.stage==='pret')return h+`<p class="pq2">${esc(keyName(g,r.who))}, préparez-vous !</p><p class="pwait">60 secondes pour enchaîner un maximum de bonnes réponses · +10 chacune</p></div>`;
    return h+`<div class="rbig"><span class="rclk huge" id="rClock">${Math.ceil(rLeft(r))}</span><div><p class="rwho">${esc(keyName(g,r.who))} · <b>+${r.ok*10}</b></p>${r.q?`<p class="tag" style="--mc:${MCOL[r.q.m]}">${MICO[r.q.m]||''} ${esc(r.q.m)}</p><p class="pq2" style="margin:1vh 0">${esc(r.q.q)}</p>`:''}</div></div></div>`;
  }
  if(r.type==='duel'){
    const side=id=>{const t=teamOf(g,id);return`<div class="dside" style="--tc:${pcol(g,id)}"><b>${esc(nameOf(g,id))}</b>${t>=0?`<span>${esc(g.equipes[t].nom)}</span>`:''}</div>`};
    h+=`<div class="duelvs">${r.a?side(r.a):''}<span class="vs">VS</span>${r.b?side(r.b):''}</div>`;
    if(r.stage==='jeu')h+=`<div class="rbig"><span class="rclk huge" id="rClock">${r.end?Math.ceil(rLeft(r)):20}</span><p class="pq2" style="margin:0">${esc(r.q.q)}</p></div>${r.rev?`<div class="ans on">${esc(r.q.a)}</div>`:''}`;
    return h+'</div>';
  }
  return h+`<div class="rbig"><span class="rclk huge" id="rClock">${r.end?Math.ceil(rLeft(r)):30}</span><p class="pq2" style="margin:0">${esc(r.q.q)}</p></div><p class="pwait">Toutes les équipes écrivent leur réponse !</p>${r.rev?`<div class="ans on">${esc(r.q.a)}${r.q.x?`<small>${esc(r.q.x)}</small>`:''}</div>`:''}</div>`;
}

/* ---------- manche finale ---------- */
function finalStart(){
  const g=CUR,ex={};Object.values(g.cells).forEach(x=>{ex[x.qid]=1;ex['t:'+nq(x.q)]=1});
  const m=g.mats[Math.floor(Math.random()*g.mats.length)];
  let L=pool(g.niveau,m,5);if(g.theme){const f=L.filter(q=>themeHit(q,g.theme));if(f.length)L=f}
  const q=pick(L,null,null,ex);if(!q)return;
  g.final={stage:'mise',m,q:q.q,a:q.a,h:q.h||'',x:q.x||'',img:q.img||'',qid:q.qid,bets:{},res:{},rev:false};
  saveCur();render();
}
function finalHTML(g){
  const f=g.final,cs=comps(g);
  let h=`<div class="card finalc"><div class="row" style="justify-content:space-between"><h2>Manche finale</h2><span class="tag2">${esc(f.m)} · question à 50 points</span></div>`;
  if(f.stage==='mise'){
    h+=`<p>Chaque ${g.equipes?'équipe':'joueur'} mise une partie de ses points, sans connaître la question. Bonne réponse : on gagne la mise. Mauvaise réponse : on la perd.</p><div class="bets">${cs.map(x=>{const mx=Math.max(x.s,20);return`<label class="betrow"><span><b>${esc(x.nom)}</b> <span class="mut small">${x.s} pts · mise max ${mx}</span></span><input type="number" class="bet" data-k="${esc(x.key)}" min="0" max="${mx}" step="5" value="${f.bets[x.key]??Math.min(20,mx)}" inputmode="numeric"></label>`}).join('')}</div>
    <p class="small" id="betMsg" style="color:var(--bad)"></p><div class="row"><button class="pri" id="fGo">Valider les mises et montrer la question</button><button class="ghost" id="fCancel">Annuler la manche finale</button></div>`;
  }else{
    h+=`${f.img?`<div class="qimg">${imgHTML(f.img)}</div>`:''}<p class="q" style="margin:10px 0">${esc(f.q)}</p>
    ${f.rev?`<div class="ans on">${esc(f.a)}${f.x?`<small><b>Explication :</b> ${esc(f.x)}</small>`:''}</div>`:`<div class="row"><button class="pri" id="fRev">Montrer la réponse</button><button class="ghost" id="fPeek">${f.peek?esc(f.a):'Voir la réponse (pour moi)'}</button></div>`}
    <p class="lab" style="margin-top:14px">Qui a bien répondu ?</p><div class="bets">${cs.map(x=>{const r=f.res[x.key];return`<div class="betrow"><span><b>${esc(x.nom)}</b> <span class="mut small">mise ${f.bets[x.key]||0}</span></span><span class="row" style="flex-wrap:nowrap"><button class="fres ${r===true?'pri':''}" data-k="${esc(x.key)}" data-v="1">Juste</button><button class="fres ${r===false?'bad':''}" data-k="${esc(x.key)}" data-v="0">Faux</button></span></div>`}).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="pri" id="fEnd">Valider et terminer la partie</button><button class="ghost" id="fCancel">Annuler la manche finale</button></div>`;
  }
  return h+'</div>';
}
function bindFinal(b){
  const g=CUR,f=g&&g.final;if(!f)return false;
  if(b.id==='fCancel'){g.final=null;saveCur();render();return true}
  if(b.id==='fGo'){
    let ok=true;document.querySelectorAll('.bet').forEach(i=>{const v=Math.round(+i.value||0),mx=+i.max;if(v<0||v>mx)ok=false;f.bets[i.dataset.k]=Math.max(0,Math.min(mx,v))});
    if(!ok){$('betMsg').textContent='Une mise dépasse le maximum autorisé.';return true}
    f.stage='question';saveCur();render();SND.surprise();return true;
  }
  if(b.id==='fRev'){f.rev=true;saveCur();render();return true}
  if(b.id==='fPeek'){f.peek=!f.peek;render();return true}
  if(b.classList.contains('fres')){f.res[b.dataset.k]=b.dataset.v==='1';saveCur();render();return true}
  if(b.id==='fEnd'){
    comps(g).forEach(x=>{const bet=f.bets[x.key]||0,r=f.res[x.key];if(r===undefined||!bet)return;const ev={p:r?bet:-bet,final:1,m:f.m,d:5,q:f.q,qid:f.qid,ts:Date.now()};evTarget(x.key,ev);g.events.push(ev)});
    f.stage='done';finishGame();return true;
  }
  return false;
}
function finishGame(){
  const g=CUR;delete g.hold;if(!g.events||!g.events.length){if(g.open)closeQ();CUR=null;SCR.fin=null;SCR.mode='auto';lsSet('scr',SCR);saveCur();SU.step=0;V='jouer';render();return}
  g.fin=Date.now();g.duree=Math.round((g.fin-g.start)/60000);delete g.rep;g.open=null;
  if(!g.test){GAMES.unshift(g);saveGame(g)}LAST=g;CUR=null;SCR.fin=g;SCR.mode='auto';lsSet('scr',SCR);saveCur();V='resultat';if(!SOLO())SND.end();else endShow(g);render();
}
function armBtn(b,txt,fn){
  if(b.dataset.armed){fn();return}
  b.dataset.armed='1';const old=b.textContent;b.textContent=txt;
  setTimeout(()=>{if(document.contains(b)){delete b.dataset.armed;b.textContent=old}},3500);
}
function resultHTML(){
  const g=LAST;if(!g)return'<div class="empty">Aucune partie terminée.</div>';
  const list=comps(g).sort((a,b)=>b.s-a.s),w=winner(g);
  const pod=[list[1],list[0],list[2]].filter(Boolean),hts={0:170,1:120,2:90};
  const nb=(g.eleves||[]).map(e=>{const now=badges(e.id),before=badges(e.id,g.id).map(x=>x.id);return{nom:e.nom,n:now.filter(x=>!before.includes(x.id))}}).filter(x=>x.n.length);
  return `<div class="card" style="text-align:center"><h2>${w.names.length>1?'Égalité : '+w.names.map(esc).join(' et '):'Victoire : '+esc(w.names[0])} !</h2>
  <p class="mut">${esc(g.classeNom)} · ${esc(lvls(g))} · ${g.duree} min · ${g.events.filter(e=>e.k).length} questions</p>
  <div class="podium">${pod.map(p=>{const r=list.indexOf(p);return`<div class="pod" style="background:${p.col.startsWith('var')?'#3f6fd8':p.col};height:${hts[r]}px"><b>${esc(p.nom)}</b><span class="big">${p.s}</span><span>${r+1}${r?'e':'er'}</span></div>`}).join('')}</div>
  <table style="max-width:520px;margin:0 auto"><tbody>${list.map((p,i)=>`<tr><td class="n">${i+1}</td><td>${esc(p.nom)}</td><td class="n"><b>${p.s}</b></td></tr>`).join('')}</tbody></table>
  ${nb.length?`<h3 style="margin-top:20px">Nouveaux badges</h3><div class="badges" style="justify-content:center">${nb.map(x=>x.n.map(bd=>`<span class="badge on" title="${esc(bd.desc)}"><b>${esc(x.nom)}</b> · ${esc(bd.nom)}</span>`).join('')).join('')}</div>`:''}
  ${PROJ?'':`<div class="row" style="justify-content:center;margin-top:18px"><button class="pri" id="rNew">Nouvelle partie</button><button id="rHist">Voir l'historique</button></div>`}</div>`;
}

/* ---------- modes : régie / écran / un seul ordinateur ---------- */
let MODE=null,SNAP=null;
const SOLO=()=>!PROJ&&(MODE==='solo'||!!window.__GDTESTSTAGE);
const MCOL={'Maths':'#4f8cff','Français':'#ff6b8b','Histoire-Géo-EMC':'#f5a524','SVT':'#34c77b','Physique-Chimie':'#a46bff','Technologie':'#22c3d6','Anglais':'#ff7a45','Culture générale':'#ffd23f'};
const MICO={'Maths':'📐','Français':'📚','Histoire-Géo-EMC':'🌍','SVT':'🌱','Physique-Chimie':'⚗️','Technologie':'⚙️','Anglais':'💬','Culture générale':'💡'};
function homeStep(n){const h=$('home');h.dataset.step=n;h.querySelectorAll('.hstep').forEach(x=>x.hidden=x.dataset.step!==n)}
function showHome(step){FROMHOME=0;homeStep(['esp','col','fam'].indexOf(step)>=0?step:'esp');$('home').hidden=false;espFix()}
/* reprise d'une partie en cours */
let RES_DONE=false,SEC_F=null;
function maybeResume(){
  if(RES_DONE||PROJ||!CUR||!MODE||!$('home').hidden)return;RES_DONE=true;
  const g=CUR,keys=Object.keys(g.cells),done=keys.filter(k=>g.cells[k].done).length,ct=curTier(g);
  const sc=comps(g).map(c=>`<span><b>${esc(c.nom)}</b> ${c.s}</span>`).join('');
  const d=new Date(g.start||g.date),today=new Date().toDateString()===d.toDateString();
  const when=(today?"aujourd'hui":'le '+d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}).replace(':',' h ');
  $('resIn').innerHTML=`<h2>Une partie est en cours</h2><p class="mut">Commencée ${when} · ${esc(g.classeNom)}</p>
  <div class="resbox"><div><span class="mut">Avancement</span><b>${done} / ${keys.length} questions</b></div><div><span class="mut">Niveau</span><b>${g.final?'Manche finale':ct!=null?LVN[ct]:'Terminé'}</b></div></div>
  <div class="ressc">${sc}</div>
  <button class="pri big" id="resGo">Continuer la partie</button>
  <button class="big" id="resNew">Recommencer une nouvelle partie</button>
  <p class="small mut" id="resMsg"></p>`;
  $('resume').hidden=false;
}
$('resume').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='resGo'){$('resume').hidden=true;render();if(CUR&&CUR.open)renderQ();if(stageOn&&stageOn())try{wake()}catch(x){}}
  else if(b.id==='resNew'){
    if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer : abandonner la partie en cours';b.classList.add('bad');$('resMsg').textContent='Les points de cette partie ne seront pas enregistrés dans l\'historique.';return}
    if(CUR&&CUR.open)closeQ();CUR=null;SCR.fin=null;SCR.mode='auto';lsSet('scr',SCR);saveCur();SU.step=0;V='jouer';$('resume').hidden=true;render();
  }
});
function chooseMode(m,force){
  if(m==='regie'&&!force&&innerWidth>=900&&!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))m='ecran';
  if(m==='tel'){MODE='solo';$('home').hidden=true;V=ESP()==='fam'?'salle':'jouer';render();liveChanged();if(window.SALLE_TEL)SALLE_TEL.open();return}
  lsSet('mode2',m);
  if(m==='ecran'){location.href=location.pathname+'?ecran';return}
  MODE=m;$('home').hidden=true;V=ESP()==='fam'?'salle':'jouer';render();liveChanged();maybeResume();
}
function finClear(){if(!SCR.fin)return;SCR.fin=null;SCR.mode='auto';saveScr()}
function goHome(){if(!PROJ)finClear();if(PROJ){lsSet('mode2',null);try{sessionStorage.removeItem('gd_nav')}catch(e){}location.href=location.pathname}else{if(O())closeQ();closeSheet();showHome('esp')}}
$('hSet').addEventListener('click',e=>{e.stopPropagation();FROMHOME=1;$('home').hidden=true;V='reglages';render()});
$('home').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.back){homeStep('esp');return}
  if(b.dataset.esp){lsSet('espace',b.dataset.esp);homeStep(b.dataset.esp==='col'?'col':'fam');return}
  if(b.dataset.mode)chooseMode(b.dataset.mode,!!b.dataset.force);
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='goHome'||b.id==='modeB'||b.id==='mMode'||b.id==='pHome'){if(b.id==='mMode')$('cdBox').hidden=true;goHome()}
  else if(b.id==='sFull'){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(err){}}
});

/* ---------- écran de projection + télécommande ---------- */
let PROJ=false,LIVE=null,SCREENS=0,TELES=0,lastLive='',lastFx='',SCR=lsGet('scr')||{mode:'auto'};
const rid=()=>Math.random().toString(36).slice(2,10);
const screenOn=()=>!PROJ&&MODE==='regie'&&SCREENS>0&&LINKED;
const hhmm=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
function liveState(){return{live:2,g:CUR,scr:SCR,sent:Date.now()}}
let SESS=lsGet('sess')||null,XR=null,ATOK=null,OWNER=lsGet('sessowner')||null,PENDTOK=null,LINKED=false;
let SKEY=null,LASTSENT=0,PAIR=null,PAIRTOK=null;
const getPair=()=>PAIR||(PAIR=Array.from(crypto.getRandomValues(new Uint8Array(10))).map(x=>(x%36).toString(36)).join(''));
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const EC={name:'ECDSA',namedCurve:'P-256'},SG={name:'ECDSA',hash:'SHA-256'};
async function adminKey(){
  if(SKEY)return;let j=lsGet('adkey');
  if(!j){const k=await crypto.subtle.generateKey(EC,true,['sign','verify']);j={pr:await crypto.subtle.exportKey('jwk',k.privateKey),pu:await crypto.subtle.exportKey('jwk',k.publicKey)};lsSet('adkey',j)}
  SKEY=await crypto.subtle.importKey('jwk',j.pr,EC,false,['sign']);ATOK=j.pu.x+'.'+j.pu.y;
}
async function signState(st){const d=JSON.stringify(st);const sig=await crypto.subtle.sign(SG,SKEY,new TextEncoder().encode(d));return{d,sig:b64(sig),tok:ATOK}}
async function checkState(p){try{const[x,y]=String(p.tok).split('.');const k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x,y,ext:true},EC,false,['verify']);
  if(!await crypto.subtle.verify(SG,k,ub64(p.sig),new TextEncoder().encode(p.d)))return null;const st=JSON.parse(p.d);if(!(st.sent>LASTSENT))return null;LASTSENT=st.sent;return st}catch(e){return null}}
const fmtCode=c=>String(c||'').replace(/(\d{3})(\d{3})/,'$1 $2');
function screenState(){
  const g=CUR?JSON.parse(JSON.stringify(CUR)):null;
  if(g){const o=g.open;
    Object.entries(g.cells).forEach(([k,c])=>{const op=o&&o.k===k;if(c.done)return;if(!(op&&o.rev)){delete c.a;delete c.x}if(!(op&&o.hint))delete c.h;if(!(op&&o.vis!==false))c.q=''});
    if(g.round&&g.round.q&&!g.round.rev&&g.round.stage!=='fin'){delete g.round.q.a;delete g.round.q.x}
    if(g.final&&!g.final.rev){delete g.final.a;delete g.final.x}}
  let rank=null;try{const SR=seasonRank();rank={label:SR.S.label,list:SR.list.slice(0,10).map(r=>{const e=stu(r.id)||{};return{nom:e.nom||'?',classe:e.classe||'',p:r.p,ok:r.ok}})}}catch(e){}
  return{live:2,g,scr:SCR,sent:Date.now(),rank};
}
function pushLive(){if(LIVE&&!PROJ&&SKEY&&LIVE.state==='joined'){const st=screenState();signState(st).then(p=>{if(PAIRTOK)p.pair=PAIRTOK;try{LIVE.send({type:'broadcast',event:'state',payload:p})}catch(e){}})}}
function saveScr(){lsSet('scr',SCR);saveCur()}
function setScr(p){Object.assign(SCR,p);saveScr();renderSheet()}
function fx(type,data){SCR.fx=Object.assign({id:rid(),type,at:Date.now()},data||{});saveScr()}
window.BZ_APP={view:()=>V,rerender:()=>render(),teams:()=>CUR&&CUR.equipes?CUR.equipes.map(t=>t.nom):(SU&&SU.noms?SU.noms.slice(0,SU.nb||2):[]),fx:(type,data)=>{SCR.fx=Object.assign({id:rid(),type,at:Date.now()},data||{});lsSet('scr',SCR);pushLive()}};
window.SALLE_APP={
  now:()=>Date.now()-(PROJ?CLKOFF:0),proj:()=>PROJ,solo:()=>SOLO(),sound:()=>sonOn(),
  pool:(niv,mat,tier)=>pool(niv,mat,tier),rerender:()=>{applySkin();render()},applySkin,
  publish:v=>{SCR.salle=v;lsSet('scr',SCR);if(!PROJ&&!SOLO())pushLive()},
  eleves:()=>(ST.eleves||[]).map(e=>({id:e.id,nom:e.nom,classe:e.classe||''})),
  show:()=>{V='salle';render()},classic:()=>{V='jouer';render()},
  link:()=>({mode:MODE,screen:screenOn(),screens:SCREENS,linked:LINKED,sess:SESS,tele:TELES,canLive:!!(typeof sb!=='undefined'&&sb&&typeof uid!=='undefined'&&uid)}),
  openScreen:()=>openSheet(),goSolo:()=>chooseMode('solo'),goHome:()=>goHome(),cloud:()=>({sb,uid})
};
window.GD_TEST={
  go:v=>{FROMHOME=0;V=v;render()},
  classic:()=>{const k={sel:SU.sel,mode:SU.mode,nb:SU.nb,dureeP:SU.dureeP,side:SU.side};SU.sel={};SU.mode='equipes';SU.nb=2;SU.dureeP='15';SU.side=null;window.__GDTESTNEW=true;try{startGame()}finally{window.__GDTESTNEW=false;Object.assign(SU,k)}V='jouer';render();return !!(CUR&&CUR.test)},
  isTest:()=>!!(CUR&&CUR.test),
  resultTest:()=>V==='resultat'&&!!(LAST&&LAST.test),
  stop:()=>{if(CUR&&CUR.test){if(CUR.open)closeQ();CUR=null;saveCur();render()}}
};
async function startLive(){
  if(!sb||LIVE)return;
  if(!PROJ&&uid&&SESS){try{await adminKey()}catch(e){return}}if(LIVE)return;
  if(PROJ){if(!SESS){SESS=String(Math.floor(100000+Math.random()*900000));lsSet('sess',SESS)}}
  else if(!uid||!SESS)return;
  try{
    LIVE=sb.channel('gd-s-'+SESS,{config:{broadcast:{self:false},presence:{key:(PROJ?'ecran-':'tele-')+rid()}}});
    LIVE.on('presence',{event:'sync'},()=>{
      const k=Object.keys(LIVE.presenceState()),n=k.filter(x=>x.startsWith('ecran')).length,t=k.filter(x=>x.startsWith('tele')).length;
      if(PROJ){if(t!==TELES){TELES=t;render()}}
      else if(n!==SCREENS){const was=SCREENS;SCREENS=n;if(!n)LINKED=false;liveChanged();if(n>was)pushLive()}
    });
    LIVE.on('broadcast',{event:'state'},async m=>{if(!PROJ)return;const p=m.payload||{};if(!p.tok||!p.sig)return;
      if(p.pair&&PAIR&&p.pair===PAIR&&p.tok!==OWNER){const ok=await checkState(p);if(ok){OWNER=p.tok;lsSet('sessowner',OWNER);PAIR=null;PENDTOK=null;const d0=$('ownAsk');if(d0)d0.remove();LASTMSG=Date.now();applyLive(ok);try{LIVE.send({type:'broadcast',event:'ack',payload:{tok:OWNER}})}catch(x){}return}}
      if(!OWNER){if(PENDTOK!==p.tok&&await checkState(p)){LASTSENT=0;PENDTOK=p.tok;askOwner()}return}
      if(p.tok!==OWNER)return;const st=await checkState(p);if(!st)return;LASTMSG=Date.now();applyLive(st);if(Date.now()-(startLive.ack||0)>4000){startLive.ack=Date.now();try{LIVE.send({type:'broadcast',event:'ack',payload:{tok:OWNER}})}catch(e){}}});
    LIVE.on('broadcast',{event:'ack'},m=>{if(!PROJ&&m.payload&&m.payload.tok===ATOK&&!LINKED){LINKED=true;PAIRTOK=null;liveChanged()}});
    LIVE.on('broadcast',{event:'hello'},()=>{if(!PROJ)pushLive()});
    LIVE.subscribe(async st=>{if(st==='SUBSCRIBED'){try{await LIVE.track({at:Date.now()})}catch(e){}if(PROJ)LIVE.send({type:'broadcast',event:'hello',payload:{}});else pushLive()}});
  }catch(e){}
}
function stopLive(){try{if(LIVE)sb.removeChannel(LIVE)}catch(e){}LIVE=null;SCREENS=0;LINKED=false;liveChanged()}
function askOwner(){
  let d=$('ownAsk');if(!d){d=document.createElement('div');d.id='ownAsk';document.body.appendChild(d)}
  d.innerHTML=`<div class="ownin"><h2>Un admin veut piloter cet écran</h2><p>Autorise-le seulement si c'est toi qui viens de taper le code sur ton téléphone.</p><div class="row"><button class="pri big" id="ownYes">Autoriser</button><button class="big" id="ownNo">Refuser</button></div></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('#ownYes,#ownNo');if(!b)return;
  if(b.id==='ownYes'){OWNER=PENDTOK;lsSet('sessowner',OWNER);try{LIVE.send({type:'broadcast',event:'hello',payload:{}});LIVE.send({type:'broadcast',event:'ack',payload:{tok:OWNER}})}catch(x){}}
  PENDTOK=null;const d=$('ownAsk');if(d)d.remove()});
let LASTMSG=0;
setInterval(()=>{if(PROJ&&LIVE&&LIVE.state==='joined'&&Date.now()-LASTMSG>12000){try{LIVE.send({type:'broadcast',event:'hello',payload:{}})}catch(e){}LASTMSG=Date.now()-6000}},3000);
function linkScreen(code){code=String(code||'').replace(/\D/g,'');if(code.length!==6)return false;stopLive();SESS=code;lsSet('sess',code);startLive();return true}
function unlinkScreen(){stopLive();SESS=null;lsSet('sess',null)}
function liveChanged(){
  document.querySelectorAll('.livest').forEach(el=>{el.innerHTML=liveStHTML()});
  const f=$('scrFab');f.hidden=PROJ||!uid||MODE!=='regie';f.classList.toggle('on',screenOn());f.innerHTML=screenOn()?'<span class="ldot on"></span><span class="lg">Écran</span><span class="sh">Écran</span>':'<span class="ldot"></span><span class="lg">Connecter l\'écran</span><span class="sh">Écran</span>';
  if(O())renderQ();
  if(!$('sheet').hidden){if(screenOn()&&GUIDE){GUIDE=false;renderSheet();toast('Écran connecté !','good')}else if(!screenOn()&&!GUIDE){GUIDE=true;renderSheet()}}
}
function liveStHTML(){return !PROJ&&SCREENS>0&&!LINKED?'<span class="ldot"></span>Écran trouvé : clique « Autoriser » sur l\'écran':screenOn()?'<span class="ldot on"></span>Écran connecté'+(SESS?' · session '+fmtCode(SESS):''):SESS?'<span class="ldot"></span>Session '+fmtCode(SESS)+' : écran pas encore relié':'<span class="ldot"></span>Pas d\'écran connecté'}

/* --- télécommande : panneau de l'écran --- */
const ADDR='ludo2910.github.io/grand-defi/ecran';
function guideHTML(){
  return`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Relier l'écran des joueurs</h2><button class="ghost" id="shClose">Fermer</button></div>
  <ol class="steps">
    <li>Sur l'ordinateur branché au vidéoprojecteur, ouvre <b>${ADDR}</b> et choisis <b>Joueurs</b>.</li>
    <li>Un <b>code de session à 6 chiffres</b> s'affiche en grand. Tape-le ici :</li>
  </ol>
  <div class="codein"><input id="shCode" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="123 456" value="${SESS?fmtCode(SESS):''}"><button class="pri" id="shLink">Relier</button></div>
  <p class="small" id="shErr" style="color:var(--bad);margin:6px 0 0"></p>
  ${SESS?`<div class="waitbox" style="margin-top:12px"><span class="pulse"></span>${SCREENS>0?'Écran trouvé : clique « Autoriser » sur l\'écran des joueurs (une seule fois).':'Session '+fmtCode(SESS)+' : en attente de l\'écran…'}</div><button class="ghost" id="shUnlink" style="margin-top:8px">Oublier ce code</button>`:''}
  <p class="small mut" style="margin-top:12px">L'écran n'a pas besoin du code d'accès : il affiche seulement ce que tu montres, jamais les réponses à l'avance.</p>`;
}
const PRESETS=['Silence, s\'il vous plaît','On reprend dans 2 minutes','Rangez vos affaires','Bravo à tous !'];
const MODES=[['auto','Jeu'],['scores','Scores'],['classement','Classement'],['accueil','Accueil'],['pause','Pause']];
let GUIDE=false,SHTAB='aff';
function openSheet(){GUIDE=!screenOn();$('sheet').hidden=false;renderSheet();document.body.classList.add('sheeton')}
function closeSheet(){$('sheet').hidden=true;document.body.classList.remove('sheeton')}
function renderSheet(){
  if($('sheet').hidden&&!arguments[0])return;
  if(GUIDE){$('sheetIn').innerHTML=guideHTML();return}
  const m=SCR.mode||'auto',tab=SHTAB;
  const IC={auto:'<path d="M8 5v14l11-7z"/>',scores:'<path d="M5 20V10M12 20V4M19 20v-7"/>',classement:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',accueil:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',pause:'<path d="M8 5v14M16 5v14"/>'};
  const mlab=m==='msg'?'Message':(MODES.find(x=>x[0]===m)||[0,'Jeu'])[1];
  let body='';
  if(tab==='aff')body=`<p class="shnow">Ce que voient les élèves en ce moment : <b>${mlab}</b></p><div class="mtiles" id="shMode">${MODES.map(([k,l])=>`<button data-m="${k}" class="${m===k?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${l}</button>`).join('')}</div>`;
  else if(tab==='msg')body=`<label class="f" for="shMsg" style="margin-top:0">Message en grand</label><div class="row"><input id="shMsg" placeholder="Écris un message…" value="${m==='msg'?esc(SCR.msg||''):''}" style="flex:1;min-width:160px"><button class="pri" id="shMsgGo">Afficher</button>${m==='msg'?'<button id="shMsgOff">Retirer</button>':''}</div><div class="mpre">${PRESETS.map(p=>`<button class="chip" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>`;
  else body=`<p class="shnow">Touche un effet pour le jouer sur l'écran.</p><div class="fxg">${[['roll','Tambour'],['applause','Applaudir'],['good','Bonne réponse'],['bad','Buzzer'],['ding','Ding']].map(([k,l])=>`<button data-s="${k}">${l}</button>`).join('')}</div>`;
  const musOn=SCR.music===true,sonOn=SCR.son!==false;
  $('sheetIn').innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><h2 style="margin:0">Commandes de l'écran</h2><p class="small mut" style="margin:4px 0 0"><span class="livest">${liveStHTML()}</span></p></div><button class="ghost" id="shClose">Fermer</button></div>
  <div class="shtabs" role="tablist">${[['aff','Affichage'],['msg','Message'],['son','Sons']].map(([k,l])=>`<button role="tab" data-tab="${k}" aria-selected="${tab===k}" class="${tab===k?'on':''}">${l}</button>`).join('')}</div>
  <div class="shbody">${body}</div>
  <div class="shsw"><div id="shMus"><button role="switch" aria-checked="${musOn}" data-v="${musOn?0:1}">Musique d'ambiance<span class="swk"></span></button></div><div id="shSon"><button role="switch" aria-checked="${sonOn}" data-v="${sonOn?0:1}">Son sur l'écran<span class="swk"></span></button></div></div>
  <p class="small mut" style="margin-top:12px">Quand un écran est connecté, les sons sortent sur l'écran, pas sur ton téléphone.</p><button class="ghost" id="shUnlink" style="margin-top:6px">Délier l'écran (session ${fmtCode(SESS)})</button>`;
}
document.addEventListener('click',e=>{
  if(e.target.closest('#scrFab')){openSheet();return}
  if(e.target.id==='sheet'){closeSheet();return}
  const b=e.target.closest('#sheet button');if(!b)return;
  if(b.id==='shClose')closeSheet();
  else if(b.dataset.tab){SHTAB=b.dataset.tab;renderSheet()}
  else if(b.id==='shLink'){if(linkScreen($('shCode').value)){renderSheet();liveChanged()}else $('shErr').textContent='Le code fait 6 chiffres.'}
  else if(b.id==='shUnlink'){unlinkScreen();renderSheet();liveChanged()}
  else if(b.id==='shCopy'){try{navigator.clipboard.writeText('https://'+ADDR);b.textContent='Copiée'}catch(e){}}
  else if(b.closest('#shMode')){const p={mode:b.dataset.m};if(b.dataset.m==='accueil')p.fin=null;setScr(p)}
  else if(b.id==='shMsgGo'){const v=$('shMsg').value.trim();if(v)setScr({mode:'msg',msg:v})}
  else if(b.id==='shMsgOff')setScr({mode:'auto'});
  else if(b.dataset.p)setScr({mode:'msg',msg:b.dataset.p});
  else if(b.dataset.s){fx('snd',{s:b.dataset.s});b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),400)}
  else if(b.closest('#shSon'))setScr({son:b.dataset.v==='1'});
  else if(b.closest('#shMus'))setScr({music:b.dataset.v==='1'});
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='shCode'){e.preventDefault();$('shLink').click()}if(e.key==='Enter'&&e.target.id==='shMsg'){e.preventDefault();$('shMsgGo').click()}if(e.key==='Escape'&&!$('sheet').hidden)closeSheet()});

/* --- écran : réception --- */
function normLive(d){if(d&&d.live===2)return d;return{live:2,g:d||null,scr:null,sent:Date.now()}}
async function applyLive(raw){
  if(raw&&raw.rank)XR=raw.rank;if(raw&&raw.sent)CLKOFF=Date.now()-raw.sent;
  const d=normLive(raw),key=JSON.stringify([d.g,d.scr]);if(key===lastLive)return;
  if(!CUR&&!lastLive&&d.sent&&Date.now()-d.sent>600000){CLKOFF=0;render();return}
  lastLive=key;
  const before=CUR,g=d.g;
  if(g&&g.open&&g.open.run)g.open._run=Date.now()-Math.max(0,(d.sent||Date.now())-g.open.run);
  if(g&&g.round&&g.round.end)g.round._end=Date.now()+(g.round.end-(d.sent||Date.now()));
  if(d.scr){const old=SCR.fx&&SCR.fx.id;SCR=d.scr;if(SCR.fx&&SCR.fx.id!==old&&SCR.fx.id!==lastFx){lastFx=SCR.fx.id;if((d.sent||0)-SCR.fx.at<8000)setTimeout(()=>runFx(SCR.fx),0)}}
  CUR=g||null;
  if(!CUR&&SCR.fin){LAST=SCR.fin}
  projEffects(before,CUR);render();
}
async function pollCur(){if(!sb||!uid)return;try{const r=await sb.from('defi_current').select('data').maybeSingle();if(!r.error)applyLive(r.data?r.data.data:null)}catch(e){}}
function startProj(){startLive()}

/* --- écran : effets --- */
function splash(html,kind,ms){
  const s=document.createElement('div');s.className='splash '+(kind||'')+((window.COURSE&&COURSE.on()&&/^(good|bad|none|lead)$/.test(kind||''))?' cr':'');s.innerHTML=`<div class="spin">${html}</div>`;document.body.appendChild(s);
  setTimeout(()=>s.classList.add('out'),(ms||2600)-400);setTimeout(()=>s.remove(),ms||2600);
}
function confetti(){
  const box=document.createElement('div');box.className='confetti';const cols=['#e5484d','#3e63dd','#f5d90a','#30a46c','#8e4ec6','#f76b15'];
  for(let i=0;i<90;i++){const p=document.createElement('i');p.style.left=Math.random()*100+'%';p.style.background=cols[i%cols.length];p.style.animationDelay=(Math.random()*1.2)+'s';p.style.animationDuration=(2.6+Math.random()*1.8)+'s';p.style.transform=`rotate(${Math.random()*360}deg)`;box.appendChild(p)}
  document.body.appendChild(box);setTimeout(()=>box.remove(),5200);
}
function runFx(f){
  if((!PROJ&&!SOLO())||!f)return;
  if(f.type==='buzz'||f.type==='buzzoff'){if(window.BZ)BZ.screenFx(f);return}
  if(f.type==='snd'){({roll:SND.roll,applause:SND.applause,good:SND.good,bad:SND.bad,ding:SND.ding}[f.s]||(()=>{}))();if(f.s==='applause')confetti();return}
  if(f.type==='draw'){
    const names=f.names&&f.names.length?f.names:[f.pick];
    const s=document.createElement('div');s.className='splash roul';s.innerHTML=`<div class="spin"><p class="lab">Tirage au sort${f.team?' · '+esc(f.team):''}</p><div class="rname" id="rName"></div></div>`;document.body.appendChild(s);
    let i=0,delay=60,t=0;const el=s.querySelector('#rName');
    const step=()=>{el.textContent=names[i++%names.length];SND.tick();t+=delay;delay*=1.13;
      if(t<2300||names.length<2&&t<600)setTimeout(step,delay);
      else{el.textContent=f.pick;el.classList.add('win');SND.surprise();setTimeout(()=>s.classList.add('out'),1900);setTimeout(()=>s.remove(),2300)}};
    step();
  }
}
function resInfo(b,evs){
  const R=resInfo0(b,evs);if(R){const m=evs.find(e=>e.k&&!e.link),c=m&&b.cells[m.k];R.exp=c&&c.x?`<p class="sexp">${esc(c.x)}</p>`:''}return R;
}
function resInfo0(b,evs){
  const main=evs.find(e=>e.k&&!e.link)||evs.find(e=>!e.link)||evs[0];if(!main||main.final)return null;
  const c=main.k&&b.cells[main.k];
  const who=main.t!=null&&b.equipes?b.equipes[main.t].nom:main.e?nameOf(b,main.e):'';
  const ans=c?`<p class="sans">Réponse : <b>${esc(c.a)}</b></p>`:'';
  const tc=main.t!=null&&b.equipes?(b.equipes[main.t].col||TCOL[main.t]):main.e?pcol(b,main.e):'',cs=tc?` style="color:${tc}"`:'';
  if(main.bonus){
    if(main.p>0)return{kind:'good',snd:'good',lab:'Points en plus',big:'+'+main.p,who,html:`<p class="lab">Points en plus</p><div class="sbig"${cs}>+${main.p}</div><p class="swho"${cs}>${esc(who)}</p>`};
    return{kind:'bad',snd:'bad',lab:'Points en moins',big:'−'+Math.abs(main.p),who,html:`<p class="lab">Points en moins</p><div class="sbig">−${Math.abs(main.p)}</div><p class="swho">${esc(who)}</p>`};
  }
  if(main.p>0){
    const vol=evs.find(e=>e.vol),key=main.t!=null&&b.equipes?'t'+main.t:'e'+main.e,stk=streakOf(b,key);
    return{kind:'good',snd:'good',stk,lab:'Bonne réponse !',big:'+'+main.p,who,html:`<p class="lab">Bonne réponse !</p><div class="sbig"${cs}>+${main.p}</div><p class="swho"${cs}>${esc(who)}</p>${stk>=3?`<p class="streak">${stk} bonnes réponses d'affilée</p>`:''}${vol?`<p class="sans">Points volés : <b>${vol.p}</b></p>`:''}${ans}`};
  }
  if(main.p<0)return{kind:'bad',snd:'bad',lab:main.k?'Raté !':'Mauvaise réponse',big:String(main.p),who,html:`<p class="lab">${main.k?'Raté !':'Mauvaise réponse'}</p><div class="sbig">${main.p}</div><p class="swho">${esc(who)}</p>${ans}`};
  if(main.k&&!main.p)return{kind:'none',snd:'bad',ms:3200,lab:"Personne n'a trouvé",big:'',who:'',html:`<p class="lab">Personne n'a trouvé</p>${ans}`};
  return null;
}
/* points + réponse affichés sur l'écran jusqu'à ce que l'admin touche « Suivant » */
function holdSync(){
  const g=CUR,old=document.getElementById('holdCard'),on=g&&HOLD(g)&&(PROJ||SOLO());
  if(!on){if(old){old.classList.add('out');setTimeout(()=>old.remove(),400)}return}
  if(old&&old.dataset.id===g.hold.id)return;
  if(old)old.remove();
  const R=resInfo(g,g.events.slice(Math.max(0,g.events.length-g.hold.n)));if(!R)return;
  try{if(window.ROUE)ROUE.stop(true)}catch(e){}
  const s=document.createElement('div');s.id='holdCard';s.dataset.id=g.hold.id;s.className='splash hold '+R.kind;s.innerHTML=`<div class="spin">${R.html}${R.exp||''}</div>`;const sb=!PROJ?document.querySelector('.sbar'):null;if(sb)s.style.bottom=Math.max(0,Math.ceil(innerHeight-sb.getBoundingClientRect().top))+'px';document.body.appendChild(s);
}
window.addEventListener('resize',()=>{const h=document.getElementById('holdCard'),sb=document.querySelector('.sbar');if(h&&sb&&!PROJ)h.style.bottom=Math.max(0,Math.ceil(innerHeight-sb.getBoundingClientRect().top))+'px'});
function clearHold(){const g=CUR;if(!g||!g.hold)return;delete g.hold;checkMT(g);saveCur();render();if(Object.values(g.cells).every(x=>x.done))askFinal()}
function projEffects(a,b){
  if(!PROJ&&!SOLO())return;
  const SND=PROJ?window.SNDX:Object.assign({},window.SNDX,{good(){},bad(){},surprise(){}});
  if(b&&a&&a.id===b.id){
    const na=a.events.length,nb=b.events.length;
    if(nb>na){
      const evs=b.events.slice(na),main=evs.find(e=>e.k&&!e.link)||evs.find(e=>!e.link)||evs[0];
      const c=main&&main.k&&b.cells[main.k];
      const who=main&&(main.t!=null&&b.equipes?b.equipes[main.t].nom:main.e?nameOf(b,main.e):'');
      const ans=c?`<p class="sans">Réponse : <b>${esc(c.a)}</b></p>`:'';
      const R=resInfo(b,evs);
      if(R){if(R.snd)SND[R.snd]();if(R.stk>=3)setTimeout(()=>SND.streak(),500);if(!b.hold)splash(R.html,R.kind,R.ms)}
    }
    let lvUp=false;if(b.mt==='on'&&a.mt!=='on')setTimeout(()=>{SNDX.ding();splash('<p class="lab">Pause</p><div class="sbig">Mi-temps</div>','lvlup',3200)},2700);if(nb>na&&!b.round&&!b.mix){const ta=curTier(a),tb=curTier(b);lvUp=tb!=null&&ta!==tb;if(lvUp)setTimeout(()=>{SNDX.ding();splash(`<p class="lab">Niveau suivant</p><div class="sbig sm">${LVN[tb]}</div><p class="swho">${VALS[tb]} points par question</p>`,'lvlup',2600)},2700)}
    if(nb>na||(a.hold&&!b.hold)){const la=leaderOf(a),lb=leaderOf(b);if(la&&lb&&la.key!==lb.key)setTimeout(()=>{SND.ding();splash(`<p class="lab">Retournement !</p><div class="sbig sm">${esc(lb.nom)}</div><p class="swho">${b.equipes?'passent en tête !':'passe en tête !'}</p>`,'lead',3000)},lvUp?5500:2750)}
    let wdelay=0;
    if(window.ROUE&&b.open){
      const newQ=!a.open||a.open.k!==b.open.k,c0=b.cells[b.open.k],wk=b.id+'|'+b.open.k;
      if(newQ&&c0&&!b.final&&!b.round&&(SCR.mode||'auto')==='auto'&&WHEELK!==wk){
        WHEELK=wk;const all=Object.values(b.cells),dn=all.filter(x=>x.done).length;
        wdelay=ROUE.play(c0.m,[...new Set(all.map(x=>x.m))],{solo:!PROJ,left:'Question '+(dn+1)+' sur '+all.length,right:LVN[c0.d-1]+' · '+VALS[c0.d-1]*(b.open.sp==='double'?2:1)+' pts',tick:()=>{try{SNDX.tick()}catch(e){}},ding:()=>{try{SNDX.ding()}catch(e){}}});
      }else if(a.open&&a.open.k===b.open.k&&a.open.go===false&&b.open.go!==false)ROUE.stop(true);
    }
    if(b.open&&(!a.open||a.open.k!==b.open.k)&&b.open.sp){const sp=SPEC[b.open.sp];setTimeout(()=>{SND.surprise();splash(`<p class="lab">Case surprise</p><div class="sbig sm">${esc(sp.nom)} !</div><p class="sans">${esc(sp.desc)}</p>`,'surp',3400)},wdelay)}
    if(b.final&&b.final.stage==='question'&&(!a.final||a.final.stage!=='question'))SND.surprise();
    if(b.final&&!a.final){SND.roll()}
    if(b.round&&b.round.type&&(!a.round||a.round.type!==b.round.type)){SNDX.roll();const R=RND[b.round.type];setTimeout(()=>splash(`<div class="sbig sm">${R.ico}</div><p class="lab">${esc(R.nom)}</p>`,'surp',2400),150)}
    if(b.round&&b.round.stage==='fin'&&a.round&&a.round.stage!=='fin'){if(/\+/.test(b.round.msg||''))SNDX.good();else SNDX.bad()}
  }
  if(a&&!b&&SCR.fin&&SCR.fin.id===a.id){FINSEEN=a.id;endShow(SCR.fin)}
  if(b&&(!a||a.id!==b.id)&&a!==undefined){SNDX.open()}
}

/* --- écran : affichage --- */
function pTop(g){return`<div class="ptop"><div class="plogo">Le Grand <span>Défi</span>${PROJ&&!TELES&&g?'<span class="lost"><span class="ldot"></span>Admin déconnecté · code '+fmtCode(SESS)+'</span>':''}</div><div class="pinfo">${g?`${esc(g.classeNom)} <span class="tag2">${esc(lvls(g))}</span>${g.theme?` <span class="tag2">Thème : ${esc(g.theme)}</span>`:''}`:''}</div><div class="pright">${g&&g.duree?`<div class="gtimer ${gTimerCls(g)}" id="pTimer"><small>Temps restant</small><b>${gTimerTxt(g)}</b></div>`:''}<div class="pclock" id="pClock">${hhmm()}</div></div></div>`}
function rankData(){if(PROJ)return XR?{S:{label:XR.label},list:XR.list}:{S:{label:''},list:[]};const SR=seasonRank();return{S:SR.S,list:SR.list.map(r=>{const e=stu(r.id)||{};return{nom:e.nom||'?',classe:e.classe||'',p:r.p,ok:r.ok}})}}
function qrSvgS(url){try{const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';return'<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+d+'" fill="#111"/></svg>'}catch(e){return''}}
function pairHTML(){if(!SESS)return'';const url=location.origin+location.pathname.replace(/[^/]*$/,'')+'?lien='+SESS+'.'+getPair()+'&esp='+ESP();return`<div class="pair"><div class="pqr">${qrSvgS(url)}</div><b>${fmtCode(SESS)}</b></div>`}
function accueilHTML(){
  return`<div class="pacc"><div class="ptitle">Le Grand <span>Défi</span></div><p class="psub">${new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</p>
  ${TELES?`<div class="linkok"><span class="ldot on"></span>En attente du jeu…</div>`:pairHTML()}</div>`;
}
function rankBig(){
  const SR=rankData(),L=SR.list.slice(0,10);
  return`<div class="pfull"><h2 class="phead">Classement du ${esc(SR.S.label)}</h2>${L.length?`<ol class="bigrank">${L.map((r,i)=>`<li class="${i<3?'podr':''}"><span class="rk">${i+1}</span><span class="nm">${esc(r.nom)} <small>${esc(r.classe||'')}</small></span><span class="ok">${r.ok} bonne${r.ok>1?'s':''} réponse${r.ok>1?'s':''}</span><span class="pt">${r.p}</span></li>`).join('')}</ol>`:'<p class="pwait">Pas encore de points ce trimestre.</p>'}</div>`;
}
function scoresBig(g){
  const L=comps(g).sort((a,b)=>b.s-a.s),mx=Math.max(1,...L.map(x=>x.s));
  return`<div class="pfull"><h2 class="phead">Scores</h2><div class="bigscores">${L.slice(0,10).map((x,i)=>`<div class="bs"><span class="rk">${i+1}</span><span class="nm"><span class="dot" style="background:${x.col}"></span>${esc(x.nom)}</span><span class="barw"><i style="width:${Math.max(2,x.s/mx*100)}%;background:${x.col}"></i></span><span class="pt">${x.s}</span></div>`).join('')}</div></div>`;
}
function endTimes(n){const t3=1.4+Math.max(0,n-3)*.35,t2=t3+1.1,t1=t2+3;return{t3,t2,t1}}
function podiumBig(g){
  const list=comps(g).map((p,i)=>({...p,m:g.equipes?mkT(i,g):mkP(g.joueurs[i].id,g)})).sort((a,b)=>b.s-a.s),w=winner(g);
  const sc=scores(g),stars=g.equipes?Object.entries(sc.P).filter(([id,p])=>p>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,p])=>`${esc(nameOf(g,id))} <b>${p}</b>`):[];
  const nq=Object.values(g.cells||{}).filter(c=>c.done).length;
  const title=w.names.length>1?'Égalité : '+w.names.join(' et '):'Victoire : '+w.names[0];
  const sub=`${nq} question${nq>1?'s':''}${g.duree?' · '+g.duree+' min':''}${stars.length?` · Meilleurs élèves : ${stars.join(', ')}`:''}`;
  return`<div class="pfull ptop3 pfend">${FIN.html(list.map(p=>({n:p.nom,col:p.col,m:p.m,s:p.s})),{key:'c'+g.id,title:title,sub:sub})}</div>`;
}
function endShow(g){
  if(!g)return;const S=window.SNDX;
  try{S.open&&S.open()}catch(e){}
  setTimeout(()=>{try{S.roll()}catch(e){}},(FIN.TF-2.1)*1000);
  setTimeout(()=>{try{S.ding()}catch(e){}},FIN.TF*1000);
  setTimeout(()=>{try{S.applause&&S.applause()}catch(e){}},(FIN.TF+.1)*1000);
}
function finalBig(g){
  const f=g.final,cs=comps(g);
  let h=`<div class="pfull"><h2 class="phead">Manche finale</h2><p class="psub">${esc(f.m)} · question à 50 points</p>`;
  if(f.stage==='mise')h+=`<p class="pq2">Faites vos mises…</p><p class="pwait">Chaque ${g.equipes?'équipe':'joueur'} mise une partie de ses points sans connaître la question.</p><div class="bigscores">${cs.map(x=>`<div class="bs"><span class="nm"><span class="dot" style="background:${x.col}"></span>${esc(x.nom)}</span><span></span><span class="pt">${x.s}</span></div>`).join('')}</div>`;
  else h+=`${f.img?`<div class="qimg">${imgHTML(f.img)}</div>`:''}<p class="pq2">${esc(f.q)}</p><p class="pwait">Mises : ${cs.map(x=>`${esc(x.nom)} <b>${f.bets[x.key]||0}</b>`).join(' · ')}</p>${f.rev?`<div class="ans on">${esc(f.a)}${f.x?`<small><b>Explication :</b> ${esc(f.x)}</small>`:''}</div>`:''}`;
  return h+'</div>';
}
function crsOk(g){return !!(g&&window.COURSE&&!g.final&&!g.round&&g.mt!=='on'&&(g.open||nextKey(g)))}
const CRSPIP=['#5fb37c','#7fb04f','#e0a53a','#d9784a','#d1566a'];
function crsList(g){
  const sc=scores(g);
  if(g.equipes)return g.equipes.map((t,i)=>({key:'t'+i,nom:t.nom,s:sc.T[i],m:mkT(i,g),c:TCOL[i]}));
  return g.joueurs.map(j=>({key:'e'+j.id,nom:j.nom,s:sc.P[j.id]||0,m:mkP(j.id,g),c:pcol(g,j.id)}));
}
/* arrivée de la route : environ 55 % des points de la partie (2 équipes), moins quand il y a plus de concurrents */
function crsFin(g){const tot=Object.values(g.cells).reduce((a,c)=>a+VALS[c.d-1],0),nt=g.equipes?g.equipes.length:g.joueurs.length;return Math.max(50,Math.round(tot*Math.min(.55,1.1/Math.max(2,nt))/10)*10)}
function crsHud(g){
  const keys=seqKeys(g),all=keys.length,dn=keys.filter(k=>g.cells[k].done).length,cur=g.open?g.cells[g.open.k]:g.cells[nextKey(g)];
  const pips=keys.map(k=>{const c=g.cells[k];return{c:CRSPIP[Math.min(4,Math.max(0,(c.d||1)-1))],s:g.open&&g.open.k===k?2:c.done?1:0}});
  let turn='';
  if(g.equipes){const t=g.equipes[g.turn];turn=`Au tour des <b style="color:${TCOL[g.turn]}">● ${esc(t.nom)}</b>${g.rep?` · Répond : <b style="color:${pcol(g,g.rep)}">${esc(nameOf(g,g.rep))}</b>`:''}`}
  else if(g.rep)turn=`Répond : <b style="color:${pcol(g,g.rep)}">● ${esc(nameOf(g,g.rep))}</b>`;
  return{turn:turn,q:{label:`Question ${Math.min(all,dn+(g.open?1:1))} sur ${all}${cur?' · '+LVN[cur.d-1]+' · '+VALS[cur.d-1]+' pts':''}`,pips:pips}};
}
function courseSync(){
  if(!window.COURSE)return;
  const g=CUR,m=SCR.mode||'auto';
  const ok=g&&crsOk(g)&&((PROJ&&m==='auto'&&!(SCR.salle&&SCR.salle.on)&&!(!g&&SCR.masc&&SCR.masc.on))||(!PROJ&&SOLO()&&V==='jouer'));
  if(!ok){COURSE.hide();return}
  const sb=!PROJ?document.querySelector('.sbar'):null;
  COURSE.sync(crsList(g),{id:g.id,fin:crsFin(g),hud:crsHud(g),bottom:sb?Math.max(0,Math.ceil(innerHeight-sb.getBoundingClientRect().top)):0});
}
function courseBoard(){return'<div class="crsph"></div>'}
function boardBig(g,clickable){
  if(crsOk(g)&&(PROJ||SOLO()))return courseBoard(g,clickable);
  return`<div class="game"><div class="gmain">${g.equipes?`<div class="turnbar"><span>Au tour des <b><span class="dot" style="background:${TCOL[g.turn]}"></span> ${esc(g.equipes[g.turn].nom)}</b>${g.equipes[g.turn].niveau?` <span class="tag2">${esc(g.equipes[g.turn].niveau)}</span>`:''}</span>${g.rep?`<span>Répond : <span class="rep" style="--pc:${pcol(g,g.rep)}"><i class="dot" style="background:${pcol(g,g.rep)}"></i>${esc(nameOf(g,g.rep))}</span>${repTag(g)}</span>`:''}</div>`:(g.rep?`<div class="turnbar"><span>Répond : <span class="rep" style="--pc:${pcol(g,g.rep)}"><i class="dot" style="background:${pcol(g,g.rep)}"></i>${esc(nameOf(g,g.rep))}</span></span></div>`:'')}${boardHTML(g,!!clickable)}</div><aside class="gside">${scoreSide(g)}</aside></div>`;
}
function pqBg(c){return window.ROUE?`<div class="pqbg">${ROUE.bg(c.m)}</div>`:''}
let WHEELK='',FINSEEN=null;
function pqHTML(g){
  const o=g.open,c=g.cells[o.k],b=qBody(c,o,false),pts=(o.hint?VALS[c.d-1]/2:VALS[c.d-1])*(o.sp==='double'?2:1);
  const head=`<div class="row" style="justify-content:space-between"><span class="tag">${esc(c.m)} · ${LVN[c.d-1]}</span><span class="pts">${pts} points${o.sp==='double'?' (doublés)':''}</span></div>${o.who?`<p class="pwho">Répond : <b style="color:${pcol(g,o.who)}"><i class="dot" style="background:${pcol(g,o.who)}"></i>${esc(nameOf(g,o.who))}</b></p>`:''}`;
  if(o.vis===false||o.go===false||(o.empty&&!o.ack))return`<div class="pq themed">${pqBg(c)}<div class="ovin annonce" style="--mc:${MCOL[c.m]}">${head}<div class="aico">${window.ROUE&&ROUE.icon(c.m)||MICO[c.m]||''}</div><div class="acat">${esc(c.m)}</div><div class="apts">${pts} points</div>${o.sp?`<div class="spbox big">Case surprise : ${esc(SPEC[o.sp].nom)} !</div>`:''}<p class="pwait">Préparez-vous…</p></div></div>`;
  const AL=aLeft(o);
  const L=tLeft(o),ring=AL!=null?`<div class="ringw ansring"><svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="aringFill" style="stroke-dashoffset:${(326.7*(1-AL/ADUR)).toFixed(1)}"/></svg><span class="clock" id="aclock">${Math.ceil(AL)}</span><small>correction</small></div>`:o.dur?`<div class="ringw"><svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="ringFill" style="stroke-dashoffset:${(326.7*(1-L/o.dur)).toFixed(1)}"/></svg><span class="clock" id="clock">${Math.ceil(L)}</span></div>`:'';
  return`<div class="pq themed">${pqBg(c)}<div class="ovin" style="--mc:${MCOL[c.m]}">${head}${b.img}<div class="qrow"><h2 class="q" data-h="${esc(rvHTML(o.k,c.q))}">${rvHTML(o.k,c.q)}</h2>${ring}</div>${b.hint}${b.ans}${o.to?'<p class="pwait">Question suivante dans quelques secondes…</p>':''}</div></div>`;
}
function projHTML(){
  if(SCR.salle&&SCR.salle.on&&window.SALLE)return SALLE.screenHTML(SCR.salle)+`<div class="pexit"><button class="ghost" id="pFull">Plein écran</button><button class="ghost" id="pNew">Nouveau code</button><button class="ghost" id="pHome">Changer de mode</button></div>`;
  const g=CUR,m=SCR.mode||'auto';let body,top=g;
  if(!g&&SCR.masc&&SCR.masc.on&&window.SALLE_MASC)return mascScreen();
  if(m==='msg')body=`<div class="pmsg">${esc(SCR.msg||'')}</div>`;
  else if(m==='pause')body=`<div class="ppause"><div class="pbigclock" id="pBig">${hhmm()}</div><p>Pause</p></div>`;
  else if(m==='classement')body=rankBig();
  else if(m==='accueil'||(!g&&(!SCR.fin||SCR.fin.id!==FINSEEN))){body=accueilHTML();top=null}
  else if(!g)body=podiumBig(SCR.fin);
  else if(m==='scores')body=scoresBig(g);
  else if(g.final)body=finalBig(g);
  else if(g.round&&roundBig(g))body=roundBig(g);
  else body=boardBig(g);
  let h=pTop(top)+body+`<div class="pexit"><button class="ghost" id="pFull">Plein écran</button><button class="ghost" id="pNew">Nouveau code</button><button class="ghost" id="pHome">Changer de mode</button></div>`;
  if(g&&g.open&&g.cells[g.open.k]&&m==='auto'&&!g.final)h+=pqHTML(g);
  return h;
}
function soloHTML(){
  if(!CUR)return pTop(null)+podiumBig(LAST)+`<div class="sbar"><button class="pri" id="rNew">Nouvelle partie</button><button id="rHist">Voir l'historique</button><button id="sFull">Plein écran</button><button id="goHome">Changer de mode</button></div>`;
  const g=CUR,canDraw=g.equipes?g.equipes[g.turn].membres.length>0:true;
  return pTop(g)+(g.final?`<div class="pfinal">${finalHTML(g)}</div>`:g.round?`<div class="pfinal">${roundHTML(g)}</div>`:boardBig(g,true))+`<div class="sbar">${HOLD(g)?'<button class="pri" id="gHold">Suivant</button>':''}${!HOLD(g)&&crsOk(g)&&!g.open&&nextKey(g)?`<button class="pri" id="gNext" data-k="${nextKey(g)}">Question suivante</button>`:''}${!g.final&&canDraw?'<button class="blu" id="gDraw">Tirer un élève au sort</button>':''}<button id="gUndo" ${g.events.length&&!g.final?'':'disabled'}>Annuler le point</button><button id="gSon">${sonOn()?'Son : oui':'Son : non'}</button><button id="gMus">${musicOn()?'Musique : oui':'Musique : non'}</button>${g.final||g.round?'':'<button id="gRound">Manches spéciales</button><button id="gFinal">Manche finale</button>'}<button id="gEnd" class="ghost">Abandon</button><button id="sFull">Plein écran</button><button id="goHome">Changer de mode</button></div>`;
}
function projBoot(){
  document.body.classList.add('ecran');
  const lf=$('lgForm');if(lf){lf.querySelector('p.mut').innerHTML='<b style="color:var(--ink)">Écran élèves.</b> Tape ton code d\'accès, le même que sur ton téléphone. Il n\'est demandé qu\'une fois sur cet ordinateur.';lf.querySelector('button.pri').textContent='Relier cet écran'}
  const s=document.createElement('div');s.id='pStart';s.innerHTML=`<div><div class="ptitle">Le Grand <span>Défi</span></div><button class="pri">Démarrer</button><div class="instbox" hidden><button class="ghost instbtn">Installer l'application sur cet ordinateur</button><p class="small insthelp" hidden></p></div></div>`;
  document.body.appendChild(s);instRefresh();
  s.addEventListener('click',e=>{if(e.target.closest('.instbox'))return;try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()}catch(e){}beep(660,0,.12);wake();s.remove()});
  setInterval(()=>{const c=$('pClock');if(c)c.textContent=hhmm();const p=$('pBig');if(p)p.textContent=hhmm()},5000);
  let idle;document.addEventListener('mousemove',()=>{document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>document.body.classList.add('idle'),2500)});
}
let WL=null;
async function wake(){try{if('wakeLock' in navigator&&!WL&&document.visibilityState==='visible'){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(PROJ||CUR))wake()});

/* ---------- élèves : statistiques, badges, saison ---------- */
function stuDetail(sid,excl){
  const r={mat:{},games:[],asked:0,ok:0,noHint:0,defi:0,wins:0,pts:0};
  GAMES.filter(g=>g.id!==excl).slice().sort((a,b)=>a.date-b.date).forEach(g=>{
    if(!inGame(g,sid))return;
    g.events.forEach(ev=>{
      if(ev.malus&&!ev.k||ev.final)return;
      const asked=ev.k&&(ev.w===sid||(!ev.w&&ev.e===sid));
      if(asked){const m=r.mat[ev.m]=r.mat[ev.m]||{q:0,ok:0,pts:0};m.q++;r.asked++;
        if(ev.e===sid&&ev.p>0){m.ok++;m.pts+=ev.p;r.ok++;if(!ev.h)r.noHint++;if(ev.d===5)r.defi++}}
    });
    const sc=scores(g),p=sc.P[sid]||0;let rank;
    if(g.equipes){const ti=g.equipes.findIndex(t=>t.membres.includes(sid));rank=1+sc.T.filter(x=>x>sc.T[ti]).length}else rank=1+g.joueurs.filter(j=>(sc.P[j.id]||0)>p).length;
    if(rank===1)r.wins++;r.pts+=p;r.games.push({date:g.date,p,rank,id:g.id});
  });
  return r;
}
const BADGES=[
  ['premier','Premier point','Une première bonne réponse',d=>d.ok>=1],
  ['b10','Tête bien faite','10 bonnes réponses',d=>d.ok>=10],
  ['b50','Encyclopédie vivante','50 bonnes réponses',d=>d.ok>=50],
  ['defi','Défi relevé','Une bonne réponse à 50 points',d=>d.defi>=1],
  ['defi5','Maître des défis','5 bonnes réponses à 50 points',d=>d.defi>=5],
  ['sansfilet','Sans filet','10 bonnes réponses sans indice',d=>d.noHint>=10],
  ['habitue','Habitué','5 parties jouées',d=>d.games.length>=5],
  ['fidele','Fidèle','15 parties jouées',d=>d.games.length>=15],
  ['champion','Champion','Gagner une partie',d=>d.wins>=1],
  ['triple','Triple couronne','Gagner 3 parties',d=>d.wins>=3]
];
function badges(sid,excl){
  const d=stuDetail(sid,excl),out=BADGES.filter(b=>b[3](d)).map(b=>({id:b[0],nom:b[1],desc:b[2]}));
  MATS.forEach(m=>{if(d.mat[m]&&d.mat[m].ok>=10)out.push({id:'exp-'+m,nom:'Expert en '+m,desc:'10 bonnes réponses en '+m})});
  return out;
}
function season(t){const d=new Date(t),m=d.getMonth(),y=d.getFullYear();if(m>=8)return{id:y+'T1',label:'1er trimestre '+y+'-'+(y+1)};if(m<=2)return{id:(y-1)+'T2',label:'2e trimestre '+(y-1)+'-'+y};return{id:(y-1)+'T3',label:'3e trimestre '+(y-1)+'-'+y}}
function seasonRank(){
  const S=season(Date.now()),gs=GAMES.filter(g=>season(g.date).id===S.id),rows={};
  gs.forEach(g=>{const sc=scores(g);(g.eleves||[]).forEach(e=>{const r=rows[e.id]=rows[e.id]||{id:e.id,p:0,ok:0,n:0};r.n++;r.p+=sc.P[e.id]||0;g.events.forEach(ev=>{if(ev.k&&ev.e===e.id&&ev.p>0)r.ok++})})});
  return{S,list:Object.values(rows).filter(r=>stu(r.id)).sort((a,b)=>b.p-a.p||b.ok-a.ok)};
}
let SELE=null,EQ='',EF='';
function elevesHTML(){
  const cl=classesList(),vis=ST.eleves.filter(e=>match(e,EQ,EF)).map(e=>({e,s:stuStats(e.id)})).sort((a,b)=>(a.e.classe||'').localeCompare(b.e.classe||'','fr',{numeric:true})||byName(a.e,b.e));
  const SR=seasonRank();
  let h=`<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><h2>Classement du trimestre</h2><span class="mut small">${esc(SR.S.label)}</span></div>
  ${SR.list.length?`<ol class="rank">${SR.list.slice(0,10).map((r,i)=>{const e=stu(r.id);return`<li class="${i<3?'podr':''}"><span class="rk">${i+1}</span><span class="nm"><b>${esc(e.nom)}</b> <span class="mut small">${esc(e.classe||'')}</span></span><span class="mut small">${r.ok} bonne${r.ok>1?'s':''} rép.</span><b class="pt">${r.p} pts</b></li>`}).join('')}</ol>`:'<p class="mut">Pas encore de partie ce trimestre.</p>'}</div>`;
  h+=`<div class="cols"><div class="card"><div class="row" style="justify-content:space-between"><h2>Mes élèves</h2><span class="mut small">${ST.eleves.length} élève${ST.eleves.length>1?'s':''} · ${cl.length} classe${cl.length>1?'s':''}</span></div>`;
  if(ST.eleves.length){
    h+=`<div class="row" style="margin-top:12px"><input id="eQ" type="search" placeholder="Rechercher un élève" value="${esc(EQ)}"></div>
    ${cl.length>1?`<div class="row" id="eF" style="margin-top:8px"><button class="chip ${EF?'':'on'}" data-f="">Toutes</button>${cl.map(c=>`<button class="chip ${EF===c?'on':''}" data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
    <div style="overflow-x:auto;margin-top:12px"><table><thead><tr><th>Élève</th><th>Classe</th><th>Niveau</th><th class="n">Parties</th><th class="n">Points</th></tr></thead><tbody>${vis.map(x=>`<tr class="click ${x.e.id===SELE?'sel':''}" data-id="${esc(x.e.id)}"><td><b>${esc(x.e.nom)}</b></td><td>${esc(x.e.classe||'—')}</td><td>${esc(x.e.niveau)}</td><td class="n">${x.s.parties}</td><td class="n">${x.s.perso}</td></tr>`).join('')}</tbody></table></div>${vis.length?'':'<p class="mut small">Aucun élève ne correspond.</p>'}<p class="small mut">Touche un élève pour ouvrir sa fiche.</p>`;
  }else h+=`<div class="empty" style="margin-top:12px">Pas encore d'élèves. Ajoute-les avec le formulaire.</div>`;
  h+=`<h3 style="margin-top:20px">Ajouter des élèves</h3><div class="row" style="margin-top:8px"><input id="neCl" placeholder="Classe (ex. 5E)" maxlength="12" list="dlCl2" style="flex:1 1 120px;width:auto">${lvlSelect('neNiv','','5e','Niveau')}</div><datalist id="dlCl2">${cl.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  <label class="f" for="neList">Un nom par ligne (tu peux coller une liste)</label><textarea id="neList" placeholder="Prénom Nom"></textarea><div class="row" style="margin-top:8px"><button class="pri" id="neGo">Ajouter</button><span class="small mut" id="neMsg"></span></div>
  </div><div class="card" id="fiche">${stuHTML()}</div></div>`;
  return h;
}
function matTable(d){
  return MATS.map(m=>{const x=d.mat[m]||{q:0,ok:0,pts:0},pc=x.q?Math.round(x.ok/x.q*100):null;return`<div class="mbar"><span>${m}</span><i style="width:${pc??0}%;${pc==null?'background:var(--line);width:2px':pc<40?'background:var(--bad)':pc<70?'background:#d98a2b':''}"></i><span class="n">${pc==null?'—':pc+' %'}</span></div>`}).join('');
}
function sparkline(games){
  if(games.length<2)return'';
  const W=320,H=70,mx=Math.max(10,...games.map(g=>g.p)),st=W/(games.length-1);
  const pts=games.map((g,i)=>`${(i*st).toFixed(1)},${(H-6-(g.p/mx)*(H-14)).toFixed(1)}`).join(' ');
  return`<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Points par partie"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>${games.map((g,i)=>`<circle cx="${(i*st).toFixed(1)}" cy="${(H-6-(g.p/mx)*(H-14)).toFixed(1)}" r="3" fill="var(--acc)"/>`).join('')}</svg>`;
}
function forces(d){
  const L=MATS.map(m=>({m,x:d.mat[m]})).filter(o=>o.x&&o.x.q>=2).map(o=>({m:o.m,pc:o.x.ok/o.x.q}));
  L.sort((a,b)=>b.pc-a.pc);
  return{fort:L.filter(o=>o.pc>=.6).slice(0,2).map(o=>o.m),faible:L.filter(o=>o.pc<.5).slice(-2).reverse().map(o=>o.m)};
}
function stuHTML(){
  const e=stu(SELE);
  if(!e)return'<h2>Fiche élève</h2><p class="mut">Touche un élève dans la liste pour voir ses points, ses matières fortes, ses badges et imprimer son bilan.</p>';
  const d=stuDetail(e.id),bd=badges(e.id),F=forces(d);
  const vu=seenData().stu[e.id]||{};let tq=0,nv=0;MATS.forEach(m=>{if(m==='Maths')return;for(let t=1;t<=5;t++)pool(e.niveau,m,t).forEach(q=>{tq++;if(!vu[q.qid])nv++})});
  return `<div class="row" style="justify-content:space-between"><div class="row" style="gap:12px;flex-wrap:nowrap">${mkM(mkP(e.id),68,d.pts>0?'joie':'pense')}<h2>${esc(e.nom)}</h2></div><span class="tag2">${esc(e.classe||'Sans classe')} · ${esc(e.niveau)}</span></div>
  <div class="tiles"><div class="tile"><span class="big">${d.games.length}</span><br><span class="small mut">parties</span></div><div class="tile"><span class="big">${d.pts}</span><br><span class="small mut">points perso</span></div><div class="tile"><span class="big">${d.asked?Math.round(d.ok/d.asked*100)+' %':'—'}</span><br><span class="small mut">de bonnes réponses (${d.ok}/${d.asked})</span></div><div class="tile"><span class="big">${nv}</span><br><span class="small mut">questions de ${esc(e.niveau)} encore jamais posées</span></div></div>
  <div class="row"><button class="pri" id="bilanGo">Bilan à imprimer</button></div>
  <h3 style="margin-top:16px">Badges</h3>${bd.length?`<div class="badges">${bd.map(b=>`<span class="badge on" title="${esc(b.desc)}">${esc(b.nom)}</span>`).join('')}</div>`:'<p class="mut small">Pas encore de badge : le premier arrive dès la première bonne réponse.</p>'}
  <h3 style="margin-top:16px">Réussite par matière</h3>${matTable(d)}
  ${F.fort.length||F.faible.length?`<p class="small" style="margin-top:8px">${F.fort.length?`Points forts : <b>${F.fort.map(esc).join(', ')}</b>. `:''}${F.faible.length?`À retravailler : <b>${F.faible.map(esc).join(', ')}</b>.`:''}</p>`:''}
  ${d.games.length>1?`<h3 style="margin-top:16px">Points par partie</h3>${sparkline(d.games)}`:''}
  <h3 style="margin-top:18px">Modifier</h3>
  <label class="f" for="seNom">Nom</label><input id="seNom" value="${esc(e.nom)}" maxlength="40">
  <div class="row" style="margin-top:10px"><div style="flex:1 1 120px"><label class="f" for="seCl" style="margin-top:0">Classe</label><input id="seCl" value="${esc(e.classe||'')}" maxlength="12"></div><div><label class="f" for="seLvl" style="margin-top:0">Programme</label>${lvlSelect('seLvl','',e.niveau,'Programme')}</div></div>
  <div class="row" style="margin-top:12px"><button class="pri" id="seSave">Enregistrer</button><button class="ghost" id="seDel">Supprimer l'élève</button></div>`;
}
function bilanText(e,d,bd,F){
  return`Bilan Le Grand Défi — ${e.nom} (${e.classe||'sans classe'}, programme ${e.niveau})
Parties jouées : ${d.games.length} · Points : ${d.pts} · Bonnes réponses : ${d.ok} sur ${d.asked}${d.asked?' ('+Math.round(d.ok/d.asked*100)+' %)':''}
${MATS.map(m=>{const x=d.mat[m];return x&&x.q?`- ${m} : ${x.ok}/${x.q} (${Math.round(x.ok/x.q*100)} %)`:null}).filter(Boolean).join('\n')}
${F.fort.length?'Points forts : '+F.fort.join(', ')+'\n':''}${F.faible.length?'À retravailler : '+F.faible.join(', ')+'\n':''}Badges : ${bd.length?bd.map(b=>b.nom).join(', '):'aucun pour l\'instant'}`;
}
function bilanHTML(){
  const e=stu(SELE);if(!e){V='eleves';return elevesHTML()}
  const d=stuDetail(e.id),bd=badges(e.id),F=forces(d);
  return`<div class="row noprint" style="margin-bottom:14px"><button id="bBack">Retour à la fiche</button><button class="pri" id="bPrint">Imprimer ou enregistrer en PDF</button><button id="bCopy">Copier le texte</button><span class="small mut" id="bMsg"></span></div>
  <div class="card bilan"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><p class="mut small" style="margin:0">Bilan Le Grand Défi · ${new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</p><h1 style="font-size:28px;margin:4px 0">${esc(e.nom)}</h1><p class="mut" style="margin:0">${esc(e.classe||'Sans classe')} · programme de ${esc(e.niveau)}</p></div></div>
  <div class="tiles"><div class="tile"><span class="big">${d.games.length}</span><br><span class="small mut">parties</span></div><div class="tile"><span class="big">${d.pts}</span><br><span class="small mut">points perso</span></div><div class="tile"><span class="big">${d.asked?Math.round(d.ok/d.asked*100)+' %':'—'}</span><br><span class="small mut">de bonnes réponses</span></div><div class="tile"><span class="big">${d.defi}</span><br><span class="small mut">défis à 50 points réussis</span></div></div>
  <h3>Réussite par matière</h3>${matTable(d)}
  <p>${F.fort.length?`<b>Points forts :</b> ${F.fort.map(esc).join(', ')}. `:''}${F.faible.length?`<b>À retravailler :</b> ${F.faible.map(esc).join(', ')}.`:''}${!F.fort.length&&!F.faible.length?'Pas encore assez de réponses pour dégager des points forts ou faibles.':''}</p>
  ${d.games.length>1?`<h3>Progression (points par partie)</h3>${sparkline(d.games)}`:''}
  <h3>Badges obtenus</h3>${bd.length?`<div class="badges">${bd.map(b=>`<span class="badge on">${esc(b.nom)} <span class="small">· ${esc(b.desc)}</span></span>`).join('')}</div>`:'<p class="mut">Aucun badge pour l\'instant.</p>'}</div>`;
}
function bindEleves(b){
  if(b.closest('#eF')){EF=b.dataset.f;render();return}
  if(b.id==='neGo'){const names=$('neList').value.split(/\n|;/).map(s=>s.trim()).filter(Boolean);if(!names.length){$('neMsg').textContent='Écris au moins un nom.';return}const cl=$('neCl').value,nv=document.querySelector('.neNiv').value;names.forEach(n=>addStudent(n,cl,nv));saveStore();render();$('neMsg').textContent=names.length+' élève'+(names.length>1?'s':'')+' ajouté'+(names.length>1?'s':'')+'.';return}
  if(b.closest('tr.click')){SELE=b.closest('tr.click').dataset.id;render();if(innerWidth<760){const f=$('fiche');f&&f.scrollIntoView({block:'start',behavior:'smooth'})}return}
  const e=stu(SELE);
  if(b.id==='bilanGo'&&e){V='bilan';render();scrollTo(0,0)}
  else if(b.id==='seSave'&&e){e.nom=$('seNom').value.trim()||e.nom;e.classe=$('seCl').value.trim().toUpperCase().slice(0,12);e.niveau=document.querySelector('.seLvl').value;saveStore();render()}
  else if(b.id==='seDel'&&e)armBtn(b,'Confirmer la suppression ?',()=>{ST.eleves=ST.eleves.filter(x=>x.id!==e.id);delete SU.sel[e.id];SELE=null;saveStore();render()});
}
function bindBilan(b){
  const e=stu(SELE);
  if(b.id==='bBack'){V='eleves';render()}
  else if(b.id==='bPrint')window.print();
  else if(b.id==='bCopy'&&e){const d=stuDetail(e.id),t=bilanText(e,d,badges(e.id),forces(d));(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{$('bMsg').textContent='Texte copié.'},()=>{$('bMsg').textContent='Copie impossible sur cet appareil.'})}
}

/* ---------- historique ---------- */
let HF='';
function histoHTML(){
  const gs=GAMES.filter(g=>!HF||inGame(g,HF));
  let h=`<div class="row" style="justify-content:space-between"><h2>Historique des parties</h2><select id="hF" style="width:auto;max-width:100%"><option value="">Tous les élèves</option>${ST.eleves.slice().sort(byName).map(e=>`<option value="${esc(e.id)}" ${e.id===HF?'selected':''}>${esc(e.nom)}${e.classe?' ('+esc(e.classe)+')':''}</option>`).join('')}</select></div>`;
  if(CUR)h+=`<p class="small">Une partie est en cours (${esc(CUR.classeNom)}) : retrouve-la dans l'onglet Jouer.</p>`;
  if(!gs.length)return h+'<div class="empty" style="margin-top:14px">Aucune partie terminée pour l\'instant.</div>';
  h+='<div class="glist" style="margin-top:14px">';
  gs.forEach(g=>{
    const w=winner(g),sc=scores(g),nq=g.events.filter(e=>e.k).length;
    const list=g.equipes?g.equipes.map((t,i)=>({nom:t.nom,s:sc.T[i],m:t.membres.map(id=>nameOf(g,id)).join(', ')})):g.joueurs.map(j=>({nom:j.nom,s:sc.P[j.id]||0}));
    list.sort((a,b)=>b.s-a.s);
    h+=`<details class="game"><summary><b>${esc(g.classeNom)} · ${esc(lvls(g))}</b><span class="mut">${fdate(g.date)}</span><span>${g.equipes?g.equipes.length+' équipes':g.joueurs.length+' joueurs en solo'} · ${nq} questions · ${g.duree??'?'} min</span><span>Gagnant : <b>${w.names.map(esc).join(', ')}</b> (${w.score})</span></summary>
    <table style="margin-top:10px"><tbody>${list.map((p,i)=>`<tr><td class="n">${i+1}</td><td><b>${esc(p.nom)}</b>${p.m?`<br><span class="small mut">${esc(p.m)}</span>`:''}</td><td class="n"><b>${p.s}</b></td></tr>`).join('')}</tbody></table>
    <div class="log"><b>Déroulé</b>${g.events.map(ev=>`<div>${ev.bonus?'Points libres':esc(ev.m)+' '+VALS[ev.d-1]}${ev.n?' ('+esc(ev.n)+')':''}${ev.h?' · indice':''}${ev.bonus?'':' · '+esc(ev.q||'')} → ${ev.malus&&!ev.bonus?'<b>malus</b> ':''}${ev.t!=null?esc(g.equipes[ev.t].nom):''}${ev.e!=null?(ev.t!=null?' · ':'')+esc(nameOf(g,ev.e)):''}${ev.t==null&&ev.e==null?'personne':''} <b>${ev.p>0?'+':''}${ev.p}</b></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="ghost hDel" data-id="${esc(g.id)}">Supprimer cette partie</button></div></details>`;
  });
  return h+'</div>';
}

/* ---------- questions ---------- */
let QN='3e',QM='Maths',QE=null,QS=false;
function editForm(q){return`<div class="qedit" data-id="${esc(q.qid)}"><label class="f">Question</label><textarea class="eq" style="min-height:70px">${esc(q.q)}</textarea><label class="f">Réponse</label><input class="ea" value="${esc(q.a)}"><label class="f">Indice</label><input class="eh" value="${esc(q.h||'')}"><label class="f">Explication</label><input class="ex" value="${esc(q.x||'')}"><div class="row" style="margin-top:8px"><button class="pri qSave" data-id="${esc(q.qid)}">Enregistrer</button><button class="ghost qCancel">Annuler</button></div></div>`}
function qItem(q){
  const hid=ST.hidden&&ST.hidden[q.qid],fl=ST.flags&&ST.flags[q.qid];
  if(QE===q.qid)return editForm(q);
  return`<div class="qitem ${hid?'qhid':''}"><div>${q.t?`<span class="tag2" style="float:right;margin-left:8px">${q.t===1?'1er':q.t+'e'} trimestre</span>`:''}${q.img?`<div class="qimg sm">${imgHTML(q.img)}</div>`:''}${esc(q.q)}<small><b>Réponse :</b> ${esc(q.a)}</small>${q.h?`<small><b>Indice :</b> ${esc(q.h)}</small>`:''}${q.x?`<small><b>Explication :</b> ${esc(q.x)}</small>`:''}${fl?`<small class="flagged">Signalée : ${esc(fl.r)}</small>`:''}${ST.edits&&ST.edits[q.qid]?'<small class="mut">Modifiée par toi</small>':''}</div><div class="qact">${q.gen?'':`<button class="ghost qEdit" data-id="${esc(q.qid)}">Modifier</button>`}${hid?`<button class="ghost qShow" data-id="${esc(q.qid)}">Remettre</button>`:`<button class="ghost qHide" data-id="${esc(q.qid)}">Retirer</button>`}${q.custom?`<button class="ghost qDel" data-id="${esc(q.qid)}">Supprimer</button>`:''}</div></div>`;
}
function questionsHTML(){
  const tot=n=>MATS.reduce((s,m)=>s+((QB[n]&&QB[n][m])||[]).length,0)+ST.custom.filter(c=>c.niveau===n).length+(window.QIMG||[]).filter(x=>x.niv.includes(n)).length;
  const fl=Object.entries(ST.flags||{});
  let h=`<h2>Banque de questions</h2><p class="mut">${NIVS.map(n=>`${n} : ${tot(n)} questions`).join(' · ')}, plus des questions de maths générées à l'infini. Les questions retirées ne sont plus posées.</p>`;
  if(fl.length){
    h+=`<div class="card" style="margin-top:12px"><h3>Questions signalées (${fl.length})</h3><p class="small mut">Signalées pendant les parties. Corrige-les, retire-les du jeu ou garde-les telles quelles.</p>${fl.map(([id,f])=>{
      const q=allQ(id)||{qid:id,q:f.q,a:f.a,h:'',x:'',gen:f.gen};
      return QE===id?editForm(q):`<div class="qitem"><div><span class="tag2">${esc(f.r)}</span> <span class="small mut">${esc(f.m)} · ${esc(f.n||'')} · ${VALS[(f.d||1)-1]} pts</span><br>${esc(q.q)}<small><b>Réponse :</b> ${esc(q.a)}</small></div><div class="qact">${q.gen?'':`<button class="ghost qEdit" data-id="${esc(id)}">Corriger</button>`}<button class="ghost qHide" data-id="${esc(id)}">Retirer du jeu</button><button class="ghost qKeep" data-id="${esc(id)}">Garder</button></div></div>`}).join('')}</div>`;
  }
  h+=`<div class="row" style="margin-top:14px"><div class="seg" id="qN">${NIVS.map(n=>`<button class="${n===QN?'on':''}" data-n="${n}">${n}</button>`).join('')}</div><select id="qM" style="width:auto">${MATS.map(m=>`<option ${m===QM?'selected':''}>${m}</option>`).join('')}</select><label class="row small" style="gap:6px"><input type="checkbox" id="qS" style="width:20px;min-height:20px" ${QS?'checked':''}> Voir les questions retirées</label></div>
  <div class="cols" style="margin-top:14px"><div class="card">`;
  for(let t=1;t<=5;t++){
    let L=pool(QN,QM,t,true);if(!QS)L=L.filter(q=>!(ST.hidden&&ST.hidden[q.qid]));
    const ng=L.filter(q=>q.gen).length;if(ng)L=L.filter(q=>!q.gen).concat(L.filter(q=>q.gen).slice(0,3));
    h+=`<p class="tierh">${VALS[t-1]} points</p>${ng?'<p class="small mut">Questions de maths générées automatiquement (nombres différents à chaque fois). Exemples :</p>':''}`+L.map(qItem).join('');
  }
  h+=`</div><div class="card"><h3>Ajouter ta propre question</h3><p class="small mut">Elle s'ajoutera à la banque du niveau et de la matière choisis.</p>
  <label class="f" for="aqN">Niveau</label><select id="aqN">${NIVS.map(n=>`<option ${n===QN?'selected':''}>${n}</option>`).join('')}</select>
  <label class="f" for="aqM">Matière</label><select id="aqM">${MATS.map(m=>`<option ${m===QM?'selected':''}>${m}</option>`).join('')}</select>
  <label class="f" for="aqD">Difficulté</label><select id="aqD">${VALS.map((v,i)=>`<option value="${i+1}">${v} points</option>`).join('')}</select>
  <label class="f" for="aqQ">Question</label><textarea id="aqQ" style="min-height:80px"></textarea>
  <label class="f" for="aqA">Réponse</label><input id="aqA">
  <label class="f" for="aqH">Indice (facultatif)</label><input id="aqH">
  <label class="f" for="aqX">Explication (facultatif)</label><input id="aqX">
  <div class="row" style="margin-top:12px"><button class="pri" id="aqGo">Ajouter la question</button><span class="small mut" id="aqMsg"></span></div></div></div>`;
  return h;
}
function allQ(id){for(const n of NIVS)for(const m of MATS)for(let t=1;t<=5;t++){const q=pool(n,m,t,true).find(x=>x.qid===id);if(q)return q}return null}
function bindQuestions(b){
  if(b.closest('#qN')){QN=b.dataset.n;QE=null;render();return}
  const id=b.dataset.id;
  if(b.classList.contains('qDel')){ST.custom=ST.custom.filter(c=>c.id!==id);saveStore();render()}
  else if(b.classList.contains('qEdit')){QE=id;render()}
  else if(b.classList.contains('qCancel')){QE=null;render()}
  else if(b.classList.contains('qSave')){
    const w=b.closest('.qedit'),q=w.querySelector('.eq').value.trim(),a=w.querySelector('.ea').value.trim();
    if(!q||!a)return;
    const cu=ST.custom.find(c=>c.id===id),val={q,a,h:w.querySelector('.eh').value.trim(),x:w.querySelector('.ex').value.trim()};
    if(cu)Object.assign(cu,val);else{ST.edits=ST.edits||{};ST.edits[id]=val}
    if(ST.flags)delete ST.flags[id];QE=null;saveStore();render();
  }
  else if(b.classList.contains('qHide')){ST.hidden=ST.hidden||{};ST.hidden[id]=1;if(ST.flags)delete ST.flags[id];saveStore();render()}
  else if(b.classList.contains('qShow')){if(ST.hidden)delete ST.hidden[id];saveStore();render()}
  else if(b.classList.contains('qKeep')){if(ST.flags)delete ST.flags[id];saveStore();render()}
  else if(b.id==='aqGo'){
    const q=$('aqQ').value.trim(),a=$('aqA').value.trim();
    if(!q||!a){$('aqMsg').textContent='Il faut une question et une réponse.';return}
    ST.custom.push({id:'q'+uid8(),niveau:$('aqN').value,matiere:$('aqM').value,tier:+$('aqD').value,q,a,h:$('aqH').value.trim(),x:$('aqX').value.trim()});
    QN=$('aqN').value;QM=$('aqM').value;saveStore();render();
  }
}

/* ---------- événements globaux ---------- */
$('main').addEventListener('click',e=>{
  if(e.target.closest('#suAddBox summary')){SU.addOpen=!e.target.closest('details').open;return}
  if(PROJ){const b=e.target.closest('button');if(!b)return;if(b.id==='pExit')location.href=location.pathname;else if(b.id==='pNew'){lsSet('sess',null);lsSet('sessowner',null);location.reload()}else if(b.id==='pFull'){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}}return}
  const b=e.target.closest('button,tr.click');if(!b)return;
  if(V==='jouer'&&!CUR){bindSetup(e);return}
  if(V==='jouer'&&CUR){
    if(bindFinal(b))return;
    if(bindRound(b))return;
    if(b.id==='gMtGo')mtResume();
    else if(b.id==='gMenu'){document.body.classList.toggle('gopen')}
    else if(b.id==='gHold')clearHold();
    else if(b.id==='gNext'&&b.dataset.k)openQ(b.dataset.k);
    else if(b.id==='gFinal')armBtn(b,'Confirmer : manche finale ?',finalStart);
    else if(b.id==='gMus'){lsSet('music',!musicOn());render()}
    else if(b.id==='gSon'){if(screenOn())setScr({son:SCR.son===false});else{lsSet('son',!sonOn());if(sonOn())SND.good()}render()}
    else if(b.id==='gUndo')undo();
    else if(b.id==='gFree')openFree();
    else if(b.id==='gDraw')drawStudent();
    else if(b.id==='gEnd')armBtn(b,'Confirmer : arrêter la partie ?',finishGame);
    else if(b.id==='gEndNow')finishGame();
    else if(false)armBtn(b,'Confirmer : partie perdue ?',()=>{CUR=null;SCR.fin=null;SCR.mode='auto';lsSet('scr',SCR);saveCur();render()});
    return;
  }
  if(V==='resultat'){if(b.id==='rNew'){finClear();V='jouer';render()}else if(b.id==='rHist'){V='histo';render()}return}
  if(V==='eleves'){bindEleves(b);return}
  if(V==='bilan'){bindBilan(b);return}
  if(V==='histo'&&b.classList.contains('hDel'))armBtn(b,'Confirmer la suppression ?',()=>{delGame(b.dataset.id);render()});
  if(V==='questions')bindQuestions(b);
});
$('main').addEventListener('change',e=>{
  if(V==='jouer'&&!CUR)bindSetup(e);
  else if(e.target.id==='hF'){HF=e.target.value;render()}
  else if(e.target.id==='qM'){QM=e.target.value;QE=null;render()}
  else if(e.target.id==='qS'){QS=e.target.checked;render()}
});
$('main').addEventListener('input',e=>{if(V==='jouer'&&!CUR)bindSetup(e);else if(e.target.id==='eQ'){EQ=e.target.value;const pos=e.target.selectionStart;render();const n=$('eQ');n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}});
$('main').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='qaNom'){e.preventDefault();$('qaGo').click()}});
setInterval(()=>{const el=$('elapsed');if(el&&CUR)el.textContent=mmss((Date.now()-CUR.start)/1000);
  const g=CUR;if(!g||!g.duree)return;
  ['pTimer','gTimer'].forEach(id=>{const t=$(id);if(t){t.className='gtimer'+(id==='gTimer'?' reg ':' ')+gTimerCls(g);t.querySelector('b').textContent=gTimerTxt(g)}});
  const L=gLeft(g);TU=TU||{};
  if(L<=300&&L>299-2&&!TU[g.id+'5']){TU[g.id+'5']=1;if(PROJ||MODE!=='regie'||!screenOn())splash('<p class="lab">Attention</p><div class="sbig sm">Plus que 5 minutes</div>','lvlup',2400)}
  if(L<=0&&L>-3&&!TU[g.id]){TU[g.id]=1;if(PROJ||MODE!=='regie'||!screenOn()){try{SND.gong()}catch(e){}splash('<p class="lab">Fin du temps</p><div class="sbig sm">Temps écoulé !</div><p class="swho">Dernière question, puis on regarde les scores.</p>','lvlup',3500)}
    if(!PROJ){const b=$('gEnd');if(b){b.classList.add('pulse2');b.classList.remove('ghost');if(!b.dataset.armed)b.textContent='Terminer'}}}
},1000);
let TU=null;

/* ---------- installation de l'application ---------- */
let DP=null;
const STANDALONE=()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true}catch(e){return false}};
function instHelpTxt(){const u=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&'ontouchend' in document),android=/Android/.test(u),ff=/Firefox/.test(u),saf=/Safari/.test(u)&&!/Chrome|CriOS|Edg/.test(u);
  if(ios)return'Sur iPhone / iPad : ouvre cette page dans <b>Safari</b>, touche le bouton <b>Partager</b> (le carré avec une flèche vers le haut), puis <b>« Sur l\'écran d\'accueil »</b>.';
  if(android)return'Ouvre le menu <b>⋮</b> de Chrome (en haut à droite), puis <b>« Installer l\'application »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.';
  if(ff||saf)return'Ce navigateur ne sait pas installer l\'application. Ouvre cette page dans <b>Google Chrome</b> ou <b>Microsoft Edge</b>, puis clique sur l\'icône d\'installation à droite de la barre d\'adresse.';
  return'Clique sur l\'icône d\'installation à droite de la barre d\'adresse (un petit écran avec une flèche), ou menu <b>⋮</b> → <b>« Caster, enregistrer et partager »</b> → <b>« Installer la page »</b>.'}
function instRefresh(){document.querySelectorAll('.instbox').forEach(b=>b.hidden=STANDALONE())}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();DP=e;instRefresh()});
addEventListener('appinstalled',()=>{DP=null;document.querySelectorAll('.instbox').forEach(b=>{b.innerHTML='<p class="small"><b>Application installée.</b> Tu la trouveras avec les autres applications de cet appareil.</p>'})});
document.addEventListener('click',async e=>{const b=e.target.closest('.instbtn,#instBtn');if(!b)return;e.stopPropagation();const box=b.closest('.instbox'),help=box.querySelector('.insthelp,#instHelp');
  if(DP){DP.prompt();try{const r=await DP.userChoice;if(r.outcome==='accepted'){DP=null}}catch(x){}return}
  help.innerHTML=instHelpTxt();help.hidden=false},true);

/* ---------- démarrage ---------- */
ST=normStore(lsGet('store'));lsSet('store',ST);
if(lsGet('mode')==='ecran'){lsSet('mode','');lsSet('mode2','ecran')}
const BOOTQ=location.search;PROJ=new URLSearchParams(BOOTQ).has('ecran');MODE=PROJ?'ecran':lsGet('mode2');
if(new URLSearchParams(location.search).has('admin')){lsSet('mode2','regie');MODE='regie';history.replaceState(null,'',location.pathname)}
{const L=new URLSearchParams(location.search).get('lien');if(L&&!PROJ){try{sessionStorage.setItem('gd_lien',L)}catch(e){}lsSet('mode2','regie');MODE='regie';history.replaceState(null,'',location.pathname)}}
if(!PROJ&&MODE==='ecran')location.replace(location.pathname+'?ecran');
/* NAV : où on en était dans cet onglet. Vide à une nouvelle ouverture (→ choix du mode), rempli après un rechargement (→ on reprend). */
let NAV=null;try{NAV=JSON.parse(sessionStorage.getItem('gd_nav'))}catch(e){}
const DIRECT=/[?&](admin|lien)\b/.test(BOOTQ);
if(PROJ){lsSet('mode2','ecran');projBoot()}
else if(!DIRECT){if(NAV&&NAV.m&&!NAV.h){MODE=NAV.m}else{MODE=null;showHome(NAV&&NAV.h||'esp')}}
SNAP=lsGet('cur');
if(window.SALLE&&!PROJ){SALLE.resume();if(!SALLE.running()&&SCR.salle&&SCR.salle.on){SCR.salle={on:0};lsSet('scr',SCR)}}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});GAMES=lsGet('games')||[];CUR=lsGet('cur');
if(GAMES.map(migrate).some(Boolean))saveGames();if(migrate(CUR))lsSet('cur',CUR);instRefresh();
if(!PROJ){
  if(NAV&&!DIRECT){
    if(NAV.su)Object.assign(SU,NAV.su);
    if(NAV.v)V=NAV.v==='resultat'?'jouer':NAV.v==='bilan'?'eleves':NAV.v;
    FROMHOME=NAV.fh||0;
    if(MODE&&$('home').hidden){RES_DONE=true;render();if(CUR&&CUR.open&&V==='jouer')renderQ()}
  }
  const saveNav=()=>{try{sessionStorage.setItem('gd_nav',JSON.stringify({m:MODE,v:V,fh:FROMHOME,h:$('home').hidden?null:$('home').dataset.step||'esp',su:SU}))}catch(e){}};
  setInterval(saveNav,400);addEventListener('pagehide',saveNav);
}
render();
async function loadRemote(){
  setSync('slow');
  try{
    const [st,cu,gs]=await Promise.all([sb.from('defi_store').select('data').maybeSingle(),sb.from('defi_current').select('data').maybeSingle(),sb.from('defi_games').select('data').order('played_at',{ascending:false}).limit(2000)]);
    if(st.error||cu.error||gs.error)throw st.error||cu.error||gs.error;
    base='sb';
    if(st.data&&st.data.data){ST=normStore(st.data.data);lsSet('store',ST)}else if(ST.eleves.length||ST.custom.length)saveStore();
    const remote=(gs.data||[]).map(x=>x.data),ids=new Set(remote.map(g=>g.id));
    const localOnly=GAMES.filter(g=>!ids.has(g.id));localOnly.forEach(g=>rWrite(base+'/store/games/'+g.id,g));
    GAMES=remote.concat(localOnly).sort((a,b)=>b.date-a.date);GAMES.forEach(g=>{if(migrate(g))rWrite(base+'/store/games/'+g.id,g)});saveGames();
    let rg=cu.data?cu.data.data:undefined;
    if(rg&&rg.live===2){if(rg.scr&&!PROJ){SCR=rg.scr;lsSet('scr',SCR)}rg=rg.g}
    if(rg&&(!CUR||rg.id!==CUR.id||rg.events.length>=CUR.events.length)){CUR=rg;lsSet('cur',CUR)}else if(CUR)saveCur();else if(rg===null)lsSet('cur',null);
    setSync('ok');
  }catch(e){setSync('err')}
  if(!$('ov').classList.contains('on'))render();
}
function lgView(v){['lgForm','suForm','fgForm','mfaForm'].forEach(id=>{const e=$(id);if(e)e.hidden=id!==v})}
const REMK='grand-defi-rem';
function remGet(){try{const r=JSON.parse(localStorage.getItem(REMK)||'null');return r&&r.i&&r.p?r:null}catch(e){return null}}
function remClear(){try{localStorage.removeItem(REMK)}catch(e){}}
function remFill(){const r=remGet(),c=$('lgRem');if(!c)return;if(r){c.checked=true;const i=$('lgId'),p=$('lgCode');if(i&&(!i.value||i.value.trim().toLowerCase()===r.i))i.value=r.i;if(p&&!p.value&&i&&i.value.trim().toLowerCase()===r.i)p.value=r.p}}
function showLogin(on,msg){document.documentElement.classList.remove('lgfirst');$('login').hidden=!on;$('lgMsg').style.color='';$('lgMsg').textContent=msg||'';if(on){const i=$('lgId');if(i&&!i.value)i.value=lsGet('lastid')||'';remFill();setTimeout(()=>(i&&!i.value?i:$('lgCode')).focus(),50)}}
/* l'identifiant tapé devient l'adresse du compte : « ludo » → ludo@(domaine du compte) ; une vraie adresse e-mail est acceptée telle quelle */
async function signInPw(sb,mail,pw){let r=await sb.auth.signInWithPassword({email:mail,password:pw});if(r.error&&/Invalid login/i.test(r.error.message||'')){const m=/^([^@]+)@(.+)$/.exec(mail);if(m&&!/^grand-defi\./.test(m[2])){const r2=await sb.auth.signInWithPassword({email:m[1]+'@grand-defi.'+m[2],password:pw});if(!r2.error)return r2}}return r}
function loginEmail(id,C){id=String(id||'').trim().toLowerCase();if(!id)return'';if(id.includes('@'))return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)?id:'';if(!/^[a-z0-9._-]{2,40}$/.test(id))return'';const dom=String((C&&C.email)||'').split('@')[1]||'';return dom?id+'@'+dom:''}
  /* inactivité : après 10 min sans rien faire (clic, touche, réponse d'un téléphone), déconnexion obligatoire et retour à zéro */
  (()=>{
    if(PROJ)return;
    const LIM=Number(window.__IDLE_MS)||600000,WARN=Math.min(30000,LIM/2);let last=Date.now(),out=false;
    const box=document.createElement('div');box.id='idleBox';box.hidden=true;
    box.innerHTML='<div class="lgcard"><h2>Toujours là ?</h2><p class="mut small" style="margin:0">Déconnexion dans</p><b class="n" id="idleN"></b><button class="pri" id="idleOk" style="width:100%">Je suis là</button></div>';
    document.body.appendChild(box);
    let wr=0;const mark=()=>{const n=Date.now();if(n-wr>3000){wr=n;try{localStorage.setItem('gdefi_act',JSON.stringify(n))}catch(e){}}};
    const ping=()=>{if(out)return;last=Date.now();box.hidden=true;mark()};
    window.GD_PING=ping;
    ['pointerdown','keydown','touchstart','wheel'].forEach(t=>document.addEventListener(t,ping,true));
    document.addEventListener('mousemove',()=>{if(box.hidden){last=Date.now();mark()}},true);
    /* ferme la séance et déconnecte le compte (inactivité ou mise à jour) */
    /* utilisé par la mise à jour automatique : ne pas redémarrer pendant une partie */
    window.GD_BUSY=()=>{
      try{const T=window.SALLE_TEL&&SALLE_TEL.active()&&SALLE_TEL._state();if(T&&!/^(lobby|menu|bilan|closed)$/.test(T.ph))return true}catch(e){}
      try{if(typeof CUR!=='undefined'&&CUR&&CUR.open)return true}catch(e){}
      return false;
    };
    window.GD_BYE=async()=>{
      try{if(window.SALLE_TEL&&SALLE_TEL.stop)SALLE_TEL.stop()}catch(e){}
      try{lsSet('mode2',null);lsSet('salle',null);lsSet('salle_par',null);localStorage.removeItem('gdefi_act');sessionStorage.removeItem('gd_nav')}catch(e){}
      try{if(sb)await sb.auth.signOut()}catch(e){}
    };
    setInterval(async()=>{
      if(out||!$('login').hidden)return;
      const idle=Date.now()-last;
      if(idle>=LIM){
        out=true;box.hidden=true;
        await window.GD_BYE();
        location.href=location.pathname;
      }else if(idle>=LIM-WARN){box.hidden=false;$('idleN').textContent=Math.max(0,Math.ceil((LIM-idle)/1000))+' s'}
    },1000);
  })();
(async()=>{
  const C=window.DEFI_CONFIG||{};
  /* connexion demandée à chaque ouverture, même en local (localhost ou fichier). Seuls les tests automatiques (window.__NOAUTH) et un projet sans réglage Supabase y échappent. */
  if(window.__NOAUTH===true||!C.url||C.url==='A_REMPLIR'){setSync('local');showLogin(false);maybeResume();return}
  if(!window.supabase){if(PROJ){showLogin(false);return}showLogin(true,'Pas de connexion Internet : impossible de se connecter. Vérifie ton réseau puis recharge la page.');$('lgForm').querySelectorAll('input,button').forEach(e=>{e.disabled=true});return}
  try{localStorage.removeItem('grand-defi-auth')}catch(e){}
  /* un rechargement de la page garde la session : on reprend où on en était */
  sb=window.supabase.createClient(C.url,C.anonKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'grand-defi-auth',storage:window.sessionStorage}});
  if(PROJ){CUR=null;SCR.salle=null;showLogin(false);startProj();render();return}
  const applyLien=()=>{let L=null;try{L=sessionStorage.getItem('gd_lien');sessionStorage.removeItem('gd_lien')}catch(e){}if(!L)return;const[c,pr]=L.split('.');PAIRTOK=pr||null;MODE='regie';lsSet('mode2','regie');$('home').hidden=true;linkScreen(c)};
  const proceed=se=>{if(se.user.id===uid&&LOADED)return;uid=se.user.id;LOADED=true;lgView('lgForm');showLogin(false);try{window.SPOT&&SPOT.link&&SPOT.link()}catch(e){}loadRemote().then(()=>{try{window.SALLE_CLOUD&&SALLE_CLOUD.pull()}catch(e){}flushPend();applyLien();startLive();liveChanged();maybeResume()})};
  let LOADED=false,GATING=false;
  const gate=async se=>{
    if(!se||GATING)return;GATING=true;
    try{const r=await sb.auth.mfa.getAuthenticatorAssuranceLevel();const d=r.data||{};
      if(d.nextLevel==='aal2'&&d.currentLevel!=='aal2'){showLogin(true);$('lgForm').hidden=true;$('mfaForm').hidden=false;$('mfaMsg').textContent='';$('mfaCode').value='';setTimeout(()=>$('mfaCode').focus(),50)}
      else proceed(se);
    }catch(e){proceed(se)}finally{GATING=false}
  };
  const {data:{session}}=await sb.auth.getSession();
  if(session)gate(session);else showLogin(true);
  sb.auth.onAuthStateChange((ev,se)=>{if(ev==='SIGNED_OUT'){uid=null;LOADED=false;showLogin(true)}else if(se&&se.user&&(ev==='SIGNED_IN'||ev==='MFA_CHALLENGE_VERIFIED')&&!LOADED)setTimeout(()=>gate(se),0)});
  $('mfaForm').addEventListener('submit',async e=>{
    e.preventDefault();const code=$('mfaCode').value.replace(/\D/g,'');if(code.length!==6){$('mfaMsg').textContent='Le code fait 6 chiffres.';return}
    $('mfaMsg').textContent='Vérification…';
    const f=await sb.auth.mfa.listFactors();const t=f.data&&f.data.totp&&f.data.totp[0];if(!t){$('mfaMsg').textContent='Aucune application liée.';return}
    const r=await sb.auth.mfa.challengeAndVerify({factorId:t.id,code});
    if(r.error){$('mfaMsg').textContent='Code incorrect ou expiré. Réessaie avec le code affiché maintenant.';return}
    const {data:{session:s2}}=await sb.auth.getSession();proceed(s2);
  });
  $('mfaOut').addEventListener('click',async()=>{await sb.auth.signOut();location.reload()});

  /* ---- comptes : création, mot de passe oublié par question secrète ---- */
  const QS=['Quel était le nom de ton premier animal de compagnie ?','Dans quelle ville es-tu né(e) ?','Quel est le prénom de ta mère ?','Comment s\'appelait ta première école ?','Quel est ton plat préféré ?','Quel était ton surnom quand tu étais enfant ?','Quel est le prénom de ton meilleur ami d\'enfance ?','Quelle était la marque de ta première voiture ?','Dans quelle rue as-tu grandi ?','Quel est ton film préféré ?'];
  const qHtml='<option value="">Choisis une question…</option>'+QS.map((q,i)=>`<option value="${i+1}">${q}</option>`).join('');
  ['suQ','qSel'].forEach(id=>{$(id).innerHTML=qHtml});
  const acct=async(body,tok)=>{try{const r=await fetch(C.url+'/functions/v1/defi-compte',{method:'POST',headers:{'Content-Type':'application/json',apikey:C.anonKey,Authorization:'Bearer '+(tok||C.anonKey)},body:JSON.stringify(body)});const j=await r.json().catch(()=>null);return j||{ok:false,error:'Réponse inattendue du serveur.'}}catch(e){return{ok:false,error:'Pas de connexion Internet.'}}};
  const pwWeak=p=>p.length<10?'Le mot de passe doit faire au moins 10 caractères.':(!/[a-zA-Z]/.test(p)||!/\d/.test(p))?'Le mot de passe doit contenir des lettres et des chiffres.':(/^(.)\1+$/.test(p)||/0123|1234|2345|3456|4567|5678|6789|azerty|qwerty|password|motdepasse|grand.?defi/i.test(p))?'Ce mot de passe est trop facile à deviner.':'';
  const bad=(id,m)=>{$(id).style.color='var(--bad)';$(id).textContent=m};
  $('lgToSu').addEventListener('click',()=>{lgView('suForm');$('suMsg').textContent='';setTimeout(()=>$('suId').focus(),50)});
  $('lgToFg').addEventListener('click',()=>{lgView('fgForm');$('fgMsg').textContent='';$('fgStep2').hidden=true;$('fgGo').textContent='Continuer';$('fgId').disabled=false;$('fgId').value=$('lgId').value;setTimeout(()=>$('fgId').focus(),50)});
  $('login').addEventListener('click',e=>{if(e.target.closest('[data-back]')){lgView('lgForm');showLogin(true,'')}});
  $('suForm').addEventListener('submit',async e=>{
    e.preventDefault();const id=$('suId').value.trim().toLowerCase(),pw=$('suPw').value,qid=+$('suQ').value,ans=$('suA').value.trim();
    const inv=$('suInv').value.replace(/\D/g,'');if(!inv)return bad('suMsg','Entre le code d\'invitation.');
    if(!/^[a-z0-9._-]{2,30}$/.test(id))return bad('suMsg','Identifiant : 2 à 30 caractères, lettres, chiffres, point ou tiret (pas d\'espace).');
    const w=pwWeak(pw);if(w)return bad('suMsg',w);
    if(pw!==$('suPw2').value)return bad('suMsg','Les deux mots de passe ne sont pas identiques.');
    if(!qid)return bad('suMsg','Choisis une question secrète.');
    if(ans.replace(/[^a-z0-9À-ſ]/gi,'').length<3)return bad('suMsg','Ta réponse est trop courte.');
    const btn=e.submitter||$('suForm').querySelector('.pri');btn.disabled=true;$('suMsg').style.color='var(--mut)';$('suMsg').textContent='Création du compte…';
    const r=await acct({action:'signup',login:id,password:pw,qid,answer:ans,invite:inv});
    if(!r.ok){btn.disabled=false;return bad('suMsg',r.error||'Impossible de créer le compte pour le moment.')}
    const mail=loginEmail(id,C),l=await signInPw(sb,mail,pw);
    btn.disabled=false;
    if(l.error){lgView('lgForm');$('lgId').value=id;showLogin(true,'');$('lgMsg').style.color='var(--ok,#1a9d5b)';$('lgMsg').textContent='Compte créé. Connecte-toi avec ton mot de passe.';return}
    lsSet('lastid',id);$('suPw').value='';$('suPw2').value='';$('suA').value='';$('suInv').value='';
  });
  $('fgForm').addEventListener('submit',async e=>{
    e.preventDefault();const id=$('fgId').value.trim().toLowerCase(),btn=$('fgGo');
    if(!id)return bad('fgMsg','Entre ton identifiant.');
    if($('fgStep2').hidden){
      btn.disabled=true;$('fgMsg').style.color='var(--mut)';$('fgMsg').textContent='Recherche…';
      const r=await acct({action:'question',login:id});btn.disabled=false;
      if(!r.ok)return bad('fgMsg',r.error||'Impossible pour le moment.');
      $('fgQ').textContent=QS[(r.qid||1)-1]||QS[0];$('fgStep2').hidden=false;$('fgId').disabled=true;$('fgMsg').textContent='';btn.textContent='Changer mon mot de passe';$('fgHelp').textContent='Réponds à ta question secrète, puis choisis un nouveau mot de passe.';setTimeout(()=>$('fgA').focus(),50);return;
    }
    const pw=$('fgPw').value,a=$('fgA').value.trim();
    if(!a)return bad('fgMsg','Entre ta réponse.');
    const w=pwWeak(pw);if(w)return bad('fgMsg',w);
    if(pw!==$('fgPw2').value)return bad('fgMsg','Les deux mots de passe ne sont pas identiques.');
    btn.disabled=true;$('fgMsg').style.color='var(--mut)';$('fgMsg').textContent='Changement…';
    const r=await acct({action:'reset',login:id,answer:a,password:pw});btn.disabled=false;
    if(!r.ok)return bad('fgMsg',r.error||'Impossible pour le moment.');
    ['fgA','fgPw','fgPw2'].forEach(k=>{$(k).value=''});$('fgId').disabled=false;$('fgHelp').textContent='Entre ton identifiant : on te pose la question secrète que tu as choisie à la création du compte.';
    lgView('lgForm');$('lgId').value=id;$('lgCode').value='';showLogin(true,'');$('lgMsg').style.color='var(--ok,#1a9d5b)';$('lgMsg').textContent='Mot de passe changé. Connecte-toi avec le nouveau.';
  });
  const openQ=()=>{$('qBox').hidden=false;$('qMsg').textContent='';$('qAns').value='';$('qSel').value=''};
  $('qCancel').addEventListener('click',()=>{$('qBox').hidden=true});
  $('qForm').addEventListener('submit',async e=>{
    e.preventDefault();const qid=+$('qSel').value,ans=$('qAns').value.trim();
    if(!qid){$('qMsg').style.color='var(--bad)';$('qMsg').textContent='Choisis une question.';return}
    $('qMsg').style.color='var(--mut)';$('qMsg').textContent='Enregistrement…';
    const {data:{session:ss}}=await sb.auth.getSession();const r=await acct({action:'setq',qid,answer:ans},ss&&ss.access_token);
    if(!r.ok){$('qMsg').style.color='var(--bad)';$('qMsg').textContent=r.error||'Impossible pour le moment.';return}
    $('qBox').hidden=true;if($('secBox')&&!$('secBox').hidden)secRender();
  });
  $('lgForm').addEventListener('submit',async e=>{
    e.preventDefault();const code=$('lgCode').value;const mail=loginEmail($('lgId').value,C);if(!mail){showLogin(true,'Entre ton identifiant (lettres, chiffres, point, tiret).');return}if(code.length<6){showLogin(true,'Le mot de passe fait au moins 6 caractères.');return}
    const lk=lsGet('lock')||{n:0,t:0};if(Date.now()<lk.t){showLogin(true,'Trop d\'essais. Réessaie dans '+Math.ceil((lk.t-Date.now())/1000)+' secondes.');return}
    $('lgMsg').textContent='Vérification…';
    const r=await signInPw(sb,mail,code);
    if(r.error){if(/Invalid login/i.test(r.error.message||''))remClear();const n=lk.n+1;lsSet('lock',{n,t:n>=5?Date.now()+Math.min(600,30*2**(n-5))*1000:0});showLogin(true,/Invalid login/i.test(r.error.message)?'Identifiant ou mot de passe incorrect.'+(n>=5?' Trop d\'essais : attends un peu avant de réessayer.':''):/rate|too many/i.test(r.error.message)?'Trop d\'essais. Attends quelques minutes.':'Connexion impossible pour le moment. Vérifie ta connexion Internet.')}
    else{lsSet('lock',null);const lid=$('lgId').value.trim().toLowerCase();lsSet('lastid',lid);if($('lgRem').checked){try{localStorage.setItem(REMK,JSON.stringify({i:lid,p:code}))}catch(e){}}else remClear();$('lgCode').value=''}
  });
  const openCd=()=>{$('cdBox').hidden=false;$('cdMsg').textContent='';$('cdNew').value='';$('cdNew2').value='';$('cdNew').focus()};
  $('cdOpen').addEventListener('click',openCd);
  $('mMenu').addEventListener('click',()=>{$('cdBox').hidden=false;$('cdMsg').innerHTML='';openCd();$('cdMsg').innerHTML='<span class="row"><button type="button" class="ghost" id="mMode" style="margin-top:4px">Changer de mode</button><button type="button" class="ghost" id="mOut" style="margin-top:4px">Se déconnecter de cet appareil</button></span>'});
  $('cdCancel').addEventListener('click',()=>{$('cdBox').hidden=true});
  $('cdForm').addEventListener('click',async e=>{if(e.target.id==='mOut'){await sb.auth.signOut();location.reload()}if(e.target.id==='mProj'){location.href=location.pathname+'?ecran'}});
  $('cdForm').addEventListener('submit',async e=>{
    e.preventDefault();const a=$('cdNew').value,b=$('cdNew2').value;
    if(a.length<10){$('cdMsg').textContent='Au moins 10 caractères.';return}
    if(!/[a-zA-Z]/.test(a)||!/[0-9]/.test(a)){$('cdMsg').textContent='Mélange des lettres et des chiffres.';return}
    if(/^(.)\1+$/.test(a)||/0123|1234|2345|3456|4567|5678|6789|azerty|qwerty|password|motdepasse|grand.?defi/i.test(a)){$('cdMsg').textContent='Ce mot de passe est trop facile à deviner.';return}
    if(a!==b){$('cdMsg').textContent='Les deux mots de passe ne sont pas identiques.';return}
    const r=await sb.auth.updateUser({password:a});
    $('cdMsg').textContent=r.error?'Le mot de passe n\'a pas pu être changé : '+r.error.message:'Mot de passe changé.';
    if(!r.error)setTimeout(()=>{$('cdBox').hidden=true},1200);
  });
  $('lgOut').addEventListener('click',async()=>{await sb.auth.signOut();location.reload()});
  const secRender=async(extra)=>{
    const f=await sb.auth.mfa.listFactors(),tot=(f.data&&f.data.totp)||[],on=tot.length>0;
    $('secIn').innerHTML=`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Sécurité</h2><button class="ghost" id="secClose">Fermer</button></div>
    <div class="secrow"><div><b>Double vérification</b><p class="small mut">${on?'Activée : un code de ton application est demandé à chaque nouvelle connexion.':'Désactivée. Recommandé : même avec ton code d\'accès, personne ne peut entrer sans ton téléphone.'}</p></div><span class="secst ${on?'on':''}">${on?'Activée':'Désactivée'}</span></div>
    ${extra||(on?'<button class="ghost" id="secOff">Désactiver la double vérification</button>':'<button class="pri" id="secOn">Activer la double vérification</button>')}
    <div class="secrow"><div><b>Mot de passe</b><p class="small mut">Au moins 10 caractères, avec des lettres et des chiffres.</p></div><button id="secCode">Changer</button></div>
    <div class="secrow"><div><b>Question secrète</b><p class="small mut">Sert à retrouver l'accès si tu oublies ton mot de passe.</p></div><button id="secQ">Définir</button></div>
    <div class="secrow"><div><b>Autres appareils</b><p class="small mut">Déconnecte tous les appareils sauf celui-ci (par exemple un ordinateur oublié connecté).</p></div><button id="secOthers">Déconnecter</button></div>
    <p class="small" id="secMsg" style="min-height:1.4em"></p>`;
  };
  const openSec=()=>{$('secBox').hidden=false;$('secIn').innerHTML='<p class="mut">Chargement…</p>';secRender()};
  $('secOpen').addEventListener('click',openSec);
  $('secBox').addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='secClose'){$('secBox').hidden=true;return}
    if(b.id==='secCode'){$('secBox').hidden=true;openCd();return}
    if(b.id==='secQ'){$('secBox').hidden=true;openQ();return}
    if(b.id==='secOthers'){const r=await sb.auth.signOut({scope:'others'});$('secMsg').textContent=r.error?'Impossible pour le moment.':'Les autres appareils sont déconnectés.';return}
    if(b.id==='secOn'){
      const f=await sb.auth.mfa.listFactors();for(const x of ((f.data&&f.data.all)||[]).filter(x=>x.status!=='verified'))await sb.auth.mfa.unenroll({factorId:x.id});
      const r=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Le Grand Défi '+Date.now().toString(36)});
      if(r.error){$('secMsg').textContent='Impossible d\'activer : '+r.error.message;return}
      SEC_F=r.data.id;
      secRender(`<div class="secen"><ol class="steps"><li>Installe une application d'authentification sur ton téléphone (Google Authenticator ou Microsoft Authenticator).</li><li>Dans l'application, ajoute un compte en scannant ce QR code :</li></ol><img src="${r.data.totp.qr_code}" alt="QR code" class="secqr"><p class="small mut">Pas de scan possible ? Tape cette clé : <code>${esc(r.data.totp.secret)}</code></p><ol class="steps" start="3"><li>Tape le code à 6 chiffres affiché par l'application :</li></ol><div class="codein"><input id="secCodeIn" inputmode="numeric" maxlength="6" placeholder="000000"><button class="pri" id="secVerify">Activer</button></div></div>`);
      return;
    }
    if(b.id==='secVerify'){
      const code=$('secCodeIn').value.replace(/\D/g,'');const r=await sb.auth.mfa.challengeAndVerify({factorId:SEC_F,code});
      if(r.error){$('secMsg').textContent='Code incorrect. Tape le code affiché maintenant.';return}
      await secRender();$('secMsg').textContent='Double vérification activée.';return;
    }
    if(b.id==='secOff'){
      if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer la désactivation';b.classList.add('bad');return}
      const f=await sb.auth.mfa.listFactors();let err=null;for(const x of ((f.data&&f.data.all)||[])){const r=await sb.auth.mfa.unenroll({factorId:x.id});if(r.error)err=r.error}
      await secRender();$('secMsg').textContent=err?'Impossible : '+err.message:'Double vérification désactivée.';return;
    }
  });
  $('mMenu').addEventListener('click',()=>{setTimeout(()=>{const m=$('cdMsg');if(m&&!$('mSec'))m.insertAdjacentHTML('afterbegin','<button type="button" class="ghost" id="mSec" style="margin:4px 6px 0 0">Sécurité</button>')},0)});
  $('cdForm').addEventListener('click',e=>{if(e.target.id==='mSec'){$('cdBox').hidden=true;openSec()}});
})();

}
