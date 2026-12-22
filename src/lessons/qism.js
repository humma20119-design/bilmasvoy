// 4-sinf, 10-modul "Kasr tushunchasi", 1-dars:
// ulush va sonning qismini topish (darslik: I.V. Repyova, 3-qism, 72–78-darslar —
// bo'lish, ulush va qismlar, sonning qismini topish, kattaliklarning qismlari).
// Masala: N ning a/n qismi = N : n × a.  Noma'lum: sonning a/n qismi P ga teng — sonni topish.

import { makeAnalyzer } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';
import { pretty } from '../fraction.js';

export const id = '4.10.1';
export const grade = 4;
export const module = '4.10';
export const title = 'Ulush va sonning qismini topish';
export const short = 'Sonning qismini topish';

export const goals = [
  "Ulush nima ekanini biladi: butun teng bo'laklarga bo'linadi, bitta bo'lak — ulush (N : n).",
  "Sonning qismini topadi: avval bitta ulushni (N : n), keyin a ta ulushni (× a) hisoblaydi.",
  "Kattaliklarning qismini topadi: soat, sutka, metr va kilogrammning qismlarini kichik birliklarda ifodalaydi.",
  "Qismi bo'yicha butun sonni topadi va bo'laklarga bo'lingan chiziq yordamida tekshiradi.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Ulushchi Bilmasvoy',
  'Qism bilimdoni Bilmasvoy',
  'Qism ustasi Bilmasvoy',
  'Bilarmon (sobiq Bilmasvoy)',
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Qismi bo'yicha sonni topish" };

export const levels = {
  1: { maxN: 5, maxQ: 10, pUnit: 0.45, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { maxN: 8, maxQ: 12, pUnit: 0.3, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { maxN: 10, maxQ: 15, pUnit: 0.2, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// Kattaliklar: 1 katta birlik nechta kichik birlik; wrong — bolalar ko'p adashadigan qiymat.
const UNITS = [
  { big: 'soat', small: 'minut', N: 60, wrong: 100 },
  { big: 'sutka', small: 'soat', N: 24, wrong: 12 },
  { big: 'metr', small: 'santimetr', N: 100, wrong: 10 },
  { big: 'kilogramm', small: 'gramm', N: 1000, wrong: 100 },
];

// p: { op: 'of', N, n, a, unit?, story? };  P — sonning a/n qismi
const part = (p) => (p.N / p.n) * p.a;
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];

export const misconceptions = [
  {
    id: 'q_one',
    kinds: BASIC,
    when: (p) => p.a > 1,
    result: (p) => [p.N / p.n, 1],
    where: 'Faqat bitta ulushni topdim',
    think: (p) => [`${p.N} ni ${p.n} ga bo'laman: ${p.N} : ${p.n} = ${p.N / p.n}`],
    hint: (p) =>
      `${p.N} : ${p.n} = ${p.N / p.n} — bu faqat <b>bitta</b> ulush. Bizga esa ${p.a} ta ulush kerak: ${p.N / p.n} × ${p.a} = ${part(p)}.`,
  },
  {
    id: 'q_swap',
    kinds: BASIC,
    when: (p) => p.a > 1 && p.N % p.a === 0,
    result: (p) => [(p.N / p.a) * p.n, 1],
    where: 'Surat va maxrajni almashtirdim',
    think: (p) => [`${p.N} ni ${p.a} ga bo'laman: ${p.N} : ${p.a} = ${p.N / p.a}`, `Keyin ${p.n} ga ko'paytiraman: ${(p.N / p.a) * p.n}`],
    hint: (p) =>
      `Maxraj (${p.n}) — butunni nechta teng bo'lakka bo'lishni bildiradi, surat (${p.a}) — shu bo'laklardan nechtasini olishni. ` +
      `Shuning uchun avval ${p.n} ga bo'lamiz: ${p.N} : ${p.n} = ${p.N / p.n}, keyin ${p.a} ga ko'paytiramiz: ${part(p)}.`,
  },
  {
    id: 'q_rest',
    kinds: BASIC,
    when: (p) => p.a < p.n,
    result: (p) => [p.N - part(p), 1],
    where: 'Qolgan qismini topib qo\'ydim',
    think: (p) => [`Bitta ulush: ${p.N} : ${p.n} = ${p.N / p.n}`, `${p.n - p.a} ta ulush: ${(p.N / p.n) * (p.n - p.a)}`],
    hint: (p) =>
      `${p.N / p.n} × ${p.n - p.a} = ${p.N - part(p)} — bu qolgan ${p.n - p.a} ta ulush. So'ralgani esa ${p.a} ta ulush: ` +
      `${p.N / p.n} × ${p.a} = ${part(p)}.`,
  },
  {
    id: 'q_no_div',
    kinds: BASIC,
    when: (p) => p.a > 1,
    result: (p) => [p.N * p.a, 1],
    where: "Bo'lishni unutib, ko'paytirdim",
    think: (p) => [`${p.N} ni ${p.a} ga ko'paytiraman: ${p.N * p.a}`],
    hint: (p) =>
      `Sonning qismi sonning o'zidan <b>kichik</b> bo'lishi kerak-ku: ${p.N} dan ${p.N * p.a} katta chiqdi! ` +
      `Avval ${p.n} ta teng bo'lakka bo'lamiz: ${p.N} : ${p.n} = ${p.N / p.n}, keyin ${p.a} ta bo'lak olamiz: ${part(p)}.`,
  },
  {
    // Bitta ulushni topishda bo'lish o'rniga ko'paytirish (24 ning ¼ qismi → 96).
    id: 'q_times',
    kinds: BASIC,
    when: (p) => p.a === 1,
    result: (p) => [p.N * p.n, 1],
    where: "Bo'lish o'rniga ko'paytirdim",
    think: (p) => [`${p.N} × ${p.n} = ${p.N * p.n}`],
    hint: (p) =>
      `Sonning qismi sonning o'zidan <b>kichik</b> bo'ladi, ${p.N * p.n} esa ${p.N} dan katta! ${p.N} ni ${p.n} ta teng bo'lakka <b>bo'lamiz</b>: ` +
      `${p.N} : ${p.n} = ${p.N / p.n}.`,
  },
  {
    // Maxrajni sondan ayirish (24 ning ¼ qismi → 20).
    id: 'q_minus',
    kinds: BASIC,
    when: (p) => p.a === 1 && p.N > p.n,
    result: (p) => [p.N - p.n, 1],
    where: 'Sondan maxrajni ayirdim',
    think: (p) => [`${p.N} − ${p.n} = ${p.N - p.n}`],
    hint: (p) =>
      `${pretty([1, p.n])} — bu ${p.n} ta teng bo'lakdan bittasi. ${p.N} ni ${p.n} ta teng bo'lakka bo'lamiz: ${p.N} : ${p.n} = ${p.N / p.n}. ` +
      `Ayirish emas, bo'lish kerak.`,
  },
  {
    // Kattaliklar: birliklar munosabatini adashtirish (1 soat = 100 minut, 1 sutka = 12 soat va h.k.).
    id: 'q_unit',
    kinds: ['matnli'],
    when: (p) => p.unit !== undefined && UNITS[p.unit].wrong % p.n === 0,
    result: (p) => [(UNITS[p.unit].wrong / p.n) * p.a, 1],
    where: "Birliklarni noto'g'ri almashtirdim",
    think: (p) => [`1 ${UNITS[p.unit].big} = ${UNITS[p.unit].wrong} ${UNITS[p.unit].small}`, `${UNITS[p.unit].wrong} : ${p.n} × ${p.a} = ${(UNITS[p.unit].wrong / p.n) * p.a}`],
    hint: (p) =>
      `1 ${UNITS[p.unit].big} = ${UNITS[p.unit].N} ${UNITS[p.unit].small}, ${UNITS[p.unit].wrong} emas! ` +
      `Demak: ${UNITS[p.unit].N} : ${p.n} × ${p.a} = ${part(p)} ${UNITS[p.unit].small}.`,
  },
  // --- qismi bo'yicha sonni topish: sonning a/n qismi P ga teng
  {
    id: 'w_part',
    kinds: NS,
    when: (p) => part(p) % p.n === 0,
    result: (p) => [(part(p) / p.n) * p.a, 1],
    where: 'Sonning qismini topib qo\'ydim',
    think: (p) => [`${part(p)} ning ${p.a}/${p.n} qismini topaman: ${part(p)} : ${p.n} × ${p.a} = ${(part(p) / p.n) * p.a}`],
    hint: (p) =>
      `Bu safar ${part(p)} — butun emas, uning <b>qismi</b>! ${p.a} ta ulush = ${part(p)}, demak bitta ulush = ${part(p)} : ${p.a} = ${part(p) / p.a}. ` +
      `Butun esa ${p.n} ta ulush: ${part(p) / p.a} × ${p.n} = ${p.N}.`,
  },
  {
    id: 'w_one',
    kinds: NS,
    when: (p) => p.a > 1,
    result: (p) => [part(p) / p.a, 1],
    where: 'Bitta ulushni topib to\'xtadim',
    think: (p) => [`Bitta ulush: ${part(p)} : ${p.a} = ${part(p) / p.a}`],
    hint: (p) => `${part(p) / p.a} — bu bitta ulush. Butun son esa ${p.n} ta ulushdan iborat: ${part(p) / p.a} × ${p.n} = ${p.N}.`,
  },
  {
    id: 'w_no_a',
    kinds: NS,
    when: (p) => p.a > 1,
    result: (p) => [part(p) * p.n, 1],
    where: "Suratga bo'lishni unutdim",
    think: (p) => [`${part(p)} ni ${p.n} ga ko'paytiraman: ${part(p) * p.n}`],
    hint: (p) =>
      `${part(p)} — bu bitta emas, ${p.a} ta ulush. Avval bitta ulushni topamiz: ${part(p)} : ${p.a} = ${part(p) / p.a}, ` +
      `keyin butunni: ${part(p) / p.a} × ${p.n} = ${p.N}.`,
  },
];

export function correct(p) {
  return p.kind === 'nostandart' ? [p.N, 1] : [part(p), 1];
}

const STORIES = [
  (p) => `Sinfda ${p.N} nafar o'quvchi bor. Ularning ${pretty([p.a, p.n])} qismi — qizlar. Sinfda nechta qiz bor?`,
  (p) => `Kitob ${p.N} betdan iborat. Men kitobning ${pretty([p.a, p.n])} qismini o'qidim. Necha bet o'qidim?`,
  (p) => `Bog'da ${p.N} tup daraxt bor. Ularning ${pretty([p.a, p.n])} qismi — olma daraxtlari. Bog'da nechta olma daraxti bor?`,
  (p) => `Ali ${p.N} ta yong'oq terdi va ularning ${pretty([p.a, p.n])} qismini ukasiga berdi. Ukasiga nechta yong'oq berdi?`,
];

function divisors(N, max) {
  const out = [];
  for (let d = 2; d <= max; d++) if (N % d === 0) out.push(d);
  return out;
}

function makeProblem(kind, int, opts) {
  const { maxN = 8, maxQ = 12, pUnit = 0.3 } = opts;
  if (kind === 'matnli' && int(0, 99) < Math.max(pUnit, 0.4) * 100) {
    // Kattalikning qismi: 1 soat = 60 minut va h.k.
    const unit = int(0, UNITS.length - 1);
    const ds = divisors(UNITS[unit].N, Math.max(4, maxN));
    const n = ds[int(0, ds.length - 1)];
    return { op: 'of', N: UNITS[unit].N, n, a: int(1, n - 1), unit };
  }
  const n = int(2, Math.max(3, maxN));
  const q = int(2, Math.max(3, maxQ));
  // 1-darajada ko'proq bitta ulush (a = 1); noma'lum sonda a ≥ 2.
  const lo = kind === 'nostandart' ? Math.min(2, n - 1) : 1;
  const a = int(0, 99) < pUnit * 100 && kind !== 'nostandart' ? 1 : int(lo, n - 1);
  // Sinfdagi o'quvchilar haqidagi masala faqat haqiqiy sinf o'lchamida (40 tagacha).
  const N = n * q;
  const story = kind === 'matnli' ? (N <= 40 ? int(0, STORIES.length - 1) : int(1, STORIES.length - 1)) : undefined;
  return { op: 'of', N, n, a, story };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.kind === 'nostandart'
      ? [`${p.a} ta ulush = ${part(p)}, bitta ulush: ${part(p)} : ${p.a} = ${part(p) / p.a}`, `Butun — ${p.n} ta ulush: ${part(p) / p.a} × ${p.n} = ${p.N}`]
      : [`Bitta ulush: ${p.N} : ${p.n} = ${p.N / p.n}`, `${p.a} ta ulush: ${p.N / p.n} × ${p.a} = ${part(p)}`],
  whereExtra: (p) => (p.kind === 'nostandart' ? "Ko'paytirishda adashdim" : "Bo'lishda adashdim"),
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') {
    if (p.unit !== undefined) {
      const u = UNITS[p.unit];
      return `📝 <b>Masala:</b> 1 ${u.big}ning ${pretty([p.a, p.n])} qismi necha ${u.small} bo'ladi?`;
    }
    return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0](p)}`;
  }
  if (p.kind === 'nostandart') {
    return `🧩 <b>Topishmoq:</b> qandaydir sonning ${pretty([p.a, p.n])} qismi ${part(p)} ga teng. Shu sonni topdim — u rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

export const answer = {
  input: 'int',
  example: '18',
  prompt: 'Javobni son bilan yozib yuboring (masalan: <b>18</b>).',
  invalid: "Javobni raqamlar bilan yozing, masalan: <b>18</b> 🙂",
  parse: M.parse,
  equal: M.answer.equal,
  format: M.format,
};

export function onCorrect() {
  return { note: '', extra: [] };
}

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') return [slot, { word: 'ning' }, { frac: [p.a, p.n] }, { op: '=' }, { frac: [part(p), 1] }];
  return [{ frac: [p.N, 1] }, { word: 'ning' }, { frac: [p.a, p.n] }, { op: '=' }, slot];
}

/** Ikki qator: butunni bo'laklarga bo'lish va kerakli bo'laklar (chatda bo'laklarga bo'lingan chiziq). */
export function picture(p) {
  const cells = '🟦'.repeat(p.a) + '⬜'.repeat(p.n - p.a);
  return [`${cells}  ${p.N} ni ${p.n} ta teng bo'lakka bo'lamiz: har biri ${p.N / p.n}`, `🟦 ${p.a} ta bo'lak: ${p.N / p.n} × ${p.a} = ${part(p)}`].join('\n');
}

export function pictureHint(p) {
  const cells = '🟦'.repeat(p.a) + '⬜'.repeat(p.n - p.a);
  return p.kind === 'nostandart'
    ? `${cells}  ${p.a} ta bo'lak = ${part(p)}, butun — ?`
    : `${cells}  butun — ${p.N}, ${p.a} ta bo'lak — ?`;
}

/** bars: 2 — to'liq yechim (har katakdagi qiymat bilan), 1 — javobsiz yordamchi rasm. */
export function visual(p, bars) {
  if (bars >= 2) return { tape: { n: p.n, a: p.a, total: p.N, cells: p.N / p.n, part: part(p) } };
  if (p.kind === 'nostandart') return { tape: { n: p.n, a: p.a, total: '?', part: part(p) } };
  return { tape: { n: p.n, a: p.a, total: p.N, part: '?' } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Maxraj nimani, surat nimani bildiradi?";

export function genericHint(p) {
  return p.kind === 'nostandart'
    ? "Avval bitta ulushni topamiz (qismni suratga bo'lamiz), keyin butunni (maxrajga ko'paytiramiz)."
    : "Avval bitta ulushni topamiz (maxrajga bo'lamiz), keyin kerakli ulushlarni (suratga ko'paytiramiz).";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const analyze = makeAnalyzer({
  wrong: /kichray|katta son|oson|tezroq/,
  marks: {
    share: /ulush|bitta bolak|bir bolak|bir qism|bitta qism|har bir/,
    divide: /bolamiz|bolib|bolinadi|bolish|taqsim|teng bolak/,
    count: /nechta|necha|soni|marta|kopaytir|olamiz/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)|surat.{0,40}(nechta|olin|ulush)/,
    piece: /bolak|qism|ulush/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|yongoq/,
  },
  deep: (h) => h.meaning || (h.share && (h.count || h.divide)) || (h.divide && h.count && h.piece),
  partial: ['share', 'divide', 'count', 'analogy'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega sonning qismini topish uchun avval maxrajga bo'lib, keyin suratga ko'paytiramiz?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega avval maxrajga bo'lib, keyin suratga ko'paytiramiz? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega avval maxrajga bo'lib, keyin suratga ko'paytirishimizni o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: yong'oqlarni teng uyumlarga bo'lishni o'ylab ko'ring 🌰</i>",
  options: whyOptions([
    { id: 'deep', text: 'Avval bitta ulushni topamiz' },
    { id: 'rule', text: 'Qoida shunaqa, shunday qilinadi' },
    { id: 'bad1', text: 'Shunda son kichrayadi' },
    { id: 'bad2', text: 'Katta sonni doim bo\'lamiz' },
  ]),
  deep: (p) =>
    `💡 Tushundim! Maxraj ${p.n} — butunni nechta teng bo'lakka bo'lishni bildiradi: ${p.N} : ${p.n} = ${p.N / p.n} — bu bitta ulush. ` +
    `Surat ${p.a} — shunday ulushlardan nechtasini olishni bildiradi: ${p.N / p.n} × ${p.a} = ${part(p)}!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nYong'oqlarni teng uyumlarga bo'lishni o'ylab ko'ring 🌰",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — maxraj va surat nimani bildiryapti?",
  analyze,
  echo: () => "💡 Demak, siz aytyapsizki: avval <b>bitta ulushni</b> topamiz (maxrajga bo'lamiz), keyin <b>nechta ulush</b> kerak bo'lsa, shuncha marta olamiz!",
  partial: "To'g'ri yo'ldasiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Yong'oqlarni teng uyumlarga bo'lishni o'ylab, yana yozib ko'ring 🌰",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: maxraj nimani, surat nimani bildiradi?",
  probe: () => "Sonning qismini topish uchun avval <b>bitta ulush</b> qancha ekanini bilish kerakmi?",
  probeOptions: [
    { id: 'yes', text: 'Ha, kerak' },
    { id: 'no', text: "Yo'q, kerak emas" },
  ],
  probeRight: 'yes',
  probeOk: "💡 Aha! Avval bitta ulushni topamiz, keyin shunday ulushlardan nechtasi kerak bo'lsa, shuncha marta olamiz! Rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nHar bir katakda bitta ulush turibdi-ku!",
  explainMyself: (p) =>
    `Men shunday tushundim: maxraj ${p.n} — butunni ${p.n} ta teng bo'lakka bo'lamiz, bitta bo'lak — ulush. ` +
    `Surat ${p.a} — shunday ulushlardan ${p.a} tasini olamiz. Shuning uchun avval bo'lamiz, keyin ko'paytiramiz 🌰`,
  samples: {
    deep: [
      "avval bitta ulushni topamiz keyin nechta ulush kerakligiga ko'paytiramiz",
      "maxraj nechta teng bo'lakka bo'linganini bildiradi",
      'аввал битта улушни топамиз, кейин нечтасини оламиз',
    ],
    partial: ["24 ni 4 ga bo'lamiz", 'нечта бўлак оламиз'],
    rule: ['qoida shunaqa', 'қоида шунақа'],
    wrong: ['shunda son kichrayadi', 'катта сон ютади'],
    unknown: ['bilmadim', 'ok'],
  },
};

