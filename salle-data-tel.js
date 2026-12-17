// Contenus des jeux « famille » du mode télécommande : Le plus probable, Pyramide des mots, Le bon ordre.
// Tout est écrit pour un public de 6e à 3e et pour les familles (rien de gênant, rien de pointu).
window.TEL3_DATA = {
  // Le plus probable : « Qui, parmi nous, est le plus susceptible de … »
  probable: [
    "s'endormir devant un film", "arriver en retard à son propre anniversaire", "oublier où il a posé ses clés",
    "manger tout le gâteau en cachette", "gagner un jeu télévisé", "se perdre avec un GPS", "pleurer devant un dessin animé",
    "devenir célèbre", "parler à son animal comme à un humain", "rater son train", "avoir un fou rire au mauvais moment",
    "rater complètement un plat", "ne jamais répondre aux messages", "tout casser en rangeant", "devenir millionnaire",
    "dire « j'avais raison » même quand il a tort", "faire le tour du monde", "gagner un concours de grimaces",
    "rester debout toute la nuit à jouer", "faire un discours très ému à un mariage", "adopter un animal très inhabituel",
    "se déguiser sans aucune raison", "chanter faux mais très fort", "danser sur une table", "avoir toujours le dernier mot",
    "oublier un anniversaire", "manger de la pizza au petit-déjeuner", "se coucher le dernier", "tomber en panne d'essence",
    "mettre deux chaussettes différentes sans s'en rendre compte", "devenir président", "apprendre une langue juste pour le plaisir",
    "garder son pyjama toute la journée", "courir un marathon", "faire un câlin à tout le monde", "offrir le cadeau le plus génial",
    "envoyer un message à la mauvaise personne", "rester calme dans toutes les situations", "dire « j'arrive » alors qu'il n'est pas parti",
    "se fâcher pour un jeu de société", "tricher aux cartes", "avoir peur d'une toute petite araignée", "savoir réparer n'importe quoi",
    "dépenser tout son argent de poche en une journée", "faire un selfie complètement ridicule", "écrire un livre",
    "survivre seul sur une île déserte", "répondre à une question par une autre question", "fêter Noël dès le 1er novembre",
    "se mettre à rire en plein moment sérieux", "inventer une histoire incroyable pour s'excuser", "gagner à la loterie et ne pas le savoir",
    "faire un gâteau pour tout le quartier", "perdre son téléphone dans la maison", "rire de ses propres blagues"
  ],

  // Pyramide des mots : une catégorie + une lettre tirée au hasard
  pyra: [
    "Un animal", "Un fruit ou un légume", "Un pays", "Une ville", "Un métier", "Un prénom", "Un objet qu'on trouve dans une maison",
    "Un vêtement", "Un sport", "Un plat ou une boisson", "Un instrument de musique", "Un moyen de transport",
    "Une chose qu'on trouve à l'école", "Une chose qu'on trouve à la plage", "Un personnage de film ou de dessin animé",
    "Un outil", "Une chose qu'on trouve dans une trousse ou un sac", "Un mot en rapport avec la nature"
  ],
  pyraLettres: 'ABCDFLMPRST'.split(''),

  // Le bon ordre : des groupes de valeurs, on tire 4 éléments. gap = écart minimum entre deux éléments pour qu'il n'y ait aucune hésitation.
  // mode « r » : rapport minimum entre deux valeurs voisines ; mode « d » : écart minimum en années.
  ordre: [
    { id: 'planetes', mode: 'r', gap: 1.3, asc: 'Range ces planètes de la plus proche à la plus lointaine du Soleil', desc: 'Range ces planètes de la plus lointaine à la plus proche du Soleil',
      it: [['Mercure', 58], ['Vénus', 108], ['La Terre', 150], ['Mars', 228], ['Jupiter', 778], ['Saturne', 1433], ['Uranus', 2872], ['Neptune', 4495]], fmt: function (v) { return v + ' millions de km'; } },
    { id: 'diam', mode: 'r', gap: 1.3, asc: 'Range ces planètes de la plus petite à la plus grosse', desc: 'Range ces planètes de la plus grosse à la plus petite',
      it: [['Mercure', 4879], ['Mars', 6779], ['La Terre', 12742], ['Neptune', 49244], ['Saturne', 116460]], fmt: function (v) { return v + ' km de diamètre'; } },
    { id: 'vitesse', mode: 'r', gap: 1.3, asc: 'Range ces animaux du plus lent au plus rapide', desc: 'Range ces animaux du plus rapide au plus lent',
      it: [['L\'escargot', 0.05], ['La tortue', 0.3], ['L\'humain qui marche', 5], ['L\'éléphant', 40], ['Le cheval au galop', 60], ['L\'autruche', 70], ['Le guépard', 110]], fmt: function (v) { return v + ' km/h'; } },
    { id: 'poids', mode: 'r', gap: 1.4, asc: 'Range ces animaux du plus léger au plus lourd', desc: 'Range ces animaux du plus lourd au plus léger',
      it: [['La souris', 0.02], ['La poule', 2.5], ['Le chat', 4], ['Le loup', 40], ['Le lion', 190], ['L\'ours brun', 300], ['Le cheval', 500], ['La girafe', 1200], ['L\'éléphant', 5000], ['La baleine bleue', 150000]], fmt: function (v) { return v >= 1000 ? (v / 1000) + ' tonnes' : v + ' kg'; } },
    { id: 'monuments', mode: 'r', gap: 1.3, asc: 'Range ces monuments du plus petit au plus haut', desc: 'Range ces monuments du plus haut au plus petit',
      it: [['Le Sphinx', 20], ['L\'Arc de triomphe', 50], ['La statue de la Liberté', 93], ['La pyramide de Khéops', 139], ['La tour Eiffel', 330], ['Le Burj Khalifa', 828]], fmt: function (v) { return v + ' m'; } },
    { id: 'montagnes', mode: 'r', gap: 1.2, asc: 'Range ces sommets du moins haut au plus haut', desc: 'Range ces sommets du plus haut au moins haut',
      it: [['Le Puy de Dôme', 1465], ['Le mont Ventoux', 1912], ['Le mont Fuji', 3776], ['Le mont Blanc', 4806], ['Le Kilimandjaro', 5895], ['L\'Everest', 8849]], fmt: function (v) { return v + ' m'; } },
    { id: 'fleuves', mode: 'r', gap: 1.25, asc: 'Range ces fleuves du plus court au plus long', desc: 'Range ces fleuves du plus long au plus court',
      it: [['La Seine', 777], ['La Loire', 1006], ['Le Rhin', 1233], ['Le Danube', 2850], ['Le Nil', 6650]], fmt: function (v) { return v + ' km'; } },
    { id: 'villes', mode: 'r', gap: 1.3, asc: 'Range ces villes de la moins peuplée à la plus peuplée', desc: 'Range ces villes de la plus peuplée à la moins peuplée',
      it: [['Limoges', 130], ['Reims', 180], ['Rennes', 220], ['Nice', 340], ['Lyon', 520], ['Marseille', 870], ['Paris', 2100]], fmt: function (v) { return v >= 1000 ? 'environ ' + (v / 1000).toString().replace('.', ',') + ' million d\'habitants' : 'environ ' + v + ' 000 habitants'; } },
    { id: 'pays', mode: 'r', gap: 1.5, asc: 'Range ces pays du plus petit au plus grand', desc: 'Range ces pays du plus grand au plus petit',
      it: [['Monaco', 0.000002], ['Le Luxembourg', 0.0026], ['La Belgique', 0.03], ['L\'Italie', 0.3], ['La France', 0.64], ['L\'Inde', 3.3], ['L\'Australie', 7.7], ['La Russie', 17.1]], fmt: function (v) { return v < 0.0001 ? '2 km²' : v < 0.01 ? '2 600 km²' : v < 1 ? Math.round(v * 1000) + ' 000 km²' : v + ' million de km²'; } },
    { id: 'histoire', mode: 'd', gap: 20, asc: 'Range ces événements du plus ancien au plus récent', desc: 'Range ces événements du plus récent au plus ancien',
      it: [['La construction des pyramides de Gizeh', -2500], ['Les premiers Jeux olympiques antiques', -776], ['La mort de Cléopâtre', -30], ['La chute de l\'Empire romain d\'Occident', 476], ['Le couronnement de Charlemagne', 800],
        ['L\'imprimerie de Gutenberg', 1450], ['Christophe Colomb en Amérique', 1492], ['La prise de la Bastille', 1789], ['Napoléon sacré empereur', 1804], ['La Première Guerre mondiale', 1914],
        ['La fin de la Seconde Guerre mondiale', 1945], ['Les premiers pas sur la Lune', 1969], ['La chute du mur de Berlin', 1989], ['Les Bleus champions du monde', 1998], ['Le passage à l\'euro', 2002]],
      fmt: function (v) { return v < 0 ? 'vers ' + (-v) + ' avant J.-C.' : String(v); } },
    { id: 'inventions', mode: 'd', gap: 20, asc: 'Range ces inventions de la plus ancienne à la plus récente', desc: 'Range ces inventions de la plus récente à la plus ancienne',
      it: [['L\'imprimerie', 1450], ['La locomotive à vapeur', 1804], ['La photographie', 1826], ['Le téléphone', 1876], ['L\'avion', 1903], ['La télévision', 1926], ['Le World Wide Web', 1989], ['Le smartphone', 2007]],
      fmt: function (v) { return 'vers ' + v; } },
    { id: 'alpha', mode: 'a', asc: 'Range ces mots dans l\'ordre alphabétique', desc: 'Range ces mots dans l\'ordre alphabétique inverse',
      it: ['Abricot', 'Bateau', 'Cheval', 'Dauphin', 'Fourmi', 'Girafe', 'Hibou', 'Igloo', 'Jardin', 'Koala', 'Lune', 'Montagne', 'Nuage', 'Orange', 'Piano', 'Quille', 'Robot', 'Soleil', 'Tigre', 'Volcan', 'Wagon', 'Yaourt', 'Zèbre'].map(function (w) { return [w, w.toLowerCase().charCodeAt(0)]; }),
      fmt: function () { return ''; } }
  ]
};
