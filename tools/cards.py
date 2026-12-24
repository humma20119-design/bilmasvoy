"""Telegram'da ulashiladigan detektiv kartalari (SVU).

Ishlatish: python3 -I tools/cards.py
Har bir tayyor obraz uchun public/app/img/card/<id>.jpg (800x800, JPEG — Telegram inline natijasi faqat JPEG qabul
qiladi) yozadi. Laqab va unvon kartaga emas, xabar matniga yoziladi (bot qo'shadi).
"""
import json, re, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = 'public/app'
ids = json.loads(subprocess.check_output(['node', '-e', "import('./public/app/js/wardrobe-data.js').then(m=>console.log(JSON.stringify(m.OUTFITS.filter(o=>o.ready).map(o=>o.id))))"]))
os.makedirs(f'{ROOT}/img/card', exist_ok=True)

W = H = 800
yy, xx = np.mgrid[0:H, 0:W]
d = np.sqrt(((xx - 400) / 560) ** 2 + ((yy - 330) / 560) ** 2).clip(0, 1)[..., None]
bg = (np.array([46, 64, 82]) * (1 - d) + np.array([16, 23, 31]) * d)
spot = np.exp(-(((xx - 400) / 300) ** 2 + ((yy - 700) / 90) ** 2))[..., None]
bg = bg + spot * np.array([120, 95, 40]) * 0.55
base = Image.fromarray(bg.clip(0, 255).astype('uint8'))

title = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', 54)
sub = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
for oid in ids:
    im = base.copy()
    dr = ImageDraw.Draw(im)
    t = 'I Z Q U V A R'
    dr.text((400, 70), t, font=title, fill=(242, 201, 107), anchor='mm')
    dr.text((400, 116), 'detektivlik agentligi', font=sub, fill=(159, 176, 188), anchor='mm')
    fig = Image.open(f'{ROOT}/img/det/{oid}.webp').convert('RGBA')
    fh = 640
    fig = fig.resize((round(fig.width * fh / fig.height), fh), Image.LANCZOS)
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).ellipse((270, 740, 530, 772), fill=150)
    im.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(12)))
    im.paste(fig, ((W - fig.width) // 2, 140), fig)
    im.save(f'{ROOT}/img/card/{oid}.jpg', 'JPEG', quality=86, optimize=False)
print(len(ids), 'ta karta')
