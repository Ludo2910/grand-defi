// Le Grand Défi · contenus en plus pour les jeux du mode télécommande (pour jouer des heures sans retomber sur les mêmes) :
// L'imposteur (paires de mots), Devine le mot (cartes avec mots interdits), Dessin et Tous au crayon (mots à dessiner),
// Le plus probable, Énigmes, Le mot en commun.
(function (root) {
  'use strict';
  var GEN = (root.SALLE && (root.SALLE.gen = root.SALLE.gen || {})) || {};
  var add = function (arr, more, key) {
    var seen = {}; arr.forEach(function (x) { seen[key(x)] = 1; });
    more.forEach(function (x) { var k = key(x); if (!seen[k]) { seen[k] = 1; arr.push(x); } });
  };
  var low = function (s) { return String(s).toLowerCase(); };

  // ---- L'imposteur : deux mots proches ---------------------------------------------------------------------------------
  var PAIRS = ('Lit/Canapé;Fourchette/Cuillère;Bus/Tramway;Requin/Dauphin;Crayon/Stylo;Montagne/Colline;Château/Palais;Pirate/Viking;Sorcière/Fée;Vampire/Zombie;' +
    'Boulanger/Pâtissier;Pompier/Policier;Médecin/Infirmier;Pharmacie/Hôpital;Banane/Mangue;Citron/Orange;Carotte/Radis;Tomate/Poivron;Frites/Chips;Hamburger/Sandwich;' +
    'Glace/Sorbet;Crêpe/Gaufre;Croissant/Pain au chocolat;Lait/Yaourt;Fromage/Beurre;Jus d\'orange/Limonade;Soupe/Purée;Riz/Pâtes;Poulet/Dinde;Saumon/Thon;' +
    'Ski/Snowboard;Basket/Handball;Natation/Plongée;Judo/Karaté;Golf/Mini-golf;Patins/Rollers;Trottinette/Skateboard;Course/Marathon;Boxe/Lutte;Équitation/Poney;' +
    'Piano/Orgue;Batterie/Tambour;Trompette/Saxophone;Flûte/Clarinette;Chanteur/Rappeur;Concert/Festival;Radio/Podcast;Télévision/Ordinateur;Tablette/Téléphone;Console/Ordinateur;' +
    'Écharpe/Bonnet;Chaussettes/Chaussons;Baskets/Bottes;Robe/Jupe;Short/Pantalon;Manteau/Veste;Casquette/Chapeau;Lunettes/Lentilles;Montre/Bracelet;Collier/Bague;' +
    'Plage/Désert;Forêt/Jungle;Rivière/Fleuve;Île/Presqu\'île;Volcan/Montagne;Neige/Grêle;Orage/Tempête;Arc-en-ciel/Aurore boréale;Étoile/Planète;Fusée/Avion;' +
    'Voiture/Camion;Taxi/Uber;Bateau/Sous-marin;Hélicoptère/Drone;Vélo/Trottinette;Parking/Garage;Autoroute/Route;Gare/Aéroport;Hôtel/Camping;Tente/Caravane;' +
    'École/Collège;Professeur/Directeur;Cahier/Classeur;Gomme/Correcteur;Règle/Équerre;Cartable/Sac à dos;Récréation/Cantine;Devoirs/Contrôle;Bibliothèque/Librairie;Musée/Zoo;' +
    'Lion/Léopard;Éléphant/Rhinocéros;Girafe/Zèbre;Ours/Panda;Singe/Gorille;Kangourou/Koala;Pingouin/Manchot;Aigle/Faucon;Hibou/Chouette;Poule/Canard;' +
    'Vache/Chèvre;Mouton/Agneau;Cochon/Sanglier;Lapin/Lièvre;Souris/Hamster;Grenouille/Crapaud;Tortue/Escargot;Abeille/Guêpe;Papillon/Libellule;Fourmi/Araignée;' +
    'Anniversaire/Mariage;Noël/Nouvel An;Halloween/Carnaval;Cadeau/Surprise;Gâteau/Tarte;Bougie/Lampe;Ballon/Bulle;Feu d\'artifice/Pétard;Déguisement/Costume;Masque/Maquillage;' +
    'Roi/Prince;Reine/Princesse;Chevalier/Soldat;Dragon/Dinosaure;Robot/Androïde;Extraterrestre/Fantôme;Magicien/Sorcier;Détective/Espion;Super-héros/Super-vilain;Clown/Mime;' +
    'Salon/Chambre;Cuisine/Salle de bain;Baignoire/Douche;Frigo/Congélateur;Four/Micro-ondes;Lave-linge/Lave-vaisselle;Aspirateur/Balai;Fenêtre/Porte;Escalier/Ascenseur;Grenier/Cave;' +
    'Rose/Tulipe;Sapin/Palmier;Cactus/Bambou;Champignon/Mousse;Herbe/Pelouse;Feuille/Pétale;Jardin/Parc;Ferme/Grange;Tracteur/Moissonneuse;Puits/Fontaine;' +
    'Peinture/Dessin;Photo/Vidéo;Film/Série;Dessin animé/Manga;Roman/Bande dessinée;Poème/Chanson;Théâtre/Opéra;Cirque/Spectacle;Magie/Illusion;Puzzle/Jeu de société;' +
    'Échecs/Dames;Cartes/Dés;Loto/Bingo;Cache-cache/Chat perché;Toboggan/Balançoire;Piscine/Jacuzzi;Sauna/Hammam;Plongeoir/Toboggan aquatique;Parasol/Parapluie;Sable/Galet;' +
    'Matin/Soir;Lundi/Vendredi;Été/Printemps;Hiver/Automne;Petit-déjeuner/Goûter;Dîner/Déjeuner;Réveil/Alarme;Sieste/Nuit;Vacances/Week-end;Voyage/Excursion').split(';');
  GEN.pairs = GEN.pairs || [];
  add(GEN.pairs, PAIRS.map(function (x) { return x.split('/'); }), function (p) { return low(p[0]) + '|' + low(p[1]); });

  // ---- Devine le mot : le mot et quatre mots interdits ----------------------------------------------------------------
  var TAB = ('Banane|jaune,fruit,singe,éplucher;Fraise|rouge,fruit,été,confiture;Pomme|fruit,arbre,rouge,croquer;Carotte|orange,légume,lapin,râper;Fromage|lait,vache,camembert,trou;' +
    'Croissant|boulangerie,beurre,matin,viennoiserie;Baguette|pain,boulangerie,croûte,longue;Crêpe|farine,poêle,Chandeleur,sucre;Soupe|légumes,bol,chaud,cuillère;Frites|pommes de terre,huile,ketchup,friteuse;' +
    'Glace|froid,cornet,vanille,été;Bonbon|sucre,sucré,enfant,dents;Café|tasse,noir,matin,boire;Thé|tasse,feuilles,infusion,Angleterre;Lait|blanc,vache,boire,biberon;' +
    'Chat|miauler,souris,ronronner,animal;Chien|aboyer,os,niche,animal;Lion|roi,savane,crinière,rugir;Éléphant|trompe,gros,défenses,Afrique;Girafe|cou,long,taches,Afrique;' +
    'Requin|mer,dents,aileron,poisson;Abeille|miel,piquer,ruche,fleur;Serpent|ramper,venin,siffler,long;Pingouin|banquise,noir,blanc,froid;Poule|œuf,ferme,picorer,coq;' +
    'Cheval|galoper,selle,poney,écurie;Vache|lait,ferme,meuh,taches;Lapin|carotte,oreilles,sauter,terrier;Dauphin|mer,intelligent,sauter,nager;Papillon|ailes,chenille,voler,couleurs;' +
    'Docteur|malade,soigner,hôpital,médicament;Professeur|école,élève,cours,classe;Boulanger|pain,four,farine,baguette;Facteur|lettres,courrier,boîte,colis;Cuisinier|cuisine,recette,restaurant,plat;' +
    'Coiffeur|cheveux,ciseaux,couper,salon;Policier|voleur,loi,uniforme,sirène;Astronaute|espace,fusée,Lune,combinaison;Pilote|avion,voler,cockpit,ciel;Agriculteur|ferme,champ,tracteur,récolte;' +
    'Plombier|tuyau,eau,fuite,robinet;Peintre|tableau,pinceau,couleur,artiste;Chanteur|chanson,voix,micro,scène;Footballeur|ballon,but,match,équipe;Magicien|tour,chapeau,lapin,baguette;' +
    'Soleil|chaud,jaune,ciel,lumière;Lune|nuit,ciel,croissant,pleine;Étoile|ciel,nuit,briller,filante;Nuage|ciel,blanc,pluie,gris;Orage|éclair,tonnerre,pluie,foudre;' +
    'Arc-en-ciel|couleurs,pluie,soleil,sept;Vent|souffler,air,tempête,éolienne;Mer|eau,sel,vagues,plage;Montagne|haut,sommet,ski,neige;Forêt|arbres,bois,feuilles,promenade;' +
    'Désert|sable,chaud,chameau,soif;Île|mer,entourée,plage,bateau;Rivière|eau,couler,pont,poisson;Volcan|lave,éruption,feu,cratère;Grotte|sombre,pierre,chauve-souris,trou;' +
    'Avion|voler,aéroport,pilote,ciel;Bateau|mer,naviguer,voile,port;Train|rails,gare,wagon,locomotive;Moto|deux roues,casque,rouler,vitesse;Bus|arrêt,transport,chauffeur,ticket;' +
    'Fusée|espace,décoller,astronaute,Lune;Ambulance|hôpital,sirène,blessé,urgence;Hélicoptère|hélice,voler,pilote,ciel;Tracteur|ferme,champ,agriculteur,roues;Trottinette|roues,pousser,guidon,rouler;' +
    'Lit|dormir,chambre,oreiller,couverture;Chaise|asseoir,table,pieds,dossier;Table|manger,pieds,chaise,poser;Lampe|lumière,ampoule,allumer,éclairer;Clé|porte,serrure,ouvrir,trousseau;' +
    'Fenêtre|vitre,ouvrir,maison,regarder;Porte|entrer,clé,poignée,ouvrir;Miroir|reflet,regarder,glace,salle de bain;Horloge|heure,aiguilles,temps,mur;Frigo|froid,cuisine,aliments,congélateur;' +
    'Brosse à dents|dents,dentifrice,brosser,salle de bain;Savon|laver,mains,mousse,bulles;Serviette|essuyer,bain,sécher,plage;Oreiller|lit,tête,dormir,plume;Couverture|lit,chaud,dormir,laine;' +
    'Parapluie|pluie,ouvrir,mouillé,protéger;Valise|voyage,vacances,bagages,roulettes;Sac à dos|école,porter,bretelles,randonnée;Cartable|école,livres,cahiers,dos;Stylo|écrire,encre,bille,crayon;' +
    'Ciseaux|couper,papier,lames,coupant;Gomme|effacer,crayon,erreur,rose;Livre|lire,pages,histoire,bibliothèque;Journal|nouvelles,papier,lire,actualité;Lettre|envoyer,timbre,enveloppe,facteur;' +
    'Téléphone|appeler,portable,sonner,écran;Télévision|écran,regarder,chaîne,télécommande;Ordinateur|clavier,souris,écran,internet;Appareil photo|photo,prendre,objectif,flash;Casque|tête,protéger,moto,vélo;' +
    'Guitare|cordes,musique,instrument,jouer;Piano|touches,noires,blanches,instrument;Batterie|tambour,frapper,baguettes,musique;Violon|cordes,archet,instrument,orchestre;Trompette|souffler,cuivre,instrument,jazz;' +
    'Ballon|rond,jouer,gonfler,foot;Vélo|pédaler,roues,guidon,selle;Toboggan|glisser,parc,enfants,descendre;Balançoire|parc,se balancer,enfant,corde;Cerf-volant|vent,ficelle,voler,ciel;' +
    'Puzzle|pièces,assembler,image,jeu;Dé|six,faces,lancer,jeu;Cartes|jeu,as,roi,mélanger;Échecs|roi,reine,pion,plateau;Poupée|jouer,enfant,jouet,habiller;' +
    'Château|roi,tour,chevalier,pont-levis;Princesse|roi,reine,couronne,conte;Sorcière|balai,chapeau,magie,potion;Fantôme|drap,peur,blanc,hanter;Vampire|sang,dents,nuit,Dracula;' +
    'Pirate|bateau,trésor,crochet,perroquet;Chevalier|armure,épée,cheval,château;Sirène|mer,queue,poisson,chanter;Licorne|corne,cheval,magique,arc-en-ciel;Géant|grand,énorme,taille,conte;' +
    'Bougie|flamme,cire,anniversaire,souffler;Cadeau|offrir,paquet,anniversaire,Noël;Ballon de baudruche|gonfler,fête,éclater,air;Feu d\'artifice|explosion,ciel,couleurs,14 juillet;Déguisement|costume,carnaval,fête,se déguiser;' +
    'Plage|sable,mer,soleil,vacances;Piscine|nager,eau,plonger,bassin;Camping|tente,vacances,nature,caravane;Ski|neige,montagne,glisser,hiver;Randonnée|marcher,montagne,chemin,sac à dos;' +
    'Hiver|froid,neige,saison,décembre;Été|chaud,vacances,soleil,saison;Printemps|fleurs,saison,mars,beau temps;Automne|feuilles,saison,tomber,octobre;Nuit|sombre,dormir,lune,étoiles;' +
    'Cœur|amour,battre,rouge,organe;Dent|bouche,brosser,dentiste,mâcher;Œil|voir,regarder,yeux,paupière;Main|doigts,bras,cinq,toucher;Pied|marcher,chaussure,orteils,jambe;' +
    'Rire|drôle,blague,sourire,joie;Pleurer|larmes,triste,yeux,chagrin;Dormir|lit,nuit,sommeil,rêver;Danser|musique,bouger,danse,soirée;Nager|eau,piscine,brasse,mer;' +
    'Courir|vite,jambes,course,sport;Cuisiner|cuisine,recette,plat,four;Chanter|chanson,voix,musique,micro;Dessiner|crayon,dessin,feuille,artiste;Voyager|vacances,partir,pays,valise').split(';').map(function (x) {
    var p = x.split('|'); return { m: p[0], i: p[1].split(',') };
  });
  GEN.tabou = GEN.tabou || [];
  add(GEN.tabou, TAB, function (x) { return low(x.m); });

  // ---- Dessin / Tous au crayon : mots à dessiner, du plus facile au plus difficile ----------------------------------
  var DESS = {
    1: 'banane,fraise,cerise,carotte,champignon,poire,glace,gâteau,bougie,cadeau,ballon de foot,cerf-volant,papillon,abeille,coccinelle,araignée,serpent,tortue,lapin,souris,canard,poule,cochon,vache,cheval,' +
      'girafe,éléphant,lion,baleine,requin,pieuvre,crabe,étoile de mer,nuage,arc-en-ciel,éclair,flocon,parapluie,lunettes,chapeau,couronne,épée,bouclier,bateau à voile,fusée,avion,hélicoptère,train,camion,' +
      'tracteur,bus,vélo,trottinette,maison,château,tente,arbre,sapin,palmier,cactus,fleur,tulipe,soleil,lune,étoile,montagne,volcan,île,pont,phare,horloge,clé,cadenas,lampe,téléphone,télévision,ordinateur,' +
      'livre,crayon,ciseaux,règle,cartable,chaussette,chaussure,pantalon,robe,tee-shirt,écharpe,bonnet,gant,parasol,seau,pelle,château de sable,bonhomme de neige,citrouille,fantôme,robot,dragon,sirène,licorne',
    2: 'kangourou,crocodile,pingouin,hibou,perroquet,hérisson,escargot,grenouille,dauphin,chameau,zèbre,panda,koala,ours polaire,dinosaure,chauve-souris,mouette,flamant rose,paon,écureuil,' +
      'pizza,hamburger,frites,hot-dog,sandwich,croissant,baguette,crêpe,sucette,barbe à papa,popcorn,tasse de café,théière,fourchette,casserole,poêle,frigo,four,grille-pain,aspirateur,' +
      'guitare,piano,trompette,batterie,violon,micro,casque audio,appareil photo,télescope,loupe,boussole,carte au trésor,coffre au trésor,pirate,chevalier,princesse,sorcière,magicien,clown,astronaute,' +
      'pompier,cuisinier,docteur,facteur,jardinier,peintre,plongeur,skieur,surfeur,footballeur,tour Eiffel,pyramide,igloo,moulin à vent,montgolfière,sous-marin,parachute,ambulance,camion de pompiers,grue,' +
      'toboggan,balançoire,manège,grande roue,piscine,plage,cascade,forêt,désert,jungle,ferme,zoo,cirque,aquarium,bibliothèque,école,hôpital,boulangerie,supermarché,gare',
    3: 'éruption volcanique,naufrage,arc-en-ciel double,éclipse,tornade,inondation,embouteillage,bataille de polochons,bataille de boules de neige,chasse au trésor,course en sac,partie de cache-cache,' +
      'mariage,baptême,remise des diplômes,défilé de mode,concert de rock,match de foot,tour de magie,spectacle de cirque,pique-nique,barbecue,soirée pyjama,anniversaire surprise,déménagement,' +
      'grand ménage,jour de soldes,file d\'attente,salle d\'attente,cours de danse,cours de natation,leçon de conduite,premier jour d\'école,rentrée des classes,voyage dans l\'espace,atterrissage sur la Lune,' +
      'pêche en mer,plongée sous-marine,escalade,saut en parachute,course de voitures,tour de France,marathon,jeux Olympiques,coupe du monde,nuit blanche,cauchemar,rêve,coup de foudre,fou rire,mal de mer,' +
      'gueule de bois,jet lag,panne d\'électricité,crevaison,fuite d\'eau,coup de soleil,rhume,éternuement,hoquet,bâillement,embouteillage sur l\'autoroute,orage en montagne,tempête de sable,aurore boréale,marée haute'
  };
  GEN.dess = GEN.dess || {};
  [1, 2, 3].forEach(function (l) { GEN.dess[l] = GEN.dess[l] || []; add(GEN.dess[l], DESS[l].split(','), low); });

  // ---- Le plus probable -----------------------------------------------------------------------------------------------
  var PROB = ['oublier son propre anniversaire', 'devenir président', 'vivre sur une île déserte', 'adopter dix chats', 'gagner au loto et tout dépenser en une semaine', 'devenir chef cuisinier',
    'écrire un livre', 'jouer dans un film', 'se perdre dans un supermarché', 'parler aux plantes', 'collectionner des objets bizarres', 'manger une pizza au petit-déjeuner', 'partir en voyage sans valise',
    'se tromper de jour pour un rendez-vous', 'appeler un professeur « maman »', 'rire à son propre blague', 'faire une sieste au travail', 'devenir youtubeur', 'gagner une course de lenteur',
    'ranger sa chambre sans qu\'on le lui demande', 'oublier son téléphone dans le frigo', 'avoir la meilleure mémoire', 'connaître toutes les capitales', 'être le premier levé le matin', 'être le dernier couché',
    'réussir un tour de magie', 'savoir jongler', 'grimper le plus haut dans un arbre', 'manger le plus épicé', 'tenir le plus longtemps sans écran', 'devenir astronaute', 'découvrir un trésor',
    'inventer une machine incroyable', 'apprendre une langue en une semaine', 'chanter sous la douche', 'danser dans la rue', 'parler pendant son sommeil', 'ronfler le plus fort', 'oublier le prénom de quelqu\'un',
    'se faire des amis partout', 'garder un secret toute sa vie', 'raconter un secret en moins d\'une heure', 'gagner un concours de cuisine', 'rater une recette de pâtes', 'brûler les crêpes',
    'manger tout le chocolat de Noël en un jour', 'pleurer en épluchant des oignons', 'avoir peur d\'une araignée', 'sauver un animal', 'courir après un bus', 'rater l\'avion', 'arriver en avance partout',
    'avoir toujours faim', 'finir les restes des autres', 'perdre une chaussette par jour', 'porter deux chaussettes différentes', 'mettre son pull à l\'envers', 'se coiffer n\'importe comment',
    'devenir champion d\'échecs', 'battre tout le monde aux jeux vidéo', 'tricher au Monopoly', 'perdre au Uno et bouder', 'avoir la plus grosse collection de chaussures', 'dormir avec une peluche',
    'regarder le même film cent fois', 'connaître toutes les paroles d\'une chanson', 'faire une danse de la victoire', 'crier devant un film d\'horreur', 'avoir le fou rire à un enterrement', 'faire un discours sans préparer',
    'organiser la meilleure fête', 'oublier d\'éteindre la lumière', 'laisser la porte ouverte', 'parler à voix haute tout seul', 'être déguisé à une fête qui ne l\'est pas', 'trouver un billet par terre',
    'adopter un animal en rentrant de promenade', 'monter une entreprise', 'devenir le patron de tout le monde', 'gagner un concours de dessin', 'peindre les murs de sa chambre en fluo', 'avoir un tatouage rigolo',
    'faire le tour du monde à vélo', 'nager avec des dauphins', 'voir une aurore boréale', 'escalader l\'Everest', 'faire du parachute', 'avoir le vertige sur un escabeau', 'tomber amoureux en vacances',
    'se faire une entorse en dansant', 'rester bloqué dans un ascenseur', 'perdre ses clés trois fois par semaine', 'appeler quelqu\'un par erreur', 'envoyer un message à la mauvaise personne',
    'tout oublier en sortant de la maison', 'se lever la nuit pour manger', 'manger du fromage à chaque repas', 'aimer les choux de Bruxelles', 'dire non à un dessert', 'reprendre trois fois du gâteau',
    'devenir végétarien', 'cultiver son propre potager', 'construire une cabane', 'dormir à la belle étoile', 'avoir peur du noir', 'faire peur à tout le monde', 'gagner une partie de cache-cache',
    'se cacher dans un placard', 'lire tout un livre en une nuit', 'écrire des poèmes', 'parler avec un accent inventé', 'imiter tout le monde', 'faire la meilleure imitation d\'un animal',
    'réussir un selfie parfait', 'rater toutes ses photos', 'prendre mille photos de son repas', 'devenir célèbre sur internet', 'gagner un jeu télévisé de culture', 'passer à la télévision',
    'devenir prof', 'devenir pilote de course', 'conduire un tracteur', 'vivre à la montagne', 'vivre à l\'étranger', 'parler cinq langues', 'oublier sa langue maternelle en vacances',
    'se perdre en randonnée', 'faire demi-tour au bout de dix minutes de marche', 'porter un short en hiver', 'porter un bonnet en été', 'avoir toujours froid', 'avoir toujours chaud',
    'faire des grimaces sur toutes les photos', 'cligner des yeux sur toutes les photos', 'réveiller tout le monde le matin', 'se rendormir après le réveil', 'appuyer dix fois sur « répéter »',
    'mettre la musique trop fort', 'chanter faux au karaoké', 'gagner le karaoké', 'jouer de la guitare autour d\'un feu', 'raconter des histoires qui font peur', 'croire aux fantômes',
    'voir un extraterrestre', 'avoir un ami imaginaire', 'parler à son reflet', 'se faire un costume de super-héros', 'sauver la journée', 'trouver une solution à tout'];
  var D3 = root.TEL3_DATA = root.TEL3_DATA || {}; D3.probable = D3.probable || [];
  add(D3.probable, PROB, low);

  // ---- Énigmes en plus ---------------------------------------------------------------------------------------------------
  var D5 = root.TEL5_DATA = root.TEL5_DATA || { enig: [], commun: [] };
  add(D5.enig, [
    ['Plus il est grand, moins on le voit. Qui suis-je ?', 'Le noir', ['noir', 'obscurité', 'brouillard', 'nuit'], 2],
    ['Qu\'est-ce qui a un pied mais ne marche jamais, et qu\'on tient par la tige ?', 'Un verre à pied', ['verre', 'verre à pied', 'champignon', 'lampe'], 2],
    ['Je suis plein de dents mais je ne mange jamais, et je démêle tes cheveux. Qui suis-je ?', 'Un peigne', ['peigne', 'brosse'], 1],
    ['Je n\'ai pas d\'ailes mais je vole, je n\'ai pas d\'yeux mais je pleure. Qui suis-je ?', 'Un nuage', ['nuage'], 2],
    ['Je monte quand la température monte, et je descends quand il fait froid. Qui suis-je ?', 'Un thermomètre', ['thermomètre', 'mercure'], 1],
    ['On me voit dans l\'eau, mais je ne suis jamais mouillé. Qui suis-je ?', 'Un reflet', ['reflet', 'ombre', 'image'], 2],
    ['Je suis à toi, mais je disparais dès que tu le dis à quelqu\'un. Qui suis-je ?', 'Un secret', ['secret'], 2],
    ['Je cours sans jamais m\'arrêter, et pourtant je reste toujours au même endroit sur le mur. Qui suis-je ?', 'Le temps', ['temps', 'horloge', 'pendule'], 3],
    ['Je suis grand comme un bâtiment, je n\'ai pas de poids, et je change de taille dans la journée. Qui suis-je ?', 'Une ombre', ['ombre'], 2],
    ['Je suis le seul endroit où le lundi vient avant le dimanche… sans voyager dans le temps. Qui suis-je ?', 'Le dictionnaire', ['dictionnaire'], 3],
    ['J\'ai des branches mais pas de feuilles, pas de tronc et pas de fruits. Qui suis-je ?', 'Une banque', ['banque', 'agence', 'entreprise'], 3],
    ['Je suis tout rond, j\'ai un trou au milieu, et je tourne quand on m\'écoute. Qui suis-je ?', 'Un disque', ['disque', 'vinyle', 'cd'], 2],
    ['Plus on me lave, plus je deviens sale. Qui suis-je ?', 'L\'eau', ['eau', 'l\'eau'], 2],
    ['Je mesure le temps, mais je n\'ai pas d\'aiguilles : je suis fait de verre et de sable. Qui suis-je ?', 'Un sablier', ['sablier'], 1],
    ['J\'ai une queue mais je ne suis pas un animal, et on m\'attend souvent au supermarché. Qui suis-je ?', 'Une file d\'attente', ['file', 'file d\'attente', 'queue'], 2],
    ['Je suis un fruit, mais aussi une couleur. Qui suis-je ?', 'L\'orange', ['orange'], 1],
    ['Je suis un oiseau noir et blanc qui aime ce qui brille. Qui suis-je ?', 'La pie', ['pie'], 1],
    ['Je suis l\'animal le plus lent de la jungle, et je passe ma vie la tête en bas. Qui suis-je ?', 'Le paresseux', ['paresseux'], 1],
    ['Je suis le seul mammifère capable de voler vraiment. Qui suis-je ?', 'La chauve-souris', ['chauve-souris', 'chauve souris'], 2],
    ['J\'ai huit bras, trois cœurs et du sang bleu. Qui suis-je ?', 'La pieuvre', ['pieuvre', 'poulpe'], 2],
    ['Je change de couleur pour me cacher, et mes yeux bougent chacun de leur côté. Qui suis-je ?', 'Le caméléon', ['caméléon', 'cameleon'], 1],
    ['Je porte mon bébé dans une poche sur mon ventre. Qui suis-je ?', 'Le kangourou', ['kangourou', 'koala'], 1],
    ['Je suis un oiseau qui ne vole pas mais qui court plus vite qu\'un cheval. Qui suis-je ?', 'L\'autruche', ['autruche'], 2]
  ], function (x) { return x[0]; });

  // ---- Le mot en commun en plus -------------------------------------------------------------------------------------------
  add(D5.commun, [
    ['Cheveux', 'Ongles', 'Crayon', 'Coupe', ['coupe-ongles', 'taille'], 3], ['Gâteau', 'Anniversaire', 'Cire', 'Bougie', [], 1], ['Plume', 'Oreiller', 'Bataille', 'Polochon', [], 2],
    ['Pomme', 'Orange', 'Raisin', 'Jus', [], 1], ['Œuf', 'Poule', 'Nid', 'Coq', ['poule'], 3], ['Thé', 'Café', 'Chocolat', 'Tasse', ['boisson chaude'], 1], ['Salle', 'Bain', 'Moussant', 'Bain', [], 1],
    ['Soupe', 'Café', 'Thé', 'Cuillère', ['cuillere', 'tasse'], 2], ['Neige', 'Glace', 'Patins', 'Hiver', [], 1], ['Lune', 'Soleil', 'Étoile', 'Ciel', ['espace', 'astre'], 1],
    ['Coup', 'Vent', 'Rafale', 'Vent', [], 2], ['Roue', 'Secours', 'Crevaison', 'Pneu', ['roue de secours'], 2], ['Course', 'Relais', 'Témoin', 'Relais', [], 3], ['Sirop', 'Toux', 'Pharmacie', 'Médicament', ['sirop'], 2],
    ['Pot', 'Vin', 'Pourboire', 'Pot', [], 3], ['Cœur', 'Pique', 'Trèfle', 'Carreau', ['cartes', 'carte'], 2], ['Roi', 'Dame', 'Valet', 'Cartes', ['carte', 'jeu de cartes'], 1],
    ['Fou', 'Tour', 'Cavalier', 'Échecs', ['echecs', 'roi', 'reine'], 2], ['Do', 'Ré', 'Mi', 'Notes', ['musique', 'note', 'fa'], 1], ['Rouge', 'Jaune', 'Bleu', 'Couleurs', ['couleur', 'primaires'], 1],
    ['Lundi', 'Mardi', 'Mercredi', 'Jours', ['semaine', 'jour', 'jeudi'], 1], ['Janvier', 'Février', 'Mars', 'Mois', ['mois', 'hiver', 'avril'], 1], ['Ski', 'Luge', 'Raquettes', 'Neige', ['montagne', 'hiver'], 1],
    ['Raquette', 'Filet', 'Balle', 'Tennis', ['ping-pong', 'badminton'], 1], ['Panier', 'Ballon', 'Dribble', 'Basket', ['basketball'], 1], ['But', 'Gardien', 'Penalty', 'Football', ['foot'], 1],
    ['Selle', 'Guidon', 'Pédale', 'Vélo', ['bicyclette'], 1], ['Voile', 'Mât', 'Coque', 'Bateau', ['voilier'], 1], ['Aile', 'Cockpit', 'Réacteur', 'Avion', [], 1],
    ['Trompe', 'Défenses', 'Oreilles', 'Éléphant', ['elephant'], 1], ['Crinière', 'Savane', 'Rugir', 'Lion', [], 1], ['Plume', 'Bec', 'Nid', 'Oiseau', [], 1],
    ['Écaille', 'Nageoire', 'Branchies', 'Poisson', [], 1], ['Racine', 'Tronc', 'Branche', 'Arbre', [], 1], ['Pétale', 'Tige', 'Bouquet', 'Fleur', [], 1],
    ['Lame', 'Manche', 'Couper', 'Couteau', [], 1], ['Clavier', 'Souris', 'Écran', 'Ordinateur', ['pc'], 1], ['Aiguille', 'Cadran', 'Bracelet', 'Montre', [], 1]
  ].filter(function (x) { return x[0] !== 'Salle' && x[3] !== 'Pot' && x[3] !== 'Vent' && x[3] !== 'Coupe' && x[3] !== 'Coq' && x[3] !== 'Relais'; }), function (x) { return low(x[3]) + ':' + low(x[0]); });
})(typeof window !== 'undefined' ? window : this);

