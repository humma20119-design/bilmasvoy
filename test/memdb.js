// Reyting API'si uchun xotiradagi ma'lumotlar bazasi (D1 o'rniga) — testlar va mahalliy sinov serveri uchun.
import { defaultNick } from '../src/worker.js';

export function memDb() {
  const players = new Map();
  const scores = new Map();
  const runs = new Map();
  const solved = new Map();
  const vdaily = new Map();
  return {
    players,
    scores,
    runs,
    getPlayer: async (id) => players.get(id) || null,
    putNick: async (id, nick, now) => players.set(id, { ...(players.get(id) || { user_id: id, xp: 0, stars: 0, cases: 0, updated_at: now }), nick }),
    getScore: async (id) => scores.get(id) || null,
    getRun: async (id, key) => [...runs.values()].find((r) => r.user_id === id && r.key === key) || null,
    getRunById: async (id) => (runs.has(id) ? { ...runs.get(id) } : null),
    insertRun: async (r) => runs.set(r.id, { ...r, status: 'open', submitted_at: null, claimed_at: null }),
    countStarts: async (id, since) => [...runs.values()].filter((r) => r.user_id === id && r.started_at > since).length,
    countRandom: async (id, since) => [...runs.values()].filter((r) => r.user_id === id && r.key.startsWith('rand-') && r.status === 'done' && r.xp > 0 && r.submitted_at > since).length,
    claimRun: async (id, now) => {
      const r = runs.get(id);
      if (!(r.status === 'open' || (r.status === 'checking' && r.claimed_at < now - 30000))) return null;
      Object.assign(r, { status: 'checking', claimed_at: now, submitted_at: r.submitted_at ?? now });
      return { ...r };
    },
    closeRun: async (id, f) => Object.assign(runs.get(id), f),
    getSolved: async (id, c) => solved.get(`${id}:${c}`) || null,
    putSolved: async (id, c, stars) => solved.set(`${id}:${c}`, { stars: Math.max(stars, solved.get(`${id}:${c}`)?.stars || 0) }),
    addScore: async (id, xp, now) => {
      const mine = [...solved.entries()].filter(([k]) => k.startsWith(`${id}:`));
      const sc = { user_id: id, xp: (scores.get(id)?.xp || 0) + xp, stars: mine.reduce((t, [, v]) => t + v.stars, 0), cases: mine.length, updated_at: now };
      scores.set(id, sc);
      return sc;
    },
    putDaily: async (d) => {
      const k = `${d.day}:${d.user_id}`;
      if (!vdaily.has(k)) vdaily.set(k, { ...d });
    },
    topAll: async (me) => {
      const rows = [...scores.values()].filter((r) => r.xp > 0).sort((a, b) => b.xp - a.xp).map((r) => ({ ...r, nick: players.get(r.user_id)?.nick || defaultNick(r.user_id) }));
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows: rows.slice(0, 30), mine: i >= 0 ? i + 1 : null };
    },
    topDaily: async (day, me) => {
      const rows = [...vdaily.values()].filter((d) => d.day === day).sort((a, b) => b.stars - a.stars || a.ms - b.ms).map((d) => ({ ...d, nick: players.get(d.user_id)?.nick || defaultNick(d.user_id) }));
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows, mine: i >= 0 ? i + 1 : null };
    },
  };
}
