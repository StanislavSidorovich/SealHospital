"""Лист «было → стало» для tools/hospisle.js: python tools/hospsheet.py <папка со снимками>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
d = sys.argv[1]; W, H, G, L = 375, 812, 18, 150
def font(n, b=False):
    try: return ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), n)
    except OSError: return ImageFont.load_default()
cols = ['1. Подошли', '2. Входим', '3. Осмотр', '4. Выбор лечения', '5. Лечение крупно', '6. Вышли посреди лечения']
WW = (W*6 + G*5 - G)//2; WH = WW*800//1280
rows = [('old', 'БЫЛО')] + ([('prev', '1 ЯНВАРЯ')] if os.path.exists(f'{d}/prev-1.png') else []) + [('new', 'СТАЛО')]   # prev-*.png — снимки прошлой версии прототипа, если их отложили
SW, SH = 360, 640; full = L + 6*(W + G) + G; VW = (full - L - G - 3*(SW + G)); VH = VW*800//1280
S = Image.new('RGB', (full, 150 + len(rows)*(H + G) + 60 + WH + G + 60 + max(SH, VH) + G), '#FFFDF8'); D = ImageDraw.Draw(S); ink = '#3B3A4A'
D.text((G, 18), 'Больница на острове: было → стало (телефон 375×812)', fill=ink, font=font(44, True))
for i, c in enumerate(cols): D.text((L + i*(W + G), 96), c, fill=ink, font=font(28, True))
for r, (k, t) in enumerate(rows):
    y = 146 + r*(H + G); D.text((G, y + H//2 - 20), t, fill='#D9527E' if k == 'new' else ink, font=font(36 if k != 'prev' else 24, True))
    for i in range(6): S.paste(Image.open(f'{d}/{k}-{i + 1}.png').convert('RGB').resize((W, H)), (L + i*(W + G), y))
y = 146 + len(rows)*(H + G); D.text((L, y), 'Широкий экран (планшет лёжа, компьютер), 1280×800: слева было, справа стало', fill=ink, font=font(28, True))
for r, k in enumerate(['old', 'new']): S.paste(Image.open(f'{d}/{k}-wide.png').convert('RGB').resize((WW, WH)), (L + r*(WW + G), y + 48))
if os.path.exists(f'{d}/view-360-1.png') and os.path.exists(f'{d}/view-1280-1.png'):   # снимки сценария view
    y += 48 + WH + G; D.text((L, y), 'Стало: маленький телефон 360×640 (подошли, выбор лечения, вышли) и подход на широком экране', fill=ink, font=font(28, True))
    for i, n in enumerate([1, 3, 4]): S.paste(Image.open(f'{d}/view-360-{n}.png').convert('RGB'), (L + i*(SW + G), y + 48))
    S.paste(Image.open(f'{d}/view-1280-1.png').convert('RGB').resize((VW, VH)), (L + 3*(SW + G), y + 48))
S.save(f'{d}/sheet.png')
