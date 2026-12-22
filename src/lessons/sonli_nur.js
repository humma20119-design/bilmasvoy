// 4-sinf, 10-modul "Kasr tushunchasi", 4-dars:
// kasrlarning sonli nurda tasvirlanishi (darslik: I.V. Repyova, 3-qism, 81-dars).
// 'line': nurda har bir birlik kesma n ta teng bo'lakka bo'lingan, A nuqta k-chiziqchada → A = k/n.
// 'scale' (nostandart): nurda faqat 0 va S belgilangan, ular orasi t bo'lakka bo'lingan → A = k·S/t.

import { makeAnalyzer } from '../explain.js';
import { makeTools, whyOptions } from './lib/base.js';
import * as M from './lib/mixed.js';
import { pretty } from '../fraction.js';

export const id = '4.10.4';
export const grade = 4;
export const module = '4.10';
export const title = 'Kasrlarni sonli nurda belgilash';
export const short = 'Kasrlar sonli nurda';

export const goals = [
  "Sonli nurda 0 dan 1 gacha bo'lgan kesma nechta teng bo'lakka bo'linganini topasiz va nuqtaga mos kasrni yozasiz.",
  "Chiziqchalarni emas, bo'laklarni sanash kerakligini tushunasiz va tushuntirasiz.",
  "1 dan katta kasrlar va aralash sonlarni nurda topasiz.",
  "Nurda 1 yozilmagan bo'lsa ham, boshqa sonlar yordamida bitta bo'lak nechaga tengligini topasiz.",
];

export const titles = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Sonli nurda yuradigan Bilmasvoy',
  'Sonli nur bilimdoni Bilmasvoy',
  'Sonli nur ustasi Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

export const kinds = { mashq: 'Misol', matnli: 'Matnli masala', nostandart: "1 belgilanmagan nur" };

export const levels = {
  1: { maxU: 1, maxN: 6, pCorrect: 0.2, kinds: { mashq: 1 } },
  2: { maxU: 2, maxN: 8, pCorrect: 0.25, kinds: { mashq: 0.5, matnli: 0.5 } },
  3: { maxU: 3, maxN: 6, pCorrect: 0.3, kinds: { mashq: 0.3, matnli: 0.35, nostandart: 0.35 } },
};

const BASIC = ['mashq', 'matnli'];
// Xato javob Bilmasvoy hisoblagan shaklda (oddiy kasr) ko'rsatiladi — shunda xatoning sababi ko'rinadi.
const raw = (top, den) => M.shaped(0, top, den);
const NS = ['nostandart'];

