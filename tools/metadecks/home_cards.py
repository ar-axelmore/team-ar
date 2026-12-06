#!/usr/bin/env python3
"""Met à jour (idempotent) le bloc « Méta du moment » de index.html : carte Méta Icons + carte Decks types (+ archive SWUStats).
Usage : python3 home_cards.py <repo>/index.html <out>/meta.json"""
import sys, re, json
idx, mj = sys.argv[1], sys.argv[2]
m = json.load(open(mj)); d = '/'.join(m['generated'].split('-')[::-1]); n = len(m['tournois']); nt = sum(1 for l in m['leaders'] if l.get('deck'))
h = open(idx, encoding='utf-8').read()
a = h.index('<div class="section-label-lg">Méta du moment'); b = h.index('<div class="section-label">Ressources')
blk = f'''<div class="section-label-lg">Méta du moment — Icons 2027</div>
    <a class="card card-meta" href="swu_ranking_meta.html">
      <h2>📈 Méta Icons — tournois officiels<span class="deck-count-inline">Mis à jour le {d} · {n} qualifiers · Classement des leaders (top cut)</span></h2>
    </a>
    <a class="card card-meta" href="swu_decks_types.html">
      <h2>🃏 Decks types — top 10 de la méta<span class="deck-count-inline">Mis à jour le {d} · {nt} decks types détaillés (moyenne pondérée du top cut)</span></h2>
    </a>
    <a class="card card-meta" href="swu_ranking_meta_swustats.html">
      <h2>📊 Archive — Méta SWUStats (avant Icons)<span class="deck-count-inline">Mis à jour le 22/11/2026 · Taux de victoire en ligne</span></h2>
    </a>

    '''
open(idx, 'w', encoding='utf-8').write(h[:a] + blk + h[b:]); print('index.html : bloc méta mis à jour au', d)
