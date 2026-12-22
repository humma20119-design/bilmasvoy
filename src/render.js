// Misolni darslikdagidek chiroyli PNG rasm qilib chizadi (tashqi kutubxonasiz).
//
//   2     2     4
//  ─── + ─── = ───
//   8     8     8
//
// tokens:
//   { frac: [surat, maxraj], color? }  — kasr (maxraj 1 bo'lsa butun son sifatida)
//   { op: '+' | '−' | '=' }            — amal belgisi
//   { q: true }                        — so'roq belgisi (javob noma'lum)

import { GLYPHS, GLYPH_HEIGHT } from './glyphs.js';

export const COLORS = {
  ink: [33, 37, 64],
  op: [110, 116, 145],
  bilmasvoy: [123, 63, 228], // Bilmasvoyning javobi — binafsha
  student: [30, 136, 229], // o'quvchining javobi — ko'k
  right: [34, 150, 80], // to'g'ri javob — yashil
  question: [242, 140, 40], // so'roq — to'q sariq
};
const BG = [255, 252, 244];
const CARD_EDGE = [240, 230, 205];

const H = GLYPH_HEIGHT; // raqam balandligi
const GAP = 16; // raqam va kasr chizig'i orasidagi masofa
const BAR = 9; // kasr chizig'i qalinligi
const OVER = 14; // kasr chizig'ining raqamlardan chiqib turgan qismi
const OP_W = 92; // amal belgisi egallaydigan kenglik
const PAD_X = 48;
const PAD_Y = 40;

const decoded = {};
function glyph(ch) {
  if (!decoded[ch]) {
    const g = GLYPHS[ch];
    const bin = atob(g.a);
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    decoded[ch] = { w: g.w, a };
  }
  return decoded[ch];
}

function textWidth(s) {
  let w = 0;
  for (const ch of s) w += glyph(ch).w;
  return w;
}

/** Tokenlar joylashuvini hisoblaydi va kerakli rasm o'lchamini qaytaradi. */
function layout(tokens) {
  const hasFrac = tokens.some((t) => t.frac && t.frac[1] !== 1);
  const height = hasFrac ? PAD_Y * 2 + H * 2 + GAP * 2 + BAR : PAD_Y * 2 + H;
  const barTop = hasFrac ? PAD_Y + H + GAP : Math.round(height / 2 - BAR / 2);
  const mid = barTop + BAR / 2; // kasr chizig'ining o'rtasi — hamma narsa shunga tekislanadi
  let x = PAD_X;
  const items = [];
  for (const t of tokens) {
    if (t.frac && t.frac[1] !== 1) {
      const num = String(t.frac[0]);
      const den = String(t.frac[1]);
      const w = Math.max(textWidth(num), textWidth(den)) + OVER * 2;
      items.push({ kind: 'frac', x, w, num, den, color: COLORS[t.color] || COLORS.ink });
      x += w;
    } else if (t.frac) {
      const s = String(t.frac[0]);
      const w = textWidth(s) + 8;
      items.push({ kind: 'text', x, w, s, color: COLORS[t.color] || COLORS.ink });
      x += w;
    } else if (t.q) {
      const w = textWidth('?') + 8;
      items.push({ kind: 'text', x, w, s: '?', color: COLORS.question });
      x += w;
    } else if (t.op) {
      items.push({ kind: 'op', x, w: OP_W, op: t.op });
      x += OP_W;
    }
  }
  return { width: x + PAD_X, height, barTop, mid, items };
}

/** Misolni RGB piksellar massiviga chizadi. */
export function draw(tokens) {
  const L = layout(tokens);
  const { width, height } = L;
  // Piksellar PNG qatorlari ko'rinishida saqlanadi: har qator boshida 1 bayt filtr (0).
  const stride = width * 3 + 1;
  const px = new Uint8Array(stride * height);
  const row = new Uint8Array(stride);
  for (let x = 0; x < width; x++) row.set(BG, 1 + x * 3);
  for (let y = 0; y < height; y++) px.set(row, y * stride);

  const blend = (x, y, color, alpha) => {
    if (alpha <= 0 || x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * stride + 1 + x * 3;
    if (alpha >= 255) {
      px[i] = color[0];
      px[i + 1] = color[1];
      px[i + 2] = color[2];
      return;
    }
    const a = alpha / 255;
    const b = 1 - a;
    px[i] = px[i] * b + color[0] * a;
    px[i + 1] = px[i + 1] * b + color[1] * a;
    px[i + 2] = px[i + 2] * b + color[2] * a;
  };
  // Yumaloq burchakli to'rtburchak (silliq chetlar bilan).
  const rect = (x0, y0, w, h, color, r = Math.min(w, h) / 2) => {
    for (let y = Math.floor(y0); y < Math.ceil(y0 + h); y++)
      for (let x = Math.floor(x0); x < Math.ceil(x0 + w); x++) {
        const fx = x + 0.5;
        const fy = y + 0.5;
        const inner = fx >= x0 + r && fx <= x0 + w - r ? fy >= y0 + 0.5 && fy <= y0 + h - 0.5 : fy >= y0 + r && fy <= y0 + h - r && fx >= x0 + 0.5 && fx <= x0 + w - 0.5;
        if (inner) {
          blend(x, y, color, 255);
          continue;
        }
        const cx = Math.min(Math.max(fx, x0 + r), x0 + w - r);
        const cy = Math.min(Math.max(fy, y0 + r), y0 + h - r);
        const d = Math.hypot(fx - cx, fy - cy);
        const cover = Math.max(0, Math.min(1, r - d + 0.5));
        blend(x, y, color, cover * 255);
      }
  };
  const text = (s, x, top, color) => {
    for (const ch of s) {
      const g = glyph(ch);
      for (let y = 0; y < H; y++)
        for (let gx = 0; gx < g.w; gx++) blend(x + gx, top + y, color, g.a[y * g.w + gx]);
      x += g.w;
    }
  };

  // Ramka: och rangli yupqa chegara.
  rect(0, 0, width, 4, CARD_EDGE, 2);
  rect(0, height - 4, width, 4, CARD_EDGE, 2);

  for (const it of L.items) {
    if (it.kind === 'frac') {
      const nw = textWidth(it.num);
      const dw = textWidth(it.den);
      text(it.num, Math.round(it.x + (it.w - nw) / 2), L.barTop - GAP - H, it.color);
      rect(it.x, L.barTop, it.w, BAR, it.color);
      text(it.den, Math.round(it.x + (it.w - dw) / 2), L.barTop + BAR + GAP, it.color);
    } else if (it.kind === 'text') {
      text(it.s, Math.round(it.x + (it.w - textWidth(it.s)) / 2), Math.round(L.mid - H / 2), it.color);
    } else {
      const cx = it.x + it.w / 2;
      const len = 46;
      const th = 9;
      const c = COLORS.op;
      if (it.op === '=') {
        rect(cx - len / 2, L.mid - 8 - th, len, th, c);
        rect(cx - len / 2, L.mid + 8, len, th, c);
      } else {
        rect(cx - len / 2, L.mid - th / 2, len, th, c);
        if (it.op === '+') rect(cx - th / 2, L.mid - len / 2, th, len, c);
      }
    }
  }
  return { width, height, stride, px };
}

/** Misolni PNG fayl (Uint8Array) qilib qaytaradi. */
export async function renderPng(tokens) {
  const { width, height, px } = draw(tokens);
  const idat = await deflate(px);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bit, RGB
  return concat([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

async function deflate(data) {
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

let CRC_TABLE;
function crc32(bytes) {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
