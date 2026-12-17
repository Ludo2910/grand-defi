/* Le Grand Défi — animations de points sur l'écran de jeu (course, escalade, circuit) */
(function(){
const W=1280,H=720;
const CSS=`#crs{position:fixed;left:0;right:0;top:0;bottom:0;z-index:0;overflow:hidden;pointer-events:none;display:none}
#crs .stg{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;overflow:hidden}
#crs .stg>*{position:absolute}
#crs .L{left:0;width:1280px;background-repeat:repeat-x}
#crs .crc{border-radius:14px;background:rgba(10,18,42,.84);box-shadow:0 6px 14px rgba(5,10,30,.4);overflow:hidden;transform-origin:50% 50%}
#crs .crc .b{position:absolute;left:0;top:0;bottom:0;width:10px}
#crs .crc .n{position:absolute;left:24px;right:10px;top:9px;font-weight:700;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#crs .crc .s{position:absolute;left:24px;bottom:3px;font-weight:800;color:#fff;line-height:1}
#crs .crc .l{position:absolute;right:12px;bottom:10px;font-size:16px;font-weight:700;color:#cfd8f0;opacity:.85}
#crs .plus{font-weight:900;white-space:nowrap;text-shadow:0 3px 0 rgba(10,16,40,.55),0 0 14px rgba(10,16,40,.35)}
#crs .dot{border-radius:50%;background:#f1e3c2}
#crs .cf{width:12px;height:7px;border-radius:2px}
#crs .pl{text-align:center}
#crs .hud{left:0;right:0;top:86px;text-align:center;z-index:90;font-family:Inter,system-ui,sans-serif;color:#f4f1ea}
#crs .hud>div{display:inline-block;padding:7px 22px;border-radius:14px;background:rgba(8,14,32,.62)}
#crs .hud .t{font-size:21px;font-weight:600;margin-bottom:6px}
#crs .hud .t b{font-weight:800}
#crs .hud .q{font-size:17px;font-weight:700;margin-bottom:5px}
#crs .hud .p{height:12px;line-height:12px;white-space:nowrap}
#crs .hud .p i{display:inline-block;vertical-align:middle;height:9px;border-radius:5px;margin:0 2px}
.splash.cr{inset:auto;left:0;right:0;top:9vh;bottom:auto;background:linear-gradient(rgba(8,10,16,.82),rgba(8,10,16,.66));padding:1.4vh 3vw;border-radius:0 0 22px 22px}
.splash.cr .spin{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 2.4vw}
.splash.cr .lab{font-size:clamp(18px,2.6vh,34px)}
.splash.cr .sbig,.splash.cr .sbig.sm{font-size:clamp(44px,9vh,110px)}
.splash.cr .swho{font-size:clamp(20px,3.6vh,46px);margin:0}
.splash.cr .sans{font-size:clamp(16px,2.8vh,34px);margin:0}`;
let host=null,stg=null,hudEl=null,teams=[],th=null,sig='',gid='',bottom=0,raf=0,on=false;
let cover=0,coverTm=[];
let prev=null,lead=-1,crownFl=null,crownEl=null,pool=null,EV=[],CH=[],OV=[],hudHtml='';
const now=()=>performance.now();
function ensure(){
  if(host)return;
  const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  host=document.createElement('div');host.id='crs';stg=document.createElement('div');stg.className='stg';host.appendChild(stg);document.body.appendChild(host);
  addEventListener('resize',fit);
}
function fit(){
  if(!host)return;const w=host.clientWidth,h=host.clientHeight,k=Math.min(w/W,h/H);
  stg.style.transform='translate('+((w-W*k)/2)+'px,'+((h-H*k)/2)+'px) scale('+k+')';
}
function el(css,html,cls){const d=document.createElement('div');d.style.cssText=css||'';if(html)d.innerHTML=html;if(cls)d.className=cls;stg.appendChild(d);return d}
function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function uri(svg){return 'url("data:image/svg+xml;utf8,'+encodeURIComponent(svg)+'")'}
function ease(x){x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3)}
function layer(top,h,svg,z){const d=el('top:'+top+'px;height:'+h+'px;background-image:'+uri(svg)+';background-size:'+W+'px '+h+'px'+(z?';z-index:'+z:''),'','L');return d}
function pine(x,y,h,c1,c2){const w=h*.42;let s='<rect x="'+(x-2)+'" y="'+(y-h*.12)+'" width="4" height="'+h*.12+'" fill="#3a2d26"/>';
  for(let i=0;i<3;i++){const ty=y-h*.1-i*h*.27,tw=w*(1-i*.24);s+='<polygon points="'+x+','+(ty-h*.42)+' '+(x-tw)+','+ty+' '+(x+tw)+','+ty+'" fill="'+c1+'"/><polygon points="'+x+','+(ty-h*.42)+' '+(x+tw)+','+ty+' '+(x+tw*.15)+','+ty+'" fill="'+c2+'" opacity=".55"/>'}return s}
function ridge(h,base,a,col1,col2){let p='M0 '+h;for(let x=0;x<=W;x+=8){let y=base;a.forEach(function(q){y+=q[0]*Math.sin(2*Math.PI*q[1]*x/W+q[2])});p+=' L'+x+' '+y.toFixed(1)}p+=' L'+W+' '+h+' Z';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+h+'"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col1+'"/><stop offset="1" stop-color="'+col2+'"/></linearGradient></defs><path d="'+p+'" fill="url(#g)"/></svg>'}

/* ---------- thème 1 : la course ---------- */
const COURSE_TH={bg:'linear-gradient(#27468a 0,#5f86c4 14%,#c9b9b0 30%,#6a9d62 34%,#cdb98c 40%,#cdb98c 76%,#25503d 80%)',hud:62,
build(NT){
  const LX=900,Y0=246,AV=382,LH=Math.min(170,AV/NT),SZ=Math.min(230,LH*1.65),TH=NT*LH+14;
  const o={LX:LX,LH:LH,SZ:SZ,NT:NT,Y0:Y0,K:6,KE:6};
  el('left:0;top:0;width:1280px;height:250px;background:linear-gradient(#27468a 0,#5f86c4 45%,#c9b9b0 80%,#f2cfa6 100%)');
  el('left:880px;top:10px;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,rgba(255,236,196,.95) 0,rgba(255,226,170,.55) 14%,rgba(255,214,160,.18) 40%,rgba(255,214,160,0) 70%)');
  let cl='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="200">';const r1=rng(7);
  for(let i=0;i<6;i++){const cx=100+i*210+r1()*60,cy=40+r1()*90;for(let j=0;j<5;j++)cl+='<ellipse cx="'+(cx+j*26-50)+'" cy="'+(cy+(j%2)*8)+'" rx="'+(46+r1()*18)+'" ry="'+(16+r1()*8)+'" fill="#fff" opacity=".42"/>'}
  o.Lcl=layer(8,200,cl+'</svg>');
  o.Lfar=layer(20,200,ridge(200,70,[[34,1,.6],[24,3,1.9],[12,7,.4]],'#7388c4','#b7b3c6'));
  o.Lmid=layer(105,115,ridge(115,38,[[20,2,.2],[11,5,1.1],[5,11,.5]],'#5b8aa0','#7aa59c'));
  let tr='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="110"><path d="M0 110 L0 70 '+Array.from({length:33},function(_,i){return 'L'+(i*40)+' '+(66+5*Math.sin(i*1.3))}).join(' ')+' L1280 110Z" fill="#3b6b55"/>';const r2=rng(21);
  for(let i=0;i<19;i++){const x=34+i*66+r2()*24,h=52+r2()*34;tr+=pine(x,102,h,'#2f5d49','#1f4034')}
  o.Ltr=layer(110,110,tr+'</svg>');
  let me='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="56"><defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d9a62"/><stop offset="1" stop-color="#4a8353"/></linearGradient></defs><rect width="1280" height="56" fill="url(#m)"/>';const r3=rng(5);
  for(let i=0;i<70;i++)me+='<circle cx="'+(r3()*W).toFixed(0)+'" cy="'+(8+r3()*44).toFixed(0)+'" r="'+(1.5+r3()*1.6).toFixed(1)+'" fill="'+['#f3e9c9','#f0c4d0','#f3d77a'][i%3]+'" opacity=".85"/>';
  o.Lme=layer(190,56,me+'</svg>');
  const lc=['#c6b081','#d3be90','#c9b385','#d8c496','#cfb98b'];
  let tk='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="'+TH+'"><defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2b1f" stop-opacity=".4"/><stop offset="1" stop-color="#1a2b1f" stop-opacity="0"/></linearGradient>';
  for(let i=0;i<NT;i++)tk+='<linearGradient id="l'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+lc[i%5]+'"/><stop offset="1" stop-color="'+lc[(i+1)%5]+'"/></linearGradient>';
  tk+='</defs>';for(let i=0;i<NT;i++)tk+='<rect y="'+(i*LH)+'" width="1280" height="'+(LH+1)+'" fill="url(#l'+i+')"/>';
  tk+='<rect y="0" width="1280" height="16" fill="url(#sh)"/><rect y="2" width="1280" height="4" fill="#f4ecd8" opacity=".9"/>';
  for(let i=0;i<NT;i++)tk+='<rect y="'+((i+1)*LH-2)+'" width="1280" height="3" fill="#f4ecd8" opacity=".8"/>';
  el('left:0;top:'+Y0+'px;width:1280px;height:'+TH+'px',tk+'</svg>');
  let gr='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="'+TH+'">';const r4=rng(99);
  for(let i=0;i<320;i++)gr+='<ellipse cx="'+(r4()*640).toFixed(0)+'" cy="'+(6+r4()*(TH-12)).toFixed(0)+'" rx="'+(1+r4()*3).toFixed(1)+'" ry="'+(.8+r4()*1.4).toFixed(1)+'" fill="'+(r4()<.5?'#a88f63':'#f0e2bd')+'" opacity="'+(.22+r4()*.3).toFixed(2)+'"/>';
  o.Lgr=el('top:'+Y0+'px;width:1280px;height:'+TH+'px;background-repeat:repeat-x;background-size:640px '+TH+'px;background-image:'+uri(gr+'</svg>'));o.Lgr.style.left='0';
  o.items=[];
  for(let n=0;n<26;n++){
    const pl=el('top:'+(Y0-58)+'px;width:84px;height:62px;z-index:1','<div style="margin:0 auto;width:72px;height:40px;border-radius:7px;background:linear-gradient(#f7f0de,#e4d8ba);color:#23325c;font-weight:800;font-size:27px;line-height:40px;box-shadow:0 4px 8px rgba(10,20,20,.35)"></div><div style="margin:0 auto;width:10px;height:22px;background:linear-gradient(90deg,#8a6a45,#a8845a)"></div>','pl');
    const pa=[];for(let i=0;i<NT;i++){const t=el('top:'+(Y0+i*LH+LH/2-30)+'px;width:220px;height:60px;font-weight:900;font-size:'+Math.min(80,LH*.62)+'px;color:#fff;opacity:.5;transform:scaleY(.55);line-height:60px;letter-spacing:2px;z-index:1','','pl');pa.push(t)}
    o.items.push({pl:pl,pa:pa,v:null,n:pl.firstChild})}
  o.flags=[];for(let n=0;n<26;n++){const f=el('top:'+(Y0-98)+'px;width:60px;height:90px;z-index:0','<svg width="60" height="90" viewBox="0 0 60 90"><rect x="28" y="6" width="3" height="84" fill="#e9dfc4"/><polygon class="fl" points="31,8 58,17 31,28" fill="#e2b44a"/></svg>','pl');o.flags.push({f:f,p:f.querySelector('.fl'),v:null})}
  let fg='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="110"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d7452"/><stop offset="1" stop-color="#25503d"/></linearGradient></defs><rect width="1280" height="110" fill="url(#f)"/>';const r5=rng(3);
  for(let i=0;i<46;i++){const x=r5()*W,y=14+r5()*70;fg+='<path d="M'+x.toFixed(0)+' '+(y+14).toFixed(0)+' q-3 -12 -7 -18 M'+x.toFixed(0)+' '+(y+14).toFixed(0)+' q0 -14 0 -22 M'+x.toFixed(0)+' '+(y+14).toFixed(0)+' q3 -12 7 -18" stroke="#2f6847" stroke-width="3" fill="none" stroke-linecap="round"/>'}
  for(let i=0;i<20;i++)fg+='<circle cx="'+(r5()*W).toFixed(0)+'" cy="'+(10+r5()*80).toFixed(0)+'" r="3" fill="'+['#f3e9c9','#f0c4d0','#f3d77a'][i%3]+'"/>';
  o.Lfg=layer(Y0+TH-14,H-(Y0+TH-14),fg+'</svg>',8);o.Lfg.style.backgroundSize='1280px 110px';
  o.card=function(i){const ch=Math.min(92,LH-12);return{x:22,y:Y0+i*LH+(LH-ch)/2,w:196,h:ch}};
  o.size=SZ;o.cardLabel=false;
  return o},
frame(o,sc,t,T){
  const cam=Math.max(0,Math.max.apply(null,sc)),mn=Math.min.apply(null,sc),K=6;
  const KE=o.KE=Math.min(6,(o.LX-330)/Math.max(1,cam-mn)),wx=cam*K,LX=o.LX;
  const pos=function(l,f){l.style.backgroundPositionX=(-wx*f)+'px'};
  pos(o.Lcl,.03);pos(o.Lfar,.07);pos(o.Lmid,.16);pos(o.Ltr,.34);pos(o.Lme,.62);pos(o.Lfg,1.35);o.Lgr.style.backgroundPositionX=(-cam*KE)+'px';
  const px=function(v){return LX+(v-cam)*KE};
  const v0=Math.max(0,Math.ceil((cam-(LX+130)/KE)/50)*50);
  o.items.forEach(function(it,n){const v=v0+n*50,x=px(v),vis=x>-150&&x<1430;
    it.pl.style.display=vis?'':'none';it.pa.forEach(function(p){p.style.display=vis?'':'none'});
    if(vis){if(it.v!==v){it.v=v;it.n.textContent=v;it.pa.forEach(function(p){p.textContent=v})}it.pl.style.left=(x-42)+'px';it.pa.forEach(function(p){p.style.left=(x-110)+'px'})}});
  const f0=Math.max(-25,Math.ceil((cam-(LX+100)/KE+25)/50)*50-25);
  o.flags.forEach(function(fo,n){const v=f0+n*50,x=px(v),vis=x>-80&&x<1360;fo.f.style.display=vis?'':'none';
    if(vis){fo.f.style.left=(x-30)+'px';if(fo.v!==v){fo.v=v;fo.p.setAttribute('fill',(((v+25)/50)%2?'#e2b44a':'#cf6d6d'))}fo.p.setAttribute('points','31,8 '+(56+3*Math.sin(t/300+v))+','+(17+2*Math.sin(t/260+v))+' 31,28')}});
  return sc.map(function(v,i){const lh=o.LH;return{x:px(v),feet:o.Y0+(i+1)*lh-7,size:o.size,z:3+i*2,yaw:.85,tx:1,ty:0,lean:1}})}};

/* ---------- thème 2 : l'escalade ---------- */
const MONT_TH={bg:'#7d737c',hud:62,
build(NT){
  const o={NT:NT,Y0:315,K:7,LC:[]};for(let i=0;i<NT;i++)o.LC.push(W*(i+.5)/NT);
  const R=rng(5);
  let wall='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a8f94"/><stop offset=".55" stop-color="#7d737c"/><stop offset="1" stop-color="#5f5864"/></linearGradient></defs><rect width="1280" height="720" fill="url(#w)"/>';
  for(let i=0;i<14;i++){const y=14+i*52+R()*16;let p='M0 '+y;for(let x=0;x<=1280;x+=64)p+=' L'+x+' '+(y+Math.sin(x/90+i)*10+R()*8);p+=' L1280 '+(y+34)+' L0 '+(y+34)+'Z';wall+='<path d="'+p+'" fill="'+(i%2?'#6f6670':'#8a8088')+'" opacity=".38"/>'}
  for(let i=0;i<46;i++){const x=R()*1280,y=R()*700;wall+='<path d="M'+x+' '+y+' l'+((R()-.5)*40)+' '+(18+R()*40)+' l'+((R()-.5)*30)+' '+(12+R()*30)+'" stroke="#4a4350" stroke-width="'+(1.5+R()*2)+'" fill="none" opacity=".55" stroke-linecap="round"/>'}
  for(let i=0;i<30;i++){const x=R()*1280,y=R()*700;wall+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+(10+R()*26)+'" ry="'+(5+R()*10)+'" fill="'+(R()<.5?'#6d8a62':'#a69d8e')+'" opacity=".28"/>'}
  o.wall=el('left:0;top:0;width:1280px;height:720px;background-repeat:repeat-y;background-size:1280px 720px;background-image:'+uri(wall+'</svg>'));
  el('left:0;top:0;width:1280px;height:300px;background:linear-gradient(rgba(58,79,134,.55),rgba(58,79,134,0));z-index:1');
  o.pit=[];o.rope=[];
  o.LC.forEach(function(x,i){o.rope.push(el('left:'+(x-2)+'px;top:100px;width:4px;height:520px;background:'+(T0c(i))+';opacity:.85;border-radius:2px;z-index:3'));
    const a=[];for(let n=0;n<40;n++)a.push(el('width:12px;height:12px;margin:-6px;border-radius:50%;background:#e9e1cf;border:2px solid #4a4350;box-sizing:border-box;z-index:4;display:none;left:'+x+'px'));o.pit.push(a)});
  o.led=[];for(let n=0;n<12;n++){const l=el('left:0;top:0;width:1280px;height:16px;background:linear-gradient(#b0885a,#7d5c3a);box-shadow:0 6px 10px rgba(30,20,20,.35);border-radius:3px;z-index:3;display:none');
    const pl=[60,1220].map(function(x){return el('width:76px;height:42px;border-radius:8px;background:linear-gradient(#f7f0de,#e4d8ba);color:#23325c;font-weight:800;font-size:26px;line-height:42px;text-align:center;box-shadow:0 4px 8px rgba(10,20,20,.35);z-index:6;display:none;left:'+(x-38)+'px')});o.led.push({l:l,pl:pl,v:null})}
  o.harn=[];for(let i=0;i<NT;i++)o.harn.push(el('width:3px;background:#f4ecd8;z-index:5;display:block'));
  o.size=Math.min(118,W/NT*.62);o.cardLabel=false;
  o.card=function(i){const w=Math.min(270,W/NT-20);return{x:o.LC[i]-w/2,y:612,w:w,h:84}};
  return o},
frame(o,sc,t,T){
  const cam=Math.max(0,Math.max.apply(null,sc)),mn=Math.min.apply(null,sc),KE=Math.min(7,205/Math.max(1,cam-mn));
  const yv=function(v){return o.Y0+(cam-v)*KE};
  o.wall.style.backgroundPositionY=(cam*KE%720)+'px';
  const vmin=cam-(600-o.Y0)/KE,vmax=cam+(o.Y0-105)/KE;
  o.pit.forEach(function(a){let v=Math.max(0,Math.ceil(vmin/10)*10);a.forEach(function(d){const y=yv(v);if(v<=vmax&&y>=105&&y<=600){d.style.display='';d.style.top=y+'px'}else d.style.display='none';v+=10})});
  let lv=Math.max(0,Math.ceil(vmin/50)*50);
  o.led.forEach(function(L){const y=yv(lv),vis=lv<=vmax&&y>=105&&y<=610&&lv>0;L.l.style.display=vis?'':'none';L.pl.forEach(function(p){p.style.display=vis?'':'none'});
    if(vis){L.l.style.top=(y-8)+'px';L.pl.forEach(function(p){p.style.top=(y-52)+'px'});if(L.v!==lv){L.v=lv;L.pl.forEach(function(p){p.textContent=lv})}}lv+=50});
  return sc.map(function(v,i){const y=yv(v)+40,s=o.size,h=o.harn[i];h.style.left=(o.LC[i]-1)+'px';h.style.top=(y-s*.85-34)+'px';h.style.height='34px';
    return{x:o.LC[i],feet:y,size:s,z:6,yaw:.5,tx:0,ty:-1,lean:0}})}};
function T0c(i){return teams[i]?teams[i].c:'#fff'}

/* ---------- thème 3 : le circuit ---------- */
const CIRC_TH={bg:'#4a8456',hud:62,
build(NT){
  const o={NT:NT,CX:640,CY:372,RXo:590,RYo:192,RXi:390,RYi:90};const R=rng(9);
  el('left:0;top:0;width:1280px;height:720px;background:linear-gradient(#4a78b8 0,#a9c4e2 22%,#6aa066 23%,#4a8456 100%)');
  let cr='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="150"><defs><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7a96"/><stop offset="1" stop-color="#4b556f"/></linearGradient></defs><path d="M0 150 L0 40 L1280 40 L1280 150Z" fill="url(#tb)"/>';
  for(let r=0;r<4;r++)for(let i=0;i<110;i++)cr+='<circle cx="'+(10+i*11.6+(r%2)*5)+'" cy="'+(56+r*20)+'" r="4.5" fill="'+['#e8b4a0','#f0d28a','#9bb8e0','#c9d6a0','#d6a0c4','#f4f1ea'][Math.floor(R()*6)]+'" opacity=".85"/>';
  el('left:0;top:96px;width:1280px;height:150px;z-index:1',cr+'<rect y="136" width="1280" height="14" fill="#3b4560"/></svg>');
  const CX=o.CX,CY=o.CY;
  let tr='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><radialGradient id="tg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#d9c79d"/><stop offset="1" stop-color="#c2ab7b"/></radialGradient></defs>';
  tr+='<ellipse cx="'+CX+'" cy="'+(CY+8)+'" rx="'+(o.RXo+8)+'" ry="'+(o.RYo+8)+'" fill="#1d3a2a" opacity=".35"/><ellipse cx="'+CX+'" cy="'+CY+'" rx="'+o.RXo+'" ry="'+o.RYo+'" fill="url(#tg)"/>';
  for(let i=1;i<NT;i++){const f=i/NT;tr+='<ellipse cx="'+CX+'" cy="'+CY+'" rx="'+(o.RXi+(o.RXo-o.RXi)*f)+'" ry="'+(o.RYi+(o.RYo-o.RYi)*f)+'" fill="none" stroke="#f4ecd8" stroke-width="3" opacity=".8"/>'}
  tr+='<ellipse cx="'+CX+'" cy="'+CY+'" rx="'+o.RXi+'" ry="'+o.RYi+'" fill="#4a8456"/><ellipse cx="'+CX+'" cy="'+CY+'" rx="'+o.RXi+'" ry="'+o.RYi+'" fill="none" stroke="#f4ecd8" stroke-width="5"/><ellipse cx="'+CX+'" cy="'+CY+'" rx="'+o.RXo+'" ry="'+o.RYo+'" fill="none" stroke="#f4ecd8" stroke-width="5"/>';
  tr+='<line x1="'+CX+'" y1="'+(CY+o.RYi)+'" x2="'+CX+'" y2="'+(CY+o.RYo)+'" stroke="#fff" stroke-width="6"/>';
  for(let a=0;a<60;a++){const q=a/60*Math.PI*2;tr+='<circle cx="'+(CX+Math.cos(q)*(o.RXi-16)).toFixed(0)+'" cy="'+(CY+Math.sin(q)*(o.RYi-14)).toFixed(0)+'" r="2.2" fill="'+(a%3?'#f3e9c9':'#f0c4d0')+'" opacity=".7"/>'}
  el('left:0;top:0;width:1280px;height:720px;z-index:2',tr+'</svg>');
  o.size=1;o.cardLabel=true;
  o.card=function(i){const w=Math.min(270,(W-40)/NT-12),g=(W-NT*w)/(NT+1);return{x:g+i*(w+g),y:612,w:w,h:84}};
  return o},
frame(o,sc,t,T){
  const NT=o.NT,k=Math.min(1,4.2/NT);
  return sc.map(function(v,i){const f=(i+.5)/NT,rx=o.RXi+(o.RXo-o.RXi)*f,ry=o.RYi+(o.RYo-o.RYi)*f,th=Math.PI/2-(((v%100)+100)%100)/100*Math.PI*2;
    const x=o.CX+Math.cos(th)*rx,y=o.CY+Math.sin(th)*ry,s=(96+(y-150)/(o.CY+o.RYo-150)*70)*k,dx=Math.sin(th),dy=-Math.cos(th),n=Math.hypot(dx*rx,dy*ry)||1;
    return{x:x,feet:y,size:s,z:10+Math.round(y/10),yaw:dx>=0?.85:-.85,tx:dx*rx/n,ty:dy*ry/n,lean:0,lap:Math.floor(v/100)+1}})}};

/* ---------- thème 4 : la route (départ, arrivée fixe, dépassements) ---------- */
let FIN=150;
const ROUTE_TH={bg:'linear-gradient(#1c3a2f 0,#1f4132 100%)',hud:62,
build(NT){
  const XS=340,XF=1060,AREA_T=232,AREA_B=672,LH=Math.min(150,(AREA_B-AREA_T-30)/NT),TH=NT*LH,Y0=Math.round(AREA_T+((AREA_B-AREA_T-30)-TH)/2+10);
  const o={NT:NT,LH:LH,XS:XS,XF:XF,Y0:Y0,TH:TH,fin:0,mk:[]};
  /* bandes d'herbe en haut et en bas, route au milieu */
  el('left:0;top:0;width:1280px;height:720px;background:linear-gradient(#1b382d,#23483a 60%,#1b382d)');
  const R=rng(11);let tf='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">';
  for(let i=0;i<90;i++){const x=R()*1280,y=R()<.5?(110+R()*(Y0-130)):(Y0+TH+16+R()*Math.max(6,720-(Y0+TH)-30));tf+='<ellipse cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" rx="'+(3+R()*7).toFixed(1)+'" ry="'+(1+R()*2.5).toFixed(1)+'" fill="#2d5a47" opacity=".6"/>'}
  el('left:0;top:0;width:1280px;height:720px;z-index:0',tf+'</svg>');
  /* route */
  let rd='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="'+(TH+16)+'"><rect y="8" width="1280" height="'+TH+'" fill="#2a3550"/><rect y="8" width="1280" height="'+TH+'" fill="#000" opacity=".06"/>';
  rd+='<rect y="2" width="1280" height="7" fill="#e9e4d3" opacity=".9"/><rect y="'+(TH+7)+'" width="1280" height="7" fill="#e9e4d3" opacity=".9"/>';
  for(let i=1;i<NT;i++)rd+='<line x1="0" x2="1280" y1="'+(8+i*LH)+'" y2="'+(8+i*LH)+'" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-dasharray="26 22"/>';
  /* ligne de départ */
  rd+='<rect x="'+(XS-62)+'" y="8" width="7" height="'+TH+'" fill="#fff" opacity=".92"/>';
  /* ligne d'arrivée en damier */
  const cs=Math.max(8,Math.min(18,TH/10)),cols=2;let n=Math.ceil(TH/cs);
  for(let r=0;r<n;r++)for(let c=0;c<cols;c++){const y=8+r*cs,h=Math.min(cs,TH-r*cs);if(h>0)rd+='<rect x="'+(XF+c*cs)+'" y="'+y+'" width="'+cs+'" height="'+h+'" fill="'+((r+c)%2?'#111':'#fff')+'"/>'}
  o.roadEl=el('left:0;top:'+(Y0-8)+'px;width:1280px;height:'+(TH+16)+'px;z-index:1',rd+'</svg>');
  /* bannières */
  el('left:'+(XS-130)+'px;top:'+(Y0-40)+'px;width:140px;z-index:2;color:#e6efe9;font:800 17px Inter,system-ui,sans-serif;letter-spacing:.16em;text-align:center;opacity:.85','DÉPART');
  el('left:'+(XF-60)+'px;top:'+(Y0-46)+'px;width:140px;z-index:2;color:#fff;font:800 20px Inter,system-ui,sans-serif;letter-spacing:.16em;text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.4)','ARRIVÉE');
  o.mkTop=Y0+TH+14;
  o.card=function(i){const ch=Math.min(92,LH-14);return{x:22,y:Y0+i*LH+(LH-ch)/2,w:200,h:ch}};
  o.size=Math.min(190,LH*1.5);o.cardLabel=false;
  return o},
frame(o,sc,t,T){
  /* repères : tous les 50 points jusqu'à l'arrivée */
  if(o.fin!==FIN){o.fin=FIN;o.mk.forEach(function(d){d.remove()});o.mk=[];
    const px=function(v){return o.XS+(o.XF-o.XS)*v/FIN};
    for(let v=50;v<FIN-8;v+=50){o.mk.push(el('left:'+(px(v)-1)+'px;top:'+(o.Y0+o.TH+12)+'px;width:2px;height:9px;background:#b9d3c8;opacity:.7;z-index:2'),el('left:'+(px(v)-30)+'px;top:'+(o.Y0+o.TH+24)+'px;width:60px;text-align:center;color:#b9d3c8;font:800 15px Inter,system-ui,sans-serif;z-index:2',String(v)))}
    o.mk.push(el('left:'+(o.XS-30)+'px;top:'+(o.Y0+o.TH+24)+'px;width:60px;text-align:center;color:#b9d3c8;font:800 15px Inter,system-ui,sans-serif;z-index:2','0'),el('left:'+(o.XF-30)+'px;top:'+(o.Y0+o.TH+24)+'px;width:80px;text-align:center;color:#ffd23f;font:900 15px Inter,system-ui,sans-serif;z-index:2',String(FIN)))}
  return sc.map(function(v,i){
    const x=v<=FIN?o.XS+(o.XF-o.XS)*Math.max(0,v)/FIN:o.XF+Math.min(150,(v-FIN)*1.4);
    return{x:x,feet:o.Y0+(i+1)*o.LH-9,size:o.size,z:3+i*2,yaw:.85,tx:1,ty:0,lean:1}})}};
/* ---------- thème 5 : les colonnes ---------- */
const COL_TH={bg:'#cfe3f4',hud:62,
build(NT){
  const o={NT:NT,B:584,H0:370,top:100,LC:[]};for(let i=0;i<NT;i++)o.LC.push(W*(i+.5)/NT);
  o.cw=Math.min(150,W/NT*.5);o.size=Math.min(118,W/NT*.62);o.cardLabel=false;
  el('left:0;top:0;width:1280px;height:720px;background:linear-gradient(#b9d8f0,#e9f3fb 55%,#e9f3fb)');
  el('left:0;top:'+o.B+'px;width:1280px;height:'+(720-o.B)+'px;background:linear-gradient(#a9c99c,#8fb482);z-index:3');
  o.gl=[];for(let n=0;n<12;n++)o.gl.push({l:el('left:0;top:0;width:1280px;height:2px;background:rgba(40,70,120,.2);z-index:1;display:none'),t:el('left:16px;top:0;width:90px;font:800 19px Inter,system-ui,sans-serif;color:#3b5683;z-index:1;display:none')});
  o.col=[];for(let i=0;i<NT;i++)o.col.push(el('left:'+(o.LC[i]-o.cw/2)+'px;top:'+o.B+'px;width:'+o.cw+'px;height:0;border-radius:12px 12px 0 0;background:'+T0c(i)+';box-shadow:inset -12px 0 0 rgba(0,0,0,.14),inset 10px 0 0 rgba(255,255,255,.18);z-index:2'));
  o.card=function(i){const w=Math.min(270,W/NT-20);return{x:o.LC[i]-w/2,y:612,w:w,h:84}};
  return o},
frame(o,sc,t,T){
  const mx=Math.max.apply(null,sc),tg=Math.max(100,Math.ceil(mx*1.12/50)*50);o.top+=(tg-o.top)*.06;const K=o.H0/o.top,step=o.top>600?200:o.top>260?100:50;
  let n=0;for(let v=step;v<=o.top&&n<o.gl.length;v+=step,n++){const y=o.B-v*K,g=o.gl[n];g.l.style.display=g.t.style.display='';g.l.style.top=y+'px';g.t.style.top=(y-24)+'px';g.t.textContent=v}
  for(;n<o.gl.length;n++)o.gl[n].l.style.display=o.gl[n].t.style.display='none';
  return sc.map(function(v,i){const h=Math.max(0,v*K),c=o.col[i];c.style.top=(o.B-h)+'px';c.style.height=h+'px';
    return{x:o.LC[i],feet:o.B-h+8,size:o.size,z:6,yaw:.5,tx:0,ty:-1,lean:0}})}};

/* ---------- thème 6 : les fusées ---------- */
const FUS_TH={bg:'#0a1233',hud:62,
build(NT){
  const o={NT:NT,Y0:330,LC:[]};for(let i=0;i<NT;i++)o.LC.push(W*(i+.5)/NT);
  const R=rng(11);el('left:0;top:0;width:1280px;height:720px;background:radial-gradient(circle at 25% 30%,rgba(58,63,154,.5),rgba(58,63,154,0) 60%),radial-gradient(circle at 80% 70%,rgba(120,50,140,.3),rgba(120,50,140,0) 55%)');let st='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">';
  for(let i=0;i<130;i++){const x=R()*1280,y=R()*720,r=.6+R()*1.8;st+='<circle cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" r="'+r.toFixed(1)+'" fill="#fff" opacity="'+(.35+R()*.6).toFixed(2)+'"/>'}
  o.st=el('left:0;top:0;width:1280px;height:720px;background-repeat:repeat-y;background-size:1280px 720px;background-image:'+uri(st+'</svg>'));
  el('left:0;top:560px;width:1280px;height:160px;background:linear-gradient(rgba(10,18,51,0),rgba(10,18,51,.85));z-index:2');
  o.pl=[];for(let n=0;n<9;n++)o.pl.push({l:el('left:0;top:0;width:1280px;height:2px;background:rgba(190,210,255,.16);z-index:1;display:none'),t:el('left:16px;top:0;font:800 19px Inter,system-ui,sans-serif;color:#9fb4f0;z-index:1;display:none'),u:el('right:16px;top:0;font:800 19px Inter,system-ui,sans-serif;color:#9fb4f0;z-index:1;display:none')});
  o.ro=[];o.fl=[];
  for(let i=0;i<NT;i++){const c=T0c(i);
    o.ro.push(el('width:60px;height:104px;z-index:4;margin-left:-30px','<svg viewBox="0 0 60 104" width="60" height="104"><path d="M30 2C47 24 50 60 47 86H13C10 60 13 24 30 2Z" fill="#f4f1ea"/><path d="M13 62L1 92l13-8zM47 62l12 30-13-8z" fill="'+c+'"/><path d="M14 74h32l1 12H13z" fill="'+c+'"/><circle cx="30" cy="40" r="8" fill="#2b3a6b" stroke="'+c+'" stroke-width="3"/></svg>'));
    o.fl.push(el('width:26px;height:46px;z-index:3;margin-left:-13px;transform-origin:50% 0','<svg viewBox="0 0 30 50" width="26" height="46"><path d="M15 0C28 14 24 34 15 50C6 34 2 14 15 0Z" fill="#ffb02e"/><path d="M15 8C22 18 20 30 15 40C10 30 8 18 15 8Z" fill="#fff3b0"/></svg>'))}
  o.size=Math.min(110,W/NT*.6);o.cardLabel=false;
  o.card=function(i){const w=Math.min(270,W/NT-20);return{x:o.LC[i]-w/2,y:612,w:w,h:84}};
  return o},
frame(o,sc,t,T){
  const cam=Math.max(0,Math.max.apply(null,sc)),mn=Math.min.apply(null,sc),KE=Math.min(7,205/Math.max(1,cam-mn));
  const yv=function(v){return o.Y0+(cam-v)*KE};
  o.st.style.backgroundPositionY=(cam*KE*.5%720)+'px';
  const vmin=cam-(600-o.Y0)/KE,vmax=cam+(o.Y0-100)/KE;let lv=Math.max(50,Math.ceil(vmin/50)*50);
  o.pl.forEach(function(L){const y=yv(lv),vis=lv<=vmax&&y>=100&&y<=590;L.l.style.display=L.t.style.display=L.u.style.display=vis?'':'none';
    if(vis){L.l.style.top=y+'px';L.t.style.top=L.u.style.top=(y-24)+'px';if(L.v!==lv){L.v=lv;L.t.textContent=L.u.textContent=lv}}lv+=50});
  return sc.map(function(v,i){const y=yv(v)+40,s=o.size,x=o.LC[i],r=o.ro[i],f=o.fl[i],tm=T[i],mv=t<tm.t0+tm.dur&&tm.tgt>tm.from;
    r.style.left=x+'px';r.style.top=(y-s*.5)+'px';
    f.style.left=x+'px';f.style.top=(y-s*.5+88)+'px';f.style.transform='scaleY('+(mv?(1.1+.35*Math.sin(t/55+i)):(.35+.08*Math.sin(t/120+i)))+')';
    return{x:x,feet:y,size:s,z:6,yaw:.5,tx:0,ty:-1,lean:0}})}};
const THEMES={route:ROUTE_TH,course:COURSE_TH,montagne:MONT_TH,circuit:CIRC_TH,colonnes:COL_TH,fusees:FUS_TH};

/* ---------- moteur ---------- */
function mkPool(){
  const p={puffs:[],confs:[],chevs:[]};
  for(let i=0;i<60;i++){const d=el('z-index:44;display:none','','dot');p.puffs.push(d)}
  for(let i=0;i<36;i++){const d=el('z-index:55;display:none','','cf');p.confs.push(d)}
  for(let i=0;i<6;i++)p.chevs.push(el('z-index:52;width:30px;height:42px;display:none','<svg viewBox="0 0 44 60" width="30" height="42" fill="none" stroke="#f5c542" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22 L22 8 L38 22"/><path d="M6 46 L22 32 L38 46"/></svg>'));
  crownEl=el('width:66px;height:46px;z-index:50;display:none','<svg viewBox="0 0 60 40" width="66" height="46"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e0a92c"/></linearGradient></defs><polygon points="4,36 8,10 20,24 30,4 40,24 52,10 56,36" fill="url(#cg)" stroke="#a87a18" stroke-width="2.5" stroke-linejoin="round"/><rect x="4" y="32" width="52" height="6" rx="2" fill="#c9922a"/><circle cx="8" cy="10" r="3.4" fill="#ffe9a6"/><circle cx="30" cy="4" r="3.4" fill="#ffe9a6"/><circle cx="52" cy="10" r="3.4" fill="#ffe9a6"/></svg>');
  return p;
}
function build(list,name){
  stg.innerHTML='';teams=[];
  th=THEMES[name]||COURSE_TH;host.style.background=th.bg;
  list.forEach(function(it,i){teams.push({key:it.key,nom:it.nom,c:it.c,m:it.m,tgt:it.s,from:it.s,t0:0,dur:1,shown:it.s,mood:'',joie:0,triste:0,yaw:null})});
  const o=th.o=th.build(list.length);
  teams.forEach(function(t,i){
    const sz=o.size>1?o.size:130,cr=o.card(i),z=60;
    t.sh=el('width:'+sz*.55+'px;height:'+sz*.1+'px;border-radius:50%;background:radial-gradient(rgba(20,28,40,.45),rgba(20,28,40,0) 70%)');
    t.d=el('transform-origin:50% 90%;width:'+sz+'px;height:'+sz+'px',window.SALLE_MASC&&t.m?SALLE_MASC.svg(t.m,sz):'');
    t.cv=t.d.firstChild;if(t.cv&&t.cv.setAttribute)t.cv.setAttribute('data-yaw','0.85');
    t.card=el('left:'+cr.x+'px;top:'+cr.y+'px;width:'+cr.w+'px;height:'+cr.h+'px;z-index:'+z,'<i class="b" style="background:'+t.c+'"></i><span class="n" style="color:'+t.c+';font-size:'+Math.min(19,cr.h*.24)+'px">'+esc(t.nom)+'</span>'+(o.cardLabel?'<span class="l"></span>':'')+'<b class="s" style="font-size:'+Math.min(60,cr.h*.62)+'px">0</b>','crc');
    t.sc=t.card.querySelector('.s');t.lab=t.card.querySelector('.l');
    t.pt=el('z-index:75;display:none;color:'+t.c,'','plus');
  });
  pool=mkPool();hudEl=el('','','hud');hudHtml='';
  prev=null;lead=-1;crownFl=null;EV=[];CH=[];OV=[];
  fit();
}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hudRender(h){
  if(!hudEl)return;const html=h?'<div>'+(h.turn?'<div class="t">'+h.turn+'</div>':'')+(h.q?'<div class="q">'+esc(h.q.label)+'</div><div class="p">'+(h.q.pips||[]).map(function(p){const w=Math.max(4,Math.min(20,520/(h.q.pips.length)-4));return '<i style="width:'+w+'px;background:'+p.c+';'+(p.s===1?'opacity:.25':p.s===2?'transform:scale(1.5);box-shadow:0 0 0 2px rgba(255,255,255,.85)':'')+'"></i>'}).join('')+'</div>':'')+'</div>':'';
  if(html!==hudHtml){hudHtml=html;hudEl.innerHTML=html}
}
function pick(id){
  if(location.search.indexOf('crs=')>=0){const m=/crs=(\w+)/.exec(location.search);if(m&&THEMES[m[1]])return m[1]}
  const ks=Object.keys(THEMES);if(!pick.m)pick.m={};
  if(!id)return ks[0];
  if(!pick.m[id])pick.m[id]=ks[Math.floor(Math.random()*ks.length)];
  return pick.m[id];
}
function sync(list,opts){if(cover)return;syncCore(list,opts)}
function syncCore(list,opts){
  ensure();opts=opts||{};if(opts.fin>0)FIN=opts.fin;
  if(!list||!list.length){hide();return}
  if(list.length>6)list=list.slice().sort(function(a,b){return b.s-a.s}).slice(0,6);
  bottom=opts.bottom||0;host.style.bottom=bottom+'px';host.style.display='block';
  const s=(opts.id||'')+'|'+list.map(function(x){return [x.key,x.nom,x.m,x.c].join('~')}).join('|');
  const t=now();
  if(s!==sig){const keepGame=(opts.id||'')===gid&&teams.length>0&&false;sig=s;gid=opts.id||'';build(list,pick(opts.id));
    teams.forEach(function(x,i){x.shown=x.tgt=x.from=list[i].s});}
  else{
    list.forEach(function(it,i){const x=teams[i];if(!x||x.key!==it.key)return;
      if(it.s!==x.tgt){const cur=cur_(x,t),dl=it.s-x.tgt;x.from=cur;x.tgt=it.s;x.t0=t;x.dur=Math.max(1100,Math.min(2400,900+Math.abs(it.s-cur)*25));
        EV.push({t:t,k:i,p:dl,d:x.dur});if(dl>0){x.triste=0}else{x.triste=t+2600}}})}
  hudRender(opts.hud);
  fit();
  if(!on){on=true;raf=requestAnimationFrame(frame)}
}
function cur_(x,t){return x.from+(x.tgt-x.from)*ease((t-x.t0)/x.dur)}
function hide(force){
  if(cover&&!force)return;
  if(host)host.style.display='none';
  if(on){on=false;cancelAnimationFrame(raf)}
}
function frame(t){
  if(!on)return;
  raf=requestAnimationFrame(frame);
  if(!teams.length||!th||!th.o)return;
  const o=th.o,NT=teams.length;
  const sc=teams.map(function(x){return x.shown=cur_(x,t)});
  /* dépassements : chaque paire dont l'ordre s'inverse */
  if(prev){for(let a=0;a<NT;a++)for(let b=0;b<NT;b++)if(a!==b&&prev[a]<=prev[b]+.001&&sc[a]>sc[b]+.02){
    OV.push({t:t,a:a,b:b});teams[a].joie=t+2800;teams[b].triste=t+5200}}
  prev=sc.slice();
  /* meneur (unique et > 0) */
  let mx=-1e9,ml=-1,cnt=0;sc.forEach(function(v,i){if(v>mx+.01){mx=v;ml=i;cnt=1}else if(Math.abs(v-mx)<=.01)cnt++});
  const L=(cnt===1&&mx>0)?ml:-1;
  if(L!==lead){if(lead>=0&&L>=0){CH.push({t:t,to:L,from:lead});crownFl={t:t,from:lead,to:L}}lead=L}
  const P=th.frame(o,sc,t,teams);
  const lastPos=P;
  teams.forEach(function(x,i){const p=P[i];
    const moving=t<x.t0+x.dur+400&&x.tgt>x.from;
    let mood=moving||t<x.joie?'joie':(t<x.triste?'triste':'');
    if(mood!==x.mood){x.mood=mood;if(x.cv&&x.cv.setAttribute){if(mood)x.cv.setAttribute('data-mood',mood);else x.cv.removeAttribute('data-mood')}}
    if(x.yaw!==p.yaw&&x.cv&&x.cv.setAttribute){x.yaw=p.yaw;x.cv.setAttribute('data-yaw',String(p.yaw))}
    const sz=p.size;
    x.d.style.width=x.d.style.height=sz+'px';
    if(x.cv&&x.cv.style&&x.sz!==sz){x.sz=sz;x.cv.style.width=x.cv.style.height=sz+'px'}
    x.d.style.left=(p.x-sz/2)+'px';x.d.style.top=(p.feet-sz*.92)+'px';x.d.style.zIndex=p.z;
    x.d.style.transform=(p.lean&&moving)?'rotate(5deg)':'none';
    x.sh.style.width=sz*.55+'px';x.sh.style.height=sz*.1+'px';x.sh.style.left=(p.x-sz*.275)+'px';x.sh.style.top=(p.feet-sz*.07)+'px';x.sh.style.zIndex=Math.max(1,p.z-1);
    x.sc.textContent=Math.round(sc[i]);
    if(x.lab&&p.lap)x.lab.textContent='Tour '+p.lap;
    let pu=1;if(moving)pu=1.05;else{const q=(t-x.t0-x.dur)/500;if(q>0&&q<1)pu=1+.08*Math.sin(q*Math.PI)}
    x.card.style.transform='scale('+pu+')';
  });
  EV=EV.filter(function(e){return t-e.t<e.d+2000});OV=OV.filter(function(e){return t-e.t<2000});CH=CH.filter(function(e){return t-e.t<2200});
  /* poussières */
  let pi=0;EV.forEach(function(e){if(e.p<=0)return;const x=teams[e.k],p=P[e.k];for(let i=0;i<12;i++){const ts=e.t+i*(e.d/12)*.9,age=t-ts;if(age>0&&age<750&&pi<pool.puffs.length){const d=pool.puffs[pi++],q=age/750,s=(8+q*24)*(.6+.4*p.size/215);
    d.style.display='';d.style.left=(p.x-p.tx*(p.size*.12+q*22))+'px';d.style.top=(p.feet-10-p.ty*q*22-q*14)+'px';d.style.width=d.style.height=s+'px';d.style.marginLeft=d.style.marginTop=(-s/2)+'px';d.style.opacity=(.55*(1-q)).toFixed(2);d.style.zIndex=p.z+1}}});
  for(;pi<pool.puffs.length;pi++)pool.puffs[pi].style.display='none';
  /* +N */
  teams.forEach(function(x){x.pt.style.display='none'});
  EV.forEach(function(e){const x=teams[e.k],p=P[e.k],age=t-e.t;if(age<1900){const q=age/1900;x.pt.textContent=(e.p>0?'+':'−')+Math.abs(e.p);x.pt.style.color=e.p>0?x.c:'#ff8a8a';x.pt.style.display='';x.pt.style.fontSize=Math.min(56,p.size*.3)+'px';
    x.pt.style.left=(p.x+p.size*.34)+'px';x.pt.style.top=(p.feet-p.size*.7-q*28)+'px';x.pt.style.opacity=q<.12?q/.12:q>.7?(1-q)/.3:1}});
  /* chevrons pour celui qui double */
  pool.chevs.forEach(function(c){c.style.display='none'});let ci=0;
  OV.forEach(function(o2){const age=t-o2.t;if(age>1500||ci>=pool.chevs.length)return;const p=P[o2.a],c=pool.chevs[ci++];c.style.display='';c.style.left=(p.x-p.size*.55-14)+'px';c.style.top=(p.feet-p.size*.5-age*.012)+'px';c.style.opacity=age<1100?1:(1500-age)/400;c.style.zIndex=90});
  /* confettis au changement de tête */
  let cfi=0;CH.forEach(function(c){const age=t-c.t;if(age<150||age>2000)return;const p=P[c.to],hx=p.x,hy=p.feet-p.size*.9,r=rng(Math.floor(c.t)),tau=(age-150)/1000;
    for(let i=0;i<16&&cfi<pool.confs.length;i++){const vx=(r()-.5)*420,vy=-240-r()*260,d=pool.confs[cfi++];d.style.display='';d.style.left=(hx+vx*tau)+'px';d.style.top=(hy+vy*tau+560*tau*tau)+'px';d.style.background=[teams[c.to].c,'#f5c542','#f4ecd8','#e07a8c'][i%4];d.style.transform='rotate('+(tau*400*(i%2?1:-1)+i*30)+'deg)';d.style.opacity=Math.max(0,1-age/2000).toFixed(2)}});
  for(;cfi<pool.confs.length;cfi++)pool.confs[cfi].style.display='none';
  /* couronne */
  if(lead<0){crownEl.style.display='none'}else{
    const pp=P[lead];let cx=pp.x,cy=pp.feet-pp.size*.9,rot=0;
    if(crownFl){const fl=(t-crownFl.t-120)/850;if(fl>=0&&fl<1){const a=P[crownFl.from],b=pp,e=ease(fl);cx=a.x+(b.x-a.x)*e;cy=a.feet-a.size*.9+((b.feet-b.size*.9)-(a.feet-a.size*.9))*e-Math.sin(fl*Math.PI)*120;rot=Math.sin(fl*Math.PI*2)*18}else if(fl<0){const a=P[crownFl.from];cx=a.x;cy=a.feet-a.size*.9}}
    const hs=.55+.45*Math.min(1,pp.size/215);crownEl.style.display='';crownEl.style.left=(cx-33)+'px';crownEl.style.top=(cy-30+Math.sin(t/260)*3)+'px';crownEl.style.transform='scale('+hs+')'+(rot?' rotate('+rot+'deg)':'');
  }
}
/* plein écran temporaire (classement entre deux manches dans la Salle de jeux) */
function show(from,to,opts){
  ensure();opts=opts||{};endCover(true);cover=1;
  host.style.zIndex=75;host.style.transition='opacity .35s';host.style.opacity='0';
  const o={id:opts.id||'salle',bottom:0,hud:{turn:opts.title||'Classement'}};
  syncCore(from,o);
  coverTm.push(setTimeout(function(){host.style.opacity='1'},30));
  coverTm.push(setTimeout(function(){if(cover)syncCore(to,o)},opts.delay||1100));
  coverTm.push(setTimeout(function(){host.style.opacity='0'},(opts.ms||5200)-400));
  coverTm.push(setTimeout(function(){endCover()},opts.ms||5200));
}
function endCover(now){
  coverTm.forEach(clearTimeout);coverTm=[];
  if(!cover)return;cover=0;
  if(host){host.style.zIndex='';host.style.transition='';host.style.opacity='';}
  hide(true);sig='';
}
window.COURSE={sync:sync,hide:hide,show:show,cover:function(){return !!cover},on:function(){return on},theme:function(){return sig?pick(gid):''}};
})();
