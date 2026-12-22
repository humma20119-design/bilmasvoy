// 4-sinf, 11-modul "Kasrlar bilan amallar", 4-dars:
// kasrlarni birlikdan o'tib ayirish (darslik: I.V. Repyova, 3-qism, 97–98-darslar).
// Masala: w1 a/n − w2 b/n, bunda a < b (kasr qism yetmaydi). Javob: (w1 − w2 − 1) + (n + a − b)/n.

import { makeTools } from './lib/base.js';
import { borrowWhy } from './lib/why_borrow.js';
import * as M from './lib/mixed.js';

export const id = '4.11.4';
export const grade = 4;
export const module = '4.11';
export const title = "Kasrlarni birlikdan o'tib ayirish";
export const short = "Birlikdan o'tib ayirish";

export const goals = [
  "Kamayuvchining kasr qismi ayriluvchinikidan kichik bo'lsa, bitta butunni kasrga aylantirib ayiradi.",
  "Butundan olingan birlikni n/n ko'rinishida kasr qismga qo'shadi va butunlarni bittaga kamaytiradi.",
  "Nega birlikdan o'tish kerakligini pitsalar modeli orqali o'z so'zi bilan tushuntiradi.",
  "Matnli masalani yechadi va noma'lum ayriluvchini topadi.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  "Birlikdan o'tadigan Bilmasvoy",
  'Ayirish bilimdoni Bilmasvoy',
  'Ayirish ustasi Bilmasvoy',
  'Bilarmon (sobiq Bilmasvoy)',
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Noma'lum ayriluvchini topish" };

export const levels = {
  1: { minN: 3, maxN: 6, maxW: 3, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { minN: 4, maxN: 9, maxW: 5, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { minN: 4, maxN: 10, maxW: 6, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// p: { op: '-', w1, a, w2, b, n }, a < b
const A = (p) => M.mix(p.w1, p.a, p.n);
const B = (p) => M.mix(p.w2, p.b, p.n);
const R = (p) => M.sub(A(p), B(p));
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];
const f = M.format;

export const misconceptions = [
  {
    id: 'br_swap',
    kinds: BASIC,
    result: (p) => M.mix(p.w1 - p.w2, p.b - p.a, p.n),
    where: 'Suratlarni teskari ayirdim',
    think: (p) => [`Butunlar: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}`, `${p.a} dan ${p.b} ni ayirib bo'lmaydi — ${p.b} − ${p.a} = ${p.b - p.a} qilaman`],
    hint: (p) =>
      `${p.a} bo'lakdan ${p.b} bo'lakni olib bo'lmaydi — lekin ularning o'rnini almashtirib bo'lmaydi! ` +
      `Bitta butunni maydalaymiz: ${p.a}/${p.n} + ${p.n}/${p.n} = ${p.n + p.a}/${p.n}. Endi ${p.n + p.a} − ${p.b} = ${p.n + p.a - p.b}.`,
  },
  {
    id: 'br_no_dec',
    kinds: BASIC,
    result: (p) => M.mix(p.w1 - p.w2, p.n + p.a - p.b, p.n),
    where: 'Butundan 1 ni olishni unutdim',
    think: (p) => [`Bo'laklar: ${p.n + p.a} − ${p.b} = ${p.n + p.a - p.b}`, `Butunlar: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}`],
    hint: (p) =>
      `Bo'laklarni to'g'ri hisobladingiz! Lekin ${p.n} ta qo'shimcha bo'lak ${p.w1} butundan bittasini maydalab olingan edi. ` +
      `Demak, butunlar bittaga kamayadi: ${p.w1} − 1 − ${p.w2} = ${p.w1 - p.w2 - 1}.`,
  },
  {
    id: 'br_ten',
    kinds: BASIC,
    when: (p) => p.n !== 10,
    // Kasr qism maxrajdan katta bo'lib qolishi mumkin — aynan shunday ko'rsatamiz (xatoning sababi ko'rinsin).
    result: (p) => M.shaped(p.w1 - p.w2 - 1, 10 + p.a - p.b, p.n),
    where: "Butunni 10 ta bo'lak deb oldim",
    think: (p) => [`Ustun bo'yicha ayirishdagidek 10 ni qarz olaman: ${10 + p.a} − ${p.b} = ${10 + p.a - p.b}`, `Butunlar: ${p.w1} − 1 − ${p.w2} = ${p.w1 - p.w2 - 1}`],
    hint: (p) =>
      `Bu yerda o'nliklar yo'q! Bitta butun pitsa — bu ${p.n} ta bo'lak (${p.n}/${p.n}), 10 ta emas. ` +
      `Shuning uchun ${p.a} ga ${p.n} ni qo'shamiz: ${p.n + p.a} − ${p.b} = ${p.n + p.a - p.b}.`,
  },
  {
    id: 'br_zero',
    kinds: BASIC,
    result: (p) => [p.w1 - p.w2, 1],
    where: "Ayirib bo'lmaydi deb 0 yozdim",
    think: (p) => [`Butunlar: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}`, `${p.a} dan ${p.b} ni ayirib bo'lmaydi — kasr qismi 0`],
    hint: (p) =>
      `Bo'laklar yetmasa, ularni yo'q deb hisoblamaymiz — bitta butunni maydalab olamiz: ${p.a}/${p.n} + ${p.n}/${p.n} = ${p.n + p.a}/${p.n}.`,
  },
  {
    id: 'br_add',
    kinds: ['matnli'],
    result: (p) => M.add(A(p), B(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`${f(A(p))} + ${f(B(p))} = ${f(M.add(A(p), B(p)))}`],
    hint: (p) => `Masalada qancha <b>qolgani</b> (yoki qanchaga farq qilishi) so'ralgan — demak, ayiramiz: ${f(A(p))} − ${f(B(p))}.`,
  },
  // --- noma'lum ayriluvchi: A − ? = R  (? = B)
  {
    id: 'ns_add',
    kinds: NS,
    result: (p) => M.add(A(p), R(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Noma'lumni topish uchun qo'shaman: ${f(A(p))} + ${f(R(p))}`],
    hint: (p) => `${f(A(p))} dan qancha olsak, ${f(R(p))} qoladi? Olib tashlangan qism: ${f(A(p))} − ${f(R(p))} = ${f(B(p))}.`,
  },
  {
    id: 'ns_copy',
    kinds: NS,
    result: (p) => R(p),
    where: "Ayirmani ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${f(R(p))} turibdi`, `Demak, noma'lum ham shu bo'lsa kerak`],
    hint: (p) =>
      `Tekshirib ko'raylik: ${f(A(p))} − ${f(R(p))} = ${f(M.sub(A(p), R(p)))} — ${f(R(p))} chiqmadi. Ayriluvchini topish uchun kamayuvchidan ayirmani ayiramiz.`,
  },
  {
    id: 'ns_den0',
    kinds: NS,
    result: (p) => [p.b, 0, p.w2],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Butunlar va suratlarni ayiraman`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`],
    hint: (p) => `Maxraj 0 bo'lib qoldi — pitsani 0 ta bo'lakka bo'lib bo'lmaydi! Noma'lum sonning maxraji ham ${p.n}.`,
  },
];

export function correct(p) {
  return p.kind === 'nostandart' ? B(p) : R(p);
}

const STORIES = [
  (x, y) => `Arqonning uzunligi ${x} m edi. Undan ${y} m kesib olindi. Necha metr arqon qoldi?`,
  (x, y) => `Savatda ${x} kg uzum bor edi. Qo'shnilarga ${y} kg berildi. Savatda necha kg uzum qoldi?`,
  (x, y) => `Ali ${x} km, Vali esa ${y} km yugurdi. Ali Validan necha km ko'p yugurdi?`,
  (x, y) => `Bakda ${x} litr suv bor edi. Gullarni sug'orishga ${y} litr ishlatildi. Bakda necha litr suv qoldi?`,
];

function makeProblem(kind, int, opts) {
  const { minN = 4, maxN = 9, maxW = 5 } = opts;
  const n = int(Math.max(3, minN), Math.max(minN, maxN));
  const w1 = int(2, Math.max(2, maxW));
  const w2 = int(0, w1 - 1);
  const b = int(2, n - 1);
  const a = int(1, b - 1);
  return { op: '-', w1, a, w2, b, n, story: kind === 'matnli' ? int(0, STORIES.length - 1) : undefined };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.kind === 'nostandart'
      ? [`Ayriluvchi = kamayuvchi − ayirma`, `${f(A(p))} − ${f(R(p))} = ${f(B(p))}`]
      : [
          `${p.a} dan ${p.b} ni ayirib bo'lmaydi — bitta butunni maydalayman: ${p.a}/${p.n} + ${p.n}/${p.n} = ${p.n + p.a}/${p.n}`,
          `Bo'laklar: ${p.n + p.a} − ${p.b} = ${p.n + p.a - p.b}`,
          `Butunlar: ${p.w1} − 1 − ${p.w2} = ${p.w1 - p.w2 - 1}`,
        ],
  whereExtra: () => "Butunlarni noto'g'ri ayirdim",
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0](M.prettyMixed(A(p)), M.prettyMixed(B(p)))}`;
  if (p.kind === 'nostandart') {
    return `🧩 <b>Topishmoq:</b> ${M.prettyMixed(A(p))} − <b>?</b> = ${M.prettyMixed(R(p))}\nQaysi sonni ayirsak, tenglik to'g'ri bo'ladi? Men topgan son rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

export const answer = M.answer;
export const onCorrect = M.onCorrect;

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') return [M.token(A(p)), { op: '−' }, slot, { op: '=' }, M.token(R(p))];
  return [M.token(A(p)), { op: '−' }, M.token(B(p)), { op: '=' }, slot];
}

export function picture(p) {
  return [M.bars(A(p), '🟦'), `${M.bars(B(p), '🟧')}  olamiz`, `${M.bars(R(p), '🟩')}  qoldi`].join('\n');
}

export function pictureHint(p) {
  const lines = picture(p).split('\n');
  return p.kind === 'nostandart' ? [lines[0], lines[2]].join('\n') : lines.slice(0, 2).join('\n');
}

export function visual(p, bars) {
  if (p.kind === 'nostandart' && bars === 2) return { piles: { terms: [M.pile(A(p), 'a'), { hidden: true }, M.pile(R(p), 'r')], ops: ['−', '='] } };
  const terms = [M.pile(A(p), 'a'), M.pile(B(p), 'b')];
  if (bars >= 3) terms.push(M.pile(R(p), 'r'));
  return { piles: { terms, ops: ['−', '='] } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Kasr qismida bo'laklar yetarlimi? Butunlarni ham tekshiring.";

export function genericHint(p) {
  return `Bo'laklar yetmasa, bitta butunni maydalaymiz: ${p.a}/${p.n} + ${p.n}/${p.n} = ${p.n + p.a}/${p.n}; butunlar esa bittaga kamayadi.`;
}

export const why = {
  ...borrowWhy({
    question: "Nega bo'laklar yetmasa, bitta butunni bo'laklarga maydalaymiz?",
    deep: (p) =>
      `💡 Tushundim! ${p.a} bo'lakdan ${p.b} bo'lakni olib bo'lmaydi — bitta butun pitsani ${p.n} bo'lakka maydalaymiz. ` +
      `Endi ${p.a} + ${p.n} = ${p.a + p.n} bo'lak bor, undan ${p.b} ni olsak — ${p.n + p.a - p.b} qoladi. Butun pitsalar esa bittaga kamayadi!`,
  }),
  explainMyself: (p) =>
    `Men shunday tushundim: bo'laklar yetmasa, bitta butunni ${p.n} bo'lakka maydalaymiz (1 = ${p.n}/${p.n}) va bo'laklarga qo'shamiz. ` +
    `Keyin bo'laklarni ayiramiz, butunlar esa bittaga kamayadi 🍕`,
};
