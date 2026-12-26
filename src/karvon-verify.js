// Ipak yo'li natijasini server tekshiradi: telefon yuborgan harakatlarni o'yin qoidalari bilan qaytadan o'ynaydi. (SVU)
import * as River from '../public/app/karvon/river.js';
import * as Jugs from '../public/app/karvon/jugs.js';
import * as Carts from '../public/app/karvon/carts.js';
import * as Bridge from '../public/app/karvon/bridge.js';
import * as Coins from '../public/app/karvon/coins.js';
import { OPTICS_LEVELS } from '../public/app/karvon/optics-levels.js';
import { validPlacement, solved } from '../public/app/karvon/optics.js';
import { LEVELS as MEN_LEVELS, replay as menReplay } from '../public/app/karvon/men.js';
import { LEVELS2, replay2 } from '../public/app/karvon/men2.js';
import { starsFor, rewardOf } from '../public/app/karvon/score.js';

const CITIES = [River, Jugs, Carts, Bridge, Coins];
const INDEX = new Map();
CITIES.forEach((m, ci) => m.LEVELS.forEach((l, li) => INDEX.set(l.id, { ci, li, level: l, mod: m })));
// Ulug'bek rasadxonasi: 5 bo'lim → ci 5..9
OPTICS_LEVELS.forEach((l) => {
  const li = OPTICS_LEVELS.filter((o) => o.sec === l.sec).indexOf(l);
  INDEX.set(l.id, { ci: 5 + l.sec, li, level: l, optics: true });
});
// «Men kimman?»: ci 10 dan boshlab
LEVELS2.forEach((l) => INDEX.set(l.id, { ci: 10 + l.sec, li: LEVELS2.filter((o) => o.sec === l.sec).indexOf(l), level: l, men: 2 }));
MEN_LEVELS.forEach((l) => INDEX.set(l.id, { ci: 10 + l.sec, li: MEN_LEVELS.filter((o) => o.sec === l.sec).indexOf(l), level: l, men: true }));
/** Rasadxonada yechilgan darajalar kaliti shu bilan boshlanadi (kamyob kiyim uchun) */
export const RASAD_PREFIX = 'kv-rs-';
export const RASAD_TOTAL = OPTICS_LEVELS.length;

export const isKarvonKey = (key) => typeof key === 'string' && key.startsWith('kv-') && INDEX.has(key.slice(3));

const MOVE_MS = 500; // odam bitta harakatni bundan tez qila olmaydi
const arr = (x, max = 200) => Array.isArray(x) && x.length <= max;
const ids = (x, max) => arr(x, max) && x.every((v) => typeof v === 'string' && v.length <= 12);

