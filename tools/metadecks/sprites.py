"""Sprites d'icônes INCRÉMENTAUX : on repart du sprite en ligne (prev) et on ne découpe que les cartes nouvelles.
Besoin d'une planche absente -> liste renvoyée (à télécharger depuis l'artefact : img/aNN.jpg) au lieu de planter plus tard."""
import os, json
from PIL import Image
from swu_cfg import PREV, PLANCHES
from swu_lib import card_of
def _mcode(c, man):
    x = card_of(c)
    for p in [{'code': c}] + x['printings']:
        if p['code'] in man['m']: return p['code']
def extend(codes, prev_json, prev_img, out_img, S=56, cols=8):
    """-> (pos, missing_planches). pos = {code:[x,y]}"""
    pos = {}; img = None
    pj = os.path.join(PREV, prev_json); pi = os.path.join(PREV, prev_img)
    if os.path.exists(pj) and os.path.exists(pi):
        pos = dict(json.load(open(pj)).get('icons', {})); img = Image.open(pi).convert('RGB')
    new = [c for c in dict.fromkeys(codes) if c not in pos]
    if not new:
        if img: import shutil; shutil.copy(pi, out_img)
        return pos, []
    mf = os.path.join(PREV, 'img.json')
    if not os.path.exists(mf): return pos, ['(img.json manquant : lire data/img.json de l\'artefact)']
    man = json.load(open(mf)); need = {}; plan = []
    for c in new:
        mc = _mcode(c, man)
        if not mc: print('! icône introuvable dans le manifest :', c); continue
        ai, x, y, w, h = man['m'][mc]; f = os.path.basename(man['atl'][ai][0]); plan.append((c, f, x, y, w, h))
        if not os.path.exists(os.path.join(PLANCHES, f)): need[f] = 1
    if need: return pos, sorted(need)
    used = [(p[1] // S) * cols + p[0] // S for p in pos.values()]; n0 = (max(used) + 1) if used else 0
    total = n0 + len(plan); rows = (total + cols - 1) // cols
    sp = Image.new('RGB', (cols * S, rows * S), (20, 24, 30))
    if img: sp.paste(img.crop((0, 0, min(img.width, cols * S), min(img.height, rows * S))), (0, 0))
    cache = {}
    for i, (c, f, x, y, w, h) in enumerate(plan):
        if f not in cache: cache[f] = Image.open(os.path.join(PLANCHES, f))
        im = cache[f].crop((x, y, x + w, y + h)); side = min(w, h); ox = (w - side) // 2 if w > h else 0
        im = im.crop((ox, 0, ox + side, side)).resize((S, S), Image.LANCZOS)
        k = n0 + i; cx, cy = (k % cols) * S, (k // cols) * S; sp.paste(im, (cx, cy)); pos[c] = [cx, cy]
    sp.save(out_img, quality=82); return pos, []
