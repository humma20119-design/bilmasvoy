"""Raqamlar atlasini yaratadi: src/glyphs.js

Bot misol rasmlarini Cloudflare Worker ichida chizadi. Buning uchun har bir raqam
oldindan silliq (anti-aliased) qilib chizilib, shaffoflik qiymatlari saqlanadi.

Ishga tushirish:
    npm install --prefix /tmp/fontwork @fontsource/nunito@5
    python3 tools/build_glyphs.py /tmp/fontwork/node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff

Shrift: Nunito (SIL Open Font License 1.1), https://github.com/googlefonts/nunito
"""

import base64
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SIZE = 104
CHARS = "0123456789?"


def main(font_path: str) -> None:
    font = ImageFont.truetype(font_path, SIZE)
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

    out = Path(__file__).resolve().parent.parent / "src" / "glyphs.js"
    out.write_text(
        "// Avtomatik yaratilgan: tools/build_glyphs.py. Qo'lda o'zgartirmang.\n"
        "// Shrift: Nunito Black (SIL Open Font License 1.1).\n"
        f"export const GLYPH_HEIGHT = {height};\n"
        f"export const GLYPHS = {json.dumps(glyphs)};\n"
    )
    print(f"{out}: {len(glyphs)} ta belgi, balandlik {height}px, {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1])
