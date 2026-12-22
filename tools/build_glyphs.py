"""Raqamlar atlasini yaratadi: src/glyphs.js

Bot misol rasmlarini Cloudflare Worker ichida chizadi. Buning uchun har bir raqam
oldindan silliq (anti-aliased) qilib chizilib, shaffoflik qiymatlari saqlanadi.

Ishga tushirish (npm install'dan keyin):
    python3 tools/build_glyphs.py node_modules/@fontsource/kalam/files/kalam-latin-700-normal.woff2

Shrift: Kalam Bold (SIL Open Font License 1.1) — Mini App bilan bir xil qo'lyozma.
Ikki to'plam yaratiladi: HAND — misoldagi katta raqamlar, LABEL — "3-misol" kabi kichik yozuvlar.
"""

import base64
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SETS = {"HAND": (96, "0123456789?AB"), "LABEL": (36, "0123456789-misolngAB?")}


def build(font_path: str, size: int, chars: str):
    font = ImageFont.truetype(font_path, size)
    CHARS = chars
    # Raqamlarning umumiy balandligi (barcha raqamlar bir xil chiziqda turadi).
    tops, bottoms = [], []
    for ch in CHARS:
        l, t, r, b = font.getbbox(ch, anchor="ls")
        tops.append(t)
        bottoms.append(b)
    top = min(tops)
    bottom = max(bottoms)
    height = bottom - top

    glyphs = {}
    for ch in CHARS:
        advance = round(font.getlength(ch))
        img = Image.new("L", (advance, height), 0)
        ImageDraw.Draw(img).text((0, -top), ch, font=font, fill=255, anchor="ls")
        glyphs[ch] = {
            "w": advance,
            "a": base64.b64encode(img.tobytes()).decode("ascii"),
        }

    return height, glyphs


def main(font_path: str) -> None:
    lines = [
        "// Avtomatik yaratilgan: tools/build_glyphs.py. Qo'lda o'zgartirmang.",
        "// Shrift: Kalam Bold (SIL Open Font License 1.1).",
    ]
    for name, (size, chars) in SETS.items():
        height, glyphs = build(font_path, size, chars)
        lines.append(f"export const {name} = {{ height: {height}, glyphs: {json.dumps(glyphs)} }};")
    out = Path(__file__).resolve().parent.parent / "src" / "glyphs.js"
    out.write_text("\n".join(lines) + "\n")
    print(f"{out}: {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1])
