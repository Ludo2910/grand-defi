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
- Fait : catégories, jeux masqués selon le mode, pause / passer le jeu, QR de reconnexion, choix du profil au scan, Spotify (testé seulement avec un faux Spotify).
- À faire : créer l'application sur developer.spotify.com (redirect URI https://ludo2910.github.io/grand-defi/), coller le Client ID dans Réglages, tester avec son vrai compte. Le lecteur web Spotify peut poser problème en mode développeur.
- Copie PC en attente pour : salle.js, salle-tel.js, salle-tel2.js, salle-jeux3.js, spotify.js, index.html, sw.js.
- Tests : Playwright dans /home/claude/salle-tests (peut avoir disparu), serveur de test python http.server port 8140.
