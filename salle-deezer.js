/* Blind test : extraits de 30 s et pochettes Deezer (gratuit, sans compte). Difficulté = popularité. */
(function(root){
'use strict';
var STY={all:['Tous les styles',['top hits','tubes années 80','tubes années 90','tubes années 2000','hits 2010','chanson française','rock classics','disco funk','pop hits','rap hits','dance hits','soul classics','variété française']],
top:['Tubes universels',['plus grands tubes de tous les temps','greatest hits of all time','best songs ever','tubes mondiaux','hits internationaux','chansons cultes','tubes que tout le monde connait','top 100 all time','global hits','tubes incontournables','hymnes de tous les temps']],
y60:['Années 60',['tubes années 60','annees 60','hits années 60','chansons années 60','60s hits','sixties','yéyé','oldies 60s','rock années 60','soul années 60']],
y70:['Années 70',['tubes années 70','hits années 70','annees 70','chansons années 70','70s hits','seventies','disco années 70','rock années 70']],
y80:['Années 80',['tubes années 80','annees 80','hits années 80','chansons années 80','80s hits','eighties','pop années 80','rock années 80']],
y90:['Années 90',['tubes années 90','hits années 90','annees 90','chansons années 90','90s hits','nineties','dance années 90','pop années 90','rap années 90','rock années 90']],
y00:['Années 2000',['tubes années 2000','hits années 2000','annees 2000','chansons années 2000','2000s hits','pop années 2000','rap années 2000','rock années 2000']],
y10:['Années 2010',['tubes années 2010','hits années 2010','annees 2010','2010s hits','chansons années 2010','pop années 2010','rap années 2010']],
pop:['Pop',['pop hits','pop music','pop internationale','best of pop','pop française','pop classics']],
rock:['Rock',['rock classics','rock hits','best rock','rock français','hard rock classics','pop rock','rock indé']],
rap:['Rap',['rap français','hip hop hits','rap us classics','rap hits','rap old school','rap fr classiques']],
fr:['Chanson française',['chanson française','variété française','chanson française classiques','variété française tubes','chansons françaises cultes','chanson française années 80']],
elec:['Électro',['electro hits','house hits','dance hits','electro classics','techno hits','french touch']],
rnb:['R&B / Soul',['soul classics','r&b hits','r&b classics','motown','soul funk','neo soul']],
disco:['Disco / Funk',['disco funk','disco hits','funk classics','disco classics','funk hits']],
reggae:['Reggae',['reggae','reggae classics','reggae hits','ragga dancehall','reggae roots']],
latino:['Latino',['latino hits','reggaeton hits','salsa','musique latine','latin pop','bachata']],
metal:['Metal',['metal classics','heavy metal','hard rock','metal hits','rock metal','metal années 80']],
jazz:['Jazz',['jazz classics','jazz standards','jazz vocal','swing jazz','jazz hits','jazz manouche']],
films:['Films',['musiques de films','bandes originales','film soundtracks','bo films cultes','musiques de films cultes','disney','musiques de séries']]};
/* époque + genre : « y10|pop » = pop des années 2010 (playlists cherchées en croisant les deux) */
var EW={y60:['années 60','60s'],y70:['années 70','70s'],y80:['années 80','80s'],y90:['années 90','90s'],y00:['années 2000','2000s'],y10:['années 2010','2010s']};
var GW={pop:['pop'],rock:['rock'],rap:['rap','hip hop'],fr:['chanson française','variété française'],elec:['electro','dance'],rnb:['r&b','soul'],disco:['disco','funk'],reggae:['reggae'],latino:['latino','reggaeton'],metal:['metal','hard rock'],jazz:['jazz'],films:['musiques de films','bandes originales']};
var CMP={};
function sty(k){if(STY[k])return STY[k];if(CMP[k])return CMP[k];var p=String(k).split('|');if(p.length!==2||!EW[p[0]]||!GW[p[1]])return null;
  var q=[];GW[p[1]].forEach(function(g){EW[p[0]].forEach(function(e){q.push(g+' '+e);q.push('tubes '+g+' '+e)})});
  return CMP[k]=[STY[p[1]][0]+' · '+STY[p[0]][0],q]}
try{Object.keys(localStorage).forEach(function(k){if(/^gd_dz[123]?_/.test(k)&&k!=='gd_dz_seen')localStorage.removeItem(k)})}catch(e){}
var pool=[],heard=(function(){try{var a=JSON.parse(localStorage.getItem('gd_dz_seen'))||[],o={};a.forEach(function(i){o[i]=1});return o}catch(e){return {}}})(),mem={},busy={},failed={},items={},cbn=0;
function raw(path){return new Promise(function(res,rej){var n='dzcb'+(++cbn),s=document.createElement('script'),to=setTimeout(function(){end();rej(new Error('délai'))},9000);
  function end(){clearTimeout(to);try{delete root[n]}catch(e){}s.remove()}
  root[n]=function(j){end();j&&!j.error?res(j):rej(new Error('refus'))};
  s.src='https://api.deezer.com/'+path+(path.indexOf('?')<0?'?':'&')+'output=jsonp&callback='+n;s.onerror=function(){end();rej(new Error('réseau'))};document.head.appendChild(s)})}
/* Deezer limite à 50 requêtes par 5 s : on espace les appels et on réessaie si le quota est atteint */
var nextAt=0;
function dz(path,tries){tries=tries||0;return new Promise(function(res,rej){var n=Date.now(),at=Math.max(n,nextAt);nextAt=at+110;
  setTimeout(function(){raw(path).then(res,function(e){if(tries<2&&e.message==='refus')setTimeout(function(){dz(path,tries+1).then(res,rej)},2500);else rej(e)})},at-n)})}
function norm(t){return String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\(.*?\)|\[.*?\]| - .*$/g,'').replace(/[^a-z0-9]/g,'')}
function clean(t){return String(t).replace(/\s*[\(\[][^)\]]*[\)\]]/g,'').replace(/\s+-\s+.*(remaster|version|edit|live|mix).*$/i,'').trim()||String(t)}
function stored(k){if(mem[k])return mem[k];try{var v=JSON.parse(localStorage.getItem('gd_dz4_'+k));if(v&&Date.now()-v.at<365*864e5&&v.l.length>=30)return mem[k]=v.l}catch(e){}return null}
/* beaucoup de playlists par style, lues par paquets de 6 en parallèle : le plus de morceaux possible sans doublons */
function load(k){k=sty(k)?k:'all';if(stored(k))return Promise.resolve();if(busy[k])return busy[k];
  var seen={},art={},out=[],bad=0,qs=sty(k)[1],chain=Promise.resolve();
  function add(r){(r.data||[]).forEach(function(t){if(!t.preview||t.explicit_lyrics||!t.artist)return;var title=clean(t.title_short||t.title),a=norm(t.artist.name),key=norm(title)+'|'+a;
    if(seen[key]){seen[key][4]++;return}if((art[a]||0)>=5)return;art[a]=(art[a]||0)+1;seen[key]=[t.id,title,t.artist.name,t.rank||0,1];out.push(seen[key])})}
  qs.forEach(function(q){chain=chain.then(function(){return dz('search/playlist?q='+encodeURIComponent(q)+'&limit=30').then(function(j){
    var ids=(j.data||[]).filter(function(x){return x.nb_tracks>=8}).slice(0,14).map(function(x){return x.id}),p=Promise.resolve();
    for(var i=0;i<ids.length;i+=6)(function(g){p=p.then(function(){return Promise.all(g.map(function(id){return dz('playlist/'+id+'/tracks?limit=300').then(add,function(){bad++})}))})})(ids.slice(i,i+6));
    return p},function(){bad++})})});
  return busy[k]=chain.then(function(){busy[k]=0;if(out.length<30){failed[k]=Date.now();return}
    if(k==='top'){var big=out.filter(function(e){return e[4]>=2});if(big.length>=300)out=big;out.sort(function(a,b){return b[4]-a[4]||b[3]-a[3]});out=out.slice(0,1500)}else{out.sort(function(a,b){return b[3]-a[3]});out=out.slice(0,1800)}mem[k]=out;if(!bad)try{localStorage.setItem('gd_dz4_'+k,JSON.stringify({at:Date.now(),l:out}))}catch(e){}})}