export const misconceptions = [
  {
    id: 'nl_ticks',
    kinds: BASIC,
    op: 'line',
    result: (p) => raw(p.k, p.n + 1),
    where: 'Chiziqchalarni sanab maxraj qildim',
    think: (p) => [`0 dan 1 gacha chiziqchalarni sanayman: ${p.n + 1} ta`, `A gacha ${p.k} ta bo'lak — ${p.k}/${p.n + 1}`],
    hint: (p) =>
      `0 dan 1 gacha ${p.n + 1} ta chiziqcha, lekin ular orasida ${p.n} ta <b>bo'lak</b> bor — chiziqchalar bo'laklardan doim bittaga ko'p. ` +
      `Maxraj — bo'laklar soni: ${p.n}.`,
  },
  {
    id: 'nl_zero',
    kinds: BASIC,
    op: 'line',
    result: (p) => raw(p.k + 1, p.n),
    where: '0 dagi chiziqchani ham sanadim',
    think: (p) => [`0 dan A gacha chiziqchalarni sanayman: ${p.k + 1} ta`, `Maxraj: ${p.n}`],
    hint: (p) => `A gacha ${p.k + 1} ta chiziqcha bor, lekin ular orasida ${p.k} ta bo'lak. 0 — bu boshlanish nuqtasi, u bo'lak emas.`,
  },
  {
    id: 'nl_all',
    kinds: BASIC,
    op: 'line',
    when: (p) => p.U >= 2,
    result: (p) => raw(p.k, p.U * p.n),
    where: "Butun nurni 1 deb oldim",
    think: (p) => [`Nurda jami ${p.U * p.n} ta bo'lak`, `A gacha ${p.k} ta — ${p.k}/${p.U * p.n}`],
    hint: (p) => `Maxraj — <b>bitta butun</b> (0 dan 1 gacha) nechta bo'lakka bo'linganini bildiradi: ${p.n} ta. Butun nur esa ${p.U} ta butundan iborat.`,
  },
  {
    id: 'nl_inner',
    kinds: BASIC,
    op: 'line',
    when: (p) => p.n >= 3,
    result: (p) => raw(p.k, p.n - 1),
    where: "0 va 1 dagi chiziqchani sanamadim",
    think: (p) => [`0 va 1 orasidagi chiziqchalar: ${p.n - 1} ta`, `Maxraj: ${p.n - 1}`],
    hint: (p) => `0 va 1 orasidagi ${p.n - 1} ta chiziqcha 0 dan 1 gacha bo'lgan kesmani ${p.n} ta bo'lakka bo'ladi. Maxraj — bo'laklar soni: ${p.n}.`,
  },
  {
    id: 'nl_last',
    kinds: BASIC,
    op: 'line',
    when: (p) => p.k > p.n && p.k % p.n !== 0,
    result: (p) => raw(p.k % p.n, p.n),
    where: 'Butunlarni sanamadim',
    think: (p) => [`Oxirgi butunda A gacha ${p.k % p.n} ta bo'lak`, `Javob: ${p.k % p.n}/${p.n}`],
    hint: (p) => `A nuqta ${Math.floor(p.k / p.n)} dan keyin turibdi — demak, undan oldingi ${Math.floor(p.k / p.n)} ta butunni ham hisobga olamiz: ${M.format([p.k, p.n])}.`,
  },
  // --- 1 belgilanmagan nur: 0 va S orasida t ta bo'lak
  {
    id: 'ns_unit',
    kinds: NS,
    op: 'scale',
    result: (p) => raw(p.k, p.t),
    where: 'Oxiridagi sonni 1 deb oldim',
    think: (p) => [`0 dan oxirigacha ${p.t} ta bo'lak`, `A gacha ${p.k} ta — ${p.k}/${p.t}`],
    hint: (p) =>
      `Nurning oxirida 1 emas, ${p.S} turibdi! ${p.t} ta bo'lak — bu ${p.S} butun, demak bitta bo'lak = ${p.S}/${p.t}. ` +
      `A gacha ${p.k} ta bo'lak: ${p.k} × ${p.S}/${p.t} = ${p.k * p.S}/${p.t}.`,
  },
  {
    id: 'ns_ticks',
    kinds: NS,
    op: 'scale',
    result: (p) => raw(p.k * p.S, p.t + 1),
    where: 'Chiziqchalarni sanab maxraj qildim',
    think: (p) => [`Chiziqchalar: ${p.t + 1} ta`, `Bitta bo'lak = ${p.S}/${p.t + 1}`],
    hint: (p) => `0 dan ${p.S} gacha ${p.t + 1} ta chiziqcha, lekin ${p.t} ta bo'lak. Bitta bo'lak = ${p.S}/${p.t}.`,
  },
  {
    id: 'ns_zero',
    kinds: NS,
    op: 'scale',
    result: (p) => raw((p.k + 1) * p.S, p.t),
    where: '0 dagi chiziqchani ham sanadim',
    think: (p) => [`A gacha chiziqchalar: ${p.k + 1} ta`, `${p.k + 1} × ${p.S}/${p.t}`],
    hint: (p) => `A gacha ${p.k + 1} ta chiziqcha, lekin ${p.k} ta bo'lak — 0 bo'lak emas, boshlanish nuqtasi.`,
  },
];

export function correct(p) {
  return p.op === 'scale' ? [p.k * p.S, p.t] : [p.k, p.n];
}

const STORIES = [
  () => `Chumoli 0 dan yo'lga chiqib, A nuqtagacha emaklab bordi. Nurda 0 dan 1 gacha — 1 metr. Chumoli necha metr yo'l bosdi?`,
  () => `Salyangoz 0 dan A nuqtagacha sudralib bordi. Nurda 0 dan 1 gacha — 1 metr. Salyangoz necha metr yo'l bosdi?`,
  () => `Ali uydan (0) chiqib, A nuqtadagi do'kongacha bordi. Nurda 0 dan 1 gacha — 1 km. Ali necha km yurdi?`,
  () => `Chelakka suv quyildi. Nurda 0 dan 1 gacha — 1 litr, A nuqta quyilgan suvni ko'rsatadi. Necha litr suv quyildi?`,
];

function makeProblem(kind, int, opts) {
  const { maxU = 2, maxN = 8 } = opts;
  if (kind === 'nostandart') {
    const S = int(2, 3);
    let t = int(S + 1, 10);
    if (t % S === 0) t++; // 1 chiziqchaga to'g'ri kelib qolmasin
    const k = int(1, t - 1);
    return { op: 'scale', S, t, k };
  }
  const U = int(1, Math.max(1, maxU));
  const n = int(2, Math.max(2, maxN));
  let k = int(1, U * n - 1);
  if (k % n === 0) k = k === U * n - 1 ? k - 1 : k + 1; // butun songa tushmasin
  if (k <= 0) k = 1;
  return { op: 'line', U, n, k, story: kind === 'matnli' ? int(0, STORIES.length - 1) : undefined };
}

