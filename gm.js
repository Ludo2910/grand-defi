// Générateur de questions de maths : des questions toujours nouvelles, avec indice et explication.
// GEN[niveau][difficulté 0..4] = liste de fonctions ; chaque fonction renvoie {k, q, a, h, x}
(function(){
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const C=a=>a[Math.floor(Math.random()*a.length)];
const N=n=>{const r=Math.round(n*100)/100;return(r<0?'−':'')+Math.abs(r).toLocaleString('fr-FR',{maximumFractionDigits:2})};
const P=n=>n<0?'('+N(n)+')':N(n);
const E=n=>Math.round(n*100)/100;
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
const F=(n,d)=>{if(d<0){n=-n;d=-d}const g=gcd(n,d)||1;n/=g;d/=g;return d===1?N(n):(n<0?'−':'')+Math.abs(n)+'/'+d};
const X=(c,v,first)=>{ // terme c·v pour écrire une expression
  if(c===0)return'';const s=c<0?' − ':(first?'':' + ');const a=Math.abs(c);
  return(first&&c<0?'−':s)+(v?(a===1?'':a)+v:a)};
const EU=c=>(c/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const G={};

G['6e']=[
[ // 10
()=>{const a=R(3,9),b=R(3,9);return{k:'tab'+a+'x'+b,q:`Combien font ${a} × ${b} ?`,a:N(a*b),h:`Récite la table de ${b}.`,x:`${a} × ${b} = ${a*b}.`}},
()=>{const a=R(11,49)/10,b=R(11,49)/10;return{k:'add'+a+'+'+b,q:`Calcule ${N(a)} + ${N(b)}.`,a:N(a+b),h:'Additionne les unités, puis les dixièmes.',x:`On aligne les virgules : ${N(a)} + ${N(b)} = ${N(a+b)}.`}},
()=>{const a=R(101,999)/100,m=C([10,100,1000]);return{k:'m'+a+'x'+m,q:`Calcule ${N(a)} × ${m.toLocaleString('fr-FR')}.`,a:N(a*m),h:`Multiplier par ${m.toLocaleString('fr-FR')} décale la virgule vers la droite.`,x:`Multiplier par ${m.toLocaleString('fr-FR')} décale la virgule de ${String(m).length-1} rang(s) vers la droite : ${N(a*m)}.`}},
],[ // 20
()=>{const L=R(5,15),l=R(2,L-1);return{k:'per'+L+'_'+l,q:`Quel est le périmètre d'un rectangle de ${L} cm sur ${l} cm ?`,a:2*(L+l)+' cm',h:'Le périmètre, c\'est le tour de la figure.',x:`Périmètre = 2 × (longueur + largeur) = 2 × (${L} + ${l}) = ${2*(L+l)} cm.`}},
()=>{const d=C([2,3,4,5,10]),n=R(1,d-1),q=d*R(2,9);return{k:'fq'+n+'/'+d+'of'+q,q:`Combien font ${n}/${d} de ${q} ?`,a:N(q/d*n),h:'Divise d\'abord par le dénominateur.',x:`${q} ÷ ${d} = ${q/d}, puis ${q/d} × ${n} = ${q/d*n}.`}},
()=>{const b=R(3,9),qq=R(4,12),r=R(1,b-1),a=b*qq+r;return{k:'div'+a+'/'+b,q:`Dans la division euclidienne de ${a} par ${b}, quels sont le quotient et le reste ?`,a:`Quotient ${qq}, reste ${r}`,h:`Cherche le plus grand multiple de ${b} inférieur à ${a}.`,x:`${b} × ${qq} = ${b*qq} et ${a} − ${b*qq} = ${r}, donc ${a} = ${b} × ${qq} + ${r}.`}},
],[ // 30
()=>{const L=R(4,15),l=R(2,9);return{k:'aire'+L+'_'+l,q:`Quelle est l'aire d'un rectangle de ${L} cm sur ${l} cm ?`,a:L*l+' cm²',h:'Aire = longueur × largeur.',x:`${L} × ${l} = ${L*l} cm². L'aire s'exprime en unités « carrées ».`}},
()=>{const t=C([['km','m',1000],['m','cm',100],['kg','g',1000],['L','mL',1000],['m','mm',1000]]),v=R(12,95)/10;return{k:'conv'+v+t[0]+t[1],q:`Convertis ${N(v)} ${t[0]} en ${t[1]}.`,a:N(v*t[2])+' '+t[1],h:`1 ${t[0]} = ${t[2].toLocaleString('fr-FR')} ${t[1]}.`,x:`On multiplie par ${t[2].toLocaleString('fr-FR')} : ${N(v)} × ${t[2].toLocaleString('fr-FR')} = ${N(v*t[2])} ${t[1]}.`}},
()=>{const h=R(9,17),m=C([5,10,15,20,25,35,40,45,50]),dh=R(1,2),dm=C([10,20,25,30,40,45,50]);let fm=m+dm,fh=h+dh;if(fm>=60){fm-=60;fh++}return{k:'heure'+h+m+dh+dm,q:`Un film commence à ${h} h ${String(m).padStart(2,'0')} et dure ${dh} h ${dm} min. À quelle heure finit-il ?`,a:`${fh} h ${String(fm).padStart(2,'0')}`,h:'Ajoute d\'abord les heures, puis les minutes. Attention : 60 min = 1 h.',x:`${h} h ${String(m).padStart(2,'0')} + ${dh} h = ${h+dh} h ${String(m).padStart(2,'0')}, puis + ${dm} min${m+dm>=60?' : on dépasse 60 min, on ajoute 1 h':''} → ${fh} h ${String(fm).padStart(2,'0')}.`}},
],[ // 40
()=>{const u=C([50,75,120,150,250,180]),n=R(2,5),m=R(6,12);return{k:'prop'+u+'_'+n+'_'+m,q:`${n} cahiers coûtent ${EU(u*n)}. Combien coûtent ${m} cahiers ?`,a:EU(u*m),h:'Cherche d\'abord le prix d\'un seul cahier.',x:`1 cahier coûte ${EU(u*n)} ÷ ${n} = ${EU(u)}, donc ${m} cahiers coûtent ${m} × ${EU(u)} = ${EU(u*m)}.`}},
()=>{const p=C([10,20,25,50]),q=C([20,40,60,80,120,200,300]);return{k:'pc'+p+'_'+q,q:`Combien font ${p} % de ${q} ?`,a:N(q*p/100),h:p===50?'50 %, c\'est la moitié.':p===25?'25 %, c\'est le quart.':'10 %, c\'est diviser par 10.',x:`${p} % de ${q} = ${q} × ${p} ÷ 100 = ${N(q*p/100)}.`}},
()=>{const r=R(2,10);return{k:'cer'+r,q:`Quel est le périmètre d'un cercle de rayon ${r} cm ? (π ≈ 3,14)`,a:N(2*3.14*r)+' cm',h:'Périmètre du cercle = 2 × π × rayon.',x:`2 × 3,14 × ${r} = ${N(2*3.14*r)} cm.`}},
],[ // 50
()=>{const L=R(6,15),l=R(2,L-1),P=2*(L+l);return{k:'larg'+P+'_'+L,q:`Un rectangle a un périmètre de ${P} cm et une longueur de ${L} cm. Quelle est sa largeur ?`,a:l+' cm',h:'Le demi-périmètre = longueur + largeur.',x:`${P} ÷ 2 = ${P/2} cm (longueur + largeur), donc largeur = ${P/2} − ${L} = ${l} cm.`}},
()=>{const a=C([120,150,180,210,250]),b=C([60,80,90,110]),n=R(2,4),m=R(2,3),t=n*a+m*b;return{k:'monn'+a+'_'+b+'_'+n+'_'+m,q:`Léa achète ${n} cahiers à ${EU(a)} et ${m} stylos à ${EU(b)}. Elle paie avec un billet de 20 €. Combien lui rend-on ?`,a:EU(2000-t),h:'Calcule d\'abord le prix total, puis la différence avec 20 €.',x:`${n} × ${EU(a)} = ${EU(n*a)} ; ${m} × ${EU(b)} = ${EU(m*b)} ; total ${EU(t)} ; 20 € − ${EU(t)} = ${EU(2000-t)}.`}},
()=>{const c=R(3,12);return{k:'carre'+c,q:`Un carré a un périmètre de ${4*c} cm. Quelle est son aire ?`,a:c*c+' cm²',h:'Trouve d\'abord la longueur d\'un côté.',x:`Côté = ${4*c} ÷ 4 = ${c} cm, puis aire = ${c} × ${c} = ${c*c} cm².`}},
]];

G['5e']=[
[ // 10
()=>{let a,b;do{a=R(-9,9);b=R(-9,9)}while(a>=0&&b>=0||a===0||b===0);return{k:'rel'+a+'+'+b,q:`Calcule ${N(a)} + ${P(b)}.`,a:N(a+b),h:'Imagine une température qui monte ou qui descend.',x:`On part de ${N(a)} et on ${b>=0?'avance':'recule'} de ${Math.abs(b)} : on arrive à ${N(a+b)}.`}},
()=>{const a=R(2,9),b=R(2,9),c=R(2,9);return{k:'prio'+a+'+'+b+'x'+c,q:`Calcule ${a} + ${b} × ${c}.`,a:N(a+b*c),h:'La multiplication est prioritaire.',x:`D'abord ${b} × ${c} = ${b*c}, puis ${a} + ${b*c} = ${a+b*c}.`}},
()=>{const k=C([2,3,5]),n=R(1,9),d=R(n+1,12);if(gcd(n,d)!==1)return{k:'sf'+k+'_3_4',q:`Simplifie la fraction ${3*k}/${4*k}.`,a:'3/4',h:`Divise le numérateur et le dénominateur par ${k}.`,x:`${3*k} ÷ ${k} = 3 et ${4*k} ÷ ${k} = 4, donc ${3*k}/${4*k} = 3/4.`};return{k:'sf'+k+'_'+n+'_'+d,q:`Simplifie la fraction ${n*k}/${d*k}.`,a:`${n}/${d}`,h:`Divise le numérateur et le dénominateur par ${k}.`,x:`${n*k} ÷ ${k} = ${n} et ${d*k} ÷ ${k} = ${d}.`}},
],[ // 20
()=>{const a=R(2,9),b=R(2,9),c=R(2,6),d=R(1,9);return{k:'par'+a+b+c+d,q:`Calcule (${a} + ${b}) × ${c} − ${d}.`,a:N((a+b)*c-d),h:'Les parenthèses d\'abord, puis la multiplication.',x:`(${a} + ${b}) = ${a+b} ; ${a+b} × ${c} = ${(a+b)*c} ; ${(a+b)*c} − ${d} = ${(a+b)*c-d}.`}},
()=>{let a,b;do{a=R(-9,9);b=R(-9,9)}while(a>=0&&b>=0||a===0||b===0);return{k:'sous'+a+'-'+b,q:`Calcule ${N(a)} − ${P(b)}.`,a:N(a-b),h:'Soustraire un nombre, c\'est ajouter son opposé.',x:`${N(a)} − ${P(b)} = ${N(a)} + ${P(-b)} = ${N(a-b)}.`}},
()=>{const x=R(30,80),y=R(30,150-x);return{k:'ang'+x+'_'+y,q:`Dans un triangle, deux angles mesurent ${x}° et ${y}°. Combien mesure le troisième ?`,a:(180-x-y)+'°',h:'La somme des angles d\'un triangle vaut 180°.',x:`180 − ${x} − ${y} = ${180-x-y}°.`}},
],[ // 30
()=>{const n=C([3,4]);let v=[],s;do{v=Array.from({length:n},()=>R(6,19));s=v.reduce((a,b)=>a+b,0)}while(s%n);return{k:'moy'+v.join('_'),q:`Quelle est la moyenne des notes ${v.join(' ; ')} ?`,a:N(s/n),h:'Additionne tout, puis divise par le nombre de notes.',x:`${v.join(' + ')} = ${s}, puis ${s} ÷ ${n} = ${s/n}.`}},
()=>{const d=C([3,4,5,6]),a=R(1,d-1),b=R(1,2*d-1);return{k:'fadd'+a+'/'+d+'+'+b+'/'+2*d,q:`Calcule ${a}/${d} + ${b}/${2*d}.`,a:F(2*a+b,2*d),h:`Mets ${a}/${d} sur ${2*d}.`,x:`${a}/${d} = ${2*a}/${2*d}, puis ${2*a}/${2*d} + ${b}/${2*d} = ${2*a+b}/${2*d}${gcd(2*a+b,2*d)>1?' = '+F(2*a+b,2*d):''}.`}},
()=>{const b=R(3,12),h=C([2,4,6,8,10]);return{k:'atri'+b+'_'+h,q:`Quelle est l'aire d'un triangle de base ${b} cm et de hauteur ${h} cm ?`,a:b*h/2+' cm²',h:'Aire = base × hauteur ÷ 2.',x:`${b} × ${h} = ${b*h}, puis ÷ 2 = ${b*h/2} cm². Un triangle, c'est la moitié d'un rectangle.`}},
],[ // 40
()=>{const p=C([10,20,25,30,50]),q=C([20,40,60,80,120,150,200]);return{k:'sold'+p+'_'+q,q:`Un article à ${q} € est soldé à −${p} %. Quel est son nouveau prix ?`,a:N(q-q*p/100)+' €',h:'Calcule d\'abord le montant de la réduction.',x:`${p} % de ${q} = ${N(q*p/100)} €, puis ${q} − ${N(q*p/100)} = ${N(q-q*p/100)} €.`}},
()=>{const a=R(2,9),b=R(2,8),c=R(2,6);return{k:'vol'+a+b+c,q:`Quel est le volume d'un pavé droit de ${a} cm × ${b} cm × ${c} cm ?`,a:a*b*c+' cm³',h:'Volume = longueur × largeur × hauteur.',x:`${a} × ${b} × ${c} = ${a*b*c} cm³.`}},
()=>{const a=R(2,9),b=R(1,9),x=R(2,9);return{k:'subs'+a+b+x,q:`Calcule ${a}x + ${b} pour x = ${x}.`,a:N(a*x+b),h:`Remplace x par ${x}. Attention : ${a}x veut dire ${a} × x.`,x:`${a} × ${x} + ${b} = ${a*x} + ${b} = ${a*x+b}.`}},
],[ // 50
()=>{const a=R(2,9),b=R(5,9),c=R(1,b-1),d=C([2,3,4]),e=d*R(1,5);return{k:'exp'+a+b+c+d+e,q:`Calcule ${a} × (${b} − ${c}) + ${e} ÷ ${d}.`,a:N(a*(b-c)+e/d),h:'Parenthèses, puis multiplications et divisions, puis addition.',x:`(${b} − ${c}) = ${b-c} ; ${a} × ${b-c} = ${a*(b-c)} ; ${e} ÷ ${d} = ${e/d} ; total ${a*(b-c)+e/d}.`}},
()=>{let n1,n2,n3,m,need;do{n1=R(8,18);n2=R(8,18);n3=R(8,18);m=R(11,15);need=4*m-n1-n2-n3}while(need<0||need>20);return{k:'need'+n1+n2+n3+m,q:`Tom a eu ${n1}, ${n2} et ${n3}. Quelle note doit-il avoir au 4e contrôle pour avoir exactement ${m} de moyenne ?`,a:N(need),h:`Pour une moyenne de ${m} sur 4 notes, il faut un total de 4 × ${m}.`,x:`Total voulu : 4 × ${m} = ${4*m}. Déjà obtenu : ${n1+n2+n3}. Il manque ${4*m} − ${n1+n2+n3} = ${need}.`}},
()=>{const s=2*R(10,60);return{k:'iso'+s,q:`Un triangle isocèle a un angle au sommet de ${s}°. Combien mesure chacun des deux autres angles ?`,a:(180-s)/2+'°',h:'Dans un triangle isocèle, les deux angles à la base sont égaux.',x:`180 − ${s} = ${180-s}, partagé en deux angles égaux : ${180-s} ÷ 2 = ${(180-s)/2}°.`}},
]];

G['4e']=[
[ // 10
()=>{const a=R(2,9),b=R(2,9),s=C([[-1,1],[1,-1],[-1,-1]]);return{k:'prod'+a*s[0]+'x'+b*s[1],q:`Calcule ${P(a*s[0])} × ${P(b*s[1])}.`,a:N(a*b*s[0]*s[1]),h:'Règle des signes : deux signes pareils donnent +, deux signes différents donnent −.',x:`${a} × ${b} = ${a*b} ; ${s[0]*s[1]>0?'moins par moins donne plus':'un seul signe moins donne un résultat négatif'} : ${N(a*b*s[0]*s[1])}.`}},
()=>{const n=R(2,6);return{k:'p10'+n,q:`Écris 10^${n} sous forme d'un nombre entier.`,a:(10**n).toLocaleString('fr-FR'),h:`L'exposant donne le nombre de zéros.`,x:`10^${n} = 1 suivi de ${n} zéros = ${(10**n).toLocaleString('fr-FR')}.`}},
()=>{const b=R(2,3),n=R(2,b===2?6:4);return{k:'pw'+b+'^'+n,q:`Combien vaut ${b}^${n} ?`,a:N(b**n),h:`C'est ${b} multiplié ${n} fois par lui-même.`,x:`${Array(n).fill(b).join(' × ')} = ${b**n}.`}},
],[ // 20
()=>{const a=R(2,9),b=R(2,9),c=R(1,9);return{k:'red'+a+b+c,q:`Réduis ${a}x + ${b}x − ${c}x.`,a:N(a+b-c)+'x',h:'Additionne les nombres devant x.',x:`${a} + ${b} − ${c} = ${a+b-c}, donc ${a+b-c}x.`}},
()=>{const k=R(2,9),a=R(1,9),s=C([1,-1]);return{k:'dev'+k+'_'+a*s,q:`Développe ${k}(x ${s>0?'+':'−'} ${a}).`,a:`${k}x ${s>0?'+':'−'} ${k*a}`,h:'Multiplie le nombre devant la parenthèse par chaque terme.',x:`${k} × x = ${k}x et ${k} × ${a} = ${k*a} : ${k}x ${s>0?'+':'−'} ${k*a}.`}},
()=>{const a=R(1,6),b=R(2,9),c=R(1,6),d=R(2,9);return{k:'fmul'+a+b+c+d,q:`Calcule ${a}/${b} × ${c}/${d} (résultat simplifié).`,a:F(a*c,b*d),h:'On multiplie les numérateurs entre eux et les dénominateurs entre eux.',x:`(${a} × ${c}) / (${b} × ${d}) = ${a*c}/${b*d}${gcd(a*c,b*d)>1?' = '+F(a*c,b*d):''}.`}},
],[ // 30
()=>{const a=R(2,9),x=R(-6,9),b=R(-9,9),c=a*x+b;return{k:'eq1'+a+'_'+b+'_'+c,q:`Résous l'équation ${a}x ${b<0?'−':'+'} ${Math.abs(b)} = ${N(c)}.`,a:'x = '+N(x),h:`Isole ${a}x en ${b<0?'ajoutant':'retirant'} ${Math.abs(b)} des deux côtés.`,x:`${a}x = ${N(c)} ${b<0?'+':'−'} ${Math.abs(b)} = ${N(c-b)}, puis x = ${N(c-b)} ÷ ${a} = ${N(x)}.`}},
()=>{const t=C([[3,4,5],[5,12,13],[8,15,17],[6,8,10]]),k=t[0]===6?1:R(1,3);const[a,b,c]=t.map(v=>v*k);return{k:'pyh'+a+'_'+b,q:`Un triangle rectangle a des côtés de l'angle droit de ${a} cm et ${b} cm. Combien mesure l'hypoténuse ?`,a:c+' cm',h:'Pythagore : hypoténuse² = somme des carrés des deux autres côtés.',x:`${a}² + ${b}² = ${a*a} + ${b*b} = ${c*c}, et √${c*c} = ${c} cm.`}},
()=>{const a=R(1,7),b=R(2,9),c=R(1,7),d=R(2,9);return{k:'fdiv'+a+b+c+d,q:`Calcule ${a}/${b} ÷ ${c}/${d} (résultat simplifié).`,a:F(a*d,b*c),h:'Diviser par une fraction, c\'est multiplier par son inverse.',x:`${a}/${b} × ${d}/${c} = ${a*d}/${b*c}${gcd(a*d,b*c)>1?' = '+F(a*d,b*c):''}.`}},
],[ // 40
()=>{const t=C([[3,4,5],[5,12,13],[8,15,17],[6,8,10],[9,12,15]]);return{k:'pyc'+t.join('_'),q:`Un triangle rectangle a une hypoténuse de ${t[2]} cm et un côté de ${t[0]} cm. Combien mesure le troisième côté ?`,a:t[1]+' cm',h:'Cette fois, on soustrait : côté² = hypoténuse² − autre côté².',x:`${t[2]}² − ${t[0]}² = ${t[2]**2} − ${t[0]**2} = ${t[1]**2}, et √${t[1]**2} = ${t[1]} cm.`}},
()=>{const m=R(11,99)/10,e=R(-6,6)||3;const v=m*10**e;const s=e>=0?(Math.round(v)).toLocaleString('fr-FR'):v.toLocaleString('fr-FR',{maximumFractionDigits:12});return{k:'sci'+m+'e'+e,q:`Écris ${s} en notation scientifique.`,a:`${N(m)} × 10^${e<0?'−'+(-e):e}`,h:'Un seul chiffre non nul avant la virgule, puis une puissance de 10.',x:`On déplace la virgule pour obtenir ${N(m)} : il a fallu ${Math.abs(e)} rang(s) ${e>=0?'vers la gauche, donc exposant positif':'vers la droite, donc exposant négatif'}.`}},
()=>{let a,c,x,b,d;do{a=R(3,9);c=R(1,a-1);x=R(-5,8);b=R(-9,9);d=(a-c)*x+b}while(Math.abs(d)>40);return{k:'eq2'+a+b+c+d,q:`Résous ${a}x ${b<0?'−':'+'} ${Math.abs(b)} = ${c}x ${d<0?'−':'+'} ${Math.abs(d)}.`,a:'x = '+N(x),h:'Regroupe les x d\'un côté et les nombres de l\'autre.',x:`${a}x − ${c}x = ${N(d)} − ${P(b)}, donc ${a-c}x = ${N(d-b)}, et x = ${N(x)}.`}},
],[ // 50
()=>{const a=R(1,9),b=R(1,9);return{k:'dd'+a+'_'+b,q:`Développe et réduis (x + ${a})(x + ${b}).`,a:`x² + ${a+b}x + ${a*b}`,h:'Double distributivité : chaque terme de la 1re parenthèse multiplie chaque terme de la 2de.',x:`x × x + x × ${b} + ${a} × x + ${a} × ${b} = x² + ${b}x + ${a}x + ${a*b} = x² + ${a+b}x + ${a*b}.`}},
()=>{const ok=Math.random()<.5,t=C([[5,12,13],[8,15,17],[7,24,25],[20,21,29]]),c=ok?t[2]:t[2]+1;return{k:'rec'+t[0]+'_'+t[1]+'_'+c,q:`Un triangle a des côtés de ${t[0]} cm, ${t[1]} cm et ${c} cm. Est-il rectangle ?`,a:ok?'Oui':'Non',h:'Compare le carré du plus grand côté à la somme des carrés des deux autres.',x:`${c}² = ${c*c} et ${t[0]}² + ${t[1]}² = ${t[0]**2+t[1]**2}. ${ok?'Égalité : il est rectangle (réciproque de Pythagore).':'Pas d\'égalité : il n\'est pas rectangle.'}`}},
()=>{const a=R(2,4),b=R(1,5),c=R(1,9),x=-R(1,3);const v=a*x*x-b*x+c;return{k:'val'+a+b+c+x,q:`Calcule ${a}x² − ${b}x + ${c} pour x = ${N(x)}.`,a:N(v),h:`Attention : (${N(x)})² est positif.`,x:`${a} × (${N(x)})² − ${b} × (${N(x)}) + ${c} = ${a} × ${x*x} + ${-b*x} + ${c} = ${v}.`}},
]];

G['3e']=[
[ // 10
()=>{const p=C([5,10,15,20,25,30,40,75]),q=C([20,40,60,80,120,200,400]);return{k:'pct'+p+'_'+q,q:`Combien font ${p} % de ${q} ?`,a:N(q*p/100),h:`${p} % = ${p}/100.`,x:`${q} × ${p} ÷ 100 = ${N(q*p/100)}.`}},
()=>{const n=R(4,15);return{k:'rac'+n,q:`Quelle est la racine carrée de ${n*n} ?`,a:N(n),h:`Quel nombre multiplié par lui-même donne ${n*n} ?`,x:`${n} × ${n} = ${n*n}, donc √${n*n} = ${n}.`}},
()=>{const a=R(-5,6)||2,b=R(-9,9),x=R(-4,6);return{k:'fx'+a+b+x,q:`Si f(x) = ${X(a,'x',1)}${X(b,'',0)}, combien vaut f(${N(x)}) ?`,a:N(a*x+b),h:`Remplace x par ${N(x)}.`,x:`f(${N(x)}) = ${a} × ${P(x)} ${b<0?'−':'+'} ${Math.abs(b)} = ${N(a*x)} ${b<0?'−':'+'} ${Math.abs(b)} = ${N(a*x+b)}.`}},
],[ // 20
()=>{const a=R(1,9),s=C([1,-1]);return{k:'id'+a*s,q:`Développe (x ${s>0?'+':'−'} ${a})².`,a:`x² ${s>0?'+':'−'} ${2*a}x + ${a*a}`,h:s>0?'(a + b)² = a² + 2ab + b²':'(a − b)² = a² − 2ab + b²',x:`x² ${s>0?'+':'−'} 2 × x × ${a} + ${a}² = x² ${s>0?'+':'−'} ${2*a}x + ${a*a}.`}},
()=>{const r=R(1,8),b=R(1,8);return{k:'proba'+r+'_'+b,q:`Une urne contient ${r} boules rouges et ${b} boules bleues. Quelle est la probabilité de tirer une boule rouge ?`,a:F(r,r+b),h:'Probabilité = cas favorables ÷ cas possibles.',x:`${r} boules rouges sur ${r+b} boules en tout : ${r}/${r+b}${gcd(r,r+b)>1?' = '+F(r,r+b):''}.`}},
()=>{const a=R(1,4),b=R(-9,9),x=R(-4,4);return{k:'fx2'+a+b+x,q:`Si g(x) = ${a===1?'':a}x²${X(b,'',0)}, combien vaut g(${N(x)}) ?`,a:N(a*x*x+b),h:`(${N(x)})² est toujours positif.`,x:`g(${N(x)}) = ${a} × ${x*x} ${b<0?'−':'+'} ${Math.abs(b)} = ${N(a*x*x+b)}.`}},
],[ // 30
()=>{const a=R(2,12);return{k:'fac'+a,q:`Factorise x² − ${a*a}.`,a:`(x − ${a})(x + ${a})`,h:'Reconnais a² − b².',x:`x² − ${a*a} = x² − ${a}² = (x − ${a})(x + ${a}).`}},
()=>{let a,c,x,b,d;do{a=R(2,9);c=R(1,9);if(a===c)c++;x=R(-6,9);b=R(-12,12);d=(a-c)*x+b}while(Math.abs(d)>50);return{k:'eq'+a+b+c+d,q:`Résous ${a}x ${b<0?'−':'+'} ${Math.abs(b)} = ${c}x ${d<0?'−':'+'} ${Math.abs(d)}.`,a:'x = '+N(x),h:'Mets les x d\'un côté, les nombres de l\'autre.',x:`${a}x − ${c}x = ${N(d)} − ${P(b)} → ${a-c}x = ${N(d-b)} → x = ${N(x)}.`}},
()=>{const ps=[2,2,2,3,3,5,7,11];let f;do{f=[C(ps),C(ps),C(ps)].concat(Math.random()<.5?[C(ps)]:[]).sort((a,b)=>a-b)}while(f.reduce((a,b)=>a*b,1)>400);const n=f.reduce((a,b)=>a*b,1);const cnt={};f.forEach(p=>cnt[p]=(cnt[p]||0)+1);const s=Object.keys(cnt).map(p=>cnt[p]>1?p+(cnt[p]===2?'²':'³'):p).join(' × ');return{k:'dec'+n,q:`Décompose ${n} en produit de facteurs premiers.`,a:s,h:'Divise par 2 tant que possible, puis par 3, 5, 7…',x:`${n} = ${f.join(' × ')} = ${s}.`}},
],[ // 40
()=>{const a=R(1,9),b=R(1,9);return{k:'eqp'+a+'_'+b,q:`Résous (x − ${a})(x + ${b}) = 0.`,a:`x = ${a} ou x = −${b}`,h:'Un produit est nul si l\'un de ses facteurs est nul.',x:`x − ${a} = 0 donne x = ${a} ; x + ${b} = 0 donne x = −${b}.`}},
()=>{const AB=C([4,5,6,8,10,12]),k=C([2,3,4]),AM=AB/k;let BC=k*R(2,6);return{k:'thal'+AB+'_'+k+'_'+BC,q:`(MN) est parallèle à (BC), avec M sur [AB] et N sur [AC]. AM = ${N(AM)} cm, AB = ${AB} cm et BC = ${BC} cm. Combien mesure MN ?`,a:N(BC/k)+' cm',h:'Thalès : AM/AB = MN/BC.',x:`AM/AB = ${N(AM)}/${AB} = 1/${k}, donc MN = BC ÷ ${k} = ${BC} ÷ ${k} = ${N(BC/k)} cm.`}},
()=>{const a=R(2,7)*C([1,-1]),b=R(-9,9),x=R(-5,6),c=a*x+b;return{k:'ant'+a+b+c,q:`Soit f(x) = ${X(a,'x',1)}${X(b,'',0)}. Quel est l'antécédent de ${N(c)} ?`,a:'x = '+N(x),h:`Résous l'équation f(x) = ${N(c)}.`,x:`${a}x ${b<0?'−':'+'} ${Math.abs(b)} = ${N(c)} → ${a}x = ${N(c-b)} → x = ${N(x)}.`}},
],[ // 50
()=>{const p=C([10,20,25,30,50]),q=C([10,20,25,40]);const k=E((1+p/100)*(1-q/100));const ev=E((k-1)*100);return{k:'succ'+p+'_'+q,q:`Un prix augmente de ${p} % puis baisse de ${q} %. Quelle est l'évolution globale ?`,a:ev===0?'Aucune : le prix revient au départ':(ev>0?'Hausse de ':'Baisse de ')+N(Math.abs(ev))+' %',h:`Augmenter de ${p} % = multiplier par ${N(1+p/100)} ; baisser de ${q} % = multiplier par ${N(1-q/100)}.`,x:`${N(1+p/100)} × ${N(1-q/100)} = ${N(k)}, soit ${ev>=0?'+':'−'}${N(Math.abs(ev))} %. Les pourcentages ne s'additionnent pas !`}},
()=>{const a=R(1,6),x=-R(1,5);return{k:'img'+a+x,q:`Soit f(x) = x² − ${a}x. Calcule f(${N(x)}).`,a:N(x*x-a*x),h:`(${N(x)})² est positif, et − ${a} × (${N(x)}) aussi.`,x:`(${N(x)})² − ${a} × (${N(x)}) = ${x*x} + ${-a*x} = ${x*x-a*x}.`}},
()=>{const a=R(1,8),b=R(1,9);if(a===b)return{k:'fid2',q:'Factorise (x + 2)² − 9.',a:'(x − 1)(x + 5)',h:'C\'est de la forme A² − B² avec A = x + 2 et B = 3.',x:'(x + 2 − 3)(x + 2 + 3) = (x − 1)(x + 5).'};const m=a-b,p=a+b;return{k:'fid'+a+'_'+b,q:`Factorise (x + ${a})² − ${b*b}.`,a:`(x ${m<0?'−':'+'} ${Math.abs(m)})(x + ${p})`,h:`C'est de la forme A² − B² avec A = x + ${a} et B = ${b}.`,x:`(x + ${a} − ${b})(x + ${a} + ${b}) = (x ${m<0?'−':'+'} ${Math.abs(m)})(x + ${p}).`}},
]];
window.GEN=G;
})();
