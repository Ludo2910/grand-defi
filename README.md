# Le Grand Défi

Quiz oral à points pour les élèves de la 6e à la 3e : 8 matières, 5 niveaux de difficulté (10 à 50 points), indices et explications, suivi des points par élève, sans répéter les questions.

Les données (élèves, parties) sont stockées dans Supabase et protégées par les règles RLS : chaque compte ne voit que ses propres données. Le schéma est dans `schema.sql`.

## Salle de jeux

L'onglet « Salle de jeux » regroupe tous les jeux : on choisit un jeu, on prépare les équipes (une couleur par buzzer), puis on joue avec l'écran des joueurs et les buzzers. Le plateau classique reste disponible dans l'onglet « Grand Défi ».

Jeux : 27 jeux au total (Indices qui tombent, Image qui se dévoile, Blind test, Mot mystère, Estimation, Enchères, Course au podium, Devine le mot, Dessin, Top départ, Patate chaude, Simon des couleurs, Stop ou encore, Chaise musicale, Roi de la montagne, Escape game, Boss final, Enquête, L'imposteur, Révisions, Jeux éclair, Quiz depuis un texte…). Trois façons de jouer : Équipes (buzzers), Télécommande (chaque joueur sur son téléphone, `salle-tel.js`, `jouer.html`) et Parcours (plusieurs jeux enchaînés, une difficulté pour tous). Le Blind test utilise les extraits de 30 s de Deezer (`salle-deezer.js`). En mode télécommande la partie est sauvegardée dans le navigateur et reprend après une fermeture.

Fichiers : `salle.js` (moteur commun), `salle-jeux.js` (les jeux), `salle-data.js` (énigmes, mots, estimations, enchères), `jeux-meta.js` et `jeux/` (menu).
