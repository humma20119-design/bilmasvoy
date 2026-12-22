// Aqlli moslashish: qiyinlik darajasi va o'quvchi adashgan xatolarni vaqti-vaqti bilan qayta sinash.

export const LEVELS = {
  1: { minN: 3, maxN: 6, pCorrect: 0.2, reasoning: 1, label: '⭐' },
  2: { minN: 3, maxN: 9, pCorrect: 0.25, reasoning: 0.5, label: '⭐⭐' },
  3: { minN: 5, maxN: 12, pCorrect: 0.3, reasoning: 0, label: '⭐⭐⭐' },
};

const DAY = 24 * 3600 * 1000;
const REVIEW_DAYS = [1, 3, 7, 14]; // takrorlash oraliqlari (kun)

export function ensure(s) {
  s.adapt = s.adapt || { level: 1, recent: [] };
  s.review = s.review || {};
  return s.adapt;
}

/**
 * Raund natijasini yozadi va kerak bo'lsa darajani o'zgartiradi.
 * Qaytaradi: 'up' | 'down' | null.
 */
export function recordRound(s, success) {
  const a = ensure(s);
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
export function fell(s, misId, now) {
  ensure(s);
  s.review[misId] = { box: 0, dueRound: (s.stats?.rounds || 0) + 3, dueAt: now + DAY };
}

/** Qayta sinovda o'quvchi xatoni topdi: keyingi takrorlash uzoqroq muddatga suriladi. */
export function caught(s, misId, now) {
  ensure(s);
  const r = s.review[misId];
  if (!r) return;
  r.box++;
  if (r.box > REVIEW_DAYS.length) {
    delete s.review[misId];
    return;
  }
  r.dueRound = Infinity;
  r.dueAt = now + REVIEW_DAYS[r.box - 1] * DAY;
}

/** Hozir qayta sinash vaqti kelgan xato tasavvur (bo'lmasa null). */
export function dueReview(s, now) {
  ensure(s);
  const rounds = s.stats?.rounds || 0;
  let best = null;
  for (const [id, r] of Object.entries(s.review)) {
    const due = rounds >= r.dueRound || now >= r.dueAt;
    if (due && (!best || r.dueAt < best.dueAt)) best = { id, ...r };
  }
  return best ? best.id : null;
}

export function params(s) {
  return LEVELS[ensure(s).level];
}
