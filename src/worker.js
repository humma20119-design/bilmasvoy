// Izquvar boti — Cloudflare Worker. O'yinning o'zi Telegram Mini App'da (GitHub Pages) ishlaydi;
// bot esa o'yinni ochadigan tugmani beradi. Hech qanday shaxsiy ma'lumot saqlanmaydi.
// (SVU)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(request, env);
    if (request.method === 'GET') return new Response('Izquvar ishlayapti 🕵️ (SVU)');
    if (request.method !== 'POST' || url.pathname !== '/webhook') return new Response('Not found', { status: 404 });

    const expected = await webhookSecret(env.TELEGRAM_BOT_TOKEN);
    if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== expected) {
      return new Response('Forbidden', { status: 403 });
    }
    let update;
    try {
      update = await request.json();
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    try {
      // APP_URL — Mini App manzili (GitHub Pages). Deploy jarayoni uni sahifa ochilgandagina o'rnatadi.
      await processUpdate(update, env, { appUrl: env.APP_URL || null });
    } catch (err) {
      console.error('update failed', err && err.stack ? err.stack : err);
    }
    // Telegram qayta yubormasligi uchun har doim 200 qaytaramiz.
    return new Response('ok');
  },
};

const WELCOME =
  "🕵️ <b>Izquvar</b> — detektivlik agentligi.\n\n" +
  "Eski shaharda g'alati ishlar ko'payib ketdi. Jumboqlarni yeching, dalil to'plang va aybdorni toping:\n" +
  "✉️ shifrlangan xatlar · 🗣️ guvohlar · ▦ alibi jadvali · ⏱️ voqealar tartibi · 🔍 voqea joyi · 🗺️ izdan borish\n\n" +
  'Har kuni yangi «kun ishi» chiqadi. Pastdagi tugmani bosing 👇';

const HELP =
  "🕵️ <b>Qanday o'ynaladi?</b>\n\n" +
  "1. «Agentlikka kirish» tugmasini bosing.\n" +
  "2. Ishni oching: gumonlanuvchilarga qarang (ko'zoynak, bosh kiyim, sharf, kiyim rangi).\n" +
  "3. Har bir jumboq bitta dalil ochadi, masalan «Aybdor ko'zoynak taqadi».\n" +
  "4. Dalillarga mos kelmaganlarni chiqaring va aybdorni ko'rsating.\n\n" +
  'Natijalaringiz Telegram bulutida saqlanadi. (SVU)';

export async function processUpdate(update, env, deps = {}) {
  const tg = deps.telegram || telegram(env.TELEGRAM_BOT_TOKEN);
  const appUrl = deps.appUrl || null;
  const button = appUrl ? { reply_markup: { inline_keyboard: [[{ text: '🔍 Agentlikka kirish', web_app: { url: appUrl } }]] } } : {};
  const offline = "\n\n⏳ O'yin sahifasi hozir yangilanmoqda — birozdan keyin /start yuboring.";

  if (update.callback_query) {
    // Eski xabarlardagi tugmalar (oldingi versiyadan qolgan) — yangi o'yinga yo'naltiramiz.
    const cq = update.callback_query;
    await tg('answerCallbackQuery', { callback_query_id: cq.id, text: "Bu tugma eskirgan. Izquvar'ni oching 🕵️" }).catch(() => {});
    if (cq.message && cq.message.chat.type === 'private') {
      await tg('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
      await tg('sendMessage', { chat_id: cq.message.chat.id, text: WELCOME + (appUrl ? '' : offline), parse_mode: 'HTML', ...button });
    }
    return;
  }
  const msg = update.message;
  if (!msg || msg.chat.type !== 'private') return;
  const text = (msg.text || '').trim();
  const cmd = (text.match(/^\/(\w+)/) || [])[1]?.toLowerCase();
  const help = cmd === 'yordam' || cmd === 'help';
  await tg('sendMessage', {
    chat_id: msg.chat.id,
    text: (help ? HELP : WELCOME) + (appUrl ? '' : offline),
    parse_mode: 'HTML',
    ...button,
  });
}

function telegram(token) {
  return async (method, body) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) throw new Error(`${method}: ${data.description || res.status}`);
    return data.result;
  };
}

