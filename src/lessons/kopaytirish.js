// 4-sinf, 11-modul "Kasrlar bilan amallar", 5-dars:
// kasrni natural songa ko'paytirish (darslik: I.V. Repyova, 3-qism, 99–100-darslar).
// Masala: a/n × k. Javob: (a·k)/n — kerak bo'lsa aralash son ko'rinishida.

import { makeAnalyzer } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';
import { pretty } from '../fraction.js';

export const id = '4.11.5';
export const grade = 4;
export const module = '4.11';
export const title = "Kasrni songa ko'paytirish";
export const short = "Kasrni songa ko'paytirish";

export const goals = [
  "Kasrni songa ko'paytirasiz: suratni shu songa ko'paytirasiz, maxraj o'zgarmaydi.",
  "Ko'paytirish — bir xil kasrni bir necha marta qo'shish ekanini tushunasiz va tushuntirasiz.",
  "Javob noto'g'ri kasr chiqsa, uni aralash son qilib yozasiz.",
  "Masalalarni yechasiz va noma'lum ko'paytuvchini topasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  "Ko'paytiradigan Bilmasvoy",
  "Ko'paytirish bilimdoni Bilmasvoy",
  "Ko'paytirish ustasi Bilmasvoy",
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Noma'lum ko'paytuvchini topish" };

export const levels = {
  1: { minN: 3, maxN: 8, maxK: 3, proper: true, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { minN: 3, maxN: 9, maxK: 4, proper: false, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { minN: 3, maxN: 10, maxK: 5, proper: false, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// p: { op: '×', a, n, k }
const F = (p) => [p.a, p.n];
const R = (p) => [p.a * p.k, p.n];
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];

export const misconceptions = [
  {
    id: 'ml_both',
    kinds: BASIC,
    result: (p) => [p.a * p.k, p.n * p.k],
    where: "Maxrajni ham ko'paytirib yubordim",
    think: (p) => [`Suratni ko'paytiraman: ${p.a} × ${p.k} = ${p.a * p.k}`, `Maxrajni ham: ${p.n} × ${p.k} = ${p.n * p.k}`],
    hint: (p) =>
      `${p.a}/${p.n} × ${p.k} — bu ${p.a}/${p.n} ni ${p.k} marta qo'shish. Bo'laklar soni ${p.k} marta ko'payadi, ` +
      `lekin har bir bo'lak o'sha-o'sha ${p.n} dan biri — maxraj o'zgarmaydi, ${p.n} bo'lib qoladi.`,
  },
  {
    id: 'ml_den',
    kinds: BASIC,
    result: (p) => [p.a, p.n * p.k],
    where: "Faqat maxrajni ko'paytirdim",
    think: (p) => [`Maxrajni ko'paytiraman: ${p.n} × ${p.k} = ${p.n * p.k}`, `Surat: ${p.a}`],
    hint: (p) =>
      `Maxrajni ko'paytirsak, bo'laklar ${p.k} marta <b>kichrayib</b> ketadi — javob kamayib qoladi! ` +
      `Ko'paytirganda esa ko'proq bo'lishi kerak: bo'laklar soni ko'payadi, ya'ni surat ${p.k} marta ortadi.`,
  },
  {
    id: 'ml_add',
    kinds: BASIC,
    when: (p) => p.a + p.k !== p.a * p.k,
    result: (p) => M.shaped(0, p.a + p.k, p.n),
    where: "Ko'paytirish o'rniga qo'shdim",
    think: (p) => [`Suratga ${p.k} ni qo'shaman: ${p.a} + ${p.k} = ${p.a + p.k}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `${p.k} ga ko'paytirish — ${p.a} ta bo'lakni ${p.k} marta olish: ${Array(p.k).fill(p.a).join(' + ')} = ${p.a * p.k} bo'lak.`,
  },
  // --- noma'lum ko'paytuvchi: a/n × ? = c/n  (? = k)
  {
    id: 'nk_sub',
    kinds: NS,
    result: (p) => [p.a * p.k - p.a, 1],
    where: "Bo'lish o'rniga ayirdim",
    think: (p) => [`Suratlarni ayiraman: ${p.a * p.k} − ${p.a} = ${p.a * p.k - p.a}`],
    hint: (p) =>
      `${p.a} ta bo'lakni necha marta olsak, ${p.a * p.k} ta bo'ladi? Buni bo'lish bilan topamiz: ${p.a * p.k} : ${p.a} = ${p.k}.`,
  },
  {
    id: 'nk_copy',
    kinds: NS,
    result: (p) => [p.a * p.k, 1],
    where: "Suratni ko'chirib qo'ydim",
    think: (p) => [`Natijaning surati — ${p.a * p.k}`, `Demak, noma'lum ham ${p.a * p.k}`],
    hint: (p) =>
      `Tekshirib ko'raylik: ${p.a}/${p.n} × ${p.a * p.k} = ${p.a * p.a * p.k}/${p.n} — ${p.a * p.k}/${p.n} emas. ` +
      `Noma'lum ko'paytuvchi = ko'paytma : ma'lum ko'paytuvchi: ${p.a * p.k} : ${p.a} = ${p.k}.`,
  },
  {
    id: 'nk_frac',
    kinds: NS,
    result: (p) => M.shaped(0, p.a * p.k, p.n),
    where: 'Javobni kasr qilib yozdim',
    think: (p) => [`Noma'lum — bu ${p.a * p.k}/${p.n} bo'lsa kerak`],
    hint: (p) =>
      `${p.a}/${p.n} ni necha <b>marta</b> olishni topyapmiz — bu butun son bo'ladi. ${p.a} bo'lak × ? = ${p.a * p.k} bo'lak, demak ? = ${p.k}.`,
  },
];

export function correct(p) {
  return p.kind === 'nostandart' ? [p.k, 1] : R(p);
}

const STORIES = [
  (x, k) => `Bir stakanga ${x} litr sharbat sig'adi. ${k} ta shunday stakanga necha litr sharbat sig'adi?`,
  (x, k) => `Ali har kuni ${x} soat kitob o'qiydi. ${k} kunda necha soat kitob o'qiydi?`,
  (x, k) => `Bitta lentaning uzunligi ${x} metr. ${k} ta shunday lenta necha metr bo'ladi?`,
  (x, k) => `Har bir bolaga ${x} pitsa berildi. ${k} ta bolaga jami necha pitsa berildi?`,
];

function makeProblem(kind, int, opts) {
  const { minN = 3, maxN = 9, maxK = 4, proper = false } = opts;
  const n = int(Math.max(3, minN), Math.max(minN, maxN));
  const k = int(2, Math.max(2, maxK));
  // Noma'lum ko'paytuvchini topishda a ≥ 2 (a = 1 bo'lsa, "suratni ko'chirish" xatosi to'g'ri javobga teng chiqadi).
  const lo = kind === 'nostandart' ? 2 : 1;
  const hi = proper ? Math.max(lo, Math.floor((n - 1) / k)) : n - 1;
  const a = int(lo, Math.max(lo, hi));
  return { op: '×', a, n, k, story: kind === 'matnli' ? int(0, STORIES.length - 1) : undefined };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.kind === 'nostandart'
      ? [`Noma'lum ko'paytuvchi = ko'paytma : ma'lum ko'paytuvchi`, `Bo'laklar: ${p.a * p.k} : ${p.a} = ${p.k}`]
      : [`${p.a}/${p.n} ni ${p.k} marta qo'shaman — bo'laklar: ${p.a} × ${p.k} = ${p.a * p.k}`, `Maxraj o'zgarmaydi: ${p.n}`],
  whereExtra: (p) => (p.kind === 'nostandart' ? "Bo'lishda adashdim" : "Suratni noto'g'ri ko'paytirdim"),
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0](M.prettyMixed(F(p)), p.k)}`;
  if (p.kind === 'nostandart') {
    // Natija noto'g'ri kasr ko'rinishida — bo'laklar sonini solishtirish oson bo'lsin.
    return `🧩 <b>Topishmoq:</b> ${pretty(F(p))} × <b>?</b> = ${pretty(R(p))}\nKasrni nechaga ko'paytirsak, tenglik to'g'ri bo'ladi? Men topgan son rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

// Noma'lum ko'paytuvchi — butun son, qolgan javoblar — aralash son yoki kasr.
export const answer = { ...M.answer, input: (r) => (r?.kind === 'nostandart' ? 'int' : 'mixed') };
export const onCorrect = M.onCorrect;

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') return [{ frac: F(p) }, { op: '×' }, slot, { op: '=' }, { frac: R(p) }];
  return [{ frac: F(p) }, { op: '×' }, { frac: [p.k, 1] }, { op: '=' }, slot];
}

/** Uch qator: bitta kasr, k ta nusxasi va natija (chatda pitsalarga aylanadi). */
export function picture(p) {
  const one = M.bars(F(p), '🟦');
  return [`${one}  bitta kasr`, `${Array(p.k).fill(one).join(' + ')}  ${p.k} marta`, `${M.bars(R(p), '🟩')}  jami`].join('\n');
}

/** Javobni oshkor qilmaydigan rasm. Noma'lum ko'paytuvchida nusxalar sonini ko'rsatmaymiz. */
export function pictureHint(p) {
  const [one, copies, result] = picture(p).split('\n');
  return p.kind === 'nostandart' ? [one, result].join('\n') : copies;
}

/** bars: 3 — to'liq rasm, 2 — noma'lumli yordamchi rasm, 1 — natijasiz nusxalar. */
export function visual(p, bars) {
  if (bars === 2) return { piles: { terms: [M.pile(F(p), 'a'), { hidden: true }, M.pile(R(p), 'r')], ops: ['×', '='] } };
  const copies = Array.from({ length: p.k }, () => M.pile(F(p), 'a'));
  const ops = Array(p.k - 1).fill('+');
  if (bars >= 3) return { piles: { terms: [...copies, M.pile(R(p), 'r')], ops: [...ops, '='] } };
  return { piles: { terms: copies, ops } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Surat va maxrajni alohida tekshiring.";

export function genericHint(p) {
  return p.kind === 'nostandart'
    ? "Noma'lum ko'paytuvchini topish uchun ko'paytmani ma'lum ko'paytuvchiga bo'lamiz."
    : "Kasrni songa ko'paytirganda surat songa ko'paytiriladi, maxraj o'zgarmaydi.";
}

const analyze = makeAnalyzer({
  wrong: /katta son|qiyin|maxrajni ham kopaytir|maxraj(lar)? ham kopay|maxrajni ham kopay/,
  marks: {
    piece: /bolak|bolag|qism|parcha|tilim|ulush/,
    size: /kattalig|katta(lashm|bolm)|olcham|hajm|bir xil|teng|ozgarma|kichray|kichik bolm|ozi ozgar/,
    count: /soni|sonin|nechta|sanog|kopayadi|kopaytir/,
    repeat: /marta|takror|qayta qosh|ketma-ket qosh|qoshish|qoshamiz|qoshsak/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)|butun.{0,30}(bolin|bolak)|nechta bolakka/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|piroq|stakan/,
  },
  deep: (h) => h.meaning || (h.piece && h.size) || (h.analogy && h.size) || (h.repeat && h.piece),
  partial: ['piece', 'count', 'analogy', 'repeat'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan|maxraj.{0,20}ozgarma/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega kasrni songa ko'paytirganda maxraj o'zgarmaydi?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega ko'paytirganda maxraj o'zgarmaydi? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega kasrni songa ko'paytirganda maxraj o'zgarmasligini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: bir xil bo'laklarni bir necha marta olish haqida o'ylab ko'ring 🍕</i>",
  options: whyOptions([
    { id: 'deep', text: "Bo'laklar soni ko'payadi, xolos" },
    { id: 'rule', text: "Qoida shunaqa, maxraj o'zgarmaydi" },
    { id: 'bad1', text: "Maxrajni ko'paytirish qiyin" },
    { id: 'bad2', text: 'Katta son har doim yutadi' },
  ]),
  deep: (p) =>
    `💡 Tushundim! ${p.a}/${p.n} × ${p.k} — bu ${p.a}/${p.n} ni ${p.k} marta qo'shish. Bo'laklar soni ${p.k} marta ko'payadi, ` +
    `lekin har bir bo'lak o'sha-o'sha — butunning ${p.n} dan biri. Shuning uchun maxraj o'zgarmaydi!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nBir xil bo'laklarni bir necha marta olishni o'ylab ko'ring 🍕",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — bo'laklarning kattaligi o'zgardimi?",
  analyze,
  echo: () =>
    "💡 Demak, siz aytyapsizki: ko'paytirganda bo'laklarning <b>soni</b> ko'payadi, <b>kattaligi</b> esa o'zgarmaydi. Shuning uchun maxraj o'sha-o'sha qoladi!",
  partial: "Bo'laklar haqida to'g'ri gapiryapsiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Bir xil bo'laklarni bir necha marta olishni o'ylab, yana yozib ko'ring 🍕",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: bo'laklar soni va kattaligi haqida.",
  probe: () => "Kasrni songa ko'paytirganda har bir bo'lakning <b>kattaligi</b> o'zgaradimi?",
  probeOptions: [
    { id: 'yes', text: "Ha, o'zgaradi" },
    { id: 'no', text: "Yo'q, o'zgarmaydi" },
  ],
  probeRight: 'no',
  probeOk: "💡 Aha! Bo'laklar o'sha-o'sha kattalikda qoladi, faqat soni ko'payadi — shuning uchun maxraj o'zgarmaydi! Rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nHamma bo'laklar bir xil kattalikda-ku!",
  explainMyself: (p) =>
    `Men shunday tushundim: ${p.a}/${p.n} × ${p.k} = ${Array(p.k).fill(`${p.a}/${p.n}`).join(' + ')}. Biz bir xil bo'laklarni ko'proq oldik, ` +
    `lekin butunni qaytadan bo'lmadik. Shuning uchun maxraj o'zgarmaydi — ${p.n} bo'lib qoladi 🍕`,
  samples: {
    deep: ["bo'laklar kattaligi o'zgarmaydi, faqat soni ko'payadi", "2/7 ni 3 marta qo'shsak bo'laklar ko'payadi", 'бўлаклар катталиги ўзгармайди'],
    partial: ["pitsa bo'laklarini olamiz", 'кўп марта олдик'],
    rule: ['qoida shunaqa', "maxraj o'zgarmaydi", 'қоида шунақа'],
    wrong: ["maxrajni ham ko'paytiramiz", 'махражни ҳам кўпайтирамиз'],
    unknown: ['bilmadim', 'ok'],
  },
};
