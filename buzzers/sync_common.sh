#!/bin/sh
# Copie les fichiers communs (common/) dans les deux dossiers de programmes.
# L'IDE Arduino ne sait lire que les fichiers placés à côté du .ino : on garde donc une copie dans chaque dossier.
# À relancer après toute modification d'un fichier de common/.
cd "$(dirname "$0")"
for d in gd_buzzer gd_hub; do
  cp common/protocol.h common/arbiter.h "$d"/
done
cp common/buzzer_logic.h gd_buzzer/
echo "Fichiers communs copies."
