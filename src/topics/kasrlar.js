// Mavzu: maxrajlari bir xil kasrlarni qo'shish va ayirish (4-sinf).
// Yangi mavzu qo'shish uchun shu fayl tuzilishini nusxalang.

import { bar, equal } from '../fraction.js';

export const id = 'kasrlar';
export const title = "Maxrajlari bir xil kasrlarni qo'shish va ayirish";

/**
 * Bilmasvoyning xato tasavvurlari (o'quvchilar eng ko'p qiladigan xatolar).
 * result(p) — shu xato qoidaga ko'ra chiqadigan javob.
 * where — "Qayerda adashdim?" savolidagi to'g'ri tanlov matni.
 * hint(p) — o'quvchiga yordam beradigan tushuntirish.
 */
export const misconceptions = [
  {
    id: 'add_both',
    op: '+',
    result: (p) => [p.a + p.b, p.n + p.n],
    where: "Maxrajlarni ham qo'shib yubordim",
    hint: (p) =>
      `Bir butunni ${p.n} ta teng bo'lakka bo'ldik. ${p.a} bo'lak + ${p.b} bo'lak = ${p.a + p.b} bo'lak. ` +
      `Bo'laklarning kattaligi o'zgarmadi — ular hali ham ${p.n} tadan biri. Shuning uchun maxraj ${p.n} bo'lib qoladi.`,
  },
  {
    id: 'mul_den',
    op: '+',
    when: (p) => p.n * p.n <= 144,
    result: (p) => [p.a + p.b, p.n * p.n],
    where: "Maxrajlarni ko'paytirib yubordim",
    hint: (p) =>
      `Maxraj — bir butun nechta bo'lakka bo'linganini bildiradi. Biz bo'laklarni qo'shdik, lekin butunni qaytadan bo'lmadik. ` +
      `Demak, maxraj ${p.n} ligicha qoladi.`,
  },
  {
    id: 'mul_num',
    op: '+',
    // a=1 yoki b=1 bo'lsa bu xato boshqa xatolar bilan adashib ketadi, a=b=2 da esa javob to'g'ri chiqib qoladi.
    when: (p) => p.a > 1 && p.b > 1 && p.a * p.b !== p.a + p.b,
    result: (p) => [p.a * p.b, p.n],
    where: "Suratlarni ko'paytirib yubordim",
    hint: (p) =>
      `"Qo'shish" — bo'laklarni bir joyga yig'ish: ${p.a} ta bo'lakning yoniga yana ${p.b} ta bo'lak qo'yamiz. ` +
      `Jami ${p.a + p.b} ta bo'lak bo'ladi.`,
  },
  {
    id: 'sub_both',
    op: '-',
    result: (p) => [p.a - p.b, 0],
    where: "Maxrajlarni ham ayirib yubordim",
    hint: (p) =>
      `Maxrajni ayirsak, 0 chiqadi — bir butunni 0 ta bo'lakka bo'lib bo'lmaydi-ku! ` +
      `Bo'laklar kattaligi o'zgarmaydi: ${p.a} bo'lakdan ${p.b} bo'lakni olsak, ${p.a - p.b} bo'lak qoladi, maxraj esa ${p.n}.`,
  },
  {
    id: 'add_instead',
    op: '-',
    when: (p) => p.a + p.b <= 2 * p.n,
    result: (p) => [p.a + p.b, p.n],
    where: "Ayirish o'rniga qo'shib yubordim",
    hint: (p) =>
      `Ayirish — bo'laklarni olib tashlash. ${p.a} ta bo'lak bor edi, ${p.b} tasini olib qo'ydik — ${p.a - p.b} ta qoldi.`,
  },
];

export function correct(p) {
  return p.op === '+' ? [p.a + p.b, p.n] : [p.a - p.b, p.n];
}

/**
 * Tasodifiy masala yaratadi.
 * opts: { minN, maxN, pCorrect, forceMis } — qiyinlik darajasi va qayta sinaladigan xato.
 */
export function generate(rng = Math.random, opts = {}) {
  const { minN = 3, maxN = 12, pCorrect = 0.25, forceMis = null } = opts;
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const forced = forceMis ? findMisconception(forceMis) : null;
  const op = forced ? forced.op : rng() < 0.6 ? '+' : '-';
  // Xato tasavvur shartiga mos masala chiqquncha urinamiz.
  for (let attempt = 0; attempt < 50; attempt++) {
    const p = makeProblem(op, int, minN, maxN);
    if (forced) {
      if (forced.when && !forced.when(p)) continue;
      return { ...p, mis: forced.id, shown: forced.result(p) };
    }
    const candidates = misconceptions.filter((m) => m.op === op && (!m.when || m.when(p)));
    const showCorrect = rng() < pCorrect || candidates.length === 0;
    if (showCorrect) return { ...p, mis: null, shown: correct(p) };
    const m = candidates[int(0, candidates.length - 1)];
    return { ...p, mis: m.id, shown: m.result(p) };
  }
  // Juda kam uchraydigan holat: majburiy xatoga mos masala topilmadi — oddiy masala.
  return generate(rng, { minN, maxN, pCorrect });
}

