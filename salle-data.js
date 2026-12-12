// Contenus de la Salle de jeux : indices, mots mystère, estimations, enchères.
// Tout est écrit pour un public de 6e à 3e et pour les familles (pas de savoir trop pointu).
window.SALLE_DATA = {
  // Indices qui tombent : 5 indices, du plus difficile (1) au plus facile (5). ok = réponses acceptées (sans accents).
  indices: [
    { r: 'Le poulpe', ok: ['poulpe', 'pieuvre'], cat: 'Animaux', c: ['Je n\'ai aucun os, mais je passe par un trou minuscule.', 'J\'ai trois cœurs et du sang bleu.', 'Je vis dans l\'eau salée et je sais changer de couleur.', 'J\'ai huit bras couverts de ventouses.', 'Je lance de l\'encre quand j\'ai peur : on me dit aussi « pieuvre ».'] },
    { r: 'La tour Eiffel', ok: ['tour eiffel', 'eiffel'], cat: 'Monuments', c: ['À ma naissance, on devait me démonter au bout de 20 ans.', 'Mon antenne radio m\'a sauvée de la démolition.', 'On me repeint en entier environ tous les sept ans.', 'J\'ai été inaugurée en 1889 pour une exposition universelle.', 'Je mesure environ 330 mètres et je domine Paris.'] },
    { r: 'Léonard de Vinci', ok: ['vinci', 'leonard'], cat: 'Personnages', c: ['J\'écrivais en miroir, de droite à gauche.', 'J\'ai dessiné des machines volantes bien avant les avions.', 'Je suis né en 1452 près d\'un village d\'Italie dont je porte le nom.', 'J\'ai peint une femme au sourire mystérieux.', 'Je suis le peintre de la Joconde.'] },
    { r: 'Le mont Blanc', ok: ['mont blanc'], cat: 'Géographie', c: ['Un tunnel de plus de 11 km passe sous moi.', 'Je suis voisin de deux pays : la France et l\'Italie.', 'Chamonix est au pied de mon versant français.', 'Je suis le plus haut sommet des Alpes.', 'Mon nom veut dire « montagne blanche ».'] },
    { r: 'La chauve-souris', ok: ['chauve-souris', 'chauve souris'], cat: 'Animaux', c: ['Je vois mal, mais j\'entends des sons que vous n\'entendez pas.', 'Je m\'oriente avec des ultrasons : c\'est l\'écholocation.', 'Je dors la tête en bas, accrochée par les pattes.', 'Je suis le seul mammifère capable de voler vraiment.', 'Je sors à la tombée de la nuit, avec des ailes en peau.'] },
    { r: 'Un volcan', ok: ['volcan'], cat: 'Nature', c: ['Je peux dormir pendant des siècles, puis me réveiller.', 'Le Vésuve, mon cousin italien, a enseveli Pompéi.', 'Sous terre, ce qui m\'alimente s\'appelle le magma.', 'Je peux cracher des cendres, des gaz et de la lave.', 'Je suis une montagne avec un cratère par où sort de la lave.'] },
    { r: 'Mozart', ok: ['mozart'], cat: 'Musique', c: ['J\'ai composé mes premières pièces vers l\'âge de 5 ans.', 'Enfant, j\'ai joué devant des rois et des reines.', 'Je suis né à Salzbourg en 1756.', 'J\'ai écrit « La Flûte enchantée » et « Les Noces de Figaro ».', 'Mon prénom est Wolfgang Amadeus.'] },
    { r: 'Le Soleil', ok: ['soleil'], cat: 'Espace', c: ['Je représente presque toute la masse de ma famille de planètes.', 'Ma lumière met environ huit minutes à vous atteindre.', 'À ma surface, il fait à peu près 5 500 °C.', 'Je suis une étoile.', 'Sans moi, la Terre serait glacée et sans vie.'] },
    { r: 'Le football', ok: ['football', 'foot'], cat: 'Sports', c: ['Une de mes règles les plus discutées s\'appelle le hors-jeu.', 'Je me joue à onze contre onze, dont un gardien.', 'Un match dure deux fois 45 minutes.', 'On me joue avec les pieds : seul le gardien peut utiliser les mains.', 'Je suis le sport de la Coupe du monde.'] },
    { r: 'Le cœur', ok: ['coeur'], cat: 'Corps humain', c: ['Je bats environ 100 000 fois par jour.', 'Je pèse à peu près 300 grammes chez un adulte.', 'J\'ai quatre cavités : deux oreillettes et deux ventricules.', 'Je pompe le sang dans tout le corps.', 'On m\'entend battre en posant l\'oreille sur la poitrine.'] },
    { r: 'Napoléon Bonaparte', ok: ['napoleon', 'bonaparte'], cat: 'Histoire', c: ['Je suis né en Corse, à Ajaccio, en 1769.', 'Je suis mort sur l\'île de Sainte-Hélène, dans l\'Atlantique.', 'J\'ai fait rédiger le Code civil en 1804.', 'Je me suis couronné empereur à Notre-Dame.', 'J\'ai perdu ma dernière bataille à Waterloo.'] },
    { r: 'La Lune', ok: ['lune'], cat: 'Espace', c: ['Je m\'éloigne de la Terre de quelques centimètres par an.', 'Il n\'y a ni vent ni pluie sur moi : les traces de pas y durent très longtemps.', 'Douze hommes ont marché sur moi.', 'Je tourne autour de la Terre en environ 27 jours.', 'Je change de forme dans le ciel : croissant, quartier, pleine.'] },
    { r: 'La girafe', ok: ['girafe'], cat: 'Animaux', c: ['Mon cœur pèse plus de 10 kilos.', 'Je dors très peu, souvent debout.', 'Ma langue noire mesure environ 45 centimètres.', 'Je mange les feuilles au sommet des acacias.', 'J\'ai un très long cou et des taches.'] },
    { r: 'Le Louvre', ok: ['louvre'], cat: 'Monuments', c: ['J\'ai d\'abord été une forteresse, puis un palais royal.', 'Une pyramide de verre marque mon entrée depuis 1989.', 'Je suis le musée le plus visité du monde.', 'La Joconde habite chez moi.', 'Je suis un immense musée de Paris, au bord de la Seine.'] },
    { r: 'Le Tour de France', ok: ['tour de france'], cat: 'Sports', c: ['Je suis né en 1903.', 'Je dure trois semaines, en juillet.', 'Le meilleur du classement porte un maillot jaune.', 'J\'arrive chaque année sur les Champs-Élysées.', 'Je suis la plus célèbre course de vélo du monde.'] },
    { r: 'Le Tyrannosaure', ok: ['tyrannosaure', 't-rex', 't rex', 'trex', 'tyrannosaurus'], cat: 'Animaux', c: ['Mes bras minuscules n\'avaient que deux doigts.', 'Je vivais en Amérique du Nord, il y a environ 68 millions d\'années.', 'Ma mâchoire pouvait broyer des os.', 'Je suis un grand carnivore, le roi des dinosaures.', 'On m\'appelle aussi « T. rex ».'] },
    { r: 'L\'arc-en-ciel', ok: ['arc-en-ciel', 'arc en ciel', 'arcenciel'], cat: 'Nature', c: ['Je suis dû à la lumière qui traverse des gouttes d\'eau.', 'Pour me voir, le Soleil doit être dans ton dos.', 'J\'apparais quand il pleut alors que le Soleil brille.', 'On me décrit avec sept couleurs, du rouge au violet.', 'Je forme un grand arc coloré dans le ciel.'] },
    { r: 'La pizza', ok: ['pizza'], cat: 'Cuisine', c: ['Je suis née à Naples.', 'Ma version la plus simple porte le nom d\'une reine d\'Italie.', 'On me cuit dans un four très chaud, souvent à bois.', 'On me coupe en parts triangulaires.', 'Je suis une galette ronde avec de la tomate et du fromage.'] },
    { r: 'L\'océan Pacifique', ok: ['pacifique', 'ocean pacifique'], cat: 'Géographie', c: ['Magellan m\'a donné un nom qui veut dire « paisible ».', 'La fosse des Mariannes, le point le plus profond, est chez moi.', 'Je borde l\'Asie, l\'Australie et les Amériques.', 'Je couvre près d\'un tiers de la surface de la Terre.', 'Je suis le plus grand océan du monde.'] },
    { r: 'Marie Curie', ok: ['curie', 'marie curie'], cat: 'Sciences', c: ['Je suis née à Varsovie en 1867.', 'Ma fille Irène a, elle aussi, reçu un prix Nobel.', 'J\'ai découvert deux éléments : le polonium et le radium.', 'J\'ai reçu deux prix Nobel, en physique puis en chimie.', 'Je suis la scientifique de la radioactivité.'] },
    { r: 'Le hérisson', ok: ['herisson'], cat: 'Animaux', c: ['Je dors tout l\'hiver dans un tas de feuilles.', 'J\'ai entre 5 000 et 7 000 piquants.', 'Je mange des insectes, des limaces et des vers.', 'Je me mets en boule quand j\'ai peur.', 'Mon dos est couvert de piquants.'] },
    { r: 'Christophe Colomb', ok: ['colomb', 'christophe colomb'], cat: 'Histoire', c: ['Je suis navigateur et je viens de Gênes, mais je travaille pour l\'Espagne.', 'Mes trois navires s\'appelaient la Niña, la Pinta et la Santa María.', 'Je cherchais la route des Indes en allant vers l\'ouest.', 'J\'ai atteint l\'Amérique en 1492.', 'On dit que j\'ai « découvert » le Nouveau Monde.'] },
    { r: 'Le piano', ok: ['piano'], cat: 'Musique', c: ['Au départ, on m\'appelait « pianoforte ».', 'J\'ai 88 touches : 52 blanches et 36 noires.', 'Des marteaux frappent mes cordes quand tu appuies sur une touche.', 'Je suis un instrument à clavier.', 'On me joue assis, avec les dix doigts.'] },
    { r: 'La tortue', ok: ['tortue'], cat: 'Animaux', c: ['Certaines de mes cousines vivent plus de 150 ans.', 'Je n\'ai pas de dents, mais un bec.', 'Ma carapace fait partie de mon squelette.', 'Je pars lentement, mais j\'arrive parfois avant le lièvre.', 'Je suis lente et je porte ma maison sur le dos.'] },
    { r: 'Les Jeux olympiques', ok: ['jeux olympiques', 'jo', 'olympiques'], cat: 'Sports', c: ['Je suis né dans la Grèce antique, à Olympie.', 'On m\'a relancé à Athènes en 1896.', 'On m\'organise tous les quatre ans, été et hiver en alternance.', 'Mon symbole est fait de cinq anneaux entrelacés.', 'On y gagne des médailles d\'or, d\'argent et de bronze.'] },
    { r: 'L\'abeille', ok: ['abeille'], cat: 'Animaux', c: ['Je danse pour indiquer à mes sœurs où sont les fleurs.', 'Je vis dans une ruche avec une seule reine.', 'En général, je meurs après avoir piqué.', 'Je fabrique du miel à partir du nectar.', 'Je suis un insecte jaune et noir qui butine.'] },
    { r: 'Le château de Versailles', ok: ['versailles', 'chateau de versailles'], cat: 'Monuments', c: ['Louis XIV m\'a agrandi pour y installer toute la cour.', 'Un célèbre traité de 1919 a été signé dans ma plus belle galerie.', 'J\'ai une Galerie des Glaces.', 'Les rois de France y vivaient jusqu\'en 1789.', 'Je suis un immense palais près de Paris, avec de grands jardins.'] },
    { r: 'La fourmi', ok: ['fourmi'], cat: 'Animaux', c: ['Je peux porter jusqu\'à cinquante fois mon poids.', 'Je communique grâce à des odeurs appelées phéromones.', 'Je vis dans une colonie avec une reine.', 'J\'ai six pattes et deux antennes.', 'Je suis un tout petit insecte qui marche en file indienne.'] },
    { r: 'Le Nil', ok: ['nil'], cat: 'Géographie', c: ['Mes crues fertilisaient les terres de l\'Égypte ancienne.', 'Je mesure plus de 6 500 kilomètres.', 'Je me jette dans la mer Méditerranée.', 'Je traverse Le Caire, près des pyramides.', 'Je suis le grand fleuve d\'Égypte.'] },
    { r: 'Harry Potter', ok: ['harry potter', 'harry'], cat: 'Livres et films', c: ['Au début, je dors dans le placard sous l\'escalier.', 'J\'ai une cicatrice en forme d\'éclair sur le front.', 'Ma chouette blanche s\'appelle Hedwige.', 'Je suis élève à Poudlard, l\'école des sorciers.', 'Je suis le jeune sorcier héros d\'une saga écrite par J. K. Rowling.'] }
  ],

  // Mot mystère : un thème, puis un mot dont les lettres apparaissent une à une.
  mots: [
    ['Animal', 'ÉLÉPHANT'], ['Animal', 'CROCODILE'], ['Animal', 'PAPILLON'], ['Animal', 'KANGOUROU'], ['Animal', 'ESCARGOT'], ['Animal', 'DAUPHIN'], ['Animal', 'PINGOUIN'], ['Animal', 'LIBELLULE'], ['Animal', 'HIPPOPOTAME'], ['Animal', 'ÉCUREUIL'], ['Animal', 'CAMÉLÉON'], ['Animal', 'FLAMANT'],
    ['À manger', 'CROISSANT'], ['À manger', 'CHOCOLAT'], ['À manger', 'SPAGHETTI'], ['À manger', 'FRAMBOISE'], ['À manger', 'HAMBURGER'], ['À manger', 'CAMEMBERT'], ['À manger', 'ARTICHAUT'], ['À manger', 'PAMPLEMOUSSE'], ['À manger', 'BAGUETTE'], ['À manger', 'MACARON'], ['À manger', 'RACLETTE'],
    ['Métier', 'BOULANGER'], ['Métier', 'POMPIER'], ['Métier', 'ASTRONAUTE'], ['Métier', 'INFIRMIÈRE'], ['Métier', 'ÉLECTRICIEN'], ['Métier', 'PLOMBIER'], ['Métier', 'JARDINIER'], ['Métier', 'ARCHITECTE'], ['Métier', 'AGRICULTEUR'], ['Métier', 'PHOTOGRAPHE'],
    ['Sport', 'BASKETBALL'], ['Sport', 'NATATION'], ['Sport', 'GYMNASTIQUE'], ['Sport', 'ESCRIME'], ['Sport', 'SKATEBOARD'], ['Sport', 'VOLLEYBALL'], ['Sport', 'ATHLÉTISME'], ['Sport', 'PLONGEON'],
    ['Nature', 'MONTAGNE'], ['Nature', 'TOURNESOL'], ['Nature', 'CASCADE'], ['Nature', 'VOLCAN'], ['Nature', 'TEMPÊTE'], ['Nature', 'GLACIER'], ['Nature', 'PRAIRIE'], ['Nature', 'COQUELICOT'],
    ['À la maison', 'ASPIRATEUR'], ['À la maison', 'PARAPLUIE'], ['À la maison', 'TÉLÉPHONE'], ['À la maison', 'ORDINATEUR'], ['À la maison', 'RÉFRIGÉRATEUR'], ['À la maison', 'CALCULATRICE'], ['À la maison', 'HORLOGE'], ['À la maison', 'LUNETTES'],
    ['Lieu', 'AÉROPORT'], ['Lieu', 'BIBLIOTHÈQUE'], ['Lieu', 'CATHÉDRALE'], ['Lieu', 'PYRAMIDE'], ['Lieu', 'LABYRINTHE'], ['Lieu', 'MONTGOLFIÈRE'], ['Lieu', 'TÉLÉPHÉRIQUE'],
    ['Sciences', 'MICROSCOPE'], ['Sciences', 'GRAVITÉ'], ['Sciences', 'ÉCLIPSE'], ['Sciences', 'PLANÈTE'], ['Sciences', 'TRANSISTOR'], ['Sciences', 'ÉLECTRICITÉ'], ['Sciences', 'THERMOMÈTRE']
  ],

  // Estimation : la réponse est un nombre. u = unité affichée. n = petite précision lue par l'admin.
  estim: [
    { q: 'Combien d\'os y a-t-il dans le corps d\'un adulte ?', a: 206, u: 'os' },
    { q: 'Combien de touches a un piano standard ?', a: 88, u: 'touches' },
    { q: 'Quelle est la longueur d\'un marathon, en kilomètres ?', a: 42.195, u: 'km' },
    { q: 'En quelle année la Révolution française a-t-elle commencé ?', a: 1789, u: '' },
    { q: 'En quelle année la tour Eiffel a-t-elle été inaugurée ?', a: 1889, u: '' },
    { q: 'En quelle année l\'homme a-t-il marché sur la Lune pour la première fois ?', a: 1969, u: '' },
    { q: 'Quelle distance sépare la Terre de la Lune, en milliers de kilomètres ?', a: 384, u: 'milliers de km', n: '384 400 km en moyenne' },
    { q: 'Combien de dents a un adulte, dents de sagesse comprises ?', a: 32, u: 'dents' },
    { q: 'Combien de jours dure une année sur Mars ?', a: 687, u: 'jours terrestres' },
    { q: 'Quelle est la hauteur de la tour Eiffel, antennes comprises, en mètres ?', a: 330, u: 'm' },
    { q: 'Combien y a-t-il de départements français, outre-mer compris ?', a: 101, u: 'départements' },
    { q: 'Combien de pays sont membres de l\'ONU ?', a: 193, u: 'pays' },
    { q: 'Combien de litres de sang a un adulte, à peu près ?', a: 5, u: 'litres' },
    { q: 'Quelle est la vitesse de la lumière, en milliers de kilomètres par seconde ?', a: 300, u: 'milliers de km/s', n: '299 792 km/s' },
    { q: 'Combien y a-t-il de secondes dans une journée ?', a: 86400, u: 'secondes' },
    { q: 'Quelle est la longueur de la Loire, en kilomètres ?', a: 1006, u: 'km' },
    { q: 'Combien de cases a un échiquier ?', a: 64, u: 'cases' },
    { q: 'Quelle est l\'altitude de l\'Everest, en mètres ?', a: 8849, u: 'm' },
    { q: 'Quel est le tour de la Terre à l\'équateur, en kilomètres ?', a: 40075, u: 'km' },
    { q: 'Quel est l\'âge de la Terre, en milliards d\'années ?', a: 4.5, u: 'milliards d\'années', n: 'environ 4,54 milliards' },
    { q: 'Quelle est la superficie de la France métropolitaine, en milliers de km² ?', a: 551, u: 'milliers de km²' },
    { q: 'Combien de mois dure la gestation d\'une éléphante ?', a: 22, u: 'mois' },
    { q: 'Combien de pays sont membres de l\'Union européenne ?', a: 27, u: 'pays' },
    { q: 'Combien de joueurs y a-t-il sur le terrain pendant un match de rugby à XV, les deux équipes ensemble ?', a: 30, u: 'joueurs' },
    { q: 'Combien de millions d\'habitants compte la France, à peu près ?', a: 68, u: 'millions', n: 'un peu plus de 68 millions' },
    { q: 'Combien de kilogrammes pèse un éléphant d\'Afrique adulte, en tonnes ?', a: 6, u: 'tonnes', n: 'entre 4 et 7 tonnes selon les individus' },
    { q: 'Quelle est la profondeur de la fosse des Mariannes, en mètres ?', a: 10935, u: 'm', n: 'environ 11 000 m' }
  ],

  // Enchères : « combien peux-tu en citer ? ». ex = quelques réponses valables pour aider l'admin à juger.
  encheres: [
    { q: 'Citer des planètes du système solaire', max: 8, ex: ['Mercure', 'Vénus', 'Terre', 'Mars', 'Jupiter', 'Saturne', 'Uranus', 'Neptune'] },
    { q: 'Citer des fleuves de France', max: 12, ex: ['Loire', 'Seine', 'Rhône', 'Garonne', 'Dordogne', 'Marne', 'Saône', 'Meuse', 'Charente', 'Somme', 'Vilaine', 'Rhin'] },
    { q: 'Citer des os du corps humain', max: 14, ex: ['crâne', 'fémur', 'tibia', 'péroné', 'humérus', 'radius', 'cubitus', 'clavicule', 'omoplate', 'sternum', 'côtes', 'vertèbres', 'rotule', 'bassin', 'mâchoire'] },
    { q: 'Citer des sports d\'équipe', max: 12, ex: ['football', 'rugby', 'basket', 'handball', 'volley', 'hockey', 'water-polo', 'baseball', 'cricket', 'football américain', 'ultimate', 'softball'] },
    { q: 'Citer des instruments à cordes', max: 10, ex: ['violon', 'alto', 'violoncelle', 'contrebasse', 'guitare', 'harpe', 'banjo', 'mandoline', 'ukulélé', 'luth', 'piano (cordes frappées)'] },
    { q: 'Citer des légumes', max: 15, ex: ['carotte', 'courgette', 'poireau', 'brocoli', 'chou', 'haricot vert', 'aubergine', 'poivron', 'radis', 'navet', 'épinard', 'céleri', 'concombre', 'betterave', 'fenouil'] },
    { q: 'Citer des fruits à noyau', max: 8, ex: ['cerise', 'prune', 'pêche', 'abricot', 'nectarine', 'mirabelle', 'datte', 'olive', 'litchi'] },
    { q: 'Citer des capitales européennes', max: 15, ex: ['Paris', 'Londres', 'Madrid', 'Rome', 'Berlin', 'Lisbonne', 'Bruxelles', 'Vienne', 'Athènes', 'Varsovie', 'Dublin', 'Amsterdam', 'Stockholm', 'Oslo', 'Copenhague', 'Prague', 'Budapest', 'Helsinki', 'Berne'] },
    { q: 'Citer des animaux qui vivent en Afrique', max: 12, ex: ['lion', 'éléphant', 'girafe', 'zèbre', 'hippopotame', 'rhinocéros', 'guépard', 'gnou', 'gorille', 'crocodile', 'hyène', 'autruche'] },
    { q: 'Citer des pays d\'Amérique du Sud', max: 10, ex: ['Brésil', 'Argentine', 'Chili', 'Pérou', 'Colombie', 'Venezuela', 'Bolivie', 'Équateur', 'Paraguay', 'Uruguay', 'Guyana', 'Suriname'] },
    { q: 'Citer des instruments à vent', max: 10, ex: ['flûte', 'clarinette', 'hautbois', 'basson', 'saxophone', 'trompette', 'trombone', 'cor', 'tuba', 'harmonica', 'cornemuse', 'piccolo'] },
    { q: 'Citer des personnages de contes de fées', max: 12, ex: ['Cendrillon', 'Blanche-Neige', 'Le Petit Chaperon rouge', 'La Belle au bois dormant', 'Le Petit Poucet', 'Hansel et Gretel', 'Le Chat botté', 'La Belle et la Bête', 'Barbe bleue', 'Raiponce', 'Pinocchio'] }
  ]
};
