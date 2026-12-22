// Misolni "Bilmasvoyning daftari" ko'rinishidagi PNG rasm qilib chizadi (tashqi kutubxonasiz):
// katakli varaq, qizil hoshiya, qo'lyozma kasrlar, pitsalar va Bilmasvoyning yuzi.
//
// spec:
//   { eq?: tokens, pies?: { a, b, n, op, result: bool, hideB?: bool }, piles?: piles, label?: '3-misol', mood?: -2..3 }
//   tape — son va uning qismi: { n, a, total, part, cells? } (total/part: son yoki '?', cells — har katakdagi qiymat)
//   numline — sonli nur: { U, n, k, label, segs?, majors? } (U butungacha, har butun n bo'lakka bo'lingan, nuqta k/n da;
//     segs va majors berilsa — jami bo'laklar soni va yozuvli katta chiziqchalar [{ i, text }])
//   margin — false bo'lsa, qizil hoshiya chizig'i chizilmaydi (ilova)
//   theme — 'paper' (daftar, odatiy) yoki 'chalk' (maktab doskasi, tungi rejim)
//   piles — aralash sonlar uchun pitsalar: { terms: [{ w, a, n, color: 'a'|'b'|'r', hidden? }], ops: ['+', '='] }
//     har bir had: w ta butun pitsa va a/n bo'lakli pitsa; hidden — noma'lum (pitsa o'rniga "?").
//   (eski format: faqat tokens massivi — { eq: tokens } deb qabul qilinadi)
// tokens:
//   { frac: [surat, maxraj], color?, whole? } — kasr (maxraj 1 bo'lsa butun son; whole — aralash sonning butun qismi)
//   { op: '+' | '−' | '×' | ':' | '=' } — amal belgisi
//   { cmp: '<' | '>' | '=', color? }    — taqqoslash belgisi (javob sifatida rangli)
//   { word: 'ning', big? }              — so'z (kichik qalam yozuvi; big — katta harf, masalan 'A')
//   { q: true }                        — so'roq belgisi

import { HAND, LABEL } from './glyphs.js';

export const COLORS = {
  ink: [35, 64, 168], // ko'k ruchka — Bilmasvoy yozuvi
  pencil: [124, 132, 152], // qalam — amal belgilari, sarlavha
  bilmasvoy: [35, 64, 168],
  student: [215, 38, 61], // o'quvchi — qizil ruchka
  right: [31, 157, 85], // to'g'ri javob — yashil
  question: [242, 140, 40], // so'roq — to'q sariq
};
let PAPER = [252, 253, 255];
let GRID = [220, 232, 247];
let MARGIN = [240, 138, 138];
let SLICE_A = [76, 125, 240];
let SLICE_B = [242, 163, 58];
let SLICE_EMPTY = [255, 247, 230];
let CRUST = [233, 184, 114];
let SEPARATOR = [226, 185, 121];
const SKIN = [255, 227, 179];
const CHEEK = [246, 166, 166];

// Mavzular: 'paper' — daftar varag'i (bot va ilovaning kunduzgi ko'rinishi), 'chalk' — maktab doskasi (tungi).
const THEMES = {
  paper: {
    colors: { ink: [35, 64, 168], pencil: [124, 132, 152], bilmasvoy: [35, 64, 168], student: [215, 38, 61], right: [31, 157, 85], question: [242, 140, 40] },
    paper: [252, 253, 255], grid: [220, 232, 247], margin: [240, 138, 138],
    a: [76, 125, 240], b: [242, 163, 58], empty: [255, 247, 230], crust: [233, 184, 114], separator: [226, 185, 121],
  },
  chalk: {
    colors: { ink: [236, 240, 230], pencil: [150, 170, 160], bilmasvoy: [236, 240, 230], student: [255, 128, 146], right: [132, 226, 156], question: [255, 204, 102] },
    paper: [30, 45, 39], grid: [38, 55, 48], margin: [52, 74, 64],
    a: [112, 162, 255], b: [255, 184, 96], empty: [44, 64, 56], crust: [128, 150, 140], separator: [96, 118, 108],
  },
};

function applyTheme(name) {
  const t = THEMES[name] || THEMES.paper;
  Object.assign(COLORS, t.colors);
  PAPER = t.paper;
  GRID = t.grid;
  MARGIN = t.margin;
  SLICE_A = t.a;
  SLICE_B = t.b;
  SLICE_EMPTY = t.empty;
  CRUST = t.crust;
  SEPARATOR = t.separator;
}