const tools = makeTools({
  misconceptions,
  correct,
  makeProblem,
  same: M.sameAnswer,
  think: (p) =>
    p.op === 'scale'
      ? [`0 dan ${p.S} gacha ${p.t} ta bo'lak — bitta bo'lak = ${p.S}/${p.t}`, `A gacha ${p.k} ta bo'lak: ${p.k * p.S}/${p.t}`]
      : [`0 dan 1 gacha ${p.n} ta teng bo'lak — har biri 1/${p.n}`, `A gacha ${p.k} ta bo'lak: ${p.k}/${p.n}`],
  whereExtra: () => "Nuqtani noto'g'ri o'qidim",
});

export const { generate, diagnose, reasoning, whereOptions, findMisconception, applicable } = tools;

export function statement(p) {
  if (p.kind === 'matnli') return `📝 <b>Masala:</b> ${STORIES[p.story ?? 0]()}`;
  if (p.kind === 'nostandart') {
    return `🧩 <b>Topishmoq:</b> bu nurda 1 belgilanmagan — faqat 0 va ${p.S}. A nuqta qaysi sonni bildiradi? Men topgan son rasmda turibdi.`;
  }
  return null;
}

export const answer = {
  input: 'mixed',
  example: '3/5',
  prompt: "Javobni kasr (masalan: <b>3/5</b>) yoki aralash son (masalan: <b>1 2/5</b>) ko'rinishida yozib yuboring.",
  invalid: "Javobni raqamlar bilan yozing: <b>3/5</b> yoki <b>1 2/5</b> 🙂",
  parse: M.parse,
  equal: M.answer.equal,
  format: M.format,
};

export const onCorrect = M.onCorrect;

function line(p) {
  if (p.op === 'scale') return { U: 1, n: p.t, segs: p.t, k: p.k, label: 'A', majors: [{ i: 0, text: '0' }, { i: p.t, text: String(p.S) }] };
  return { U: p.U, n: p.n, k: p.k, label: 'A' };
}

export function tokens(p, value, color) {
  const slot = value ? M.token(value, color) : { q: true };
  return { eq: [{ word: 'A', big: true }, { op: '=' }, slot], numline: line(p) };
}

/** To'liq yechim — so'z bilan (rasm nurning o'zida). */
export function picture(p) {
  if (p.op === 'scale') {
    return `0 dan ${p.S} gacha ${p.t} ta teng bo'lak (chiziqchalar ${p.t + 1} ta) — bitta bo'lak ${pretty([p.S, p.t])}. A gacha ${p.k} ta bo'lak: ${p.k} × ${pretty([p.S, p.t])} = ${pretty([p.k * p.S, p.t])}.`;
  }
  return `0 dan 1 gacha ${p.n} ta teng bo'lak (chiziqchalar ${p.n + 1} ta) — har biri ${pretty([1, p.n])}. 0 dan A gacha ${p.k} ta bo'lak: ${M.prettyMixed([p.k, p.n])}.`;
}

export function pictureHint(p) {
  if (p.op === 'scale') return `0 dan ${p.S} gacha nechta teng <b>bo'lak</b> bor (chiziqchalarni emas, ular orasidagi bo'laklarni sanang)? Unda bitta bo'lak nechaga teng?`;
  return `0 dan 1 gacha nechta teng <b>bo'lak</b> bor (chiziqchalarni emas, ular orasidagi bo'laklarni sanang)? 0 dan A gacha-chi?`;
}

export const whereRetry = "Hmm, unaqa emas shekilli 🤔 Nurga yana bir qarang 👆 Chiziqchalarni emas, bo'laklarni sanang.";

export function genericHint(p) {
  return p.op === 'scale'
    ? "Avval bitta bo'lak nechaga tengligini topamiz (oxirgi sonni bo'laklar soniga bo'lamiz), keyin A gacha nechta bo'lak borligini sanaymiz."
    : "Maxraj — 0 dan 1 gacha bo'lgan bo'laklar soni, surat — 0 dan A gacha bo'lgan bo'laklar soni.";
}

// ------------------------------------------------------------------ "Nega?" bosqichi

