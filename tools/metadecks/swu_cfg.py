"""Chemins + configuration communs. SWU_WORK = dossier de travail hors dépôt (cartes, planches, état artefact en ligne)."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__))          # = tools/metadecks/ du dépôt (scripts + données sources)
WORK = os.environ.get('SWU_WORK', '/home/claude/swu_work')
CARDS = os.environ.get('SWU_CARDS', WORK + '/in/cards.json')   # = data/cards.json du projet / de l'artefact
PREV = WORK + '/prev'          # copie de l'artefact en ligne : meta.json decks.json meta_icons.jpg decks_icons.jpg [img.json]
PLANCHES = WORK + '/planches'  # planches de cartes aNN.jpg (seulement celles réclamées par build_*)
OUT = WORK + '/out'
CFG = json.load(open(HERE + '/config.json'))
os.makedirs(OUT + '/img', exist_ok=True)
