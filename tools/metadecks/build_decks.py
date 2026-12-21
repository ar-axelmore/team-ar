#!/usr/bin/env python3
"""decks_sources.json (+ out/top10.json) -> pages deck type du TOP N (site), hub swu_decks_types.html, out/decks.json (artefact), icônes incrémentales.
Moyenne pondérée par deck : poids tournoi = 64*sqrt(joueurs/546)*(top+1-rang)/top. Un deck type par archétype du top N = couple leader + base (bases 30 PV de même aspect = équivalentes).
Sans out/top10.json : tous les leaders ayant des decks. Usage : python3 build_decks.py [--date AAAA-MM-JJ] [--all]"""
import json, os, math, html, datetime, argparse, sys
from collections import defaultdict, Counter
from swu_cfg import HERE, OUT, CFG, WORK
from swu_lib import *
import sprites
ap = argparse.ArgumentParser(); ap.add_argument('--date', default=str(datetime.date.today())); ap.add_argument('--all', action='store_true'); A = ap.parse_args()
E_ = html.escape; fdate = lambda s: '/'.join(s.split('-')[::-1])
CLASS_W = CFG['class_weights']; NEW_SETS = set(CFG['new_sets']); ERA = CFG['era_label']; REFP = CFG['ref_players']
store = json.load(open(HERE + '/decks_sources.json')); decks_all = [d for d in store['decks'] if d['source'] in CFG['active_sources']]
rank_of = {}
tp = OUT + '/top10.json'
if os.path.exists(tp) and not A.all:
    for t in json.load(open(tp)): rank_of[(key(t['code']), base_group(t['base']))] = t['rank']
    decks_all = [d for d in decks_all if (key(d['leader']), base_group(d['base'])) in rank_of]
def dw(d):
    if d['source'] == 'tournoi' and d.get('rank') and d.get('players'): return 64 * math.sqrt(d['players'] / REFP) * (d.get('top', 8) + 1 - d['rank']) / d.get('top', 8)
    return float(d.get('weight', 1))
groups = defaultdict(list)
for d in decks_all: groups[(key(d['leader']), base_group(d['base']))].append(d)
if not rank_of:   # sans top 10 : un seul deck type par leader (sa base principale)
    best = {}
    for (lk, bk), ds in groups.items():
        if lk not in best or len(ds) > len(groups[(lk, best[lk])]): best[lk] = bk
    groups = {k: v for k, v in groups.items() if best[k[0]] == k[1]}
def rnd(v): return min(3, int(v + 0.5))
def suggest(pond, target):
    r = {c: rnd(v) for c, v in pond.items()}; t = sum(r.values())
    while t < target:
        c = [c for c in r if r[c] < 3]
        if not c: break
        c.sort(key=lambda c: -(pond[c] - r[c])); r[c[0]] += 1; t += 1
    while t > target:
        c = [c for c in r if r[c] > 0]
        if not c: break
        c.sort(key=lambda c: (pond[c] - r[c])); r[c[0]] -= 1; t -= 1
    return r
def cat_of(c):
    x = card_of(c); t = x['type'][0]
    if t == 'Unit': return 'Unit - Space' if 'space' in (x.get('arenas') or []) else 'Unit - Ground'
    return t
def agg(decks, zone):
    codes = set(); [codes.update(d[zone].keys()) for d in decks]
    classes = defaultdict(list)
    for d in decks: classes[d['source']].append(d)
    cw = {k: CLASS_W.get(k, 0.25) for k in classes}; s = sum(cw.values()); cw = {k: v / s for k, v in cw.items()}
    top = max(decks, key=dw); res = {}
    for c in codes:
        avg = sum(d[zone].get(c, 0) for d in decks) / len(decks); pond = 0
        for k, ds in classes.items():
            ws = sum(dw(d) for d in ds); pond += cw[k] * sum(dw(d) * d[zone].get(c, 0) for d in ds) / ws
        res[c] = dict(avg=avg, pond=pond, best=top[zone].get(c))
    return res, top, cw
def official(title, leader, base, main, side):
    f = lambda c, n=1: {'id': c, 'count': n}
    return {'metadata': {'name': title, 'author': 'Team AR'}, 'leader': f(leader), 'base': f(base), 'deck': [f(c, n) for c, n in sorted(main.items()) if n], 'sideboard': [f(c, n) for c, n in sorted(side.items()) if n]}
