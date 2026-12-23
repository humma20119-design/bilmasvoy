// Cloudflare Worker: Telegram webhook → Bilmasvoy engine → Telegram.
// Holat D1 (SQLite) bazasida saqlanadi. Faqat chat ID va o'yin holati saqlanadi —
// ism, telefon va boshqa shaxsiy ma'lumotlar saqlanmaydi.

import { handle, newState } from './engine.js';
import { renderPng } from './render.js';
import { stack, prettyText } from './fraction.js';
import { decorate, reactionFor } from './decorate.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/api/event') return apiEvent(request, env);
    if (request.method === 'GET') return new Response('Bilmasvoy ishlayapti 🤔 (SVU)');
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
      // Mini App tugmasi faqat APP_URL berilganda chiqadi. Ilova GitHub Pages'da joylashgan
      // (workers.dev QUIC/HTTP3 e'lon qiladi va ba'zi mobil tarmoqlarda ochilmaydi); APP_URL'ni
      // deploy jarayoni Pages manzili ochilgandagina o'rnatadi.
      await processUpdate(update, env, { appUrl: env.APP_URL || null });
    } catch (err) {
      console.error('update failed', err && err.stack ? err.stack : err);
    }
    // Telegram qayta yubormasligi uchun har doim 200 qaytaramiz.
    return new Response('ok');
  },
};

