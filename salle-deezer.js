/* Blind test : la liste des morceaux est choisie à la main (salle-btdata.js : année, genres, niveau de notoriété de chaque titre).
   Deezer ne sert qu'à retrouver l'extrait de 30 s et la pochette du morceau tiré : plus aucune playlist d'internaute, donc plus de hors-sujet.
   Difficulté : facile = les plus célèbres · moyen = + les très connus · difficile = tout (y compris les titres pour amateurs). */
(function(root){
'use strict';
var STY={all:'Tous les styles',top:'Tubes universels',y50:'Années 50',y60:'Années 60',y70:'Années 70',y80:'Années 80',y90:'Années 90',y00:'Années 2000',y10:'Années 2010',y20:'Années 2020',
pop:'Pop',rock:'Rock',rap:'Rap',fr:'Chanson française',elec:'Électro',rnb:'R&B / Soul',disco:'Disco / Funk',reggae:'Reggae',latino:'Latino',metal:'Metal',jazz:'Jazz',films:'Films',kids:'Dessins animés',series:'Séries TV'};
var ERA={y50:[1940,1959],y60:[1960,1969],y70:[1970,1979],y80:[1980,1989],y90:[1990,1999],y00:[2000,2009],y10:[2010,2019],y20:[2020,2029]};
var GEN={pop:'p',rock:'r',rap:'a',elec:'e',rnb:'s',disco:'d',reggae:'g',latino:'l',metal:'m',jazz:'j',films:'c',kids:'k',series:'t'};
var MIN=20;
/* les lignes « année|genres|niveau|artiste|titre » deviennent des morceaux, avec un identifiant stable */
var DATA=[],byId={};
function hash(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
(root.BTD||[]).forEach(function(l){var p=l.split('|');if(p.length!==5&&p.length!==6)return;
  var e={y:+p[0],g:p[1],l:+p[2],a:p[3],t:p[4],k:p[5]||''};e.id='dz:q'+hash(e.a+'|'+e.t);if(byId[e.id])return;e.show=cleanTitle(e.t);DATA.push(e);byId[e.id]=e});
function cleanTitle(t){return String(t).replace(/\s*[\(\[][^)\]]*[\)\]]\s*/g,' ').replace(/^[.…\s]+/,'').replace(/\s+/g,' ').trim()||String(t)}
function norm(t){return String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'')}
/* un style est « tous », « top », ou une sélection : époques et genres séparés par « , » (au choix), époques ET genres séparés par « | »
   ex. y80,y90|pop,rock = (années 80 ou 90) et (pop ou rock) ; ancien format y10|pop toujours valable */
function parse(k){k=String(k||'');if(!k||k==='all'||k==='top')return null;
  var eras=[],gens=[],ok=true;k.split(/[|,]/).forEach(function(x){if(ERA[x])eras.push(x);else if(STY[x]&&x!=='all'&&x!=='top')gens.push(x);else ok=false});
  return ok&&(eras.length||gens.length)?{e:eras,g:gens}:null}
function sty(k){k=String(k||'');if(STY[k])return STY[k];var q=parse(k);if(!q)return null;
  var G=q.g.map(function(x){return STY[x]}).join(' / '),E=q.e.map(function(x){return STY[x].replace(/^Années /,'')}).join(' / ');
  return G&&E?G+' · '+E:G||(q.e.length>1?'Années '+E:STY[q.e[0]])}
function one(e,x){if(ERA[x])return e.y>=ERA[x][0]&&e.y<=ERA[x][1];if(x==='fr')return e.g.indexOf('f')>=0&&e.g.indexOf('a')<0;return GEN[x]?e.g.indexOf(GEN[x])>=0:false}
function match(e,k){
  if(k==='all')return true;if(k==='top')return e.l<=1;
  var q=parse(k);if(!q)return false;
  return (!q.e.length||q.e.some(function(x){return one(e,x)}))&&(!q.g.length||q.g.some(function(x){return one(e,x)}))}
var cache={};
function all(k){k=sty(k)?k:'all';return cache[k]||(cache[k]=DATA.filter(function(e){return match(e,k)}))}
function count(k){return all(k).length}
function load(){return Promise.resolve()}
function ready(k){return count(k)>=MIN}
function failedNow(k){k=sty(k)?k:'all';return count(k)<MIN}
var pool=[],heard=(function(){try{var a=JSON.parse(localStorage.getItem('gd_dz_seen'))||[],o={};a.forEach(function(i){o[i]=1});return o}catch(e){return {}}})(),items={},cbn=0;
try{Object.keys(localStorage).forEach(function(k){if(/^gd_dz[1-9]?_/.test(k)&&k!=='gd_dz_seen')localStorage.removeItem(k)})}catch(e){}
function raw(path){return new Promise(function(res,rej){var n='dzcb'+(++cbn),s=document.createElement('script'),to=setTimeout(function(){end();rej(new Error('délai'))},9000);
  function end(){clearTimeout(to);try{delete root[n]}catch(e){}s.remove()}
  root[n]=function(j){end();j&&!j.error?res(j):rej(new Error('refus'))};
  s.src='https://api.deezer.com/'+path+(path.indexOf('?')<0?'?':'&')+'output=jsonp&callback='+n;s.onerror=function(){end();rej(new Error('réseau'))};document.head.appendChild(s)})}
