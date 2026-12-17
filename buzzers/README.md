# Buzzers lumineux du Grand Défi

5 buzzers sans fil (une couleur par équipe) et une centrale. Le premier buzzer qui appuie prend la main : son dôme reste allumé, les autres se bloquent, et l'écran de ton téléphone (et celui des élèves) prend la couleur de l'équipe.

## Ce qu'il y a dans ce dossier

| Dossier ou fichier | À quoi ça sert |
| --- | --- |
| `gd_buzzer/` | Le programme des 5 buzzers (le même pour tous, seule la couleur change) |
| `gd_hub/` | Le programme de la centrale (la 6e carte, sans bouton) |
| `common/` | Les règles du jeu, partagées : protocole radio, arbitre, délai de 10 s |
| `tests/` | Les tests de ces règles, qui se lancent sur ordinateur sans aucune carte |
| `../buzzers.js` | L'onglet « Buzzers » de l'appli (Bluetooth, écran de couleur, mode essai) |

## 1. Installer l'outil pour programmer les cartes

1. Installe **Arduino IDE 2** (gratuit, arduino.cc).
2. Ouvre **Fichier > Préférences**. Dans « URL de gestionnaire de cartes supplémentaires », ajoute :
   `https://espressif.github.io/arduino-esp32/package_esp32_index.json`
3. Ouvre **Outils > Type de carte > Gestionnaire de carte**, cherche **esp32** (par Espressif Systems), installe la version **3.x**.
4. Branche une carte en USB-C. Choisis la carte : **Outils > Type de carte > esp32 > ESP32C3 Dev Module**.
5. Règle ces deux options (indispensables) :
   - **USB CDC On Boot** : `Enabled`
   - **Partition Scheme** : `Huge APP (3MB No OTA/1MB SPIFFS)`

Si la carte n'est pas reconnue : maintiens le bouton **BOOT** de la carte, branche le câble USB, puis relâche.

## 2. Programmer les 5 buzzers

1. Ouvre `gd_buzzer/gd_buzzer.ino`.
2. Cherche la ligne `#define TEAM_ID 0` et mets la couleur de **cette** carte :

   | Valeur | Couleur |
   | --- | --- |
   | 0 | Blanc |
   | 1 | Jaune |
   | 2 | Vert |
   | 3 | Bleu |
   | 4 | Rouge |

3. Clique sur **Téléverser** (la flèche). Colle un morceau de ruban avec la couleur sur la carte, pour ne pas t'embrouiller.
4. Recommence pour chaque carte en changeant seulement `TEAM_ID`.

Ce que le dôme te dit (sans rien regarder d'autre) :

| Ce que tu vois | Ce que ça veut dire |
| --- | --- |
| 3 éclairs à la mise sous tension | Le buzzer démarre bien |
| Un petit éclair toutes les 2 secondes | La centrale est introuvable (éteinte ou trop loin) |
| **Double éclair** (deux éclairs rapprochés) | La centrale est trouvée : le buzzer est connecté |
| Rien du tout | Tout va bien, il attend l'appui |
| Allumé fixe | Ce buzzer a la main |

Si la centrale s'éteint puis revient, le buzzer refait le double éclair tout seul.

Il n'y a **aucun jumelage à faire** : la couleur choisie dans `TEAM_ID` suffit. Tu allumes les buzzers que tu veux, et l'onglet Buzzers affiche « En ligne » pour chacun de ceux qui sont entendus.

## 3. Programmer la centrale

1. Ouvre `gd_hub/gd_hub.ino` et téléverse-le dans la 6e carte (mêmes réglages).
2. Ouvre **Outils > Moniteur série** à 115200. Tu dois lire « Centrale prete. Bluetooth : GD-Hub ».
3. La petite LED bleue de la carte **clignote** tant qu'aucun téléphone n'est connecté, et reste **allumée** une fois connecté.
4. La centrale se branche en USB-C sur un chargeur ou une batterie externe.

## 4. Brancher le téléphone

1. Ouvre l'appli avec **Chrome sur le Pixel** (le Bluetooth du navigateur ne marche pas sur iPhone).
2. Va dans l'onglet **Buzzers**, touche **Connecter la centrale**, choisis `GD-Hub`.
3. Les 5 buzzers allumés passent « En ligne ». Appuie sur un buzzer : l'écran prend sa couleur. Touche **Réarmer** pour la question suivante.
4. Le bouton **Allumer** à côté de chaque buzzer le fait s'allumer à distance : pratique pour vérifier le câblage d'un buzzer fermé dans son boîtier.
5. Dans chaque ligne, tu peux dire à quelle équipe de la partie correspond le buzzer : son nom s'affiche alors avec la couleur.

**Mode essai :** il simule la centrale dans l'appli. Tu peux tout voir (écran de couleur, délai de 10 s, réarmement) sans aucun buzzer.

## Câblage d'un buzzer

| De | Vers |
| --- | --- |
| Micro-contact du bouton | GPIO4 et GND |
| GPIO5 | Résistance 1 kΩ, puis base du BC547 |
| Base du BC547 | Résistance 10 kΩ vers GND |
| Collecteur du BC547 | Fil **−** du dôme |
| Émetteur du BC547 | GND |
| Fil **+** du dôme | 5 V |
| Piles 2 × AA | Interrupteur, puis MT3608 réglé à **5,0 V** |
| Sortie 5 V du MT3608 | Broche 5V de la carte et fil **+** du dôme |
| *(à prévoir)* Piézo passif | GPIO6, résistance 100 Ω, puis un fil du piézo ; l'autre fil au GND |

**Règle le MT3608 à 5,0 V au multimètre avant de brancher la carte.** Pour programmer une carte en USB-C, coupe l'interrupteur et retire les piles.

## Les règles du jeu

- Le premier appui reçu par la centrale gagne. Les suivants sont ignorés, et le voyant des autres ne s'allume jamais.
- Un buzzer qui a gagné la main ne peut pas gagner de nouveau pendant **10 secondes**, même après le réarmement.
- **Fermer** les buzzers : plus personne ne peut appuyer, jusqu'à **Réarmer**.
- Pour changer un réglage (délai, fréquence), modifie `common/protocol.h`, puis lance `./sync_common.sh` pour copier le fichier dans les deux programmes, et téléverse de nouveau.

## Tester les règles sur ordinateur

```
./tests/run_tests.sh
```

Les tests couvrent les paquets radio, le premier appui, le délai de 10 s, les copies radio, le retour à zéro du compteur de temps, le voyant et l'anti-rebond (95 vérifications).

## À prévoir : petit piézo dans chaque buzzer

- Un piézo passif de 12 à 15 mm avec boîtier, collé près d'un trou ou d'une grille du boîtier rond (un piézo nu est trop faible).
- Le son jouerait un bip quand le buzzer prend la main. Le programme n'est pas encore écrit : on le fera après la réception des pièces, avec le test des vrais buzzers.
- Le piézo se branche directement sur la carte (3,3 V), sans transistor.

## Ce qui reste à valider sur le vrai matériel

- La compilation dans l'IDE Arduino : si une erreur s'affiche, copie-la-moi et je corrige.
- La radio de la centrale fait deux tâches à la fois (radio entre buzzers et Bluetooth vers le téléphone). On le teste avec 2 buzzers avant de fermer les boîtiers.
- La tension et le courant réels du dôme (5 V ou 12 V, limite du BC547 : 100 mA).
- L'autonomie des piles.
