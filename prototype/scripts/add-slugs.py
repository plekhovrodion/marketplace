"""ЧПУ кружков: латиница, нижний регистр, дефисы, без id.

Из названия; у одноимённых (сети, филиалы) добавляем улицу и дом: robo-shkola-elektronik-profsoyuznaya-92.
Slug уже выданного кружка не меняется — адреса страниц стабильны между пересборками данных.
Запуск: python3 scripts/add-slugs.py
"""
import collections, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'clubs.json')

TR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
              ['a', 'b', 'v', 'g', 'd', 'e', 'e', 'zh', 'z', 'i', 'y', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'f', 'kh', 'ts', 'ch',
               'sh', 'shch', '', 'y', '', 'e', 'yu', 'ya']))
# служебные слова адреса — в slug не нужны
ADDR_SKIP = {'ul', 'pr', 'prosp', 'pr-t', 'per', 'bul', 'sh', 'pl', 'nab', 'proezd', 'str', 'k', 'korp', 'd', 'pos', 'g', 'moskva', 'vl'}


def slugify(s: str, limit: int = 60) -> str:
    s = ''.join(TR.get(ch, ch) for ch in s.lower())
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    if len(s) > limit:
        s = s[:limit].rsplit('-', 1)[0]
    return s or 'kruzhok'


def addr_part(address: str) -> str:
    words = [w for w in slugify(address, 200).split('-') if w and w not in ADDR_SKIP]
    return '-'.join(words[:4])


clubs = json.load(open(P))
names = collections.Counter(slugify(c['name']) for c in clubs)
used = {c['slug'] for c in clubs if c.get('slug')}
added = 0
for c in clubs:
    if c.get('slug'):
        continue
    base = slugify(c['name'])
    s = base if names[base] == 1 and base not in used else f"{base}-{addr_part(c['address'])}".strip('-')
    n = 2
    cand = s
    while cand in used:  # один и тот же адрес у двух филиалов — нумеруем
        cand = f'{s}-{n}'
        n += 1
    c['slug'] = cand
    used.add(cand)
    added += 1
json.dump(clubs, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print('slug выдан', added, 'всего', len(used))
