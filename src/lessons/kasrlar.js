// 4-sinf, 11-modul "Kasrlar bilan amallar", 1-dars:
// maxraji bir xil kasrlarni qo'shish va ayirish (darslik: I.V. Repyova, 3-qism, 88–98-darslar).
//
// Dars shabloni (yangi dars qo'shishda shu tuzilishga amal qiling, src/lessons/index.js ga qarang):
//   uch xil masala: 'mashq' — oddiy misol, 'matnli' — hayotiy masala, 'nostandart' — noma'lum hadni topish.

import { bar, equal, parse, format, pretty, reduce, gcd } from '../fraction.js';
import { makeAnalyzer } from '../explain.js';

export const id = '4.11.1';
export const grade = 4;
export const module = '4.11';
export const title = "Maxraji bir xil kasrlarni qo'shish va ayirish";
export const short = "Kasrlarni qo'shish va ayirish";

/** Dars maqsadlari: dars oxirida o'quvchi nimani biladi va qila oladi. */
export const goals = [
  "Maxraji bir xil kasrlarni qo'shasiz va ayirasiz: suratlarni qo'shasiz yoki ayirasiz, maxraj o'zgarmaydi.",
  "Nega maxraj o'zgarmasligini pitsa bo'laklari yordamida o'z so'zingiz bilan tushuntirasiz.",
  "Masalada qo'shish kerakmi yoki ayirish — shuni aniqlaysiz.",
  "Noma'lum qo'shiluvchi yoki ayriluvchini topasiz va javobni rasm bilan tekshirasiz.",
];

/** Bilmasvoyning shu darsdagi o'sish bosqichlari (XP chegaralari engine.LEVELS da). */
export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Kasrchi Bilmasvoy',
  'Kasr bilimdoni Bilmasvoy',
  'Kasr ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = {
  mashq: 'Misol',
  matnli: 'Matnli masala',
  nostandart: "Noma'lum kasrni topish",
};

