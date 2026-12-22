// O'quvchining o'z so'zlari bilan yozgan tushuntirishini kalit so'zlar orqali tahlil qiladi.
// Lotin va kirill yozuvi, turli tutuq belgilari (' ‘ ’ ʻ ʼ `) va xatolar bilan yozilgan so'zlar qo'llab-quvvatlanadi.
// Har bir dars o'z kalit so'zlarini makeAnalyzer() orqali beradi.

const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

/** Matnni solishtirish uchun soddalashtiradi: kichik harf, lotin, tutuq belgilarisiz. */
export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? c)
    .replace(/['‘’ʻʼ`´]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Dars uchun tushuntirish tahlilchisini yasaydi.
 * p: {
 *   wrong: RegExp            — noto'g'ri tasavvur belgilari (birinchi tekshiriladi),
 *   deep:  (has, t) => bool  — sababni tushungan (has — nomlangan belgilar),
 *   partial: [nomlar]        — shu belgilardan biri bo'lsa, qisman tushungan,
 *   rule:  RegExp            — faqat qoidani takrorlagan,
 *   marks: { nom: RegExp }   — belgilar.
 * }
 * Natija: 'deep' | 'partial' | 'rule' | 'wrong' | 'unknown'.
 */
export function makeAnalyzer(p) {
  return function analyze(text) {
    const t = normalize(text);
    if (t.replace(/[^a-z]/g, '').length < 4) return 'unknown';
    if (p.wrong.test(t)) return 'wrong';
    const has = {};
    for (const [k, re] of Object.entries(p.marks)) has[k] = re.test(t);
    if (p.deep(has, t)) return 'deep';
    if (p.partial.some((k) => has[k])) return 'partial';
    if (p.rule.test(t)) return 'rule';
    return 'unknown';
  };
}
