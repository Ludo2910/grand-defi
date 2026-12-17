// Contenus en plus pour Le plus probable, Pyramide des mots et Le bon ordre (s'ajoutent à salle-data-tel.js).
(function () {
  var D = window.TEL3_DATA; if (!D) return;
  D.probable = D.probable.concat([
    "rire en regardant un film triste", "arriver le premier à un rendez-vous", "se tromper de salle ou de classe", "réparer une chose avec du scotch",
    "se mettre à chanter dans la rue", "faire une blague à tout le monde le 1er avril", "avoir toujours faim", "dormir dans la voiture pendant un trajet",
    "oublier de répondre à une invitation", "avoir le plus de photos dans son téléphone", "demander le dessert avant le plat", "rater une marche en descendant l'escalier",
    "faire croire qu'il sait faire quelque chose qu'il n'a jamais fait", "emmener un doudou en voyage", "s'inscrire à un cours de cirque", "avoir un fou rire en classe",
    "prendre dix minutes pour choisir un plat", "perdre à un jeu et bouder", "gagner à un jeu et se vanter", "faire un gâteau qui brûle",
    "lire un livre jusqu'à trois heures du matin", "raconter la même histoire plusieurs fois", "rester coincé dans un ascenseur", "se perdre dans un grand magasin",
    "faire un voyage sans valise", "oublier son parapluie le jour de la pluie", "acheter quelque chose dont il n'a pas besoin", "tout laisser pour le dernier moment",
    "rouler le plus doucement possible", "faire des rimes dans la conversation", "prendre le mauvais bus", "découvrir un trésor dans le jardin",
    "se faire des amis dans la file d'attente", "se réveiller avant tout le monde", "ne jamais ranger sa chambre", "inventer un nouveau jeu",
    "parler à voix haute dans un cinéma", "regarder la même série trois fois", "devenir champion d'un sport inconnu", "faire du bruit en grignotant",
    "oublier le mot de passe de son téléphone", "arriver au restaurant sans réserver", "danser sans musique", "écrire une chanson pour un anniversaire",
    "s'asseoir sur une chaise cassée", "se déguiser pour aller au supermarché", "apprendre un tour de magie et le rater", "avoir le fou rire le plus contagieux",
    "gagner un concours de mangeurs de tartines", "attraper un fou rire en plein mariage", "se faire une tresse tout seul", "croiser une célébrité sans la reconnaître",
    "faire une farce avec un coussin péteur", "prendre un selfie avec un inconnu", "dormir pendant une sortie au parc", "emprunter quelque chose et ne jamais le rendre",
    "s'excuser pour tout", "tomber en dansant", "se perdre dans une forêt de maïs", "offrir un cadeau fait main"
  ]);
  D.pyra = D.pyra.concat([
    "Un animal de la ferme", "Un animal sauvage", "Un oiseau", "Un fruit", "Un légume", "Un dessert ou un gâteau", "Un fromage ou un produit laitier",
    "Un pays d'Europe", "Un pays du monde", "Une capitale", "Un fleuve ou un lac", "Un métier du quotidien", "Un prénom de fille", "Un prénom de garçon",
    "Une matière scolaire ou un mot en rapport avec l'école", "Un objet de la salle de bain", "Un objet de la cuisine", "Un jeu ou un jouet", "Un film ou un dessin animé",
    "Une chose qui roule", "Une chose froide", "Une chose qui fait du bruit"
  ]);
  D.ordre = D.ordre.concat([
    { id: 'continents', mode: 'r', gap: 1.25, asc: 'Range ces continents du plus petit au plus grand', desc: 'Range ces continents du plus grand au plus petit',
      it: [['L\'Océanie', 8.5], ['L\'Europe', 10], ['L\'Antarctique', 14], ['L\'Amérique du Sud', 17.8], ['L\'Amérique du Nord', 24.7], ['L\'Afrique', 30.4], ['L\'Asie', 44.6]], fmt: function (v) { return v.toString().replace('.', ',') + ' millions de km²'; } },
    { id: 'oceans', mode: 'r', gap: 1.3, asc: 'Range ces océans du plus petit au plus grand', desc: 'Range ces océans du plus grand au plus petit',
      it: [['L\'océan Arctique', 14], ['L\'océan Austral', 20], ['L\'océan Indien', 70], ['L\'océan Atlantique', 106], ['L\'océan Pacifique', 165]], fmt: function (v) { return v + ' millions de km²'; } },
    { id: 'vie', mode: 'r', gap: 1.5, asc: 'Range ces animaux de celui qui vit le moins longtemps à celui qui vit le plus longtemps', desc: 'Range ces animaux de celui qui vit le plus longtemps à celui qui vit le moins longtemps',
      it: [['Le hamster', 2], ['Le lapin', 9], ['Le chien', 13], ['Le cheval', 28], ['L\'éléphant', 65], ['La tortue géante', 150]], fmt: function (v) { return 'environ ' + v + (v > 1 ? ' ans' : ' an'); } },
    { id: 'annee', mode: 'r', gap: 1.5, asc: 'Range ces planètes de celle qui fait son tour du Soleil le plus vite à la plus lente', desc: 'Range ces planètes de celle qui fait son tour du Soleil le plus lentement à la plus vite',
      it: [['Mercure', 88], ['Vénus', 225], ['La Terre', 365], ['Mars', 687], ['Jupiter', 4333]], fmt: function (v) { return v + ' jours'; } },
    { id: 'joueurs', mode: 'r', gap: 1.15, asc: 'Range ces sports de celui qui a le moins de joueurs sur le terrain à celui qui en a le plus', desc: 'Range ces sports de celui qui a le plus de joueurs sur le terrain à celui qui en a le moins',
      it: [['Le basket-ball', 5], ['Le volley-ball', 6], ['Le handball', 7], ['Le football', 11], ['Le rugby à XV', 15]], fmt: function (v) { return v + ' joueurs par équipe'; } },
    { id: 'transports', mode: 'r', gap: 1.5, asc: 'Range ces moyens de transport du plus lent au plus rapide', desc: 'Range ces moyens de transport du plus rapide au plus lent',
      it: [['Le piéton', 5], ['Le vélo', 20], ['La voiture sur autoroute', 130], ['Le TGV', 320], ['L\'avion de ligne', 900]], fmt: function (v) { return 'environ ' + v + ' km/h'; } },
    { id: 'histoire2', mode: 'd', gap: 20, asc: 'Range ces événements du plus ancien au plus récent', desc: 'Range ces événements du plus récent au plus ancien',
      it: [['La bataille d\'Hastings', 1066], ['Jeanne d\'Arc délivre Orléans', 1429], ['La bataille de Marignan', 1515], ['Louis XIV devient roi', 1643], ['La Révolution française', 1789], ['La guerre de 1870', 1870], ['La Première Guerre mondiale', 1914], ['La Ve République', 1958], ['L\'abolition de la peine de mort en France', 1981]],
      fmt: function (v) { return String(v); } },
    { id: 'films', mode: 'd', gap: 4, asc: 'Range ces films du plus ancien au plus récent', desc: 'Range ces films du plus récent au plus ancien',
      it: [['Blanche-Neige et les sept nains', 1937], ['Star Wars', 1977], ['E.T. l\'extra-terrestre', 1982], ['Le Roi Lion', 1994], ['Toy Story', 1995], ['Titanic', 1997], ['Shrek', 2001], ['La Reine des neiges', 2013]],
      fmt: function (v) { return String(v); } },
    { id: 'jv', mode: 'd', gap: 4, asc: 'Range ces jeux vidéo du plus ancien au plus récent', desc: 'Range ces jeux vidéo du plus récent au plus ancien',
      it: [['Pong', 1972], ['Pac-Man', 1980], ['Super Mario Bros.', 1985], ['Sonic the Hedgehog', 1991], ['Pokémon Rouge et Bleu', 1996], ['Minecraft', 2011], ['Fortnite', 2017]],
      fmt: function (v) { return String(v); } }
  ]);
})();
