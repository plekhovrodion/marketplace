"""Сетка фото направления с номерами — для ручного отбора.

python3 scripts/stock-sheet.py <направление> <куда.jpg>      — нарисовать сетку
python3 scripts/stock-sheet.py <направление> --drop 3,7,12    — удалить фото с этими номерами
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIST = os.path.join(ROOT, 'data', 'stock-photos.json')
PHOTOS = os.path.join(ROOT, 'public', 'photos')
cat = sys.argv[1]
done = json.load(open(LIST))
items = done.get(cat, [])
num = lambda x: int(os.path.basename(x['file']).split('.')[0])

if sys.argv[2] == '--drop':
    drop = {int(n) for n in sys.argv[3].split(',') if n.strip()}
    keep = []
    for x in items:
        if num(x) in drop:
            p = os.path.join(PHOTOS, x['file'])
            if os.path.exists(p):
                os.remove(p)
        else:
            keep.append(x)
    done[cat] = keep
    json.dump(done, open(LIST, 'w'), ensure_ascii=False, indent=1)
    print(cat, 'осталось', len(keep))
    sys.exit()

W, H, cols = 260, 174, 8
rows = (len(items) + cols - 1) // cols
sheet = Image.new('RGB', (W * cols, H * rows), 'white')
d = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
except OSError:
    font = ImageFont.load_default()
for i, x in enumerate(items):
    im = Image.open(os.path.join(PHOTOS, x['file'])).convert('RGB')
    im.thumbnail((W - 4, H - 4))
    ox, oy = (i % cols) * W, (i // cols) * H
    sheet.paste(im, (ox + 2, oy + 2))
    d.rectangle([ox + 2, oy + 2, ox + 46, oy + 32], fill='black')
    d.text((ox + 6, oy + 3), str(num(x)), fill='yellow', font=font)
sheet.save(sys.argv[2], quality=78)
print(len(items))