// ---- Qui suis-je ? : personnages en plus (5 indices, du plus difficile au plus facile) ---------------------------------------
(function (root) {
  'use strict';
  var D = root.SALLE_DATA; if (!D || !D.indices) return;
  var P = [
    ['Astérix', ['asterix'], 1, ['Je vis dans un village qui résiste encore et toujours.', 'Mon meilleur ami livre des menhirs.', 'Je bois une potion préparée par un druide.', 'Je suis petit, blond, avec un casque ailé.', 'Je suis le Gaulois le plus célèbre de la BD.']],
    ['Obélix', ['obelix'], 1, ['Je ne suis pas gros, je suis juste un peu enveloppé.', 'Mon chien s\'appelle Idéfix.', 'J\'adore les sangliers rôtis.', 'Je suis tombé dans la marmite de potion magique bébé.', 'Je livre des menhirs avec mon ami Astérix.']],
    ['Tintin', [], 1, ['Je suis reporter, mais on me voit rarement écrire un article.', 'Je suis allé sur la Lune bien avant 1969.', 'Mon meilleur ami est un capitaine qui jure beaucoup.', 'J\'ai une houppe et un pantalon de golf.', 'Mon chien blanc s\'appelle Milou.']],
    ['Le capitaine Haddock', ['haddock', 'capitaine haddock'], 2, ['Je vis au château de Moulinsart.', 'J\'adore le whisky et je déteste les perroquets.', 'Mes jurons sont célèbres : « Mille sabords ! »', 'Je suis marin, avec une barbe et une casquette.', 'Je suis le grand ami de Tintin.']],
    ['Spirou', [], 3, ['Je suis groom dans un grand hôtel.', 'Mon ami s\'appelle Fantasio.', 'Mon écureuil s\'appelle Spip.', 'Je porte un uniforme rouge et un petit calot.', 'Mon nom ressemble à celui d\'un écureuil en wallon.']],
    ['Lucky Luke', ['lucky luke'], 1, ['Je suis un cow-boy solitaire, loin de chez moi.', 'Mon cheval s\'appelle Jolly Jumper.', 'Je poursuis souvent les frères Dalton.', 'Je chante « I\'m a poor lonesome cowboy ».', 'Je tire plus vite que mon ombre.']],
    ['Gaston Lagaffe', ['gaston', 'lagaffe'], 2, ['Je travaille dans une maison d\'édition… quand je travaille.', 'J\'ai un chat dingue et une mouette rieuse.', 'J\'invente des machines qui explosent souvent.', 'Mon patron, Prunelle, crie souvent mon nom.', 'Je fais gaffe sur gaffe : « M\'enfin ! »']],
    ['Le Petit Nicolas', ['petit nicolas', 'nicolas'], 2, ['Mes copains s\'appellent Alceste, Clotaire et Rufus.', 'Alceste mange tout le temps.', 'Ma maîtresse est très gentille.', 'Mes histoires ont été écrites par Goscinny.', 'Je suis un écolier rigolo des années 50.']],
    ['Harry Potter', ['harry'], 1, ['J\'ai grandi dans un placard sous l\'escalier.', 'Ma chouette s\'appelle Hedwige.', 'J\'ai une cicatrice en forme d\'éclair.', 'Je vais à l\'école Poudlard.', 'Je suis le sorcier le plus célèbre de la littérature jeunesse.']],
    ['Hermione Granger', ['hermione'], 1, ['Mes parents sont dentistes.', 'J\'ai un chat roux, Pattenrond.', 'Je connais tous les livres de la bibliothèque.', 'Je suis la meilleure élève de Poudlard.', 'Je suis la meilleure amie de Harry et de Ron.']],
    ['Dumbledore', ['albus dumbledore'], 2, ['J\'adore les bonbons au citron.', 'Mon phénix s\'appelle Fumseck.', 'J\'ai une très longue barbe blanche.', 'Je suis le directeur de Poudlard.', 'Mon prénom est Albus.']],
    ['Gandalf', [], 2, ['Je suis gris, puis je deviens blanc.', 'Je fume la pipe avec les hobbits.', 'Je crie : « Vous ne passerez pas ! »', 'Je suis un magicien avec un grand chapeau pointu.', 'Je guide la communauté de l\'Anneau.']],
    ['Frodon', ['frodon sacquet', 'frodo'], 2, ['J\'habite la Comté, dans une maison creusée dans la colline.', 'Mon fidèle ami s\'appelle Sam.', 'Mon oncle Bilbon m\'a laissé un trésor.', 'Je dois détruire un anneau dans un volcan.', 'Je suis le hobbit héros du Seigneur des anneaux.']],
    ['Dark Vador', ['dark vador', 'vador', 'darth vader', 'anakin'], 1, ['J\'ai été un jeune pilote de course très doué.', 'Je respire très bruyamment.', 'Je porte un casque et une cape noire.', 'Mon sabre laser est rouge.', 'Je dis : « Luke, je suis ton père. »']],
    ['Yoda', [], 1, ['J\'ai plus de 900 ans.', 'Je vis caché sur une planète marécageuse.', 'Je parle les mots à l\'envers.', 'Je suis petit, vert, avec de grandes oreilles.', 'Je suis un grand maître Jedi.']],
    ['Mickey', ['mickey mouse'], 1, ['Je suis né en 1928 dans un dessin animé sur un bateau.', 'Mon chien s\'appelle Pluto.', 'Ma fiancée s\'appelle Minnie.', 'J\'ai de grandes oreilles rondes et des gants blancs.', 'Je suis la souris la plus célèbre du monde.']],
    ['Donald', ['donald duck'], 1, ['J\'ai trois neveux : Riri, Fifi et Loulou.', 'Mon oncle est très riche et très avare.', 'Je me mets souvent en colère.', 'Je porte une vareuse de marin, sans pantalon.', 'Je suis le canard le plus célèbre de Disney.']],
    ['Picsou', ['oncle picsou', 'balthazar picsou'], 2, ['Je suis né en Écosse.', 'Je garde précieusement mon sou fétiche.', 'Je plonge dans mon argent comme dans une piscine.', 'Je suis l\'oncle de Donald.', 'Je suis le canard le plus riche du monde.']],
    ['Simba', [], 1, ['Mon meilleur ami d\'enfance est une lionne, Nala.', 'Mon oncle Scar m\'a trahi.', 'J\'ai vécu avec un phacochère et un suricate.', '« Hakuna Matata » est ma devise de jeunesse.', 'Je suis le héros du Roi lion.']],
    ['Elsa', [], 1, ['Ma petite sœur s\'appelle Anna.', 'Je suis reine d\'Arendelle.', 'J\'ai construit un palais de glace.', 'Je chante « Libérée, délivrée ».', 'Je fais de la neige et de la glace avec mes mains.']],
    ['Olaf', [], 1, ['J\'adore les câlins tout chauds.', 'Mon nez est une carotte.', 'Je rêve de voir l\'été.', 'Elsa m\'a créé.', 'Je suis le bonhomme de neige de La Reine des neiges.']],
    ['Buzz l\'Éclair', ['buzz', 'buzz l\'eclair'], 1, ['J\'ai cru être un vrai ranger de l\'espace.', 'J\'ai des ailes qui se déplient.', 'Mon ami est un cow-boy, Woody.', 'Je dis : « Vers l\'infini et au-delà ! »', 'Je suis un jouet de Toy Story.']],
    ['Woody', [], 1, ['J\'ai une ficelle dans le dos.', 'Mon cheval s\'appelle Pile-Poil.', 'Andy est mon propriétaire.', 'Je suis un shérif cow-boy en jouet.', 'Je suis le héros de Toy Story.']],
    ['Shrek', [], 1, ['Je vis dans un marais et je déteste les visiteurs.', 'Mon meilleur ami est un âne bavard.', 'J\'ai épousé la princesse Fiona.', 'Je suis vert, avec des oreilles en trompette.', 'Je suis l\'ogre le plus célèbre du cinéma.']],
    ['Nemo', [], 1, ['J\'ai une nageoire plus petite que l\'autre.', 'Un plongeur m\'a capturé et mis dans un aquarium.', 'Dory aide mon père à me retrouver.', 'Mon père s\'appelle Marin.', 'Je suis un petit poisson-clown orange et blanc.']],
    ['Pikachu', [], 1, ['Je refuse souvent d\'entrer dans ma Poké Ball.', 'Mon dresseur s\'appelle Sacha.', 'J\'ai des joues rouges qui crépitent.', 'Je suis jaune avec une queue en éclair.', 'Je suis le Pokémon le plus célèbre.']],
    ['Mario', ['super mario'], 1, ['J\'ai d\'abord été charpentier dans un jeu avec un gorille.', 'Je grandis en mangeant des champignons.', 'Mon frère s\'appelle Luigi.', 'Je suis plombier, avec une casquette rouge et une moustache.', 'Je sauve souvent la princesse Peach.']],
    ['Sonic', [], 1, ['Mon meilleur ami est un renard à deux queues.', 'Je ramasse des anneaux dorés.', 'Mon ennemi est le docteur Eggman.', 'Je suis bleu et je cours plus vite que le son.', 'Je suis le hérisson star des jeux vidéo.']],
    ['Pac-Man', ['pacman'], 2, ['Je suis né au Japon en 1980.', 'Des fantômes me poursuivent.', 'Quand je mange une super pac-gomme, c\'est moi qui chasse.', 'Je suis jaune et rond, avec une grande bouche.', 'Je mange des pastilles dans un labyrinthe.']],
    ['Spider-Man', ['spiderman', 'peter parker'], 1, ['Ma tante s\'appelle May.', 'Je suis photographe pour un journal.', 'Une araignée m\'a piqué.', 'Je lance des toiles avec mes poignets.', 'Je suis l\'homme-araignée de New York.']],
    ['Batman', ['bruce wayne'], 1, ['Mon majordome s\'appelle Alfred.', 'Je vis à Gotham City.', 'Mon ennemi juré est le Joker.', 'Je n\'ai aucun super-pouvoir, seulement des gadgets.', 'Je suis l\'homme chauve-souris.']],
    ['Superman', ['clark kent'], 1, ['Je viens de la planète Krypton.', 'Je travaille comme journaliste avec des lunettes.', 'La kryptonite me rend faible.', 'Je porte une cape rouge et un S sur la poitrine.', 'Je vole et je suis le plus fort des super-héros.']],
    ['Wonder Woman', ['diana'], 2, ['Je viens d\'une île où ne vivent que des femmes.', 'Je suis une princesse amazone.', 'J\'ai un lasso qui oblige à dire la vérité.', 'Je porte des bracelets qui arrêtent les balles.', 'Je suis la plus célèbre super-héroïne.']],
    ['Cendrillon', [], 1, ['Ma marraine est une fée.', 'Ma belle-mère et mes demi-sœurs sont méchantes.', 'Mon carrosse redevient citrouille à minuit.', 'J\'ai perdu une pantoufle de verre au bal.', 'Je suis la princesse qui épouse le prince après le bal.']],
    ['Blanche-Neige', ['blanche neige'], 1, ['Ma peau est blanche comme la neige.', 'Un chasseur devait me tuer, mais il m\'a laissée partir.', 'J\'ai croqué une pomme empoisonnée.', 'Je vis avec sept nains dans la forêt.', 'La reine demande au miroir si je suis la plus belle.']],
    ['Le Petit Chaperon rouge', ['petit chaperon rouge', 'chaperon rouge'], 1, ['Je porte une galette et un petit pot de beurre.', 'Ma grand-mère est malade.', 'J\'ai rencontré quelqu\'un dans le bois.', '« Grand-mère, que vous avez de grandes dents ! »', 'Le loup m\'a mangée.']],
    ['Peter Pan', [], 1, ['Une fée minuscule m\'accompagne partout.', 'J\'ai perdu mon ombre.', 'Je combats le capitaine Crochet.', 'Je vis au Pays imaginaire.', 'Je suis le garçon qui ne veut pas grandir.']],
    ['Alice', ['alice au pays des merveilles'], 2, ['J\'ai suivi un lapin blanc très pressé.', 'J\'ai bu une potion qui m\'a fait rapetisser.', 'J\'ai pris le thé avec un chapelier fou.', 'Une reine voulait me couper la tête.', 'Je suis au Pays des merveilles.']],
    ['Aladdin', [], 1, ['Mon petit singe s\'appelle Abu.', 'J\'ai volé sur un tapis magique.', 'J\'ai trouvé une lampe dans une caverne.', 'Un génie m\'a accordé trois vœux.', 'J\'ai épousé la princesse Jasmine.']],
    ['Mowgli', [], 1, ['J\'ai été élevé par des loups.', 'Le tigre Shere Khan veut me manger.', 'Un serpent veut m\'hypnotiser.', 'Mon ami l\'ours Baloo chante « Il en faut peu pour être heureux ».', 'Je suis le petit d\'homme du Livre de la jungle.']],
    ['Tarzan', [], 2, ['Mes parents sont morts quand j\'étais bébé, dans la jungle.', 'Une gorille m\'a élevé comme son fils.', 'J\'ai rencontré Jane, une jeune Anglaise.', 'Je pousse un cri célèbre en me balançant aux lianes.', 'Je suis l\'homme-singe.']],
    ['Zorro', [], 2, ['Le jour, je suis un riche jeune homme qui fait semblant d\'être maladroit.', 'Je vis en Californie quand elle était espagnole.', 'Mon cheval noir s\'appelle Tornado.', 'Je porte un masque, une cape et un chapeau noirs.', 'Je signe d\'un Z avec mon épée.']],
    ['Robinson Crusoé', ['robinson'], 3, ['Mon bateau a fait naufrage.', 'J\'ai vécu 28 ans sur une île.', 'Je compte les jours en faisant des encoches.', 'Mon compagnon s\'appelle Vendredi.', 'Je suis le naufragé le plus célèbre des romans.']],
    ['Le Chat Botté', ['chat botte'], 2, ['Mon maître n\'a hérité que de moi.', 'J\'ai offert du gibier au roi.', 'J\'ai fait manger un ogre transformé en souris.', 'Je porte des bottes et un chapeau à plume.', 'Je suis le chat le plus rusé des contes.']],
    ['Gulliver', [], 3, ['Je suis médecin sur des bateaux.', 'J\'ai été attaché par des centaines de fils.', 'Dans un pays, j\'étais un géant ; dans un autre, minuscule.', 'Les Lilliputiens mesurent 15 centimètres.', 'Mes voyages sont célèbres.']],
    ['Jules César', ['cesar'], 2, ['On m\'a assassiné en mars.', 'J\'ai franchi le Rubicon.', 'J\'ai vaincu Vercingétorix.', 'J\'ai dit : « Je suis venu, j\'ai vu, j\'ai vaincu. »', 'Je suis le plus célèbre des généraux romains.']],
    ['Vercingétorix', ['vercingetorix'], 2, ['Mon nom veut dire « grand roi des guerriers ».', 'J\'ai gagné la bataille de Gergovie.', 'J\'ai été vaincu à Alésia.', 'J\'ai jeté mes armes aux pieds de César.', 'Je suis le chef gaulois le plus célèbre.']],
    ['Louis XIV', ['louis 14', 'le roi soleil'], 2, ['Je suis devenu roi à 4 ans.', 'J\'ai régné 72 ans : un record.', 'J\'ai fait construire un immense château près de Paris.', 'On aurait dit de moi : « L\'État, c\'est moi. »', 'On m\'appelle le Roi-Soleil.']],
    ['Marie Curie', ['curie'], 2, ['Je suis née en Pologne.', 'J\'ai découvert le polonium et le radium.', 'J\'ai reçu deux prix Nobel.', 'J\'ai été la première femme professeure à la Sorbonne.', 'Je suis la scientifique la plus célèbre de France.']],
    ['Mozart', ['wolfgang amadeus mozart'], 2, ['J\'ai composé ma première musique à 5 ans.', 'Je suis né à Salzbourg.', 'J\'ai écrit « La Flûte enchantée ».', 'Mon deuxième prénom est Amadeus.', 'Je suis le compositeur enfant prodige le plus célèbre.']],
    ['Neil Armstrong', ['armstrong'], 2, ['J\'étais pilote d\'essai avant de devenir astronaute.', 'Ma mission s\'appelait Apollo 11.', 'J\'ai voyagé avec Buzz Aldrin.', 'J\'ai dit : « C\'est un petit pas pour l\'homme… »', 'Je suis le premier homme à avoir marché sur la Lune.']],
    ['Charles de Gaulle', ['de gaulle'], 2, ['J\'étais très grand : presque deux mètres.', 'J\'ai lancé un appel à la radio depuis Londres.', 'C\'était le 18 juin 1940.', 'J\'ai fondé la Ve République.', 'Un aéroport et une place à Paris portent mon nom.']],
    ['Gutenberg', ['johannes gutenberg'], 3, ['Je suis né à Mayence, en Allemagne.', 'J\'étais orfèvre.', 'Mon premier grand livre fut une Bible.', 'J\'ai inventé les caractères mobiles en métal.', 'On me doit l\'imprimerie.']],
    ['Toutânkhamon', ['toutankhamon'], 2, ['Je suis mort très jeune, vers 19 ans.', 'Mon tombeau a été découvert en 1922.', 'On parle d\'une malédiction autour de moi.', 'Mon masque funéraire est en or.', 'Je suis le pharaon le plus célèbre.']],
    ['Thomas Edison', ['edison'], 3, ['On dit que j\'ai déposé plus de 1 000 brevets.', 'J\'ai inventé le phonographe.', 'J\'étais américain.', 'J\'ai amélioré une invention qui éclaire les maisons.', 'On m\'attribue l\'ampoule électrique.']],
    ['Jules Verne', ['verne'], 2, ['Je suis né à Nantes.', 'J\'ai imaginé un sous-marin, le Nautilus.', 'Mes héros vont au centre de la Terre.', 'J\'ai écrit « Le Tour du monde en 80 jours ».', 'Je suis le père des romans d\'aventures et d\'anticipation.']],
    ['Poséidon', ['poseidon', 'neptune'], 2, ['Je suis le frère de Zeus.', 'Je provoque les tremblements de terre.', 'Je vis dans un palais sous l\'eau.', 'Je tiens un trident.', 'Je suis le dieu grec de la mer.']],
    ['Méduse', ['meduse'], 2, ['Je suis l\'une des trois Gorgones.', 'Persée m\'a coupé la tête.', 'Il ne faut surtout pas me regarder dans les yeux.', 'J\'ai des serpents à la place des cheveux.', 'Mon regard change les gens en pierre.']],
    ['Ulysse', ['ulysse'], 3, ['Je suis roi d\'Ithaque.', 'J\'ai eu l\'idée du cheval de Troie.', 'J\'ai crevé l\'œil d\'un cyclope.', 'J\'ai mis dix ans à rentrer chez moi.', 'Je suis le héros de l\'Odyssée.']],
    ['Le yéti', ['yeti', 'abominable homme des neiges'], 2, ['On dit avoir vu mes empreintes géantes.', 'Je vivrais dans l\'Himalaya.', 'Personne n\'a jamais prouvé que j\'existe.', 'Je suis grand et couvert de poils blancs.', 'On m\'appelle l\'abominable homme des neiges.']],
    ['La fée Clochette', ['clochette', 'fee clochette'], 1, ['Je suis minuscule et un peu jalouse.', 'Je laisse derrière moi une poussière magique.', 'Avec moi, on peut voler.', 'Je suis l\'amie de Peter Pan.', 'Je suis la fée la plus célèbre de Disney.']],
    ['Scooby-Doo', ['scooby doo', 'scooby'], 1, ['Je résous des mystères avec une bande d\'amis.', 'Nous roulons dans une camionnette colorée.', 'J\'adore les Scooby Snacks.', 'Mon meilleur ami s\'appelle Sammy.', 'Je suis un grand danois peureux qui parle.']],
    ['Bob l\'éponge', ['bob', 'bob l\'eponge'], 1, ['Je travaille au Crabe Croustillant.', 'Mon meilleur ami est une étoile de mer.', 'J\'habite dans un ananas.', 'Je vis à Bikini Bottom, au fond de la mer.', 'Je suis jaune, carré et plein de trous.']],
    ['Garfield', [], 1, ['Mon maître s\'appelle Jon.', 'Je déteste les lundis.', 'Je martyrise le chien Odie.', 'J\'adore les lasagnes.', 'Je suis le chat orange le plus paresseux de la BD.']],
    ['Snoopy', [], 1, ['Mon maître s\'appelle Charlie Brown.', 'Mon ami est un petit oiseau jaune, Woodstock.', 'Je dors sur le toit de ma niche.', 'Je m\'imagine pilote d\'avion contre le Baron rouge.', 'Je suis le beagle des Peanuts.']],
    ['Les Schtroumpfs', ['schtroumpf', 'schtroumpfs'], 1, ['Nous vivons dans des maisons-champignons.', 'Nous remplaçons des mots par un seul, qui veut tout dire.', 'Notre ennemi Gargamel a un chat, Azraël.', 'Notre chef porte un bonnet rouge.', 'Nous sommes petits et bleus.']],
    ['Le Petit Poucet', ['petit poucet'], 1, ['Je suis le plus jeune de sept frères.', 'Mes parents nous ont abandonnés dans la forêt.', 'Les oiseaux ont mangé mes miettes de pain.', 'J\'ai volé les bottes de sept lieues d\'un ogre.', 'J\'ai semé des cailloux blancs pour retrouver le chemin.']]
  ];
  var have = {}; D.indices.forEach(function (x) { have[String(x.r).toLowerCase()] = 1; });
  P.forEach(function (x) { if (have[x[0].toLowerCase()]) return; D.indices.push({ r: x[0], ok: [x[0]].concat(x[1]), cat: 'Personnages', c: x[3], _th: 'Culture et loisirs', _d: x[2] }); });
})(typeof window !== 'undefined' ? window : this);

