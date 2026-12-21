#!/usr/bin/env python3
"""Méta compétitive à partir de tournois_raw.txt (Competitive Hub) -> out/meta.json (artefact), out/swu_ranking_meta.html (site),
out/top10.json (entrée de build_decks), icônes incrémentales. Relancer APRÈS build_decks pour que les liens vers les decks types apparaissent.
Usage : python3 build_meta.py [--date AAAA-MM-JJ]"""
import json, math, sys, os, re, html, collections, datetime, argparse
from swu_cfg import HERE, OUT, CFG, WORK
from swu_lib import *
import sprites
ap = argparse.ArgumentParser(); ap.add_argument('--date', default=str(datetime.date.today())); A = ap.parse_args()
RAW = HERE + '/tournois_raw.txt'; CS = CARDS_L
CS = CARDS_L
BASES = CFG['bases']; FAM = {'Blue', 'Red', 'Yellow', 'Green'}
def info(c):
    x = card_of(c); s = x.get('subtitle') or {}
    return dict(code=c, name=x['name'].get('fr') or en(x['name']), sub=s.get('fr') or s.get('en') or '', set=x['set'], asp=x.get('aspects', []), hp=x.get('hp'))
def wt(j, top, r): return 64 * math.sqrt(j / CFG['ref_players']) * (top + 1 - r) / top
ev = []
for l in open(RAW):
    l = l.rstrip('\n')
    if l.startswith('#'):
        n, d, p, t, s = l[1:].split('|'); ev.append(dict(nom=n, date=d, joueurs=int(p), top_n=int(t), slug=s, decks=[]))
    elif l.strip():
        r, rest = l.split(' ', 1); ev[-1]['decks'].append((int(r), rest))
ev.sort(key=lambda e: (e['date'], e['nom']), reverse=True)
FIELD = collections.defaultdict(collections.Counter)   # (nom tournoi) -> Counter((leader code, base label)) sur tout le champ (field_raw.txt, optionnel)
fp = HERE + '/field_raw.txt'
if os.path.exists(fp):
    cur = None
    for l in open(fp):
        l = l.rstrip('\n')
        if l.startswith('#'): cur = l[1:].split('|')[0]
        elif l.strip() and cur:
            mm = re.match(r'(?:(\d+)x )?(.+?) \((\w+)\) - (.+)$', l)
            if mm and mm[4] in BASES:
                try: FIELD[cur][(leader_code(mm[2], mm[3]), mm[4])] += int(mm[1] or 1)
                except SystemExit: pass   # leader hors Icons/inconnu : sans effet sur les archétypes classés
PLAYED = collections.Counter()
for e in ev:
    for k, v in FIELD.get(e['nom'], {}).items(): PLAYED[k] += v
L = collections.defaultdict(lambda: dict(pts=0.0, top=0, win=0, ev=set(), bases=collections.Counter()))
AR = collections.defaultdict(lambda: dict(pts=0.0, top=0, win=0)); unknown = 0; nd = 0; badbase = set()
for e in ev:
    for r, rest in e['decks']:
        m = re.match(r'(.+?) \((\w+)\) - (.+)$', rest)
        if not m: unknown += 1; continue
        if m[3] not in BASES: badbase.add(m[3]); continue
        lc = leader_code(m[1], m[2]); b = m[3]; p = wt(e['joueurs'], e['top_n'], r); nd += 1
        d = L[lc]; d['pts'] += p; d['top'] += 1; d['win'] += (r == 1); d['ev'].add(e['nom']); d['bases'][b] += 1
        a = AR[(lc, b)]; a['pts'] += p; a['top'] += 1; a['win'] += (r == 1)
if badbase: sys.exit('BASE INCONNUE : ' + ', '.join(sorted(badbase)) + ' -> ajouter dans config.json "bases" : "libellé": ["nom FR","code carte représentatif"]')
mx = max(d['pts'] for d in L.values()); leaders = []
for c, d in L.items():
    b = d['bases'].most_common(1)[0][0]; r = info(c)
    r.update(pts=round(d['pts'], 1), score=round(d['pts'] / mx * 100, 1), top=d['top'], win=d['win'], tournois=len(d['ev']), base_label=BASES[b][0], base=BASES[b][1],
             base_info=dict(info(BASES[b][1]), name=BASES[b][0], fam=b in FAM), bases=[[BASES[k][0], v] for k, v in d['bases'].most_common()])
    leaders.append(r)
