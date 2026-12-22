// O'quvchining o'z so'zlari bilan yozgan tushuntirishini kalit so'zlar orqali tahlil qiladi.
// Lotin va kirill yozuvi, turli tutuq belgilari (' ‘ ’ ʻ ʼ `) va xatolar bilan yozilgan so'zlar qo'llab-quvvatlanadi.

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

const PIECE = /bolak|bolag|qism|parcha|tilim|ulush/;
const SIZE = /kattalig|katta(lashm|bolm)|olcham|hajm|bir xil|teng|ozgarma|kichray|kichik bolm|ozi ozgar/;
const COUNT = /soni|sonin|nechta|sanog|qoshamiz|qoshiladi|ayiramiz|ayriladi|olinadi|olib tashla|qoshdik|ayirdik/;
const DENOM_MEANING = /maxraj.{0,40}(bolin|nechta|butun)|butun.{0,30}(bolin|bolak)|nechta bolakka/;
const ANALOGY = /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|piroq|lagmon/;
const RULE = /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/;
const WRONG = /katta son|qiyin|maxrajni ham qosh|maxrajlar(ni)? ham qosh|maxrajlar qoshiladi|maxrajni ham ayir/;

/**
 * Tushuntirish sifatini aniqlaydi:
 *   'deep'    — sababni tushungan (bo'lak kattaligi o'zgarmaydi / maxraj nimani bildirishi)
 *   'partial' — bo'laklar haqida gapirgan, lekin kattalik haqida aytmagan
 *   'rule'    — faqat qoidani takrorlagan
 *   'wrong'   — noto'g'ri tasavvur
 *   'unknown' — tushunib bo'lmadi
 */
export function analyze(text) {
  const t = normalize(text);
  if (t.replace(/[^a-z]/g, '').length < 4) return 'unknown';
  if (WRONG.test(t)) return 'wrong';
  const piece = PIECE.test(t);
  const size = SIZE.test(t);
  const count = COUNT.test(t);
  const analogy = ANALOGY.test(t);
  if (DENOM_MEANING.test(t)) return 'deep';
  if (piece && size) return 'deep';
  if (analogy && size) return 'deep';
  if (piece || count || analogy) return 'partial';
  if (RULE.test(t) || /maxraj.{0,20}ozgarma/.test(t)) return 'rule';
  return 'unknown';
}
