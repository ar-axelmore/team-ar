#!/usr/bin/env python3
"""Met à jour (idempotent) le bloc « Méta du moment » de index.html : carte Méta Icons uniquement (les decks types sont accessibles depuis la page méta).
Usage : python3 home_cards.py <repo>/index.html <out>/meta.json"""
import sys, re, json
idx, mj = sys.argv[1], sys.argv[2]
m = json.load(open(mj)); d = '/'.join(m['generated'].split('-')[::-1]); n = len(m['tournois']); 
h = open(idx, encoding='utf-8').read()
a = h.index('<div class="section-label-lg">Méta du moment'); b = h.index('<div class="section-label">Ressources')
blk = f'''<div class="section-label-lg">Méta du moment — Icons 2027</div>
    <a class="card card-meta" href="swu_ranking_meta.html">
      <h2>📈 Méta Icons — tournois officiels<span class="deck-count-inline">Mis à jour le {d} · {n} qualifiers · Classement des archétypes (top cut)</span></h2>
    </a>

    '''
open(idx, 'w', encoding='utf-8').write(h[:a] + blk + h[b:]); print('index.html : bloc méta mis à jour au', d)