/** Qaytaradi { ok, reason } yoki { ok, moves (bajarilgan harakatlar soni), best } */
function replay({ ci, level, optics, men }, log) {
  if (men) return men === 2 ? replay2(level, log) : menReplay(level, log);
  if (optics) {
    // Joylashuv qoidaga mosmi va hamma kristallni yoqadimi; «harakat» — nurni yoqishlar soni
    if (!validPlacement(level, log.place)) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    if (!solved(level, log.place)) return { ok: false, reason: 'Kristallar yonmagan' };
    return { ok: true, moves: 1, best: 1, minMs: 3000 + log.place.length * 1500 };
  }
  if (ci === 0) {
    if (!arr(log.moves) || !log.moves.every((g) => ids(g, 4))) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    let st = River.initial(level);
    for (const g of log.moves) {
      const r = River.cross(level, st, g);
      if (!r.ok || r.broken) return { ok: false, reason: 'Qoida buzilgan' };
      st = r.state;
    }
    return River.isGoal(level, st) ? { ok: true, moves: log.moves.length, best: River.BEST[level.id] } : { ok: false, reason: 'Hamma o\'tmagan' };
  }
  if (ci === 1) {
    const ok = (x) => x === 'ariq' || (Number.isInteger(x) && x >= 0 && x < level.jugs.length);
    if (!arr(log.moves) || !log.moves.every((m) => Array.isArray(m) && m.length === 2 && ok(m[0]) && ok(m[1]))) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    let a = [...level.start];
    for (const [f, t] of log.moves) {
      const r = Jugs.pour(level, a, f, t);
      if (!r.ok) return { ok: false, reason: "Noto'g'ri quyish" };
      a = r.amounts;
      if (Jugs.overflowed(level, a)) return { ok: false, reason: 'Dalaga ortiqcha quyilgan' };
    }
    return Jugs.isGoal(level, a) ? { ok: true, moves: log.moves.length, best: Jugs.BEST[level.id] } : { ok: false, reason: 'Miqdor aniq emas' };
  }
  if (ci === 2) {
    if (!arr(log.moves, 1000) || !log.moves.every((d) => d in Carts.DIRS)) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    let st = level.map.start;
    for (const d of log.moves) {
      const r = Carts.step(level.map, st, d);
      if (!r.ok) return { ok: false, reason: "Noto'g'ri qadam" };
      st = r.state;
    }
    return Carts.isGoal(level.map, st) ? { ok: true, moves: log.moves.length, best: Carts.BEST[level.id] } : { ok: false, reason: 'Aravalar joyida emas' };
  }
  if (ci === 3) {
    if (!arr(log.moves) || !log.moves.every((g) => ids(g, 3))) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    let st = Bridge.initial(level);
    for (const g of log.moves) {
      const r = Bridge.cross(level, st, g);
      if (!r.ok || r.dark) return { ok: false, reason: "Fonar o'chgan yoki qoida buzilgan" };
      st = r.state;
    }
    return Bridge.isGoal(level, st) ? { ok: true, moves: log.moves.length, best: Bridge.BEST[level.id] } : { ok: false, reason: "Hamma o'tmagan" };
  }
  // Toshkent: tortishlar va natijalar izchilmi, javob ulardan aniq kelib chiqadimi
  const total = level.n + (level.extra || 0);
  const coin = (x) => Number.isInteger(x) && x >= 0 && x < total;
  if (!arr(log.moves, 5) || log.moves.length > level.k) return { ok: false, reason: "Tortishlar soni ko'p" };
  let st = Coins.initial(level);
  for (const w of log.moves) {
    if (!w || !arr(w.left, 30) || !arr(w.right, 30) || !w.left.every(coin) || !w.right.every(coin)) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    if (!w.left.length || w.left.length !== w.right.length || w.left.some((i) => w.right.includes(i))) return { ok: false, reason: "Pallalar teng emas" };
    if (!['E', 'L', 'R'].includes(w.res)) return { ok: false, reason: "Ma'lumot noto'g'ri" };
    // Natijani zargar (raqib) beradi: u faqat eng noqulay natijalardan birini tanlay oladi
    const used = log.moves.indexOf(w) + 1;
    if (!Coins.worstOutcomes(st, w.left, w.right, level.k - used).some((o) => o.res === w.res)) return { ok: false, reason: "Tarozi natijasi o'zgartirilgan" };
    st = Coins.apply(st, w.left, w.right, w.res);
    if (Coins.hypotheses(st) === 0) return { ok: false, reason: 'Natijalar bir-biriga zid' };
  }
  const ans = log.answer || {};
  if (!coin(ans.coin) || !Coins.judge(level, st, ans.coin, Boolean(ans.heavy)).ok) return { ok: false, reason: "Javob tortishlardan aniq kelib chiqmaydi" };
  return { ok: true, moves: log.moves.length, best: level.k };
}

/** Tekshiradi va hisoblaydi: { ok, stars, xp } yoki { ok:false, reason } */
export function verifyKarvon(key, log, elapsedMs) {
  const info = INDEX.get(key.slice(3));
  if (!log || typeof log !== 'object') return { ok: false, reason: "Ma'lumot yo'q" };
  const r = replay(info, log);
  if (!r.ok) return r;
  if (elapsedMs < (r.minMs ?? r.moves * MOVE_MS)) return { ok: false, reason: 'Juda tez — inson buncha tez yecha olmaydi' };
  const n = (v) => (Number.isInteger(v) && v >= 0 && v <= 9999 ? v : null);
  const steps = n(log.steps);
  const hints = n(log.hints);
  if (steps === null || hints === null || steps < r.moves) return { ok: false, reason: "Ma'lumot noto'g'ri" };
  const stars = starsFor({ steps, best: r.best, hints, sawSolution: Boolean(log.saw) });
  return { ok: true, stars, xp: rewardOf(info.ci, info.li, stars).xp };
}