export async function processUpdate(update, env, deps = {}) {
  const tg = deps.telegram || telegram(env.TELEGRAM_BOT_TOKEN);
  const db = deps.store || store(env.DB);

  let chatId, event, callbackId, sourceMessageId, chosenText, userMessageId;
  if (update.callback_query) {
    const cq = update.callback_query;
    if (!cq.message || cq.message.chat.type !== 'private') return;
    if (cq.data === 'noop') {
      await tg('answerCallbackQuery', { callback_query_id: cq.id });
      return;
    }
    chatId = cq.message.chat.id;
    callbackId = cq.id;
    sourceMessageId = cq.message.message_id;
    const rows = (cq.message.reply_markup && cq.message.reply_markup.inline_keyboard) || [];
    const chosen = rows.flat().find((b) => b.callback_data === cq.data);
    chosenText = chosen ? chosen.text : null;
    event = { type: 'button', data: cq.data || '', firstName: cq.from && cq.from.first_name };
  } else if (update.message) {
    const msg = update.message;
    if (msg.chat.type !== 'private') return;
    chatId = msg.chat.id;
    userMessageId = msg.message_id;
    const text = (msg.text || '').trim();
    const cmd = text.match(/^\/(\w+)/);
    if (cmd) {
      const name = cmd[1].toLowerCase();
      if (name === 'izquvar') {
        // Yangi detektiv o'yini — Mini App'da ochiladi (Bilmasvoy bilan bir xil xostingda).
        const url = deps.appUrl ? `${deps.appUrl.replace(/\/?$/, '/')}izquvar/` : null;
        await tg('sendMessage', {
          chat_id: chatId,
          text: url
            ? "🕵️ <b>Izquvar</b> — detektivlik agentligi.\n\nJumboqlarni yeching, dalil to'plang va aybdorni toping. Eski shaharda 10 ta ish sizni kutyapti!"
            : "🕵️ Izquvar hozircha ishga tushmagan. Birozdan keyin urinib ko'ring.",
          parse_mode: 'HTML',
          ...(url ? { reply_markup: { inline_keyboard: [[{ text: "🔍 Agentlikka kirish", web_app: { url } }]] } } : {}),
        });
        return;
      }
      const known = ['start', 'mavzu', 'yangi', 'natija', 'yordam', 'help'];
      event = { type: 'command', name: known.includes(name) ? (name === 'help' ? 'yordam' : name) : 'yordam', firstName: msg.from && msg.from.first_name };
    } else if (text) {
      event = { type: 'text', text, firstName: msg.from && msg.from.first_name };
    } else {
      await tg('sendMessage', { chat_id: chatId, text: 'Men faqat matn va tugmalarni tushunaman 🙂' });
      return;
    }
  } else {
    return;
  }

  // Ism faqat shu javob uchun ishlatiladi; holatga (bazaga) yozilmaydi.
  event.now = Date.now();
  const prev = await db.load(chatId);
  const result = handle(prev || newState(), event);
  const state = result.state;
  await db.save(chatId, state);
  const messages = decorate(result.messages, state);

  // Bilmasvoy o'quvchi yozgan javobga munosabat bildiradi (👏 / 🤓 / 🤔).
  const reaction = reactionFor(prev, state, event);
  if (reaction && userMessageId) {
    await tg('setMessageReaction', { chat_id: chatId, message_id: userMessageId, reaction: [{ type: 'emoji', emoji: reaction }] }).catch(() => {});
  }

  if (callbackId) {
    await tg('answerCallbackQuery', { callback_query_id: callbackId });
    // Tugmalar o'rnida faqat tanlangan javob qoladi — chatda nima tanlangani ko'rinib turadi
    // va tugmani ikkinchi marta bosib bo'lmaydi.
    const keyboard = chosenText ? [[{ text: `👉 ${chosenText}`.slice(0, 64), callback_data: 'noop' }]] : [];
    await tg('editMessageReplyMarkup', { chat_id: chatId, message_id: sourceMessageId, reply_markup: { inline_keyboard: keyboard } }).catch(() => {});
  }
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  let thinkBudget = 2500; // bitta javobda "yozmoqda..." uchun ko'pi bilan 2,5 soniya
  // /start javobiga Mini App'ni ochadigan tugma qo'shiladi.
  if (deps.appUrl && event.type === 'command' && event.name === 'start' && messages[0] && messages[0].buttons) {
    messages[0] = { ...messages[0], appButton: { text: '📓 Daftarni ochish', url: deps.appUrl } };
  }
  for (const raw of messages) {
    // Chatda kasrlar "3/4" emas, ustma-ust ko'rinishda (³⁄₄) chiqsin.
    const m = {
      ...raw,
      text: prettyText(raw.text),
      fallbackText: raw.fallbackText && prettyText(raw.fallbackText),
      buttons: raw.buttons && raw.buttons.map((row) => row.map((b) => ({ ...b, text: prettyText(b.text) }))),
    };
    if (m.think && thinkBudget > 0) {
      const ms = Math.min(m.think, thinkBudget);
      thinkBudget -= ms;
      await tg('sendChatAction', { chat_id: chatId, action: m.image ? 'upload_photo' : 'typing' }).catch(() => {});
      await sleep(ms);
    }
    const rows = m.buttons
      ? m.buttons.map((row) => row.map((b) => (b.style ? { text: b.text, callback_data: b.data, style: b.style } : { text: b.text, callback_data: b.data })))
      : [];
    if (m.appButton) rows.unshift([{ text: m.appButton.text, web_app: { url: m.appButton.url } }]);
    const markup = rows.length ? { inline_keyboard: rows } : undefined;
    if (m.image) {
      try {
        await sendEquation(tg, db, chatId, m, markup);
        continue;
      } catch (err) {
        console.error('rasm yuborilmadi, matn bilan yuboramiz', err && err.message);
      }
    }
    const plain = m.fallbackText || m.text;
    const text = m.image && m.image.eq ? `${textEquation(m.image.eq)}\n${plain}` : plain;
    const body = { chat_id: chatId, text, parse_mode: 'HTML' };
    if (markup) body.reply_markup = markup;
    if (m.effect) body.message_effect_id = m.effect;
    await withoutEffectOnError(tg, 'sendMessage', body);
  }
}

/** Effekt yoki rangli tugma qo'llab-quvvatlanmasa — xabar baribir yetib borsin. */
async function withoutEffectOnError(tg, method, body) {
  try {
    return await tg(method, body);
  } catch (err) {
    if (body instanceof FormData) {
      if (!body.has('message_effect_id')) throw err;
      body.delete('message_effect_id');
      return tg(method, body);
    }
    if (!body.message_effect_id) throw err;
    const { message_effect_id, ...rest } = body;
    return tg(method, rest);
  }
}

/**
 * Misol rasmini yuboradi. Har bir rasm bir marta chiziladi: Telegram qaytargan file_id
 * bazada saqlanadi va keyingi safar rasm qayta chizilmasdan shu ID bilan yuboriladi.
 */