const CELL = 28; // katak o'lchami
const MARGIN_X = 58; // qizil hoshiya chizig'i
const LEFT = MARGIN_X + 26; // yozuv boshlanadigan joy
const H = HAND.height;
const GAP = 10;
const BAR = 7;
const OVER = 12;
const OP_W = 72;
const PIE_R = 50;
const PILE_R = 28; // aralash sonlar pitsalari kichikroq
const PILE_MAX = 14; // bundan ko'p pitsa sig'maydi — rasm chizilmaydi

// ------------------------------------------------------------------ belgilar atlasi

const decoded = new Map();
function glyph(set, ch) {
  const key = (set === HAND ? 'h' : 'l') + ch;
  if (!decoded.has(key)) {
    const g = set.glyphs[ch];
    const bin = atob(g.a);
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    decoded.set(key, { w: g.w, a });
  }
  return decoded.get(key);
}
function textWidth(set, s) {
  let w = 0;
  for (const ch of s) w += glyph(set, ch).w;
  return w;
}

function measureEq(tokens) {
  let w = 0;
  const hasFrac = tokens.some((t) => t.frac && t.frac[1] !== 1);
  for (const t of tokens) {
    if (t.whole) w += textWidth(HAND, String(t.whole)) + 2;
    if (t.frac && t.frac[1] !== 1) w += Math.max(textWidth(HAND, String(t.frac[0])), textWidth(HAND, String(t.frac[1]))) + OVER * 2;
    else if (t.frac) w += textWidth(HAND, String(t.frac[0])) + 8;
    else if (t.q) w += textWidth(HAND, '?') + 8;
    else if (t.word) w += textWidth(t.big ? HAND : LABEL, t.word) + 20;
    else w += OP_W;
  }
  return { w, h: hasFrac ? H * 2 + GAP * 2 + BAR : H };
}

/** Aralash sonlar pitsalari: [{ kind: 'pie'|'q'|'op', ... }] va umumiy kenglik. */
function layoutPiles(piles) {
  if (!piles) return null;
  const items = [];
  piles.terms.forEach((t, i) => {
    if (i > 0) items.push({ kind: 'op', op: piles.ops[i - 1] });
    if (t.hidden) items.push({ kind: 'q' });
    else {
      for (let k = 0; k < t.w; k++) items.push({ kind: 'pie', n: t.n, k: t.n, color: t.color });
      if (t.a > 0 || t.w === 0) items.push({ kind: 'pie', n: t.n, k: t.a, color: t.color });
    }
  });
  if (items.filter((x) => x.kind === 'pie').length > PILE_MAX) return null;
  let w = 0;
  for (const it of items) w += it.kind === 'op' ? 52 : it.kind === 'q' ? 50 : PILE_R * 2 + 6;
  return { items, w, h: PILE_R * 2 + 24 };
}

const TAPE_H = 46;
/** Bo'laklarga bo'lingan to'g'ri to'rtburchak (son va uning qismi). */
function layoutTape(t) {
  if (!t) return null;
  const cellW = Math.max(40, Math.min(90, Math.floor(620 / t.n)));
  return { cellW, w: cellW * t.n, h: 44 + TAPE_H + 50 };
}

/** Sonli nur. */
function layoutLine(l) {
  if (!l) return null;
  const segs = l.segs || l.U * l.n;
  const seg = Math.max(26, Math.min(64, Math.floor(640 / segs)));
  return { seg, segs, w: seg * segs + 40, h: 150 };
}

function normalize(spec) {
  return Array.isArray(spec) ? { eq: spec } : spec || {};
}

// ------------------------------------------------------------------ chizish