leaders.sort(key=lambda r: (-r['pts'], -r['top']))
archs = [dict(leader=info(c), base=dict(info(BASES[b][1]), name=BASES[b][0], fam=b in FAM), pts=round(a['pts'], 1), top=a['top'], win=a['win'], played=PLAYED.get((c, b), 0)) for (c, b), a in AR.items()]
for a in archs: a['conv'] = round(100 * a['top'] / a['played'], 1) if a['played'] >= a['top'] and a['played'] else None
archs.sort(key=lambda a: (-a['pts'], -a['top']))
seen = {r['code'] for r in leaders}
new_sets = set(CFG['new_sets'])
low = [info(c) for c in sorted(LEAD.values()) if c.split('_')[0] in new_sets and c not in seen]
N = CFG['top_n_leaders']
top10 = [dict(rank=i + 1, code=a['leader']['code'], name=a['leader']['name'], pts=a['pts'], top=a['top'], base=a['base']['code'], base_name=a['base']['name']) for i, a in enumerate(archs[:N])]
json.dump(top10, open(OUT + '/top10.json', 'w'), ensure_ascii=False, indent=1)
# ---- liens vers les decks types (si build_decks déjà passé)
slug_of = {}
dj = OUT + '/decks.json'
if os.path.exists(dj):
    for t in json.load(open(dj))['types']: slug_of[(key(t['leader']), base_group(t['base']))] = t['id']
for a in archs: a['deck'] = slug_of.get((key(a['leader']['code']), base_group(a['base']['code'])))
for r in leaders: r['decks'] = [dict(slug=a['deck'], base=a['base']['name']) for a in archs if a['leader']['code'] == r['code'] and a.get('deck')]
# ---- icônes
ids = [r['code'] for r in leaders] + [x['code'] for x in low] + [r['base'] for r in leaders]
for a in archs: ids += [a['leader']['code'], a['base']['code']]
pos, missing = sprites.extend(ids, 'meta.json', 'meta_icons.jpg', OUT + '/img/meta_icons.jpg')
if missing: sys.exit('PLANCHES MANQUANTES (télécharger depuis l\'artefact dans %s/planches/) : %s' % (WORK, ' '.join(missing)))
import shutil; shutil.copy(OUT + '/img/meta_icons.jpg', OUT + '/img/meta_icons_ic.jpg')
tour = [dict(nom=e['nom'], date=e['date'], joueurs=e['joueurs'], top_n=e['top_n'], url=('https://www.swu-competitivehub.com/event/' + e['slug'] + '/') if e['slug'] else '') for e in ev]
meta = dict(mode='tournois', generated=A.date, source='Competitive Hub - ' + CFG['event_label'], total_plays=nd, tournois=tour, exclus=CFG['exclus'], inconnus=unknown,
            weights=dict(swustats=0, tournois=1), leaders=leaders, low=low, archetypes=archs, icons=pos, icon_size=56, cols=8, top10=[t['code'] for t in top10])
json.dump(meta, open(OUT + '/meta.json', 'w'), ensure_ascii=False, separators=(',', ':'))
# ---- page AR
DOT = {'vigilance': '#3b82c4', 'command': '#4c9a5b', 'aggression': '#c1443f', 'cunning': '#d4b23c'}
def dot(asp):
    a = [x for x in asp if x in DOT]; return DOT[a[0]] if a else '#8a8f98'
def icon(c): x, y = pos[c]; return f'<span class="icon" style="background-position:-{x}px -{y}px"></span>'
E_ = html.escape; fd = lambda s: '/'.join(s.split('-')[::-1])
def lname(r):
    n = E_(r['name'])
    return f'<b>{n}</b> ' + ' '.join(f'<a class="dl" href="deck_type_{d["slug"]}.html"><span class="tag">{E_(d["base"])} ›</span></a>' for d in r.get('decks', []))
def lrow(i, r):
    b = r['base_info']
    return (f'<tr><td class="rank">{i}</td><td><div class="leader">{icon(r["code"])}<div>{lname(r)}<div class="muted">{E_(r["sub"])}</div></div></div></td><td><span class="set-badge">{r["set"]}</span></td>'
            f'<td><span class="dot" style="background:{dot(b["asp"])}"></span>{E_(b["name"])}</td><td class="num wr">{r["pts"]:.1f}</td><td class="num">{r["top"]}</td><td class="num">{r["win"]}</td><td class="num">{r["tournois"]}</td></tr>')
def arow(i, a):
    l, b = a['leader'], a['base']
    pl = a['played'] or None
    return (f'<tr><td class="rank">{i}</td><td><div class="leader">{icon(l["code"])}<div><b>{E_(l["name"])}</b>{(' <a class="dl" href="deck_type_' + a["deck"] + '.html"><span class="tag">deck type ›</span></a>') if a.get("deck") else ''}<div class="muted">{E_(l["sub"])}</div></div></div></td>'
            f'<td><span class="dot" style="background:{dot(b["asp"])}"></span>{E_(b["name"])}</td><td class="num wr" data-v="{a["pts"]}">{a["pts"]:.1f}</td><td class="num" data-v="{a["top"]}">{a["top"]}</td><td class="num" data-v="{a["win"]}">{a["win"]}</td>'
            f'<td class="num" data-v="{pl or -1}">{pl if pl else "-"}</td><td class="num" data-v="{a["conv"] if a["conv"] is not None else -1}">{(str(a["conv"]).replace(".", ",") + " %") if a["conv"] is not None else "-"}</td></tr>')
