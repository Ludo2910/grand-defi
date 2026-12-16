# Le Grand Défi : contexte du projet (à lire en début de conversation)

Quiz oral pour élèves de 6e à 3e (AED en collège) + « Salle de jeux » (27 jeux). Site statique, sans serveur à nous.

## Adresses
- Site : https://ludo2910.github.io/grand-defi/ (PWA installée sur le PC) ; téléphones : jouer.html
- Dépôt : Ludo2910/grand-defi, branche main. Supabase : projet NOUSDEUX (kgqjgspxuhsoxrfzylqu)
- Dossier maître sur le PC : C:\Users\Ludov\Desktop\Bench\Jeux Buzzers\Le Grand Defi

## Règles de travail (Ludovic)
- Toujours répondre en français, court et clair. Peu de tokens : peu de tests, seulement sur ce qui change.
- Après une modification : commit + push + copie dans le dossier PC, sans demander. Regrouper en UN SEUL push (des pushs rapprochés font annuler les déploiements GitHub Pages, ~5-7 min chacun ; attendre la fin avant de dire de recharger).
- Design : rien qui fasse « trop IA ». S'inspirer de vrais jeux (Kahoot, Jackbox, Mario Party), pas de texte explicatif à l'écran, montrer des maquettes avant de coder les interfaces.
- Buzzers sans fil ESP32-C3 en attente de pièces AliExpress. Aucun nouvel achat.

## Architecture
- salle.js : moteur (SALLE.register, catégories FAMS, menu, Réglages). Jeux : salle-jeux*.js. Méta : jeux-meta.js
- Mode télécommande téléphone : salle-tel.js (écran hôte), salle-tel2.js (jeux à saisie, réflexes…), jouer.html (téléphone), tel-bus.js (Supabase Realtime, ou BroadcastChannel avec ?bus=local)
- 20 jeux jouables sur téléphone ; Enchères, 11, 12, 25 et le jeu classique non.
- Blind test (jeu 4) : mélodies synthétisées (salle-jeux3.js, SALLE_MEL) OU vraie musique Spotify (spotify.js : connexion PKCE, Web Playback SDK, playlist au choix dans Réglages → Spotify).
- Mascottes : mascottes.js et mascottes3d.js (mascottes 3D avec expressions).
- Comptes : index.html (signInPw) + edge function fonction-defi-compte.
- sw.js : service worker réseau d'abord, repli sur cache ; changer le numéro de cache à chaque modification.
- Catégories de jeux : Réflexion, Culture et quiz, Réflexes, Créativité et soirée, En équipe, Apprendre.