SRC = {'reco': 'recommandations jouées', 'tournoi': 'tournois officiels'}
dates = [d['date'] for d in decks_all] or [A.date]; W = dict(first=fdate(min(dates)), last=fdate(max(dates)))
lw = defaultdict(float)
for d in decks_all: lw[key(d['leader'])] += dw(d)
order = sorted(groups.items(), key=lambda kv: (rank_of.get(kv[0], 999), -lw[kv[0][0]]))
types = []; pages = []
for (lk, bk), decks in order:
    bc = Counter(); [bc.update({d['base']: dw(d)}) for d in decks]
    bbase = bc.most_common(1)[0][0]; Lc = card_of(decks[0]['leader']); B = card_of(bbase)
    bg = base_group(bbase); fam = is_fam(bg); fa, fhp = (bg.split(':')[1], bg.split(':')[2]) if fam else ('', '')
    bases_txt = ', '.join(f"{nm(card_of(c))} ({n})" for c, n in Counter(d['base'] for d in decks).most_common())
    btitle = f"Base {ASPECT_FR[fa]} {fhp} PV" if fam else nm(B)
    title = f"{ERA} - {Lc['name'].get('fr') or en(Lc['name'])} - " + (f"{ASPECT_COLOR[fa]} {B.get('hp')}" if fam else (B['name'].get('fr') or en(B['name'])))
    sl = deck_slug(decks[0]['leader'], bbase)
    am, top, cw = agg(decks, 'main'); sd = any(d['side'] for d in decks)
    asd = agg(decks, 'side')[0] if sd else {}
    sm = suggest({c: v['pond'] for c, v in am.items()}, 50); ss = suggest({c: v['pond'] for c, v in asd.items()}, 10) if sd else {}
    rows = lambda a, s: [(c, a[c], s.get(c, 0)) for c in a]
    cats = {}
    for c, v, sg in rows(am, sm): cats.setdefault(cat_of(c), []).append((c, v, sg))
    bo = ['Unit - Ground', 'Unit - Space', 'Event', 'Upgrade']; order_c = [k for k in bo if k in cats] + [k for k in cats if k not in bo]
    if sd: cats['Sideboard'] = rows(asd, ss); order_c.append('Sideboard')
    n_by = {k: sum(1 for d in decks if d['source'] == k) for k in {d['source'] for d in decks}}
    jt = dict(id=sl, title=title, btitle=btitle, bases=bases_txt, leader=decks[0]['leader'], base=bbase, n=len(decks), sources=n_by, meta_rank=rank_of.get((lk, bk)),
              main={c: n for c, n in sm.items() if n}, side={c: n for c, n in ss.items() if n},
              cards=[dict(c=c, z='m', avg=round(v['avg'], 2), w=round(v['pond'], 2), best=v['best'] or 0, s=sg, nd=sum(1 for d in decks if d['main'].get(c, 0) > 0)) for c, v, sg in rows(am, sm)] +
                    [dict(c=c, z='s', avg=round(v['avg'], 2), w=round(v['pond'], 2), best=v['best'] or 0, s=sg, nd=sum(1 for d in decks if d['side'].get(c, 0) > 0)) for c, v, sg in rows(asd, ss)])
    jt['ref'] = dict(name=top['name'], author=top.get('author', ''), rank=top.get('rank'), players=top.get('players'), top=top.get('top'), event=top.get('event', ''), url=top.get('url', ''), source=top['source'])
    types.append(jt); oj = official(title, decks[0]['leader'], bbase, jt['main'], jt['side'])
    mm = sum(v['avg'] for v in am.values()); mp = sum(v['pond'] for v in am.values()); mb = sum(v['best'] or 0 for v in am.values())
    def catblock(k):
        its = sorted(cats[k], key=lambda t: (card_of(t[0]).get('cost') or 0, nm(card_of(t[0]))))
        a = sum(v['avg'] for _, v, _ in its); p = sum(v['pond'] for _, v, _ in its); b = sum(v['best'] or 0 for _, v, _ in its); s = sum(g for *_, g in its); r = ''
        for c, v, g in its:
            x = card_of(c); new = x['set'] in NEW_SETS
            r += (f'<tr class="card-row{" zero-suggested" if g == 0 else ""}{" newcard" if new else ""}"><td class="name">{E_(nm(x))}' + (f'<span class="newbadge">NEW {x["set"]}</span>' if new else '') +
                  f'</td><td class="num cost">{x.get("cost") if x.get("cost") is not None else "—"}</td><td class="num">{v["avg"]:.2f}</td><td class="num">{v["pond"]:.2f}</td><td class="num best">{(str(v["best"]) + ".00") if v["best"] else "—"}</td><td class="num suggested">{g}</td></tr>')
        return (f'<section class="category"><h2>{k}</h2><table><thead><tr><th>Carte</th><th>Coût</th><th>Qte moyenne</th><th>Qte ponderee</th><th>Deck de référence</th><th>Qte suggeree</th></tr>'
                f'<tr class="cat-subtotal"><th>Total {k}</th><th></th><th class="num">{a:.1f}</th><th class="num">{p:.1f}</th><th class="num best">{b:.1f}</th><th class="num suggested">{s}</th></tr></thead><tbody>{r}</tbody></table></section>')
    drows = ''.join(f'<tr><td>{E_(SRC.get(d["source"], d["source"]))}</td><td>{E_(d.get("label") or d.get("event") or "")}</td><td>{("<a href=%s>" % d["url"]) if d.get("url") else ""}{E_(d["name"])}{"</a>" if d.get("url") else ""}</td><td>{E_(nm(card_of(d["base"])))}</td><td>{E_(d["date"])}</td><td class="num">{dw(d):.2f}</td></tr>' for d in sorted(decks, key=lambda d: -dw(d)))
    wtxt = ' · '.join(f'{SRC.get(k, k)} {round(v * 100)} %' for k, v in cw.items())
    rk = f'<span class="newbadge" style="margin-left:0;margin-right:8px">Top {jt["meta_rank"]} méta</span>' if jt['meta_rank'] else ''
    pg = f'''<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Team AR Meta Analysis — {E_(title)}</title><link rel="icon" href="alliance_rebelle_logo.jpg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap"><link rel="stylesheet" href="css/chrome.css"><link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/decks.css"></head><body data-page="meta"><a class="skip" href="#contenu">Aller au contenu</a><header id="site-header"></header>
<main id="contenu" class="wrap deckpage">
<div class="back-nav"><a href="index.html">&larr; Accueil</a> &nbsp;·&nbsp; <a href="swu_ranking_meta.html">Méta Icons</a> &nbsp;·&nbsp; <a href="swu_decks_types.html">Tous les decks types</a></div>
<header><h1><span class="icon" style="background-position:-0px -0px" data-ic="{Lc["printings"][0]["code"]}"></span>{rk}Deck idéal — {E_(title)}</h1>
<div class="subtitle">{E_(btitle)} · {len(decks)} deck{"s" if len(decks) > 1 else ""}</div>
<div class="best-info" style="margin-top:6px">Bases jouées dans les decks : {E_(bases_txt)}. Les bases de même aspect et de mêmes PV sont considérées équivalentes ; le deck idéal utilise la plus jouée ({E_(nm(B))}).</div>
<div class="meta">Sources : {E_(wtxt)} · Dernière mise à jour : {fdate(A.date)}</div>
<div class="warning">{CFG["decks_warning"].format(**W)}</div>
<div class="best-info">Colonne « Deck de référence » : {E_(top["name"])} ({E_(SRC.get(top["source"], top["source"]))}), le deck au poids le plus élevé.</div>
<button class="copybtn" id="cp">📋 Copier le deck idéal (JSON officiel)</button> <span id="cpm" class="meta"></span>
<details class="decks"><summary>Voir les {len(decks)} deck(s) utilisé(s) et leur poids</summary><table><thead><tr><th>Source</th><th>Détail</th><th>Deck</th><th>Base</th><th>Date</th><th class="num">Poids</th></tr></thead><tbody>{drows}</tbody></table></details></header>
<section class="global-summary"><h2>Total global</h2><table><thead><tr><th></th><th class="num">Qte moyenne</th><th class="num">Qte ponderee</th><th class="num">Deck de référence</th><th class="num">Qte suggeree</th></tr></thead><tbody>
<tr><td>Maindeck</td><td class="num">{mm:.1f}</td><td class="num">{mp:.1f}</td><td class="num best">{mb:.1f}</td><td class="num suggested">{sum(sm.values())}</td></tr>
<tr><td>Sideboard</td><td class="num">{sum(v["avg"] for v in asd.values()):.1f}</td><td class="num">{sum(v["pond"] for v in asd.values()):.1f}</td><td class="num best">{sum(v["best"] or 0 for v in asd.values()):.1f}</td><td class="num suggested">{sum(ss.values())}</td></tr>
</tbody></table></section>
{''.join(catblock(k) for k in order_c)}
<footer>Qte moyenne = moyenne simple sur les decks (les decks qui n'ont pas la carte comptent 0). Qte pondérée = moyenne pondérée : poids des decks de tournoi = 64 × √(joueurs/{REFP}) × (top+1−rang)/top ; poids de chaque source renormalisés sur les sources présentes. Qte suggérée = pondérée arrondie (0–3) puis ajustée à 50 cartes de maindeck et 10 de sideboard. Coûts et noms : base de cartes officielle.</footer>
</main><script>
var DECK={json.dumps(oj, ensure_ascii=False)};
document.getElementById('cp').onclick=function(){{var t=JSON.stringify(DECK,null,1),m=document.getElementById('cpm');
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){{m.textContent='Copié !'}}).catch(function(){{var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{{document.execCommand('copy');m.textContent='Copié !'}}catch(e){{m.textContent='Copie impossible'}}a.remove()}})}};
</script><div id="site-footer"></div><script src="js/site.js"></script></body></html>'''
    pages.append((sl, pg, jt))
