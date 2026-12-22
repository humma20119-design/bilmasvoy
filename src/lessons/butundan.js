// 4-sinf, 11-modul "Kasrlar bilan amallar", 3-dars:
// birdan va butun sondan kasr va aralash sonni ayirish (darslik: I.V. Repyova, 3-qism, 94–96-darslar).
// Masala: W − V a/n  (W — butun son, V — butun qism, V < W). Javob: (W − V − 1) + (n − a)/n.

import { makeTools } from './lib/base.js';
import { borrowWhy } from './lib/why_borrow.js';
import * as M from './lib/mixed.js';

export const id = '4.11.3';
export const grade = 4;
export const module = '4.11';
export const title = 'Birdan va butun sondan kasrni ayirish';
export const short = 'Butundan kasrni ayirish';

export const goals = [
  "Birdan va butun sondan kasrni ayirasiz: bitta butunni bo'laklarga maydalab yozasiz (masalan, 1 = 5/5).",
  "Butun sondan aralash sonni ayirasiz va javobni aralash son qilib yozasiz.",
  "Nega bitta butunni bo'laklarga maydalash kerakligini pitsa rasmida tushuntirasiz.",
  "Masalalarni yechasiz va noma'lum ayriluvchini topasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  "Butundan ayiradigan Bilmasvoy",
  'Ayirish bilimdoni Bilmasvoy',
  'Ayirish ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Noma'lum ayriluvchini topish" };

export const levels = {
  1: { minN: 3, maxN: 6, maxW: 3, mixedP: 0, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { minN: 3, maxN: 9, maxW: 5, mixedP: 0.4, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { minN: 4, maxN: 10, maxW: 6, mixedP: 0.6, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// p: { op: '-', W, V, a, n }
const X = (p) => [p.W, 1];
const Y = (p) => M.mix(p.V, p.a, p.n);
const R = (p) => M.sub(X(p), Y(p));
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];
const yTxt = (p) => M.format(Y(p));

export const misconceptions = [
  {
    id: 'bw_copy',
    kinds: BASIC,
    result: (p) => M.mix(p.W - p.V, p.a, p.n),
    where: "Kasrni o'zgartirmay yozib qo'ydim",
    think: (p) => [`Butunlar: ${p.W} − ${p.V} = ${p.W - p.V}`, `Kasr qismini o'zgartirmay yozaman: ${p.a}/${p.n}`],
    hint: (p) =>
      `Butundan kasrni <b>ayirish</b> kerak edi, men esa kasrni javobga qo'shib qo'ydim. ` +
      `Bitta butunni bo'laklarga maydalaymiz: 1 = ${p.n}/${p.n}. Undan ${p.a} bo'lakni olsak, ${p.n - p.a} bo'lak qoladi.`,
  },
  {
    id: 'bw_no_dec',
    kinds: BASIC,
    result: (p) => M.mix(p.W - p.V, p.n - p.a, p.n),
    where: 'Butundan 1 ni olishni unutdim',
    think: (p) => [`Kasr: ${p.n}/${p.n} − ${p.a}/${p.n} = ${p.n - p.a}/${p.n}`, `Butunlar: ${p.W} − ${p.V} = ${p.W - p.V}`],
    hint: (p) =>
      `Kasr qismini to'g'ri topdingiz: ${p.n}/${p.n} − ${p.a}/${p.n} = ${p.n - p.a}/${p.n}. Lekin bu ${p.n}/${p.n} — butunlardan olingan bitta butun! ` +
      `Demak, butunlar bittaga kamayadi: ${p.W} − ${p.V} − 1 = ${p.W - p.V - 1}.`,
  },
  {
    id: 'bw_keep_frac',
    kinds: BASIC,
    result: (p) => M.mix(p.W - p.V - 1, p.a, p.n),
    where: "Qolgan bo'laklarni adashtirdim",
    think: (p) => [`Bitta butunni olaman: ${p.W} − ${p.V} − 1 = ${p.W - p.V - 1}`, `Kasr qismi: ${p.a}/${p.n}`],
    hint: (p) =>
      `Bitta butunni to'g'ri ajratdingiz. Endi undan ${p.a} bo'lakni <b>olib tashlaymiz</b>: ${p.n} − ${p.a} = ${p.n - p.a}. ` +
      `Qolgan bo'laklar — ${p.n - p.a}/${p.n}, ${p.a}/${p.n} esa olib tashlangan bo'laklar.`,
  },
  {
    id: 'bw_num_whole',
    kinds: BASIC,
    when: (p) => p.V === 0 && p.W > p.a,
    result: (p) => [p.W - p.a, p.n],
    where: 'Butundan suratni ayirib yubordim',
    think: (p) => [`${p.W} − ${p.a} = ${p.W - p.a}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `${p.W} — bu ${p.W} ta butun pitsa, ${p.a} esa — bo'laklar soni. Pitsalardan bo'laklarni to'g'ridan-to'g'ri ayirib bo'lmaydi: ` +
      `avval bitta pitsani ${p.n} bo'lakka maydalaymiz.`,
  },
  {
    id: 'bw_add',
    kinds: ['matnli'],
    result: (p) => M.add(X(p), Y(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`${p.W} + ${yTxt(p)} = ${M.format(M.add(X(p), Y(p)))}`],
    hint: (p) => `Masalada qancha <b>qolgani</b> so'ralgan — demak, ayiramiz: ${p.W} − ${yTxt(p)}.`,
  },
  // --- noma'lum ayriluvchi: W − ? = R  (? = Y)
  {
    id: 'ns_add',
    kinds: NS,
    result: (p) => M.add(X(p), R(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Noma'lumni topish uchun qo'shaman: ${p.W} + ${M.format(R(p))}`],
    hint: (p) => `${p.W} dan qancha olsak, ${M.format(R(p))} qoladi? Olib tashlangan qism: ${p.W} − ${M.format(R(p))} = ${yTxt(p)}.`,
  },
  {
    id: 'ns_copy',
    kinds: NS,
    result: (p) => R(p),
    where: "Ayirmani ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${M.format(R(p))} turibdi`, `Demak, noma'lum ham shu bo'lsa kerak`],
    hint: (p) =>
      `Tekshirib ko'raylik: ${p.W} − ${M.format(R(p))} = ${M.format(M.sub(X(p), R(p)))} — ${M.format(R(p))} chiqmadi. ` +
      `Ayriluvchini topish uchun kamayuvchidan ayirmani ayiramiz.`,
  },
  {
    id: 'ns_no_dec',
    kinds: NS,
    result: (p) => M.mix(p.V + 1, p.a, p.n),
    where: 'Butundan 1 ni olishni unutdim',
    think: (p) => [`${p.W} − ${M.format(R(p))}: butunlar ${p.W} − ${p.W - p.V - 1} = ${p.V + 1}`, `Kasr: ${p.n}/${p.n} − ${p.n - p.a}/${p.n} = ${p.a}/${p.n}`],
    hint: (p) =>
      `${p.W} − ${M.format(R(p))} ni hisoblashda bitta butunni ${p.n}/${p.n} qilib maydaladik — demak, butunlar bittaga kamayadi: ` +
      `${p.W} − ${p.W - p.V - 1} − 1 = ${p.V}.`,
  },
  {
    id: 'ns_keep',
    kinds: NS,
    result: (p) => M.mix(p.V, p.n - p.a, p.n),
    where: "Qolgan bo'laklarni adashtirdim",
    think: (p) => [`Butunlar: ${p.W} − 1 − ${p.W - p.V - 1} = ${p.V}`, `Kasr: ${p.n - p.a}/${p.n}`],
    hint: (p) =>
      `Butunlarni to'g'ri topdingiz. Kasr qismi: ${p.n}/${p.n} − ${p.n - p.a}/${p.n} = ${p.a}/${p.n} — ${p.n - p.a}/${p.n} emas.`,
  },
];

export function correct(p) {
  return p.kind === 'nostandart' ? Y(p) : R(p);
}

const STORIES = [
  (w, y) => `Onam ${w} ta pitsa pishirdi. Mehmonlar ${y} pitsani yeyishdi. Necha pitsa qoldi?`,
  (w, y) => `${w} metr matodan ${y} metri ko'ylakka ishlatildi. Necha metr mato qoldi?`,
  (w, y) => `Bidonda ${w} litr sut bor edi. Undan ${y} litri qatiq ivitishga ishlatildi. Bidonda necha litr sut qoldi?`,
  (w, y) => `Uy vazifasiga ${w} soat ajratdim. Shundan ${y} soati o'tdi. Yana necha soat vaqtim bor?`,
];

function makeProblem(kind, int, opts) {
  const { minN = 3, maxN = 9, maxW = 5, mixedP = 0.4 } = opts;
  const n = int(Math.max(3, minN), Math.max(minN, maxN));
  let a = int(1, n - 1);
  // n = 2a bo'lsa, "kasrni ko'chirish" xatosi to'g'ri javobga teng chiqadi — bunday kasrni olmaymiz.
  if (2 * a === n) a = a === 1 ? 2 : a - 1;
  const mixed = int(0, 99) < mixedP * 100;
  const W = mixed ? int(2, Math.max(2, maxW)) : int(1, Math.max(1, maxW));
  const V = mixed ? int(1, W - 1) : 0;
  return { op: '-', W, V, a, n, story: kind === 'matnli' ? int(0, STORIES.length - 1) : undefined };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.kind === 'nostandart'
      ? [`Ayriluvchi = kamayuvchi − ayirma`, `${p.W} − ${M.format(R(p))} = ${yTxt(p)}`]
      : [`Bitta butunni maydalayman: 1 = ${p.n}/${p.n}`, `${p.n}/${p.n} − ${p.a}/${p.n} = ${p.n - p.a}/${p.n}`, `Butunlar: ${p.W} − 1 − ${p.V} = ${p.W - p.V - 1}`],
  whereExtra: () => "Butunlarni noto'g'ri ayirdim",
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0](p.W, M.prettyMixed(Y(p)))}`;
  if (p.kind === 'nostandart') {
    return `🧩 <b>Topishmoq:</b> ${p.W} − <b>?</b> = ${M.prettyMixed(R(p))}\nQaysi sonni ayirsak, tenglik to'g'ri bo'ladi? Men topgan son rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

export const answer = M.answer;
export const onCorrect = M.onCorrect;

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') return [M.token(X(p)), { op: '−' }, slot, { op: '=' }, M.token(R(p))];
  return [M.token(X(p)), { op: '−' }, M.token(Y(p)), { op: '=' }, slot];
}

/** Butun sonni ham pitsalar bilan ko'rsatamiz: W ta butun pitsa, har biri n bo'lakli. */
const wholePile = (p) => ({ w: p.W, a: 0, n: p.n, color: 'a' });

export function picture(p) {
  const wholes = `${'🟦'.repeat(Math.min(p.W, 9))} ${p.W} butun (har biri ${p.n}/${p.n})`;
  return [wholes, `${M.bars(Y(p), '🟧')}  olamiz`, `${M.bars(R(p), '🟩')}  qoldi`].join('\n');
}

export function pictureHint(p) {
  const lines = picture(p).split('\n');
  return p.kind === 'nostandart' ? [lines[0], lines[2]].join('\n') : lines.slice(0, 2).join('\n');
}

export function visual(p, bars) {
  if (p.kind === 'nostandart' && bars === 2) return { piles: { terms: [wholePile(p), { hidden: true }, M.pile(R(p), 'r')], ops: ['−', '='] } };
  const terms = [wholePile(p), M.pile(Y(p), 'b')];
  if (bars >= 3) terms.push(M.pile(R(p), 'r'));
  return { piles: { terms, ops: ['−', '='] } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Butunlarni va qolgan bo'laklarni alohida tekshiring.";

export function genericHint(p) {
  return `Bitta butunni bo'laklarga maydalaymiz (1 = ${p.n}/${p.n}), bo'laklarni ayiramiz, butunlar esa bittaga kamayadi.`;
}

export const why = {
  ...borrowWhy({
    question: "Nega butundan kasr ayirganda bitta butunni bo'laklarga maydalaymiz?",
    deep: (p) =>
      `💡 Tushundim! Butun pitsadan bo'lak olib bo'lmaydi — avval bitta pitsani ${p.n} ta bo'lakka bo'lamiz: 1 = ${p.n}/${p.n}. ` +
      `Endi undan ${p.a} bo'lakni olsak, ${p.n - p.a} bo'lak qoladi, butun pitsalar esa bittaga kamayadi!`,
  }),
  explainMyself: (p) =>
    `Men shunday tushundim: 1 butun = ${p.n}/${p.n}. Butundan bo'lak olish uchun bitta butunni ${p.n} ta bo'lakka maydalaymiz, ` +
    `keyin bo'laklarni ayiramiz. Shuning uchun butunlar bittaga kamayadi 🍕`,
};
