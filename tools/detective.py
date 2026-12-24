"""Realistik detektiv rasmlarini o'yinga tayyorlash (SVU).

Ishlatish:  python3 -I tools/detective.py <rasm> <id> [pet]
 - fonni olib tashlaydi (rembg, isnet-general-use),
 - qahramonni bir xil o'lchamga keltiradi: 600x800 kanvas, bo'yi 92%, oyog'i pastda, o'rtada,
 - public/app/img/det/<id>.webp va <id>-head.webp (yuz, 160x160) yozadi.
 'pet' bo'lsa — hamroh: 400x400 kanvas, pastga tekislangan, bosh rasmsiz.
"""
import sys
import numpy as np
from PIL import Image
from rembg import remove, new_session

src, name = sys.argv[1], sys.argv[2]
pet = len(sys.argv) > 3 and sys.argv[3] == 'pet'
out_dir = 'public/app/img/det'

im = Image.open(src).convert('RGB')
cut = remove(im, session=new_session('isnet-general-use'))
arr = np.array(cut)
arr[:, :, 3] = np.where(arr[:, :, 3] < 16, 0, arr[:, :, 3])
cut = Image.fromarray(arr)
box = cut.getbbox()
fig = cut.crop(box)

W, H = (400, 400) if pet else (600, 800)
fill = 0.9 if pet else 0.92
scale = min(H * fill / fig.height, W * 0.96 / fig.width)
fig = fig.resize((round(fig.width * scale), round(fig.height * scale)), Image.LANCZOS)
canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
canvas.alpha_composite(fig, ((W - fig.width) // 2, H - fig.height - round(H * 0.02)))
canvas.save(f'{out_dir}/{name}.webp', 'WEBP', quality=84, method=6)

if not pet:
    # Bosh: shaffof bo'lmagan qismning yuqori 22%idagi o'rta nuqta atrofida kvadrat
    a = np.array(canvas)[:, :, 3]
    ys = np.where(a.max(axis=1) > 0)[0]
    top, bottom = ys[0], ys[-1]
    h = bottom - top
    band = a[top + int(h * 0.06): top + int(h * 0.2)]
    xs = np.where(band.max(axis=0) > 0)[0]
    cx = (xs[0] + xs[-1]) / 2
    size = int(h * 0.25)
    y0 = top + int(h * 0.01)
    head = canvas.crop((int(cx - size / 2), y0, int(cx + size / 2), y0 + size)).resize((160, 160), Image.LANCZOS)
    head.save(f'{out_dir}/{name}-head.webp', 'WEBP', quality=84, method=6)
print(name, 'ok')
