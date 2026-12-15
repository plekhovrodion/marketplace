"""Уточнить направления по московской выгрузке. Запуск: python3 scripts/fix-cats.py Москва.csv"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import unquote

DATA = Path(__file__).resolve().parents[1] / 'data'
DIRECTIONS = json.loads((DATA / 'directions.json').read_text())
PARENTS = {item['slug']: item['parent'] for item in DIRECTIONS}
RUBRICS = {
    'Балетные школы': 'balet', 'Логопеды': 'logoped', 'Дефектологи': 'defektolog',
    'Репетиторы': 'repetitor', 'Детские лагеря': 'lager', 'Хоры': 'khor',
    'Бассейны': 'plavanie', 'Школы плавания': 'plavanie', 'Батутные центры': 'batut',
    'Гончарные мастерские': 'keramika', 'Киношколы': 'kino', 'Фотошколы': 'foto',
    'Йога': 'yoga', 'Фитнес-клубы': 'fitnes', 'Клубы виртуальной реальности': 'vr',
    'Театральное образование': 'teatr', 'Школы танцев': 'tantsy',
    'Музыкальные школы': 'muzyka', 'Языковые курсы': 'inostrannye-yazyki',
    'Шахматные клубы': 'shakhmaty', 'Художественные мастерские': 'tvorchestvo',
    'Спортклубы': 'sport', 'Спортивные школы': 'sport', 'Школы искусств': 'tvorchestvo',
    'Робототехника': 'robototekhnika', 'Культурные центры': 'kultura',
    'Дома культуры': 'kultura', 'Детские праздники': 'prazdniki',
    'Агентства моделей': 'modeling', 'Психологи': 'psychology', 'Компьютерные курсы': 'programmirovanie',
}
PATTERNS = {
    'bilyard': r'бильярд',
    'parus': r'парусн|яхтинг',
    'ofp': r'\bофп\b|общей физической подготов',
    'sport-turizm': r'спортивн\w+ туризм',
    'legkaya-atletika': r'легк\w+ атлетик',
    'modeling': r'моделинг|школ\w+ модел[еи]|модельн\w+ школ|ama models',
    'engineering': r'инженерн\w+ творчеств|эра инженеров|инжинириум',
    'drony': r'школ\w+ дронов|беспилотник',
    'neuro': r'нейропсихолог',
    'psychology': r'детский психолог|детск\w+ психологи',
    'prazdniki': r'детск\w+ праздник',
    'kultura': r'культурн\w+ центр|дом культуры|дворец культуры',
    'boks': r'(?<!кик)(?<!тайский )(?<!тайского )\bбокс(?:а|у|ом|ер\w*)?\b|\bboxing\b|hardkidboxing|yunboxing|boxclub|boxingbutovo|shkola-boksa',
    'thai-boxing': r'тайск\w+ бокс|муай|muaythai',
    'kikboksing': r'кик[\s-]?бокс|kickboxing',
    'aikido': r'айкидо|aikido',
    'karate': r'карат[еэ]|киокушин|kyokushin|karate',
    'dzyudo': r'дзюдо|judo',
    'sambo': r'самбо|sambo',
    'tkhekvondo': r'т[хаэе]+квон|taekwondo|taekwon|tkdclub',
    'borba': r'вольн\w* борьб|греко-римск|спортивн\w+ борьб|wrestling',
    'ushu': r'ушу\b|wushu',
    'kudo': r'кудо|kudo',
    'mma': r'(?:^|[^а-яa-z])(?:mma|мма)\b|смешанн\w+ единобор',
    'rukopashnyy-boy': r'рукопашн',
    'jiu-jitsu': r'джиу|jiu.?jitsu|\bbjj\b',
    'fekhtovanie': r'фехтов|fencing',
    'basketbol': r'баскет|basket',
    'voleybol': r'волейбол|volley',
    'figurnoe-katanie': r'фигурн\w+ катан(?!\w* на роликах)|фигурист|figureskating',
    'konki': r'веселые коньки',
    'roliki': r'роллер|на роликах|роликов\w+ спорт',
    'nastolnyy-tennis': r'настольн\w+ теннис|pingpong',
    'badminton': r'бадминтон|badminton',
    'padel': r'падел|\bpadel',
    'skvosh': r'сквош|squash',
    'regbi': r'регби|rugby',
    'golf': r'гольф|\bgolf',
    'konnyy-sport': r'конно.?спортив|верхов\w+ езд|конн\w+ клуб|иппотерап',
    'velosport': r'велоспорт|велошкол|kidsvelo|велосипед',
    'skate': r'скейт|skateboard',
    'batut': r'батут',
    'akrobatika': r'акробат|acrobat',
    'stretching': r'стретчинг|растяжк|stretching',
    'cheer': r'ч[еи]рлид|cheer',
    'skalolazanie': r'скалолаз|скалодром|скалалэнд',
    'yoga': r'йога|\byoga',
    'fitnes': r'(?<!нейро)фитнес|fitness',
    'lyzhi': r'лыжн|лыжи',
    'parkour': r'паркур|parkour',
    'risovanie': r'рисован|рисуем|живопис|изостуди|изо-студи|акварел|рисунк|художественн\w+ школ|школ\w+ рис',
    'keramika': r'керамик|гончарн|pottery',
    'lepka': r'лепк|скульптур|пластилин',
    'shityo': r'шить[ея]|кройки|швейн',
    'foto': r'фотошкол|школ\w+ фотограф',
    'kino': r'киношкол|кинематограф|киностуди',
    'balet': r'балет|ballet',
    'hip-hop': r'хип.?хоп|hip.?hop',
    'breyk': r'брейк|breakdance',
    'balnye-tantsy': r'бальн\w+ танц',
    'vokal': r'вокал|vocal|школ\w+ пения',
    'khor': r'хоровая|хорового|\bхор\b',
    'gitara': r'гитар|guitar',
    'piano': r'фортепиан|пианино|piano',
    'barabany': r'барабан|drums',
    'skripka': r'скрипк|violin',
    'angliyskiy': r'английск|english|инглиш|englis[h]?school|англичанк|англоман',
    'kitayskiy': r'китайск\w+ язык|китайск\w+ школ|китайский\b|chinese|кита[йи]ка',
    'nemetskiy': r'немецк\w+ язык|немецкий\b|deutsch',
    'frantsuzskiy': r'французск\w+ язык|французский\b|french',
    'ispanskiy': r'испанск\w+ язык|испанский\b|spanish',
    'matematika': r'математик|маткласс|матшкол|mathschool|маткруж',
    'mentalnaya-arifmetika': r'ментальн\w+ арифметик|абакус|соробан|soroban',
    'skorochtenie': r'скорочтен|skorochten',
    'shashki': r'шашечн|шашки\b',
    'logoped': r'логопед|logoped|logopedist',
    'defektolog': r'дефектолог',
    'podgotovka': r'подготовк\w* к школе|подготовк\w* детей к школе',
    'rannee-razvitie': r'ранн\w+ развити',
    'montessori': r'монтессори|montessori',
    'repetitor': r'репетитор',
    'lager': r'детск\w+ лагер|городск\w+ лагер',
    'vr': r'виртуальн\w+ реальност',
    'python': r'python|пайтон',
    'scratch': r'scratch|скр[еэ]тч',
    'gamedev': r'разработк\w+ игр|создани\w+ игр|геймдизайн',
    'futbol': r'футбол|футзал|football|footbik|soccer|футболика|футболкласс|футболят',
    'khokkey': r'хокке|hockey',
    'gimnastika': r'гимнаст|gymnast',
    'plavanie': r'плавани|бассейн|swim|акваклуб|sharkpool|я плыву',
    'edinoborstva': r'единобор|бойцовск|боевых искусств|fight|файт',
    'shakhmaty': r'шахмат|chess',
    'robototekhnika': r'робототех|робошкол|робоклуб|роббо клуб|robotic',
    'programmirovanie': r'программирован|кодинг|coding|кодкласс|алгоритмика|kiberone',
    'tantsy': r'танц|хореограф|dance',
    'teatr': r'театрал|актерск',
    'muzyka': r'музыкальн|музыки|music school',
}
RULES = {slug: re.compile(pattern) for slug, pattern in PATTERNS.items()}
SPORT = {'futbol', 'plavanie', 'edinoborstva', 'khokkey', 'tennis', 'gimnastika'}
# Учитываем только характерные слова в ссылках. Не используем адрес, рекламные параметры и моковые услуги.
LINKS = re.compile(r'boxing\w*|boxclub|shkola-boksa|aikido|karate|kyokushin|taekwon\w*|sambo|judo|fencing|football|soccer|hockey|chess|swim|ballet|english|montessori|gymnastics|basket|volley|logoped|dance|robotics')

NETWORKS = {
    'спартак юниор': 'futbol',  # fsspartak.com
    'i like ice': 'figurnoe-katanie',  # ilikeice.ru
    'gymbalance': 'gimnastika',  # gymbalance.ru
    'gymkids': 'gimnastika',  # gymkids.ru
    'iq007': 'skorochtenie', 'iq 007': 'skorochtenie',  # iq007.ru
    'бэби-клуб': 'rannee-razvitie',  # baby-club.ru
    'городские каникулы': 'lager',  # towncamp.ru
}

def classify(c, row):
    name = c['name'].lower().replace('ё', 'е')
    links = ' '.join(unquote(c.get(k) or '').split('?')[0].lower() for k in ('site','vk','tg'))
    rubrics = row['Подрубрика'].split(', ')
    # Профиль сети по названию. Частные программы разных филиалов не переносим.
    found = [s for s, rule in RULES.items() if rule.search(name)]
    if name in NETWORKS:
        found.insert(0, NETWORKS[name])
    for word in ([] if found and found != ['edinoborstva'] else LINKS.findall(links)):
        for slug, rule in RULES.items():
            if rule.search(word) and slug not in found:
                if slug in ('boks','karate','sambo','dzyudo','aikido') and any(PARENTS.get(x)=='edinoborstva' for x in found):
                    continue
                found.append(slug)
    rub = [RUBRICS[x] for x in rubrics if x in RUBRICS]
    old = [s for s in c['cats'] if s not in PARENTS]
    remove = {'basketbol-voleybol'}
    tags = set(found + rub)
    if tags & {'figurnoe-katanie','konki','roliki'}:
        remove.add('khokkey')
    if tags & {'badminton','skvosh','padel','nastolnyy-tennis'}:
        remove.add('tennis')
    if tags & {'batut','akrobatika','cheer','parkour'} and 'gimnastika' not in found:
        remove.add('gimnastika')
    if 'fekhtovanie' in tags and 'edinoborstva' not in found:
        remove.add('edinoborstva')
    if 'shashki' in tags and 'shakhmaty' not in found:
        remove.add('shakhmaty')
    if 'бокс' in name and 'тайск' in name:
        remove.add('boks')
    if c['name'] == 'Start' and 'boks' in found:
        remove.add('tvorchestvo')
    if 'figurnoe-katanie' in tags and 'tvorchestvo' not in rub:
        remove.add('tvorchestvo')
    primary = [s for s in found if s in PARENTS] + found
    if not primary and (c['cats'][0] in rub and c['cats'][0] in PARENTS or not old or old[0] in ('razvitie','sport','intellektualnoe-razvitie','dosug','tvorchestvo','gimnastika')):
        primary = [s for s in rub if s in PARENTS or s in ('plavanie','teatr','shakhmaty')]
    cats = list(dict.fromkeys(s for s in primary + old + rub if s not in remove))
    for slug in list(cats):
        parent = PARENTS.get(slug)
        if parent and parent not in cats:
            cats.append(parent)
    if SPORT.intersection(cats) and 'sport' not in cats:
        cats.append('sport')
    # После основного направления выводим конкретные занятия, затем общие разделы.
    return cats[:1] + sorted(cats[1:], key=lambda s: s not in PARENTS) or ['sport']

if __name__ == '__main__':
    clubs = json.loads((DATA / 'clubs.json').read_text())
    with open(sys.argv[1], encoding='utf-8-sig') as source:
        rows = {r['ID']: r for r in csv.DictReader(source)}
    changes = 0
    for club in clubs:
        row = rows[club['id']]
        cats = classify(club, row)
        changes += cats != club['cats']
        club['cats'] = cats
    print(len(clubs), 'проверено,', changes, 'изменено')
    print(Counter(x for c in clubs for x in c['cats']))
    (DATA / 'clubs.json').write_text(json.dumps(clubs, ensure_ascii=False, separators=(',', ':')))
