/* Blind test : extraits de 30 s et pochettes Deezer (gratuit, sans compte). Difficulté = popularité. */
(function(root){
'use strict';
var STY={all:['Tous les styles',['top hits','tubes années 80','tubes années 90','tubes années 2000','chanson française','rock classics','disco funk']],
pop:['Pop',['pop hits']],rock:['Rock',['rock classics']],rap:['Rap',['rap français','hip hop hits']],fr:['Chanson française',['chanson française']],elec:['Électro',['electro hits']],
rnb:['R&B / Soul',['soul classics','r&b hits']],disco:['Disco / Funk',['disco funk']],reggae:['Reggae',['reggae']],latino:['Latino',['latino hits']],metal:['Metal',['metal classics']],jazz:['Jazz',['jazz classics']],films:['Films',['musiques de films']]};
var mem={},busy={},failed={},items={},cbn=0;
function dz(path){return new Promise(function(res,rej){var n='dzcb'+(++cbn),s=document.createElement('script'),to=setTimeout(function(){end();rej(new Error('délai'))},9000);
  function end(){clearTimeout(to);try{delete root[n]}catch(e){}s.remove()}
  root[n]=function(j){end();j&&!j.error?res(j):rej(new Error('refus'))};
  s.src='https://api.deezer.com/'+path+(path.indexOf('?')<0?'?':'&')+'output=jsonp&callback='+n;s.onerror=function(){end();rej(new Error('réseau'))};document.head.appendChild(s)})}
function norm(t){return String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\(.*?\)|\[.*?\]| - .*$/g,'').replace(/[^a-z0-9]/g,'')}
function clean(t){return String(t).replace(/\s*[\(\[][^)\]]*[\)\]]/g,'').replace(/\s+-\s+.*(remaster|version|edit|live|mix).*$/i,'').trim()||String(t)}
function stored(k){if(mem[k])return mem[k];try{var v=JSON.parse(localStorage.getItem('gd_dz_'+k));if(v&&Date.now()-v.at<14*864e5&&v.l.length>=30)return mem[k]=v.l}catch(e){}return null}
function load(k){k=STY[k]?k:'all';if(stored(k))return Promise.resolve();if(busy[k])return busy[k];
  var seen={},art={},out=[],qs=STY[k][1],per=Math.ceil(900/qs.length);
  var chain=Promise.resolve();
  qs.forEach(function(q){chain=chain.then(function(){var got=0;return dz('search/playlist?q='+encodeURIComponent(q)+'&limit=12').then(function(j){var p=Promise.resolve();
    (j.data||[]).forEach(function(x){p=p.then(function(){if(got>=per)return;return dz('playlist/'+x.id+'/tracks?limit=200').then(function(r){
      (r.data||[]).forEach(function(t){if(!t.preview||t.explicit_lyrics||!t.artist)return;var title=clean(t.title_short||t.title),a=norm(t.artist.name),key=norm(title)+'|'+a;
        if(seen[key]||(art[a]||0)>=4)return;seen[key]=1;art[a]=(art[a]||0)+1;got++;out.push([t.id,title,t.artist.name,t.rank||0])})},function(){})})});return p},function(){})})});
  return busy[k]=chain.then(function(){busy[k]=0;if(out.length<30){failed[k]=Date.now();return}
    out.sort(function(a,b){return b[3]-a[3]});mem[k]=out;try{localStorage.setItem('gd_dz_'+k,JSON.stringify({at:Date.now(),l:out}))}catch(e){}})}
/* prêt, ou Deezer injoignable (le jeu garde alors son ancienne source) */
function ready(k){k=STY[k]?k:'all';return !!stored(k)||(!!failed[k]&&Date.now()-failed[k]<60000)}
function tracks(k,lvl){var l=stored(STY[k]?k:'all');if(!l)return null;var c=Math.ceil(l.length/3),i={f:0,m:1,d:2}[lvl];if(i===undefined)i=1;
  return l.slice(i*c,(i+1)*c).map(function(x){var id='dz:'+x[0];return items[id]||(items[id]={id:id,t:x[1],who:x[2],img:''})})}
/* l'adresse d'un extrait expire : on la redemande pour les morceaux tirés */
function fresh(it){return dz('track/'+it.id.slice(3)).then(function(j){it.u=j.preview;var al=j.album||{};it.img=al.cover_big||al.cover_medium||'';it.at=Date.now()},function(){})}
function prepare(list){(list||[]).forEach(function(it){if(it&&it.id&&it.id.indexOf('dz:')===0)fresh(it)})}
var au=null,cur='',want=false,fade=0,vol=.6;
function ramp(){clearInterval(fade);var v=.08;au.volume=v;fade=setInterval(function(){v=Math.min(vol,v+.05);au.volume=v;if(v>=vol)clearInterval(fade)},200)}
function go(){if(want&&au&&au.src&&au.paused)au.play().catch(function(){})}
function play(id,v){var it=items[id];if(!it)return;vol=Math.min(1,Math.max(.3,(v||.4)*1.5));want=true;
  if(!au){au=new Audio();au.loop=true}
  if(cur!==id){cur=id;au.pause();au.removeAttribute('src');
    var start=function(){if(cur!==id||!it.u)return;au.src=it.u;ramp();go()};
    if(it.u&&Date.now()-it.at<6e5)start();else fresh(it).then(start)}
  else go()}
function stop(){want=false;clearInterval(fade);if(au)au.pause()}
function wrap(){var M=root.SALLE_MEL;if(!M||M.__dz)return;var orig=M.sync;M.__dz=1;
  M.sync=function(key,t,v){if(key&&String(key).indexOf('dz:')===0){if(M.key)M.stop();play(String(key).split(',')[0],v);return}stop();return orig.call(M,key,t,v)}}
wrap();
['pointerdown','keydown'].forEach(function(e){document.addEventListener(e,go,true)});
root.DZ={styles:Object.keys(STY).map(function(k){return{v:k,l:STY[k][0]}}),load:load,ready:ready,tracks:tracks,prepare:prepare};
})(window);
