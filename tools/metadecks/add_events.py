#!/usr/bin/env python3
"""Gestion des événements :
  python3 add_events.py new < slugs.txt          -> slugs de PQ Premier pas encore dans tournois_raw.txt (à passer à extract_event.js)
  python3 add_events.py add events_in.txt        -> ajoute les blocs (sortie de extract_event.js) à tournois_raw.txt (en tête) + range les ids de décklists
Ignore les événements en cours (pas de top cut) ou hors set courant ; les événements déjà présents ne mettent à jour que les ids de décklists."""
import sys, re, json, os
from swu_cfg import HERE
RAW = HERE + '/tournois_raw.txt'; IDS = HERE + '/decklist_ids.json'
def known():
    return {l.rstrip('\n').split('|')[4] for l in open(RAW) if l.startswith('#') and len(l.split('|')) > 4}
if sys.argv[1] == 'new':
    k = known(); new = [s.strip() for s in sys.stdin if s.strip() and s.strip() not in k]
    print(f'{len(new)} événement(s) nouveau(x)'); print(*new, sep='\n'); sys.exit()
ids = json.load(open(IDS)) if os.path.exists(IDS) else {}
txt = open(sys.argv[2]).read(); blocks = re.split(r'\n(?=#)', txt.strip()); k = known(); add = []; skipped = []
for b in blocks:
    lines = b.strip().split('\n'); head = lines[0]; m = re.match(r'#(.+?)\|(\d{4}-\d\d-\d\d)\|(\d+)\|(\d+)\|(\S+)\s*(?:<!--(.*?)\|(.*?)-->)?', head)
    if not m: continue
    nom, date, pl, top, slug, typ, st = m.groups(); rows = [l for l in lines[1:] if re.match(r'\d+ ', l)]; idl = next((l[1:] for l in lines if l.startswith('@')), '')
    if int(top) == 0 or not rows: skipped.append(f'{nom} (en cours / pas de top cut)'); continue
    if st and st != 'IC27': skipped.append(f'{nom} (set {st})'); continue
    if idl: ids[slug] = [i for i in idl.split(',') if i]
    if slug in k: continue
    add.append(f'#{nom}|{date}|{pl}|{top}|{slug}\n' + '\n'.join(rows))
if add:
    old = open(RAW).read(); open(RAW, 'w').write('\n'.join(add) + '\n' + old)
json.dump(ids, open(IDS, 'w'), indent=0)
print(len(add), 'événement(s) ajouté(s) ;', 'ignorés :', '; '.join(skipped) or 'aucun')
