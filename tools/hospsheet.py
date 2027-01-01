"""Лист «было → стало» для tools/hospisle.js: python tools/hospsheet.py <папка со снимками>"""
import sys
from PIL import Image, ImageDraw, ImageFont
d = sys.argv[1]; W, H, G, L = 375, 812, 18, 150
def font(n, b=False):
    try: return ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), n)
    except OSError: return ImageFont.load_default()
cols = ['1. Подошли', '2. Входим', '3. Осмотр', '4. Выбор лечения', '5. Лечение крупно', '6. Вышли посреди лечения']
WW = (W*6 + G*5 - G)//2; WH = WW*800//1280
S = Image.new('RGB', (L + 6*(W + G) + G, 150 + 2*(H + G) + 60 + WH + G), '#FFFDF8'); D = ImageDraw.Draw(S); ink = '#3B3A4A'
D.text((G, 18), 'Больница на острове: было → стало (телефон 375×812)', fill=ink, font=font(44, True))
for i, c in enumerate(cols): D.text((L + i*(W + G), 96), c, fill=ink, font=font(28, True))
for r, (k, t) in enumerate([('old', 'БЫЛО'), ('new', 'СТАЛО')]):
    y = 146 + r*(H + G); D.text((G, y + H//2 - 20), t, fill='#D9527E' if r else ink, font=font(36, True))
    for i in range(6): S.paste(Image.open(f'{d}/{k}-{i + 1}.png').convert('RGB').resize((W, H)), (L + i*(W + G), y))
y = 146 + 2*(H + G); D.text((L, y), 'Широкий экран (планшет лёжа, компьютер), 1280×800: слева было, справа стало', fill=ink, font=font(28, True))
for r, k in enumerate(['old', 'new']): S.paste(Image.open(f'{d}/{k}-wide.png').convert('RGB').resize((WW, WH)), (L + r*(WW + G), y + 48))
S.save(f'{d}/sheet.png')