/* prêt, ou Deezer injoignable (le jeu garde alors son ancienne source) */
function ready(k){k=sty(k)?k:'all';return !!stored(k)||(!!failed[k]&&Date.now()-failed[k]<60000)}
/* mémoire des morceaux déjà joués (sur cet appareil) : jamais deux fois, tant qu'il en reste assez dans la liste */
function mark(id){if(heard[id])return;heard[id]=1;try{var a=Object.keys(heard);if(a.length>6000){a=a.slice(a.length-6000);heard={};a.forEach(function(i){heard[i]=1})}localStorage.setItem('gd_dz_seen',JSON.stringify(a))}catch(e){}}
function tracks(k,lvl){var l=stored(sty(k)?k:'all');if(!l)return null;var c=Math.ceil(l.length/3),i={f:0,m:1,d:2}[lvl];if(i===undefined)i=1;
  var all=l.slice(i*c,(i+1)*c).map(function(x){var id='dz:'+x[0];return items[id]||(items[id]={id:id,t:x[1],who:x[2],img:''})});
  var fresh=all.filter(function(x){return !heard[x.id]});
  if(fresh.length<15){all.forEach(function(x){delete heard[x.id]});try{localStorage.setItem('gd_dz_seen',JSON.stringify(Object.keys(heard)))}catch(e){}fresh=all}
  return pool=fresh}
