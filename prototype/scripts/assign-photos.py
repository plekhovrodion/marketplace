"""Раздаёт фото кружкам так, чтобы соседи на карте не повторялись.

Пул направления = фото из наборов Figma этого направления + фото со стоков (data/stock-photos.json).
Главное фото (оно же метка на карте) выбираем жадно: то, что реже всего встречается в радиусе ~2 км.
Остальные 3–4 фото галереи — из того же пула, без повторов внутри кружка.
Результат — поле photos в data/clubs.json. Запуск: python3 scripts/assign-photos.py
"""
import hashlib, json, os
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLUBS = os.path.join(ROOT, 'data', 'clubs.json')
clubs = json.load(open(CLUBS))
sets = json.load(open(os.path.join(ROOT, 'data', 'photo-sets.json')))
stock = json.load(open(os.path.join(ROOT, 'data', 'stock-photos.json')))

# направление набора Figma — по тем кружкам, которым он был выдан раньше
set_cat = {}
for c in clubs:
    set_cat.setdefault(c['photoSet'], Counter())[c['cats'][0]] += 1
pool = defaultdict(list)
for sid, files in sets.items():
    if sid in set_cat:
        pool[set_cat[sid].most_common(1)[0][0]].extend(files)
for cat, items in stock.items():
    pool[cat].extend(x['file'] for x in items)

# направлениям с маленьким пулом добавляем похожие
SIMILAR = {
    'sport': ['futbol', 'gimnastika', 'basketbol-voleybol', 'tennis'], 'tennis': ['sport'], 'basketbol-voleybol': ['sport'],
    'khokkey': ['sport'], 'futbol': ['sport'], 'plavanie': ['sport'], 'shakhmaty': ['intellektualnoe-razvitie'],
    'teatr': ['tantsy', 'muzyka'], 'robototekhnika': ['programmirovanie'], 'dosug': ['razvitie', 'tvorchestvo'],
}
def pool_of(cat):
    own = list(dict.fromkeys(pool.get(cat, [])))
    if len(own) >= 30:
        return own
    for s in SIMILAR.get(cat, ['razvitie']):
        own += [p for p in pool.get(s, []) if p not in own]
    return own or list(dict.fromkeys(pool['razvitie']))

rnd = lambda *k: int(hashlib.md5('|'.join(map(str, k)).encode()).hexdigest()[:8], 16)

CELL = 0.02  # ~2 км по широте
grid = defaultdict(Counter)  # клетка → сколько раз какое фото уже главное
used = Counter()
order = sorted(clubs, key=lambda c: rnd(c['id'], 'order'))
for c in order:
    p = pool_of(c['cats'][0])
    gx, gy = int(c['lat'] / CELL), int(c['lng'] / CELL)
    near = Counter()
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            near.update(grid[(gx + dx, gy + dy)])
    main = min(p, key=lambda f: (near[f], used[f], rnd(c['id'], f)))
    grid[(gx, gy)][main] += 1
    used[main] += 1
    rest = sorted((f for f in p if f != main), key=lambda f: rnd(c['id'], 'g', f))
    n = 3 + rnd(c['id'], 'n') % 3  # 4–6 фото в галерее
    c['photos'] = [main] + rest[: n - 1]

json.dump(clubs, open(CLUBS, 'w'), ensure_ascii=False, separators=(',', ':'))
mains = Counter(c['photos'][0] for c in clubs)
print('кружков', len(clubs), 'разных главных фото', len(mains), 'максимум повторов одного', mains.most_common(1)[0][1])
for cat in sorted(pool, key=lambda k: -len(pool[k])):
    print(f'  {cat}: {len(pool_of(cat))} фото')