export function draw(input) {
  const spec = normalize(input);
  applyTheme(spec.theme);
  const eq = spec.eq ? measureEq(spec.eq) : { w: 0, h: 0 };
  const pieCount = spec.pies ? (spec.pies.result ? 3 : 2) : 0;
  const piles = layoutPiles(spec.piles);
  const piesW = pieCount ? pieCount * (PIE_R * 2 + 8) + (pieCount - 1) * 56 : piles ? piles.w : 0;
  const hasTop = Boolean(spec.label) || spec.mood !== undefined;
  const topH = hasTop ? 84 : 26;
  const eqH = eq.h ? eq.h + 22 : 0;
  const piesH = pieCount ? PIE_R * 2 + 30 : piles ? piles.h : 0;
  const tape = layoutTape(spec.tape);
  const line = layoutLine(spec.numline);
  const width = Math.max(560, LEFT + Math.max(eq.w, piesW, tape ? tape.w + 20 : 0, line ? line.w : 0) + 110);
  const height = topH + eqH + piesH + (tape ? tape.h : 0) + (line ? line.h : 0) + 18;

  const stride = width * 3 + 1;
  const px = new Uint8Array(stride * height);

  // Katakli varaq: ikki xil qator tayyorlab, nusxalaymiz (tez).
  const plain = new Uint8Array(stride);
  const lined = new Uint8Array(stride);
  for (let x = 0; x < width; x++) {
    const onV = x % CELL === 0;
    const onM = spec.margin !== false && x >= MARGIN_X && x < MARGIN_X + 3;
    plain.set(onM ? MARGIN : onV ? GRID : PAPER, 1 + x * 3);
    lined.set(onM ? MARGIN : GRID, 1 + x * 3);
  }
  for (let y = 0; y < height; y++) px.set(y % CELL === 0 ? lined : plain, y * stride);

  const blend = (x, y, c, alpha) => {
    if (alpha <= 0 || x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * stride + 1 + x * 3;
    if (alpha >= 255) {
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      return;
    }
    const a = alpha / 255;
    const b = 1 - a;
    px[i] = px[i] * b + c[0] * a;
    px[i + 1] = px[i + 1] * b + c[1] * a;
    px[i + 2] = px[i + 2] * b + c[2] * a;
  };
  const rect = (x0, y0, w, h, c, r = Math.min(w, h) / 2) => {
    for (let y = Math.floor(y0); y < Math.ceil(y0 + h); y++)
      for (let x = Math.floor(x0); x < Math.ceil(x0 + w); x++) {
        const fx = x + 0.5;
        const fy = y + 0.5;
        const cx = Math.min(Math.max(fx, x0 + r), x0 + w - r);
        const cy = Math.min(Math.max(fy, y0 + r), y0 + h - r);
        const d = Math.hypot(fx - cx, fy - cy);
        blend(x, y, c, Math.max(0, Math.min(1, r - d + 0.5)) * 255);
      }
  };
  const disc = (cx, cy, r, c) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        blend(x, y, c, Math.max(0, Math.min(1, r - d + 0.5)) * 255);
      }
  };
  // Ruchka izi: nuqtalar bo'ylab doirachalar; har piksel uchun eng katta qoplama olinadi
  // (bir joy ikki marta bo'yalib, qorayib ketmasligi uchun). Tezlik uchun oddiy massivlar.
  const cov = new Float32Array(width * height);
  const covColor = new Array(0);
  const touched = [];
  const stamp = (cx, cy, r, c) => {
    for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= Math.min(height - 1, Math.ceil(cy + r + 1)); y++)
      for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(width - 1, Math.ceil(cx + r + 1)); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const a = r + 0.5 - Math.sqrt(dx * dx + dy * dy);
        if (a <= 0) continue;
        const k = y * width + x;
        const v = a > 1 ? 1 : a;
        if (cov[k] === 0) touched.push(k);
        if (v > cov[k]) {
          cov[k] = v;
          covColor[k] = c;
        }
      }
  };
  const stroke = (pts, wdt, c) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.7));
      for (let k = 0; k <= steps; k++) stamp(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, wdt / 2, c);
    }
  };
  const flush = () => {
    for (const k of touched) {
      blend(k % width, Math.floor(k / width), covColor[k], cov[k] * 255);
      cov[k] = 0;
    }
    touched.length = 0;
  };
  const curve = (p0, p1, p2, n = 24) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]]);
    }
    return pts;
  };
  const text = (set, s, x, top, c) => {
    const h = set.height;
    for (const ch of s) {
      const g = glyph(set, ch);
      for (let y = 0; y < h; y++) {
        const row = y * g.w;
        for (let gx = 0; gx < g.w; gx++) {
          const a = g.a[row + gx];
          if (a) blend(x + gx, top + y, c, a);
        }
      }
      x += g.w;
    }
  };
  // Yumaloq uchli kesma (× belgisi uchun).
  const seg = (x1, y1, x2, y2, th, c) => {
    const r = th / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const L2 = dx * dx + dy * dy;
    for (let y = Math.floor(Math.min(y1, y2) - r - 1); y <= Math.ceil(Math.max(y1, y2) + r + 1); y++)
      for (let x = Math.floor(Math.min(x1, x2) - r - 1); x <= Math.ceil(Math.max(x1, x2) + r + 1); x++) {
        const px0 = x + 0.5 - x1;
        const py0 = y + 0.5 - y1;
        const t = Math.max(0, Math.min(1, (px0 * dx + py0 * dy) / L2));
        const d = Math.hypot(px0 - t * dx, py0 - t * dy);
        blend(x, y, c, Math.max(0, Math.min(1, r - d + 0.5)) * 255);
      }
  };
  const opSign = (cx, cy, op, len, th, color) => {
    const c = color || COLORS.pencil;
    if (op === '') return;
    if (op === '<' || op === '>') {
      const h = len * 0.42;
      const dir = op === '<' ? 1 : -1;
      seg(cx + dir * h, cy - h, cx - dir * h, cy, th, color || c);
      seg(cx - dir * h, cy, cx + dir * h, cy + h, th, color || c);
      return;
    }
    if (op === ':') {
      disc(cx, cy - len * 0.28, th * 0.75, c);
      disc(cx, cy + len * 0.28, th * 0.75, c);
      return;
    }
    if (op === '×') {
      const h = len * 0.36;
      seg(cx - h, cy - h, cx + h, cy + h, th, c);
      seg(cx - h, cy + h, cx + h, cy - h, th, c);
    } else if (op === '=') {
      rect(cx - len / 2, cy - th - 4, len, th, c);
      rect(cx - len / 2, cy + 4, len, th, c);
    } else {
      rect(cx - len / 2, cy - th / 2, len, th, c);
      if (op === '+') rect(cx - th / 2, cy - len / 2, th, len, c);
    }
  };
  const pie = (cx, cy, R, n, k, color) => {
    const step = (Math.PI * 2) / n;
    for (let y = Math.floor(cy - R - 4); y <= Math.ceil(cy + R + 4); y++)
      for (let x = Math.floor(cx - R - 4); x <= Math.ceil(cx + R + 4); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy);
        if (d > R + 4) continue;
        if (d > R - 0.5) {
          blend(x, y, CRUST, Math.max(0, Math.min(1, R + 3.5 - d)) * 255);
          continue;
        }
        let ang = Math.atan2(dy, dx) + Math.PI / 2;
        if (ang < 0) ang += Math.PI * 2;
        const idx = Math.min(n - 1, Math.floor(ang / step));
        blend(x, y, idx < k ? color : SLICE_EMPTY, 255);
        const off = Math.min(ang - idx * step, (idx + 1) * step - ang) * d; // bo'laklar orasidagi chiziq
        if (off < 1.4) blend(x, y, SEPARATOR, ((1.4 - off) / 1.4) * 255);
      }
  };
  const face = (cx, cy, s, moodRaw) => {
    const m = Math.max(-2, Math.min(3, Math.round(moodRaw || 0)));
    const ink = COLORS.ink;
    const P = (x, y) => [cx + (x - 23) * s, cy + (y - 25) * s];
    disc(cx, cy, 19 * s, ink);
    disc(cx, cy, 17.3 * s, SKIN);
    stroke([P(20, 7), P(22, 3), P(26, 3), P(27, 6), P(24, 7), P(23, 9)], 2 * s, ink); // soch jingalagi
    flush();
    disc(...P(11, 29), 2.6 * s, CHEEK);
    disc(...P(35, 29), 2.6 * s, CHEEK);
    if (m <= -1) {
      stroke([P(12, 15), P(19, 17)], 2 * s, ink);
      stroke([P(34, 15), P(27, 17)], 2 * s, ink);
    } else if (m === 0) {
      stroke(curve(P(12, 16), P(16, 13), P(20, 16)), 2 * s, ink);
      stroke(curve(P(26, 14), P(30, 11), P(34, 15)), 2 * s, ink);
    } else {
      stroke(curve(P(12, 15), P(16, 12), P(20, 15)), 2 * s, ink);
      stroke(curve(P(26, 15), P(30, 12), P(34, 15)), 2 * s, ink);
    }
    flush();
    const er = (m >= 3 ? 3.2 : 2.4) * s;
    disc(...P(16, 21), er, ink);
    disc(...P(30, 21), er, ink);
    if (m >= 3) {
      disc(...P(17, 20), 1 * s, [255, 255, 255]);
      disc(...P(31, 20), 1 * s, [255, 255, 255]);
    }
    const mouths = {
      '-2': [P(17, 36), P(23, 30), P(29, 36)],
      '-1': [P(17, 34), P(23, 31), P(29, 34)],
      0: [P(18, 33), P(22, 32.5), P(27, 32)],
      1: [P(17, 32), P(23, 37), P(29, 32)],
      2: [P(16, 31), P(23, 40), P(30, 31)],
      3: [P(15, 30), P(23, 42), P(31, 30)],
    };
    const [a, b, c] = mouths[m];
    if (m >= 2) {
      // ochiq tabassum: ichi to'ldiriladi
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const qx = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0];
        const qy = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1];
        const yTop = a[1] + (c[1] - a[1]) * t;
        for (let yy = yTop; yy <= qy; yy += 0.8) stamp(qx, yy, 1.2 * s, ink);
      }
      stroke([a, c], 2.2 * s, ink);
    } else {
      stroke(curve(a, b, c), 2.2 * s, ink);
    }
    flush();
    if (m <= -2) disc(...P(31, 27), 1.8 * s, SLICE_A); // ko'z yoshi
    if (m === 0) {
      disc(...P(41, 8), 1.6 * s, COLORS.pencil);
      disc(...P(44, 3), 2.2 * s, COLORS.pencil);
    }
  };

  // --- sarlavha va Bilmasvoy yuzi
  if (spec.label) text(LABEL, spec.label, LEFT, 24, COLORS.pencil);
  if (spec.mood !== undefined) face(width - 70, 44, 1.6, spec.mood);

  // --- misol
  if (spec.eq) {
    const top = topH;
    const barTop = top + H + GAP;
    const mid = eq.h === H ? top + H / 2 : barTop + BAR / 2;
    let x = LEFT;
    for (const t of spec.eq) {
      const color = COLORS[t.color] || COLORS.ink;
      if (t.whole) {
        const ws = String(t.whole);
        text(HAND, ws, Math.round(x + 2), Math.round(mid - H / 2), color);
        x += textWidth(HAND, ws) + 2;
      }
      if (t.frac && t.frac[1] !== 1) {
        const num = String(t.frac[0]);
        const den = String(t.frac[1]);
        const w = Math.max(textWidth(HAND, num), textWidth(HAND, den)) + OVER * 2;
        text(HAND, num, Math.round(x + (w - textWidth(HAND, num)) / 2), top, color);
        rect(x + 2, barTop, w - 4, BAR, color);
        text(HAND, den, Math.round(x + (w - textWidth(HAND, den)) / 2), barTop + BAR + GAP, color);
        x += w;
      } else if (t.frac || t.q) {
        const s = t.q ? '?' : String(t.frac[0]);
        text(HAND, s, Math.round(x + 4), Math.round(mid - H / 2), t.q ? COLORS.question : color);
        x += textWidth(HAND, s) + 8;
      } else if (t.word) {
        const set = t.big ? HAND : LABEL;
        text(set, t.word, Math.round(x + 10), Math.round(mid - set.height / 2), t.big ? color : COLORS.pencil);
        x += textWidth(set, t.word) + 20;
      } else if (t.cmp) {
        opSign(x + OP_W / 2, mid, t.cmp, 46, 8, COLORS[t.color] || COLORS.ink);
        x += OP_W;
      } else {
        opSign(x + OP_W / 2, mid, t.op, 38, 7);
        x += OP_W;
      }
    }
  }

  // --- pitsalar
  if (pieCount) {
    const p = spec.pies;
    const cy = topH + eqH + PIE_R + 8;
    let x = LEFT + PIE_R + 4;
    const res = p.op === '+' ? p.a + p.b : p.a - p.b;
    // hideB — noma'lum hadli masalada javobni oshkor qilmaslik uchun ikkinchi pitsa bo'sh chiziladi.
    const items = [[p.a, SLICE_A], [p.op === '+' ? '+' : '−'], [p.hideB ? 0 : p.b, SLICE_B]];
    if (p.result) items.push(['='], [res, COLORS.right]);
    for (const it of items) {
      if (it.length === 2) {
        pie(x, cy, PIE_R, p.n, it[0], it[1]);
        x += PIE_R + 8;
      } else {
        x += 28;
        opSign(x, cy, it[0], 24, 6);
        x += 28 + PIE_R;
      }
    }
  }

  // --- aralash sonlar pitsalari
  if (piles) {
    const cy = topH + eqH + PILE_R + 6;
    let x = LEFT;
    const tint = { a: SLICE_A, b: SLICE_B, r: COLORS.right };
    for (const it of piles.items) {
      if (it.kind === 'op') {
        opSign(x + 26, cy, it.op, 22, 6);
        x += 52;
      } else if (it.kind === 'q') {
        text(HAND, '?', Math.round(x + 25 - textWidth(HAND, '?') / 2), Math.round(cy - H / 2), COLORS.question);
        x += 50;
      } else {
        pie(x + PILE_R + 3, cy, PILE_R, it.n, it.k, tint[it.color] || SLICE_A);
        x += PILE_R * 2 + 6;
      }
    }
  }

  // --- son va uning qismi (bo'laklarga bo'lingan chiziq)
  const label = (v, cx, top, c) => {
    const str = String(v);
    text(LABEL, str, Math.round(cx - textWidth(LABEL, str) / 2), Math.round(top), c);
  };
  const bracket = (x0, x1, y, up) => {
    const c = COLORS.pencil;
    seg(x0, y, x1, y, 3, c);
    seg(x0, y, x0, y + (up ? 10 : -10), 3, c);
    seg(x1, y, x1, y + (up ? 10 : -10), 3, c);
  };
  let y0 = topH + eqH + piesH;
  if (tape) {
    const t = spec.tape;
    const x0 = LEFT + 10;
    const barTop = y0 + 44;
    if (t.total !== null && t.total !== undefined) {
      bracket(x0, x0 + tape.w, barTop - 8, true);
      label(t.total, x0 + tape.w / 2, barTop - 8 - 40, t.total === '?' ? COLORS.question : COLORS.ink);
    }
    for (let i = 0; i < t.n; i++) {
      const cx = x0 + i * tape.cellW;
      rect(cx, barTop, tape.cellW, TAPE_H, CRUST, 1);
      rect(cx + 2, barTop + 2, tape.cellW - 4, TAPE_H - 4, i < t.a ? SLICE_A : SLICE_EMPTY, 1);
      if (t.cells !== null && t.cells !== undefined) label(t.cells, cx + tape.cellW / 2, barTop + (TAPE_H - LABEL.height) / 2, i < t.a ? PAPER : COLORS.pencil);
    }
    if (t.part !== null && t.part !== undefined && t.a > 0) {
      const x1 = x0 + t.a * tape.cellW;
      bracket(x0, x1, barTop + TAPE_H + 8, false);
      const c = t.part === '?' ? COLORS.question : COLORS[t.partColor] || COLORS.ink;
      label(t.part, (x0 + x1) / 2, barTop + TAPE_H + 12, c);
    }
    y0 += tape.h;
  }

  // --- sonli nur
  if (line) {
    const l = spec.numline;
    const x0 = LEFT + 10;
    const ly = y0 + 70;
    const end = x0 + line.seg * line.segs;
    const majors = l.majors || Array.from({ length: l.U + 1 }, (_, j) => ({ i: j * l.n, text: String(j) }));
    seg(x0, ly, end + 26, ly, 4, COLORS.ink);
    seg(end + 26, ly, end + 14, ly - 9, 4, COLORS.ink); // nur yo'nalishi
    seg(end + 26, ly, end + 14, ly + 9, 4, COLORS.ink);
    for (let i = 0; i <= line.segs; i++) {
      const x = x0 + i * line.seg;
      const major = majors.find((m) => m.i === i);
      seg(x, ly - (major ? 14 : 8), x, ly + (major ? 14 : 8), major ? 4 : 3, COLORS.ink);
      if (major) label(major.text, x, ly + 20, COLORS.ink);
    }
    const px0 = x0 + l.k * line.seg;
    disc(px0, ly, 7, COLORS.student);
    if (l.label) label(l.label, px0, ly - 62, COLORS.student);
  }

  return { width, height, stride, px };
}

/** Misolni PNG fayl (Uint8Array) qilib qaytaradi. */
export async function renderPng(spec) {
  const { width, height, stride, px } = draw(spec);
  // PNG "Up" filtri: har qatordan yuqoridagi qatorni ayiramiz. Katakli fon qatorlari bir xil bo'lgani
  // uchun natija asosan nollardan iborat bo'ladi — siqish ancha tez va fayl kichik chiqadi.
  for (let y = height - 1; y > 0; y--) {
    const row = y * stride;
    const prev = row - stride;
    px[row] = 2;
    for (let i = 1; i < stride; i++) px[row + i] = (px[row + i] - px[prev + i]) & 255;
  }
  px[0] = 0;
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