/* l'adresse d'un extrait expire : on la redemande pour les morceaux tirés */
function fresh(it){return dz('track/'+it.id.slice(3)).then(function(j){it.u=j.preview;var al=j.album||{};it.img=al.cover_big||al.cover_medium||'';it.at=Date.now()},function(){})}
/* un morceau sans extrait écoutable est remplacé avant son tour */
function swap(it,list){var used={};list.forEach(function(x){used[x.id]=1});var free=pool.filter(function(x){return !used[x.id]});if(!free.length)return false;
  var n=free[Math.floor(Math.random()*free.length)];it.id=n.id;it.t=n.t;it.who=n.who;it.img='';it.u='';items[it.id]=it;return true}
function check(it,list,n){fresh(it).then(function(){
  var bad=function(){if(n<3&&cur!==it.id&&swap(it,list))check(it,list,n+1)};
  if(!it.u)return bad();var p=new Audio();p.preload='auto';p.onerror=bad;p.src=it.u})}
function prepare(list){(list||[]).forEach(function(it){if(it&&it.id&&it.id.indexOf('dz:')===0)check(it,list,0)})}
var au=null,cur='',want=false,fade=0,vol=.6,seen=0,last=-1,stuck=0,tries=0,why='';
function msg(t){var d=document.getElementById('dzMsg');if(!t){if(d)d.remove();return}
  if(!d){d=document.createElement('div');d.id='dzMsg';d.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:100000;background:#fff;color:#1f3a5f;font:700 18px sans-serif;padding:10px 18px;border-radius:12px;max-width:92vw;text-align:center';document.body.appendChild(d)}d.textContent=t}
function ramp(){clearInterval(fade);var v=.08;au.volume=v;fade=setInterval(function(){v=Math.min(vol,v+.05);au.volume=v;if(v>=vol)clearInterval(fade)},200)}
function go(){if(want&&au&&au.getAttribute('src')&&au.paused)au.play().then(function(){why=''},function(e){why=e&&e.name||'erreur'})}
function start(it){if(cur!==it.id||!it.u)return;au.src=it.u;ramp();go()}
/* appelée en continu pendant la question : si le son n'avance pas, on redemande l'extrait */
function watch(it){var now=Date.now();if(now-seen<1000)return;seen=now;
  if(!au.paused&&au.currentTime!==last){last=au.currentTime;stuck=0;tries=0;msg('');return}
  if(why==='NotAllowedError'){msg('Son bloqué par le navigateur : clique une fois sur l\'écran');go();return}
  if(++stuck<4&&!au.error){go();return}
  stuck=0;if(tries++<2){au.removeAttribute('src');fresh(it).then(function(){start(it)})}
  else msg('Extrait illisible ('+(au.error?'code '+au.error.code:why||(it.u?'chargement bloqué':'pas d\'extrait'))+')')}
function play(id,v){var it=items[id]||(items[id]={id:id,t:'',who:'',img:''});mark(id);vol=Math.min(1,Math.max(.3,(v||.4)*1.5));want=true;
  if(!au){au=new Audio();au.loop=true}
  if(cur!==id){cur=id;au.pause();au.removeAttribute('src');stuck=tries=0;last=-1;why='';msg('');seen=Date.now();
    if(it.u&&Date.now()-it.at<6e5)start(it);else fresh(it).then(function(){start(it)})}
  else watch(it)}
function stop(){want=false;clearInterval(fade);msg('');if(au)au.pause()}
function wrap(){var M=root.SALLE_MEL;if(!M||M.__dz)return;var orig=M.sync;M.__dz=1;
  M.sync=function(key,t,v){if(key&&String(key).indexOf('dz:')===0){if(M.key)M.stop();play(String(key).split(',')[0],v);return}stop();return orig.call(M,key,t,v)}}
wrap();
setTimeout(function(){var s='all';try{s=JSON.parse(localStorage.getItem('gd_tel_cfg_4')||'{}').st||'all'}catch(e){}load(s);if(s!=='all')load('all')},3000);
['pointerdown','keydown'].forEach(function(e){document.addEventListener(e,go,true)});
function failedNow(k){k=sty(k)?k:'all';return !stored(k)&&!!failed[k]&&Date.now()-failed[k]<60000}
root.DZ={failed:failedNow,label:function(k){return (sty(k)||STY.all)[0]},styles:Object.keys(STY).map(function(k){return{v:k,l:STY[k][0]}}),load:load,ready:ready,tracks:tracks,prepare:prepare};
})(window);
