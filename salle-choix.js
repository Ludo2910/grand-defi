/* Choix des jeux en mode télécommande : carrousel, réglage du Parcours et route animée. */
(function(root){
'use strict';
/* miniatures 320x200 : une petite scène de jeu par jeu */
const R=(x,y,w,h,f,r=10,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${a}/>`;
const O=(x,y,r,f,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
const P=(d,f,a='')=>`<path d="${d}" fill="${f}" ${a}/>`;
const L=(d,s,w,a='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const X=(x,y,t,s=30,f='#1F3A5F',a='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-family="L,sans-serif" ${a}>${t}</text>`;
const I=(n,x,y,s,a='')=>`<image href="jeux/img/${n}.webp" x="${x}" y="${y}" width="${s}" height="${s}" ${a}/>`;
const W='#fff',N='#1F3A5F',J='#F2B01E',Rd='#e8505b',Bl='#3b82f6',Vt='#22a861',Vi='#8b5cf6',Gr='#D3E8F7';
const each=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('');
const M={
2:()=>R(0,0,320,200,'#5b3fb5',0)+each(4,k=>R(28+k*8,22+k*40,190,32,k<2?W:'#ffffff38',9)+(k<2?R(44+k*8,34+k*40,140-k*30,8,'#b9a7ee',4):'')+O(28+k*8+4,38+k*40,13,J)+X(32+k*8,45+k*40,5-k,19))+I('light-bulb',222,45,86),
3:()=>R(0,0,320,200,N,0)+I('fox',80,8,160)+each(24,k=>[2,3,8,9,14,21].includes(k)?'':R(62+(k%6)*33,12+(k/6|0)*44,31,42,[Bl,Vi,'#14b8a6',J,Rd][(k*7)%5],6)),
4:()=>R(0,0,320,200,'#13294a',0)+O(92,100,72,'#0a0f1c')+each(3,k=>O(92,100,60-k*12,'none','stroke="#ffffff22"'))+O(92,100,25,Rd)+O(92,100,5,W)+each(9,k=>{const h=[40,76,54,110,86,128,60,94,46][k];return R(186+k*13,100-h/2,8,h,k%2?'#ff7ab6':'#7ab8ff',4)}),
5:()=>R(0,0,320,200,'#2563c9',0)+['M','','I','S','','N'].map((c,k)=>R(18+k*48,74,42,56,c?W:'#ffffff40',8)+(c?X(39+k*48,115,c,36):R(27+k*48,116,24,5,W,2))).join('')+I('puzzle-piece',132,8,56)+each(6,k=>O(110+k*20,165,7,k<4?J:'#ffffff40')),
6:()=>R(0,0,320,200,'#1c7c54',0)+[[40,70,Bl,'5'],[125,115,Rd,'9'],[210,90,J,'7']].map(([x,h,c,n])=>R(x,185-h,70,h,c,10)+R(x+10,152-h,50,40,W,9,'transform="rotate(-6 '+(x+35)+' '+(172-h)+')"')+X(x+35,182-h,n,32)).join('')+I('money-bag',255,10,56),
7:()=>R(0,0,320,200,'#c2410c',0)+L('M30 130H290',W,10)+each(11,k=>L(`M${30+k*26} 122v16`,W,3))+[[75,Bl],[205,Vi],[258,Vt]].map(([x,c])=>P(`M${x} 122l-20-34a22 22 0 1 1 40 0z`,c)+O(x,78,8,W)).join('')+P('M165 140l-16 34h32z',J)+O(165,130,11,J,'stroke="#fff" stroke-width="4"')+X(165,50,'?',54,W),
8:()=>R(0,0,320,200,'#3b2a8c',0)+R(42,112,74,88,'#c9d3e6',8)+R(123,78,74,122,J,8)+R(204,134,74,66,'#d68a4c',8)+X(160,126,'1',40,N)+X(79,156,'2',34,N)+X(241,178,'3',30,N)+I('trophy',130,6,62)+I('frog',52,58,52)+I('fox',214,80,52),
9:()=>R(0,0,320,200,Rd,0)+R(78,14,164,172,W,16,'transform="rotate(-4 160 100)"')+R(92,30,136,34,N,9)+R(120,43,80,9,W,4)+each(4,k=>L(`M108 ${84+k*26}l12 12m0-12l-12 12`,Rd,5)+R(134,86+k*26,[78,56,86,64][k],9,'#c5d3e3',4))+I('megaphone',6,110,82)+I('hourglass-not-done',246,20,60),
10:()=>R(0,0,320,200,'#ffb35c',0)+R(36,22,218,156,W,14)+L('M70 140c10-60 40-80 66-50s44 34 60-8 30-20 30-20',N,7)+O(200,62,20,'none',`stroke="${J}" stroke-width="7"`)+L('M80 150h130',Vt,7)+I('pencil',210,92,100),
11:()=>R(0,0,320,200,'#d97706',0)+[-18,0,18].map((r,k)=>R(110,40,100,136,W,12,`transform="rotate(${r} 160 210)" stroke="${N}" stroke-width="3"`)).join('')+X(160,108,'?',56)+[[18,'1',Bl],[138,'2',Vi],[258,'3',Vt]].map(([x,n,c])=>O(x+22,26,20,c)+X(x+22,36,n,28,W)).join(''),
12:()=>R(0,0,320,200,'#be3d8a',0)+O(160,100,82,W)+[Bl,J,Vt,Rd,Vi,'#f97316'].map((c,k)=>{const a=k*Math.PI/3,b=a+Math.PI/3,p=t=>`${160+74*Math.cos(t)} ${100+74*Math.sin(t)}`;return P(`M160 100L${p(a)}A74 74 0 0 1 ${p(b)}z`,c)}).join('')+O(160,100,16,W)+P('M160 36l-14-30h28z',N)+I('game-die',14,120,66)+I('party-popper',244,20,66),
13:()=>R(0,0,320,200,'#0e8f9c',0)+P('M30 100L160 14l130 86v100H30z',W)+[['owl',56,108],['cat-face',128,82],['dog-face',200,108]].map(([n,x,y])=>I(n,x,y,64)).join('')+R(30,180,260,20,J,0),
14:()=>R(0,0,320,200,'#172338',0)+R(40,26,240,70,'#0a0f1c',20)+each(5,k=>O(70+k*45,61,17,k<4?Rd:'#3a2b34'))+P('M0 140h320v60H0z','#3a4a66')+each(8,k=>R(k*44+6,166,26,6,W,2))+I('racing-car',86,88,110)+each(3,k=>L(`M${34+k*8} ${132+k*16}h44`,J,6)),
15:()=>R(0,0,320,200,'#b8323d',0)+I('potato',86,50,140)+L('M196 66c14-34 42-30 46-48','#3b2b22',7)+each(8,k=>{const a=k*.785;return L(`M${244+14*Math.cos(a)} ${18+14*Math.sin(a)}l${13*Math.cos(a)} ${13*Math.sin(a)}`,J,5)})+I('fire',22,116,70)+I('fire',228,116,70),
16:()=>R(0,0,320,200,'#14243f',0)+[[0,Vt],[1,Rd],[2,J],[3,Bl]].map(([k,c])=>{const a=(k*90+2)*Math.PI/180,b=a+1.5,p=(r,t)=>`${160+r*Math.cos(t)} ${100+r*Math.sin(t)}`;return P(`M${p(92,a)}A92 92 0 0 1 ${p(92,b)}L${p(36,b)}A36 36 0 0 0 ${p(36,a)}z`,c,k==3?'':'opacity=".45"')}).join('')+X(160,113,'4',38,W),
17:()=>R(0,0,320,200,'#14532d',0)+R(26,26,40,150,'#0006',12)+R(32,76,28,94,J,8)+R(32,120,28,50,Vt,8)+O(160,104,66,Rd,'stroke="#fff" stroke-width="10"')+X(160,118,'STOP',40,W)+each(4,k=>O(268,160-k*16,24,J,'stroke="#a86f00" stroke-width="4"'))+I('gem-stone',240,20,56),
18:()=>R(0,0,320,200,'#6d28d9',0)+O(160,108,74,'#ffffff1f')+[[160,26],[250,108],[160,190],[70,108]].map(([x,y],k)=>I('chair',x-30,y-32,60)).join('')+I('musical-note',126,72,70),
19:()=>R(0,0,320,200,'#7cc4ee',0)+P('M10 200L132 52l70 90 34-40 80 98z','#2f4f7f')+P('M132 52l-30 37 20-6 14 12 14-10 12 10z',W)+L('M132 52V14',N,5)+P('M132 14l40 12-40 13z',Rd)+[[50,90,Bl],[266,66,J],[286,40,Vt]].map(([x,h,c])=>R(x-8,190-h,16,h,c,6)).join('')+I('crown',186,10,52),
20:()=>R(0,0,320,200,'#2a2150',0)+R(98,20,124,180,'#8a5a3b',14)+R(112,34,96,70,'#74482d',8)+R(126,118,68,52,'#1c1430',8)+each(4,k=>O(138+k*15,134,6,k<3?Vt:W)+R(133+k*15,148,11,14,'#ffffff55',3))+I('key',22,104,70)+I('hourglass-not-done',240,34,66),
21:()=>R(0,0,320,200,'#3a1430',0)+R(50,18,220,18,'#0007',9)+R(53,21,132,12,Rd,6)+I('dragon',84,38,150)+[Bl,J,Vt,Vi].map((c,k)=>R(18+k*75,172,60,40,c,12)).join('')+I('fire',220,74,60),
22:()=>R(0,0,320,200,'#a9764f',0)+[[24,24,-7,'fox'],[126,70,4,'cat-face'],[226,22,8,'owl']].map(([x,y,r,n])=>`<g transform="rotate(${r} ${x+35} ${y+45})">${R(x,y,72,92,W,5)}${I(n,x+8,y+10,56)}${O(x+36,y+4,6,Rd)}</g>`).join('')+L('M60 28L162 74L262 26',Rd,4)+I('magnifying-glass-tilted-left',20,112,80),
23:()=>R(0,0,320,200,'#283a5e',0)+[0,1,2,3,4].map(k=>{const x=40+k*60,c=k==2?Rd:'#cfe0f2';return O(x,82,22,c)+P(`M${x-27} 164c0-70 54-70 54 0z`,c)}).join('')+X(160,94,'?',34,W)+R(0,164,320,36,'#1b2942',0),
24:()=>R(0,0,320,200,'#0f9f95',0)+P('M30 46q65-22 130 6q65-28 130-6v120q-65-18-130 8q-65-26-130-8z',W)+L('M160 52v122','#c5d3e3',4)+each(4,k=>R(52,70+k*22,86,8,'#c5d3e3',4))+O(226,108,36,Vt)+L('M208 108l13 14 24-27',W,10),
25:()=>R(0,0,320,200,'#1d6fb8',0)+[[J,200,'1'],[W,150,'2'],['#d68a4c',112,'3']].map(([c,w,n],k)=>R(62,42+k*50,w+20,36,'#ffffff30',10)+R(62,42+k*50,w,36,c,10)+O(40,60+k*50,19,W)+X(40,69+k*50,n,25)).join('')+I('graduation-cap',236,6,70),
26:()=>R(0,0,320,200,'#46178f',0)+R(24,14,272,44,W,10)+R(72,31,176,10,'#c7b8e8',5)+[[Rd,'M0-13L13 11H-13z'],[Bl,'M0-14L14 0 0 14-14 0z'],[J,'M-12 0a12 12 0 1 0 24 0a12 12 0 1 0-24 0'],[Vt,'M-11-11h22v22h-22z']].map(([c,d],k)=>{const x=24+(k%2)*140,y=80+(k/2|0)*56;return R(x,y,132,48,c,10)+`<path transform="translate(${x+26} ${y+24})" d="${d}" fill="#fff"/>`+R(x+50,y+20,60,9,'#ffffffaa',4)}).join(''),
27:()=>R(0,0,320,200,'#0b7a8c',0)+R(26,24,110,152,W,10)+each(7,k=>R(42,44+k*18,[78,64,80,54,74,82,46][k],7,'#c5d3e3',3))+L('M152 100h34m-12-14l14 14-14 14',J,9)+[0,1,2].map(k=>R(204,36+k*46,94,36,[Bl,Vi,Vt][k],10)+X(251,63+k*46,'?',26,W)).join(''),
28:()=>R(0,0,320,200,'#0a6b5a',0)+R(22,34,128,132,Vt,16)+R(170,34,128,132,Rd,16)+X(86,112,'VRAI',34,W)+X(234,112,'FAUX',34,W)+I('balance-scale',116,4,88),
29:()=>R(0,0,320,200,'#4a2a9e',0)+R(20,22,170,58,W,18)+P('M44 80l-8 22 28-22z',W)+R(40,44,110,9,'#c7b8e8',5)+R(130,102,170,58,'#ffd23f',18)+P('M276 160l8 22-28-22z','#ffd23f')+X(228,142,'?',44,N)+I('megaphone',22,112,70),
30:()=>R(0,0,320,200,'#a8340f',0)+each(5,k=>{const h=[36,70,128,56,28][k];return R(28+k*54,176-h,42,h,[Bl,Vt,J,Vi,Rd][k],10)})+I('crown',108,14,66),
31:()=>R(0,0,320,200,'#1b2f7a',0)+each(3,k=>R(20+k*100,46,86,108,W,14)+X(63+k*100,118,String(k+1),52,N))+L('M142 60l58 78m0-78l-58 78',Rd,12,'transform="translate(0 0)"')+I('monkey-face',236,10,52),
32:()=>R(0,0,320,200,'#a85f06',0)+R(30,24,170,152,W,14)+L('M54 130q22-74 44-18t50-48',Rd,9)+L('M58 150h110',Bl,7)+I('pencil',186,26,110)+I('artist-palette',216,110,80),
33:()=>R(0,0,320,200,'#14407a',0)+each(3,k=>each(k+1,i=>R(160-(k*31)+i*62-(k*0)-0,40+k*50,56,42,[J,Vt,Bl][k],8)))+X(160,74,'A',28,N)+I('puzzle-piece',250,120,60),
34:()=>R(0,0,320,200,'#4a2a9e',0)+each(4,k=>R(30+k*66,150-k*34,54,26+k*34,[Rd,J,Vt,Bl][k],10)+O(57+k*66,138-k*34,15,W)+X(57+k*66,146-k*34,String(k+1),20))+I('ladder',250,4,66),
35:()=>R(0,0,320,200,'#0f4f7a',0)+L('M24 140h272',W,6)+each(7,k=>O(40+k*40,140,9,[Rd,J,Vt,Bl,Vi,J,Rd][k]))+I('bullseye',116,24,88)+L('M160 120v36',J,6),
36:()=>R(0,0,320,200,'#a14d0c',0)+R(30,30,260,84,W,18)+X(160,92,'7 × 8',50,N)+R(30,128,120,46,J,14)+R(170,128,120,46,'#ffe9b8',14)+X(90,162,'56',32,N)+X(230,162,'?',32,N)+I('stopwatch',246,2,56),
37:()=>R(0,0,320,200,'#3d1f86',0)+O(160,86,46,'#8b5cf6')+X(160,106,'?',68,W)+R(40,152,240,14,'#c7b8e8',7)+R(40,174,160,14,'#c7b8e8',7)+I('magnifying-glass-tilted-left',238,6,64),
38:()=>R(0,0,320,200,'#8f2354',0)+R(28,30,116,96,W,16)+R(176,30,116,96,W,16)+X(86,98,'A',64,Rd)+X(234,98,'B',64,Bl)+R(28,146,176,22,J,11)+R(28,174,60,14,'#f3b3cd',7)+I('balance-scale',236,134,60),
39:()=>R(0,0,320,200,'#5b2a9a',0)+O(160,70,40,'#ffd9a8')+X(160,96,'?',64,N)+R(40,128,240,20,'#d9c8f2',10)+R(40,156,170,20,'#d9c8f2',10)+I('crystal-ball',236,8,72),
40:()=>R(0,0,320,200,'#14204d',0)+X(160,118,'10:00',74,J)+R(50,138,220,10,'#3d4f94',5)+R(50,138,196,10,Rd,5)+I('stopwatch',246,6,60),
41:()=>R(0,0,320,200,'#1d6f6a',0)+R(24,34,86,40,W,10)+R(118,34,86,40,W,10)+R(212,34,86,40,W,10)+R(24,84,86,40,W,10)+R(118,84,86,40,'none',10,`stroke="${J}" stroke-width="4" stroke-dasharray="8 6"`)+X(161,118,'?',36,J)+R(212,84,86,40,W,10)+I('hourglass-not-done',130,138,56),
42:()=>R(0,0,320,200,'#c2410c',0)+O(70,70,34,W)+O(160,70,34,W)+O(250,70,34,W)+O(160,150,34,J)+X(160,162,'?',44,N)+I('magnifying-glass-tilted-left',236,110,72),
43:()=>R(0,0,320,200,'#0b5f50',0)+[0,1,2,3,4,5].map(k=>R(24+k*45,60,40,52,W,9)+X(44+k*45,98,'MOTS'[k]||'A',32,N)).join('')+R(60,132,200,14,'#7fd3c2',7)+R(60,156,130,14,'#7fd3c2',7)+I('open-book',240,128,64),
44:()=>R(0,0,320,200,'#9b2a22',0)+R(20,70,84,48,W,24)+R(118,70,84,48,W,24)+R(216,70,84,48,W,24)+L('M104 94h14M202 94h14',J,6)+X(62,104,'CHAT',26,N)+X(160,104,'TOIT',26,N)+X(258,104,'TAPIS',24,N)+I('fire',140,126,64),
45:()=>R(0,0,320,200,'#1d3a9c',0)+X(160,98,'R A E B R',46,W)+L('M70 124c30 24 150 24 180 0',J,6)+X(160,170,'BREAR',30,J)+I('puzzle-piece',246,6,58),
46:()=>R(0,0,320,200,'#5a2a8a',0)+R(24,50,120,100,W,16)+R(176,50,120,100,W,16)+X(84,112,'<',64,Rd)+X(236,112,'>',64,Vt)+X(160,112,'VS',34,J)+I('trophy',130,4,52),
47:()=>R(0,0,320,200,'#8f4410',0)+R(24,40,272,100,W,16)+X(160,104,'Qui ___ bien',34,N)+R(120,114,80,5,J,3)+I('pencil',236,126,64),
48:()=>R(0,0,320,200,'#33208f',0)+[2,4,8,16].map((n,k)=>R(16+k*60,70,52,52,W,10)+X(42+k*60,106,String(n),n>9?24:30,N)).join('')+R(256,70,52,52,J,10)+X(282,108,'?',32,N)+I('light-bulb',128,6,56),
49:()=>R(0,0,320,200,'#0b3f8a',0)+X(160,74,'347',62,J)+[25,50,3,7,8,2].map((n,k)=>R(14+k*50,112,44,46,n>9?Bl:W,9)+X(36+k*50,144,String(n),n>9?20:24,n>9?W:N)).join(''),
50:()=>R(0,0,320,200,'#8f2a0d',0)+X(160,96,'6  3  2 = 20',40,W)+R(68,62,30,44,J,7)+X(83,96,'?',30,N)+R(138,62,30,44,J,7)+X(153,96,'?',30,N)+[['+',Rd],['−',Bl],['×',J],['÷',Vt]].map(([o,c],k)=>R(30+k*68,128,56,48,c,10)+X(58+k*68,163,o,32,W)).join(''),
51:()=>R(0,0,320,200,'#4a1d63',0)+R(24,34,200,100,W,18)+P('M60 134l-10 26 34-26z',W)+X(124,96,'Qui suis-je ?',26,N)+O(258,96,40,'#8e44ad')+X(258,112,'?',50,W),
52:()=>R(0,0,320,200,'#124a6e',0)+X(110,124,'?',110,J)+R(196,40,100,50,W,12)+X(246,74,'↑ 42',26,N)+R(196,110,100,50,W,12)+X(246,144,'↓ 87',26,N),
53:()=>R(0,0,320,200,'#5e1610',0)+each(4,k=>O(64+k*64,70,24,W)+X(64+k*64,80,'?',26,N))+X(160,150,'1 4 2 6   ●●○',30,W)+I('key',250,130,56),
54:()=>R(0,0,320,200,'#6e2c00',0)+R(128,24,64,40,J,8)+X(160,52,'?',26,N)+R(94,72,64,40,W,8)+X(126,100,'9',24,N)+R(162,72,64,40,W,8)+X(194,100,'11',24,N)+each(3,k=>R(60+k*68,120,64,40,W,8)+X(92+k*68,148,['4','5','6'][k],24,N)),
55:()=>R(0,0,320,200,'#145a32',0)+I('red-apple',20,24,48)+I('red-apple',72,24,48)+X(156,62,'= 10',34,W)+I('red-apple',20,104,48)+I('banana',72,104,48)+X(156,142,'= 8',34,W)+I('balance-scale',224,60,84),
56:()=>R(0,0,320,200,'#17202a',0)+R(20,24,280,36,W,9)+R(20,68,200,36,W,9)+R(28,38,200,8,'#9aa5b1',4)+R(28,82,140,8,'#9aa5b1',4)+R(20,126,84,52,Vt,12)+X(62,160,'V',30,W)+R(118,126,84,52,Rd,12)+X(160,160,'F',30,W)+R(216,126,84,52,'#7f8c8d',12)+X(258,160,'?',30,W),
57:()=>R(0,0,320,200,'#7e5109',0)+R(24,30,120,140,W,14)+R(24,30,120,36,Rd,14)+R(24,52,120,14,Rd,0)+X(84,128,'100',44,N)+I('alarm-clock',176,46,110),
58:()=>R(0,0,320,200,'#0b5345',0)+R(14,30,92,44,Rd,12)+X(60,59,'Boule',22,W)+R(114,30,92,44,Bl,12)+X(160,59,'Flocon',22,W)+R(214,30,92,44,Vt,12)+X(260,59,'Bonhomme',17,W)+L('M60 82l100 40M160 82v40M260 82l-100 40',W,4)+R(104,124,112,50,J,14)+X(160,158,'?',34,N),
59:()=>R(0,0,320,200,'#7a1d4c',0)+R(16,16,288,168,W,14)+O(60,60,20,Rd)+P('M120 40l22 38h-44z',Bl)+R(172,42,36,36,J,6)+P('M250 40l22 38h-44z',Bl)+O(70,140,20,Vt)+P('M150 118l22 38h-44z',Bl)+R(214,124,36,36,Rd,6)+O(272,150,16,J),
60:()=>R(0,0,320,200,'#a33d00',0)+[0,1,2].map(k=>R(20,36+k*46,250,30,'rgba(255,255,255,.18)',15)+R(262,40+k*46,8,22,W,3)).join('')+O(200,51,15,J)+O(150,97,15,Rd)+O(110,143,15,Bl)+I('mobile-phone',232,96,70)+L('M222 110l-14 -8M222 130l-16 0M224 150l-14 8',W,5),
61:()=>R(0,0,320,200,'#0b6b62',0)+O(160,100,74,'rgba(255,255,255,.14)')+O(160,100,74,'none','stroke="#fff" stroke-width="5"')+O(182,88,24,'none','stroke="#F2B01E" stroke-width="5" stroke-dasharray="8 7"')+O(188,92,12,'#3ddc84'),
62:()=>R(0,0,320,200,'#8a1d5a',0)+R(24,34,120,132,W,14)+R(34,44,100,92,'#f3efe6',10)+I('banana',46,48,78)+R(176,34,120,132,W,14)+R(186,44,100,92,'#e4e7f3',10)+X(236,112,'?',54,'#b8bfd8')+I('camera',236,118,72),
63:()=>R(0,0,320,200,'#4c1d95',0)+X(160,70,'STATUE !',40,J)+I('musical-note',30,100,70)+L('M28 108l70 70',Rd,8)+O(200,140,38,W)+O(188,132,6,N)+O(212,132,6,N)+R(186,150,28,6,N,3),
64:()=>R(0,0,320,200,'#8f1d2a',0)+R(90,0,140,200,'#3a3f55',0)+R(156,10,8,30,W,3)+R(156,70,8,30,W,3)+R(156,130,8,30,W,3)+P('M118 60l14 26h-28z','#ff7a1a')+P('M200 20l14 26h-28z','#ff7a1a')+I('racing-car',120,110,80),
65:()=>R(0,0,320,200,'#123d7a',0)+O(160,150,110,'#2f7fd6')+I('fishing-pole',40,20,110)+I('tropical-fish',170,90,90),
66:()=>R(0,0,320,200,'#0f6b3c',0)+O(160,100,80,N)+O(160,100,58,Bl)+O(160,100,38,Rd)+O(160,100,18,J)+O(174,90,7,'#3ddc84','stroke="#fff" stroke-width="3"')+O(140,116,7,'#ff6fa5','stroke="#fff" stroke-width="3"'),
67:()=>R(0,0,320,200,'#6b4410',0)+R(70,20,180,160,'#f4e7c5',14)+L('M100 20v110h60M130 50h90M190 50v100M220 90v90',"#8a5a2b",9)+O(230,160,12,N)+O(200,110,10,Rd)+O(110,150,10,'#c9cfe6'),
68:()=>R(0,0,320,200,'#a31d2a',0)+I('balloon',100,14,120)+L('M70 160a90 40 0 1 0 180 0',W,5,'stroke-dasharray="10 10"'),
69:()=>R(0,0,320,200,'#8a5a00',0)+X(160,64,'Jacques a dit :',24,W)+X(160,112,'RETOURNE-LE !',32,J)+I('mobile-phone',128,124,64),
70:()=>R(0,0,320,200,'#0b3f80',0)+R(0,110,320,90,'#3fa0e8',0)+I('canoe',80,60,160)+L('M40 140c20-10 40 10 60 0s40 10 60 0 40 10 60 0 40 10 60 0',W,4),
};
const mini=n=>`<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">${M[n]()}</svg>`;

var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var safe=function(n){return M[n]?mini(n):''};
function css(){
  if(document.getElementById('cxCss'))return;
  var s=document.createElement('style');s.id='cxCss';s.textContent=`
.cx{position:fixed;inset:0;z-index:5;background:#D3E8F7;overflow:hidden;color:#1F3A5F;font-family:Lilita,system-ui,sans-serif}
.cx.road{background:#8fcf7a}
.cx-st{position:absolute;left:50%;top:50%;width:1366px;height:768px}
.cx.in .cx-st>.cx-v{animation:cxin .45s ease both}
.cx-v{position:absolute;inset:0}
.cx button{font-family:Lilita,system-ui,sans-serif;font-weight:400;color:#1F3A5F;background:#fff;border:0;cursor:pointer;padding:0;line-height:1.1}
.cx h1{position:absolute;left:44px;top:30px;margin:0;font:400 44px Lilita,sans-serif;color:#1F3A5F}
.cx-top{position:absolute;right:40px;top:26px;display:flex;gap:14px;align-items:center;z-index:45;font-size:24px}
.cx-top span,.cx-top button{background:#fff;border-radius:18px;padding:13px 22px;box-shadow:0 6px 0 #0002;font-size:24px}
.cx-top .dk{background:#1F3A5F;color:#fff}
.cx-t{position:absolute;left:443px;top:112px;width:480px;height:400px;border-radius:36px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 10px 0 #0002;transition:transform .55s cubic-bezier(.3,1.3,.5,1),opacity .4s}
.cx-t svg{width:480px;height:300px;flex:none;display:block}
.cx-t b{font-weight:400;font-size:38px;flex:1;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 16px;color:#fff;background:var(--c)}
.cx .cx-ar{position:absolute;top:268px;width:86px;height:86px;border-radius:50%;font-size:52px;box-shadow:0 7px 0 #0002;z-index:30}
.cx .cx-go{font-size:36px;background:#F2B01E;border-radius:22px;padding:14px 56px;box-shadow:0 7px 0 #0003}
.cx .cx-play{position:absolute;left:563px;top:546px;width:240px;padding:14px 0;z-index:40}
.cx-tabs{position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;gap:12px}
.cx .cx-tabs button{font-size:25px;border-radius:20px;padding:15px 22px;box-shadow:0 6px 0 #0002;transition:transform .25s}
.cx .cx-tabs button.on{background:var(--c);color:#fff;transform:translateY(-10px)}
.cx .cx-back{position:absolute;left:40px;top:28px;width:96px;height:66px;border-radius:20px;font-size:40px;box-shadow:0 6px 0 #0002;z-index:9}
.cx-cfg h1,.cx-menu h1{left:164px}
.cx-cats{position:absolute;left:44px;right:44px;top:112px;display:flex;gap:16px}
.cx .cx-cats button{flex:1;height:100px;border-radius:26px;font-size:24px;padding:0 8px;box-shadow:0 7px 0 #0002;opacity:.55;transition:.2s}
.cx .cx-cats button.on{background:var(--c);color:#fff;opacity:1;transform:translateY(-6px)}
.cx-dur{position:absolute;left:0;right:0;top:226px;display:flex;justify-content:center;gap:20px}.cx-dif{position:absolute;left:0;right:0;top:344px;display:flex;justify-content:center;gap:20px}.cx-cap{position:absolute;left:0;right:0;top:312px;text-align:center;font-size:22px;font-weight:800;color:#1F3A5F}
.cx .cx-dur button,.cx .cx-dif button{width:190px;height:76px;border-radius:24px;font-size:32px;box-shadow:0 7px 0 #0002}.cx .cx-dur button.on,.cx .cx-dif button.on{background:#1F3A5F;color:#fff}.cx .cx-dif button{width:230px}:root .cx button.cx-go.off{background:#9fb3d6;color:#eef4ff;box-shadow:none}
.cx-sel{position:absolute;left:44px;right:44px;top:444px;height:190px;display:flex;flex-wrap:wrap;gap:14px;align-content:center;justify-content:center}
.cx-sel div{display:flex;align-items:center;justify-content:center;background:#fff;font-size:52px;width:130px;height:80px;border-radius:16px;overflow:hidden;box-shadow:0 5px 0 #0002;animation:cxpop .4s cubic-bezier(.2,.9,.3,1.4) both}
.cx-sel svg,.cx-stop svg{width:100%;height:100%;display:block}
.cx-foot{position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;align-items:center;gap:36px;font-size:34px}
.cx-road>svg{position:absolute;inset:0;width:1366px;height:768px}
.cx-stop{position:absolute;width:172px;height:116px;margin:-58px 0 0 -86px;border-radius:20px;background:#fff;box-shadow:0 8px 0 #0003;display:flex;align-items:center;justify-content:center;font-size:56px;padding:6px;box-sizing:border-box;z-index:3}
.cx-stop svg{border-radius:15px}
.cx-stop.on{animation:cxflip .6s ease both}
.cx-pawn{position:absolute;left:0;top:0;filter:drop-shadow(0 6px 3px #0005)}.cx-pawn svg{width:100%;height:100%;display:block}.cx-pawn.go{transition:transform .7s cubic-bezier(.3,1.3,.5,1)}
.cx-stop.done{opacity:.75}
.cx .cx-quit{position:absolute;right:40px;top:28px;z-index:40;font-size:24px;border-radius:18px;padding:13px 22px;box-shadow:0 6px 0 #0002}
.cx-name{position:absolute;left:50%;top:26px;transform:translateX(-50%);background:#1F3A5F;color:#fff;border-radius:22px;padding:12px 40px;font-size:40px;white-space:nowrap;z-index:9}
.cx-road .cx-go{position:absolute;right:40px;bottom:30px;z-index:9;animation:cxpop .5s both}
.cx .tv-toasts{position:absolute;left:0;right:0;bottom:110px;z-index:60;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}
.cx .tv-toast{display:flex;align-items:center;gap:10px;background:#1F3A5F;color:#fff;border-radius:18px;padding:10px 24px;font-size:20px;animation:cxpop .3s}.cx .tv-toast svg{width:36px;height:36px}
.cx-wipe{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;color:#fff;font:400 7vmin Lilita,sans-serif;pointer-events:none;animation:cxwipe 1.3s cubic-bezier(.6,0,.2,1) both}
.cx-wipe svg{width:min(70vw,100vh);aspect-ratio:8/5;border-radius:30px;box-shadow:0 14px 0 #0003}
.cx.cu{background:radial-gradient(circle at 50% 40%,#3d5f8f,#1F3A5F 70%)}
.cu-floor{position:absolute;left:-600px;right:-600px;top:660px;height:600px;background:#b9784b;border-top:10px solid #d39a6b}
.cu-curt{position:absolute;top:-500px;width:1290px;height:1800px;background:repeating-linear-gradient(90deg,#c9364a 0 55px,#a82a3d 55px 100px);transition:transform .9s ease-in-out;z-index:5}
.cu-curt.l{right:682px}.cu-curt.r{left:682px}
.cx-intro.open .cu-curt.l{transform:translateX(-640px)}.cx-intro.open .cu-curt.r{transform:translateX(640px)}
.cu-card{position:absolute;left:403px;top:110px;width:560px;border-radius:34px;overflow:hidden;box-shadow:0 14px 0 #0003;background:var(--c);opacity:0;transform:scale(.6);transition:transform .9s cubic-bezier(.3,1.35,.5,1) .3s,opacity .1s}
.cu-card svg{width:560px;height:350px;display:block}.cu-card b{display:block;font-weight:400;font-size:50px;color:#fff;text-align:center;padding:18px}
.cx-intro.open .cu-card{opacity:1;transform:none}
.cu-num{position:absolute;left:583px;top:220px;width:200px;height:200px;border-radius:50%;background:#F2B01E;font-size:140px;display:flex;align-items:center;justify-content:center;z-index:9;box-shadow:0 12px 0 #0003;transform:scale(0)}
.cu-num.pop{transform:none;animation:cunum .45s cubic-bezier(.3,1.35,.5,1)}
.cu-m{position:absolute;z-index:8;animation:cuup .6s cubic-bezier(.3,1.35,.5,1) both,cuhop .55s ease-in-out infinite alternate}.cu-m canvas,.cu-m svg{width:100%!important;height:100%!important}
.cx-intro .cx-top button{font-size:24px}
@keyframes cunum{from{transform:scale(1.6) rotate(-25deg)}}
@keyframes cuup{from{transform:translateY(220px)}}
@keyframes cuhop{to{translate:0 -24px}}
@keyframes cxwipe{0%{clip-path:circle(0 at 50% 75%)}35%,75%{clip-path:circle(150% at 50% 75%);opacity:1}100%{clip-path:circle(150% at 50% 75%);opacity:0}}
@keyframes cxin{from{opacity:0;transform:scale(1.06)}}
@keyframes cxpop{from{opacity:0;transform:scale(.5)}}
@keyframes cxflip{0%{transform:rotateY(90deg) scale(.9)}100%{transform:rotateY(0) scale(1.12)}}`;
  document.head.appendChild(s);
}
function fit(){var st=document.querySelector('.cx-st');if(st)st.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/1366,innerHeight/768)+')'}
addEventListener('resize',fit);
/* pose un écran ; l'animation d'entrée ne joue qu'en arrivant sur cet écran */
function frame(el,name,html,cls){
  css();var was=el.querySelector('.cx');var same=was&&was.getAttribute('data-n')===name;
  el.innerHTML='<div class="cx '+(cls||'')+(same?'':' in')+'" data-n="'+name+'"><div class="cx-st"><div class="cx-v cx-'+name+'">'+html+'</div></div><div class="tv-toasts" id="tvToasts"></div></div>';
  fit();return same;
}
function top(o,extra){return '<div class="cx-top">'+(extra||'')+'<span>Code '+esc(o.code)+'</span><button data-t="join" data-cnt="1">'+o.n+' joueur'+(o.n>1?'s':'')+' ＋</button><button data-t="quit">'+(o.ask?'Confirmer : quitter':'✕ Quitter')+'</button></div>'}
/* ---- carrousel ---- */
var cur=null;
function place(){
  if(!cur)return;var n=cur.cards.length,i=cur.T.menuIdx;
  cur.cards.forEach(function(c,k){var d=((k-i)%n+n)%n;if(d>n/2)d-=n;var a=Math.abs(d);
    c.style.transform='translateX('+(d*(a>1?318:380))+'px) scale('+(a?a>1?.45:.66:1)+')';c.style.opacity=a>2?0:a>1?.6:1;c.style.zIndex=10-a;
    c.setAttribute('data-t',a?'cfoc':'game');c.setAttribute('data-v',a?k:c.getAttribute('data-num'))});
  var p=cur.el.querySelector('.cx-play');if(p)p.setAttribute('data-v',cur.cards[i].getAttribute('data-num'));
}
function move(d){if(!cur||!document.contains(cur.el.querySelector('.cx-menu')))return;var n=cur.cards.length;cur.T.menuIdx=(cur.T.menuIdx+d+n)%n;place()}
function focus(k){if(!cur)return;cur.T.menuIdx=+k;place()}
/* o : {T, code, n, ask, cats:[{k,n,c,g:[{id,n}]}]} */
function menu(el,o){
  var T=o.T,C=o.cats.filter(function(c){return c.k===T.menuCat})[0]||o.cats[0];
  if(T.menuCat!==C.k){T.menuCat=C.k;T.menuIdx=0}
  T.menuIdx=Math.min(T.menuIdx||0,C.g.length-1);
  var fresh=!cur||cur.cat!==C.k||!el.querySelector('.cx-menu');
  var cards=C.g.map(function(g){return '<button class="cx-t" data-num="'+g.id+'" style="--c:'+C.c+(fresh?';transform:translateY(-640px)':'')+'">'+safe(g.id)+'<b>'+esc(g.n)+'</b></button>'}).join('');
  var tabs=o.cats.map(function(c){return '<button style="--c:'+c.c+'" class="'+(c.k===C.k?'on':'')+'" data-t="cat" data-v="'+c.k+'">'+esc(c.n)+'</button>'}).join('');
  var one=C.g.length<2;
  frame(el,'menu','<h1>Choisir un jeu</h1>'+top(o,'<button class="dk" data-t="plat">Plateau</button><button class="dk" data-t="par">Parcours au hasard</button>')+cards+
    (one?'':'<button class="cx-ar" style="left:60px" data-t="cmove" data-v="-1">‹</button><button class="cx-ar" style="right:60px" data-t="cmove" data-v="1">›</button>')+
    '<button class="cx-go cx-play" data-t="game">Jouer</button><div class="cx-tabs">'+tabs+'</div><button class="cx-back" data-t="lobby" aria-label="Retour au salon">‹</button>');
  cur={el:el,T:T,cat:C.k,cards:[].slice.call(el.querySelectorAll('.cx-t'))};
  if(fresh){var me=cur;me.el.offsetWidth;setTimeout(function(){if(cur===me)place()},30)}else{cur.cards.forEach(function(c){c.style.transition='none'});place();el.offsetWidth;cur.cards.forEach(function(c){c.style.transition=''})}
  var sx=null,st=el.querySelector('.cx-st');
  st.onpointerdown=function(e){sx=e.clientX};st.onpointerup=function(e){if(sx!=null&&Math.abs(e.clientX-sx)>60)move(e.clientX<sx?1:-1);sx=null};
}
/* ---- réglage du parcours ---- */
function config(el,o){
  var cats=o.cats.map(function(c){return '<button style="--c:'+c.c+'" class="'+(o.on.indexOf(c.k)>=0?'on':'')+'" data-t="pcat" data-v="'+c.k+'">'+esc(c.n)+'</button>'}).join('');
  var dur=[15,30,45,60].map(function(m){return '<button class="'+(m===o.min?'on':'')+'" data-t="pmin" data-v="'+m+'">'+(m<60?m+' min':'1 h')+'</button>'}).join('');
  var dif=['Facile','Moyen','Difficile'].map(function(d){return '<button class="'+(d===o.diff?'on':'')+'" data-t="pdiff" data-v="'+d+'">'+d+'</button>'}).join('');
  var sel=o.list.map(function(n,k){return '<div style="animation-delay:'+(k*.05)+'s">?</div>'}).join('');
  frame(el,'cfg','<button class="cx-back" data-t="menu">‹</button><h1>Parcours au hasard</h1>'+top(o)+'<div class="cx-cats">'+cats+'</div><div class="cx-dur">'+dur+'</div><div class="cx-cap">Difficulté de tous les jeux</div><div class="cx-dif">'+dif+'</div><div class="cx-sel">'+sel+'</div><div class="cx-foot"><span>'+(o.diff?o.list.length+' jeux · environ '+(o.list.length*6)+' min':'Choisis la difficulté')+'</span><button class="cx-go'+(o.diff?'':' off')+'" data-t="plaunch">C\'est parti</button></div>');
}
/* ---- la route ---- */
var D='M-60 650C120 690 330 690 390 560S250 400 170 330S150 150 330 180S520 340 640 300S690 130 870 150S1080 180 1190 250S1270 430 1120 440S860 370 750 460S760 650 940 640S1150 560 1240 620';
function road(el,o){
  if(el.querySelector('.cx-road[data-m="'+o.done+'"]'))return;
  var trees=[[70,90],[560,120],[480,700],[660,560],[1300,80],[1310,540],[880,300],[60,500],[470,430],[1010,70]].map(function(p,k){return '<g transform="translate('+p[0]+' '+p[1]+')"><ellipse cy="30" rx="34" ry="10" fill="#0002"/><rect x="-5" y="20" width="10" height="16" fill="#8a5a3b"/><circle r="'+(24+k%3*7)+'" fill="'+(k%2?'#4f9e52':'#5fb060')+'"/></g>'}).join('');
  frame(el,'road','<svg viewBox="0 0 1366 768">'+trees+'<ellipse cx="520" cy="560" rx="70" ry="40" fill="#7cc4ee"/><ellipse cx="1000" cy="330" rx="56" ry="32" fill="#7cc4ee"/><path d="'+D+'" fill="none" stroke="#f4e7c5" stroke-width="86" stroke-linecap="round"/><path d="'+D+'" fill="none" stroke="#59657a" stroke-width="68" stroke-linecap="round"/><path class="cx-way" d="'+D+'" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="20 22"/></svg>'+(o.done?'<button class="cx-quit" data-t="quit">'+(o.ask?'Confirmer : quitter':'✕ Quitter')+'</button>':'<button class="cx-back" data-t="par">‹</button>')+'<div class="cx-name">'+(o.done?'Et maintenant ?':'C\'est parti')+'</div>','road');
  var v=el.querySelector('.cx-road'),path=v.querySelector('.cx-way'),len=path.getTotalLength(),list=o.list,n=list.length,m=o.done;
  v.setAttribute('data-m',m);
  var at=list.map(function(g,k){return len*(.09+(n>1?k*.89/(n-1):.45))});
  /* seuls les jeux déjà atteints sont découverts */
  var stops=at.map(function(s,k){var p=path.getPointAtLength(s),d=document.createElement('div');d.className='cx-stop'+(k<m?' done':'');d.style.left=p.x+'px';d.style.top=p.y+'px';d.innerHTML=k<m?safe(list[k]):'?';v.appendChild(d);return d});
  /* toutes les mascottes en jeu, à la file sur la route puis regroupées à l'étape */
  var np=o.pawns.length,size=np<=4?84:np<=8?70:np<=16?54:40,gap=Math.max(9,Math.min(size*.7,520/np));
  var pawns=o.pawns.map(function(h,i){var d=document.createElement('div');d.className='cx-pawn';d.style.width=d.style.height=size+'px';d.style.margin=(-size*.8)+'px 0 0 '+(-size/2)+'px';d.style.zIndex=8+np-i;d.innerHTML=h;v.appendChild(d);return d});
  /* rassemblement : une grille sous (ou au-dessus de) la carte de l'étape */
  function camp(s){
    var p=path.getPointAtLength(s),cols=Math.min(np,np>20?12:8),cell=size*.9,rows=Math.ceil(np/cols),w=cols*cell;
    var x0=Math.max(8,Math.min(1358-w,p.x-w/2)),y0=p.y<520?p.y+76+size*.8:p.y-72-(rows-1)*cell-size*.2;
    return pawns.map(function(d,i){var r=Math.floor(i/cols),inRow=Math.min(cols,np-r*cols);return{x:x0+(w-inRow*cell)/2+(i%cols+.5)*cell,y:y0+r*cell}});
  }
  function put(d,x,y,flip){d.style.transform='translate('+x+'px,'+y+'px) scaleX('+(flip?-1:1)+')'}
  var from=m?at[m-1]:0,to=at[m],start=m?camp(from):null;
  function file(pos,i,u){
    var s=Math.max(0,pos-i*gap),p=path.getPointAtLength(s),q=path.getPointAtLength(s+4),side=np>6?(i%2?14:-14):0;
    return{x:p.x,y:p.y+side-Math.abs(Math.sin(u*16+i))*9,flip:q.x<p.x};
  }
  pawns.forEach(function(d,i){var p=start?start[i]:file(from,i,0);put(d,p.x,p.y)});
  var nm=v.querySelector('.cx-name'),dur=Math.max(1600,(to-from)*4),t0;
  setTimeout(function(){
    if(!v.isConnected)return;t0=Date.now();
    var tm=setInterval(function(){
      if(!v.isConnected){clearInterval(tm);return}
      var u=Math.min(1,(Date.now()-t0)/dur),e=u<.5?2*u*u:1-2*(1-u)*(1-u),pos=from+(to-from)*e;
      var k=Math.min(1,u*5);
      pawns.forEach(function(d,i){var p=file(pos,i,u);if(start&&k<1){p.x=start[i].x+(p.x-start[i].x)*k;p.y=start[i].y+(p.y-start[i].y)*k}put(d,p.x,p.y,p.flip)});
      if(u>=1){
        clearInterval(tm);var s=stops[m];s.innerHTML=safe(list[m]);s.classList.add('on');nm.textContent=o.title(list[m]);if(o.tick)o.tick();
        var c=camp(to);pawns.forEach(function(d,i){d.classList.add('go');put(d,c[i].x,c[i].y)});
        var b=document.createElement('button');b.className='cx-go';b.setAttribute('data-t','pgo');b.textContent='Jouer';v.appendChild(b);
      }
    },16);
  },600);
}
/* avant le jeu : rideau, compte à rebours, mascottes des joueurs */
function introStep(el,n){
  var v=el.querySelector('.cx-intro');if(!v)return;var num=v.querySelector('.cu-num');
  if(n){v.classList.remove('open');num.textContent=n;num.classList.remove('pop');void num.offsetWidth;num.classList.add('pop')}
  else{num.classList.remove('pop');v.classList.add('open')}
}
function intro(el,o){
  var was=el.querySelector('.cx-intro');
  if(!(was&&was.getAttribute('data-k')===o.key)){
    var np=o.pawns.length,rows=np>14?2:1,per=Math.ceil(np/rows),cell=Math.min(165,1300/per),size=Math.min(160,cell*1.08);
    var masc=o.pawns.map(function(h,i){var r=Math.floor(i/per),inRow=Math.min(per,np-r*per),x=683-inRow*cell/2+(i%per+.5)*cell-size/2,y=768-size-14-(rows-1-r)*size*.6;
      return '<div class="cu-m" style="left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px;animation-delay:'+(i*.08)+'s,'+(1.2+i*.09)+'s">'+h+'</div>'}).join('');
    frame(el,'intro','<div class="cu-floor"></div><div class="cu-card" style="--c:'+o.col+'">'+safe(o.num)+'<b>'+esc(o.title)+'</b></div><div class="cu-curt l"></div><div class="cu-curt r"></div>'+masc+'<div class="cu-num"></div><div class="cx-top"></div>','cu');
    el.querySelector('.cx-intro').setAttribute('data-k',o.key);
    if(o.step!=null){if(o.step)introStep(el,o.step);else el.querySelector('.cx-intro').classList.add('open')}
  }
  el.querySelector('.cx-intro .cx-top').innerHTML='<button data-t="pause">⏸ Pause</button>'+(o.par?'<button data-t="skipg">'+(o.askSkip?'Confirmer : passer':'⏭ Passer le jeu')+'</button>':'')+'<button data-t="quit">'+(o.ask?'Confirmer : abandonner':(o.par?'✕ Abandonner le parcours':'✕ Abandonner'))+'</button>';
}
/* transition de lancement d'un jeu */
function wipe(num,title,col){css();var d=document.createElement('div');d.className='cx-wipe';d.style.background=col||'#1F3A5F';d.innerHTML=safe(num)+'<b>'+esc(title)+'</b>';document.body.appendChild(d);setTimeout(function(){d.remove()},1350)}
root.GD_CHOIX={intro:intro,introStep:introStep,menu:menu,config:config,road:road,wipe:wipe,move:move,focus:focus,mini:safe};
})(window);