const analyze = makeAnalyzer({
  wrong: /kasr bolmaydi|chiroyli|oson|korinadi/,
  marks: {
    piece: /bolak|qism|oraliq|kesma|masofa/,
    tick: /chiziqcha|nuqta|belgi/,
    whole: /butun|\bbir\b|\b1\b/,
    between: /orasida|oralig|0 dan|nol/,
    count: /nechta|soni|sanaymiz|sana/,
    meaning: /maxraj.{0,40}(bolin|nechta|butun)/,
  },
  deep: (h) => h.meaning || (h.piece && (h.whole || h.between)) || (h.piece && h.tick && h.count),
  partial: ['piece', 'tick', 'whole'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/,
});

export const why = {
  ask: "Yana bir savolim bor 🤔 <b>Nega sonli nurda chiziqchalarni emas, bo'laklarni sanaymiz?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
  askShort: "O'z so'zlaringiz bilan yozib yuboring: nega chiziqchalarni emas, bo'laklarni sanaymiz? ✍️",
  explainPrompt:
    "Zo'r! Eshitaman 👂 Nega chiziqchalarni emas, bo'laklarni sanashimizni o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: 0 dan 1 gacha chiziqchalar va bo'laklarni alohida sanab ko'ring 📏</i>",
  options: whyOptions([
    { id: 'deep', text: "Maxraj — butundagi bo'laklar soni" },
    { id: 'rule', text: 'Qoida shunaqa' },
    { id: 'bad1', text: "Chiziqchalar yaxshiroq ko'rinadi" },
    { id: 'bad2', text: "Sonli nurda kasr bo'lmaydi" },
  ]),
  deep: (p) =>
    p.op === 'scale'
      ? `💡 Tushundim! Kasr — bu bo'laklar, chiziqchalar esa ularning chegaralari. 0 dan ${p.S} gacha ${p.t} ta bo'lak, ${p.t + 1} ta chiziqcha — chiziqcha doim bittaga ko'p!`
      : `💡 Tushundim! Maxraj — butun nechta teng bo'lakka bo'linganini bildiradi. 0 dan 1 gacha ${p.n} ta bo'lak, ${p.n + 1} ta chiziqcha — chiziqcha doim bittaga ko'p!`,
  rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\n0 dan 1 gacha chiziqchalar va bo'laklarni alohida sanab ko'ring 📏",
  bad: "Hmm, bunga ishonmayman 🤨 Nurga qarang — 0 dan 1 gacha nechta chiziqcha va nechta bo'lak bor?",
  analyze,
  echo: () => "💡 Demak, siz aytyapsizki: kasr — <b>bo'laklar</b>, chiziqchalar esa faqat ularning chegaralari. Shuning uchun bo'laklarni sanaymiz!",
  partial: "To'g'ri yo'ldasiz! 👍 Lekin bitta narsani tushunmadim...",
  ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? 0 dan 1 gacha chiziqchalar va bo'laklarni sanab, yana yozib ko'ring 📏",
  unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: chiziqchalar va bo'laklar soni haqida.",
  probe: (p) => (p.op === 'scale' ? `0 dan ${p.S} gacha ${p.t + 1} ta chiziqcha bor. Bo'laklar ham ${p.t + 1} tami?` : `0 dan 1 gacha ${p.n + 1} ta chiziqcha bor. Bo'laklar ham ${p.n + 1} tami?`),
  probeOptions: [
    { id: 'yes', text: 'Ha' },
    { id: 'no', text: "Yo'q" },
  ],
  probeRight: 'no',
  probeOk: "💡 Aha! Chiziqchalar bo'laklardan doim bittaga ko'p — shuning uchun kasrni topishda bo'laklarni sanaymiz! Rahmat 🤗",
  probeBad: "Hmm, yana bir sanab ko'raylik 🤔\n\n{picture}\n\n",
  explainMyself: (p) =>
    `Men shunday tushundim: kasr — bo'laklar soni haqida. Chiziqchalar faqat bo'laklarning chegarasi, ular doim bittaga ko'p. ` +
    (p.op === 'scale' ? `Shuning uchun 0 dan ${p.S} gacha ${p.t} ta bo'lak bor 📏` : `Shuning uchun 0 dan 1 gacha ${p.n} ta bo'lak — maxraj ${p.n} 📏`),
  samples: {
    deep: ["0 dan 1 gacha nechta teng bo'lak borligini sanaymiz", "maxraj butun nechta bo'lakka bo'linganini bildiradi", 'бўлакларни санаймиз, чизиқчаларни эмас'],
    partial: ['chiziqchalarni sanaymiz', 'бўлаклар'],
    rule: ['qoida shunaqa', 'қоида шунақа'],
    wrong: ["sonli nurda kasr bo'lmaydi", 'shunda chiroyli'],
    unknown: ['bilmadim', 'ok'],
  },
};
