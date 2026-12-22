// Kasrlar bilan ishlash uchun kichik yordamchi funksiyalar.

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Kasrni [surat, maxraj] ko'rinishida qisqartiradi. */
export function reduce([num, den]) {
  if (den === 0) return [num, den];
  const g = gcd(num, den) || 1;
  return [num / g, den / g];
}

/** Ikki kasr qiymati teng bo'lsa true. Maxraji 0 bo'lgan kasr hech narsaga teng emas. */
export function equal([a, b], [c, d]) {
  if (b === 0 || d === 0) return false;
  return a * d === b * c;
}

export function format([num, den]) {
  if (den === 1) return String(num);
  return `${num}/${den}`;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** Matn ichida chiroyli kasr: [3, 8] → ³⁄₈ (Telegram matnida ustma-ust ko'rinishga eng yaqini). */
export function pretty([num, den]) {
  if (den === 1) return String(num);
  const map = (n, set) => String(n).replace(/\d/g, (d) => set[d]);
  return `${map(num, SUP)}⁄${map(den, SUB)}`;
}

/**
 * Matndagi oddiy kasrlarni ("3/4", "2 3/4") Telegram'da ustma-ust ko'rinadigan shaklga keltiradi: ³⁄₄.
 * Chatda haqiqiy ustma-ust kasr yozib bo'lmaydi — bu eng yaqin ko'rinish. Mini App o'zi ustma-ust chizadi.
 */
export function prettyText(text) {
  if (typeof text !== 'string') return text;
  const map = (n, set) => String(n).replace(/\d/g, (d) => set[d]);
  return text.replace(/(^|[^\d/])(\d{1,4})\/(\d{1,4})(?![\d/])/g, (_, pre, a, b) => `${pre}${map(a, SUP)}⁄${map(b, SUB)}`);
}

/**
 * O'quvchi yozgan javobni o'qiydi: "3/4", "3 / 4", "3:4", "1", "0".
 * Tushunib bo'lmasa null qaytaradi.
 */
export function parse(text) {
  if (typeof text !== 'string') return null;
  const t = text.trim().replace(/[÷:\\]/g, '/').replace(/\s+/g, '');
  let m = t.match(/^(\d{1,4})\/(\d{1,4})$/);
  if (m) return [Number(m[1]), Number(m[2])];
  m = t.match(/^(\d{1,4})$/);
  if (m) return [Number(m[1]), 1];
  return null;
}

/**
 * Kasrni rangli kvadratchalar bilan chizadi: 2/4 → 🟩🟩⬜⬜
 * Maxraj juda katta yoki 0 bo'lsa, null qaytaradi.
 */
export function bar([num, den], fill = '🟩') {
  if (den <= 0 || den > 24 || num < 0) return null;
  if (num > den) return null;
  return fill.repeat(num) + '⬜'.repeat(den - num);
}

/**
 * Misolni kasrlar ustma-ust turadigan qilib, 3 qatorda chizadi (Telegram'da <pre> ichida):
 *
 *    2     2     4
 *   ─── + ─── = ───
 *    8     8     8
 *
 * tokens: kasrlar [surat, maxraj], butun son [n, 1] yoki belgi ('+', '−', '=', '?').
 */
export function stack(tokens) {
  const top = [];
  const mid = [];
  const bot = [];
  const center = (s, w) => {
    const left = Math.floor((w - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(w - s.length - left);
  };
  for (const t of tokens) {
    if (Array.isArray(t) && t[1] !== 1) {
      const num = String(t[0]);
      const den = String(t[1]);
      const w = Math.max(num.length, den.length) + 2;
      top.push(center(num, w));
      mid.push('─'.repeat(w));
      bot.push(center(den, w));
    } else {
      const s = Array.isArray(t) ? String(t[0]) : String(t);
      // Amal belgilari atrofida bo'sh joy qoldiriladi; javob (butun son yoki '?') esa bo'sh joysiz.
      const isOp = ['+', '−', '-', '='].includes(s);
      const w = isOp ? s.length + 2 : s.length;
      top.push(' '.repeat(w));
      mid.push(center(s, w));
      bot.push(' '.repeat(w));
    }
  }
  const trim = (parts) => parts.join('').replace(/\s+$/, '');
  return `<pre>${trim(top)}\n${trim(mid)}\n${trim(bot)}</pre>`;
}
