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
