// 4-sinf, 10-modul "Kasr tushunchasi", 2-dars:
// to'g'ri va noto'g'ri kasrlar, aralash kasrlar; noto'g'ri kasrdan butun qismni ajratish va aralash kasrni
// noto'g'ri kasrga aylantirish (darslik: I.V. Repyova, 3-qism, 79–80, 82–83-darslar).
//
// p: { op: 'toMixed' | 'toImproper', w, a, n } — son: w a/n = (w·n + a)/n.
// Javobning qiymatigina emas, shakli ham tekshiriladi (answer.checkForm).

import { makeAnalyzer } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';
import { pretty } from '../fraction.js';

export const id = '4.10.2';
export const grade = 4;
export const module = '4.10';
export const title = "Noto'g'ri kasr va aralash son";
export const short = "Noto'g'ri kasr ↔ aralash son";

export const goals = [
  "To'g'ri va noto'g'ri kasrni ajratasiz: surat maxrajdan kichik bo'lsa — to'g'ri kasr, teng yoki katta bo'lsa — noto'g'ri kasr.",
  "Noto'g'ri kasrdan butunlarni ajratasiz: suratni maxrajga bo'lasiz; bo'linma — butunlar soni, qoldiq — yangi surat.",
  "Aralash sonni noto'g'ri kasrga aylantirasiz: butunni maxrajga ko'paytirib, suratni qo'shasiz.",
  "Nega bo'laklar ko'p bo'lsa, ulardan butun pitsalar yig'ilishini pitsa rasmida tushuntirasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Butun ajratadigan Bilmasvoy',
  'Aralash son bilimdoni Bilmasvoy',
  'Aralash son ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Noma'lum sonni topish" };

export const levels = {
  1: { maxN: 5, maxW: 3, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { maxN: 8, maxW: 5, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { maxN: 10, maxW: 9, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

const num = (p) => p.w * p.n + p.a;
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];
const imp = (top, n) => M.shaped(0, top, n); // noto'g'ri kasr shaklida
const int = (k) => [k, 1];

export const misconceptions = [
  // --- noto'g'ri kasr → aralash son
  {
    id: 'c_swap',
    kinds: BASIC,
    op: 'toMixed',
    when: (p) => p.a >= 1 && p.w < p.n && p.a !== p.w,
    result: (p) => M.shaped(p.a, p.w, p.n),
    where: 'Butun va suratni almashtirdim',
    think: (p) => [`${num(p)} : ${p.n} = ${p.w} (qoldiq ${p.a})`, `Qoldiqni butun, bo'linmani surat qilib yozaman`],
    hint: (p) =>
      `${num(p)} : ${p.n} = ${p.w}, qoldiq ${p.a}. Bo'linma ${p.w} — nechta butun pitsa yig'ilganini, qoldiq ${p.a} — ortib qolgan bo'laklarni bildiradi. ` +
      `Demak, ${p.w} butun va ${p.a}/${p.n}.`,
  },
  {
    id: 'c_rem_den',
    kinds: BASIC,
    op: 'toMixed',
    when: (p) => p.w >= 2 && p.a >= 1 && p.a < p.w,
    result: (p) => M.shaped(p.w, p.a, p.w),
    where: 'Maxrajga bo\'linmani yozdim',
    think: (p) => [`${num(p)} : ${p.n} = ${p.w} (qoldiq ${p.a})`, `Maxrajga ${p.w} ni yozaman`],
    hint: (p) => `Bo'laklarning kattaligi o'zgarmaydi — ular hali ham ${p.n} tadan biri. Shuning uchun maxraj ${p.n} bo'lib qoladi: ${p.w} ${p.a}/${p.n}.`,
  },
  {
    id: 'c_keep_num',
    kinds: BASIC,
    op: 'toMixed',
    result: (p) => M.shaped(p.w, num(p), p.n),
    where: "Suratni o'zgartirmay qoldirdim",
    think: (p) => [`${num(p)} : ${p.n} = ${p.w}`, `Suratni o'zgartirmayman: ${num(p)}/${p.n}`],
    hint: (p) =>
      `${p.w} ta butun pitsa yig'ish uchun ${p.w} × ${p.n} = ${p.w * p.n} ta bo'lakni ishlatdik. Bu bo'laklar endi butun pitsalarga aylandi — ularni suratdan ayiramiz: ` +
      `${num(p)} − ${p.w * p.n} = ${p.a}.`,
  },
  {
    // Matnli: bo'laklar sonini javob deb yozish.
    id: 'c_count',
    kinds: ['matnli'],
    op: 'toMixed',
    result: (p) => int(num(p)),
    where: "Bo'laklar sonini javob qildim",
    think: (p) => [`Stolda ${num(p)} ta bo'lak bor`, `Javob: ${num(p)}`],
    hint: (p) => `${num(p)} — bu bo'laklar soni, pitsalar soni emas. Har ${p.n} ta bo'lak bitta butun pitsa: ${num(p)} : ${p.n} = ${p.w}, qoldiq ${p.a}.`,
  },
  // --- aralash son → noto'g'ri kasr
  {
    id: 'i_add',
    kinds: BASIC,
    op: 'toImproper',
    result: (p) => imp(p.w + p.a, p.n),
    where: "Butunni suratga qo'shdim",
    think: (p) => [`Butunni suratga qo'shaman: ${p.w} + ${p.a} = ${p.w + p.a}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `${p.w} butun — bu ${p.w} ta bo'lak emas, ${p.w} ta butun pitsa! Har birida ${p.n} ta bo'lak bor: ${p.w} × ${p.n} = ${p.w * p.n}. ` +
      `Yana ${p.a} bo'lak: ${p.w * p.n} + ${p.a} = ${num(p)}.`,
  },
  {
    id: 'i_no_a',
    kinds: BASIC,
    op: 'toImproper',
    result: (p) => imp(p.w * p.n, p.n),
    where: "Suratni qo'shishni unutdim",
    think: (p) => [`Butunni maxrajga ko'paytiraman: ${p.w} × ${p.n} = ${p.w * p.n}`],
    hint: (p) => `${p.w * p.n} — bu faqat butun pitsalardagi bo'laklar. Yana ${p.a} ta bo'lak bor edi: ${p.w * p.n} + ${p.a} = ${num(p)}.`,
  },
  {
    id: 'i_wrong_pair',
    kinds: BASIC,
    op: 'toImproper',
    result: (p) => imp(p.w * p.a + p.n, p.n),
    where: "Butunni suratga ko'paytirdim",
    think: (p) => [`Butunni suratga ko'paytiraman: ${p.w} × ${p.a} = ${p.w * p.a}`, `Maxrajni qo'shaman: ${p.w * p.a} + ${p.n} = ${p.w * p.a + p.n}`],
    hint: (p) =>
      `Har bir butun pitsada ${p.n} ta bo'lak bor — shuning uchun butunni <b>maxrajga</b> ko'paytiramiz: ${p.w} × ${p.n} = ${p.w * p.n}, ` +
      `keyin suratni qo'shamiz: ${p.w * p.n} + ${p.a} = ${num(p)}.`,
  },
  {
    // Matnli: faqat qo'shimcha bo'laklarni sanash.
    id: 'i_only_part',
    kinds: ['matnli'],
    op: 'toImproper',
    result: (p) => imp(p.a, p.n),
    where: "Faqat ortiqcha bo'laklarni sanadim",
    think: (p) => [`Qo'shimcha bo'laklar: ${p.a}`],
    hint: (p) => `Butun pitsalarni ham bo'laklarga aylantiramiz: ${p.w} × ${p.n} = ${p.w * p.n} bo'lak, yana ${p.a} bo'lak — jami ${num(p)}.`,
  },
  // --- noma'lumni topish: □/n = w a/n (surat) yoki num/n = w □/n (kasr qismining surati)
  {
    id: 'ns_add',
    kinds: NS,
    op: 'toImproper',
    result: (p) => int(p.w + p.a),
    where: "Butunni suratga qo'shdim",
    think: (p) => [`${p.w} + ${p.a} = ${p.w + p.a}`],
    hint: (p) => `Har bir butunda ${p.n} ta bo'lak: ${p.w} × ${p.n} = ${p.w * p.n}, yana ${p.a} ta — jami ${num(p)} ta bo'lak.`,
  },
  {
    id: 'ns_no_a',
    kinds: NS,
    op: 'toImproper',
    result: (p) => int(p.w * p.n),
    where: "Suratni qo'shishni unutdim",
    think: (p) => [`${p.w} × ${p.n} = ${p.w * p.n}`],
    hint: (p) => `${p.w * p.n} ta bo'lak — faqat butunlarda. Yana ${p.a} ta bo'lakni qo'shamiz: ${num(p)}.`,
  },
  {
    id: 'ns_pair',
    kinds: NS,
    op: 'toImproper',
    result: (p) => int(p.w * p.a + p.n),
    where: "Butunni suratga ko'paytirdim",
    think: (p) => [`${p.w} × ${p.a} + ${p.n} = ${p.w * p.a + p.n}`],
    hint: (p) => `Butunni maxrajga ko'paytiramiz: ${p.w} × ${p.n} = ${p.w * p.n}, keyin suratni qo'shamiz: ${num(p)}.`,
  },
  {
    id: 'np_one',
    kinds: NS,
    op: 'toMixed',
    when: (p) => p.w >= 2,
    result: (p) => int(num(p) - p.n),
    where: 'Faqat bitta butunni ayirdim',
    think: (p) => [`Bitta butunni ajrataman: ${num(p)} − ${p.n} = ${num(p) - p.n}`],
    hint: (p) => `${p.w} ta butun ajratilgan — demak, ${p.w} × ${p.n} = ${p.w * p.n} ta bo'lakni ayiramiz: ${num(p)} − ${p.w * p.n} = ${p.a}.`,
  },
  {
    id: 'np_copy',
    kinds: NS,
    op: 'toMixed',
    result: (p) => int(num(p)),
    where: "Suratni ko'chirib qo'ydim",
    think: (p) => [`Surat ${num(p)} edi — o'shani yozaman`],
    hint: (p) => `Butunlarga ketgan bo'laklarni suratdan ayiramiz: ${num(p)} − ${p.w} × ${p.n} = ${p.a}.`,
  },
  {
    id: 'np_w',
    kinds: NS,
    op: 'toMixed',
    when: (p) => num(p) - p.w > 0,
    result: (p) => int(num(p) - p.w),
    where: 'Butunni suratdan ayirdim',
    think: (p) => [`${num(p)} − ${p.w} = ${num(p) - p.w}`],
    hint: (p) => `${p.w} butun — bu ${p.w} ta bo'lak emas, ${p.w} × ${p.n} = ${p.w * p.n} ta bo'lak. ${num(p)} − ${p.w * p.n} = ${p.a}.`,
  },
];

export function correct(p) {
  if (p.kind === 'nostandart') return p.op === 'toImproper' ? int(num(p)) : int(p.a);
  return p.op === 'toMixed' ? M.shaped(p.w, p.a, p.n) : imp(num(p), p.n);
}

const STORIES = {
  toMixed: [
    (p) => `Har bir pitsa ${p.n} ta teng bo'lakka bo'lingan. Stolda shunday ${num(p)} ta bo'lak bor. Bu necha butun pitsa va qancha bo'lak? Javobni aralash son bilan yozing.`,
    (p) => `Har bir tort ${p.n} ta teng bo'lakka kesilgan. Bayramga ${num(p)} ta bo'lak olib kelindi. Bu qancha tort? Javobni aralash son bilan yozing.`,
    (p) => `Qutiga ${p.n} tadan olma joylanadi. ${num(p)} ta olma necha quti bo'ladi? Javobni aralash son bilan yozing (to'lmagan quti — kasr qism).`,
  ],
  toImproper: [
    (p) => `Stolda ${p.w} ta butun pitsa va yana ${pretty([p.a, p.n])} pitsa bor. Har bir pitsa ${p.n} ta teng bo'lakka bo'lingan. Stolda jami qancha pitsa bor? Javobni maxraji ${p.n} bo'lgan noto'g'ri kasr bilan yozing.`,
    (p) => `Onam ${M.prettyMixed([num(p), p.n])} tort pishirdi, har bir tort ${p.n} ta teng bo'lakka kesildi. Shu sonni maxraji ${p.n} bo'lgan noto'g'ri kasr bilan yozing.`,
    (p) => `Ali ${M.prettyMixed([num(p), p.n])} soat yugurdi. Shu vaqtni maxraji ${p.n} bo'lgan noto'g'ri kasr bilan yozing.`,
  ],
};

function makeProblem(kind, int0, opts, forcedOp) {
  const { maxN = 8, maxW = 5 } = opts;
  const op = forcedOp || (int0(0, 1) ? 'toMixed' : 'toImproper');
  const n = int0(2, Math.max(3, maxN));
  const w = int0(1, Math.max(1, maxW));
  // Butun ajratganda ba'zan kasr qism bo'lmaydi (15/5 = 3); qolgan hollarda a ≥ 1.
  const a = op === 'toMixed' && kind === 'mashq' && int0(0, 99) < 12 ? 0 : int0(1, n - 1);
  return { op, w, a, n, story: kind === 'matnli' ? int0(0, STORIES[op].length - 1) : undefined };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.op === 'toMixed'
      ? [`${num(p)} : ${p.n} = ${p.w}, qoldiq ${p.a}`, `Bo'linma — butun qism (${p.w}), qoldiq — surat (${p.a}), maxraj o'zgarmaydi (${p.n})`]
      : [`Butunni maxrajga ko'paytiraman: ${p.w} × ${p.n} = ${p.w * p.n}`, `Suratni qo'shaman: ${p.w * p.n} + ${p.a} = ${num(p)}`],
  whereExtra: (p) => (p.op === 'toMixed' ? "Bo'lishda adashdim" : "Ko'paytirishda adashdim"),
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.op][p.story ?? 0](p)}`;
  if (p.kind === 'nostandart') {
    return p.op === 'toImproper'
      ? `🧩 <b>Topishmoq:</b> <b>?</b>/${p.n} = ${M.prettyMixed([num(p), p.n])}\nSuratda qaysi son turishi kerak? Men topgan son rasmda <b>?</b> o'rnida turibdi.`
      : `🧩 <b>Topishmoq:</b> ${pretty([num(p), p.n])} = ${p.w} <b>?</b>/${p.n}\nKasr qismining suratida qaysi son turishi kerak? Men topgan son rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

export const answer = {
  input: (r) => (r?.kind === 'nostandart' ? 'int' : r?.op === 'toImproper' ? 'fraction' : 'mixed'),
  example: (r) => (r?.kind === 'nostandart' ? '17' : r?.op === 'toImproper' ? '17/5' : '3 2/5'),
  prompt: (r) =>
    r?.kind === 'nostandart'
      ? 'Noma\'lum sonni yozib yuboring (masalan: <b>17</b>).'
      : r?.op === 'toImproper'
        ? "Noto'g'ri kasr ko'rinishida yozib yuboring (masalan: <b>17/5</b>)."
        : "Aralash son ko'rinishida yozib yuboring (masalan: <b>3 2/5</b>).",
  invalid: "Javobni raqamlar bilan yozing: aralash son <b>3 2/5</b>, kasr <b>17/5</b> yoki son <b>17</b> 🙂",
  parse: M.parse,
  equal: M.answer.equal,
  format: M.format,
  /** Qiymati to'g'ri, lekin so'ralgan shaklda yozilmagan bo'lsa — tushuntirish (xato hisoblanmaydi). */
  checkForm(ans, right, r) {
    if (r.kind === 'nostandart' || ans[1] === 0 || !M.answer.equal(ans, right)) return null;
    const mixedWritten = ans.length === 4 && ans[2] > 0;
    if (r.op === 'toMixed') {
      if (ans[1] === 1 || (mixedWritten && ans[3] < ans[1])) return null;
      if (mixedWritten) return `Son to'g'ri 👍 Lekin kasr qismi ${ans[3]}/${ans[1]} hali ham noto'g'ri kasr — undan yana butun ajratsa bo'ladi. Qaytadan yozib ko'ring 🙂`;
      return `Son to'g'ri 👍 Lekin siz uni hali ham noto'g'ri kasr qilib yozdingiz. Butun qismini ajratib, <b>aralash son</b> ko'rinishida yozing (masalan: <b>3 2/5</b>) 🙂`;
    }
    if (mixedWritten) return `Son to'g'ri 👍 Lekin siz uni aralash son qilib yozdingiz. <b>Noto'g'ri kasr</b> ko'rinishida yozing (masalan: <b>17/5</b>) 🙂`;
    if (ans[1] !== r.n) return `Son to'g'ri 👍 Lekin maxrajni o'zgartirmang — u ${r.n} bo'lishi kerak 🙂`;
    return null;
  },
};

export function onCorrect() {
  return { note: '', extra: [] };
}

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') {
    // Noma'lum — kasrning surati: "?" maxraj ustida turadi.
    const top = value ? { color } : { color: 'question', q: true };
    const x = value ? value[0] : '?';
    return p.op === 'toImproper'
      ? [{ ...top, frac: [x, p.n] }, { op: '=' }, M.token(M.shaped(p.w, p.a, p.n))]
      : [{ frac: [num(p), p.n] }, { op: '=' }, { ...top, whole: p.w, frac: [x, p.n] }];
  }
  if (p.op === 'toMixed') return [{ frac: [num(p), p.n] }, { op: '=' }, slot];
  return [M.token(M.shaped(p.w, p.a, p.n)), { op: '=' }, slot];
}

