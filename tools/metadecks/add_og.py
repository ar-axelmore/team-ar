#!/usr/bin/env python3
"""Ajoute (ou remplace) les balises d'aperçu de partage (description + Open Graph + Twitter) dans les pages HTML du site.
Usage : add_og.py [dossier_du_site]   -- idempotent, à relancer après chaque génération de pages."""
import glob, html, os, re, sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..'))
BASE = 'https://ar-axelmore.github.io/team-ar/'
IMAGE = BASE + 'alliance_rebelle_logo.jpg'
SKIP = {'evenements_swu_1.html'}
DESC = {
    'index.html': "Team AR (Alliance Rebelle) : calendrier des tournois, méta du moment et decks types pour Star Wars Unlimited, autour de Lille.",
    'calendrier.html': "Tous les tournois Star Wars Unlimited autour de Lille : Galactic, Regional, Sector, Planetary, Showdown et Weekly, avec filtres et export agenda.",
    'ressources.html': "Les liens utiles pour Star Wars Unlimited : site officiel, jeu en ligne, résultats de tournois, bases de cartes et de decks.",
    'a_propos.html': "À propos de la Team AR (Alliance Rebelle), équipe Star Wars Unlimited autour de Lille.",
    'actualites_swu.html': "Derniers articles officiels et dates de sortie des prochains sets de Star Wars Unlimited.",
    'evenements_swu.html': "Évènements Star Wars Unlimited autour de Lille, avec inscription « j'y vais » pour la team.",
    'swu_ranking_meta.html': "Classement des archétypes (leader + base) de Star Wars Unlimited d'après les tournois officiels.",
    'swu_decks_types.html': "Les decks types de la méta Star Wars Unlimited : liste moyenne et cartes les plus jouées.",
}
START, END = '<!-- apercu:debut -->', '<!-- apercu:fin -->'

def block(fname, title, desc):
    t, d = html.escape(title, quote=True), html.escape(desc, quote=True)
    return (f'{START}<meta name="description" content="{d}">'
            f'<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR">'
            f'<meta property="og:site_name" content="Team AR"><meta property="og:title" content="{t}">'
            f'<meta property="og:description" content="{d}"><meta property="og:url" content="{BASE}{fname}">'
            f'<meta property="og:image" content="{IMAGE}"><meta name="twitter:card" content="summary">{END}')

n = 0
for path in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
    fname = os.path.basename(path)
    if fname in SKIP:
        continue
    s = open(path, encoding='utf-8').read()
    m = re.search(r'<title>([^<]*)</title>', s)
    if not m or '</head>' not in s:
        continue
    title = html.unescape(m.group(1)).strip()
    if fname in DESC:
        desc = DESC[fname]
    elif fname.startswith('deck_type_'):
        desc = f"Deck type Star Wars Unlimited : {title.split('|')[-1].strip()}. Liste moyenne, cartes les plus jouées et variantes."
    else:
        desc = f"{title.split('|')[-1].strip()} : analyse de la méta Star Wars Unlimited par la Team AR."
    s = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', s, flags=re.S)
    s = re.sub(r'<meta name="description"[^>]*>', '', s)  # une seule description par page
    s = s.replace('</head>', block(fname, title, desc) + '</head>', 1)
    open(path, 'w', encoding='utf-8').write(s)
    n += 1
print(f'{n} pages : balises d\'aperçu à jour')
