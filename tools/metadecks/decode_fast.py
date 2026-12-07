#!/usr/bin/env python3
"""Décode la sortie de extract_decklist_fast.js vers le format de ingest_batch.py.
Usage : python3 decode_fast.py fast_in.txt > decks_in.txt   (événement/date/joueurs retrouvés via decklist_ids.json + tournois_raw.txt)"""
import sys, json, re
from swu_cfg import HERE
SM = {'H':'HMW','J':'JTL','L':'LAW','S':'SEC','A':'ASH','O':'LOF','I':'IC27','R':'SOR','B':'IBH','T':'TWI','D':'SHD'}
ids = json.load(open(HERE + '/decklist_ids.json')); ev = {}
for l in open(HERE + '/tournois_raw.txt'):
    if l.startswith('#'):
        n, d, p, t, s = l[1:].rstrip('\n').split('|'); ev[s] = (n, d, p)
who = {i: s for s, L in ids.items() for i in L}
def dec(s):
    out = []
    for m in re.finditer(r'([A-Z])(\d{3})(\d)', s): out.append(f'{SM[m.group(1)]}_{m.group(2)}:{m.group(3)}')
    return ' '.join(out)
for l in open(sys.argv[1]):
    f = l.rstrip('\n').split('|')
    if len(f) < 7 or 'ERR' in l: print('! ligne ignorée', l[:60], file=sys.stderr); continue
    i, rank, au, le, ba, ma, si = f[:7]; n, d, p = ev[who[i]]
    rank = rank or str(ids[who[i]].index(i) + 1); au = au or 'joueur'
    print('|'.join([i, n, d, au, rank, p, dec(le), dec(ba), dec(ma), dec(si)]))
