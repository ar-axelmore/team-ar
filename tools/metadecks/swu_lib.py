"""Base de cartes, identité d'une carte, lecture d'un JSON de deck officiel, slug d'un deck type."""
import json, re, unicodedata
from swu_cfg import CARDS
_cs = json.load(open(CARDS)); CARDS_L = _cs if isinstance(_cs, list) else list(_cs.values())
CODE2CARD = {}
for x in CARDS_L:
    for p in x['printings']:
        CODE2CARD.setdefault(p['code'], x); CODE2CARD.setdefault(str(p['id']), x)
def en(d): return d.get('en') or d.get('fr') or ''
def ident(x):
    s = x.get('subtitle') or {}
    return (en(x['name']), (en(s) or '') if isinstance(s, dict) else '', x['type'][0], x.get('cost'))
BYID = {}
for x in CARDS_L:
    if x['type'][0] != 'Token': BYID.setdefault(ident(x), []).append(x)
MAIN_SETS = {'SOR','SHD','TWI','JTL','LOF','SEC','LAW','ASH','HMW','IC27'}
def canon(x):
    grp = BYID.get(ident(x), [x]); best = None
    for g in grp:
        for p in g['printings']:
            if p['kind'] == 'Standard' and p['code'].split('_')[0] in MAIN_SETS and (best is None or p['id'] < best[0]): best = (p['id'], p['code'])
    if not best:
        for g in grp:
            for p in g['printings']:
                if p['kind'] == 'Standard' and (best is None or p['id'] < best[0]): best = (p['id'], p['code'])
    if not best: best = (x['printings'][0]['id'], x['printings'][0]['code'])
    return best[1]
def card_of(code): return CODE2CARD.get(code) or CODE2CARD.get(str(code).upper())
def key(code):
    x = card_of(code); return ident(x) if x else None
def nm(x, lang='fr'):
    n = x['name'].get(lang) or x['name']['en']; s = x.get('subtitle') or {}
    s = (s.get(lang) or s.get('en') or '') if isinstance(s, dict) else ''
    return n + (' | ' + s if s else '')
def _arr(v): return [] if v is None else (v if isinstance(v, list) else [v])
def parse_deck(j):
    if isinstance(j, str): j = json.loads(j)
    unknown = []
    def collect(arr):
        out = {}
        for e in _arr(arr):
            cid = e.get('id') or (e.get('card') or {}).get('id'); n = int(e.get('count') or 1)
            if not cid: continue
            x = card_of(cid)
            if not x: unknown.append(cid); continue
            c = canon(x); out[c] = out.get(c, 0) + n
        return out
    L = collect(j.get('leader')); B = collect(j.get('base'))
    main = collect(j.get('deck') or j.get('main')); side = collect(j.get('sideboard') or j.get('side'))
    md = j.get('metadata') or {}
    return dict(name=md.get('name', ''), author=md.get('author', ''), leader=next(iter(L), None), base=next(iter(B), None), main=main, side=side, unknown=unknown)
# --- familles de bases : bases 30 PV mono-aspect d'un même aspect = une famille
ASPECT_EN = {'vigilance':'bleue','command':'verte','aggression':'rouge','cunning':'jaune'}
ASPECT_FR = {'vigilance':'Bleue','command':'Verte','aggression':'Rouge','cunning':'Jaune'}
ASPECT_COLOR = {'vigilance':'Blue','command':'Green','aggression':'Red','cunning':'Yellow'}
FAM_HP = {30, 28, 27}   # PV des bases « standard » : même aspect + mêmes PV = bases équivalentes (un seul archétype)
def base_group(code):
    """Groupe d'équivalence d'une base : 'aspect:<aspect>:<PV>' si la base n'a qu'un aspect (même couleur + mêmes PV = équivalentes), sinon la base elle-même."""
    x = card_of(code); a = [t for t in x.get('aspects', []) if t in ASPECT_FR]
    if len(a) == 1 and len(x.get('aspects', [])) == 1 and x.get('hp'): return 'aspect:%s:%d' % (a[0], x['hp'])
    return key(code)
def is_fam(bg): return isinstance(bg, str) and bg.startswith('aspect:') and int(bg.split(':')[2]) in FAM_HP
def slugify(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower(); return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def deck_slug(leader_code, base_code):
    """Slug d'un deck type (leader + base ou famille d'aspect) — identique pour build_decks et build_meta."""
    L = card_of(leader_code); B = card_of(base_code); bg = base_group(base_code)
    fam = is_fam(bg); a, hp = (bg.split(':')[1], bg.split(':')[2]) if fam else ('', '')
    return slugify(en(L['name']) + '-' + en(L.get('subtitle') or {}) + '-' + ((ASPECT_EN[a] + ('' if hp == '30' else '-' + hp)) if fam else en(B['name'])))

# --- leaders : (nom EN, set) -> code ; alias de config.json ("Hemlock|HMW": "Doctor Hemlock")
import sys
from swu_cfg import CFG
LEAD = {}
for _x in CARDS_L:
    if 'Leader' in _x['type']: LEAD[(en(_x['name']), _x['set'])] = [p['code'] for p in _x['printings'] if p['code'].startswith(_x['set'] + '_')][0]
def leader_code(n, s):
    k = (CFG['alias'].get(n + '|' + s, n), s)
    if k not in LEAD: sys.exit(f'LEADER INCONNU : {n} ({s}) -> ajouter un alias "{n}|{s}" dans config.json')
    return LEAD[k]