/** Qiyinlik darajalari: maxraj oralig'i, to'g'ri yechim ulushi va masala turlari ulushi. */
export const levels = {
  1: { minN: 3, maxN: 6, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { minN: 3, maxN: 9, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { minN: 5, maxN: 12, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// ------------------------------------------------------------------ xato tasavvurlar
//
// Har bir xato: qaysi masala turlarida (kinds) va amalda (op) uchraydi, qachon ma'noli (when),
// shu xato qoidaga ko'ra chiqadigan javob (result), "Qayerda adashdim?" uchun matn (where),
// tushuntirish (hint) va Bilmasvoyning "ovoz chiqarib o'ylashi" (think).

const BASIC = ['mashq', 'matnli'];

export const misconceptions = [
  {
    id: 'add_both',
    kinds: BASIC,
    op: '+',
    result: (p) => [p.a + p.b, p.n + p.n],
    where: "Maxrajlarni ham qo'shib yubordim",
    think: (p) => [`Suratlarni qo'shaman: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxrajlarni ham qo'shaman: ${p.n} + ${p.n} = ${p.n * 2}`],
    hint: (p) =>
      `Bir butunni ${p.n} ta teng bo'lakka bo'ldik. ${p.a} bo'lak + ${p.b} bo'lak = ${p.a + p.b} bo'lak. ` +
      `Bo'laklarning kattaligi o'zgarmadi — ular hali ham ${p.n} tadan biri. Shuning uchun maxraj ${p.n} bo'lib qoladi.`,
  },
  {
    id: 'mul_den',
    kinds: BASIC,
    op: '+',
    when: (p) => p.n * p.n <= 144,
    result: (p) => [p.a + p.b, p.n * p.n],
    where: "Maxrajlarni ko'paytirib yubordim",
    think: (p) => [`Suratlarni qo'shaman: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxrajlarni ko'paytiraman: ${p.n} × ${p.n} = ${p.n * p.n}`],
    hint: (p) =>
      `Maxraj — bir butun nechta bo'lakka bo'linganini bildiradi. Biz bo'laklarni qo'shdik, lekin butunni qaytadan bo'lmadik. ` +
      `Demak, maxraj o'zgarmaydi — ${p.n} bo'lib qoladi.`,
  },
  {
    id: 'mul_num',
    kinds: BASIC,
    op: '+',
    // a=1 yoki b=1 bo'lsa bu xato boshqa xatolar bilan adashib ketadi, a=b=2 da esa javob to'g'ri chiqib qoladi.
    when: (p) => p.a > 1 && p.b > 1 && p.a * p.b !== p.a + p.b,
    result: (p) => [p.a * p.b, p.n],
    where: "Suratlarni ko'paytirib yubordim",
    think: (p) => [`Suratlarni ko'paytiraman: ${p.a} × ${p.b} = ${p.a * p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `"Qo'shish" — bo'laklarni bir joyga yig'ish: ${p.a} ta bo'lakning yoniga yana ${p.b} ta bo'lak qo'yamiz. ` +
      `Jami ${p.a + p.b} ta bo'lak bo'ladi.`,
  },
  {
    // Matnli masalada amalni noto'g'ri tanlash: "jami" so'ralganda ayirib qo'yish.
    id: 'sub_instead',
    kinds: ['matnli'],
    op: '+',
    // a = 3b yoki (a − b)·n = a + b bo'lsa, javob boshqa xatoning javobiga teng chiqib qoladi.
    when: (p) => p.a > p.b && p.a !== 3 * p.b && (p.a - p.b) * p.n !== p.a + p.b,
    result: (p) => [p.a - p.b, p.n],
    where: "Qo'shish o'rniga ayirib yubordim",
    think: (p) => [`Kattasidan kichigini ayiraman: ${p.a} − ${p.b} = ${p.a - p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `Masalada ikkala qism birga necha bo'lishi so'ralgan — demak, bo'laklarni bir joyga yig'amiz, ya'ni qo'shamiz: ` +
      `${p.a} + ${p.b} = ${p.a + p.b} bo'lak.`,
  },
  {
    id: 'sub_both',
    kinds: BASIC,
    op: '-',
    result: (p) => [p.a - p.b, 0],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Suratlarni ayiraman: ${p.a} − ${p.b} = ${p.a - p.b}`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`],
    hint: (p) =>
      `Maxrajni ayirsak, 0 chiqadi — bir butunni 0 ta bo'lakka bo'lib bo'lmaydi-ku! ` +
      `Bo'laklar kattaligi o'zgarmaydi: ${p.a} bo'lakdan ${p.b} bo'lakni olsak, ${p.a - p.b} bo'lak qoladi, maxraj esa ${p.n}.`,
  },
  {
    id: 'add_instead',
    kinds: BASIC,
    op: '-',
    when: (p) => p.a + p.b <= 2 * p.n,
    result: (p) => [p.a + p.b, p.n],
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Suratlar: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `Ayirish — bo'laklarni olib tashlash. ${p.a} ta bo'lak bor edi, ${p.b} tasini olib qo'ydik — ${p.a - p.b} ta qoldi.`,
  },

  // --- Noma'lum hadni topish: a/n + ? = c/n  yoki  a/n − ? = d/n  (? = b/n)
  {
    id: 'mt_add',
    kinds: ['nostandart'],
    op: '+',
    result: (p) => [p.a + p.b + p.a, p.n],
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Noma'lumni topish uchun sonlarni qo'shaman: ${p.a + p.b} + ${p.a} = ${2 * p.a + p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `${p.a} ta bo'lakka nechta bo'lak qo'shsak, ${p.a + p.b} ta bo'ladi? Buni topish uchun ayiramiz: ` +
      `${p.a + p.b} − ${p.a} = ${p.b}. Noma'lum qo'shiluvchi = yig'indi − ma'lum qo'shiluvchi.`,
  },
  {
    id: 'mt_copy',
    kinds: ['nostandart'],
    op: '+',
    result: (p) => [p.a + p.b, p.n],
    where: "Yig'indini ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${p.a + p.b} turibdi`, `Demak, noma'lum ham ${p.a + p.b}/${p.n} bo'lsa kerak`],
    hint: (p) =>
      `Agar noma'lum ${p.a + p.b}/${p.n} bo'lsa, ${p.a}/${p.n} ga qo'shganda ${2 * p.a + p.b}/${p.n} chiqib qoladi — ` +
      `${p.a + p.b}/${p.n} dan ko'p! Yig'indidan ma'lum qo'shiluvchini ayirish kerak: ${p.a + p.b} − ${p.a} = ${p.b}.`,
  },
  {
    id: 'mt_den',
    kinds: ['nostandart'],
    op: '+',
    result: (p) => [p.b, 0],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Suratlarni ayiraman: ${p.a + p.b} − ${p.a} = ${p.b}`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`],
    hint: (p) =>
      `Suratni to'g'ri topdingiz, lekin maxraj 0 bo'lib qoldi — bir butunni 0 ta bo'lakka bo'lib bo'lmaydi. ` +
      `Bo'laklar kattaligi o'zgarmaydi, shuning uchun noma'lum kasrning maxraji ham ${p.n}.`,
  },
  {
    id: 'mt_sum',
    kinds: ['nostandart'],
    op: '-',
    result: (p) => [p.a + (p.a - p.b), p.n],
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Noma'lumni topish uchun qo'shaman: ${p.a} + ${p.a - p.b} = ${2 * p.a - p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `${p.a} ta bo'lakdan nechtasini olsak, ${p.a - p.b} ta qoladi? Olib tashlangan bo'laklar: ` +
      `${p.a} − ${p.a - p.b} = ${p.b}. Ayriluvchi = kamayuvchi − ayirma.`,
  },
  {
    id: 'mt_rest',
    kinds: ['nostandart'],
    op: '-',
    when: (p) => p.a !== 2 * p.b,
    result: (p) => [p.a - p.b, p.n],
    where: "Ayirmani ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${p.a - p.b} turibdi`, `Demak, noma'lum ham ${p.a - p.b}/${p.n} bo'lsa kerak`],
    hint: (p) =>
      `Agar ${p.a}/${p.n} dan ${p.a - p.b}/${p.n} ni olsak, ${p.b}/${p.n} qoladi — ${p.a - p.b}/${p.n} emas. ` +
      `Qancha olib tashlanganini topish uchun: ${p.a} − ${p.a - p.b} = ${p.b}.`,
  },
  {
    id: 'mt_den0',
    kinds: ['nostandart'],
    op: '-',
    result: (p) => [p.b, 0],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Suratlarni ayiraman: ${p.a} − ${p.a - p.b} = ${p.b}`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`],
    hint: (p) =>
      `Suratni to'g'ri topdingiz, lekin maxraj 0 bo'lib qoldi — bir butunni 0 ta bo'lakka bo'lib bo'lmaydi. ` +
      `Noma'lum kasrning maxraji ham ${p.n}.`,
  },
];

function applies(m, p) {
  return m.op === p.op && m.kinds.includes(p.kind || 'mashq') && (!m.when || m.when(p));
}

export function findMisconception(misId) {
  return misconceptions.find((m) => m.id === misId) || null;
}

/** To'g'ri javob. Noma'lum hadli masalada — noma'lum kasr. */
export function correct(p) {
  if (p.kind === 'nostandart') return [p.b, p.n];
  return p.op === '+' ? [p.a + p.b, p.n] : [p.a - p.b, p.n];
}

// ------------------------------------------------------------------ masala yaratish

const STORIES = {
  '+': [
    (a, b) => `Onam pitsa pishirdi. Men pitsaning ${a} qismini yedim, ukam esa ${b} qismini yedi. Ikkalamiz pitsaning qancha qismini yedik?`,
    (a, b) => `Bog'ning ${a} qismiga pomidor, ${b} qismiga bodring ekildi. Bog'ning qancha qismiga ekin ekildi?`,
    (a, b) => `Kitobning ${a} qismini kecha, ${b} qismini bugun o'qidim. Kitobning qancha qismini o'qib bo'ldim?`,
    (a, b) => `Chelakning ${a} qismi suvga to'la edi. Unga yana chelakning ${b} qismicha suv quydik. Endi chelakning qancha qismi to'la?`,
  ],
  '-': [
    (a, b) => `Pitsaning ${a} qismi qolgan edi. Ukam pitsaning yana ${b} qismini yedi. Pitsaning qancha qismi qoldi?`,
    (a, b) => `Lentaning uzunligi ${a} metr edi. Undan ${b} metr kesib olindi. Necha metr lenta qoldi?`,
    (a, b) => `Idishda ${a} litr sharbat bor edi. Biz ${b} litrini ichdik. Idishda necha litr sharbat qoldi?`,
    (a, b) => `Ali uyiga ${a} km yo'l yurishi kerak edi. U ${b} km yurdi. Uyigacha yana necha km qoldi?`,
  ],
};

function pickKind(rng, weights) {
  const entries = Object.entries(weights);
  let x = rng() * entries.reduce((t, [, w]) => t + w, 0);
  for (const [k, w] of entries) {
    if ((x -= w) < 0) return k;
  }
  return entries[0][0];
}

/**
 * Tasodifiy masala yaratadi.
 * opts: { minN, maxN, pCorrect, kinds, forceMis, kind } — daraja parametrlari va qayta sinaladigan xato.
 */
export function generate(rng = Math.random, opts = {}) {
  const { minN = 3, maxN = 12, pCorrect = 0.25, forceMis = null } = opts;
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const forced = forceMis ? findMisconception(forceMis) : null;
  const allowed = opts.kinds || { mashq: 1 };
  let kind = opts.kind || pickKind(rng, allowed);
  if (forced && !forced.kinds.includes(kind)) kind = forced.kinds.find((k) => k in allowed) || forced.kinds[0];
  const op = forced ? forced.op : rng() < 0.6 ? '+' : '-';
  // Xato tasavvur shartiga mos masala chiqquncha urinamiz.
  for (let attempt = 0; attempt < 60; attempt++) {
    const p = { kind, ...makeProblem(op, int, minN, maxN) };
    if (kind === 'matnli') p.story = int(0, STORIES[op].length - 1);
    if (forced) {
      if (!applies(forced, p)) continue;
      return { ...p, mis: forced.id, shown: forced.result(p) };
    }
    const candidates = misconceptions.filter((m) => applies(m, p));
    const showCorrect = rng() < pCorrect || candidates.length === 0;
    if (showCorrect) return { ...p, mis: null, shown: correct(p) };
    const m = candidates[int(0, candidates.length - 1)];
    return { ...p, mis: m.id, shown: m.result(p) };
  }
  // Juda kam uchraydigan holat: majburiy xatoga mos masala topilmadi — oddiy masala.
  return generate(rng, { minN, maxN, pCorrect, kinds: allowed });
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

/** Bilmasvoy yechimidan oldin ko'rsatiladigan shart (oddiy misolda yo'q). */
export function statement(p) {
  if (p.kind === 'matnli') {
    const story = STORIES[p.op][p.story ?? 0];
    return `📝 <b>Masala:</b> ${story(pretty([p.a, p.n]), pretty([p.b, p.n]))}`;
  }
  if (p.kind === 'nostandart') {
    const A = pretty([p.a, p.n]);
    const R = pretty(p.op === '+' ? [p.a + p.b, p.n] : [p.a - p.b, p.n]);
    const eq = p.op === '+' ? `${A} + <b>?</b> = ${R}` : `${A} − <b>?</b> = ${R}`;
    return `🧩 <b>Topishmoq:</b> ${eq}\nQaysi kasrni ${p.op === '+' ? "qo'shsak" : 'ayirsak'}, tenglik to'g'ri bo'ladi? Men topgan kasr rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

// ------------------------------------------------------------------ javob

export const answer = {
  input: 'fraction', // ilovadagi klaviatura: surat va maxraj
  example: '3/4',
  prompt: "Kasrni <b>3/4</b> ko'rinishida yozib yuboring.",
  invalid: "Kasrni raqamlar bilan, masalan <b>3/4</b> ko'rinishida yozing 🙂",
  parse,
  equal,
  format,
};

/** To'g'ri javob qabul qilinganda: surat maxrajga teng bo'lsa — bu bitta butun ekanini eslatadi. */
export function onCorrect(p, ans) {
  if (ans[1] > 0 && ans[0] === ans[1]) {
    return { note: ` Bu hamma bo'laklar — bitta butun: ${ans[0]}/${ans[1]} = 1.`, extra: [{ op: '=' }, { frac: [1, 1], color: 'right' }] };
  }
  return { note: '', extra: [] };
}

// ------------------------------------------------------------------ ko'rgazma

/** Misol rasmi uchun tokenlar. value — Bilmasvoy yoki o'quvchi javobi (null bo'lsa "?"). */
export function tokens(p, value, color) {
  const sign = p.op === '+' ? '+' : '−';
  const slot = value ? { frac: value, color } : { q: true };
  if (p.kind === 'nostandart') {
    const res = p.op === '+' ? [p.a + p.b, p.n] : [p.a - p.b, p.n];
    return [{ frac: [p.a, p.n] }, { op: sign }, slot, { op: '=' }, { frac: res }];
  }
  return [{ frac: [p.a, p.n] }, { op: sign }, { frac: [p.b, p.n] }, { op: '=' }, slot];
}

/** Masala rasm bilan (kvadratchalar; chatda ular pitsa rasmiga aylanadi). */
export function picture(p) {
  const lines = [];
  const A = bar([p.a, p.n], '🟦');
  const B = bar([p.b, p.n], '🟧');
  if (A && B) {
    lines.push(A);
    lines.push(`${B}  ${p.op === '+' ? "qo'shamiz" : 'olamiz'}`);
  }
  const res = p.op === '+' ? [p.a + p.b, p.n] : [p.a - p.b, p.n];
  const R = bar(res, '🟩');
  if (R) lines.push(`${R}  ${p.op === '+' ? 'jami' : 'qoldi'}`);
  return lines.join('\n');
}

/** Javobni oshkor qilmaydigan rasm: noma'lum hadli masalada noma'lumning o'zi ko'rsatilmaydi. */
export function pictureHint(p) {
  const lines = picture(p).split('\n');
  return p.kind === 'nostandart' ? [lines[0], lines[2]].filter(Boolean).join('\n') : lines.slice(0, 2).join('\n');
}

/** Chat rasmidagi pitsalar (render spec qismi). bars — matndagi kvadratcha qatorlari soni. */
export function visual(p, bars) {
  const v = { a: p.a, b: p.b, n: p.n, op: p.op, result: bars >= 3 };
  if (p.kind === 'nostandart' && bars === 2) Object.assign(v, { result: true, hideB: true });
  return { pies: v };
}

// ------------------------------------------------------------------ fikrlash va tahlil

/** Bilmasvoyning "ovoz chiqarib o'ylashi": yechimini qanday topganini qadamma-qadam aytadi. */
export function reasoning(p) {
  const m = findMisconception(p.mis);
  if (m) return m.think(p);
  const sign = p.op === '+' ? '+' : '−';
  if (p.kind === 'nostandart') {
    return p.op === '+'
      ? [`Noma'lum qo'shiluvchi = yig'indi − ma'lum qo'shiluvchi`, `${p.a + p.b} − ${p.a} = ${p.b}, maxraj o'zgarmaydi: ${p.n}`]
      : [`Ayriluvchi = kamayuvchi − ayirma`, `${p.a} − ${p.a - p.b} = ${p.b}, maxraj o'zgarmaydi: ${p.n}`];
  }
  const top = p.op === '+' ? p.a + p.b : p.a - p.b;
  const pre = p.kind === 'matnli' ? [p.op === '+' ? "Qismlar birga qancha — demak, qo'shaman" : "Qancha qoldi — demak, ayiraman"] : [];
  return [...pre, `Suratlar: ${p.a} ${sign} ${p.b} = ${top}`, `Maxraj o'zgarmaydi: ${p.n}`];
}

/** O'quvchining javobi qaysi xato qoidaga mos kelishini topadi (bo'lmasa null). */
export function diagnose(p, ans) {
  for (const m of misconceptions) {
    if (!applies(m, p)) continue;
    const r = m.result(p);
    const same = r[1] === 0 ? r[0] === ans[0] && ans[1] === 0 : equal(r, ans);
    if (same) return m;
  }
  return null;
}

/** "Qayerda adashdim?" uchun tanlovlar: bitta to'g'ri, qolganlari chalg'ituvchi. */
export function whereOptions(p, rng = Math.random) {
  const right = findMisconception(p.mis);
  const others = misconceptions
    .filter((m) => m.op === p.op && m.kinds.includes(p.kind || 'mashq') && m.where !== right.where)
    .map((m) => m.where);
  const extra = p.op === '+' ? "Suratlarni noto'g'ri qo'shdim" : "Suratlarni noto'g'ri ayirdim";
  const pool = [...new Set([...others, extra])].slice(0, 2);
  return shuffle([{ id: 'right', text: right.where }, ...pool.map((text, i) => ({ id: `w${i}`, text }))], rng);
}

export const whereRetry = 'Hmm, unaqa emas shekilli 🤔 Men yozgan misolga yana bir qarang 👆 Surat va maxrajni alohida tekshiring.';

export function genericHint(p) {
  return p.kind === 'nostandart'
    ? "Noma'lumni topish uchun teskari amalni bajaramiz: suratlar bilan hisoblaymiz, maxraj o'zgarmaydi."
    : "Maxraj o'zgarmaydi, faqat suratlar bilan amal bajariladi.";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const analyze = makeAnalyzer({
  wrong: /katta son|qiyin|maxrajni ham qosh|maxrajlar(ni)? ham qosh|maxrajlar qoshiladi|maxrajni ham ayir/,
  marks: {
    piece: /bolak|bolag|qism|parcha|tilim|ulush/,
    size: /kattalig|katta(lashm|bolm)|olcham|hajm|bir xil|teng|ozgarma|kichray|kichik bolm|ozi ozgar/,
    count: /soni|sonin|nechta|sanog|qoshamiz|qoshiladi|ayiramiz|ayriladi|olinadi|olib tashla|qoshdik|ayirdik/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)|butun.{0,30}(bolin|bolak)|nechta bolakka/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|piroq|lagmon/,
  },
  deep: (h) => h.meaning || (h.piece && h.size) || (h.analogy && h.size),
  partial: ['piece', 'count', 'analogy'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan|maxraj.{0,20}ozgarma/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega maxraj o'zgarmay qoladi?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega maxraj o'zgarmaydi? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega maxraj o'zgarmasligini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: pitsa yoki olma bo'laklari haqida o'ylab ko'ring 🍕</i>",
  options: (p, rng = Math.random) =>
    shuffle(
      [
        // Tugma yozuvlari telefonda to'liq sig'ishi uchun qisqa (34 belgigacha).
        { id: 'deep', text: "Bo'laklar kattaligi o'zgarmaydi" },
        { id: 'rule', text: "Qoida shunaqa, maxraj o'zgarmaydi" },
        { id: 'bad1', text: `Maxrajni ${p.op === '+' ? "qo'shish" : 'ayirish'} qiyin` },
        { id: 'bad2', text: 'Katta son har doim yutadi' },
      ],
      rng,
    ),
  deep: (p) =>
    `💡 Tushundim! Pitsani ${p.n} bo'lakka bo'lsak, har bir bo'lak — butunning ${p.n} dan biri. ` +
    `Bo'laklarni ${p.op === '+' ? "qo'shsak" : 'olib tashlasak'} ham, bo'laklarning o'zi kichrayib yoki kattalashib qolmaydi!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nPitsa bo'laklarini o'ylab ko'ring 🍕",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — bo'laklarning kattaligi o'zgardimi?",
  analyze,
  echo: (p) =>
    `💡 Demak, siz aytyapsizki: bo'laklarning <b>kattaligi o'zgarmaydi</b>, biz faqat ularning <b>sonini</b> ${p.op === '+' ? "qo'shamiz" : 'ayiramiz'}. ` +
    `Shuning uchun maxraj o'sha-o'sha qoladi!`,
  partial: "Bo'laklar haqida to'g'ri gapiryapsiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Qoidani unutsam, qanday eslab qolaman? Pitsa bo'laklari haqida o'ylab, yana yozib ko'ring 🍕",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: bo'laklar haqida yoki maxraj nimani bildirishi haqida.",
  probe: (p) => `Bo'laklarni ${p.op === '+' ? "qo'shganimizda" : 'olib tashlaganimizda'}, har bir bo'lakning <b>kattaligi</b> o'zgaradimi?`,
  probeOptions: [
    { id: 'yes', text: "Ha, o'zgaradi" },
    { id: 'no', text: "Yo'q, o'zgarmaydi" },
  ],
  probeRight: 'no',
  probeOk:
    "💡 Aha! Bo'laklar o'sha-o'sha kattalikda qoladi, faqat soni o'zgaradi — shuning uchun maxraj ham o'zgarmaydi! Siz menga o'z fikringiz bilan tushuntirdingiz, rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nKatakchalar o'lchami bir xil-ku!",
  explainMyself: (p) =>
    `Men shunday tushundim: ${p.n} — butun nechta bo'lakka bo'linganini bildiradi. ` +
    `Biz bo'laklarni ${p.op === '+' ? "qo'shdik" : 'olib tashladik'}, lekin butunni qaytadan bo'lmadik. Shuning uchun maxraj o'zgarmaydi 🍕`,
  /** Tahlilchini tekshirish uchun namunalar (lotin va kirill). */
  samples: {
    deep: ["Chunki bo'laklarning kattaligi o'zgarmaydi", 'Бўлаклар катталиги ўзгармайди', "maxraj butun nechta bo'lakka bo'linganini bildiradi", "pitsa bo'laklari kichraymaydi"],
    partial: ["pitsa bo'laklarini qo'shamiz", 'бўлакларни қўшамиз'],
    rule: ['qoida shunaqa', "maxraj o'zgarmaydi", 'қоида шунақа'],
    wrong: ['chunki katta son yutadi', "maxrajni ham qo'shamiz", 'махражни ҳам қўшамиз'],
    unknown: ['bilmadim', 'ok'],
  },
};

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
