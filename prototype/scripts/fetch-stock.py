"""Фото со свободных источников через Openverse: CC0 и общественное достояние (подпись автора не нужна).

Источники — только фотографии: StockSnap, WordPress Photos, Flickr, Wikimedia Commons, Rawpixel.
Качаем кандидатов с запасом в public/photos/stock/<направление>/, затем отбираем вручную
(scripts/stock-sheet.py рисует сетки с номерами, неподходящие удаляем из data/stock-photos.json и с диска).
Запуск: python3 scripts/fetch-stock.py [сколько кандидатов на направление]
"""
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'photos', 'stock')
LIST = os.path.join(ROOT, 'data', 'stock-photos.json')
PER = int(sys.argv[1]) if len(sys.argv) > 1 else 60
UA = {'User-Agent': 'kruzhki-prototype/0.1 (design prototype)'}
SOURCES = 'stocksnap,wordpress,flickr,wikimedia,rawpixel'

QUERIES = {
    'razvitie': ['kids classroom', 'preschool children', 'kindergarten children', 'children playing toys', 'kids drawing', 'child building blocks', 'children learning', 'kids playroom'],
    'sport': ['kids sports', 'children running race', 'kids gym', 'children athletics', 'youth sport'],
    'tvorchestvo': ['children painting', 'kids crafts', 'child drawing', 'kids art class', 'children clay'],
    'inostrannye-yazyki': ['kids english class', 'children classroom', 'kids reading books', 'children school lesson'],
    'tantsy': ['children dance', 'kids ballet', 'girls dancing', 'youth dance'],
    'intellektualnoe-razvitie': ['kids puzzle', 'children science', 'kids math', 'children library', 'kids board game'],
    'programmirovanie': ['kids coding', 'children computer', 'kids laptop', 'students computer class'],
    'muzyka': ['child piano', 'kids music', 'child violin', 'kids guitar', 'children choir', 'children drums'],
    'edinoborstva': ['kids karate', 'children judo', 'youth taekwondo', 'kids martial arts', 'youth boxing'],
    'gimnastika': ['children gymnastics', 'kids acrobatics', 'girl gymnast', 'youth gymnastics'],
    'futbol': ['kids soccer', 'children football', 'youth soccer'],
    'shakhmaty': ['children chess', 'kids chess', 'chess tournament', 'chess board'],
    'robototekhnika': ['kids robotics', 'children robot', 'lego robot', 'robotics competition'],
    'plavanie': ['kids swimming', 'children swimming pool', 'youth swimming'],
    'teatr': ['children theater', 'kids stage play', 'school play', 'youth theater'],
    'khokkey': ['kids ice hockey', 'youth hockey', 'children ice skating'],
    'tennis': ['kids tennis', 'youth tennis', 'child tennis'],
    'basketbol-voleybol': ['kids basketball', 'youth volleyball', 'children basketball', 'youth basketball'],
}
# признаки архивных и нерелевантных кадров по названию
BAD = re.compile(r'\b(18\d\d|19[0-6]\d|vintage|antique|museum|portrait of|engraving|postcard|map|church|army|military|soldier|president|minister|senator|governor|mayor|prince|queen|king)\b', re.I)

def api(q, page):
    url = 'https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({
        'q': q, 'license': 'cc0,pdm', 'source': SOURCES, 'category': 'photograph', 'page_size': 20, 'page': page, 'mature': 'false',
    })
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return json.load(r).get('results', [])
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(30 * (attempt + 1))
                continue
            return []
        except Exception:
            time.sleep(3)
    return []

def download(item, path):
    for url in (f"https://api.openverse.org/v1/images/{item['id']}/thumb/", item.get('thumbnail'), item['url']):
        if not url:
            continue
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                data = r.read()
            if len(data) < 8000:
                continue
            tmp = path + '.src'
            open(tmp, 'wb').write(data)
            ok = subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '72', '--resampleWidth', '640', tmp, '--out', path],
                                capture_output=True).returncode == 0
            os.remove(tmp)
            if ok and os.path.getsize(path) > 8000:
                return True
        except Exception:
            pass
    return False

def key(t):
    return re.sub(r'[\d_\s\-.]+', ' ', (t or '').lower())[:24]

def main():
    done = json.load(open(LIST)) if os.path.exists(LIST) else {}
    taken = {x['id'] for items in done.values() for x in items}
    for cat, qs in QUERIES.items():
        need = PER * 2 if cat == 'razvitie' else PER
        have = done.setdefault(cat, [])
        series = {}
        for x in have:
            series[key(x['title'])] = series.get(key(x['title']), 0) + 1
        os.makedirs(os.path.join(OUT, cat), exist_ok=True)
        n = len(have)
        for page in (1, 2, 3):
            for q in qs:
                if len(have) >= need:
                    break
                batch = []
                for it in api(q, page):
                    if len(have) + len(batch) >= need:
                        break
                    w, h = it.get('width') or 0, it.get('height') or 0
                    if it['id'] in taken or w < 640 or not h or not 1.1 <= w / h <= 2.0 or BAD.search(it.get('title') or ''):
                        continue
                    k = key(it.get('title'))
                    if series.get(k, 0) >= 2:  # серии почти одинаковых кадров — не больше двух
                        continue
                    taken.add(it['id'])
                    series[k] = series.get(k, 0) + 1
                    n += 1
                    batch.append((it, f"{n:03d}.jpg"))
                with ThreadPoolExecutor(8) as ex:
                    oks = list(ex.map(lambda b: download(b[0], os.path.join(OUT, cat, b[1])), batch))
                for (it, name), ok in zip(batch, oks):
                    if ok:
                        have.append({'file': f'stock/{cat}/{name}', 'id': it['id'], 'title': it.get('title') or '', 'source': it.get('source'),
                                     'license': it.get('license'), 'page': it.get('foreign_landing_url')})
                time.sleep(1.2)
            if len(have) >= need:
                break
        print(cat, len(have), flush=True)
        json.dump(done, open(LIST, 'w'), ensure_ascii=False, indent=1)

main()
