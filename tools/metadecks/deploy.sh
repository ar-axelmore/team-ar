#!/bin/bash
# Usage: deploy.sh <dossier_out> "<message commit>"   (out = sortie de build_meta/build_decks ; SWU_WORK/out)
# Publie sur GitHub : pages méta + decks types + icônes + carte d'accueil + copie des scripts/données (tools/metadecks/). Jamais de force-push.
set -e
R=${SWU_REPO:-/home/claude/team-ar}; O="$(realpath "$1")"; MSG="${2:-Mise à jour méta + decks types}"; H="$(dirname "$(realpath "$0")")"
cd $R; [ -n "$SWU_DRY" ] || git pull --ff-only -q
mkdir -p img tools/metadecks
# pages générées : on retire les anciennes pages deck_type_* listées dans le manifeste précédent mais plus produites
[ -f tools/metadecks/generated.txt ] && for f in $(cat tools/metadecks/generated.txt); do [ -f "$O/$f" ] || git rm -q --ignore-unmatch "$f"; done
cp $O/swu_ranking_meta.html $O/swu_decks_types.html $R/
cp $O/deck_type_*.html $R/
cp $O/img/meta_icons_ic.jpg $O/img/decks_icons.jpg $R/img/
python3 $H/home_cards.py $R/index.html $O/meta.json
python3 $H/add_og.py $R   # balises d'aperçu de partage (description + Open Graph) sur toutes les pages
( cd $O && ls deck_type_*.html ) > tools/metadecks/generated.txt
for f in swu_cfg.py swu_lib.py sprites.py build_meta.py build_decks.py ingest_batch.py check.py home_cards.py add_og.py decode_fast.py run.sh add_events.py list_events.js extract_decklist_fast.js decklist_ids.json deploy.sh extract_event.js extract_decklist.js config.json page.css sort.js decks.css tournois_raw.txt field_raw.txt decks_sources.json; do [ "$H/$f" -ef "$R/tools/metadecks/$f" ] || cp $H/$f tools/metadecks/; done
git add -A swu_ranking_meta.html swu_decks_types.html deck_type_*.html img/meta_icons_ic.jpg img/decks_icons.jpg index.html tools/metadecks
git status --short | head -40
git commit -q -m "$MSG

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01PSL7uc18MjjRa9o7DTnrVE"
[ -n "$SWU_DRY" ] && echo '(dry-run : pas de push)' || git push origin main
