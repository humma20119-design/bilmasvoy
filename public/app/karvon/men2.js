// «Men kimman?» 4–10-bo'limlar mantig'i: har urinishda jonivorlarning fe'l-atvori yangi. (SVU)
//
// Dunyo ikki sondan quriladi: s — mantiqiy tuzilma (oldindan tekshirilgan POOL'dan), r — nomlarni aralashtirish.
// Server ham shu ikki sondan xuddi shu dunyoni qayta quradi. Munosabat: 0 — qo'rqdi, 1 — yaqin keldi, 2 — parvo qilmadi.
import { POOL } from './men2-pool.js';

const WHO = ['bori', 'tulki', 'mushuk', 'chopon', 'it', 'qoy', 'sichqon', 'tovuq'];
const SEERS = ['it', 'qoy', 'sichqon', 'tovuq'];
function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (a, r) => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};

// n — nomzodlar, m — jonivorlar, best — eng yomon holatda yetadigan qadam. Belgilar:
// day — kun/tun, mask — bittasi niqobda, souls — soyalar soni, wit — guvoh, cyc — aylanish, mir — ko'zgu
const L = (title, n, m, best, o, story, thought) => ({ title, n, m, best, k: best, ...o, story, thought });
const RAW = [
  { id: 'mk-holat', name: 'Men kimman: kun va tun', all: { day: 1 }, levels: [
    L("Notanish o'tloq", 4, 2, 2, { day: 0 }, "Bu o'tloqda jonivorlar siz bilganingizdek emas: qo'y bo'ridan qo'rqmasligi, tovuqdan qochishi mumkin. Avval ularni kuzatib o'rganing.", "Bilganlaringiz har joyda ham to'g'ri kelavermaydi."),
    L('Birinchi tun', 5, 2, 2, {}, "Endi har qadamdan keyin kun tunga almashadi. Tunda jonivorlar boshqacha tutadi o'zini.", "To'g'ri savol noto'g'ri paytda berilsa, javobi ham boshqa bo'ladi."),
    L('Uch guvoh', 5, 3, 2, {}, "Jonivor ko'paydi, qadam esa ikkita.", "Hammani so'rab chiqish shart emas."),
    L('Uzun tun', 6, 3, 2, {}, "Olti nomzod, ikki qadam: biri kunduzi, biri tunda.", "Vaqt ham savolning bir qismi."),
    L('Tong oldi', 7, 3, 3, { boss: true }, "Yetti nomzod, uch qadam: kun, tun va yana kun.", "Savol: kayfiyatingiz o'zgarsa, siz ham o'zgarasizmi?"),
  ] },
  { id: 'mk-niqob', name: 'Men kimman: niqob', all: { mask: 1 }, levels: [
    L('Kim niqobda?', 3, 3, 3, {}, "Jonivorlardan biri niqobda: qo'rqishi kerak bo'lsa yaqin keladi, yaqin kelishi kerak bo'lsa qo'rqadi. Qaysi biri ekani noma'lum.", "Yolg'onni bilish uchun kamida ikki guvoh kerak."),
    L('Ikki xil gap', 4, 3, 3, {}, "Ikki jonivorning gapi bir-biriga to'g'ri kelmasa, biri niqobda.", "Ziddiyat — yomon xabar emas, u iz."),
    L("To'rt niqobshunos", 4, 4, 3, {}, "Niqobdagisini topish shart emas, o'zingizni topsangiz bas.", "Hamma yolg'onni ochish shart emas, haqiqatga yetarli bo'lsa bo'ldi."),
    L("Ko'zga ishonma", 5, 4, 3, {}, "Besh nomzod. Parvo qilmagan jonivor niqobda bo'lsa ham parvo qilmaydi.", "Befarqlikni soxtalashtirib bo'lmaydi."),
    L('Niqobli tun', 4, 3, 3, { day: 1, boss: true }, "Niqob ham bor, tun ham bor.", "Savol: odam niqobni boshqalar uchun taqadimi yoki o'zi uchunmi?"),
  ] },
  { id: 'mk-egizak', name: 'Men kimman: egizak soya', all: { souls: 2 }, levels: [
    L('Yolg\'iz emassiz', 3, 2, 2, {}, "Yoningizda yana bir soya bor, u ham o'zini bilmaydi. Ikkalangiz ikki xil kimlik. Ikkalangizni ham toping.", "O'zgani tanish — o'zingni tanishning qisqa yo'li."),
    L("To'rt qiyofa", 4, 2, 3, {}, "U kim ekanini bilsangiz, siz kim emasligingizni ham bilasiz.", "U egallagan joy endi sizniki emas."),
    L('Ikki yo\'lovchi', 4, 3, 3, {}, "Kimni kimga yuborishni tanlang: o'zingizni yoki egizakni.", "Ba'zan o'zing haqingda bilish uchun boshqani yuborasan."),
    L('Besh qiyofa', 5, 3, 4, {}, "Besh nomzod, ikki soya, to'rt qadam.", "Ikki noma'lum bir-birini yoritadi."),
    L('Egizaklar tuni', 4, 3, 3, { day: 1, boss: true }, "Egizak soyalar va tun birga.", "Savol: seni eng yaxshi bilgan odam ham o'zini bilmasa-chi?"),
  ] },
  { id: 'mk-guvoh', name: 'Men kimman: guvoh', all: { wit: 1 }, levels: [
    L('Tumandagi uchrashuv', 3, 3, 2, {}, "Siz borgan jonivorni tuman yopadi: uning nima qilganini ko'rmaysiz. Uni guvoh ko'radi, siz esa guvohni ko'rasiz.", "Eshitganing — ko'rganing emas, lekin undan ham bilim chiqadi."),
    L('Guvohning fe\'li', 4, 3, 2, {}, "Har guvoh boshqaning qo'rquviga o'zicha munosabat qiladi. Avval guvohlarni o'rganing.", "Xabarni tushunish uchun xabarchini tanish kerak."),
    L('Ishonchli guvoh', 5, 3, 3, {}, "Ba'zi guvoh ikki xil voqeaga bir xil qaraydi. Undan kam narsa bilinadi.", "Hamma guvoh bir xil qimmatga ega emas."),
    L("To'rt guvoh", 6, 4, 3, {}, "Kimga borish va kim guvoh bo'lishi — ikkalasi ham sizning tanlovingiz.", "Bitta voqea, to'rt xil hikoya."),
    L('Tungi guvoh', 5, 3, 3, { day: 1, boss: true }, "Tunda siz borgan jonivor boshqacha tutadi, guvohning fe'li esa o'zgarmaydi.", "Savol: tarixni ko'rgan odam aytadimi yoki aytgan odam yaratadimi?"),
  ] },
  { id: 'mk-kopchilik', name: "Men kimman: ko'pchilik", all: { souls: 3 }, levels: [
    L('Uch soya', 3, 2, 2, {}, "Uch soya, uch kimlik. Kim kim ekanini toping.", "Ikkitasini bilsangiz, uchinchisi o'zi ochiladi."),
    L('Bittasi ortiqcha', 4, 2, 4, {}, "Uch soya, to'rt kimlik: bittasi bu yerda yo'q.", "Yo'q narsani bilish ham bilim."),
    L('Izdihom', 4, 3, 4, {}, "Har qadam bitta soyani bitta jonivorga yuboradi.", "Ko'pchilik ichida o'zni topish yolg'izlikdagidan qiyin."),
    L('Besh kimlik', 5, 3, 5, {}, "Oltmish xil joylashuv bor. Besh qadam yetadi.", "Tartib bo'lsa, oltmish ham kam."),
    L('Izdihom tunda', 4, 3, 4, { day: 1, boss: true }, "Uch soya va tun.", "Savol: ko'pchilik nima desa, shu haqiqatmi?"),
  ] },
  { id: 'mk-ozgarish', name: "Men kimman: o'zgarish", all: { cyc: 1 }, levels: [
    L('Oqim', 4, 2, 2, {}, "Har qadamdan keyin siz pastdagi qatorda keyingi qiyofaga aylanasiz. Hozirgi qiyofangizni toping.", "Bir daryoga ikki marta tushib bo'lmaydi."),
    L('Ikkinchi aylanish', 5, 2, 2, {}, "Bitta jonivorga ikki marta borsangiz ham foyda: endi siz boshqasiz.", "O'sha savolga bugun boshqa javob berasiz."),
    L("Do'st va o'zing", 6, 2, 3, {}, "Olti qiyofa, ikki jonivor.", "Do'sting seni kechagi holingda eslaydi. O'zing-chi?"),
    L('Yetti qiyofa', 7, 3, 3, {}, "Qayerdan boshlaganingizni topsangiz, hozir kimligingiz ham ma'lum.", "O'tmishni bilish — hozirni bilish."),
    L("Tungi o'zgarish", 6, 3, 3, { day: 1, boss: true }, "Siz ham, vaqt ham o'zgaradi.", "Savol: hammangiz almashsa, nimangiz o'sha-o'sha qoladi?"),
  ] },
  { id: 'mk-kozgu', name: "Men kimman: ko'zgu", all: { mir: 1 }, levels: [
    L("Yo'l ko'rsatuvchi", 5, 3, 2, {}, "Endi siz bilasiz, u esa bilmaydi. Adashgan soyani shunday jonivorlarga olib boringki, u o'zini aniq tanisin.", "Aytib berish oson. Topishiga yordam berish qiyin."),
    L('Ikki ishora', 7, 4, 2, {}, "Soya faqat jonivorlar munosabatini ko'radi. Unga ikki ishora yetsin.", "Yaxshi ustoz ko'p gapirmaydi."),
    L("Tungi yo'lboshchi", 6, 3, 3, { day: 1 }, "Kun va tun almashadi. Ishoralar tartibi muhim.", "Bir gap bugun yo'l ko'rsatadi, ertaga adashtiradi."),
    L("O'zgaruvchan yo'lovchi", 7, 3, 3, { cyc: 1 }, "U har qadamda keyingi qiyofaga aylanadi.", "O'zgarayotgan odamga yordam berish uchun uning yo'lini bilish kerak."),
    L("Ko'zgu", 6, 4, 3, { mask: 1, day: 1, boss: true }, "Oxirgi yo'l. Tun ham bor, bitta jonivor niqobda. Uning kimligini siz bilasiz, soya esa bilmaydi.", "Avval boshqalar sizga ko'zgu edi. Endi siz ko'zgu bo'ldingiz. Oxirgi savol: kim bo'lishni tanlaysiz?"),
  ] },
];
export const SECTIONS2 = RAW.map((s, i) => ({ id: s.id, name: s.name, levels: s.levels.map((l, j) => ({ souls: 1, ...s.all, ...l, id: `${s.id}${j + 1}`, sec: 3 + i })) }));
export const LEVELS2 = SECTIONS2.flatMap((s) => s.levels);

