// 4-sinf, 11-modul "Kasrlar bilan amallar", 2-dars:
// maxraji bir xil aralash kasrlarni qo'shish va ayirish (darslik: I.V. Repyova, 3-qism, 91–93-darslar).
// Ayirishda kasr qismlar yetarli (birlikdan o'tib ayirish — 4-darsda).

import { makeAnalyzer } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';

export const id = '4.11.2';
export const grade = 4;
export const module = '4.11';
export const title = "Aralash sonlarni qo'shish va ayirish";
export const short = "Aralash sonlar: + va −";

export const goals = [
  "Maxraji bir xil aralash sonlarni qo'shasiz va ayirasiz: butunlarni alohida, kasr qismlarini alohida hisoblaysiz.",
  "Bo'laklar ko'payib, ulardan bitta butun yig'ilsa — uni butunlarga qo'shasiz.",
  "Nega butunlar va bo'laklar alohida hisoblanishini pitsa rasmida tushuntirasiz.",
  "Masalada qo'shish kerakmi yoki ayirish — aniqlaysiz va noma'lum sonni topasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  "Qo'shib-ayiradigan Bilmasvoy",
  'Aralash son bilimdoni Bilmasvoy',
  'Aralash son ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "Noma'lum sonni topish" };

export const levels = {
  1: { minN: 3, maxN: 6, maxW: 3, carry: 0, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { minN: 3, maxN: 9, maxW: 4, carry: 0.35, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { minN: 4, maxN: 10, maxW: 5, carry: 0.5, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

// p: { op, w1, a, w2, b, n }  →  A = w1 a/n, B = w2 b/n
const A = (p) => M.mix(p.w1, p.a, p.n);
const B = (p) => M.mix(p.w2, p.b, p.n);
const R = (p) => (p.op === '+' ? M.add(A(p), B(p)) : M.sub(A(p), B(p)));
const carry = (p) => p.op === '+' && p.a + p.b >= p.n;
const BASIC = ['mashq', 'matnli'];
const NS = ['nostandart'];

export const misconceptions = [
  // --- qo'shish
  {
    id: 'mx_add_den',
    kinds: BASIC,
    op: '+',
    result: (p) => M.add([p.w1 + p.w2, 1], [p.a + p.b, 2 * p.n]),
    where: "Maxrajlarni ham qo'shib yubordim",
    think: (p) => [`Butunlar: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}`, `Suratlar: ${p.a} + ${p.b} = ${p.a + p.b}, maxrajlar: ${p.n} + ${p.n} = ${2 * p.n}`],
    hint: (p) =>
      `Bo'laklarning kattaligi o'zgarmaydi — ular hali ham ${p.n} tadan biri. Shuning uchun maxraj ${p.n} bo'lib qoladi: ` +
      `${p.a} bo'lak + ${p.b} bo'lak = ${p.a + p.b} bo'lak.`,
  },
  {
    id: 'mx_whole_in_num',
    kinds: BASIC,
    op: '+',
    result: (p) => M.shaped(0, p.w1 + p.w2 + p.a + p.b, p.n), // Bilmasvoy oddiy kasr hisoblagan
    where: "Butunlarni suratga qo'shdim",
    think: (p) => [`Hamma sonlarni qo'shaman: ${p.w1} + ${p.a} + ${p.w2} + ${p.b} = ${p.w1 + p.w2 + p.a + p.b}`, `Maxraj: ${p.n}`],
    hint: (p) =>
      `Butun son — bu butun pitsa, surat esa bo'laklar soni. ${p.w1 + p.w2} ta butun pitsani ${p.w1 + p.w2} ta bo'lak deb sanab bo'lmaydi! ` +
      `Butunlarni alohida qo'shamiz: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}, bo'laklarni alohida: ${p.a} + ${p.b} = ${p.a + p.b}.`,
  },
  {
    id: 'mx_drop_whole',
    kinds: BASIC,
    op: '+',
    result: (p) => M.shaped(0, p.a + p.b, p.n),
    where: 'Butun qismlarni tushirib qoldirdim',
    think: (p) => [`Kasrlarni qo'shaman: ${p.a} + ${p.b} = ${p.a + p.b}`, `Maxraj: ${p.n}`],
    hint: (p) => `Kasr qismlarni to'g'ri qo'shdingiz, lekin ${p.w1} va ${p.w2} butun pitsa ham bor edi-ku! Ularni ham qo'shamiz: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}.`,
  },
  {
    id: 'mx_lost_carry',
    kinds: BASIC,
    op: '+',
    when: (p) => carry(p),
    result: (p) => M.mix(p.w1 + p.w2, p.a + p.b - p.n, p.n),
    where: "Bitta butunni qo'shishni unutdim",
    think: (p) => [`Butunlar: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}`, `Bo'laklar: ${p.a} + ${p.b} = ${p.a + p.b}, ${p.n} tasini olib tashlayman — ${p.a + p.b - p.n} qoldi`],
    hint: (p) =>
      `${p.a + p.b} ta bo'lakdan ${p.n} tasi bitta butun pitsa bo'ladi! Uni tashlab yubormaymiz — butun qismga qo'shamiz: ` +
      `${p.w1 + p.w2} + 1 = ${p.w1 + p.w2 + 1}.`,
  },
  {
    // Matnli masalada amalni noto'g'ri tanlash.
    id: 'mx_sub_instead',
    kinds: ['matnli'],
    op: '+',
    when: (p) => p.w1 > p.w2 && p.a > p.b,
    result: (p) => M.sub(A(p), B(p)),
    where: "Qo'shish o'rniga ayirib yubordim",
    think: (p) => [`Kattasidan kichigini ayiraman: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}`, `Bo'laklar: ${p.a} − ${p.b} = ${p.a - p.b}`],
    hint: () => "Masalada ikkalasi birga qancha bo'lishi so'ralgan — demak, qo'shamiz.",
  },
  // --- ayirish (kasr qismlar yetarli)
  {
    id: 'mx_sub_den',
    kinds: BASIC,
    op: '-',
    result: (p) => [p.a - p.b, 0, p.w1 - p.w2],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Butunlar: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}`, `Suratlar: ${p.a} − ${p.b} = ${p.a - p.b}, maxrajlar: ${p.n} − ${p.n} = 0`],
    hint: (p) => `Maxraj 0 bo'lib qoldi — pitsani 0 ta bo'lakka bo'lib bo'lmaydi-ku! Bo'laklar kattaligi o'zgarmaydi, maxraj o'zgarmaydi, ${p.n} bo'lib qoladi.`,
  },
  {
    id: 'mx_add_wholes',
    kinds: BASIC,
    op: '-',
    result: (p) => M.mix(p.w1 + p.w2, p.a - p.b, p.n),
    where: "Butunlarni qo'shib yubordim",
    think: (p) => [`Butunlar: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}`, `Bo'laklar: ${p.a} − ${p.b} = ${p.a - p.b}`],
    hint: (p) => `Bo'laklarni to'g'ri ayirdingiz, butunlarni esa qo'shib yubordingiz. Butun pitsalardan ham olamiz: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}.`,
  },
  {
    id: 'mx_drop_whole_sub',
    kinds: BASIC,
    op: '-',
    when: (p) => p.a > p.b,
    result: (p) => [p.a - p.b, p.n],
    where: 'Butun qismlarni tushirib qoldirdim',
    think: (p) => [`Kasrlarni ayiraman: ${p.a} − ${p.b} = ${p.a - p.b}`, `Maxraj: ${p.n}`],
    hint: (p) => `Kasr qismlarni to'g'ri ayirdingiz, lekin butun pitsalar ham bor: ${p.w1} − ${p.w2} = ${p.w1 - p.w2}. Ularni javobga yozishni unutmang.`,
  },
  {
    id: 'mx_add_instead',
    kinds: BASIC,
    op: '-',
    result: (p) => M.add(A(p), B(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Butunlar: ${p.w1} + ${p.w2} = ${p.w1 + p.w2}`, `Bo'laklar: ${p.a} + ${p.b} = ${p.a + p.b}`],
    hint: (p) => `Ayirish — olib tashlash. ${M.format(A(p))} dan ${M.format(B(p))} ni olib tashlasak, kamroq qolishi kerak-ku!`,
  },
  // --- noma'lum hadni topish: A + ? = R  yoki  A − ? = R  (? = B)
  {
    id: 'ns_add',
    kinds: NS,
    result: (p) => M.add(R(p), A(p)),
    where: "Ayirish o'rniga qo'shib yubordim",
    think: (p) => [`Noma'lumni topish uchun ikkala sonni qo'shaman: ${M.format(R(p))} + ${M.format(A(p))}`],
    hint: (p) =>
      p.op === '+'
        ? `${M.format(A(p))} ga nima qo'shsak, ${M.format(R(p))} chiqadi? Buni topish uchun ayiramiz: ${M.format(R(p))} − ${M.format(A(p))} = ${M.format(B(p))}.`
        : `${M.format(A(p))} dan qancha olsak, ${M.format(R(p))} qoladi? Olib tashlangan qism: ${M.format(A(p))} − ${M.format(R(p))} = ${M.format(B(p))}.`,
  },
  {
    id: 'ns_copy_sum',
    kinds: NS,
    op: '+',
    result: (p) => R(p),
    where: "Yig'indini ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${M.format(R(p))} turibdi`, `Demak, noma'lum ham shu bo'lsa kerak`],
    hint: (p) =>
      `Tekshirib ko'raylik: ${M.format(A(p))} + ${M.format(R(p))} = ${M.format(M.add(A(p), R(p)))} — ${M.format(R(p))} chiqmadi. ` +
      `Noma'lum qo'shiluvchini topish uchun yig'indidan ma'lum qo'shiluvchini ayiramiz.`,
  },
  {
    id: 'ns_copy_diff',
    kinds: NS,
    op: '-',
    // Natija noma'lumga teng bo'lib qolsa, bu xato emas.
    when: (p) => !M.sameAnswer(R(p), B(p)),
    result: (p) => R(p),
    where: "Ayirmani ko'chirib qo'ydim",
    think: (p) => [`Tenglikning o'ng tomonida ${M.format(R(p))} turibdi`, `Demak, noma'lum ham shu bo'lsa kerak`],
    hint: (p) =>
      `Tekshirib ko'raylik: ${M.format(A(p))} − ${M.format(R(p))} = ${M.format(M.sub(A(p), R(p)))} — ${M.format(R(p))} chiqmadi. ` +
      `Ayriluvchini topish uchun kamayuvchidan ayirmani ayiramiz.`,
  },
  {
    id: 'ns_den0',
    kinds: NS,
    result: (p) => [p.b, 0, p.w2],
    where: 'Maxrajlarni ham ayirib yubordim',
    think: (p) => [`Butunlar va suratlarni ayiraman`, `Maxrajlarni ham ayiraman: ${p.n} − ${p.n} = 0`],
    hint: (p) => `Maxraj 0 bo'lib qoldi — pitsani 0 ta bo'lakka bo'lib bo'lmaydi! Noma'lum kasrning maxraji ham ${p.n}.`,
  },
];

export function correct(p) {
  return p.kind === 'nostandart' ? B(p) : R(p);
}

function makeProblem(kind, int, opts, forcedOp) {
  const { minN = 3, maxN = 9, maxW = 4, carry: pCarry = 0.3 } = opts;
  const op = forcedOp || (int(0, 99) < 55 ? '+' : '-');
  const story = kind === 'matnli' ? int(0, STORY_COUNT - 1) : undefined;
  const n = int(Math.max(3, minN), Math.max(minN, maxN));
  if (op === '+') {
    // w1 + w2 ≤ maxW+1 — pitsalar rasmga sig'sin.
    const w1 = int(1, Math.max(1, maxW - 1));
    const w2 = int(1, Math.max(1, Math.min(maxW, 5) - w1));
    const wantCarry = int(0, 99) < pCarry * 100;
    let a, b;
    if (wantCarry) {
      a = int(1, n - 1);
      b = int(Math.max(1, n - a), n - 1);
    } else {
      a = int(1, Math.max(1, n - 2));
      b = int(1, Math.max(1, n - 1 - a));
    }
    return { op, w1, a, w2, b, n, story };
  }
  const w1 = int(2, Math.min(5, Math.max(2, maxW + 1)));
  const w2 = int(1, w1 - 1);
  const a = int(2, n - 1);
  const b = int(1, a - 1);
  return { op, w1, a, w2, b, n, story };
}

const STORY_COUNT = 4;

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) => {
    if (p.kind === 'nostandart') {
      return p.op === '+'
        ? [`Noma'lum qo'shiluvchi = yig'indi − ma'lum qo'shiluvchi`, `${M.format(R(p))} − ${M.format(A(p))} = ${M.format(B(p))}`]
        : [`Ayriluvchi = kamayuvchi − ayirma`, `${M.format(A(p))} − ${M.format(R(p))} = ${M.format(B(p))}`];
    }
    const sign = p.op === '+' ? '+' : '−';
    const lines = [`Butunlar: ${p.w1} ${sign} ${p.w2} = ${p.op === '+' ? p.w1 + p.w2 : p.w1 - p.w2}`, `Bo'laklar: ${p.a} ${sign} ${p.b} = ${p.op === '+' ? p.a + p.b : p.a - p.b}, maxraj ${p.n}`];
    if (carry(p)) lines.push(`${p.a + p.b} bo'lakdan bitta butun yig'iladi: ${M.format(R(p))}`);
    return lines;
  },
  whereExtra: (p) => (p.op === '+' ? "Kasr qismlarini noto'g'ri qo'shdim" : "Kasr qismlarini noto'g'ri ayirdim"),
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

// ------------------------------------------------------------------ shart va javob

const STORIES = {
  '+': [
    (x, y) => `Onam bozordan ${x} kg olma, keyin yana ${y} kg olma sotib oldi. Jami necha kg olma bo'ldi?`,
    (x, y) => `Birinchi kuni ${x} km, ikkinchi kuni ${y} km yo'l yurdik. Ikki kunda necha km yurdik?`,
    (x, y) => `Bir idishda ${x} litr, ikkinchisida ${y} litr suv bor. Ikkala idishda jami necha litr suv bor?`,
    (x, y) => `Akam ${x} soat, men ${y} soat kitob o'qidim. Ikkalamiz jami necha soat kitob o'qidik?`,
  ],
  '-': [
    (x, y) => `Arqonning uzunligi ${x} m edi. Undan ${y} m kesib olindi. Necha metr arqon qoldi?`,
    (x, y) => `Qopda ${x} kg un bor edi. Non yopishga ${y} kg sarflandi. Qopda necha kg un qoldi?`,
    (x, y) => `Ali ${x} km, Vali esa ${y} km yugurdi. Ali Validan necha km ko'p yugurdi?`,
    (x, y) => `Choynakda ${x} litr choy bor edi. Mehmonlarga ${y} litr quyildi. Choynakda necha litr choy qoldi?`,
  ],
};

export function statement(p) {
  if (p.kind === 'matnli') {
    const story = STORIES[p.op][p.story ?? 0];
    return `📝 <b>Masala:</b> ${story(M.prettyMixed(A(p)), M.prettyMixed(B(p)))}`;
  }
  if (p.kind === 'nostandart') {
    const eq = `${M.prettyMixed(A(p))} ${p.op === '+' ? '+' : '−'} <b>?</b> = ${M.prettyMixed(R(p))}`;
    return `🧩 <b>Topishmoq:</b> ${eq}\nQaysi sonni ${p.op === '+' ? "qo'shsak" : 'ayirsak'}, tenglik to'g'ri bo'ladi? Men topgan son rasmda <b>?</b> o'rnida turibdi.`;
  }
  return null;
}

export const answer = M.answer;
export const onCorrect = M.onCorrect;

export function tokens(p, value, color) {
  const sign = p.op === '+' ? '+' : '−';
  const slot = value ? M.token(value, color) : { q: true };
  if (p.kind === 'nostandart') return [M.token(A(p)), { op: sign }, slot, { op: '=' }, M.token(R(p))];
  return [M.token(A(p)), { op: sign }, M.token(B(p)), { op: '=' }, slot];
}

export function picture(p) {
  const verb = p.op === '+' ? "qo'shamiz" : 'olamiz';
  return [M.bars(A(p), '🟦'), `${M.bars(B(p), '🟧')}  ${verb}`, `${M.bars(R(p), '🟩')}  ${p.op === '+' ? 'jami' : 'qoldi'}`].join('\n');
}

export function pictureHint(p) {
  const lines = picture(p).split('\n');
  return p.kind === 'nostandart' ? [lines[0], lines[2]].join('\n') : lines.slice(0, 2).join('\n');
}

export function visual(p, bars) {
  const sign = p.op === '+' ? '+' : '−';
  if (p.kind === 'nostandart' && bars === 2) {
    return { piles: { terms: [M.pile(A(p), 'a'), { hidden: true }, M.pile(R(p), 'r')], ops: [sign, '='] } };
  }
  const terms = [M.pile(A(p), 'a'), M.pile(B(p), 'b')];
  if (bars >= 3) terms.push(M.pile(R(p), 'r'));
  return { piles: { terms, ops: [sign, '='] } };
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Misolga yana bir qarang 👆 Butun qismlarni va kasr qismlarini alohida tekshiring.";

export function genericHint() {
  return "Butunlarni butunlar bilan, kasr qismlarini kasr qismlar bilan hisoblaymiz; maxraj o'zgarmaydi.";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const analyze = makeAnalyzer({
  wrong: /tez(roq)?|oson|katta son|maxrajni ham qosh|maxrajlar(ni)? ham qosh|maxrajni ham ayir/,
  marks: {
    whole: /butun/,
    piece: /bolak|bolag|qism|kasr|ulush|tilim/,
    separate: /alohida|har xil|harxil|turli|boshqa narsa|bir xil narsa emas|aralashtir|farq qiladi|ozi bilan/,
    gather: /yigil|toplan|bitta butun|bir butun|butun bolad|butunga aylan/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|piroq/,
  },
  deep: (h) => (h.separate && (h.whole || h.piece || h.analogy)) || (h.piece && h.gather),
  partial: ['whole', 'piece', 'analogy'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega aralash sonlarda butunlarni alohida, kasr qismlarini alohida hisoblaymiz?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega butunlar va kasr qismlari alohida hisoblanadi? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega butunlar va bo'laklar alohida hisoblanishini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: butun pitsalar va pitsa bo'laklari haqida o'ylab ko'ring 🍕</i>",
  options: whyOptions((p) => [
    { id: 'deep', text: "Butun va bo'lak — har xil narsa" },
    { id: 'rule', text: 'Qoida shunaqa, alohida qilinadi' },
    { id: 'bad1', text: 'Shunda tezroq hisoblanadi' },
    { id: 'bad2', text: p.op === '+' ? "Maxrajlarni qo'shish qiyin" : 'Maxrajlarni ayirish qiyin' },
  ]),
  deep: (p) =>
    `💡 Tushundim! Butun pitsa bilan bitta bo'lak — har xil narsalar: butun pitsalarni butunlar bilan, bo'laklarni bo'laklar bilan sanaymiz. ` +
    (p.op === '+' ? `Agar bo'laklar ${p.n} taga yetsa — ulardan yana bitta butun pitsa yig'iladi!` : `Bo'laklar kattaligi esa o'zgarmaydi — maxraj ${p.n} bo'lib qoladi.`),
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nButun pitsalar va bo'laklarni o'ylab ko'ring 🍕",
  bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — butun pitsalar va bo'laklar bir xil narsami?",
  analyze,
  echo: () => "💡 Demak, siz aytyapsizki: butun pitsalar va bo'laklar — <b>har xil narsalar</b>, shuning uchun ularni alohida sanaymiz!",
  partial: "Butunlar va bo'laklar haqida to'g'ri gapiryapsiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Butun pitsalar va bo'laklar haqida o'ylab, yana yozib ko'ring 🍕",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: butun pitsalar va bo'laklar haqida.",
  probe: () => "Butun pitsani va pitsaning bitta bo'lagini bir xil narsa deb sanasak bo'ladimi?",
  probeOptions: [
    { id: 'yes', text: "Ha, bo'ladi" },
    { id: 'no', text: "Yo'q, bo'lmaydi" },
  ],
  probeRight: 'no',
  probeOk: "💡 Aha! Butun pitsa — bu hamma bo'laklari birga, bitta bo'lak esa undan ancha kichik. Shuning uchun ularni alohida sanaymiz! Rahmat 🤗",
  probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nButun pitsa bitta bo'lakdan ancha katta-ku!",
  explainMyself: (p) =>
    `Men shunday tushundim: butun pitsalar butunlar bilan, bo'laklar bo'laklar bilan ${p.op === '+' ? "qo'shiladi" : 'ayiriladi'}. ` +
    `Bo'laklar soni ${p.n} taga yetsa — ulardan bitta butun pitsa yig'iladi 🍕`,
  samples: {
    deep: ["Butun pitsalar va bo'laklar har xil narsa, ularni alohida sanaymiz", 'бутунлар ва бўлаклар ҳар хил нарса', "bo'laklar ko'paysa bitta butun yig'iladi"],
    partial: ["pitsa bo'laklarini qo'shamiz", 'бўлакларни қўшамиз'],
    rule: ['qoida shunaqa', 'қоида шунақа'],
    wrong: ["shunda tezroq bo'ladi", 'махражни ҳам қўшамиз'],
    unknown: ['bilmadim', 'ok'],
  },
};
