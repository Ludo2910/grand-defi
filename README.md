# Le Grand Défi

Quiz oral à points pour les élèves de la 6e à la 3e : 8 matières, 5 niveaux de difficulté (10 à 50 points), indices et explications, suivi des points par élève, sans répéter les questions.

Les données (élèves, parties) sont stockées dans Supabase et protégées par les règles RLS : chaque compte ne voit que ses propres données. Le schéma est dans `schema.sql`.

## Salle de jeux

L'onglet « Salle de jeux » regroupe tous les jeux : on choisit un jeu, on prépare les équipes (une couleur par buzzer), puis on joue avec l'écran des joueurs et les buzzers. Le plateau classique reste disponible dans l'onglet « Grand Défi ».

Jeux prêts : Course au podium, Jeux éclair, Indices qui tombent, Mot mystère, Estimation, Enchères, Patate chaude. Les autres (images du menu) arrivent un par un.

Fichiers : `salle.js` (moteur commun), `salle-jeux.js` (les jeux), `salle-data.js` (énigmes, mots, estimations, enchères), `jeux-meta.js` et `jeux/` (menu).