/** Webhook maxfiy kaliti bot tokenidan hosil qilinadi (GitHub Actions ham xuddi shunday hisoblaydi). */
export async function webhookSecret(token) {
  const bytes = new TextEncoder().encode(String(token || ''));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

/**
 * Telegram WebApp initData imzosini tekshiradi (core.telegram.org/bots/webapps).
 * Guruh rejimi uchun kerak bo'ladi: Mini App so'rovi haqiqatan shu foydalanuvchidanmi.
 */
export async function verifyInitData(initData, botToken, now = Date.now()) {
  if (typeof initData !== 'string' || !initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const check = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const enc = new TextEncoder();
  const hmac = async (key, data) => {
    const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, typeof data === 'string' ? enc.encode(data) : data));
  };
  const secret = await hmac(enc.encode('WebAppData'), botToken);
  const sig = await hmac(secret, check);
  const hex = [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex.length !== hash.length) return null;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff !== 0) return null;
  const authDate = Number(params.get('auth_date')) * 1000;
  if (!authDate || now - authDate > 24 * 3600 * 1000) return null;
  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && Number.isInteger(user.id) ? user : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- reyting API (Mini App uchun)
//
// Mini App GitHub Pages'da, API esa shu Worker'da. Har bir so'rov Telegram imzosi (initData) bilan
// tekshiriladi. Saqlanadi: Telegram ID, o'yinchi tanlagan laqab va o'yin natijalari — ism, telefon yo'q.

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const ANIMALS = ['Burgut', 'Tulki', 'Boyqush', 'Lochin', 'Silovsin', 'Qoplon', "Bo'ri", 'Ilvirs', 'Qarchig\'ay', 'Sher'];
/** Standart laqab — haqiqiy ism emas: "Agent Tulki-27". */
export function defaultNick(id) {
  const n = Math.abs(Number(id) || 0);
  return `Agent ${ANIMALS[n % ANIMALS.length]}-${(Math.floor(n / 10) % 90) + 10}`;
}
/** Laqab: 2–20 belgi, harf, raqam, bo'sh joy, ' va -. Havolalar va @ taqiqlangan. */
export function cleanNick(nick) {
  if (typeof nick !== 'string') return null;
  const t = nick.replace(/\s+/g, ' ').trim();
  if (t.length < 2 || t.length > 20) return null;
  if (!/^[\p{L}\p{N} '\u02bc\u2018\u2019-]+$/u.test(t)) return null;
  if (/https?|www|t\.me|@/i.test(t)) return null;
  return t;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));

export async function api(request, env, deps = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return json({ error: 'POST kerak' }, 405);
  let body;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return json({ error: "So'rov noto'g'ri" }, 400);
  }
  const user = await verifyInitData(body && body.initData, env.TELEGRAM_BOT_TOKEN, deps.now || Date.now());
  if (!user) return json({ error: 'Telegram orqali oching' }, 401);
  const db = deps.store || d1Store(env.DB);
  const path = new URL(request.url).pathname;
  const now = deps.now || Date.now();

  if (path === '/api/sync') {
    const prev = await db.getPlayer(user.id);
    const nick = cleanNick(body.nick) || prev?.nick || defaultNick(user.id);
    if (body.nick !== undefined && body.nick !== null && !cleanNick(body.nick)) return json({ error: "Laqab 2–20 harf bo'lsin (havola va @ mumkin emas)" }, 400);
    const player = {
      user_id: user.id,
      nick,
      xp: Math.max(prev?.xp || 0, clamp(body.xp, 0, 200000)),
      stars: Math.max(prev?.stars || 0, clamp(body.stars, 0, 90)),
      cases: Math.max(prev?.cases || 0, clamp(body.cases, 0, 30)),
      updated_at: now,
    };
    await db.putPlayer(player);
    if (body.daily && /^\d{4}-\d{2}-\d{2}$/.test(body.daily.day)) {
      await db.putDaily({ day: body.daily.day, user_id: user.id, stars: clamp(body.daily.stars, 1, 3), ms: clamp(body.daily.ms, 1000, 864e5), at: now });
    }
    return json({ ok: true, nick: player.nick, bot: await botName(env, deps) });
  }

  if (path === '/api/board') {
    const me = await db.getPlayer(user.id);
    if (body.kind === 'daily') {
      const day = /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
      if (!day) return json({ error: 'Kun noto\'g\'ri' }, 400);
      const { rows, mine } = await db.topDaily(day, user.id);
      return json({ rows: rows.map(publicRow(user.id)), mine, nick: me?.nick || defaultNick(user.id), bot: await botName(env, deps) });
    }
    const { rows, mine } = await db.topAll(user.id);
    return json({ rows: rows.map(publicRow(user.id)), mine, nick: me?.nick || defaultNick(user.id), bot: await botName(env, deps) });
  }
  return json({ error: 'Topilmadi' }, 404);
}

