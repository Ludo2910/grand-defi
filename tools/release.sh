#!/usr/bin/env bash
# Livraison d'une nouvelle version, en une commande.
# Usage :  tools/release.sh "Phrase de nouveauté 1" ["Phrase 2" ...]
# Fait dans l'ordre : tests -> numéro de version (sw.js, index.html, jouer.html, version.json) -> CONTEXTE.md -> commit -> envoi.
# La liste des fichiers changés est écrite dans /tmp/release-fichiers.txt (pour les copier ensuite sur le PC).
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -ge 1 ] || { echo "Il faut au moins une phrase de nouveauté."; exit 1; }
[ -z "$(git status --porcelain | grep -v '^??' || true)" ] && [ -z "$(git status --porcelain)" ] && { echo "Rien à livrer : aucun changement."; exit 1; }
echo "== Tests =="; python3 tests/run.py --rapide
OLD=$(python3 -c "import json;print(json.load(open('version.json'))['v'])")
NEW=$((OLD+1))
echo "== Version $OLD -> $NEW =="
sed -i "s/gd-v$OLD/gd-v$NEW/" sw.js
sed -i "s/?v=$OLD/?v=$NEW/g; s/window.GD_VERSION=$OLD/window.GD_VERSION=$NEW/" index.html jouer.html
python3 - "$NEW" "$@" <<'PY'
import json, sys, datetime
new, notes = int(sys.argv[1]), sys.argv[2:]
json.dump({"v": new, "date": datetime.date.today().isoformat(), "notes": notes}, open('version.json', 'w'), ensure_ascii=False)
open('CONTEXTE.md', 'a', encoding='utf-8').write("- v%d : %s\n" % (new, " ".join(notes)))
PY
python3 tests/run.py --rapide >/dev/null || { echo "Les tests échouent après le changement de version."; exit 1; }
git add -A
git commit -qm "v$NEW : $1"
git -c push.negotiate=true push -q origin HEAD:main
git diff --name-only HEAD~1 HEAD | grep -v '^tests/\|^tools/' | tee /tmp/release-fichiers.txt
echo "== v$NEW en ligne. Attendre ~5 min que les écrans se mettent à jour. =="
