// Reyting uchun natijani server o'zi tekshiradi (SVU).
//
// Telefon faqat javoblarni yuboradi. Server ishni xuddi shu urug'dan (seed) qaytadan tuzadi,
// har bir javobni tekshiradi, vaqtni o'z soati bo'yicha o'lchaydi va ballni o'zi hisoblaydi.
// Shu sabab telefonda raqamlarni o'zgartirib, reytingga soxta ball yozib bo'lmaydi.

import { buildCase, randomSpec, fits, SOLVERS } from '../public/app/js/case.js';
import { ALL_CASES, rankOf } from '../public/app/js/content.js';
import { isKarvonKey } from './karvon-verify.js';

export const LIMITS = {
  startsPerHour: 60, // bir soatda ochiladigan ishlar
  randomPerDay: 15, // kuniga ballga yoziladigan tasodifiy ishlar
  maxAgeMs: 7 * 864e5, // ochilgandan 7 kun o'tsa — eskirgan
  stepMs: 4000, // har bir jumboq uchun eng kam vaqt
  memoryMs: 7000, // xotira jumbog'ida rasm ko'rsatiladigan vaqt
  suspectMs: 1500, // har bir gumonlanuvchini so'roq qilish
};

const DAY = /^daily-(\d{4}-\d{2}-\d{2})$/;
const RAND = /^rand-[a-z0-9]{1,16}$/;
const CAMPAIGN = new Map(ALL_CASES.map((c) => [c.id, c]));

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Ish kaliti to'g'rimi: yurish ishi, bugungi kun ishi (±1 kun — vaqt zonalari) yoki tasodifiy ish. */
export function keyKind(key, now) {
  if (typeof key !== 'string') return null;
  if (CAMPAIGN.has(key)) return 'campaign';
  const m = key.match(DAY);
  if (m) return [now - 864e5, now, now + 864e5].map(isoDay).includes(m[1]) ? 'daily' : null;
  if (RAND.test(key)) return 'random';
  if (isKarvonKey(key)) return 'karvon';
  return null;
}

/** Telefondagi specOf() bilan aynan bir xil. */
export function specFor(key, rank) {
  if (CAMPAIGN.has(key)) return CAMPAIGN.get(key);
  if (DAY.test(key)) return randomSpec(key, rank, 'Kun ishi');
  return randomSpec(key, rank);
}

export const serverRank = (xp) => rankOf(xp || 0).index;

// Bir xil ish ko'p o'yinchiga tushadi (masalan, kun ishi) — tuzilgan ishlarni xotirada saqlab turamiz.
const cache = new Map();
export function caseFor(key, rank) {
  const k = `${key}|${rank}`;
  let c = cache.get(k);
  if (!c) {
    c = buildCase(specFor(key, rank));
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    cache.set(k, c);
  }
  return c;
}

/** Odam bu ishni bundan tezroq yecha olmaydi. */
export function minMs(c) {
  return c.steps.reduce((t, st) => t + LIMITS.stepMs + (st.type === 'memory' ? LIMITS.memoryMs : 0), 0) + c.suspects.length * LIMITS.suspectMs;
}

const count = (v) => Number.isInteger(v) && v >= 0 && v <= 999;
/** Javob: son, qisqa matn yoki 30 tagacha sondan iborat ro'yxat. */
function cleanAnswer(a) {
  if (typeof a === 'number' && Number.isFinite(a)) return a;
  if (typeof a === 'string' && a.length <= 12) return a;
  if (Array.isArray(a) && a.length <= 30 && a.every((x) => typeof x === 'number' && Number.isFinite(x))) return a;
  return undefined;
}

/**
 * Javoblar jurnalini tekshiradi.
 * log: { answers: {qadam: javob}, fake: qadam|null, clears: {gumonlanuvchi: dalil qadami}, mistakes, hints, wrong }
 * Qaytaradi: { ok: true } yoki { ok: false, reason }.
 */
/** Bu sabab bilan rad etilgan ishlar xato tekshiruv tufayli edi (2026-12-24 tuzatildi): qayta ochiladi. */
export const SOROQ = "So'roq yakunlanmagan";

export function verifyLog(c, log, elapsedMs) {
  if (!log || typeof log !== 'object') return { ok: false, reason: "Ma'lumot yo'q" };
  const { answers = {}, clears = {}, mistakes, hints, wrong } = log;
  if (![mistakes, hints, wrong].every(count)) return { ok: false, reason: "Ma'lumot noto'g'ri" };
  for (let i = 0; i < c.steps.length; i++) {
    const st = c.steps[i];
    const a = cleanAnswer(answers[i]);
    let right = false;
    try {
      right = a !== undefined && SOLVERS[st.type].check(st.puzzle, a);
    } catch {
      right = false;
    }
    if (!right) return { ok: false, reason: `${i + 1}-jumboq javobi to'g'ri emas` };
  }
  if (c.fake) {
    const fakeAt = c.steps.findIndex((s) => s.fake);
    if (log.fake !== fakeAt) return { ok: false, reason: 'Soxta dalil topilmagan' };
  }
  // To'g'ri odam ayblangan bo'lsa (hamma jumboq javobi yuqorida tekshirildi) — bu yetarli:
  // o'yinchi dalillardan aybdorni o'zi topgan, qolganlarni birma-bir so'roq qilish shart emas.
  // Aks holda (eski ilova) — har bir aybsiz odam yo dalil bilan oqlangan, yo uni noto'g'ri ayblagansiz (wrong).
  const accusedOk = Number.isInteger(log.accused) && log.accused === c.culprit;
  let unexplained = 0;
  c.suspects.forEach((s, i) => {
    if (i === c.culprit) return;
    const k = clears[i];
    const st = Number.isInteger(k) ? c.steps[k] : null;
    if (!st || st.fake || fits(s, st.clue)) unexplained++;
  });
  if (!accusedOk && unexplained > wrong) return { ok: false, reason: SOROQ };
  if (elapsedMs < minMs(c)) return { ok: false, reason: 'Juda tez — inson buncha tez yecha olmaydi' };
  return { ok: true };
}

/** Yulduz va tajriba — telefondagi finish() bilan bir xil formula, lekin vaqt server soatidan. */
export function scoreOf(c, log, elapsedMs) {
  const score = log.mistakes + log.hints + log.wrong * 2;
  const stars = score <= 1 ? 3 : score <= 4 ? 2 : 1;
  const onTime = Boolean(c.timed) && elapsedMs <= c.timed * 60e3 + 5000;
  const xp = Math.round((20 * c.d * c.steps.length + 30 * stars) * (onTime ? 1.25 : 1));
  return { stars, xp, onTime };
}