ids = []
for sl, pg, jt in pages: ids += [jt['leader'], jt['base']]
pos, missing = sprites.extend(ids, 'decks.json', 'decks_icons.jpg', OUT + '/img/decks_icons.jpg')
if missing: sys.exit('PLANCHES MANQUANTES (télécharger depuis l\'artefact dans %s/planches/) : %s' % (WORK, ' '.join(missing)))
for sl, pg, jt in pages:
    x, y = pos.get(jt['leader'], [0, 0]); open(f'{OUT}/deck_type_{sl}.html', 'w', encoding='utf-8').write(pg.replace('background-position:-0px -0px', f'background-position:-{x}px -{y}px'))
hrows = ''
for sl, pg, jt in pages:
    x, y = pos.get(jt['leader'], [0, 0]); bx, by = pos.get(jt['base'], [0, 0]); n = jt['n']
    hrows += (f'<a class="row" href="deck_type_{sl}.html"><span class="icon" style="background-position:-{x}px -{y}px"></span><span class="icon" style="background-position:-{bx}px -{by}px;border-radius:8px;margin-left:-4px" title="{E_(nm(card_of(jt["base"])))}"></span>'
              f'<div><div class="t">{(str(jt["meta_rank"]) + ". ") if jt["meta_rank"] else ""}{E_(jt["title"])}</div><div class="s">{E_(jt["btitle"])} · {n} deck{"s" if n > 1 else ""} · {", ".join(f"{v} {SRC.get(k, k)}" for k, v in jt["sources"].items())}</div></div></a>')