export const pick = (level, rnd = Math.random) => {
  const p = POOL[level.id];
  return [p[Math.floor(rnd() * p.length)], Math.floor(rnd() * 1e9)];
};

/** Dunyo: nomzodlar, jonivorlar, munosabatlar, farazlar va haqiqat. */
export function build(level, [s, r]) {
  const a = rng(s);
  const { n, m } = level;
  const cell = () => Math.floor(a() * 3);
  const f = Array.from({ length: level.day ? 2 : 1 }, () => Array.from({ length: m }, () => Array.from({ length: n }, cell)));
  const g = level.wit ? Array.from({ length: m }, () => [cell(), cell(), cell()]) : null;
  let H = [[]];
  for (let i = 0; i < level.souls; i++) H = H.flatMap((h) => [...Array(n).keys()].filter((c) => !h.includes(c)).map((c) => [...h, c]));
  H = H.flatMap((ids) => (level.mask ? [...Array(m).keys()].map((mask) => ({ ids, mask })) : [{ ids, mask: -1 }]));
  const truth = H[Math.floor(a() * H.length)];
  const b = rng(r);
  return { level, f, g, H, truth, cand: shuffle(WHO, b).slice(0, n), seers: shuffle(SEERS, b).slice(0, m) };
}
export const form = (w, c, t) => (w.level.cyc ? (c + t) % w.level.n : c);
/** Jonivor nomzodga (ichki tartib raqami) qanday munosabat qiladi */
export const natural = (w, s, c, phase) => w.f[phase % w.f.length][s][c];
/** a: { s — jonivor, u — soya, w — guvoh }; t — o'tgan qadamlar */
export function seen(w, h, a, t) {
  let x = natural(w, a.s, form(w, h.ids[a.u || 0], t), t);
  if (h.mask === a.s && x < 2) x = 1 - x;
  return w.g ? w.g[a.w][x] : x;
}
export const answerOf = (w, h, t) => h.ids.map((c) => form(w, c, t)).join();
export function actions(level) {
  const out = [];
  for (let s = 0; s < level.m; s++)
    if (level.wit) for (let v = 0; v < level.m; v++) v !== s && out.push({ s, w: v, u: 0 });
    else for (let u = 0; u < level.souls; u++) out.push({ s, u });
  return out;
}
export const narrow = (w, H, a, t, res) => H.filter((h) => seen(w, h, a, t) === res);
const kinds = (H) => new Set(H.map((h) => h.ids.join())).size;
/** Eng yomon holatda ham k qadamda aniq topib bo'ladimi */
export function solver(w) {
  const memo = new Map();
  const acts = actions(w.level);
  const period = (w.level.day ? 2 : 1) * (w.level.cyc ? w.level.n * 2 : 1);
  const num = new Map(w.H.map((h, i) => [h, i]));
  const ok = (H, t, k) => {
    const c = kinds(H);
    if (c <= 1) return true;
    if (k <= 0 || c > 3 ** k) return false;
    const key = `${H.map((h) => num.get(h)).join()}|${t % period}|${k}`;
    if (memo.has(key)) return memo.get(key);
    const v = acts.some((a) => good(H, t, k, a));
    memo.set(key, v);
    return v;
  };
  const good = (H, t, k, a) => {
    const parts = [0, 1, 2].map((r) => narrow(w, H, a, t, r)).filter((p) => p.length);
    return (parts.length > 1 || w.level.day || w.level.cyc) && parts.every((p) => ok(p, t + 1, k - 1));
  };
  return { ok, best: (H, t, k) => acts.filter((a) => good(H, t, k, a)) };
}
/** Ko'zgu: haqiqat ma'lum bo'lganda soyani tanitadigan eng qisqa yo'llar */
export function guide(w, H = w.H, t = 0, max = 5) {
  let layer = [{ H, path: [] }];
  for (let d = 0; d <= max; d++) {
    const win = layer.filter((x) => kinds(x.H) === 1);
    if (win.length) return win.map((x) => x.path);
    const seenKey = new Set();
    layer = layer.flatMap((x) => actions(w.level).map((a) => ({ H: narrow(w, x.H, a, t + d, seen(w, w.truth, a, t + d)), path: [...x.path, a] }))).filter((x) => {
      const k = x.H.map((h) => h.ids.join() + h.mask).join('|');
      return !seenKey.has(k) && seenKey.add(k);
    });
  }
  return [];
}
/** Server: qadamlarni qayta bajaradi, javob kuzatuvlardan aniq chiqishini tekshiradi. */
export function replay2(level, log) {
  const bad = { ok: false, reason: "Ma'lumot noto'g'ri" };
  const v = log.v;
  if (!Array.isArray(v) || !POOL[level.id].includes(v[0]) || !Number.isInteger(v[1]) || !Array.isArray(log.moves)) return bad;
  if (log.moves.length > level.k) return { ok: false, reason: "Qadamlar soni ko'p" };
  const w = build(level, v);
  const acts = actions(level);
  let H = w.H;
  let t = 0;
  for (const m of log.moves) {
    const a = m && acts.find((x) => x.s === m.s && x.u === (m.u || 0) && x.w === (level.wit ? m.w : undefined));
    if (!a) return bad;
    H = narrow(w, H, a, t, seen(w, w.truth, a, t));
    t += 1;
  }
  if (kinds(H) !== 1) return { ok: false, reason: 'Javob kuzatuvlardan aniq kelib chiqmaydi' };
  if (!level.mir && log.answer !== answerOf(w, w.truth, t)) return { ok: false, reason: "Javob noto'g'ri" };
  return { ok: true, moves: t, best: level.best, minMs: t * 2500 };
}
export const unique = (H) => kinds(H) === 1;
