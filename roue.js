/* Roue des matières + décor par matière (écran projeté / mode solo).
   window.ROUE = { bg(matiere), icon(matiere), play(matiere, liste, opts), stop(rapide), actif() } */
(function(root){
'use strict';
const SUBJ={
  'Maths':{k:'Maths',n:['Maths'],c:'#4673c9'},
  'Français':{k:'Francais',n:['Français'],c:'#c95470'},
  'Histoire-Géo-EMC':{k:'Histoire',n:['Histoire','Géo · EMC'],c:'#c98a2a'},
  'SVT':{k:'SVT',n:['SVT'],c:'#3a9a68'},
  'Physique-Chimie':{k:'Physique',n:['Physique','Chimie'],c:'#7d62c2'},
  'Technologie':{k:'Techno',n:['Technologie'],c:'#2f98a8'},
  'Anglais':{k:'Anglais',n:['Anglais'],c:'#cc6a3e'},
  'Culture générale':{k:'Culture',n:['Culture','générale'],c:'#c9a830'}
};

/* catégories de la Salle de jeux (mêmes décors réutilisés ou nouveaux) */
function cat(k,n,c){return{k:k,n:n,c:c}}
Object.assign(SUBJ,{
  'Animaux':cat('Animaux',['Animaux'],'#5f9a4a'),'Nature et animaux':cat('Animaux',['Nature','et animaux'],'#5f9a4a'),
  'Pays et villes':cat('Globe',['Pays','et villes'],'#3f8fb8'),'Géographie':cat('Globe',['Géographie'],'#3f8fb8'),'Géographie et monuments':cat('Globe',['Géographie','et monuments'],'#3f8fb8'),'Nature et géographie':cat('Globe',['Nature et','géographie'],'#3f8fb8'),
  'Sciences et nature':cat('SVT',['Sciences','et nature'],'#3a9a68'),'Nature':cat('SVT',['Nature'],'#3a9a68'),
  'Culture et loisirs':cat('Culture',['Culture','et loisirs'],'#c9a830'),'Culture générale variée':cat('Culture',['Culture','générale'],'#c9a830'),'Cinéma et séries':cat('Culture',['Cinéma','et séries'],'#b8553f'),
  'Objets et nourriture':cat('Nourriture',['Objets et','nourriture'],'#c9774a'),'Nourriture':cat('Nourriture',['Nourriture'],'#c9774a'),'Cuisine':cat('Nourriture',['Cuisine'],'#c9774a'),
  'Sport':cat('Sport',['Sport'],'#c25a4a'),
  'Métiers et maison':cat('Maison',['Métiers','et maison'],'#8a6fb5'),'Maison et école':cat('Maison',['Maison','et école'],'#8a6fb5'),
  'Sciences et corps':cat('Corps',['Sciences','et corps'],'#c9547a'),'Corps humain':cat('Corps',['Corps','humain'],'#c9547a'),
  'Sciences et technique':cat('Physique',['Sciences','et technique'],'#7d62c2'),'Sciences et divers':cat('Physique',['Sciences','et divers'],'#7d62c2'),'Sciences':cat('Physique',['Sciences'],'#7d62c2'),
  'Langues':cat('Anglais',['Langues'],'#cc6a3e'),'Langues étrangères':cat('Anglais',['Langues','étrangères'],'#cc6a3e'),
  'Histoire et dates':cat('Histoire',['Histoire','et dates'],'#c98a2a'),'Histoire':cat('Histoire',['Histoire'],'#c98a2a'),'Mythologie':cat('Histoire',['Mythologie'],'#9a6a3a'),
  'Musique':cat('Musique',['Musique'],'#4a8f9a'),'Jeux vidéo':cat('Techno',['Jeux vidéo'],'#2f98a8'),'Technologie et internet':cat('Techno',['Technologie','et internet'],'#2f98a8'),
  'Arts et littérature':cat('Francais',['Arts et','littérature'],'#c95470'),'Langue française':cat('Francais',['Langue','française'],'#c95470'),'Calcul mental':cat('Maths',['Calcul','mental'],'#4673c9')
});
const A='fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"';
function gear(cx,cy,r,teeth){let g='';for(let i=0;i<teeth;i++)g+='<rect x="'+(cx-6)+'" y="'+(cy-r-9)+'" width="12" height="13" rx="2" transform="rotate('+(i*360/teeth)+' '+cx+' '+cy+')"/>';return '<g '+A+'>'+g+'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(r*.38)+'"/></g>'}
const ICON={
  Maths:'<g '+A+'><path d="M16 84 V20 L80 84 Z"/><path d="M16 70 H30 V84"/><path d="M52 84 A36 36 0 0 0 40 58"/></g><text x="64" y="40" font-family="sans-serif" font-weight="800" font-size="34" fill="currentColor">π</text>',
  Francais:'<g '+A+'><path d="M50 26 C38 18 22 18 10 22 V76 C22 72 38 72 50 80 C62 72 78 72 90 76 V22 C78 18 62 18 50 26 Z"/><path d="M50 26 V80"/><path d="M20 34 H40 M20 45 H40 M20 56 H40 M60 34 H80 M60 45 H80"/></g>',
  Histoire:'<g '+A+'><path d="M12 38 L50 16 L88 38 Z"/><path d="M18 46 H82"/><path d="M26 50 V76 M42 50 V76 M58 50 V76 M74 50 V76"/><path d="M12 84 H88"/></g>',
  SVT:'<g '+A+'><path d="M18 82 C16 42 44 20 84 16 C86 56 62 82 18 82 Z"/><path d="M18 82 L64 36"/><path d="M38 64 L38 48 M50 52 L66 54 M30 72 L18 68"/></g>',
  Physique:'<g '+A+'><ellipse cx="50" cy="50" rx="40" ry="15"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(120 50 50)"/></g><circle cx="50" cy="50" r="6.5" fill="currentColor"/>',
  Techno:gear(50,50,24,8),
  Anglais:'<g '+A+'><path d="M12 20 H88 V62 H50 L30 82 V62 H12 Z"/></g><text x="50" y="50" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="26" fill="currentColor">Hi!</text>',
  Animaux:'<g '+A+'><ellipse cx="50" cy="66" rx="19" ry="16"/><ellipse cx="22" cy="44" rx="8" ry="11" transform="rotate(-20 22 44)"/><ellipse cx="38" cy="28" rx="8" ry="11"/><ellipse cx="62" cy="28" rx="8" ry="11"/><ellipse cx="78" cy="44" rx="8" ry="11" transform="rotate(20 78 44)"/></g>',
  Globe:'<g '+A+'><circle cx="50" cy="50" r="36"/><ellipse cx="50" cy="50" rx="15" ry="36"/><path d="M14 50 H86 M20 30 H80 M20 70 H80"/></g>',
  Nourriture:'<g '+A+'><path d="M50 32 C38 22 16 30 20 54 C23 74 38 86 50 80 C62 86 77 74 80 54 C84 30 62 22 50 32 Z"/><path d="M50 32 C50 22 54 14 62 10"/></g>',
  Sport:'<g '+A+'><circle cx="50" cy="50" r="36"/><path d="M50 14 V86 M14 50 H86"/><path d="M24 24 C40 38 40 62 24 76 M76 24 C60 38 60 62 76 76"/></g>',
  Maison:'<g '+A+'><path d="M12 48 L50 16 L88 48"/><path d="M22 42 V84 H78 V42"/><path d="M42 84 V60 H58 V84"/></g>',
  Corps:'<g '+A+'><path d="M50 82 C20 62 12 44 12 32 C12 20 22 14 32 14 C40 14 47 19 50 26 C53 19 60 14 68 14 C78 14 88 20 88 32 C88 44 80 62 50 82 Z"/></g>',
  Musique:'<g '+A+'><path d="M38 72 V24 L82 14 V62"/><ellipse cx="28" cy="74" rx="11" ry="8"/><ellipse cx="72" cy="64" rx="11" ry="8"/></g>',
  Culture:'<g '+A+'><path d="M50 12 C32 12 22 26 22 40 C22 53 33 58 36 68 H64 C67 58 78 53 78 40 C78 26 68 12 50 12 Z"/><path d="M38 77 H62 M42 86 H58"/></g>'
};
function icon(m,cls){const s=SUBJ[m];if(!s)return '';return '<svg class="'+(cls||'ric')+'" viewBox="0 0 100 100" aria-hidden="true">'+ICON[s.k]+'</svg>'}

function rng(seed){let s=seed;return function(){s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
const W=1224,H=688;
const CACHE={};let UID=0;
function bgRaw(s,id){
  const c=s.c,r=rng(s.k.length*977+5);let g='';
  const defs='<defs><radialGradient id="'+id+'" cx="50%" cy="52%" r="75%"><stop offset="0" stop-color="'+c+'" stop-opacity=".26"/><stop offset=".55" stop-color="'+c+'" stop-opacity=".07"/><stop offset="1" stop-color="#080b1c" stop-opacity="1"/></radialGradient></defs><rect width="'+W+'" height="'+H+'" fill="#0c1024"/><rect width="'+W+'" height="'+H+'" fill="url(#'+id+')"/>';
  const txt=function(t,x,y,sz,op,rot,fam){return '<text x="'+x+'" y="'+y+'" font-family="'+(fam||'sans-serif')+'" font-weight="700" font-size="'+sz+'" fill="'+c+'" fill-opacity="'+Math.min(.34,op*1.25)+'" transform="rotate('+(rot||0)+' '+x+' '+y+')">'+t+'</text>'};
  const scatter=function(arr,n,fn){n=Math.round(n*1.8);for(let i=0;i<n;i++){const x=r()*W,y=r()*H;if(Math.abs(y-H/2)<205||Math.abs(x-W/2)<200||y<120||y>H-30||x<20)continue;g+=fn(arr[i%arr.length],x,y,i)}};
  const k=s.k;
  if(k==='Maths'){
    for(let x=0;x<W;x+=48)g+='<line x1="'+x+'" y1="0" x2="'+x+'" y2="'+H+'" stroke="'+c+'" stroke-opacity=".10"/>';
    for(let y=0;y<H;y+=48)g+='<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-opacity=".10"/>';
    g+='<g fill="none" stroke="'+c+'" stroke-opacity=".22" stroke-width="3"><circle cx="150" cy="560" r="90"/><path d="M1020 140 l90 150 h-180 z"/><rect x="1010" y="470" width="130" height="130" transform="rotate(14 1075 535)"/></g>';
    scatter(['π','√x','∑','x²','∠','%','÷','∞','a²+b²','f(x)'],16,function(t,x,y){return txt(t,x,y,30+r()*40,.2,r()*40-20)});
  }
  if(k==='Francais'){
    for(let y=64;y<H;y+=44)g+='<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-opacity=".12"/>';
    g+='<line x1="120" y1="0" x2="120" y2="'+H+'" stroke="'+c+'" stroke-opacity=".28" stroke-width="2"/>';
    scatter(['« »','À','é','ç','?','!','…','Aa','ô','; :','—'],16,function(t,x,y){return txt(t,x,y,34+r()*46,.2,r()*30-15)});
  }
  if(k==='Histoire'){
    for(let i=1;i<=9;i++)g+='<ellipse cx="'+(W*.5+i*6)+'" cy="'+(H*.52)+'" rx="'+(i*74)+'" ry="'+(i*44)+'" fill="none" stroke="'+c+'" stroke-opacity="'+(.22-i*.015)+'" stroke-width="2.2" transform="rotate('+(i*3)+' '+(W/2)+' '+(H/2)+')"/>';
    g+='<path d="M40 620 C200 560 260 640 420 590 S700 520 860 600 1100 560 1190 520" fill="none" stroke="'+c+'" stroke-opacity=".35" stroke-width="3" stroke-dasharray="3 14" stroke-linecap="round"/>';
    scatter(['−753','1789','1914','476','1945','800','1492'],10,function(t,x,y){return txt(t,x,y,30+r()*26,.22,r()*20-10)});
    [70,1150].forEach(function(x){g+='<g stroke="'+c+'" stroke-opacity=".28" stroke-width="5" fill="none"><path d="M'+(x-30)+' 150 H'+(x+30)+' M'+(x-22)+' 160 V250 M'+(x+22)+' 160 V250 M'+(x-34)+' 262 H'+(x+34)+'"/></g>'});
  }
  if(k==='SVT'){
    scatter(['x'],14,function(t,x,y){const sc=.7+r()*1.1;return '<g transform="translate('+x+' '+y+') rotate('+(r()*360)+') scale('+sc+')" fill="none" stroke="'+c+'" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"><path d="M0 40 C-2 0 26 -22 66 -26 C68 14 44 40 0 40 Z"/><path d="M0 40 L46 -6"/></g>'});
    scatter(['x'],12,function(t,x,y){const rr=12+r()*26;return '<circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="none" stroke="'+c+'" stroke-opacity=".2" stroke-width="2.5"/><circle cx="'+(x+rr*.2)+'" cy="'+(y-rr*.1)+'" r="'+(rr*.3)+'" fill="'+c+'" fill-opacity=".16"/>'});
  }
  if(k==='Physique'){
    [0,60,120].forEach(function(a){g+='<ellipse cx="'+(W/2)+'" cy="'+(H/2)+'" rx="520" ry="190" fill="none" stroke="'+c+'" stroke-opacity=".26" stroke-width="2.5" transform="rotate('+a+' '+(W/2)+' '+(H/2)+')"/>'});
    [[0,.2],[60,1.9],[120,3.6],[0,3.9],[60,5.2],[120,.9]].forEach(function(p){const a=p[0],t=p[1],x=520*Math.cos(t),y=190*Math.sin(t),ra=a*Math.PI/180;g+='<circle cx="'+(W/2+x*Math.cos(ra)-y*Math.sin(ra))+'" cy="'+(H/2+x*Math.sin(ra)+y*Math.cos(ra))+'" r="9" fill="'+c+'" fill-opacity=".55"/>'});
    scatter(['H₂O','E=mc²','CO₂','v=d/t','NaCl','F=ma','Ω','U=RI'],12,function(t,x,y){return txt(t,x,y,28+r()*22,.2,r()*30-15)});
    scatter(['x'],9,function(t,x,y){return '<circle cx="'+x+'" cy="'+y+'" r="'+(6+r()*14)+'" fill="none" stroke="'+c+'" stroke-opacity=".22" stroke-width="2"/>'});
  }
  if(k==='Techno'){
    for(let i=0;i<14;i++){let x=r()*W,y=r()*H,d='M'+x+' '+y;for(let j=0;j<4;j++){if(j%2)y+=(r()-.5)*220;else x+=(r()-.5)*280;d+=' L'+x+' '+y}g+='<path d="'+d+'" fill="none" stroke="'+c+'" stroke-opacity=".22" stroke-width="3"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="none" stroke="'+c+'" stroke-opacity=".4" stroke-width="3"/>'}
    scatter(['x'],6,function(t,x,y){return '<g color="'+c+'" opacity=".2" transform="translate('+(x-50)+' '+(y-50)+') scale('+(1+r())+')">'+gear(50,50,24,8)+'</g>'});
    scatter(['0101','1100','01','1011'],10,function(t,x,y){return txt(t,x,y,28,.2,0,'monospace')});
  }
  if(k==='Anglais'){
    scatter(['Hello','Yes!','Why?','Cool','Thanks','Please','Well…'],14,function(t,x,y){const w=t.length*17+34;return '<g transform="rotate('+(r()*16-8)+' '+x+' '+y+')"><path d="M'+x+' '+y+' h'+w+' v46 h-'+(w-40)+' l-22 20 v-20 h-18 z" fill="none" stroke="'+c+'" stroke-opacity=".3" stroke-width="3" stroke-linejoin="round"/>'+txt(t,x+16,y+32,26,.3)+'</g>'});
  }
  if(k==='Culture'){
    scatter(['?','★','!','?','✦'],24,function(t,x,y){return txt(t,x,y,34+r()*64,.2+r()*.1,r()*50-25)});
    g+='<circle cx="'+(W/2)+'" cy="'+(H/2)+'" r="330" fill="none" stroke="'+c+'" stroke-opacity=".18" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round"/>';
  }
  if(k==='Animaux'){
    scatter(['Miaou','Wouf','Cui-cui','Meuh','Groin','Coin-coin'],14,function(t,x,y){return txt(t,x,y,30+r()*30,.2,r()*30-15)});
    scatter(['x'],14,function(t,x,y){return '<g transform="translate('+x+' '+y+') scale('+(.5+r()*.6)+') rotate('+(r()*60-30)+')" fill="'+c+'" fill-opacity=".18"><ellipse cx="0" cy="10" rx="16" ry="13"/><circle cx="-18" cy="-8" r="6"/><circle cx="-6" cy="-18" r="6"/><circle cx="8" cy="-18" r="6"/><circle cx="20" cy="-8" r="6"/></g>'});
  }
  if(k==='Globe'){
    [140,260,380,500].forEach(function(rx){g+='<ellipse cx="'+(W/2)+'" cy="'+(H/2)+'" rx="'+rx+'" ry="330" fill="none" stroke="'+c+'" stroke-opacity=".16" stroke-width="2"/>'});
    [150,250,350,450,540].forEach(function(y){g+='<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-opacity=".12"/>'});
    scatter(['N','S','E','O','0°','45°N','180°','Équateur'],12,function(t,x,y){return txt(t,x,y,28+r()*22,.2,r()*20-10)});
  }
  if(k==='Nourriture'){
    scatter(['x'],12,function(t,x,y){const rr=24+r()*40;return '<circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="none" stroke="'+c+'" stroke-opacity=".2" stroke-width="3"/><circle cx="'+x+'" cy="'+y+'" r="'+(rr*.66)+'" fill="none" stroke="'+c+'" stroke-opacity=".12" stroke-width="2"/>'});
    scatter(['Miam','Sel','Sucre','Bio','Recette','Four'],12,function(t,x,y){return txt(t,x,y,28+r()*24,.2,r()*30-15)});
  }
  if(k==='Sport'){
    g+='<g fill="none" stroke="'+c+'" stroke-opacity=".2" stroke-width="3"><rect x="70" y="90" width="'+(W-140)+'" height="'+(H-180)+'" rx="8"/><line x1="'+(W/2)+'" y1="90" x2="'+(W/2)+'" y2="'+(H-90)+'"/><circle cx="'+(W/2)+'" cy="'+(H/2)+'" r="110"/></g>';
    scatter(['But !','Match','Score','Essai','Set','Podium'],12,function(t,x,y){return txt(t,x,y,28+r()*26,.2,r()*30-15)});
  }
  if(k==='Maison'){
    for(let x=60;x<W;x+=130)for(let y=70;y<H;y+=120){if(Math.abs(y-H/2)<205&&Math.abs(x-W/2)<420)continue;g+='<rect x="'+x+'" y="'+y+'" width="70" height="86" rx="6" fill="none" stroke="'+c+'" stroke-opacity=".16" stroke-width="3"/><line x1="'+(x+35)+'" y1="'+y+'" x2="'+(x+35)+'" y2="'+(y+86)+'" stroke="'+c+'" stroke-opacity=".1"/>'}
  }
  if(k==='Corps'){
    g+='<path d="M0 140 H300 L330 90 L370 200 L410 120 L440 140 H760 L790 80 L830 210 L870 130 L900 140 H'+W+'" fill="none" stroke="'+c+'" stroke-opacity=".28" stroke-width="3" stroke-linejoin="round"/><path d="M0 590 H200 L230 540 L270 650 L310 570 L340 590 H640 L670 530 L710 660 L750 580 L780 590 H'+W+'" fill="none" stroke="'+c+'" stroke-opacity=".2" stroke-width="3" stroke-linejoin="round"/>';
    scatter(['Cœur','Os','Muscle','ADN','Cerveau','Poumons'],10,function(t,x,y){return txt(t,x,y,28+r()*22,.2,r()*30-15)});
  }
  if(k==='Musique'){
    for(let b=0;b<3;b++)for(let i=0;i<5;i++){const y=100+b*210+i*13;g+='<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-opacity=".14"/>'}
    scatter(['♪','♫','♩','♭','♯','𝄞'],20,function(t,x,y){return txt(t,x,y,40+r()*60,.2,r()*40-20)});
  }
  return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+defs+g+'</svg>';
}
function bg(m){const s=SUBJ[m];if(!s)return '';if(!CACHE[m])CACHE[m]=bgRaw(s,'rg'+(++UID));return CACHE[m].replace(/rg\d+/g,'rg'+(++UID))}
const PLAIN='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="'+W+'" height="'+H+'" fill="#0c1024"/><rect width="'+W+'" height="'+H+'" fill="#161c46" fill-opacity=".45"/></svg>';

/* ---------- styles ---------- */
const CSS=`
.pqbg{position:absolute;inset:0;z-index:0;pointer-events:none}.pqbg svg{width:100%;height:100%;display:block}
body .pq.themed{overflow:hidden}body.ecran .pq.themed{background:#0c1024;backdrop-filter:none}.pq.themed>.ovin{position:relative;z-index:1}
.aico .ric{width:clamp(90px,11vw,190px);height:clamp(90px,11vw,190px);color:#f4f1ea;opacity:.94;display:block;margin:0 auto}
.roue{position:fixed;inset:0;z-index:80;background:#080b1c;overflow:hidden;color:#f4f1ea;font-family:'Space Grotesk',Inter,system-ui,sans-serif;pointer-events:none;transition:opacity .5s ease}
.roue.out{opacity:0}.roue.fast{transition-duration:.2s}
.roue .rin{position:absolute;inset:0}
.roue .rb{position:absolute;inset:0}.roue .rb svg{width:100%;height:100%;display:block}
.roue .rbT{opacity:0;transition:opacity .9s ease}.roue.fade .rbT{opacity:1}
.roue .rwtop{position:absolute;z-index:6;left:calc(var(--u)*36);right:calc(var(--u)*36);top:calc(var(--u)*28);display:flex;justify-content:space-between;align-items:center}
.roue.rwsolo .rwtop{left:372px}
.roue .rwpill{font-weight:700;font-size:calc(var(--u)*22);padding:calc(var(--u)*9) calc(var(--u)*20);border-radius:calc(var(--u)*10);background:rgba(8,11,28,.55);border:1px solid rgba(255,255,255,.16)}
.roue .rwpill.y{color:#f1d48a;border-color:rgba(241,212,138,.45)}
.roue .rstrip{position:absolute;z-index:3;top:50%;left:50%;margin-left:calc(var(--u)*-146);display:flex;gap:calc(var(--u)*26);align-items:center;will-change:transform}
.roue .rc{flex:none;width:calc(var(--u)*292);height:calc(var(--u)*352);border-radius:calc(var(--u)*16);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:calc(var(--u)*34);text-align:center;font-weight:800;font-size:calc(var(--u)*40);line-height:1.06;position:relative;overflow:hidden;color:#fbf8f1;
  background:linear-gradient(180deg,color-mix(in srgb,var(--c) 93%,#fff) 0%,color-mix(in srgb,var(--c) 82%,#000) 100%);box-shadow:0 calc(var(--u)*18) calc(var(--u)*34) rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.18)}
.roue .rc .ric{position:absolute;top:calc(var(--u)*36);left:50%;width:calc(var(--u)*164);height:calc(var(--u)*164);margin-left:calc(var(--u)*-82);color:#fbf8f1;opacity:.94}
.roue .rmask{position:absolute;inset:0;z-index:4;background:linear-gradient(90deg,rgba(8,11,28,.97) 0%,rgba(8,11,28,0) 20%,rgba(8,11,28,0) 80%,rgba(8,11,28,.97) 100%);transition:opacity .5s}
.roue .rmark{position:absolute;z-index:6;left:50%;top:50%;width:calc(var(--u)*332);height:calc(var(--u)*392);transform:translate(-50%,-50%);border-radius:calc(var(--u)*22);border:calc(var(--u)*3) solid #f4ecd8;transition:opacity .5s}
.roue .rtri{position:absolute;z-index:6;left:50%;width:0;height:0;border-left:calc(var(--u)*18) solid transparent;border-right:calc(var(--u)*18) solid transparent;transform:translateX(-50%);transition:opacity .5s}
.roue .rtri.a{top:calc(50% - var(--u)*250);border-top:calc(var(--u)*26) solid #f4ecd8}.roue .rtri.b{top:calc(50% + var(--u)*224);border-bottom:calc(var(--u)*26) solid #f4ecd8}
.roue .rc{transition:opacity .6s ease,transform .9s cubic-bezier(.2,.7,.2,1)}
.roue.fade .rc:not(.win){opacity:0}.roue.fade .rc.win{transform:scale(1.2);box-shadow:0 calc(var(--u)*30) calc(var(--u)*60) rgba(0,0,0,.6)}
.roue.fade .rmark,.roue.fade .rtri,.roue.fade .rmask{opacity:0}
`;
let cssOk=false;
function ensureCss(){if(cssOk)return;cssOk=true;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}

/* ---------- animation ---------- */
let EL=null,RAF=0,TM=[];
function stop(fast){
  if(RAF){cancelAnimationFrame(RAF);RAF=0}
  TM.forEach(clearTimeout);TM=[];
  if(!EL)return;
  const e=EL;EL=null;
  if(fast){e.classList.add('fast');e.classList.add('out');setTimeout(function(){e.remove()},260)}else e.remove();
}
function seqFor(target,list,len,idx){
  const pool=list.slice();const out=[];let bag=[];let last=null;
  while(out.length<len){
    if(!bag.length){bag=pool.slice().sort(function(){return Math.random()-.5})}
    let m=bag.pop();if(m===last&&bag.length){const t=bag.pop();bag.push(m);m=t}
    out.push(m);last=m;
  }
  out[idx]=target;
  [idx-1,idx+1].forEach(function(i){if(out[i]===target){const alt=pool.filter(function(x){return x!==target&&x!==out[i-1]&&x!==out[i+1]});out[i]=alt.length?alt[Math.floor(Math.random()*alt.length)]:out[i]}});
  return out;
}
function play(m,list,opts){
  opts=opts||{};
  const S=SUBJ[m];if(!S||document.hidden)return 0;
  ensureCss();stop(false);
  let L=(list||[]).filter(function(x,i,a){return SUBJ[x]&&a.indexOf(x)===i});
  if(L.indexOf(m)<0)L.push(m);
  if(L.length<4)L=Object.keys(SUBJ).filter(function(x){return SUBJ[x].k===S.k||['Maths','Français','Histoire-Géo-EMC','SVT','Physique-Chimie','Technologie','Anglais','Culture générale'].indexOf(x)>=0});
  const N=30,seq=seqFor(m,L,N+8,N);
  const el=document.createElement('div');el.className='roue'+(opts.solo?' rwsolo':'');
  const cards=seq.map(function(x){const s=SUBJ[x];return '<div class="rc" style="--c:'+s.c+'">'+icon(x)+'<span>'+s.n.join('<br>')+'</span></div>'}).join('');
  el.innerHTML='<svg width="0" height="0" style="position:absolute"><filter id="roue-mb2" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation="14 0"/></filter><filter id="roue-mb1" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation="5 0"/></filter></svg>'
    +'<div class="rin"><div class="rb">'+PLAIN+'</div><div class="rb rbT">'+bg(m)+'</div>'
    +'<div class="rwtop"><span class="rwpill">'+(opts.left||'')+'</span><span class="rwpill y">'+(opts.right||'')+'</span></div>'
    +'<div class="rstrip">'+cards+'</div><div class="rmask"></div><div class="rmark"></div><i class="rtri a"></i><i class="rtri b"></i></div>';
  document.body.appendChild(el);EL=el;
  const rin=el.querySelector('.rin'),strip=el.querySelector('.rstrip');
  const u=Math.min(innerWidth/W,innerHeight/H);rin.style.setProperty('--u',u+'px');
  const pitch=318*u,T=opts.T||6800,t0=performance.now();let lastIdx=-1,lastTick=0;
  const tick=opts.tick,ding=opts.ding;
  function frame(now){
    if(EL!==el)return;
    const p=Math.min(1,(now-t0)/T),e=1-Math.pow(1-p,3.3),pos=N*e;
    strip.style.transform='translate3d('+(-pos*pitch)+'px,-50%,0)';
    const idx=Math.floor(pos+.5);
    if(idx!==lastIdx){lastIdx=idx;if(tick&&now-lastTick>55){lastTick=now;try{tick()}catch(x){}}}
    if(p<1){RAF=requestAnimationFrame(frame);return}
    RAF=0;strip.style.transform='translate3d('+(-N*pitch)+'px,-50%,0)';    strip.children[N].classList.add('win');
    try{if(ding)ding()}catch(x){}
    el.classList.add('fade');
    TM.push(setTimeout(function(){if(EL===el)el.classList.add('out')},1600));
    TM.push(setTimeout(function(){if(EL===el){el.remove();EL=null}if(opts.end)opts.end()},2150));
  }
  RAF=requestAnimationFrame(frame);
  return T+2150;
}
ensureCss();
root.ROUE={bg:bg,icon:icon,play:play,stop:stop,actif:function(){return !!EL},subjects:SUBJ};
})(window);
