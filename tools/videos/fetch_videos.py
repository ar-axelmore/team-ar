#!/usr/bin/env python3
"""Met à jour videos.json avec les dernières vidéos des chaînes YouTube listées dans tools/videos/channels.json.
Utilise les flux RSS publics de YouTube (pas de clé d'API, pas de cookie). Bibliothèque standard uniquement.
Usage : fetch_videos.py [dossier_du_site]
Variable d'environnement YT_BASE (tests) : remplace https://www.youtube.com"""
import datetime, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..'))
BASE = os.environ.get('YT_BASE', 'https://www.youtube.com').rstrip('/')
PER_CHANNEL, TOTAL = 8, 120
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; team-ar-site/1.0)', 'Accept-Language': 'en'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode('utf-8', 'replace')

def resolve_id(ch):
    if ch.get('channel_id'):
        return ch['channel_id']
    page = get(f"{BASE}/{ch['handle'].lstrip('/')}" if ch['handle'].startswith('@') else f"{BASE}/@{ch['handle']}")
    m = re.search(r'/channel/(UC[\w-]{22})', page) or re.search(r'"(?:channelId|externalId)":"(UC[\w-]{22})"', page)
    if not m:
        raise RuntimeError('identifiant de chaîne introuvable')
    return m.group(1)

def fetch_channel(ch):
    cid = resolve_id(ch)
    root = ET.fromstring(get(f'{BASE}/feeds/videos.xml?channel_id={cid}'))
    out = []
    rx = re.compile(ch['titre_contient'], re.I) if ch.get('titre_contient') else None
    for e in root.findall('a:entry', NS):
        if rx and not rx.search(e.findtext('a:title', namespaces=NS) or ''):
            continue
        if len(out) >= PER_CHANNEL:
            break
        vid = e.findtext('yt:videoId', namespaces=NS)
        thumb = e.find('m:group/m:thumbnail', NS)
        out.append({
            'id': vid, 'title': (e.findtext('a:title', namespaces=NS) or '').strip(),
            'channel': ch['name'], 'channel_id': cid, 'lang': ch.get('lang', 'en'),
            'published': e.findtext('a:published', namespaces=NS),
            'thumb': thumb.get('url') if thumb is not None else f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg',
            'url': f'https://www.youtube.com/watch?v={vid}',
        })
    return cid, out

def main():
    cfg = json.load(open(os.path.join(os.path.dirname(__file__), 'channels.json'), encoding='utf-8'))['channels']
    out_path = os.path.join(ROOT, 'videos.json')
    try:
        old = json.load(open(out_path, encoding='utf-8'))
    except Exception:
        old = {'videos': [], 'channels': []}
    videos, channels, failed = [], [], []
    for ch in cfg:
        if not (ch.get('handle') or ch.get('channel_id')):
            print(f"- {ch['name']} : ignorée (ni handle ni channel_id)")
            continue
        try:
            cid, vids = fetch_channel(ch)
            videos += vids
            channels.append({'name': ch['name'], 'lang': ch.get('lang', 'en'), 'url': f'https://www.youtube.com/channel/{cid}'})
            print(f"+ {ch['name']} : {len(vids)} vidéos")
        except Exception as ex:
            failed.append(ch['name'])
            print(f"! {ch['name']} : échec ({ex}) -> on garde les vidéos précédentes")
            rx = re.compile(ch['titre_contient'], re.I) if ch.get('titre_contient') else None
            videos += [v for v in old.get('videos', []) if v.get('channel') == ch['name'] and (not rx or rx.search(v.get('title', '')))]
            for v in videos:
                if v.get('channel') == ch['name']:
                    v.setdefault('lang', ch.get('lang', 'en'))
            channels += [dict(c, lang=ch.get('lang', 'en')) for c in old.get('channels', []) if c.get('name') == ch['name']]
    if not videos and not old.get('videos'):
        print('Aucune vidéo disponible : videos.json inchangé.')
        return
    videos.sort(key=lambda v: v.get('published') or '', reverse=True)
    data = {'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'channels': channels, 'videos': videos[:TOTAL]}
    new_txt = json.dumps(data, ensure_ascii=False, indent=1) + '\n'
    # n'écrit que si le contenu change hors horodatage (évite un commit à chaque exécution)
    try:
        same = {k: v for k, v in old.items() if k != 'updated'} == {k: v for k, v in data.items() if k != 'updated'}
    except Exception:
        same = False
    if same:
        print('Aucun changement.')
    else:
        open(out_path, 'w', encoding='utf-8').write(new_txt)
        print(f'videos.json écrit : {len(data["videos"])} vidéos, {len(channels)} chaînes.')

main()
