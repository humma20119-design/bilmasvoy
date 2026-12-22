// Aralash sonlar bilan ishlash: qiymat har doim [surat, maxraj] (noto'g'ri kasr ham bo'lishi mumkin).
// Maxraji 0 bo'lgan "qiymat" — xato javob (masalan, maxrajlarni ayirib yuborish): [surat, 0, butun?].
// Yozilish shakli ham kerak bo'lsa: [surat, maxraj, butun, kasr qism surati] — masalan, 3 2/5 → [17, 5, 3, 2],
// 17/5 → [17, 5, 0, 17]. Qiymat birinchi ikki son bo'yicha solishtiriladi.

import { equal, gcd, pretty, bar } from '../../fraction.js';
import { normalize } from '../../explain.js';

/** Aynan shu shaklda ko'rsatiladigan son: w a/n (w = 0 bo'lsa oddiy kasr, a = 0 bo'lsa butun). */
export function shaped(w, a, n) {
  return [w * n + a, n, w, a];
}

/** w butun a/n → [w·n + a, n] */
export function mix(w, a, n) {
  return [w * n + a, n];
}

export function add([a, n], [b, m]) {
  return n === m ? [a + b, n] : [a * m + b * n, n * m];
}

export function sub([a, n], [b, m]) {
  return n === m ? [a - b, n] : [a * m - b * n, n * m];
}

/** [surat, maxraj] → { w, a, n } (aralash son ko'rinishi). */
export function split(v) {
  const [num, den] = v;
  if (den === 0) return { w: v[2] || 0, a: num, n: 0 };
  return { w: Math.floor(num / den), a: num % den, n: den };
}

/** Rasm uchun token: butun son, kasr yoki aralash son. */
export function token(v, color) {
  const t = color ? { color } : {};
  if (v[1] === 0) return { ...t, ...(v[2] ? { whole: v[2] } : {}), frac: [v[0], 0] };
  if (v.length === 4) {
    // Aynan yozilgan shaklda ko'rsatamiz.
    if (v[3] === 0) return { ...t, frac: [v[2], 1] };
    return v[2] ? { ...t, whole: v[2], frac: [v[3], v[1]] } : { ...t, frac: [v[3], v[1]] };
  }
  const { w, a, n } = split(v);
  if (a === 0) return { ...t, frac: [w, 1] };
  if (w === 0) return { ...t, frac: [a, n] };
  return { ...t, whole: w, frac: [a, n] };
}

/** Matn ichida: 3 ²⁄₅, ²⁄₅ yoki 3. */
export function prettyMixed(v) {
  const { w, a, n } = split(v);
  if (a === 0) return String(w);
  if (w === 0) return pretty([a, n]);
  return `${w} ${pretty([a, n])}`;
}

/** Javob sifatida yozish: "3 2/5", "2/5" yoki "3". */
export function format(v) {
  if (v.length === 4 && v[1] !== 0) {
    if (v[3] === 0) return String(v[2]);
    return v[2] ? `${v[2]} ${v[3]}/${v[1]}` : `${v[3]}/${v[1]}`;
  }
  const { w, a, n } = split(v);
  if (a === 0) return String(w);
  if (w === 0) return `${a}/${n}`;
  return `${w} ${a}/${n}`;
}

/**
 * O'quvchi javobini o'qiydi: "3 2/5", "3 butun 2/5", "3butun2/5", "17/5", "2/5", "3", kirillda ham.
 * Natija: [surat, maxraj] yoki null.
 */
export function parse(text) {
  if (typeof text !== 'string') return null;
  const t = normalize(text)
    .replace(/[÷:\\]/g, '/')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*(butun|but)\s*/g, ' ')
    .replace(/[+_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  let m = t.match(/^(\d{1,3}) (\d{1,4})\/(\d{1,4})$/);
  if (m) {
    const [w, a, n] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (n === 0) return [a, 0, w];
    return [w * n + a, n, w, a]; // aralash son ko'rinishida yozilgan
  }
  m = t.match(/^(\d{1,4})\/(\d{1,4})$/);
  if (m) return [Number(m[1]), Number(m[2]), 0, Number(m[1])];
  m = t.match(/^(\d{1,4})$/);
  if (m) return [Number(m[1]), 1];
  return null;
}

/** Xato qoidaga ko'ra chiqqan javob o'quvchi javobiga mosmi (maxraji 0 bo'lsa — suratlar bo'yicha). */
export function sameAnswer(r, ans) {
  if (r[1] === 0) return ans[1] === 0 && r[0] === ans[0];
  return equal(r, ans);
}

/**
 * To'g'ri javob qabul qilinganda: noto'g'ri kasr yoki qisqaradigan kasr qism bo'lsa — eslatma va
 * yashil rangdagi qulayroq ko'rinish.
 */
export function onCorrect(_p, ans) {
  const { w, a, n } = split(ans);
  const g = gcd(a, n);
  const improper = ans[1] !== 1 && ans[0] >= ans[1] && !(ans[2] > 0);
  const reducible = a > 0 && g > 1;
  if (!improper && !reducible) return { note: '', extra: [] };
  const nicer = reducible ? [w * (n / g) + a / g, n / g] : ans;
  const note = improper
    ? ` Buni aralash son ko'rinishida <b>${format(nicer)}</b> deb yozish qulayroq.`
    : " Kasr qismini qisqartirsa ham bo'lar ekan.";
  return { note, extra: [{ op: '=' }, token(nicer, 'right')] };
}

/** Kvadratchalar qatori (chatda pitsalarga aylanadi). Qator emoji bilan boshlanadi. */
export function bars(v, fill) {
  const { w, a, n } = split(v);
  const parts = [];
  if (w > 0) parts.push(`${fill.repeat(Math.min(w, 9))} ${w} butun`);
  if (a > 0 || w === 0) parts.push(bar([a, n], fill));
  return parts.join(' va ');
}

/** Pitsalar uchun had: { w, a, n, color }. */
export function pile(v, color) {
  const { w, a, n } = split(v);
  return { w, a, n, color };
}

export const answer = {
  input: 'mixed', // ilovadagi klaviatura: butun qism, surat va maxraj
  example: '2 3/4',
  prompt: "Javobni yozib yuboring: aralash son <b>2 3/4</b>, kasr <b>3/4</b> yoki butun son <b>2</b> ko'rinishida.",
  invalid: "Javobni raqamlar bilan yozing: masalan <b>2 3/4</b> (2 butun 3/4), <b>3/4</b> yoki <b>2</b> 🙂",
  parse,
  equal,
  format,
};