const publicRow = (me) => (r) => ({ nick: r.nick, xp: r.xp, stars: r.stars, cases: r.cases, ms: r.ms, me: r.user_id === me });

let cachedBot = null;
async function botName(env, deps) {
  if (deps.bot !== undefined) return deps.bot;
  if (cachedBot) return cachedBot;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`);
    const d = await r.json();
    cachedBot = d.ok ? d.result.username : null;
  } catch {
    cachedBot = null;
  }
  return cachedBot;
}

function d1Store(DB) {
  return {
    getPlayer: (id) => DB.prepare('SELECT * FROM players WHERE user_id = ?').bind(id).first(),
    putPlayer: (p) =>
      DB.prepare(
        'INSERT INTO players (user_id, nick, xp, stars, cases, updated_at) VALUES (?, ?, ?, ?, ?, ?) ' +
          'ON CONFLICT(user_id) DO UPDATE SET nick = excluded.nick, xp = excluded.xp, stars = excluded.stars, cases = excluded.cases, updated_at = excluded.updated_at',
      )
        .bind(p.user_id, p.nick, p.xp, p.stars, p.cases, p.updated_at)
        .run(),
    putDaily: (d) =>
      DB.prepare(
        'INSERT INTO daily (day, user_id, stars, ms, at) VALUES (?, ?, ?, ?, ?) ' +
          'ON CONFLICT(day, user_id) DO UPDATE SET stars = MAX(daily.stars, excluded.stars), ' +
          'ms = CASE WHEN excluded.stars > daily.stars OR (excluded.stars = daily.stars AND excluded.ms < daily.ms) THEN excluded.ms ELSE daily.ms END',
      )
        .bind(d.day, d.user_id, d.stars, d.ms, d.at)
        .run(),
    async topAll(me) {
      const { results } = await DB.prepare('SELECT * FROM players ORDER BY xp DESC, updated_at ASC LIMIT 30').all();
      const p = await DB.prepare('SELECT xp, updated_at FROM players WHERE user_id = ?').bind(me).first();
      let mine = null;
      if (p) {
        const r = await DB.prepare('SELECT COUNT(*) AS n FROM players WHERE xp > ? OR (xp = ? AND updated_at < ?)').bind(p.xp, p.xp, p.updated_at).first();
        mine = r.n + 1;
      }
      return { rows: results, mine };
    },
    async topDaily(day, me) {
      const { results } = await DB.prepare(
        'SELECT d.user_id, d.stars, d.ms, p.nick, p.xp FROM daily d LEFT JOIN players p ON p.user_id = d.user_id WHERE d.day = ? ORDER BY d.stars DESC, d.ms ASC LIMIT 30',
      )
        .bind(day)
        .all();
      const m = await DB.prepare('SELECT stars, ms FROM daily WHERE day = ? AND user_id = ?').bind(day, me).first();
      let mine = null;
      if (m) {
        const r = await DB.prepare('SELECT COUNT(*) AS n FROM daily WHERE day = ? AND (stars > ? OR (stars = ? AND ms < ?))').bind(day, m.stars, m.stars, m.ms).first();
        mine = r.n + 1;
      }
      return { rows: results.map((x) => ({ ...x, nick: x.nick || defaultNick(x.user_id) })), mine };
    },
  };
}