## État au 14/12/2026
- Spotify : Client ID dans le code (spotify.js), lien partagé par compte (table defi_spotify), Mode essai dans Réglages → Spotify, choix des styles et des décennies directement sur la page de préparation du Blind test. Le 429 de Spotify est géré (attente + nouvel essai). Lecture réelle encore à confirmer par Ludovic.
- Accueil : bouton Réglages ; le retour ne va jamais plus loin que l'accueil (choix des modes).
- Mots (Mot mystère, etc.) : catégories corrigées (salle-data-plus.js, thèmes dans salle-meta.js).
- Mascottes 3D (mascottes3d.js) : sur l'écran hôte et le téléphone, avec émotions joie / triste / pense (attribut data-mood, 3e paramètre de SALLE_MASC.svg).
- Mode télécommande : plus de défilement, le contenu se réduit pour tenir (fit() dans salle-tel.js).
- Mode élèves/classe (15/12) : assistant de préparation en 3 étapes (Qui joue / Comment jouer / Prêt), sans texte d'aide, sans défilement ; niveaux et équipes en « Modifier » depuis le récap ; bouton « Rejouer comme la dernière fois » (lsGet('lastSetup')) ; un seul Retour. Menu : Historique fusionné (onglets Défis/Jeux), Buzzers et Joueurs déplacés dans Réglages. Mascottes 3D sur le score (équipes et chacun pour soi) et la fiche élève.
- Connexion : l'écran de connexion s'affiche dès le départ (classe lgfirst sur <html>, sauf session ouverte ou ?ecran). Création de compte : code d'invitation obligatoire, vérifié par la fonction defi-compte (table fermée defi_invite, lue avec la clé de service ; le code n'est ni dans le dépôt ni dans la page). Pour le changer : mettre à jour la ligne de la table defi_invite dans Supabase.
- Appairage par QR (15/12) : « Admin » sur un ordinateur ouvre l'écran des joueurs, qui affiche un QR code (?lien=CODE.JETON) + le code à 6 chiffres. Le téléphone scanne, se connecte, devient admin et l'écran est autorisé tout seul (jeton à usage unique, pair/PAIRTOK dans index.html). Écran : « En attente du jeu… » tant que la partie n'a pas démarré. Non testé en réel (Realtime bloqué dans le bac à sable).
- Responsive (15/12) : contrôle automatique sur 6 tailles (360x640 à 1920x1080) des écrans connexion, accueil, préparation, partie, Élèves, Historique, Questions, Réglages, salle, écran projeté, jouer.html (script Playwright, détecte débordements et chevauchements). Partie sur petit écran : mise en page empilée (bloc CSS en fin de feuille, max-width 900px). Accueil : textes courts, centrage sûr.
- Partie : un seul bouton « Abandon » (id gEnd) arrête la partie et affiche le podium comme une fin normale (partie enregistrée) ; il devient « Terminer » quand le temps est écoulé. Sans aucun point marqué, on revient à la préparation sans podium.
- Téléphone sans défilement (15/12) : sur ≤700 px, l'écran de partie (régie), la fenêtre de question (.ov : en-tête, zone .ovmid, bas .ovbot épinglé avec les boutons d'attribution) et les 3 étapes de préparation tiennent dans la hauteur (100dvh, menu du bas mesuré dans --navh). Les cases de questions affichées s'adaptent à la hauteur (conteneur .lvw + round()). Le bouton « Écran » passe en haut à côté de « Compte ». Plus de phrases explicatives (note de partie, texte du tour en solo). Seul repli : défilement interne si le contenu est très long ou l'écran < 600 px de haut. Les listes (Élèves, Historique, Questions, Réglages) restent des pages qui défilent.
- Carte « Tests » dans Réglages (15/12) : `tests.js` (window.GDTEST). Lance chaque jeu (Grand Défi + 2..27) sans joueur, avec pilote automatique (appuis équipes, boutons, saisies), contrôle de l'affichage (débordement, boutons qui se chevauchent, texte coupé), capture des erreurs JS, rapport copiable, « Tout vérifier » en série (10/20/40/90 s par jeu). Parties de test jamais enregistrées (S.test dans salle.js ; g.test dans index.html ; hooks window.GD_TEST). Barre flottante #gdtBar pendant un test. Jeux à texte libre (24, 27) : cartes d'exemple injectées.
- Début obligatoire (15/12) : `Question suivante` n'affiche plus la question ni le compte à rebours 3-2-1 : l'écran montre l'annonce (matière, points) tant que l'animateur n'a pas touché « Début » (champ `open.go` ; aussi mis à true par Question / Indice / Réponse). Sans chrono, `go` est vrai d'emblée.
- Mascottes et couleurs (15/12) : étape annexe `mascottes` de l'assistant (ligne « Mascottes » du récapitulatif). `SU.mm`/`SU.mc` par équipe (clé T0…) ou joueur ; stockés dans `g.equipes[i].masc/col` et `g.joueurs[j].masc/col`. `applyCols()` recopie les couleurs dans `TCOL` à chaque rendu. L'écran projeté affiche le choix en direct via `SCR.masc` (`mascScreen()`), effacé au lancement de la partie.
- Téléphone, écran de partie (15/12) : les boutons Annuler / Son / Abandon / Manches / Manche finale sont dans un panneau « Options » (`#gMenu`, classe `gopen` sur body) ; fenêtre de question plus aérée si hauteur ≥ 760 px ; `.ansbar[hidden]` corrigé.
- Mode salon sur écran (salle-tel.js, 15/12) : le salon d'attente (QR + code) se cale sur la largeur ET la hauteur (`--u:min(1cqw,1.62cqh)`), testé de 1280x600 à 2560x1080 et en vertical ; le menu des jeux affiche une catégorie à la fois (plus de vue « Tous », qui débordait). Contrôle : /tmp/aud/lb.py et lb2.py (ouvrent SALLE_TEL avec 12 faux joueurs et mesurent débordements/chevauchements).
- À faire : copie dans le dossier PC (conversation non reliée à l'ordinateur), vérifier les débordements écran par écran, recaler la difficulté des questions au cas par cas.
- Tests : Playwright dans /home/claude/salle-tests (peut avoir disparu), serveur de test python http.server.
- Audit banque de questions (déc. 2026) : 2 564 questions statiques + générateurs Maths contrôlés (18 000 tirages, 0 erreur, ~7 000 réponses recalculées). `pool()` dédoublonne maintenant les questions identiques (texte normalisé `nq`) et la clé « déjà posée » utilise `nq` (accents/ponctuation ignorés).
- Difficulté progressive (15/12) : en mode collège, l'ordre des questions n'est plus mélangé. `mixTiers(Rn)` renvoie 50 % faciles (10 pts) puis 25 % moyennes (20) puis 25 % difficiles (30), toujours dans cet ordre (ex. 30 questions : 14 F, 8 M, 8 D en équipes). La mi-temps reste à la moitié.
- Fin de chrono (15/12) : la réponse s'affiche mais la question ne passe plus toute seule (suppression du délai de 5 s + `autoNext`). L'admin appuie sur l'équipe gagnante ou « Personne » pour passer à la suite. Le « temps de correction » de 30 s reste purement indicatif.
- Points à l'écran (15/12) : le gros « +10/+20/+30 » et le nom de l'équipe (ou de l'élève en solo) de l'écran « Bonne réponse ! » prennent la couleur de l'équipe qui gagne (`col` choisie, sinon `TCOL`). Les points négatifs restent en rouge.
- Matières aléatoires (15/12) : `planMix` tire les matières au hasard par « sacs » mélangés (équilibré, jamais la même matière deux manches de suite) ; la difficulté reste progressive 50/25/25. En équipes, toutes les équipes ont la même matière à chaque tour.
- Points libres (15/12) : `openFree()` / `applyFree()` — fenêtre pour donner ou retirer N points (pas de 5, puces 5–50) à une équipe/un élève à tout moment. Boutons « ± Points libres » dans la fenêtre de question (à côté de « Qui a bien répondu ? ») et dans le panneau Options. Événement `{bonus:1,malus:1,p}` sans `k` : compte dans les scores, pas dans les stats élèves ni dans les questions vues ; annulable avec « Annuler le point » ; splash écran « Points en plus / en moins » à la couleur de l'équipe.

- Roue des matières (roue.js) : en mode collège, à chaque nouvelle question l'écran projeté (et le mode solo) lance une roue horizontale (≈3,4 s) qui s'arrête sur la matière, puis fondu : le décor de la matière reste pour toute la question (fond + pictogramme). Rendu mat, sans néon. « Début » coupe la roue. Classes préfixées rw* pour éviter les conflits avec index.html.

- Roue : défilé de 6,8 s (30 cartes), ralentissement très progressif (courbe puissance 3,3), flou retiré pour la fluidité ; durée totale ≈ 9 s avec le fondu.

- Écran de jeu : plus de grille de matières en grand ; le centre montre les points avec 3 animations tirées au hasard par partie (course horizontale, escalade, circuit du stade) dans `course.js` — mascottes 3D tournées dans le sens de la marche (`data-yaw`), cartes de score fixes, couronne du meneur, joie/tristesse à chaque dépassement. Cache v109.
- 2026-12-15 : roue des catégories + course d'interlude + effets de points (+N, couronne, confettis, humeurs) étendus à la Salle de jeux (salle-fx.js ; roue : jeux 2,3,5,6,7,8,26 ; interlude : + 4 et 27) ; cache gd-v110
- 2026-12-15 : affichage tous appareils — Salle solo tient dans l'écran sur téléphone (plus de défilement de page), mise en page téléphone appliquée aux téléphones en paysage (assistant, jeu, régie), compactage paysage ; audit automatisé 12 tailles × 13 vues ; cache gd-v111
- 2026-12-15 : thème Ciel (clair, sombre, auto) via ciel.css ; accueil en 3 étapes (Démarrer → Collège / Famille et amis → Télécommande / Un seul écran), Collège ouvre directement l'admin ; mascottes seulement sur l'écran Démarrer (accueil + écran joueurs) ; sw gd-v112. Reste : dispositions des jeux et miniatures du hub (phase 2).
- 2026-12-15 : jeu 3 Image qui se dévoile : vraies images 3D (jeux/img, Fluent Emoji MIT) cachées par 36 tuiles colorées qui tombent une à une + flou léger (salle-jeux3.js SALLE_PIC, salle.js boucle data-tiles, tel2) ; sw gd-v113.
- 2026-12-15 : banque Image qui se dévoile élargie à 407 images (WebP, jeux/img, 3 Mo) ; tirage existant drawN = images les moins vues d'abord ; sw gd-v114.
- 2026-12-16 : Image qui se dévoile : photos en direct depuis Wikipédia/Commons (photos.js + photos-data.js, 1390 sujets, API MediaWiki pageimages par lots de 40, cache localStorage gd_photos_v1 45 j, filtres cartes/logos/svg/homonymies) ; repli sur les 407 images locales tant que < 40 photos connues ; non testé sur le vrai Wikipédia (testé avec réponses simulées) ; sw gd-v115.
- 2026-12-16 : Spotify : sortie du son au choix (Automatique / Appli Spotify via Connect / Ce navigateur) ; par défaut l'appli Spotify du PC si ouverte (évite le blocage de son du navigateur), repli sur le lecteur intégré avec reprise sur geste ; liste d'appareils dans Réglages ; testé avec API simulée ; sw gd-v116.
- Spotify : le son passe par le navigateur (lecteur Web) par défaut, partout ; la boucle de salle.js n'envoie plus « stop » en mode télécommande (cause probable du silence) ; bouton « Activer le son » si le navigateur bloque (sw gd-v117).
- 2026-12-16 : connexion puis directement le choix Collège / Famille et amis (écran « Démarrer » supprimé ; Réglages et installation sur cet écran). Écran projeté en attente : plus de classement ni d'ancien podium (podium seulement si la partie se termine écran ouvert ; données de plus de 10 min ignorées à l'ouverture) ; sw gd-v118.
- 2026-12-16 : un rechargement de la page admin reprend où on en était (session gardée, sessionStorage gd_nav : mode, page, préparation, partie et question ouverte) ; tirer vers le bas ne recharge plus. Le mode télécommande (joueurs sur téléphones) n'est pas encore repris après rechargement ; sw gd-v119.
- 2026-12-16 : plus de mascottes sur l'écran « Démarrer » de l'écran projeté ; sw gd-v120. Équipes en mode télécommande (couleurs, mascottes, noms, répartition avant le choix du jeu) : maquette proposée, pas codé.
- v121 : mode télécommande : choix des jeux en carrousel avec miniatures, Parcours au hasard (catégories + durée, ~6 min par jeu) et route animée (salle-choix.js). Écran des équipes : maquette en attente d'accord.
- v122 : Parcours : la route revient entre chaque jeu et ne dévoile que le jeu atteint ; les mascottes de tous les joueurs connectés avancent à la place de la voiture.
- v123 : avant chaque jeu (mode télécommande) rideau avec 3-2-1 et mascottes des joueurs ; réponses des questions sans symboles (couleurs seules).
- v125 : Blind test (télécommande) : listes Facile/Moyen/Difficile (LV dans spotify.js) avec seconde de départ par morceau (approximative, à corriger à l'oreille). Écran difficulté+thèmes et équipes : maquettes en attente.
- v126 : Blind test : départ calculé sur le refrain (paroles minutées LRCLIB, 6 s avant), sinon minutage de la liste ou hasard. Non testé en réel. 100 morceaux par style et niveau : proposé, pas fait.
- essai-extraits.html : page d'essai des extraits Deezer (10 extraits, bon/raté ; adopter si 8/10 ou plus). Jeu inchangé.
- v127 : Blind test télécommande sur Deezer (salle-deezer.js) : style + Facile/Moyen/Difficile (popularité), extraits 30 s, pochette à la réponse ; Spotify seulement en secours. Mode buzzers inchangé.
- v130 : Blind test mode écran/buzzers aussi sur Deezer (style + difficulté) ; Spotify n'est plus utilisé par le Blind test ; mélodies si Deezer injoignable.
- Scripts de index.html et jouer.html appelés avec ?v=NNN : à monter à chaque version avec le nom du cache de sw.js (sinon le navigateur garde d'anciens fichiers jusqu'à 10 min et mélange les versions).
- v131 : Blind test ne rejoue jamais un morceau déjà joué (mémoire gd_dz_seen) ; Parcours sans route animée (score de manche direct) ; pause de déconnexion après 11 s.
- v132 : route du Parcours avec mascottes remise (retirée par erreur en v131).
- v133 : choix actifs des réglages visibles (la skin ciel écrasait .tv-chip.on) ; affiche du rideau visible 3,6 s avant le jeu.
- v134 : styles du Blind test en cases (plus de liste déroulante) + Années 60/70/80/90/2000/2010 ; égalités : même rang, podium et phrase d'égalité.
- v135 : listes Deezer bien plus grandes (5 à 10 recherches par style, jusqu'à 1800 morceaux, cache gd_dz2_).
- v137 : Deezer : appels espacés (limite 50 req/5 s), listes jusqu'à 1800 morceaux par style (1er chargement ~20 s, préchargé), cache gd_dz3_.
- v138 : style « Tubes universels » (plus gros titres, tous styles confondus).
- v139 : Tubes universels classés par nombre de listes où le titre apparaît (célébrité durable), pas par popularité du moment ; cache gd_dz4_.
- v140 : listes Deezer gardées 1 an sur l'appareil (au lieu de 14 jours).
- v141 : message d'attente sur l'écran de réglages du Blind test pendant le chargement des musiques (et alerte si Deezer ne répond pas).
- v142 : plus de barre de défilement derrière la télécommande (page verrouillée pendant la partie).
- v143 : Blind test sans affiche, le rideau s'ouvre directement sur la musique.
- v144 : tous les jeux sans affiche, le rideau s'ouvre directement sur le jeu.
- v145 : écran d'affiche supprimé, la partie démarre directement sur la première question.
- v146 : rideau fermé + compte à rebours 3-2-1 sans affiche, puis le rideau s'ouvre directement sur le jeu.
- v147 : plus de mascottes pendant le compte à rebours ; écran de réglages ajusté tout de suite (plus de saut), bandeau d'attente en surimpression.
- v148 : écran de réglages du Blind test refait (3 étapes numérotées, rien de pré-choisi, Lancer grisé tant que tout n'est pas choisi, styles groupés mélange/époque/genre) ; bandeau d'attente enfin visible.
- v149 : réglages numérotés et sans pré-choix pour TOUS les jeux (Lancer grisé tant que tout n'est pas choisi) ; Parcours : difficulté choisie avant de commencer, appliquée à tous les jeux.
- v150 : sauvegarde automatique de la partie en mode télécommande (localStorage gd_tel_run, 6 h) ; à la réouverture : même code, même point, pause jusqu'à la reconnexion des joueurs puis reprise automatique.
- v151 : audit complet (27 jeux testés bureau + téléphone, réponses aléatoires, 0 erreur) ; Spotify retiré (spotify.js supprimé) ; bouton « Autre extrait » au Blind test (télécommande) ; préchargement Deezer pour le Parcours et le mode Équipes ; service worker hors-ligne corrigé (ignoreSearch) ; README à jour.
- v152 : bilan de séance (télécommande) : écran projeté (classement cumulé, prix : plus rapide / plus belle série / plus précis / plus grande remontée, jeux joués), page « Ton bilan » sur chaque téléphone, bouton Bilan au salon, ouverture au Quitter, séance gardée dans l'historique (num S) ; boutons fantômes lisibles avec le skin ciel
- v153 : en scannant le QR code, le téléphone propose « Qui es-tu ? » (profils de la salle, recherche sans accent, confirmation, profils déjà connectés grisés) ; reprise du profil = mêmes statistiques, un joueur hors ligne retrouve sa place et son score depuis un autre téléphone ; un nouveau joueur est ajouté automatiquement aux profils
- v154 : accueil refait sur un seul écran : Au collège (Quiz de la classe, Écran de projection) / Famille et amis (Télécommande, Un seul écran), une phrase par tuile ; plus d'étape intermédiaire ; ciel.css (.hgrid/.ht)
- v155 : accueil dans l'ordre demandé : connexion → Collège / Famille et amis → écran du mode (Collège : Admin avec QR code ou Tout sur l'écran ; Famille et amis : Télécommande avec QR code ou Tout sur l'écran) ; la grille à 4 tuiles de v154 est retirée, plus de lien « Écran de projection » (il s'ouvre via Admin sur ordinateur)
- v156 : abandon en pleine partie (télécommande) : bouton « Abandonner » → classement final du jeu (ou du parcours déjà joué) puis retour direct au choix des jeux, plus à l'écran d'accueil ; « Passer le jeu » seulement dans un parcours ; si personne n'a de point, retour direct au choix.
- v157 : déconnexion automatique après 10 min sans activité (clic, touche, réponse d'un téléphone) : avertissement « Toujours là ? » 30 s avant, puis séance fermée, compte déconnecté et retour à l'écran de connexion.
- v158 : plus de reprise automatique d'une vieille partie : une partie, un parcours ou une télécommande laissés depuis plus de 10 minutes sont effacés au lieu d'être rouverts (la partie de la veille réapparaissait en admin).
- v159 : correctif de v158 : la reprise d'une partie se base sur la dernière vraie action (clic, touche, réponse d'un téléphone) et non sur la sauvegarde automatique, qui se rafraîchit toute seule ; plus de 10 min sans action = on repart de zéro. La déconnexion automatique efface aussi la partie en cours.
- v160 : le QR de l'écran Admin emporte l'espace choisi sur le PC (&esp=col ou fam) : le téléphone ouvre le mode Collège (Grand Défi, Élèves, Historique, Questions) et plus l'ancienne Salle de jeux de l'espace Famille.
- v161 : assistant de partie du mode Collège refait en 3 écrans (Qui joue ? / Les équipes / La partie) : le choix en cours est enfin visible (bleu plein + coche, dans tous les habillages), élèves en grosses touches avec onglets de classe, mode + nombre d'équipes + « Au hasard » + répartition par pastilles (toucher un élève le passe à l'équipe suivante) au même endroit, durée réduite à 3 choix (15 min / 30 min / 1 h), « Lancer la partie » direct (plus de récap « Prêt à jouer »), mascottes via le rond de l'équipe.