// ---- encore plus : Le plus probable et Devine le mot -----------------------------------------------------------------------
(function (root) {
  'use strict';
  var D3 = root.TEL3_DATA, GEN = root.SALLE && root.SALLE.gen; if (!D3 || !GEN) return;
  var low = function (s) { return String(s).toLowerCase(); };
  var addU = function (arr, more, key) { var seen = {}; arr.forEach(function (x) { seen[key(x)] = 1; }); more.forEach(function (x) { var k = key(x); if (!seen[k]) { seen[k] = 1; arr.push(x); } }); };
  addU(D3.probable, ['gagner un concours de mangeur de crêpes', 'oublier de mettre du sucre dans un gâteau', 'confondre le sel et le sucre', 'faire tomber sa glace dès la première bouchée', 'renverser son verre à table',
    'se cogner dans une porte vitrée', 'rester coincé dans un pull', 'trouver un raccourci qui rallonge', 'faire des blagues nulles', 'rire avant la fin de sa propre blague', 'raconter la fin d\'un film',
    'deviner la fin d\'un film au bout de cinq minutes', 's\'endormir dans la voiture', 'chanter dans la voiture', 'avoir le mal des transports', 'demander « on arrive quand ? »', 'perdre son billet de train',
    'partir en vacances en oubliant son maillot', 'construire le plus beau château de sable', 'trouver le plus beau coquillage', 'avoir peur des vagues', 'se faire pincer par un crabe', 'adopter un chat errant',
    'donner un prénom à sa voiture', 'parler à son ordinateur', 'insulter un meuble Ikea en le montant', 'monter un meuble sans lire la notice', 'avoir des vis en trop après un montage', 'réparer n\'importe quoi avec du scotch',
    'tout ranger par couleur', 'avoir une chambre en désordre', 'retrouver un objet perdu depuis des années', 'garder tous ses dessins d\'enfance', 'pleurer à la fin d\'un livre', 'lire la dernière page en premier',
    'écrire une lettre à son futur soi', 'se souvenir de tous les anniversaires', 'offrir le cadeau parfait', 'faire un cadeau fait main', 'emballer un cadeau n\'importe comment', 'secouer tous ses cadeaux pour deviner',
    'découvrir ses cadeaux avant Noël', 'croire encore au Père Noël', 'se déguiser en Père Noël', 'manger trop de chocolat à Pâques', 'trouver tous les œufs de Pâques', 'gagner à la chasse au trésor',
    'se perdre dans un labyrinthe de maïs', 'avoir peur dans une maison hantée', 'hurler dans les montagnes russes', 'faire dix tours de manège', 'gagner une peluche à la fête foraine', 'manger trois barbes à papa',
    'devenir dresseur de dauphins', 'devenir vétérinaire', 'devenir pompier', 'devenir boulanger', 'ouvrir un restaurant', 'devenir détective', 'résoudre un mystère', 'trouver qui a mangé le dernier biscuit',
    'manger le dernier biscuit en cachette', 'cacher des bonbons dans sa chambre', 'avoir un stock secret de chocolat', 'mettre du ketchup partout', 'mettre de la mayonnaise sur ses frites', 'aimer les épinards',
    'détester les champignons', 'goûter un plat très bizarre', 'manger des escargots', 'oser manger un insecte', 'boire du lait directement à la bouteille', 'faire une moustache de chocolat chaud',
    'faire les meilleures crêpes', 'réussir un soufflé', 'cuisiner pour vingt personnes', 'inventer une nouvelle recette', 'gagner un concours de pâtisserie', 'faire brûler les pâtes', 'oublier le gâteau dans le four',
    'jouer au foot dans le salon', 'casser un vase avec un ballon', 'marquer contre son camp', 'devenir arbitre', 'crier devant un match à la télé', 'connaître tous les joueurs d\'une équipe', 'courir un marathon',
    'faire du yoga tous les matins', 'abandonner le sport au bout d\'une semaine', 'acheter un vélo et ne jamais s\'en servir', 'gagner une course de trottinette', 'tomber en rollers', 'apprendre à surfer',
    'nager plus vite qu\'un poisson', 'faire le plus gros plat dans la piscine', 'avoir peur de sauter du plongeoir', 'rester des heures dans le bain', 'chanter à tue-tête dans le bain', 'utiliser tout le shampooing',
    'mettre une heure à se préparer', 'être prêt en deux minutes', 'changer trois fois de tenue', 'porter des chaussettes avec des sandales', 'lancer une nouvelle mode', 'avoir la coiffure la plus folle',
    'se teindre les cheveux en bleu', 'se faire couper les cheveux par un ami', 'se couper la frange soi-même', 'tomber en panne de batterie', 'avoir cent onglets ouverts', 'oublier son mot de passe',
    'écrire des messages sans ponctuation', 'envoyer des messages vocaux de cinq minutes', 'mettre des émojis partout', 'répondre « ok » à tout', 'faire une vidéo qui fait le buzz', 'devenir champion de Uno'], low);
  addU(GEN.tabou, ('Château de sable|plage,pelle,seau,construire;Coquillage|mer,plage,oreille,ramasser;Phare|lumière,bateaux,mer,tour;Sous-marin|eau,sous,périscope,plonger;Baleine|mer,énorme,souffler,cétacé;' +
    'Tortue|carapace,lente,lièvre,ramper;Escargot|coquille,lent,bave,limace;Grenouille|sauter,mare,verte,crapaud;Hibou|nuit,chouette,oiseau,yeux;Perroquet|parler,plumes,couleurs,répéter;' +
    'Kangourou|sauter,poche,Australie,bébé;Panda|bambou,Chine,noir,blanc;Dinosaure|préhistoire,disparu,T-rex,fossile;Araignée|toile,huit,pattes,insecte;Moustique|piquer,été,bzz,bouton;' +
    'Pizza|Italie,fromage,four,tomate;Hamburger|pain,steak,fast-food,ketchup;Spaghetti|pâtes,Italie,sauce,longues;Sushi|Japon,poisson,riz,baguettes;Chocolat chaud|boisson,lait,cacao,tasse;' +
    'Popcorn|cinéma,maïs,éclater,sucré;Barbe à papa|sucre,fête foraine,rose,bâton;Gâteau|anniversaire,bougies,dessert,four;Tarte|pâte,fruits,dessert,four;Œuf|poule,coquille,jaune,blanc;' +
    'Salade|vert,laitue,vinaigrette,légume;Tomate|rouge,légume,sauce,ketchup;Pomme de terre|frites,purée,légume,patate;Citron|jaune,acide,jus,fruit;Pastèque|rouge,eau,graines,été;' +
    'Ananas|tropical,jaune,couronne,fruit;Noix de coco|palmier,lait,dur,fruit;Miel|abeille,ruche,sucré,jaune;Confiture|fruits,pot,tartine,sucre;Beurre|tartine,lait,jaune,doux;' +
    'Fourchette|manger,dents,couvert,couteau;Assiette|manger,table,plat,vaisselle;Verre|boire,eau,table,transparent;Casserole|cuisine,cuire,eau,poignée;Four|cuire,chaud,gâteau,cuisine;' +
    'Aspirateur|poussière,ménage,bruit,aspirer;Balai|ménage,sorcière,poussière,balayer;Machine à laver|linge,laver,tambour,lessive;Douche|eau,laver,salle de bain,savon;Baignoire|bain,eau,mousse,salle de bain;' +
    'Escalier|marches,monter,descendre,étage;Ascenseur|monter,étage,bouton,immeuble;Toit|maison,tuiles,haut,pluie;Cheminée|feu,bois,Père Noël,fumée;Jardin|fleurs,herbe,potager,arroser;' +
    'Arrosoir|eau,fleurs,jardin,arroser;Tondeuse|herbe,jardin,couper,gazon;Brouette|roue,jardin,pousser,transporter;Nid|oiseau,œufs,arbre,branches;Ruche|abeilles,miel,apiculteur,cire;' +
    'Pompier|feu,camion,casque,sauver;Policier|voleur,menottes,uniforme,loi;Juge|tribunal,justice,procès,marteau;Avocat|tribunal,défendre,robe,justice;Infirmière|hôpital,soigner,piqûre,malade;' +
    'Dentiste|dents,carie,fauteuil,brosse;Vétérinaire|animaux,soigner,chien,chat;Pharmacien|médicaments,pharmacie,ordonnance,croix;Fleuriste|fleurs,bouquet,roses,magasin;Coiffeuse|cheveux,couper,ciseaux,salon;' +
    'Clown|cirque,nez,rire,rouge;Acrobate|cirque,trapèze,sauter,équilibre;Jongleur|balles,cirque,lancer,mains;Dompteur|lion,cirque,cage,fouet;Mime|silence,gestes,visage,blanc;' +
    'Robot|machine,métal,programmer,android;Extraterrestre|espace,vert,soucoupe,planète;Fantôme|drap,peur,château,hanter;Momie|Égypte,bandelettes,pyramide,sarcophage;Zombie|mort,marcher,manger,cerveau;' +
    'Sorcier|magie,baguette,chapeau,potion;Fée|ailes,baguette,magie,petite;Ogre|manger,géant,conte,enfants;Lutin|petit,Noël,oreilles,Père Noël;Elfe|oreilles,forêt,magie,pointues;' +
    'Montgolfière|ballon,voler,panier,air chaud;Parachute|sauter,avion,tomber,ciel;Skateboard|planche,roulettes,figure,rampe;Patins à glace|glace,patiner,lames,hiver;Luge|neige,glisser,descente,hiver;' +
    'Bonhomme de neige|neige,carotte,hiver,boules;Igloo|glace,Inuit,neige,maison;Tempête|vent,pluie,orage,fort;Tremblement de terre|sol,secousse,trembler,séisme;Inondation|eau,pluie,déborder,rivière;' +
    'Calendrier|jours,mois,date,année;Réveil|sonner,matin,heure,dormir;Sablier|sable,temps,verre,couler;Boussole|nord,direction,aiguille,orientation;Carte|chemin,pays,routes,plan;' +
    'Trésor|or,coffre,pirate,cacher;Couronne|roi,reine,tête,or;Épée|chevalier,lame,combat,fourreau;Bouclier|protéger,chevalier,combat,armure;Armure|chevalier,métal,protéger,casque;' +
    'Lunettes de soleil|yeux,soleil,été,noires;Maillot de bain|piscine,plage,nager,été;Pyjama|dormir,nuit,lit,vêtement;Bottes|pieds,pluie,cuir,chaussures;Écharpe|cou,hiver,froid,laine').split(';').map(function (x) {
    var p = x.split('|'); return { m: p[0], i: p[1].split(',') };
  }), function (x) { return low(x.m); });
})(typeof window !== 'undefined' ? window : this);
