// 4-sinf, 10-modul "Kasr tushunchasi", 3-dars:
// kasrlarni taqqoslash (darslik: I.V. Repyova, 3-qism, 84–85-darslar).
// Masala turlari (op): 'sameDen' — maxrajlari bir xil, 'sameNum' — suratlari bir xil, 'vsOne' — 1 bilan,
// 'half' — ikkalasini ham ½ bilan solishtirib (nostandart). Javob — belgi: <, > yoki =.

import { makeAnalyzer, normalize } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';
import { pretty } from '../fraction.js';

export const id = '4.10.3';
export const grade = 4;
export const module = '4.10';
export const title = 'Kasrlarni taqqoslash';
export const short = 'Kasrlarni taqqoslash';

export const goals = [
  "Maxrajlari bir xil kasrlarni taqqoslaysiz: surati katta kasr katta.",
  "Suratlari bir xil kasrlarni taqqoslaysiz: maxraji katta kasr kichik, chunki uning bo'laklari maydaroq.",
  "Kasrni 1 bilan taqqoslaysiz: surat maxrajdan kichik bo'lsa — kasr 1 dan kichik, teng bo'lsa — 1 ga teng, katta bo'lsa — 1 dan katta.",
  "Har xil kasrlarni yarim (1/2) bilan solishtirib taqqoslaysiz va pitsa rasmida tekshirasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Solishtiradigan Bilmasvoy',
  'Taqqoslash bilimdoni Bilmasvoy',
  'Taqqoslash ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: 'Yarim bilan solishtirish' };

export const levels = {
  1: { maxN: 8, improper: false, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { maxN: 10, improper: false, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { maxN: 12, improper: true, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// Belgi — qiymat sifatida: '<' → [-1, 1], '=' → [0, 1], '>' → [1, 1].
const SIGN = { '-1': '<', 0: '=', 1: '>' };
const sgn = (x) => [Math.sign(x), 1];
const F1 = (p) => [p.a, p.n];
const F2 = (p) => (p.op === 'vsOne' ? [1, 1] : [p.b, p.m]);
const cmpRight = (p) => sgn(p.a * F2(p)[1] - F2(p)[0] * p.n);
const flip = (p) => [-cmpRight(p)[0], 1];
const BASIC = ['mashq', 'matnli'];

export const misconceptions = [
  // --- suratlari bir xil
  {
    id: 'c_den_big',
    kinds: BASIC,
    op: 'sameNum',
    result: (p) => sgn(p.n - p.m),
    where: 'Maxraj katta — kasr katta dedim',
    think: (p) => [`Maxrajlarni solishtiraman: ${p.n} va ${p.m}`, `Kattasi qaysi bo'lsa, o'sha kasr katta`],
    hint: (p) =>
      `Maxraj — pitsa nechta bo'lakka bo'linganini bildiradi. ${Math.max(p.n, p.m)} bo'lakka bo'lingan pitsaning bo'laklari ` +
      `${Math.min(p.n, p.m)} bo'lakka bo'linganinikidan <b>maydaroq</b>. Bo'laklar soni bir xil (${p.a} tadan) — demak, mayda bo'laklisi kichik.`,
  },
  {
    id: 'c_eq_num',
    kinds: BASIC,
    op: 'sameNum',
    result: () => [0, 1],
    where: 'Suratlar teng — kasr ham teng',
    think: (p) => [`Ikkala kasrda ham ${p.a} ta bo'lak`, `Demak, ular teng`],
    hint: (p) =>
      `Bo'laklar soni bir xil, lekin bo'laklar <b>kattaligi</b> har xil: ${pretty([1, p.n])} va ${pretty([1, p.m])}. ` +
      `Maxraji kichik kasrning bo'laklari kattaroq.`,
  },
  // --- maxrajlari bir xil
  {
    id: 'c_eq_den',
    kinds: BASIC,
    op: 'sameDen',
    result: () => [0, 1],
    where: 'Maxrajlar teng — kasr ham teng',
    think: (p) => [`Ikkala kasrning maxraji ${p.n}`, `Demak, ular teng`],
    hint: (p) =>
      `Bo'laklar kattaligi bir xil (${pretty([1, p.n])}), lekin <b>soni</b> har xil: ${p.a} ta va ${p.b} ta. Ko'p bo'lak olgan kasr katta.`,
  },
  {
    id: 'c_reverse',
    kinds: BASIC,
    op: 'sameDen',
    result: (p) => flip(p),
    where: "Belgini teskari qo'ydim",
    think: (p) => [`${Math.max(p.a, p.b)} > ${Math.min(p.a, p.b)}`, `Belgini qo'yaman...`],
    hint: () => "Belgining <b>ochiq tomoni</b> doim katta songa qaraydi: 5 > 3, 3 < 5. Qaysi kasr katta ekanini topib, belgini unga qaratib qo'ying.",
  },
  // --- 1 bilan
  {
    id: 'c_one_num',
    kinds: ['mashq'],
    op: 'vsOne',
    result: (p) => sgn(p.a - 1),
    where: 'Suratni 1 bilan solishtirdim',
    think: (p) => [`Surat ${p.a}, u 1 dan ${p.a > 1 ? 'katta' : 'kichik emas'}`],
    hint: (p) =>
      `Kasrni 1 bilan solishtirganda surat va maxrajni solishtiramiz: 1 = ${p.n}/${p.n}. ${p.a} bo'lak ${p.n} bo'lakdan ` +
      `${p.a < p.n ? 'kam — kasr 1 dan kichik' : p.a > p.n ? "ko'p — kasr 1 dan katta" : 'teng — kasr 1 ga teng'}.`,
  },
  {
    id: 'c_one_less',
    kinds: ['mashq'],
    op: 'vsOne',
    result: () => [-1, 1],
    where: 'Kasr doim 1 dan kichik dedim',
    think: () => ['Kasr — bu butunning bir qismi', 'Demak, u doim 1 dan kichik'],
    hint: (p) =>
      `Surat maxrajga teng yoki undan katta bo'lsa — bu noto'g'ri kasr: 1 = ${p.n}/${p.n}. ${p.a}/${p.n} ${p.a === p.n ? '1 ga teng' : '1 dan katta'}.`,
  },
  {
    id: 'c_one_big',
    kinds: ['mashq'],
    op: 'vsOne',
    result: () => [1, 1],
    where: 'Kasr 1 dan katta deb o\'yladim',
    think: (p) => [`${p.a}/${p.n} da ikkita son bor — ${p.n} katta son`, `Demak, kasr 1 dan katta`],
    hint: (p) => `Bitta butun — bu ${p.n}/${p.n}. ${p.a}/${p.n} da surat maxrajdan kichik (${p.a} &lt; ${p.n}) — demak, butun pitsa uchun bo'laklar yetmaydi, kasr 1 dan kichik.`,
  },
  // --- ½ orqali (nostandart)
  {
    // "Farqqa qarash": qaysi kasrga butungacha kamroq bo'lak yetishmasa, o'shani katta deb hisoblash.
    // (Faqat suratlarni solishtirish xatosi bu masalalarda doim "maxraj katta" xatosi bilan bir xil javob beradi.)
    id: 'h_gap',
    kinds: ['nostandart'],
    op: 'half',
    result: (p) => sgn(p.m - p.b - (p.n - p.a)),
    where: 'Surat va maxraj farqiga qaradim',
    think: (p) => [`${p.a}/${p.n} ga butungacha ${p.n - p.a} bo'lak yetmaydi`, `${p.b}/${p.m} ga — ${p.m - p.b} bo'lak; kamroq yetmagani katta`],
    hint: (p) =>
      `Yetishmayotgan bo'laklar soni emas, ularning kattaligi ham muhim: ${pretty([1, p.n])} va ${pretty([1, p.m])} har xil. ` +
      `Yarim (1/2) bilan solishtiring: ${p.a}/${p.n} — ${halfWord(p.a, p.n)}, ${p.b}/${p.m} — ${halfWord(p.b, p.m)}.`,
  },
  {
    id: 'h_den',
    kinds: ['nostandart'],
    op: 'half',
    result: (p) => sgn(p.n - p.m),
    where: 'Maxraj katta — kasr katta dedim',
    think: (p) => [`Maxrajlar: ${p.n} va ${p.m}`, `Maxraji katta kasr katta`],
    hint: (p) => `Maxraj katta bo'lsa, bo'laklar maydaroq bo'ladi. Yarim (1/2) bilan solishtiring: ${p.a}/${p.n} — ${halfWord(p.a, p.n)}, ${p.b}/${p.m} — ${halfWord(p.b, p.m)}.`,
  },
  {
    id: 'h_eq',
    kinds: ['nostandart'],
    op: 'half',
    result: () => [0, 1],
    where: '1 dan kichik — demak teng dedim',
    think: () => ['Ikkalasi ham 1 dan kichik', 'Demak, ular teng'],
    hint: (p) => `1 dan kichik kasrlar ko'p va ular har xil. Yarim (1/2) bilan solishtiring: ${p.a}/${p.n} — ${halfWord(p.a, p.n)}, ${p.b}/${p.m} — ${halfWord(p.b, p.m)}.`,
  },
];

function halfWord(a, n) {
  return 2 * a < n ? 'yarimdan kam' : 'yarimdan ko\'p';
}

export function correct(p) {
  return cmpRight(p);
}

const STORIES = [
  (x, y) => `Ali pitsaning ${x} qismini, Vali esa ${y} qismini yedi. Kim ko'proq yedi? Kasrlarni taqqoslang: ${x} ? ${y}`,
  (x, y) => `Birinchi idishda ${x} litr, ikkinchisida ${y} litr sharbat bor. Qaysi idishda ko'proq? Taqqoslang: ${x} ? ${y}`,
  (x, y) => `Malika ${x} soat, Nodira esa ${y} soat kitob o'qidi. Kim uzoqroq o'qidi? Taqqoslang: ${x} ? ${y}`,
  (x, y) => `Bir lenta ${x} metr, ikkinchisi ${y} metr. Qaysi lenta uzun? Taqqoslang: ${x} ? ${y}`,
];

function makeProblem(kind, int, opts, forcedOp) {
  const { maxN = 10, improper = false } = opts;
  let op = forcedOp;
  if (!op) op = kind === 'nostandart' ? 'half' : kind === 'matnli' ? (int(0, 1) ? 'sameDen' : 'sameNum') : ['sameDen', 'sameNum', 'vsOne'][int(0, 2)];
  const story = kind === 'matnli' ? int(0, STORIES.length - 1) : undefined;
  if (op === 'sameDen') {
    const n = int(3, maxN);
    const top = improper && kind === 'mashq' ? 2 * n - 1 : n - 1;
    const a = int(1, top);
    let b = int(1, top - 1);
    if (b >= a) b++;
    return { op, a, n, b, m: n, story };
  }
  if (op === 'sameNum') {
    const n = int(2, maxN);
    let m = int(2, maxN - 1);
    if (m >= n) m++;
    const a = int(1, Math.max(1, Math.min(n, m) - 1));
    return { op, a, n, b: a, m, story };
  }
  if (op === 'vsOne') {
    const n = int(2, maxN);
    const r = int(0, 99);
    // To'g'ri kasr, 1 ga teng va noto'g'ri kasr — uchalasi ham uchraydi.
    const a = r < 50 ? int(1, n - 1) : r < 70 ? n : int(n + 1, 2 * n);
    return { op, a, n };
  }
  // half: biri ½ dan kichik, ikkinchisi katta; suratlar va maxrajlar har xil.
  for (;;) {
    const n = int(3, maxN);
    const m = int(3, maxN);
    const a = int(1, Math.ceil(n / 2) - 1);
    const b = int(Math.floor(m / 2) + 1, m - 1);
    if (n === m || a === b || 2 * a >= n || 2 * b <= m) continue;
    return int(0, 1) ? { op, a, n, b, m } : { op, a: b, n: m, b: a, m: n };
  }
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) => {
    if (p.op === 'sameDen') return [`Maxrajlar bir xil (${p.n}) — bo'laklar bir xil kattalikda`, `${p.a} ta va ${p.b} ta bo'lak: ko'pi katta`];
    if (p.op === 'sameNum') return [`Suratlar bir xil (${p.a}) — bo'laklar soni teng`, `Maxraji kichik kasrning bo'laklari katta`];
    if (p.op === 'vsOne') return [`1 = ${p.n}/${p.n}`, `${p.a} bo'lak va ${p.n} bo'lakni solishtiraman`];
    return [`${p.a}/${p.n} — ${halfWord(p.a, p.n)}`, `${p.b}/${p.m} — ${halfWord(p.b, p.m)}`];
  },
  whereExtra: () => "Kasrlarni noto'g'ri o'qidim",
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0](pretty(F1(p)), pretty(F2(p)))}`;
  if (p.kind === 'nostandart') {
    return `🧩 <b>Topishmoq:</b> maxrajlari ham, suratlari ham har xil kasrlarni taqqoslash kerak edi: ${pretty(F1(p))} ? ${pretty(F2(p))}. Men qo'ygan belgi rasmda turibdi.`;
  }
  return null;
}

export const answer = {
  input: 'sign',
  example: '&lt;',
  prompt: "To'g'ri belgini yozib yuboring: <b>&lt;</b>, <b>&gt;</b> yoki <b>=</b>.",
  invalid: "Faqat belgini yozing: <b>&lt;</b> (kichik), <b>&gt;</b> (katta) yoki <b>=</b> (teng) 🙂",
  parse(text) {
    const t = normalize(text);
    const hits = [];
    if (/>|katta/.test(t)) hits.push(1);
    if (/<|kichik/.test(t)) hits.push(-1);
    if (/=|teng/.test(t)) hits.push(0);
    return hits.length === 1 ? [hits[0], 1] : null;
  },
  equal: (a, b) => a[0] === b[0],
  format: (v) => SIGN[v[0]],
};

export function onCorrect() {
  return { note: '', extra: [] };
}

export function tokens(p, value, color) {
  const slot = value ? { cmp: SIGN[value[0]], color } : { q: true };
  return [{ frac: F1(p) }, slot, { frac: F2(p) }];
}

/** Ikki qator: ikkala kasr pitsalarda (chatda pitsalarga aylanadi). */
export function picture(p) {
  return [`${M.bars(F1(p), '🟦')}  ${p.a}/${p.n}`, `${M.bars(F2(p), '🟧')}  ${p.op === 'vsOne' ? '1' : `${p.b}/${p.m}`}`].join('\n');
}

/** Maslahat: ½ orqali taqqoslashda — so'z bilan; boshqalarida pitsalarning o'zi yordam beradi. */
export function pictureHint(p) {
  if (p.kind === 'nostandart') return `Yarim (1/2) bilan solishtirib ko'ring: ${pretty(F1(p))} yarim pitsadan ko'pmi yoki kammi? ${pretty(F2(p))}-chi?`;
  return picture(p);
}

export function visual(p) {
  return { piles: { terms: [M.pile(F1(p), 'a'), M.pile(F2(p), 'b')], ops: [''] } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Bo'laklarning soni va kattaligini alohida o'ylab ko'ring.";

export function genericHint(p) {
  if (p.op === 'sameDen') return "Maxrajlar bir xil bo'lsa, surati katta kasr katta.";
  if (p.op === 'sameNum') return "Suratlar bir xil bo'lsa, maxraji kichik kasr katta — uning bo'laklari kattaroq.";
  if (p.op === 'vsOne') return 'Kasrni 1 bilan solishtirish uchun surat va maxrajni solishtiramiz.';
  return "Maxrajlar ham, suratlar ham har xil bo'lsa, kasrlarni yarim (1/2) bilan solishtiramiz.";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const sizeQ = (p) => p.op === 'sameNum' || p.op === 'half';

const analyze = makeAnalyzer({
  wrong: /katta son (yutadi|katta)|maxraj katta.{0,15}kasr (ham )?katta|chiroyli|oson/,
  marks: {
    piece: /bolak|bolag|qism|ulush|tilim/,
    small: /kichik|kichray|mayda/,
    many: /\bkop|koproq|nechta|soni|ortiq/,
    same: /bir xil|teng/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz/,
  },
  deep: (h) => h.meaning || (h.piece && (h.small || h.same) && h.many) || (h.analogy && h.piece && (h.small || h.many)),
  partial: ['piece', 'analogy', 'many'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/,
});

export const why = {
  ask: (p) =>
    `Yana bir savolim bor 🤔 <b>${
      sizeQ(p) ? "Nega maxraj katta bo'lsa, kasrning bo'laklari kichik bo'ladi?" : "Nega maxrajlar bir xil bo'lsa, surati kattasi katta bo'ladi?"
    }</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️`,
  askShort: (p) =>
    sizeQ(p)
      ? "O'z so'zlaringiz bilan yozib yuboring: nega maxraj katta bo'lsa, bo'laklar kichik bo'ladi? ✍️"
      : "O'z so'zlaringiz bilan yozib yuboring: nega maxrajlar bir xil bo'lsa, surati kattasi katta? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 O'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: bir xil pitsalarni har xil sondagi bo'laklarga bo'lishni o'ylab ko'ring 🍕</i>",
  options: whyOptions((p) => [
    sizeQ(p) ? { id: 'deep', text: "Ko'p bo'lak — har biri kichikroq" } : { id: 'deep', text: "Bo'laklar bir xil — ko'pi katta" },
    { id: 'rule', text: 'Qoida shunaqa' },
    { id: 'bad1', text: 'Katta son har doim yutadi' },
    { id: 'bad2', text: 'Kasrlarni taqqoslab bo\'lmaydi' },
  ]),
  deep: (p) =>
    sizeQ(p)
      ? `💡 Tushundim! Pitsani ${Math.max(p.n, p.m || p.n)} bo'lakka bo'lsak, bo'laklar ${Math.min(p.n, p.m || p.n)} bo'lakka bo'lgandagidan maydaroq bo'ladi. Shuning uchun maxraj katta bo'lsa, bitta bo'lak kichik!`
      : `💡 Tushundim! Maxraj bir xil — demak, bo'laklar bir xil kattalikda. Qaysi kasrda bo'laklar ko'p bo'lsa, o'sha katta!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nPitsalarni o'ylab ko'ring 🍕",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — qaysi pitsada ko'proq bo'yalgan?",
  analyze,
  echo: (p) =>
    sizeQ(p)
      ? "💡 Demak, siz aytyapsizki: pitsani <b>ko'proq</b> bo'lakka bo'lsak, har bir bo'lak <b>kichikroq</b> bo'ladi!"
      : "💡 Demak, siz aytyapsizki: bo'laklar <b>bir xil kattalikda</b> bo'lsa, <b>ko'p</b> bo'lak olgan kasr katta!",
  partial: "To'g'ri yo'ldasiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Pitsa bo'laklarini o'ylab, yana yozib ko'ring 🍕",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: bo'laklarning soni va kattaligi haqida.",
  probe: (p) =>
    sizeQ(p)
      ? "Pitsani ko'proq bo'lakka bo'lsak, har bir bo'lak <b>kichrayadimi</b>?"
      : "Maxraj bir xil bo'lsa, bo'laklar <b>bir xil kattalikda</b> bo'ladimi?",
  probeOptions: [
    { id: 'yes', text: 'Ha' },
    { id: 'no', text: "Yo'q" },
  ],
  probeRight: 'yes',
  probeOk: "💡 Aha! Endi tushundim: kasrlarni taqqoslashda bo'laklarning ham soniga, ham kattaligiga qaraymiz. Rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nPitsalar bir xil, bo'laklari esa har xil-ku!",
  explainMyself: (p) =>
    sizeQ(p)
      ? "Men shunday tushundim: maxraj — pitsa nechta bo'lakka bo'linganini bildiradi. Bo'lak ko'p bo'lsa, har biri mayda bo'ladi. Shuning uchun suratlar teng bo'lsa, maxraji kichik kasr katta 🍕"
      : "Men shunday tushundim: maxrajlar bir xil bo'lsa, bo'laklar bir xil kattalikda. Demak, qaysi kasrda bo'laklar ko'p (surati katta) bo'lsa, o'sha katta 🍕",
  samples: {
    deep: ["ko'p bo'lakka bo'linsa har bir bo'lak kichik bo'ladi", "bo'laklar bir xil, qaysi birida ko'p bo'lsa o'sha katta", 'кўп бўлакка бўлинса бўлаклар кичик бўлади'],
    partial: ["pitsa bo'laklari", 'бўлаклар'],
    rule: ['qoida shunaqa', 'қоида шунақа'],
    wrong: ['katta son yutadi', "maxraj katta bo'lsa kasr ham katta"],
    unknown: ['bilmadim', 'ok'],
  },
};
