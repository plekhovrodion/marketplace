"""Моковые данные прототипа.

Берёт реальные кружки Москвы из ../kruzhki-near/data/clubs.json (название, адрес, координаты, контакты, направления, рейтинг и количество отзывов 2ГИС)
и дописывает выдуманные поля: возраст, цену, пробное занятие, фото.
Детали (группы, педагоги, услуги, программа) генерируются в коде по id кружка — см. src/lib/mock.ts.

Фото: scratchpad/photos/out → public/photos (наборы из секции Figma «Кадрирование фото»).
Запуск: python3 scripts/build-data.py <папка с нарезанными фото>
"""
import hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '..', 'kruzhki-near', 'data', 'clubs.json')
PHOTOS_IN = sys.argv[1] if len(sys.argv) > 1 else None

# набор фото (id из Figma) → направление
SETS = {
    '151808652': 'razvitie', '151810680': 'tantsy', '151813183': 'intellektualnoe-razvitie', '151895717': 'plavanie',
    '151966549': 'robototekhnika', '151974430': 'programmirovanie', '152111565': 'programmirovanie',
    '152151095': 'programmirovanie', '152160954': 'tantsy', '152178624': 'khokkey', '152179686': 'futbol',
    '152214980': 'edinoborstva', '152255507': 'gimnastika', '152382271': 'tantsy', '152385044': 'programmirovanie',
    '152429879': 'edinoborstva', '152454671': 'gimnastika', '152474671': 'intellektualnoe-razvitie', '152578303': 'tantsy',
    '152649911': 'tantsy', '152719014': 'teatr', '152787169': 'edinoborstva', '152821636': 'robototekhnika',
    '152829513': 'inostrannye-yazyki', '152962110': 'tvorchestvo', '152979557': 'muzyka', '153093802': 'teatr',
    '153119420': 'muzyka', '153125623': 'robototekhnika', '153126496': 'razvitie', '153166950': 'shakhmaty',
    '153238489': 'gimnastika', '153297476': 'tantsy', '153356105': 'inostrannye-yazyki', '153361697': 'tantsy',
    '153365944': 'inostrannye-yazyki', '153402188': 'inostrannye-yazyki', '153424441': 'razvitie',
    '153564768': 'tantsy', '153570912': 'tantsy',
}
# направлениям без своих фото — похожие наборы
FALLBACK = {
    'sport': ['futbol', 'gimnastika', 'khokkey', 'edinoborstva', 'plavanie'],
    'tennis': ['gimnastika', 'futbol'], 'basketbol-voleybol': ['futbol', 'gimnastika'],
    'dosug': ['razvitie', 'teatr'], 'tvorchestvo': ['tvorchestvo', 'razvitie'],
    'shakhmaty': ['shakhmaty', 'intellektualnoe-razvitie'], 'muzyka': ['muzyka', 'teatr'],
}

# возраст и цена за занятие по направлениям (мок)
AGES = {
    'futbol': (4, 14), 'tantsy': (4, 16), 'tvorchestvo': (4, 14), 'robototekhnika': (6, 14), 'programmirovanie': (7, 17),
    'shakhmaty': (5, 16), 'teatr': (6, 16), 'plavanie': (3, 14), 'edinoborstva': (4, 16), 'muzyka': (4, 17),
    'inostrannye-yazyki': (3, 16), 'gimnastika': (3, 12), 'tennis': (5, 16), 'basketbol-voleybol': (7, 17),
    'khokkey': (4, 14), 'intellektualnoe-razvitie': (4, 12), 'sport': (4, 16), 'razvitie': (2, 8), 'dosug': (3, 12),
}
PRICE = {
    'robototekhnika': (700, 1400), 'programmirovanie': (800, 1600), 'inostrannye-yazyki': (700, 1500),
    'plavanie': (700, 1500), 'tennis': (1200, 2500), 'khokkey': (800, 1600), 'muzyka': (800, 1800),
}

