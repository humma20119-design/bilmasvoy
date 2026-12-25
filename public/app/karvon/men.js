// «Men kimman?» — mantiq. O'yinchi o'zining kimligini bilmaydi, uni jonivorlar munosabatidan topadi. (SVU)
//
// Munosabat: 'A' — hurdi, 'Q' — qochdi, 'Y' — yaqin keldi, 'P' — parvo qilmadi.
// Kimlik oldindan tanlab qo'yilmaydi: o'yin har safar eng noqulay munosabatni ko'rsatadi (zargar tarozisidagidek),
// shuning uchun tavakkal o'tmaydi — javob faqat kuzatuvlardan bitta nomzod qolganda qabul qilinadi.

export const WHO = ['bori', 'tulki', 'mushuk', 'chopon', 'it', 'qoy', 'sichqon', 'tovuq'];
export const SEERS = ['it', 'qoy', 'sichqon', 'tovuq'];

// Ustunlar tartibi: WHO
const row = (s) => Object.fromEntries(WHO.map((w, i) => [w, s[i]]));
/** Yaqindan ko'rganda */
export const NEAR = { it: row('AAAYYPPP'), qoy: row('QPPYQYPP'), sichqon: row('QQQQQPYP'), tovuq: row('QQPYPPPY') };
/** Uzoqdan ko'rganda: faqat kattaligi va qomati bilinadi */
export const FAR = { it: row('AAPAAPPP'), qoy: row('QQPPQPPP'), sichqon: row('PQQPPPPP'), tovuq: row('QQQYQPPP') };
export const costOf = (level, d) => (level.far ? (d === 'n' ? 2 : 1) : 1);
export const react = (seer, d, who) => (d === 'f' ? FAR : NEAR)[seer][who];

/** Holat: { cand: [kimliklar], av: { jonivor: 2 (hammasi mumkin) | 1 (faqat yaqindan) | 0 } } */
export const initial = (level) => ({ cand: [...level.cand], av: Object.fromEntries(level.seers.map((s) => [s, level.far ? 2 : 1])) });

export function options(level, st) {
  const out = [];
  for (const s of level.seers) {
    if (st.av[s] >= 1) out.push({ who: s, d: 'n' });
    if (st.av[s] === 2) out.push({ who: s, d: 'f' });
  }
  return out;
}
export function apply(st, m, res) {
  const cand = st.cand.filter((c) => react(m.who, m.d, c) === res);
  const left = m.d === 'n' || res === 'Q' ? 0 : 1; // qochib ketgan jonivor qaytmaydi
  return { cand, av: { ...st.av, [m.who]: left } };
}
export const outcomes = (st, m) => [...new Set(st.cand.map((c) => react(m.who, m.d, c)))];

const memo = new Map();
/** Eng yomon holatda ham aniq topish uchun yetadigan eng kam qadam (Infinity — iloji yo'q). */
export function need(level, st) {
  if (st.cand.length <= 1) return 0;
  const key = `${level.far ? 1 : 0}|${st.cand.join()}|${level.seers.map((s) => s + st.av[s]).join()}`;
  if (memo.has(key)) return memo.get(key);
  let best = Infinity;
  for (const m of options(level, st)) {
    const outs = outcomes(st, m);
    if (outs.length === 1 && m.d === 'n') continue;
    let worst = 0;
    for (const r of outs) worst = Math.max(worst, need(level, apply(st, m, r)));
    best = Math.min(best, worst + costOf(level, m.d));
  }
  memo.set(key, best);
  return best;
}
export const BESTOF = (level) => need(level, initial(level));

/** Eng yaxshi keyingi yaqinlashishlar (maslahat va qiyinlikni o'lchash uchun). */
export function bestMoves(level, st) {
  const n = need(level, st);
  return options(level, st).filter((m) => costOf(level, m.d) + Math.max(...outcomes(st, m).map((r) => need(level, apply(st, m, r)))) === n);
}