function makeProblem(op, int, minN, maxN) {
  const n = int(Math.max(3, minN), Math.max(minN, maxN));
  let a, b;
  if (op === '+') {
    a = int(1, n - 2);
    b = int(1, n - 1 - a); // a + b < n — javob to'g'ri kasr bo'lsin
  } else {
    a = int(2, n - 1);
    b = int(1, a - 1);
  }
  return { op, a, b, n };
}

/** Bilmasvoyning "ovoz chiqarib o'ylashi": yechimini qanday topganini qadamma-qadam aytadi. */
export function reasoning(p) {
  const s = p.op === '+' ? '+' : '−';
  const top = p.op === '+' ? p.a + p.b : p.a - p.b;
  switch (p.mis) {
    case 'add_both':
      return [`Suratlarni qo'shaman: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxrajlarni ham qo'shaman: ${p.n} + ${p.n} = ${p.n * 2}`];
    case 'mul_den':
      return [`Suratlarni qo'shaman: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxrajlarni ko'paytiraman: ${p.n} × ${p.n} = ${p.n * p.n}`];
    case 'mul_num':
      return [`Suratlarni ko'paytiraman: ${p.a} × ${p.b} = ${p.a * p.b}`, `Maxraj: ${p.n}`];
    case 'sub_both':
      return [`Suratlarni ayiraman: ${p.a} − ${p.b} = ${p.a - p.b}`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`];
    case 'add_instead':
      return [`Suratlar: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxraj: ${p.n}`];
    default:
      return [`Suratlar: ${p.a} ${s} ${p.b} = ${top}`, `Maxraj o'zgarmaydi: ${p.n}`];
  }
}

export function findMisconception(misId) {
  return misconceptions.find((m) => m.id === misId) || null;
}

/** O'quvchining javobi qaysi xato qoidaga mos kelishini topadi (bo'lmasa null). */
export function diagnose(p, answer) {
  for (const m of misconceptions) {
    if (m.op !== p.op || (m.when && !m.when(p))) continue;
    const r = m.result(p);
    const same = r[1] === 0 ? r[0] === answer[0] && answer[1] === 0 : equal(r, answer);
    if (same) return m;
  }
  return null;
}

/** "Qayerda adashdim?" uchun tanlovlar: bitta to'g'ri, qolganlari chalg'ituvchi. */
export function whereOptions(p, rng = Math.random) {
  const right = findMisconception(p.mis);
  const others = misconceptions.filter((m) => m.op === p.op && m.id !== p.mis).map((m) => m.where);
  const extra = p.op === '+' ? "Suratlarni noto'g'ri qo'shdim" : "Suratlarni noto'g'ri ayirdim";
  const pool = [...others, extra].slice(0, 2);
  const options = [
    { id: 'right', text: right.where },
    ...pool.map((text, i) => ({ id: `w${i}`, text })),
  ];
  return shuffle(options, rng);
}

/** "Nega maxraj o'zgarmaydi?" savoli uchun tanlovlar. */
export function whyOptions(p, rng = Math.random) {
  return shuffle(
    [
      // Tugma yozuvlari telefonda to'liq sig'ishi uchun qisqa (34 belgigacha).
      { id: 'deep', text: "Bo'laklar kattaligi o'zgarmaydi" },
      { id: 'rule', text: "Qoida shunaqa, maxraj o'zgarmaydi" },
      { id: 'bad1', text: `Maxrajni ${p.op === '+' ? "qo'shish" : 'ayirish'} qiyin` },
      { id: 'bad2', text: 'Katta son har doim yutadi' },
    ],
    rng,
  );
}

/** Masalani rasm bilan ko'rsatadi. */
export function picture(p) {
  const lines = [];
  const A = bar([p.a, p.n], '🟦');
  const B = bar([p.b, p.n], '🟧');
  if (A && B) {
    lines.push(A);
    lines.push(`${B}  ${p.op === '+' ? "qo'shamiz" : 'olamiz'}`);
  }
  const r = correct(p);
  const R = bar(r, '🟩');
  if (R) lines.push(`${R}  ${p.op === '+' ? 'jami' : 'qoldi'}`);
  return lines.join('\n');
}

/** Misol qismlari: [[a, n], '+', [b, n]] — stack() uchun. */
export function parts(p) {
  return [[p.a, p.n], p.op === '+' ? '+' : '−', [p.b, p.n]];
}

export function expression(p) {
  return `${p.a}/${p.n} ${p.op === '+' ? '+' : '−'} ${p.b}/${p.n}`;
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
