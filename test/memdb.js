// Reyting API'si uchun xotiradagi ma'lumotlar bazasi (D1 o'rniga) — testlar va mahalliy sinov serveri uchun.
import { defaultNick } from '../src/worker.js';

export function memDb() {
  const players = new Map();
  const scores = new Map();
  const runs = new Map();
  const solved = new Map();
  const lookMap = new Map();
  const vdaily = new Map();
  const botUsers = new Map();
  const settings = new Map();
  const hintLog = new Map();
  const coinsT = new Map();
  return {
    hintLog,
    logHints: async (runId, game, hints, at) => hintLog.has(runId) || hintLog.set(runId, { game, hints, at }),
    botUsers,
    putCoins: async (id, c, now) => coinsT.set(id, { coins: c, at: now }),
    allPlayers: async () => {
      const ids = [...players.keys()];
      return ids
        .map((id) => {
          const ks = [...solved.keys()].filter((k) => k.startsWith(`${id}:`)).map((k) => k.slice(String(id).length + 1));
          const s = scores.get(id);
          const c = coinsT.get(id);
          return { user_id: id, nick: players.get(id).nick, xp: s?.xp || 0, coins: c ? c.coins : null, last: Math.max(s?.updated_at || 0, c?.at || 0, players.get(id).updated_at || 0), iq: ks.filter((k) => !k.startsWith('kv-')).length, kv: ks.filter((k) => k.startsWith('kv-') && !/^kv-(rs|mk)-/.test(k)).length, rs: ks.filter((k) => k.startsWith('kv-rs-')).length, mk: ks.filter((k) => k.startsWith('kv-mk-')).length };
        })
        .sort((a, b) => b.xp - a.xp || b.last - a.last);
    },
    seenBotUser: async (id, now) => botUsers.set(id, { first_seen: botUsers.get(id)?.first_seen ?? now, last_seen: now }),
    muted: new Set(),
    async muteNews(id) {
      this.muted.add(id);
      return true;
    },
    getSetting: async (k) => settings.get(k) ?? null,
    setSetting: async (k, v) => settings.set(k, v),
    stats: async ({ today, week, day }) => {
      const u = [...botUsers.values()];
      const r = [...runs.values()];
      return {
        users: u.length,
        usersToday: u.filter((x) => x.last_seen >= today).length,
        newToday: u.filter((x) => x.first_seen >= today).length,
        usersWeek: u.filter((x) => x.last_seen >= week).length,
        players: players.size,
        runsToday: r.filter((x) => x.started_at >= today).length,
        doneToday: r.filter((x) => x.status === 'done' && x.submitted_at >= today).length,
        doneAll: r.filter((x) => x.status === 'done').length,
        rejectedAll: r.filter((x) => x.status === 'rejected').length,
        dailyToday: [...vdaily.values()].filter((d) => d.day === day).length,
        hints: Object.fromEntries(
          ['iq', 'kv'].map((g) => {
            const h = [...hintLog.values()].filter((x) => x.game === g);
            const w = h.filter((x) => x.at >= week);
            return [g, { all: h.length, free: h.filter((x) => !x.hints).length, week: w.length, weekFree: w.filter((x) => !x.hints).length }];
          }),
        ),
        top: [...scores.values()].filter((x) => x.xp > 0).sort((a, b) => b.xp - a.xp).slice(0, 5).map((x) => ({ xp: x.xp, nick: players.get(x.user_id)?.nick || defaultNick(x.user_id) })),
      };
    },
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
    rejectedRuns: async (id, reason) => [...runs.values()].filter((r) => r.user_id === id && r.status === 'rejected' && r.reason === reason).map((r) => ({ ...r })),
    reopenRun: async (id, now) => Object.assign(runs.get(id), { status: 'open', started_at: now, submitted_at: null, claimed_at: null, stars: null, xp: null, ms: null, reason: null }),
    getSolved: async (id, c) => solved.get(`${id}:${c}`) || null,
    countSolved: async (id) => {
      const ks = [...solved.keys()].filter((k) => k.startsWith(`${id}:`)).map((k) => k.slice(String(id).length + 1));
      return { iq: ks.filter((k) => !k.startsWith('kv-')).length, kv: ks.filter((k) => k.startsWith('kv-') && !/^kv-(rs|mk)-/.test(k)).length, rs: ks.filter((k) => k.startsWith('kv-rs-')).length };
    },
    looks: lookMap,
    putLook: async (id, look) => lookMap.set(id, JSON.parse(look)),
    getLooks: async (ids) => new Map(ids.filter((i) => lookMap.has(i)).map((i) => [i, lookMap.get(i)])),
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
    topAll: async (me, hide = -1) => {
      const rows = [...scores.values()].filter((r) => r.xp > 0 && r.user_id !== hide).sort((a, b) => b.xp - a.xp).map((r) => ({ ...r, nick: players.get(r.user_id)?.nick || defaultNick(r.user_id) }));
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows: rows.slice(0, 30), mine: i >= 0 ? i + 1 : null };
    },
    topDaily: async (day, me, hide = -1) => {
      const rows = [...vdaily.values()].filter((d) => d.day === day && d.user_id !== hide).sort((a, b) => b.stars - a.stars || a.ms - b.ms).map((d) => ({ ...d, nick: players.get(d.user_id)?.nick || defaultNick(d.user_id) }));
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows, mine: i >= 0 ? i + 1 : null };
    },
  };
}
