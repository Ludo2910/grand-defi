// Contenus des jeux « famille » du mode télécommande, troisième lot : beaucoup plus de matière pour
// 38 Dans la tête de la majorité (duels), 39 Qui me connaît le mieux ? (questions) et 47 Complète l'expression.
// Tout est fabriqué de façon fixe (jamais au hasard) : un même élément garde toujours le même nom, donc « déjà vu » reste fiable.
(function (D) {
  'use strict';
  if (!D) return;
  var cats = D.cats || [];
  var NOMS = { viandes: 'les viandes', bijoux: 'les bijoux et les pierres', saisons: 'les moments du temps', ecole: 'les fournitures scolaires' };
  var les = function (c) { return NOMS[c.id] || String(c.nom).replace(/^des /, 'les '); };
  var cap = function (x) { return x.charAt(0).toUpperCase() + x.slice(1); };
  D.maj = D.maj || []; D.connais = D.connais || []; D.expr = D.expr || [];

  // 38 : chaque catégorie donne des duels « ton préféré parmi… » (chaque élément contre les 3 suivants de sa liste)
  cats.forEach(function (c) {
    var it = c.it, n = it.length;
    for (var k = 1; k <= 3; k++) for (var i = 0; i < n; i++) D.maj.push([it[i], it[(i + k) % n], les(c)]);
  });

  // 39 : chaque catégorie donne des questions à 4 choix « lequel est ton préféré ? » (fenêtres de 4 éléments, pas de 1 puis de 2)
  cats.forEach(function (c) {
    var it = c.it, n = it.length, L = les(c);
    [1, 2].forEach(function (s) {
      for (var i = 0; i < n; i++) {
        var o = [0, 1, 2, 3].map(function (j) { return cap(it[(i + j * s) % n]); });
        D.connais.push(['Parmi ' + L + ', lequel est ton préféré ?', 'Parmi ' + L + ', lequel est le préféré de {n} ?', o]);
      }
    });
  });

  // 47 : expressions, proverbes et comparaisons en plus
  var E = [
    // ---- comparaisons : « … comme un … » ----
    ["Lent comme une ___", "tortue"], ["Malade comme un ___", "chien"], ["Bête comme ses ___", "pieds"], ["Bête comme un ___", "chou"],
    ["Sourd comme un ___", "pot"], ["Haut comme trois ___", "pommes"], ["Maigre comme un ___", "clou"], ["Frais comme un ___", "gardon"],
    ["Fidèle comme un ___", "chien"], ["Laid comme un ___", "pou"], ["Vite comme le ___", "vent"], ["Dur comme du ___", "fer"],
    ["Solide comme un ___", "roc"], ["Pâle comme un ___", "linge"], ["Noir comme du ___", "charbon", ["jais"]], ["Jaune comme un ___", "citron"],
    ["Droit comme un ___", "i", ["I"]], ["Raide comme un ___", "piquet", ["manche"]], ["Sec comme un coup de ___", "trique"],
    ["Mou comme une ___", "chiffe"], ["Doux comme la ___", "soie"], ["Clair comme de l'eau de ___", "roche"], ["Simple comme ___", "bonjour"],
    ["Beau comme un ___", "dieu", ["astre", "camion"]], ["Heureux comme un ___", "roi", ["pape"]], ["Riche comme ___", "Crésus", ["cresus"]],
    ["Pauvre comme ___", "Job"], ["Sérieux comme un ___", "pape"], ["Bon comme du bon ___", "pain"], ["Franc comme l'___", "or"],
    ["Libre comme l'___", "air"], ["Joli comme un ___", "cœur", ["coeur"]], ["Frais comme une ___", "rose"],
    ["Dormir comme un ___", "loir", ["bébé", "bebe", "ours", "sabot", "marmotte", "souche"]], ["Manger comme un ___", "ogre", ["cochon", "porc"]],
    ["Boire comme un ___", "trou"], ["Fumer comme un ___", "pompier"], ["Nager comme un ___", "poisson"], ["Courir comme un ___", "lièvre", ["lievre"]],
    ["Vivre comme un coq en ___", "pâte", ["pate"]], ["Rire comme une ___", "baleine"], ["Travailler comme un ___", "forçat", ["forcat", "chien"]],
    ["S'entendre comme larrons en ___", "foire"], ["Se ressembler comme deux gouttes d'___", "eau"], ["Être connu comme le ___ blanc", "loup"],
    ["Être comme les deux doigts de la ___", "main"], ["Ça marche comme sur des ___", "roulettes"], ["Ça coule de ___", "source"],
    ["Ça tombe à ___", "pic"], ["Ça saute aux ___", "yeux"], ["Ça ne mange pas de ___", "pain"], ["Ça ne vole pas ___", "haut"],
    ["Ça me fait une belle ___", "jambe"], ["Ça ne tourne pas ___", "rond"], ["Ça sent le ___", "roussi"], ["Ça ne casse pas des ___", "briques"],
    ["Courir comme un ___ sans tête", "poulet"], ["Être bête comme un ___", "chou"],
    // ---- proverbes ----
    ["Qui trop embrasse mal ___", "étreint", ["etreint"]], ["Chose promise, chose ___", "due"], ["Tout ce qui brille n'est pas ___", "or"],
    ["Mieux vaut un tiens que deux tu l'___", "auras"], ["On ne fait pas d'omelette sans casser des ___", "œufs", ["oeufs"]],
    ["Charité bien ordonnée commence par soi-___", "même", ["meme"]], ["Qui s'y frotte s'y ___", "pique"], ["Qui vole un œuf vole un ___", "bœuf", ["boeuf"]],
    ["Il ne faut pas vendre la peau de l'ours avant de l'avoir ___", "tué", ["tue"]], ["La fin justifie les ___", "moyens"],
    ["Les paroles s'envolent, les écrits ___", "restent"], ["La parole est d'argent, mais le silence est d'___", "or"],
    ["Il ne faut pas courir deux ___ à la fois", "lièvres", ["lievres"]], ["L'occasion fait le ___", "larron"], ["Noël au balcon, Pâques au ___", "tison"],
    ["Il n'y a que le premier pas qui ___", "coûte", ["coute"]], ["Qui paie ses dettes s'___", "enrichit"], ["Bien mal acquis ne profite ___", "jamais"],
    ["On reconnaît l'arbre à ses ___", "fruits"], ["Chaque chose en son ___", "temps"], ["Tout vient à point à qui sait ___", "attendre"],
    ["Le mieux est l'ennemi du ___", "bien"], ["L'enfer est pavé de bonnes ___", "intentions"], ["Il vaut mieux être seul que mal ___", "accompagné"],
    ["Un esprit sain dans un corps ___", "sain"], ["Qui ne tente rien n'a ___", "rien"], ["Tout nouveau, tout ___", "beau"],
    ["Autres temps, autres ___", "mœurs", ["moeurs"]], ["À chaque jour suffit sa ___", "peine"], ["Les absents ont toujours ___", "tort"],
    ["Un malheur n'arrive jamais ___", "seul"], ["Prudence est mère de ___", "sûreté", ["surete"]], ["La curiosité est un vilain ___", "défaut", ["defaut"]],
    ["Le bonheur des uns fait le malheur des ___", "autres"], ["Ventre affamé n'a point d'___", "oreilles"], ["Aux grands maux, les grands ___", "remèdes", ["remedes"]],
    ["Qui dort ___", "dîne", ["dine"]], ["Pour vivre heureux, vivons ___", "cachés", ["caches"]], ["Plus on est de fous, plus on ___", "rit"],
    ["Qui se sent morveux se ___", "mouche"], ["Chien qui aboie ne ___", "mord"], ["Il ne faut pas réveiller le chat qui ___", "dort"],
    ["Il faut de tout pour faire un ___", "monde"], ["La critique est aisée, mais l'art est ___", "difficile"], ["L'exception confirme la ___", "règle", ["regle"]],
    ["Il n'y a pas de petites ___", "économies", ["economies"]], ["Le diable est dans les ___", "détails", ["details"]],
    ["On n'apprend pas à un vieux singe à faire la ___", "grimace"], ["Il faut laver son linge sale en ___", "famille"],
    ["Trop de cuisiniers gâtent la ___", "sauce"], ["Il n'y a pas de sot ___", "métier", ["metier"]], ["Une pomme par jour éloigne le ___", "médecin", ["medecin"]],
    ["Les chiens ne font pas des ___", "chats"], ["Bonne ___ vaut mieux que ceinture dorée", "renommée", ["renommee"]],
    ["On ne prend pas les mouches avec du ___", "vinaigre"], ["Il ne faut jurer de ___", "rien"], ["Une fois n'est pas ___", "coutume"],
    ["Pas de nouvelles, bonnes ___", "nouvelles"], ["Quand le vin est tiré, il faut le ___", "boire"], ["Comme on fait son lit, on se ___", "couche"],
    ["Après l'effort, le ___", "réconfort", ["reconfort"]], ["Le travail, c'est la ___", "santé", ["sante"]], ["Après le beau temps, la ___", "pluie"],
    ["À l'impossible nul n'est ___", "tenu"], ["Mauvais ouvrier, mauvais ___", "outils"], ["Les apparences sont ___", "trompeuses"],
    ["Le roi est mort, vive le ___", "roi"], ["Œil pour œil, dent pour ___", "dent"], ["Qui m'aime me ___", "suive"],
    ["Ce que femme veut, Dieu le ___", "veut"], ["Vouloir, c'est pouvoir, mais pouvoir, c'est ___", "savoir"], ["Un de perdu, dix de ___", "retrouvés", ["retrouves"]],
    // ---- expressions : le corps ----
    ["Avoir les ___ qui sifflent", "oreilles"], ["Avoir les jambes en ___", "coton"], ["Avoir le ___ lourd", "cœur", ["coeur"]], ["Avoir un cœur de ___", "pierre"],
    ["Avoir un trou de ___", "mémoire", ["memoire"]], ["Avoir la grosse ___", "tête", ["tete"]], ["Avoir le bras ___", "long"], ["Avoir une langue de ___", "vipère", ["vipere"]],
    ["Avoir un fou ___", "rire"], ["Avoir une peur ___", "bleue"], ["Avoir une fièvre de ___", "cheval"], ["Avoir une mémoire d'___", "éléphant", ["elephant"]],
    ["Avoir une santé de ___", "fer"], ["Une main de fer dans un gant de ___", "velours"], ["Avoir un petit ___", "creux"], ["Avoir les ___ en pelote", "nerfs"],
    ["Avoir un cheveu sur la ___", "langue"], ["Avoir une araignée au ___", "plafond"], ["Avoir les ___ dans les poches", "mains"], ["Avoir le compas dans l'___", "œil", ["oeil"]],
    ["Avoir une cervelle d'___", "oiseau"], ["Avoir l'estomac dans les ___", "talons"], ["Avoir les dents ___", "longues"], ["Se creuser les ___", "méninges", ["meninges"]],
    ["Se tenir à ___", "carreau"], ["Se faire du mauvais ___", "sang"], ["Se mettre martel en ___", "tête", ["tete"]], ["Se prendre la ___", "tête", ["tete"]],
    ["Se casser la ___", "tête", ["tete"]], ["Se tourner les ___", "pouces"], ["Se serrer la ___", "ceinture"], ["Se jeter dans la gueule du ___", "loup"],
    ["Se mettre en ___", "boule"], ["Se sentir pousser des ___", "ailes"], ["Se lever de bon ___", "matin"], ["Se vendre comme des petits ___", "pains"],
    ["Se retrouver le bec dans l'___", "eau"], ["Faire une tempête dans un verre d'___", "eau"], ["Avoir la ___", "pêche", ["peche"]], ["Avoir la ___", "frite"],
    ["Avoir un cœur en ___", "or"], ["Avoir du ___", "nez"], ["Avoir le vent en ___", "poupe"], ["Avoir de la ___", "veine"], ["Avoir la main ___", "verte"],
    ["Garder la tête ___", "froide"], ["Garder les ___ sur terre", "pieds"], ["Garder une poire pour la ___", "soif"], ["Avoir un ___ d'acier", "moral"],
    ["Ouvrir grand les ___", "oreilles"], ["Ouvrir l'___", "œil", ["oeil"]], ["Ouvrir son ___", "cœur", ["coeur"]], ["Ouvrir le ___", "bal"], ["Ouvrir une ___", "parenthèse", ["parenthese"]],
    ["Fermer les ___", "yeux"], ["Faire la sourde ___", "oreille"], ["Faire les cent ___", "pas"], ["Faire des ___ dans l'eau", "ronds"],
    ["Faire un ___", "tabac"], ["Faire des pas de ___", "géant", ["geant"]], ["Faire contre mauvaise fortune bon ___", "cœur", ["coeur"]], ["Faire la ___ à quelqu'un", "cour"],
    ["Faire ___ de tout bois", "feu"], ["Tenir la ___", "chandelle"], ["Tenir le ___", "coup"], ["Tenir sa ___", "langue"], ["Tenir en ___", "haleine"],
    ["Tenir la ___", "jambe"], ["Tenir bon la ___", "barre"], ["Tenir le haut du ___", "pavé", ["pave"]],
    // ---- expressions : les gestes ----
    ["Prendre son ___", "pied"], ["Prendre la ___", "mouche"], ["Prendre quelqu'un la main dans le ___", "sac"], ["Prendre des vessies pour des ___", "lanternes"],
    ["Prendre ses cliques et ses ___", "claques"], ["Mettre son nez dans les ___ des autres", "affaires"], ["Mettre de l'eau dans son ___", "vin"],
    ["Mettre la main à la ___", "pâte", ["pate"]], ["Mettre les petits plats dans les ___", "grands"], ["Mettre quelqu'un au pied du ___", "mur"],
    ["Mettre la puce à l'___", "oreille"], ["Mettre les bouchées ___", "doubles"], ["Mettre sa main au ___", "feu"], ["Mettre du beurre dans les ___", "épinards", ["epinards"]],
    ["Mettre les points sur les ___", "i"], ["Casser du ___ sur le dos de quelqu'un", "sucre"], ["Casser sa ___", "pipe"], ["Casser la ___", "croûte", ["croute"]],
    ["Couper les ___ en quatre", "cheveux"], ["Couper l'herbe sous le ___", "pied"], ["Couper la ___ à quelqu'un", "parole"], ["Couper la poire en ___", "deux"],
    ["Couper le ___ à quelqu'un", "souffle"], ["Tirer le diable par la ___", "queue"], ["Tirer les ___ du nez", "vers"], ["Tirer à boulets ___", "rouges"],
    ["Tirer son ___ du jeu", "épingle", ["epingle"]], ["Tirer sur la ___", "ficelle"], ["Tirer la ___", "langue"], ["Tourner de l'___", "œil", ["oeil"]],
    ["Tourner la ___", "page"], ["Tourner en ___", "rond"], ["Retourner sa ___", "veste"], ["Jeter l'___", "éponge", ["eponge"]], ["Jeter de la poudre aux ___", "yeux"],
    ["Jeter un ___", "froid"], ["Jeter son ___ sur quelqu'un", "dévolu", ["devolu"]], ["Jeter le bébé avec l'eau du ___", "bain"], ["Jeter la première ___", "pierre"],
    ["Lever le ___", "camp"], ["Lever le ___", "pied"], ["Lever un ___", "lièvre", ["lievre"]], ["Rendre la ___", "monnaie"], ["Rendre à César ce qui est à ___", "César", ["cesar"]],
    ["Rendre la ___", "pareille"], ["Rendre l'___", "âme", ["ame"]], ["Perdre le ___", "nord"], ["Perdre les ___", "pédales", ["pedales"]], ["Perdre la ___", "boule", ["tête", "tete"]],
    ["Perdre ___", "pied"], ["Perdre ses ___", "moyens"], ["Donner un coup de ___", "main"], ["Donner le ___", "change"], ["Donner le feu ___", "vert"],
    ["Donner du fil à ___", "retordre"], ["Donner sa ___", "parole"], ["Donner des sueurs ___", "froides"], ["Donner carte ___", "blanche"],
    ["Passer un ___ à quelqu'un", "savon"], ["Passer l'arme à ___", "gauche"], ["Passer entre les mailles du ___", "filet"], ["Passer une nuit ___", "blanche"],
    ["Jouer avec le ___", "feu"], ["Jouer les ___", "prolongations"], ["Jouer cartes sur ___", "table"], ["Jouer la ___", "montre"], ["Jouer à cache-___", "cache"],
    ["Jouer à qui perd ___", "gagne"], ["Jouer des ___", "coudes"], ["Rester sur sa ___", "faim"], ["Rester de ___", "marbre"], ["Rester ___", "coi"], ["Rester sur ses ___", "gardes"],
    ["Mener la vie ___", "dure"], ["Mener à la ___", "baguette"], ["Mener la ___", "danse"], ["Parler à tort et à ___", "travers"], ["Parler comme un ___", "livre"],
    ["Parler de la pluie et du beau ___", "temps"], ["Compter les ___ avant qu'ils soient éclos", "poussins"], ["Compter pour du ___", "beurre"],
    ["Lâcher du ___", "lest"], ["Lâcher ___", "prise"], ["Lâcher les ___", "chiens"], ["Chercher la petite ___", "bête", ["bete"]], ["Chercher midi à ___ heures", "quatorze"],
    ["Chercher une aiguille dans une botte de ___", "foin"], ["Pédaler dans la ___", "choucroute"], ["Remuer ciel et ___", "terre"], ["Sauter sur l'___", "occasion"],
    ["Pendre la ___", "crémaillère", ["cremaillere"]], ["Pousser le bouchon un peu trop ___", "loin"], ["Pousser comme des ___", "champignons"], ["Pousser mémé dans les ___", "orties"],
    ["Manger à tous les ___", "râteliers", ["rateliers"]], ["Manger sur le ___", "pouce"], ["Manger les pissenlits par la ___", "racine"], ["Manger ses ___", "mots"],
    ["Boire du petit ___", "lait"], ["Boire la ___", "tasse"], ["Boire le calice jusqu'à la ___", "lie"], ["Voir ___", "rouge"], ["Voir du ___", "pays"],
    ["Voir les choses du bon ___", "côté", ["cote"]], ["Voir le bout du ___", "tunnel"], ["Entendre voler une ___", "mouche"], ["Courir sur le ___", "haricot"],
    ["Courir à sa ___", "perte"], ["Courir ventre à ___", "terre"], ["Pleuvoir à ___", "verse"], ["Il fait un temps à ne pas mettre un ___ dehors", "chat"],
    ["Il fait un brouillard à couper au ___", "couteau"], ["Vivre d'amour et d'eau ___", "fraîche", ["fraiche"]], ["Vivre au jour le ___", "jour"], ["Vivre sur un petit ___", "nuage"],
    ["Dormir sur ses deux ___", "oreilles"], ["Dormir à poings ___", "fermés", ["fermes"]],
    // ---- expressions : être, avoir, à… ----
    ["Être aux ___", "anges"], ["Être sur des ___ ardents", "charbons"], ["Être sur la même longueur d'___", "onde"], ["Être dans la ___", "lune"], ["Être dans le ___", "bain"],
    ["Être dans ses petits ___", "souliers"], ["Être dans les ___", "choux"], ["Être dans le ___", "pétrin", ["petrin"]], ["Être à côté de la ___", "plaque"], ["Être à la ___", "page"],
    ["Être à l'___", "ouest"], ["Être à cheval sur les ___", "principes"], ["Être à bout de ___", "souffle", ["nerfs"]], ["Être un rat de ___", "bibliothèque", ["bibliotheque"]],
    ["Être une poule ___", "mouillée"], ["Être le dindon de la ___", "farce"], ["Être un oiseau de ___", "malheur"], ["Être le mouton ___", "noir"], ["Être à la ___ de quelqu'un", "merci"],
    ["Être une fine ___", "mouche"], ["Être une bonne ___", "pâte", ["pate"]], ["Être aux ___", "abois"], ["Être le chouchou de la ___", "maîtresse", ["maitresse"]],
    ["Entre la poire et le ___", "fromage"], ["Être assis entre deux ___", "chaises"], ["Entre le marteau et l'___", "enclume"], ["Entre chien et ___", "loup"],
    ["À la queue leu ___", "leu"], ["À bras ___", "ouverts"], ["À cœur ___", "ouvert"], ["À cor et à ___", "cri"], ["À pas de ___", "loup"], ["À l'œil ___", "nu"],
    ["À contre-___", "courant"], ["À perdre ___", "haleine"], ["Au pied ___", "levé", ["leve"]], ["Au fil de l'___", "eau"], ["Au quart de ___", "tour"], ["À vue de ___", "nez"],
    ["À la va-comme-je-te-___", "pousse"], ["À bon entendeur, ___", "salut"], ["Au pied de la ___", "lettre"], ["Haut les ___", "mains"], ["Bas les ___", "pattes"],
    ["Bon pied bon ___", "œil", ["oeil"]], ["Motus et bouche ___", "cousue"], ["Avoir le coup de ___", "foudre"], ["Prendre un coup de ___", "soleil"],
    ["La goutte d'eau qui fait déborder le ___", "vase"], ["Un cheveu sur la ___", "soupe"], ["Une pomme de ___", "discorde"], ["Un pavé dans la ___", "mare"],
    ["Avoir un fil à la ___", "patte"], ["Un jeu d'___", "enfant"], ["Un travail de ___", "titan"], ["Un travail de ___", "romain"], ["Un air de ___", "famille"],
    ["Un pied de ___", "nez"], ["Un grain de ___", "folie"], ["Un loup dans la ___", "bergerie"], ["Un chien dans un jeu de ___", "quilles"], ["Un cheval de ___", "Troie"],
    ["Une langue de ___", "bois"], ["Un petit coin de ___", "paradis"], ["Une vie de ___", "château", ["chateau"]], ["Un moulin à ___", "paroles"], ["Un soleil de ___", "plomb"],
    ["Un silence de ___", "mort"], ["Un vent à décorner les ___", "bœufs", ["boeufs"]], ["Un sommeil de ___", "plomb"]
  ];
  // petits des animaux, cris, habitats, groupes
  var petit = [["chat", "chaton"], ["chien", "chiot"], ["vache", "veau"], ["cheval", "poulain"], ["mouton", "agneau"], ["chèvre", "chevreau"], ["cochon", "porcelet"],
    ["poule", "poussin"], ["canard", "caneton"], ["oie", "oison"], ["cerf", "faon"], ["loup", "louveteau"], ["ours", "ourson"], ["lion", "lionceau"], ["renard", "renardeau"],
    ["lapin", "lapereau"], ["grenouille", "têtard"], ["âne", "ânon"], ["éléphant", "éléphanteau"], ["cygne", "cygneau"], ["aigle", "aiglon"], ["baleine", "baleineau"],
    ["tigre", "tigreau"], ["souris", "souriceau"], ["pigeon", "pigeonneau"], ["chevreuil", "faon"], ["sanglier", "marcassin"], ["biche", "faon"], ["brebis", "agneau"], ["jument", "poulain"]];
  petit.forEach(function (x) { E.push(["Le petit " + (/^[aeiouyâéèêh]/.test(x[0]) ? "de l'" : (x[0] === "vache" || x[0] === "chèvre" || x[0] === "poule" || x[0] === "oie" || x[0] === "grenouille" || x[0] === "souris" || x[0] === "baleine" || x[0] === "biche" || x[0] === "brebis" || x[0] === "jument" ? "de la " : "du ")) + x[0] + " s'appelle le ___", x[1], [x[1].replace(/[éèê]/g, "e").replace(/â/g, "a")]]); });
  var cris = [["chat", "miaule"], ["chien", "aboie"], ["vache", "meugle"], ["mouton", "bêle"], ["cheval", "hennit"], ["cochon", "grogne"], ["coq", "chante"], ["canard", "cancane"],
    ["âne", "brait"], ["loup", "hurle"], ["lion", "rugit"], ["grenouille", "coasse"], ["abeille", "bourdonne"], ["serpent", "siffle"], ["hibou", "hulule"], ["pigeon", "roucoule"],
    ["corbeau", "croasse"], ["souris", "couine"], ["éléphant", "barrit"], ["poule", "caquette"], ["dinde", "glougloute"], ["taureau", "mugit"], ["cerf", "brame"], ["oie", "cacarde"],
    ["paon", "braille"], ["moineau", "pépie"], ["cigale", "chante"], ["mouche", "bourdonne"]];
  cris.forEach(function (x) { var det = /^[aeiouyâéèêh]/.test(x[0]) ? "L'" : (["vache", "grenouille", "abeille", "souris", "poule", "dinde", "oie", "cigale", "mouche"].indexOf(x[0]) >= 0 ? "La " : "Le "); E.push([det + x[0] + " ___", x[1], [x[1].replace(/[éèê]/g, "e").replace(/â/g, "a").replace(/î/g, "i")]]); });
  E.push(
    ["Un essaim d'___", "abeilles"], ["Une meute de ___", "loups", ["chiens"]], ["Un troupeau de ___", "moutons", ["vaches", "bœufs", "boeufs", "chèvres", "chevres", "brebis"]],
    ["Une volée d'___", "oiseaux", ["moineaux"]], ["Un banc de ___", "poissons"], ["Une nuée de ___", "sauterelles", ["oiseaux", "criquets", "moustiques"]], ["Un bouquet de ___", "fleurs"],
    ["Une grappe de ___", "raisin", ["raisins"]], ["Un régime de ___", "bananes", ["banane"]], ["Une liasse de ___", "billets"], ["Une flotte de ___", "bateaux", ["navires", "vaisseaux"]],
    ["Une armée de ___", "soldats"], ["Un archipel d'___", "îles", ["iles"]], ["Une chaîne de ___", "montagnes", ["montagne"]], ["Une cordée d'___", "alpinistes", ["alpiniste", "grimpeurs"]],
    ["Une escadrille d'___", "avions"], ["Un orchestre de ___", "musiciens"], ["Une portée de ___", "chatons", ["chiots", "porcelets", "lapins"]], ["Une couvée de ___", "poussins", ["oisillons", "œufs"]],
    ["Une bande de ___", "copains", ["amis", "voyous"]], ["Un bosquet d'___", "arbres"], ["Une pile de ___", "livres", ["assiettes", "crêpes", "crepes"]],
    ["Le lapin vit dans un ___", "terrier"], ["L'abeille vit dans une ___", "ruche"], ["Le chien dort dans sa ___", "niche"], ["L'oiseau dort dans son ___", "nid"],
    ["L'araignée tisse sa ___", "toile"], ["Le cheval vit dans une ___", "écurie", ["ecurie"]], ["Le cochon vit dans une ___", "porcherie"], ["La poule vit dans un ___", "poulailler"],
    ["La vache vit dans une ___", "étable", ["etable"]], ["Le mouton vit dans une ___", "bergerie"], ["Le lion est le roi de la ___", "savane", ["jungle"]], ["Le castor construit un ___", "barrage"],
    ["Le ver à soie fabrique un ___", "cocon"], ["Les fourmis vivent dans une ___", "fourmilière", ["fourmiliere"]], ["L'aigle vit dans une ___", "aire"],
    ["Le pigeon vit dans un ___", "pigeonnier"], ["Le lapin domestique vit dans un ___", "clapier"], ["La chenille devient un ___", "papillon"], ["Le têtard devient une ___", "grenouille", ["tetard"]],
    ["L'ours polaire vit au ___", "pôle nord", ["pole nord", "pôle", "pole"]], ["Le chameau a une ___ ou deux", "bosse"], ["La girafe a un très long ___", "cou"],
    ["Le caméléon change de ___", "couleur"], ["Le hérisson a des ___", "piquants", ["épines", "epines"]], ["La tortue porte sa ___", "carapace"], ["Le kangourou a une ___", "poche"]
  );
  // une même phrase à trous avec deux réponses possibles : on accepte les deux
  var seen = {}; D.expr.forEach(function (x) { seen[x[0]] = x; });
  E.forEach(function (x) {
    var k = x[0], f = seen[k];
    if (!f) { var y = [x[0], x[1], (x[2] || []).slice()]; seen[k] = y; D.expr.push(y); return; }
    if (f[1] === x[1]) return;
    f[2] = (f[2] || []).concat([x[1]], x[2] || []);
  });
})(window.TEL4_DATA);