/** Bitta qator: sonning o'zi pitsalarda (chatda pitsalarga aylanadi). */
export function picture(p) {
  return `${M.bars([num(p), p.n], '🟦')}  ${num(p)} ta bo'lak = ${p.w} ta butun pitsa${p.a ? ` va ${p.a} bo'lak` : ''}`;
}

/** Javobni oshkor qilmaydigan maslahat (rasmsiz). */
export function pictureHint(p) {
  return p.op === 'toMixed'
    ? `Har bir butun pitsa ${p.n} ta bo'lakdan iborat. ${num(p)} ta bo'lakdan nechta butun pitsa yig'iladi va nechta bo'lak ortib qoladi?`
    : `Har bir butun pitsada ${p.n} ta bo'lak bor. ${p.w} ta butun pitsada nechta bo'lak bor? Unga yana ${p.a} ta bo'lakni qo'shing.`;
}

export function visual(p) {
  return { piles: { terms: [M.pile([num(p), p.n], 'a')], ops: [] } };
}

export const whereRetry = 'Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Butun qism, surat va maxrajni alohida tekshiring.';

export function genericHint(p) {
  return p.op === 'toMixed'
    ? "Suratni maxrajga bo'lamiz: bo'linma — butun qism, qoldiq — kasr qismining surati, maxraj o'zgarmaydi."
    : "Butunni maxrajga ko'paytirib, suratni qo'shamiz — bu yangi surat; maxraj o'zgarmaydi.";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const analyze = makeAnalyzer({
  wrong: /chiroyli|oson|tezroq|doim 1|katta bolsa kasr katta/,
  marks: {
    piece: /bolak|qism|ulush|tilim/,
    whole: /butun/,
    gather: /yigil|toplan|bitta butun|bir butun|butun bolad|butunga aylan|butun pitsa|butun hosil|tola/,
    every: /\bhar\b|nechta|necha/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz/,
  },
  deep: (h) => h.meaning || (h.piece && h.gather) || (h.every && h.whole && h.piece),
  partial: ['piece', 'whole', 'analogy'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan|maxrajga bol|qoldiq/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega surat maxrajdan katta bo'lsa, kasrdan butun ajraladi?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega kasrdan butun ajraladi? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega surat maxrajdan katta bo'lsa, butun ajralishini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: pitsa bo'laklaridan butun pitsa yig'ishni o'ylab ko'ring 🍕</i>",
  options: whyOptions((p) => [
    { id: 'deep', text: `Har ${p.n} ta bo'lak — bitta butun` },
    { id: 'rule', text: 'Suratni maxrajga bo\'lish kerak' },
    { id: 'bad1', text: 'Butun qismi doim 1 bo\'ladi' },
    { id: 'bad2', text: 'Shunda kasr chiroyli ko\'rinadi' },
  ]),
  deep: (p) =>
    `💡 Tushundim! Har bir butun pitsa ${p.n} ta bo'lakdan iborat. ${num(p)} ta bo'lakdan ${p.w} ta butun pitsa yig'iladi ` +
    `(${p.w} × ${p.n} = ${p.w * p.n})${p.a ? `, yana ${p.a} ta bo'lak ortib qoladi` : ''}!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nPitsa bo'laklaridan butun pitsa yig'ishni o'ylab ko'ring 🍕",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — har bir butun pitsada nechta bo'lak bor?",
  analyze,
  echo: () => "💡 Demak, siz aytyapsizki: bitta butun pitsa — bu uning <b>hamma bo'laklari</b> birga (maxrajdagi son qancha bo'lsa, shuncha bo'lak). Shuning uchun bo'laklar ko'p bo'lsa, ulardan butunlar yig'iladi!",
  partial: "To'g'ri yo'ldasiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Pitsa bo'laklaridan butun pitsa yig'ishni o'ylab, yana yozib ko'ring 🍕",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: bitta butun pitsa nechta bo'lakdan iborat?",
  probe: (p) => `Bitta butun pitsa ${p.n} ta bo'lakdan iborat bo'ladimi?`,
  probeOptions: [
    { id: 'yes', text: "Ha, shunday" },
    { id: 'no', text: "Yo'q" },
  ],
  probeRight: 'yes',
  probeOk:
    "💡 Aha! Har bir butun pitsada maxrajdagi son qancha bo'lsa, shuncha bo'lak bor. Shuning uchun bo'laklarni shunchadan yig'sak, butun pitsalar chiqadi! Rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nHar bir butun pitsa xuddi shuncha bo'lakka bo'lingan-ku!",
  explainMyself: (p) =>
    `Men shunday tushundim: maxraj ${p.n} — bitta butun pitsa ${p.n} ta bo'lakdan iborat. Har ${p.n} ta bo'lakdan bitta butun yig'iladi: ` +
    `${num(p)} ta bo'lakdan ${p.w} ta butun${p.a ? ` va yana ${p.a} ta bo'lak` : ''} chiqadi 🍕`,
  samples: {
    deep: ["har 5 ta bo'lak bitta butun pitsa bo'ladi", "maxraj butun nechta bo'lakka bo'linganini bildiradi", 'ҳар бир бутунда 5 та бўлак бор'],
    partial: ["pitsa bo'laklari ko'p", 'бутун пицца'],
    rule: ["suratni maxrajga bo'lamiz", 'қоида шунақа'],
    wrong: ["shunda chiroyli bo'ladi", 'бутун қисми доим 1'],
    unknown: ['bilmadim', 'ok'],
  },
};
