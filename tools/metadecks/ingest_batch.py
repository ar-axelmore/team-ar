#!/usr/bin/env python3
"""Ajoute en lot des decks (sortie de extract_decklist.js) à decks_sources.json, dédoublonnés par contenu.
Entrée : lignes "id|EVENT|AAAA-MM-JJ|auteur|rang|joueurs|leader|base|main|side" (ids de cartes = codes ou ids numériques).
Le top (8/4) et le nom d'événement propre sont repris de tournois_raw.txt. Usage : python3 ingest_batch.py decks_in.txt"""
import sys, json, hashlib, unicodedata
from swu_cfg import HERE
from swu_lib import *
fold = lambda s: ''.join(c for c in unicodedata.normalize('NFKD', s.casefold()) if not unicodedata.combining(c)).strip()
EV = {}
for l in open(HERE + '/tournois_raw.txt'):
    if l.startswith('#'):
        n, d, p, t, s = l[1:].rstrip('\n').split('|'); EV[fold(n)] = (n, int(p), int(t))
SP = HERE + '/decks_sources.json'; store = json.load(open(SP)); have = {d['id'] for d in store['decks']}
def P(s):
    o = {}
    for x in s.split():
        k, v = x.rsplit(':', 1); c = card_of(k)
        if not c: print('  ! carte inconnue', k); continue
        cc = canon(c); o[cc] = o.get(cc, 0) + int(v)
    return o
added = 0
for l in open(sys.argv[1]):
    l = l.strip()
    if not l: continue
    f = l.split('|')
    if len(f) < 10: print('IGNORÉ :', l[:60]); continue
    did_, ev, date, au, rk, pl, ld, bs, mn, sd = f[:10]
    if fold(ev) not in EV: print('! événement absent de tournois_raw.txt :', ev, '(l\'ajouter d\'abord)'); continue
    n, players, top = EV[fold(ev)]
    leader = canon(card_of(ld.split(':')[0])); base = canon(card_of(bs.split(':')[0])); main = P(mn); side = P(sd)
    i = hashlib.sha1(json.dumps([leader, base, sorted(main.items()), sorted(side.items())]).encode()).hexdigest()[:10]
    if i in have:
        for d0 in store['decks']:
            if d0['id'] == i and [f'PQ {n}', int(rk)] not in d0.setdefault('also', []) and not (d0['event'] == f'PQ {n}' and d0['rank'] == int(rk)): d0['also'].append([f'PQ {n}', int(rk)])
        print('déjà présent', did_); continue
    store['decks'].append(dict(id=i, name=f'PQ {n} #{rk}' + (f' - {au}' if au else ''), author=au or 'Competitive Hub', source='tournoi', label=f'PQ {n} (top {top}, {players} joueurs)', weight=1.0, date=date,
        url=f'https://www.swu-competitivehub.com/decklist/{did_}/', leader=leader, base=base, main=main, side=side, rank=int(rk), players=players, top=top, event=f'PQ {n}'))
    have.add(i); added += 1; print('ajouté', i, nm(card_of(leader)), '/', nm(card_of(base)), sum(main.values()), sum(side.values()))
json.dump(store, open(SP, 'w'), ensure_ascii=False, separators=(',', ':')); print(added, 'deck(s) ajouté(s) ; total', len(store['decks']))
