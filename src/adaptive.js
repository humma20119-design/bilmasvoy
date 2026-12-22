// Aqlli moslashish: qiyinlik darajasi va o'quvchi adashgan xatolarni vaqti-vaqti bilan qayta sinash.
// Barcha funksiyalar bitta darsdagi o'quvchi yutug'i (progress) bilan ishlaydi:
//   pr = { adapt: { level, recent }, review: { misId: {...} }, stats: { rounds, ... } }

// Umumiy sozlamalar; mavzuga xos parametrlar (sonlar oralig'i, masala turlari) dars faylida.
export const LEVELS = {
  1: { reasoning: 1, label: '⭐' },
  2: { reasoning: 0.5, label: '⭐⭐' },
  3: { reasoning: 0, label: '⭐⭐⭐' },
};

const DAY = 24 * 3600 * 1000;
const REVIEW_DAYS = [1, 3, 7, 14]; // takrorlash oraliqlari (kun)

export function ensure(pr) {
  pr.adapt = pr.adapt || { level: 1, recent: [] };
  pr.review = pr.review || {};
  return pr.adapt;
}

/**
 * Raund natijasini yozadi va kerak bo'lsa darajani o'zgartiradi.
 * Qaytaradi: 'up' | 'down' | null.
 */
export function recordRound(pr, success) {
  const a = ensure(pr);
  a.recent = [...a.recent, success ? 1 : 0].slice(-5);
  const last4 = a.recent.slice(-4);
  const last3 = a.recent.slice(-3);
  if (a.level < 3 && last4.length === 4 && last4.every((x) => x === 1)) {
    a.level++;
    a.recent = [];
    return 'up';
  }
  if (a.level > 1 && last3.length === 3 && last3.filter((x) => x === 0).length >= 2) {
    a.level--;
    a.recent = [];
    return 'down';
  }
  return null;
}

/** O'quvchi xato tasavvurga tushdi: uni 3 raunddan keyin va ertaga qayta sinaymiz. */
export function fell(pr, misId, now) {
  ensure(pr);
  pr.review[misId] = { box: 0, dueRound: (pr.stats?.rounds || 0) + 3, dueAt: now + DAY };
}

/** Qayta sinovda o'quvchi xatoni topdi: keyingi takrorlash uzoqroq muddatga suriladi. */
export function caught(pr, misId, now) {
  ensure(pr);
  const r = pr.review[misId];
  if (!r) return;
  r.box++;
  if (r.box > REVIEW_DAYS.length) {
    delete pr.review[misId];
    return;
  }
  r.dueRound = Infinity;
  r.dueAt = now + REVIEW_DAYS[r.box - 1] * DAY;
}

/** Hozir qayta sinash vaqti kelgan xato tasavvur (bo'lmasa null). */
export function dueReview(pr, now) {
  ensure(pr);
  const rounds = pr.stats?.rounds || 0;
  let best = null;
  for (const [id, r] of Object.entries(pr.review)) {
    const due = rounds >= r.dueRound || now >= r.dueAt;
    if (due && (!best || r.dueAt < best.dueAt)) best = { id, ...r };
  }
  return best ? best.id : null;
}

/** Joriy daraja parametrlari: umumiy (reasoning, label) + darsga xos (lesson.levels). */
export function params(pr, lesson) {
  const lv = ensure(pr).level;
  return { ...LEVELS[lv], ...(lesson?.levels?.[lv] || {}) };
}
