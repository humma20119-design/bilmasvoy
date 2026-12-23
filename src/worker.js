// Izquvar boti — Cloudflare Worker. O'yinning o'zi Telegram Mini App'da (GitHub Pages) ishlaydi;
// bot esa o'yinni ochadigan tugmani beradi. Hech qanday shaxsiy ma'lumot saqlanmaydi.
// (SVU)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
