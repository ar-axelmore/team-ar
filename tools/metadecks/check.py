#!/usr/bin/env python3
"""Après build_meta : liste le top N, indique pour chaque leader combien de decks avec liste sont disponibles, et QUELS ids de décklists manquent.
Les ids se lisent avec extract_event.js (ligne @ids) ; ce script indique juste quels (événement, rang) n'ont pas de deck dans decks_sources.json."""
import json, collections, os
from swu_cfg import HERE, OUT, CFG
from swu_lib import *
IDS = json.load(open(HERE + '/decklist_ids.json')) if os.path.exists(HERE + '/decklist_ids.json') else {}
need = []
store = json.load(open(HERE + '/decks_sources.json'))['decks']; top = json.load(open(OUT + '/top10.json'))
have = collections.defaultdict(set)
for d in store:
    have[key(d['leader'])].add((d['event'].replace('PQ ', ''), d['rank']))
    for e_, r_ in d.get('also', []): have[key(d['leader'])].add((e_.replace('PQ ', ''), r_))
raw = {}; cur = None; slugof = {}
for l in open(HERE + '/tournois_raw.txt'):
    l = l.rstrip('\n')
    if l.startswith('#'): f = l[1:].split('|'); cur = f[0]; raw[cur] = []; slugof[cur] = f[4]
    elif l.strip(): raw[cur].append((int(l.split(' ', 1)[0]), l.split(' ', 1)[1]))
import re
print(f"{'#':>2} {'leader':28} {'pts':>6} {'top':>3} {'decks':>5}  manquants (événement#rang)")
for t in top:
    k = key(t['code']); miss = []
    for ev, rows in raw.items():
        for r, txt in rows:
            m = re.match(r'(.+?) \((\w+)\) - ', txt)
            if m and leader_code(m[1], m[2]) == t['code'] and (ev, r) not in have[k]:
                miss.append(f'{ev}#{r}'); l = IDS.get(slugof[ev], []); need.append(l[r - 1] if len(l) >= r else '?' + ev + '#' + str(r))
    print(f"{t['rank']:>2} {t['name'][:28]:28} {t['pts']:>6} {t['top']:>3} {len(have[k]):>5}  {', '.join(miss) if miss else '-'}")

print('\nIDS à passer à extract_decklist.js :', [int(i) for i in need if i.isdigit()] , '| ids inconnus (relancer extract_event.js sur ces événements) :', [i for i in need if not i.isdigit()])