tl = ''.join(f'<li>{fd(t["date"])} · <a href="{t["url"]}">{E_(t["nom"])}</a> - {t["joueurs"]} joueurs, top {t["top_n"]}</li>' for t in tour)
xl = ''.join(f'<li>{E_(x["nom"])} ({x["joueurs"]} joueurs) : {E_(x["raison"])}</li>' for x in CFG['exclus'])
lowtxt = ', '.join(f'{E_(x["name"])} ({E_(x["sub"])})' for x in low)
t10 = ''.join(f'<a class="t10" href="deck_type_{a["deck"]}.html">{icon(a["leader"]["code"])}<span><b>{i+1}. {E_(a["leader"]["name"])}</b><span class="muted"> {E_(a["base"]["name"])} · {a["pts"]:.0f} pts · {a["top"]} top cut</span></span></a>' for i, a in enumerate(archs[:N]) if a.get('deck'))
t10blk = f'<h2>Top {N} : decks types détaillés (leader + base)</h2><div class="t10w">{t10}</div>' if t10 else ''
CSS = open(HERE + '/page.css').read(); SORTJS = open(HERE + '/sort.js').read()
page = f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Méta Icons - tournois officiels - Alliance Rebelle</title><link rel="icon" href="alliance_rebelle_logo.jpg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap"><link rel="stylesheet" href="css/chrome.css"><link rel="stylesheet" href="css/site.css"><style>
{CSS}</style></head><body data-page="meta"><a class="skip" href="#contenu">Aller au contenu</a><header id="site-header"></header>
<main id="contenu" class="wrap metapage">
<div class="back-nav"><a href="index.html">← Retour à l'accueil</a>{' · <a href="swu_decks_types.html">Tous les decks types</a>' if slug_of else ''}</div>
<h1>Méta Icons : classement des archétypes (leader + base)</h1>
<div class="meta">Mis à jour le {fd(A.date)} · {len(tour)} {E_(CFG["event_label"])} · {nd} decks de top cut pris en compte · données Competitive Hub.</div>
<div class="warning">{CFG["page_warning"].format(first=fd(min(e["date"] for e in ev)), last=fd(max(e["date"] for e in ev)), n_events=len(ev))}</div>
<div class="formula">Points d'un deck = 64 × √(joueurs / {CFG["ref_players"]}) × (top + 1 − rang) / top, sommés par archétype (leader + base). Référence : Galactic Championship Las Vegas, {CFG["ref_players"]} joueurs. Seuls les decks du top cut (top 8, ou top 4 pour les très petits tournois) marquent des points.</div>
<div class="legend"><span><i class="dot" style="background:#3b82c4"></i>Vigilance</span><span><i class="dot" style="background:#4c9a5b"></i>Command</span><span><i class="dot" style="background:#c1443f"></i>Aggression</span><span><i class="dot" style="background:#d4b23c"></i>Cunning</span><span><i class="dot" style="background:#8a8f98"></i>Sans aspect</span></div>
{t10blk}
<h2>Classement des archétypes (leader + base)</h2><div class="flt"><button class="fbtn" data-f="win" aria-pressed="false">Au moins 1 victoire</button><button class="fbtn" data-f="top" aria-pressed="false">Au moins 2 top cut</button></div><div class="tw"><table><thead><tr><th>#</th><th>Leader</th><th>Base</th><th class="num sortable" data-k="0">Points</th><th class="num sortable" data-k="1">Top cut</th><th class="num sortable" data-k="2">Victoires</th><th class="num sortable" data-k="3">Joué</th><th class="num sortable" data-k="4">Top cut / joueurs</th></tr></thead><tbody id="arch-body">
{''.join(arow(i+1,a) for i,a in enumerate(archs))}</tbody></table></div>
<details class="comps"><summary>Tournois pris en compte ({len(tour)})</summary><ul>{tl}</ul><p class="muted">Non comptés : </p><ul>{xl}</ul><p class="muted">{unknown} deck(s) du top cut sans liste publiée (« Unknow Leader ») ignoré(s).</p></details>
<div class="meta">Clique sur un titre de colonne pour trier (le # reste le rang aux points ; le top 10 et les decks types restent classés aux points). « Joué » = nombre de decks joués sur l'ensemble des joueurs des tournois comptés ; « Top cut / joueurs » = part de ces decks qui atteignent le top cut. Source : <a href="https://www.swu-competitivehub.com/tournaments-results/">SWU Competitive Hub</a>. Les bases « Bleue / Rouge / Jaune / Verte (30 PV) » regroupent les bases standard de même aspect.</div>
{SORTJS}
</main><div id="site-footer"></div><script src="js/site.js"></script></body></html>'''
open(OUT + '/swu_ranking_meta.html', 'w').write(page)
print(len(leaders), 'leaders', len(archs), 'archétypes', nd, 'decks', unknown, 'inconnus;', sum(1 for a in archs if a.get('deck')), 'liens decks types')