async function sendEquation(tg, db, chatId, m, markup) {
  const key = JSON.stringify(m.image);
  const cached = db.getImage ? await db.getImage(key) : null;
  if (cached) {
    const body = { chat_id: chatId, photo: cached, caption: m.text, parse_mode: 'HTML' };
    if (markup) body.reply_markup = markup;
    if (m.effect) body.message_effect_id = m.effect;
    try {
      await withoutEffectOnError(tg, 'sendPhoto', body);
      return;
    } catch {
      // file_id eskirgan bo'lishi mumkin — rasmni qaytadan chizamiz.
    }
  }
  const png = await renderPng(m.image);
  const form = new FormData();
  form.set('chat_id', String(chatId));
  form.set('caption', m.text);
  form.set('parse_mode', 'HTML');
  if (markup) form.set('reply_markup', JSON.stringify(markup));
  form.set('photo', new Blob([png], { type: 'image/png' }), 'misol.png');
  if (m.effect) form.set('message_effect_id', m.effect);
  const result = await withoutEffectOnError(tg, 'sendPhoto', form);
  const sizes = (result && result.photo) || [];
  const fileId = sizes.length ? sizes[sizes.length - 1].file_id : null;
  if (fileId && db.saveImage) await db.saveImage(key, fileId);
}

/** Rasm yuborib bo'lmasa — misolni matn bilan (ustma-ust) ko'rsatamiz. */
function textEquation(tokens) {
  return stack(
    tokens.map((t) => (t.frac ? t.frac : t.op ? t.op : '?')),
  );
}

function telegram(token) {
  return async (method, body) => {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: isForm ? undefined : { 'content-type': 'application/json' },
      body: isForm ? body : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) throw new Error(`${method}: ${data.description || res.status}`);
    return data.result;
  };
}

function store(DB) {
  return {
    async load(chatId) {
      const row = await DB.prepare('SELECT data FROM sessions WHERE chat_id = ?').bind(chatId).first();
      if (!row) return null;
      try {
        return JSON.parse(row.data);
      } catch {
        return null;
      }
    },
    async save(chatId, state) {
      await DB.prepare(
        'INSERT INTO sessions (chat_id, data, updated_at) VALUES (?, ?, ?) ' +
          'ON CONFLICT(chat_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
      )
        .bind(chatId, JSON.stringify(state), Date.now())
        .run();
    },
    async getImage(key) {
      const row = await DB.prepare('SELECT file_id FROM images WHERE key = ?').bind(key).first();
      return row ? row.file_id : null;
    },
    async saveImage(key, fileId) {
      await DB.prepare('INSERT OR REPLACE INTO images (key, file_id) VALUES (?, ?)').bind(key, fileId).run();
    },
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

// ---------------------------------------------------------------- Mini App API

/**
 * Mini App so'rovi: { initData, event }. initData Telegram imzosi bilan tekshiriladi,
 * keyin chatdagi bot bilan bir xil holat (D1) ustida engine ishlaydi — natijalar umumiy.
 */
export async function apiEvent(request, env, deps = {}) {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "So'rov noto'g'ri" }, 400);
  }
  const user = await verifyInitData(body && body.initData, env.TELEGRAM_BOT_TOKEN, deps.now || Date.now());
  if (!user) return json({ error: 'Telegram orqali oching' }, 401);

  const db = deps.store || store(env.DB);
  const prev = (await db.load(user.id)) || newState();
  let event = body.event || {};
  if (event.type === 'resume') {
    event = prev.role ? { type: 'button', data: `${prev.roundNo}:${prev.step}:go` } : { type: 'command', name: 'start' };
  }
  if (!['command', 'button', 'text'].includes(event.type)) return json({ error: "Noma'lum amal" }, 400);
  const clean = {
    type: event.type,
    name: typeof event.name === 'string' ? event.name.slice(0, 20) : undefined,
    data: typeof event.data === 'string' ? event.data.slice(0, 64) : undefined,
    text: typeof event.text === 'string' ? event.text.slice(0, 500) : undefined,
    firstName: user.first_name, // faqat shu javob uchun, saqlanmaydi
    now: deps.now || Date.now(),
  };
  const { state, messages } = handle(prev, clean);
  await db.save(user.id, state);
  return json({ state, messages });
}

/**
 * Telegram WebApp initData imzosini tekshiradi (core.telegram.org/bots/webapps).
 * To'g'ri bo'lsa foydalanuvchini qaytaradi, aks holda null.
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
  if (!authDate || now - authDate > 24 * 3600 * 1000) return null; // eski havola
  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && Number.isInteger(user.id) ? user : null;
  } catch {
    return null;
  }
}
