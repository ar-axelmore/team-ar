#!/bin/bash
# Enchaînement complet (hors scraping) : méta -> top10 -> decks types -> méta (liens). Usage : SWU_WORK=/home/claude/swu_work ./run.sh [AAAA-MM-JJ]
set -e; cd "$(dirname "$(realpath "$0")")"; D="${1:-$(date +%F)}"
python3 build_meta.py --date $D      # calcule le classement + out/top10.json
python3 check.py                     # decks manquants du top 10 (ingérer avant de continuer)
rm -f "${SWU_WORK:-/home/claude/swu_work}"/out/deck_type_*.html   # purge des anciennes pages
python3 build_decks.py --date $D     # decks types du top 10
python3 build_meta.py --date $D      # relance : ajoute les liens vers les decks types
