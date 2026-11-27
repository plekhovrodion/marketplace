"""Собирает data/clubs*.json из kruzhki_xlsx/<город>.xlsx (лист «Обзвон»).
Запуск: python3 tools/make_data.py            — все города
        python3 tools/make_data.py spb        — один город (по коду)
Нужны pandas и openpyxl."""
import pandas as pd, re, json, os, sys
HERE=os.path.dirname(os.path.abspath(__file__))
XLSX=os.path.join(HERE,'..','..','kruzhki_xlsx')
# код: (название, файл, куда писать)
CITIES={
 'moscow':('Москва','Москва.xlsx','clubs.json'),
 'spb':('Санкт-Петербург','Санкт-Петербург.xlsx','clubs-spb.json'),
 'nnov':('Нижний Новгород','Нижний Новгород.xlsx','clubs-nnov.json'),
 'ekb':('Екатеринбург','Екатеринбург.xlsx','clubs-ekb.json'),
 'krasnodar':('Краснодар','Краснодар.xlsx','clubs-krasnodar.json'),
 'rostov':('Ростов-на-Дону','Ростов-на-Дону.xlsx','clubs-rostov.json'),
 'saratov':('Саратов','Саратов.xlsx','clubs-saratov.json'),
 'kazan':('Казань','Казань.xlsx','clubs-kazan.json'),
 'novosibirsk':('Новосибирск','Новосибирск.xlsx','clubs-novosibirsk.json'),
 'voronezh':('Воронеж','Воронеж.xlsx','clubs-voronezh.json'),
 'ufa':('Уфа','Уфа.xlsx','clubs-ufa.json'),
}
def build(SRC,OUT):
    d=pd.read_excel(SRC,sheet_name='Обзвон',dtype=str).fillna('')
    for c in ['Отзывов','Точек сети в городе']: d[c]=pd.to_numeric(d[c],errors='coerce').fillna(0).astype(int)
    d['Рейтинг']=pd.to_numeric(d['Рейтинг'],errors='coerce')
    bad=re.compile(r'(^|[\s,])(example|test|name|mail|email|your|user|info@info)[\w.+-]*@|@(example|email|mail|domain|test)\.(com|ru)\b',re.I)
    clean=lambda s:', '.join(e for e in [x.strip() for x in s.split(',')] if e and not bad.search(e))
    d['Все email']=d['Все email'].apply(clean)
    shop=re.compile(r'магазин|торговый|\bТЦ\b|\bТРЦ\b|универмаг|банкет|ресторан|кафе\b|гостиниц|отель|хостел|санатори|больниц|поликлиник|аптек|ломбард|салон|супермаркет|гипермаркет|бар\b|караоке|пансионат|музей|библиотек|культурный центр|дворец|парк культуры|зоопарк|цирк|кинотеатр',re.I)
    d=d[~d['Название'].str.contains(shop)].copy()
    d['chain']=d['Точек сети в городе']>=3
    d['_rev']=d['Отзывов'].clip(upper=100)
    d['_ph']=(d['Телефоны']!='')
    d['_a']=d['Релевантность'].str.startswith('A')
    single=d[~d['chain']].sort_values(['_rev','Рейтинг'],ascending=[False,False])
    wave=single[single['_ph']&single['_a']].head(1000)
    rest=single[single['_ph']&~single.index.isin(wave.index)]
    nophone=single[~single['_ph']]
    chains=d[d['chain']].sort_values(['Точек сети в городе','_rev'],ascending=[False,False])
    order=pd.concat([wave,rest,nophone,chains])
    wave_ids=set(wave['ID 2ГИС'])
    first=lambda s:(s or '').split(', ')[0].strip()
    def num(x):
        try:
            v=float(x)
            return None if v!=v else round(v,6)
        except: return None
    out=[]
    for i,(_,r) in enumerate(order.iterrows()):
        out.append({'id':r['ID 2ГИС'],'pr':i+1,'n':r['Название'],'cat':r['Категории'],'rel':r['Релевантность'][:1],
          'rub':r['Рубрики 2ГИС'],'adr':r['Адрес'],'lat':num(r['Широта']),'lon':num(r['Долгота']),
          'ph':[p.strip() for p in r['Телефоны'].split(',') if p.strip()],
          'em':[e.strip() for e in r['Все email'].split(',') if e.strip()][:4],
          'site':first(r['Сайт']),'vk':first(r['ВКонтакте']),'tg':first(r['Telegram']),'wa':r['WhatsApp'],
          'hrs':r['Время работы'],'rt':num(r['Рейтинг']),'rv':int(r['Отзывов']),
          'ch':int(r['Точек сети в городе']) if r['Точек сети в городе']>=3 else 1,'w':1 if r['ID 2ГИС'] in wave_ids else 0})
    os.makedirs(os.path.dirname(OUT),exist_ok=True)
    with open(OUT,'w',encoding='utf-8') as f:
        f.write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in out)+'\n]\n')
    print(len(out),'записей;',len(wave_ids),'в первой волне;',os.path.getsize(OUT)//1024,'КБ')

if __name__=='__main__':
    for code in (sys.argv[1:] or list(CITIES)):
        name,f,out=CITIES[code]
        print(name,end=': ')
        build(os.path.join(XLSX,f),os.path.join(HERE,'..','data',out))
