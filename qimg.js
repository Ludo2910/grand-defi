// Questions à image : drapeaux dessinés en SVG (aucune image externe)
(function(){
const V=(a,b,c)=>`<rect width="1" height="2" fill="${a}"/><rect x="1" width="1" height="2" fill="${b}"/><rect x="2" width="1" height="2" fill="${c}"/>`;
const H=(a,b,c)=>`<rect width="3" height=".667" fill="${a}"/><rect y=".667" width="3" height=".667" fill="${b}"/><rect y="1.333" width="3" height=".667" fill="${c}"/>`;
const F={
  fr:V('#0055A4','#fff','#EF4135'),
  it:V('#009246','#fff','#CE2B37'),
  be:V('#000','#FDDA24','#EF3340'),
  ie:V('#169B62','#fff','#FF883E'),
  de:H('#000','#DD0000','#FFCE00'),
  nl:H('#AE1C28','#fff','#21468B'),
  ru:H('#fff','#0039A6','#D52B1E'),
  at:H('#ED2939','#fff','#ED2939'),
  pl:'<rect width="3" height="1" fill="#fff"/><rect y="1" width="3" height="1" fill="#DC143C"/>',
  jp:'<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r=".6" fill="#BC002D"/>',
  es:'<rect width="3" height="2" fill="#AA151B"/><rect y=".5" width="3" height="1" fill="#F1BF00"/>',
  se:'<rect width="3" height="2" fill="#006AA7"/><rect x=".9" width=".36" height="2" fill="#FECC00"/><rect y=".82" width="3" height=".36" fill="#FECC00"/>',
  ch:'<rect width="3" height="2" fill="#D52B1E"/><rect x="1.3" y=".4" width=".4" height="1.2" fill="#fff"/><rect x=".9" y=".8" width="1.2" height=".4" fill="#fff"/>',
  fi:'<rect width="3" height="2" fill="#fff"/><rect x=".9" width=".36" height="2" fill="#002F6C"/><rect y=".82" width="3" height=".36" fill="#002F6C"/>',
  ua:'<rect width="3" height="1" fill="#0057B7"/><rect y="1" width="3" height="1" fill="#FFD700"/>'
};
window.imgHTML=function(spec){
  const [k,v]=String(spec).split(':');
  if(k==='flag'&&F[v])return`<svg viewBox="0 0 3 2" class="flag" role="img" aria-label="Drapeau à identifier" style="border:1px solid rgba(0,0,0,.15)">${F[v]}</svg>`;
  return'';
};
const ALL=['6e','5e','4e','3e'];
const q=(tier,code,pays,h,x)=>({niv:ALL,mat:'Culture générale',tier,q:'À quel pays appartient ce drapeau ?',a:pays,h,x,img:'flag:'+code});
window.QIMG=[
  q(1,'fr','La France','Bleu, blanc, rouge.','Le drapeau tricolore date de la Révolution française.'),
  q(1,'it','L\'Italie','Pense à la pizza margherita.','Vert, blanc, rouge : la pizza margherita reprend ses couleurs.'),
  q(1,'jp','Le Japon','Le pays du Soleil-Levant.','Le disque rouge représente le soleil.'),
  q(2,'de','L\'Allemagne','Noir, rouge, or, à l\'horizontale.','Ce sont les couleurs de l\'Allemagne depuis 1949.'),
  q(2,'es','L\'Espagne','Un pays voisin de la France, au sud.','La bande jaune est deux fois plus large que les rouges. Le vrai drapeau porte aussi des armoiries.'),
  q(2,'be','La Belgique','Le pays de Bruxelles.','Noir, jaune, rouge en bandes verticales.'),
  q(3,'ie','L\'Irlande','Un trèfle vert y est un symbole.','Vert (catholiques), orange (protestants) et blanc pour la paix entre eux.'),
  q(3,'ch','La Suisse','Le pays des Alpes et du chocolat.','Une croix blanche sur fond rouge ; c\'est un des deux seuls drapeaux nationaux carrés.'),
  q(3,'nl','Les Pays-Bas','Capitale : Amsterdam.','Rouge, blanc, bleu à l\'horizontale : attention, la France est verticale !'),
  q(3,'ua','L\'Ukraine','Un ciel bleu au-dessus d\'un champ de blé.','Le bleu représente le ciel, le jaune les champs de blé.'),
  q(4,'se','La Suède','Un pays scandinave, capitale Stockholm.','Une croix jaune sur fond bleu : la croix décalée est typique des pays nordiques.'),
  q(4,'ru','La Russie','Le plus grand pays du monde.','Blanc, bleu, rouge à l\'horizontale.'),
  q(4,'at','L\'Autriche','Capitale : Vienne.','Rouge, blanc, rouge : un des plus anciens drapeaux du monde.'),
  q(5,'pl','La Pologne','Capitale : Varsovie.','Blanc en haut, rouge en bas. Attention : l\'Indonésie et Monaco ont l\'inverse.'),
  q(5,'fi','La Finlande','Le pays du Père Noël, selon la légende.','Une croix bleue sur fond blanc, couleurs des lacs et de la neige.')
];
})();
