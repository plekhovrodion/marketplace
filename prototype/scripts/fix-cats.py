"""Правка направлений по названию кружка: когда в названии явно указано направление
(«Робошкола», «Chess», «Фехтование», «регби»), а в данных стоит другое или слишком общее.
Правила проверены вручную по списку расхождений. Запуск: python3 scripts/fix-cats.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'clubs.json')
GROUP = {'futbol': 'sport', 'plavanie': 'sport', 'edinoborstva': 'sport', 'gimnastika': 'sport', 'tennis': 'sport',
         'khokkey': 'sport', 'basketbol-voleybol': 'sport', 'shakhmaty': 'intellektualnoe-razvitie', 'teatr': 'tvorchestvo',
         'robototekhnika': 'programmirovanie', 'muzyka': 'tvorchestvo'}
# корень в названии → направление; только надёжные совпадения
RULES = [
    ('robototekhnika', r'робо(?!т[её]р)|robo'),
    ('shakhmaty', r'шахмат|chess'),
    ('edinoborstva', r'фехтов|fight|файт|единобор|\bmma\b|_mma'),
    ('plavanie', r'бассейн|аква(?!рел)'),
    ('khokkey', r'хоккe?|хоккей|коньки'),
    ('tennis', r'бадминтон|теннис'),
    ('basketbol-voleybol', r'basket|баскетбол|волейбол'),
    ('teatr', r'актер|актёр|театр'),
    ('muzyka', r'мюзикл'),
    ('programmirovanie', r'code|кодинг'),
    ('intellektualnoe-razvitie', r'соробан|абакус|наукоград|дети и наука'),
    ('tvorchestvo', r'изостуди|акварел'),
]
NOT_BALL = r'регби|rugby'  # регби — не баскетбол/волейбол

clubs = json.load(open(P))
changed = []
for c in clubs:
    n = c['name'].lower()
    cats = list(c['cats'])
    if re.search(NOT_BALL, n) and 'basketbol-voleybol' in cats:
        cats = [x for x in cats if x != 'basketbol-voleybol'] or ['sport']
    for cat, pat in RULES:
        if re.search(pat, n) and cat not in cats:
            if cat == 'plavanie' and 'акварел' in n:
                continue
            parent = GROUP.get(cat)
            keep = [x for x in cats if x == parent or x == 'dosug']
            cats = [cat] + ([parent] if parent and parent not in keep else []) + keep
            break
    if cats != c['cats']:
        changed.append((c['name'], c['cats'], cats))
        c['cats'] = cats
json.dump(clubs, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
for n, a, b in changed:
    print(f'{n[:50]}: {",".join(a)} → {",".join(b)}')
print('исправлено', len(changed))