hub = f'''<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Team AR Meta Analysis — Decks types</title><link rel="icon" href="alliance_rebelle_logo.jpg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap"><link rel="stylesheet" href="css/chrome.css"><link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/decks.css"></head><body data-page="meta"><a class="skip" href="#contenu">Aller au contenu</a><header id="site-header"></header>
<main id="contenu" class="wrap deckpage hub"><div class="back-nav"><a href="index.html">&larr; Accueil</a> &nbsp;·&nbsp; <a href="swu_ranking_meta.html">Méta Icons</a></div>
<header><h1>Decks types — top {CFG["top_n_leaders"]} de la méta</h1><div class="subtitle">Un deck idéal par couple leader + base du top {CFG["top_n_leaders"]} : moyenne pondérée des decks du top cut des qualifiers officiels {ERA} (Competitive Hub).</div><div class="meta">Dernière mise à jour : {fdate(A.date)}</div></header>{hrows or "<p class='meta'>Aucun deck pour le moment.</p>"}</main><div id="site-footer"></div><script src="js/site.js"></script></body></html>'''
open(OUT + '/swu_decks_types.html', 'w', encoding='utf-8').write(hub)
json.dump(dict(generated=A.date, class_weights=CLASS_W, icons=pos, icon_size=56, types=types), open(OUT + '/decks.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(pages), 'decks types;', len(decks_all), 'decks utilisés')
