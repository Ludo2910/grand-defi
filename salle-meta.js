// Thèmes et niveaux de difficulté des jeux à données propres (indices, mot mystère, estimation, enchères).
// Ajoute à chaque entrée un thème (_th) et un niveau 1 (facile) à 3 (difficile) (_d), puis fournit le filtrage commun.
(function (root) {
  'use strict';
  var D = root.SALLE_DATA; if (!D) return;
  var low = function (s) { return String(s || '').toLowerCase(); };
  function inList(v, arr) { return arr.indexOf(v) >= 0; }
  var G = { // thèmes par jeu, dans l'ordre d'affichage
    2: ['Animaux', 'Pays et villes', 'Sciences et nature', 'Culture et loisirs', 'Objets et nourriture', 'Sport'],
    5: ['Animaux', 'Nourriture', 'Métiers et maison', 'Sport', 'Nature', 'Géographie', 'Sciences et corps', 'Culture et loisirs', 'Langues'],
    7: ['Histoire et dates', 'Animaux', 'Corps humain', 'Géographie et monuments', 'Sciences et technique', 'Culture générale'],
    6: ['Animaux', 'Nourriture', 'Nature et géographie', 'Culture et loisirs', 'Sport', 'Maison et école', 'Sciences et divers']
  };
  var IND_TH = {
    'Animaux': 'Animaux', 'Pays': 'Pays et villes', 'Département': 'Pays et villes', 'Villes': 'Pays et villes', 'Géographie': 'Pays et villes', 'Monuments': 'Pays et villes',
    'Élément': 'Sciences et nature', 'Sciences': 'Sciences et nature', 'Nature': 'Sciences et nature', 'Espace': 'Sciences et nature', 'Corps humain': 'Sciences et nature',
    'Personnages': 'Culture et loisirs', 'Musique': 'Culture et loisirs', 'Cinéma': 'Culture et loisirs', 'Jeux vidéo': 'Culture et loisirs', 'Mythologie': 'Culture et loisirs', 'Livres et films': 'Culture et loisirs', 'Artiste': 'Culture et loisirs', 'Histoire': 'Culture et loisirs',
    'Objets': 'Objets et nourriture', 'Nourriture': 'Objets et nourriture', 'Cuisine': 'Objets et nourriture', 'Sport': 'Sport', 'Sports': 'Sport'
  };
  var IND_D = { 'Animaux': 1, 'Objets': 1, 'Personnages': 1, 'Nourriture': 1, 'Sport': 1, 'Sports': 1, 'Cuisine': 1, 'Département': 3, 'Élément': 3, 'Artiste': 3, 'Histoire': 3, 'Sciences': 3 };
  var MOT_TH = {
    'Animal': 'Animaux', 'À manger': 'Nourriture', 'Fruit': 'Nourriture', 'Légume': 'Nourriture', 'Cuisine': 'Nourriture', 'Fromage': 'Nourriture', 'Aliment': 'Nourriture', 'Boisson': 'Nourriture',
    'Métier': 'Métiers et maison', 'À la maison': 'Métiers et maison', 'Maison': 'Métiers et maison', 'Outil': 'Métiers et maison', 'Matériau': 'Métiers et maison', 'Vêtement': 'Métiers et maison', 'École': 'Métiers et maison', 'Quotidien': 'Métiers et maison', 'Jardin': 'Métiers et maison',
    'Sport': 'Sport',
    'Nature': 'Nature', 'Île': 'Nature', 'Fleuve': 'Nature', 'Montagne': 'Nature', 'Mer': 'Nature', 'Désert': 'Nature', 'Lac': 'Nature', 'Volcan': 'Nature',
    'Pays': 'Géographie', 'Capitale': 'Géographie', 'Ville': 'Géographie', 'Région': 'Géographie', 'Département': 'Géographie', 'Lieu': 'Géographie', 'Château': 'Géographie', 'Musée': 'Géographie',
    'Sciences': 'Sciences et corps', 'Corps': 'Sciences et corps', 'Santé': 'Sciences et corps',
    'Épice': 'Nourriture', 'Pâtes': 'Nourriture', 'Céréale': 'Nourriture', 'Pâtisserie': 'Nourriture', 'Dessert': 'Nourriture', 'Pain': 'Nourriture', 'Fast-food': 'Nourriture', 'Plat français': 'Nourriture', 'Charcuterie': 'Nourriture', 'Plat': 'Nourriture', 'Produit laitier': 'Nourriture', 'Sauce': 'Nourriture', 'Bonbon et chocolat': 'Nourriture', 'Salade': 'Nourriture', 'Plat du monde': 'Nourriture', 'Cuisine asiatique': 'Nourriture', 'Repas de fête': 'Nourriture', 'Fruit de mer': 'Nourriture', 'Biscuit': 'Nourriture', 'Petit-déjeuner': 'Nourriture', 'Meuble': 'Métiers et maison', 'Ustensile': 'Métiers et maison', 'Électroménager': 'Métiers et maison', 'Habitat': 'Métiers et maison', 'Marque': 'Métiers et maison', 'Salle de bain': 'Métiers et maison', 'Ménage': 'Métiers et maison', 'Décoration': 'Métiers et maison', 'Vaisselle': 'Métiers et maison', 'Commerce': 'Métiers et maison', 'Bâtiment': 'Métiers et maison', 'Valise': 'Métiers et maison', 'Fleur': 'Nature', 'Arbre': 'Nature', 'Champignon': 'Nature', 'Roche': 'Nature', 'Métal': 'Nature', 'Météo': 'Nature', 'Planète': 'Nature', 'Constellation': 'Nature', 'Nuage': 'Nature', 'Catastrophe naturelle': 'Nature', 'Forêt': 'Nature', 'Plage': 'Nature', 'Lune': 'Nature', 'Monument': 'Géographie', 'Station de ski': 'Géographie', 'Station balnéaire': 'Géographie', 'Sens': 'Sciences et corps', 'Mesure': 'Sciences et corps', 'Informatique': 'Sciences et corps', 'Voiture': 'Sciences et corps', 'Électricité': 'Sciences et corps', 'Instrument de mesure': 'Sciences et corps', 'Laboratoire': 'Sciences et corps', 'Énergie': 'Sciences et corps', 'Élément chimique': 'Sciences et corps', 'Vélo': 'Sciences et corps', 'Bateau': 'Sciences et corps', 'Transport': 'Sciences et corps', 'Invention': 'Sciences et corps', 'Langue': 'Langues', 'Grammaire': 'Langues', 'Verbe': 'Langues', 'Ponctuation': 'Langues', 'Texte': 'Langues', 'Mot en -tion': 'Langues', 'Mot en -age': 'Langues', 'Mot en ch': 'Langues', 
    'Anglais': 'Langues', 'Espagnol': 'Langues'
  }; // tout le reste : Culture et loisirs
  function estTh(q) {
    q = low(q);
    if (/en quelle année|quelle année|siècle|en quelle date/.test(q)) return 'Histoire et dates';
    if (/animal|chat |chien|cheval|poule|éléphant|baleine|lion|escargot|faucon|tortue|vache|hamster|rhinocéros|chameau|dromadaire|œuf|oiseau|espèce|girafe|cochon|abeille/.test(q)) return 'Animaux';
    if (/corps|os |dents|cœur|cheveux|sommeil|respire|côtes|bébé|muscle|sang/.test(q)) return 'Corps humain';
    if (/hauteur|altitude|longueur|fleuve|pont|tour |mont |population|habitants|superficie|profondeur|viaduc|statue|pyramide|cathédrale|stade|colisée|louvre|versailles|arc de|frontière|côtes|distance|pays/.test(q)) return 'Géographie et monuments';
    if (/vitesse|température|degré|planète|soleil|lune|lumière|atome|ordinateur|piano|touches|téléphone|terre|étoile|gramme|poids|masse/.test(q)) return 'Sciences et technique';
    return 'Culture générale';
  }
  function estD(it) {
    var a = Math.abs(+it.a) || 0, q = low(it.q);
    if (/en quelle année|quelle année/.test(q)) return a >= 1900 ? 2 : 3;
    return a <= 30 ? 1 : (a <= 1000 ? 2 : 3);
  }
  function encTh(q) {
    q = low(q);
    if (/animaux|oiseaux|poissons|insectes|mammifères|reptiles|races|chiens|chats|félins|primates|rongeurs/.test(q)) return 'Animaux';
    if (/fruits|légumes|plats|fromages|boissons|desserts|aliments|gâteaux|bonbons|épices|viandes|sandwichs|glaces|pâtes|sauces|petit-déjeuner|céréales|charcuteries|pizzas|salades|biscuits|crêpes|agrumes|aromatiques|viennoiseries|pain|légumineuses|laitiers|boulangerie/.test(q)) return 'Nourriture';
    if (/sports|sportifs|équipes|clubs|joueurs|championnats|jeux olympiques|athlétisme|tennis|nages|cyclisme|équipements de sport|faire du sport|champions/.test(q)) return 'Sport';
    if (/pays|villes|fleuves|montagnes|îles|capitales|départements|régions|mers|océans|lacs|déserts|continents|monuments|châteaux|volcans|plages|musées|planètes|sommets|arbres|fleurs|champignons|roches|minéraux|météo|nuages|catastrophes|constellations|stations de ski|merveilles|forêt|plage/.test(q)) return 'Nature et géographie';
    if (/objets|meubles|pièces|vêtements|outils|métiers|corps|couleurs|formes|transports|véhicules|école|matières|trousse|maison|cuisine|chambre|salle de bain|jardin|accessoires|chaussures|électroménagers|matériaux|logement|valise|sac à dos|lits|éclairage|contenants|couverts|ménagers|chaussure|se portent|magasins|visage|main|pied|bobos|maladies|émotions|sens/.test(q)) return 'Maison et école';
    if (/chanteurs|chanteuses|films|dessins|jeux|héros|instruments|musique|groupes|livres|écrivains|artistes|peintres|séries|acteurs|personnages|danses|jouets|disney|fêtes|mythologie|dieux|rappeurs|princesses|méchants|mots|langue|compositeurs|pokémon|comédies|concert|mythes|pouvoirs|prénoms|loisirs|vacances|activités|jours fériés|signes du zodiaque/.test(q)) return 'Culture et loisirs';
    return 'Sciences et divers';
  }
  function encD(it, th) {
    if (th === 'Animaux' || th === 'Nourriture' || th === 'Maison et école') return 1;
    if (th === 'Sciences et divers') return 3;
    if (th === 'Nature et géographie') return /pays|villes|capitales|départements|régions|musées|monuments|châteaux/.test(low(it.q)) ? 3 : 2;
    return 2;
  }
  var idxPays = 0;
  (D.indices || []).forEach(function (x) {
    x._th = IND_TH[x.cat] || 'Culture et loisirs';
    var d = IND_D[x.cat] || 2;
    if (x.cat === 'Pays') { idxPays++; d = idxPays <= 45 ? 1 : (idxPays <= 100 ? 2 : 3); }
    x._d = d;
  });
  (D.mots || []).forEach(function (m) { m._th = MOT_TH[m[0]] || 'Culture et loisirs'; var n = String(m[1]).length; m._d = n <= 6 ? 1 : (n <= 8 ? 2 : 3); });
  (D.estim || []).forEach(function (x) { x._th = estTh(x.q); x._d = estD(x); });
  (D.encheres || []).forEach(function (x) { x._th = encTh(x.q); x._d = encD(x, x._th); });

  var TIER = { 'Facile': [1], 'Moyen': [2], 'Difficile': [3] };
  var KEY = { 2: 'indices', 5: 'mots', 7: 'estim', 6: 'encheres' };
  var META = {
    themes: function (num) { return G[num] || []; },
    // Les deux réglages communs : thème et difficulté.
    opts: function (num) {
      return [
        { k: 'th', lab: 'Thème', def: '*', choices: [{ v: '*', l: 'Tous les thèmes' }].concat((G[num] || []).map(function (t) { return { v: t, l: t }; })), help: 'Choisis un thème précis ou laisse tous les thèmes mélangés.' },
        { k: 'diff', lab: 'Difficulté', def: 'Mélangé', choices: ['Facile', 'Moyen', 'Difficile', 'Progressif', 'Mélangé'] }
      ];
    },
    // Liste filtrée selon le thème et la difficulté ; élargit si le choix est trop étroit pour une partie.
    pick: function (num, list, cfg, need) {
      list = list || []; cfg = cfg || {};
      var th = cfg.th && cfg.th !== '*' ? cfg.th : null, tier = TIER[cfg.diff] || null;
      var byTh = th ? list.filter(function (x) { return x._th === th; }) : list;
      var out = tier ? byTh.filter(function (x) { return inList(x._d, tier); }) : byTh;
      return out.length >= (need || 1) ? out : byTh;
    },
    count: function (num, list, cfg) {
      list = list || []; cfg = cfg || {};
      var th = cfg.th && cfg.th !== '*' ? cfg.th : null, tier = TIER[cfg.diff] || null;
      return list.filter(function (x) { return (!th || x._th === th) && (!tier || inList(x._d, tier)); }).length;
    },
    stats: function () {
      var o = {};
      [2, 5, 7, 6].forEach(function (n) { var l = D[KEY[n]] || [], r = {}; l.forEach(function (x) { var k = x._th + ' d' + x._d; r[k] = (r[k] || 0) + 1; }); o[n] = r; });
      return o;
    }
  };
  root.SALLE_FILTRE = META;
})(typeof window !== 'undefined' ? window : this);