/** Eng noqulay munosabatlar: qolgan qadamda topib bo'lmaydiganlari, bo'lmasa eng ko'p qadam talab qiladiganlari. */
export function worstOutcomes(level, st, m, left) {
  const o = outcomes(st, m).map((res) => {
    const next = apply(st, m, res);
    const n = need(level, next);
    return { res, next, dead: n > left, n };
  });
  o.sort((a, b) => Number(b.dead) - Number(a.dead) || b.n - a.n);
  const t = o[0];
  return o.filter((x) => x.dead === t.dead && x.n === t.n);
}
/** Javob: faqat bitta nomzod qolgan bo'lsa to'g'ri; aks holda boshqa mumkin bo'lgan kimlik ko'rsatiladi. */
export function judge(st, who) {
  const other = st.cand.find((c) => c !== who);
  return other ? { ok: false, truth: other, possible: st.cand.includes(who) } : { ok: st.cand[0] === who, truth: st.cand[0] };
}

// ------------------------------------------------------------------ bo'limlar va darajalar
const ALL = SEERS;
const L = (title, cand, seers, story, thought, o = {}) => ({ title, cand: cand.split(' '), seers: seers ? seers.split(' ') : ALL, story, thought, ...o });
const RAW = [
  {
    id: 'mk-tanish',
    name: 'Men kimman: tanish',
    levels: [
      L('Uyg\'onish', 'bori mushuk chopon', 'it qoy', "Tong. O'tloqda uyg'ondingiz, lekin atrofingiz tuman: qo'lingizni ham, soyangizni ham ko'rmaysiz. Jonivorlar esa sizni ko'rib turibdi.", "Siz o'zingizni ko'rmadingiz, lekin boshqalar sizni ko'rsatib berdi.", { k: 2 }),
      L("Qo'yning ko'zi bilan", 'bori tulki chopon', 'it qoy', "It ikki xil mehmonga bir xil huradi. Qo'y esa ularni farqlaydi.", "Bitta odamning fikri kam: har kim sizning bir tomoningizni ko'radi.", { k: 2 }),
      L('Beozor mehmon', 'mushuk chopon qoy sichqon', 'it qoy tovuq', "Bu safar sizdan hech kim qochmasligi ham mumkin. E'tiborsizlik ham javob.", "«Parvo qilmadi» — bu ham siz haqingizda gap.", { k: 3 }),
      L('Besh nomzod', 'bori mushuk it qoy tovuq', 'it sichqon tovuq', "Nomzodlar ko'paydi. Har yaqinlashishdan keyin kim qolganini belgilab boring.", "O'zingiz kim emasligingizni bilish — kimligingizni bilishning yarmi.", { k: 3 }),
      L('Tuman ichida', 'bori mushuk chopon it sichqon tovuq', '', "Olti nomzod, to'rt jonivor. Birinchi sinov: shoshilmay, tartib bilan.", "Savol: boshqalar sizdan qo'rqsa, siz yomonmisiz — yoki ular sizni hali tanimaydimi?", { k: 3, boss: true }),
    ],
  },
  {
    id: 'mk-tejash',
    name: 'Men kimman: tejash',
    levels: [
      L('Ikki qadam', 'bori tulki mushuk sichqon', '', "Endi faqat ikki marta yaqinlashasiz. Birinchi qadamda kimni tanlash hammasini hal qiladi.", "To'g'ri savol — javobning yarmi."),
      L('Adashtiruvchi it', 'bori tulki mushuk qoy sichqon', '', "It ko'p narsaga huradi. Uning hurishidan ko'p narsa bilib bo'ladimi?", "Eng baland ovoz har doim ham eng ko'p narsani aytmaydi."),
      L('Olti soya', 'bori tulki mushuk chopon sichqon tovuq', '', "Olti nomzod, ikki qadam. Bitta jonivor ularni teng bo'laklarga ajratadi — qaysi biri?", "Bilish — keraksizini chetga surish san'ati."),
      L('Yetti nomzod', 'bori tulki mushuk chopon qoy sichqon tovuq', '', "Yetti nomzod va baribir ikki qadam. Jadvalga qarab, avval xayolda sinab ko'ring.", "Ikki savol yettita javobni ajratdi. Kuch — savolda."),
      L('Hamma mumkin', 'bori tulki mushuk chopon it qoy sichqon tovuq', '', "Sakkizta nomzodning hammasi mumkin. Uch qadamingiz bor.", "Savol: hech kim ko'rmasa, siz kimsiz?", { boss: true }),
    ],
  },
  {
    id: 'mk-masofa',
    name: 'Men kimman: masofa',
    levels: [
      L('Uzoqdan va yaqindan', 'it qoy sichqon', 'it sichqon tovuq', "Uzoqdan faqat qomat ko'rinadi, yaqindan esa kimligingiz bilinadi. Uzoqdan ko'rinish 1 qadam, yaqin borish 2 qadam.", 'Uzoqdan tuyulgan narsa yaqindan boshqacha.', { far: true }),
      L("To'rt yo'l", 'bori tulki mushuk tovuq', 'it qoy tovuq', "Qochgan jonivor qaytib kelmaydi. Uni uzoqdan cho'chitib qo'ymang.", "Ba'zi savollarni faqat bir marta berish mumkin.", { far: true }),
      L("Notanish cho'pon", 'bori tulki it qoy tovuq', '', "It uzoqdan ko'p narsaga huradi, yaqin borgach esa fikrini o'zgartirishi mumkin.", "Birinchi taassurot — hali haqiqat emas.", { far: true }),
      L('Arzon savol', 'tulki mushuk chopon it qoy tovuq', '', "Arzon savollar bilan qimmatini tejang: uch qadam, olti nomzod.", "Kim yaqin kelsa, u ko'proq biladi. Lekin yaqin kelish qimmat.", { far: true }),
      L("Yo'l oxiri", 'bori mushuk chopon it qoy sichqon tovuq', '', "Yetti nomzod, to'rt qadam. Birinchi to'g'ri qadam faqat bitta.", "Savol: sizni uzoqdan ko'rganlar haqmi yoki yaqindan taniganlarmi?", { far: true, boss: true }),
    ],
  },
];
/** Har bir daraja: id, best — eng yomon holatda yetadigan qadam, k — ruxsat etilgan qadam. */
export const SECTIONS = RAW.map((s, i) => ({ ...s, levels: s.levels.map((l, j) => {
  const lv = { ...l, id: `${s.id}${j + 1}`, sec: i };
  lv.best = BESTOF(lv);
  lv.k = l.k || lv.best;
  return lv;
}) }));
export const LEVELS = SECTIONS.flatMap((s) => s.levels);

/** Server uchun: qadamlar ro'yxatini qaytadan o'ynaydi. { ok, moves } yoki { ok:false, reason } */
export function replay(level, log) {
  const bad = { ok: false, reason: "Ma'lumot noto'g'ri" };
  if (!Array.isArray(log.moves) || log.moves.length > 8 || typeof log.answer !== 'string') return bad;
  let st = initial(level);
  let used = 0;
  for (const m of log.moves) {
    if (!m || !options(level, st).some((o) => o.who === m.who && o.d === m.d)) return bad;
    used += costOf(level, m.d);
    if (used > level.k) return { ok: false, reason: "Qadamlar soni ko'p" };
    if (!worstOutcomes(level, st, m, level.k - used).some((o) => o.res === m.res)) return { ok: false, reason: "Jonivor munosabati o'zgartirilgan" };
    st = apply(st, m, m.res);
  }
  if (!judge(st, log.answer).ok) return { ok: false, reason: 'Javob kuzatuvlardan aniq kelib chiqmaydi' };
  return { ok: true, moves: used, best: level.best, minMs: log.moves.length * 2000 };
}