/* Deezer limite à 50 requêtes par 5 s : on espace les appels et on réessaie si le quota est atteint */
var nextAt=0;
function dz(path,tries){tries=tries||0;return new Promise(function(res,rej){var n=Date.now(),at=Math.max(n,nextAt);nextAt=at+110;
  setTimeout(function(){raw(path).then(res,function(e){if(tries<2&&e.message==='refus')setTimeout(function(){dz(path,tries+1).then(res,rej)},2500);else rej(e)})},at-n)})}
/* mêmes morceaux, mêmes niveaux : f = les plus célèbres, m = + les très connus, d = tout. Jamais moins de 11 morceaux. */
function tracks(k,lvl){k=sty(k)?k:'all';var l=all(k);if(l.length<MIN)return null;
  var mx={f:1,m:2,d:3}[lvl]||2;if(k==='top')mx=Math.min(mx,2);
  var sel=l.filter(function(e){return e.l<=mx});
  if(sel.length<30&&mx<3&&k!=='top')sel=l.filter(function(e){return e.l<=mx+1});
  if(sel.length<12)sel=l;
  var list=sel.map(function(e){return items[e.id]||(items[e.id]={id:e.id,t:e.show,who:e.a+(e.k?' «'+e.k+'»':''),img:'',y:e.y,g:e.g})});
  var fresh=list.filter(function(x){return !heard[x.id]});
  if(fresh.length<15){list.forEach(function(x){delete heard[x.id]});try{localStorage.setItem('gd_dz_seen',JSON.stringify(Object.keys(heard)))}catch(e){}fresh=list}
  return pool=fresh}
/* mémoire des morceaux déjà joués (sur cet appareil) : jamais deux fois, tant qu'il en reste assez dans la liste */
function mark(id){if(heard[id])return;heard[id]=1;try{var a=Object.keys(heard);if(a.length>6000){a=a.slice(a.length-6000);heard={};a.forEach(function(i){heard[i]=1})}localStorage.setItem('gd_dz_seen',JSON.stringify(a))}catch(e){}}
/* on retrouve l'extrait du morceau choisi : bon artiste, bon titre, pas de reprise, de live ni de karaoké ; la meilleure popularité l'emporte */
var BAD=/live|remix|karaoke|karaok|tribute|cover|instrumental|acoustic|version|edit|mix|made famous|8-bit|lullaby|piano/i;
function pickHit(e,j){var wa=norm(e.a.split(/ & | feat\.? | x | et /i)[0]),wt=norm(e.show),best=null,bs=-1;
  (j.data||[]).forEach(function(t){if(!t.preview||t.explicit_lyrics||!t.artist)return;
    var na=norm(t.artist.name);if(!(na.indexOf(wa)>=0||wa.indexOf(na)>=0))return;
    var tt=norm(cleanTitle(t.title_short||t.title)),s=tt===wt?3:(tt.indexOf(wt)===0||wt.indexOf(tt)===0)&&Math.min(tt.length,wt.length)>=4?2:0;if(!s)return;
    var ex=(t.title_version||'')+' '+t.title;if(BAD.test(ex)&&!BAD.test(e.t))s-=2;if(t.album&&/karaoke|tribute|made famous|originally performed/i.test(t.album.title||''))s-=3;
    if(s<=0)return;var sc=s*1e7+(t.rank||0);if(sc>bs){bs=sc;best=t}});
  return best}
function fillFrom(it,h){it.u=h.preview;var al=h.album||{};it.img=al.cover_big||al.cover_medium||'';it.at=Date.now()}
function find(it){var e=byId[it.id];if(!e)return Promise.resolve();
  var q1='search?q='+encodeURIComponent('artist:"'+e.a.split(/ & | feat\.? /i)[0].replace(/"/g,'')+'" track:"'+e.show.replace(/"/g,'')+'"')+'&limit=12';
  return dz(q1).then(function(j){var h=pickHit(e,j);if(h){fillFrom(it,h);return}
    return dz('search?q='+encodeURIComponent(e.a.split(/ & | feat\.? /i)[0]+' '+e.show)+'&limit=15').then(function(j2){var h2=pickHit(e,j2);if(h2)fillFrom(it,h2)})},function(){})}
/* l'adresse d'un extrait expire : on la redemande pour les morceaux tirés */
function fresh(it){return find(it)}
/* un morceau sans extrait écoutable est remplacé avant son tour */
function swap(it,list){var used={};list.forEach(function(x){used[x.id]=1});var free=pool.filter(function(x){return !used[x.id]});if(!free.length)return false;
  var n=free[Math.floor(Math.random()*free.length)];it.id=n.id;it.t=n.t;it.who=n.who;it.y=n.y;it.img='';it.u='';items[it.id]=it;return true}
function check(it,list,n){fresh(it).then(function(){
  var bad=function(){if(n<4&&cur!==it.id&&swap(it,list))check(it,list,n+1)};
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
['pointerdown','keydown'].forEach(function(e){document.addEventListener(e,go,true)});
root.DZ={failed:failedNow,label:function(k){return sty(k)||STY.all},styles:Object.keys(STY).map(function(k){return{v:k,l:STY[k]}}),load:load,ready:ready,tracks:tracks,prepare:prepare,count:count};
})(window);