def rnd(*parts):
    h = hashlib.sha1('|'.join(map(str, parts)).encode()).digest()
    return int.from_bytes(h[:6], 'big') / 2 ** 48

def main():
    raw = json.load(open(SRC))
    output = os.path.join(ROOT, 'data', 'clubs.json')
    previous = json.load(open(output)) if os.path.exists(output) else []
    slugs = {c['id']: c['slug'] for c in previous if c.get('slug')}
    clubs = []
    for c in raw:
        if c['city'] != 'moskva' or c['relevance'] != 'A':
            continue
        # общие направления — в конец: главное направление кружка должно быть конкретным
        cats = sorted(c['categories'], key=lambda k: k in ('razvitie', 'sport', 'dosug'))
        if cats == ['dosug']:  # развлекательные центры без занятий
            continue
        name = re.sub(r'\s+', ' ', c['name']).strip()
        if len(name) < 3 or re.search(r'детский сад|ясли|магазин|кафе|ресторан', name, re.I):
            continue
        main = cats[0]
        lo, hi = AGES.get(main, (4, 14))
        r = lambda k: rnd(c['id'], k)
        age_min = lo + int(r('a1') * 3)
        age_max = max(age_min + 3, hi - int(r('a2') * 4))
        plo, phi = PRICE.get(main, (500, 1200))
        price = int((plo + (phi - plo) * r('p')) / 50) * 50
        address = re.sub(r',\s*Москва$', '', c['address'] or '').strip()
        clubs.append({
            'id': c['id'], 'name': name, 'address': address, 'lat': c['lat'], 'lng': c['lng'],
            'cats': cats, 'hours': c.get('hours'), 'phone': (c.get('phones') or [None])[0],
            'site': c.get('website'), 'vk': c.get('vk'), 'tg': c.get('telegram'), 'wa': c.get('whatsapp'),
            'ageMin': age_min, 'ageMax': min(age_max, 17), 'price': price,
            'trial': True,  # пробное бесплатно у всех
            'rating': c.get('rating'), 'reviews': c.get('reviews'),
            'online': r('o') < 0.08,
        })
        if c['id'] in slugs:
            clubs[-1]['slug'] = slugs[c['id']]

    # фото: наборы по направлениям
    photos_dir = os.path.join(ROOT, 'public', 'photos')
    sets = {}
    if PHOTOS_IN:
        os.makedirs(photos_dir, exist_ok=True)
        for f in sorted(os.listdir(PHOTOS_IN)):
            if not f.endswith('.jpg'):
                continue
            sid = f.split('_')[0]
            if sid not in SETS:
                continue
            shutil.copy(os.path.join(PHOTOS_IN, f), os.path.join(photos_dir, f))
            sets.setdefault(sid, []).append(f)
        for sid in sets:  # главное фото первым
            sets[sid].sort(key=lambda f: (0 if '_m' in f else 1, int(re.search(r'_[mt](\d+)', f).group(1)), f))
        json.dump(sets, open(os.path.join(ROOT, 'data', 'photo-sets.json'), 'w'), ensure_ascii=False)
    else:
        sets = json.load(open(os.path.join(ROOT, 'data', 'photo-sets.json')))

    by_cat = {}
    for sid, cat in SETS.items():
        if sid in sets:
            by_cat.setdefault(cat, []).append(sid)
    for c in clubs:
        pool = []
        for cat in c['cats']:
            pool += by_cat.get(cat, [])
            for fb in FALLBACK.get(cat, []):
                pool += by_cat.get(fb, [])
        pool = sorted(set(pool)) or sorted(sets)
        c['photoSet'] = pool[int(rnd(c['id'], 'ph') * len(pool))]

    json.dump(clubs, open(output, 'w'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter
    print(len(clubs), 'кружков;', Counter(c['cats'][0] for c in clubs).most_common())

main()
