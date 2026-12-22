// Cloudflare Worker: Telegram webhook → Bilmasvoy engine → Telegram.
// Holat D1 (SQLite) bazasida saqlanadi. Faqat chat ID va o'yin holati saqlanadi —
// ism, telefon va boshqa shaxsiy ma'lumotlar saqlanmaydi.

import { handle, newState } from './engine.js';
import { renderPng } from './render.js';
import { stack } from './fraction.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
      await processUpdate(update, env);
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

  let chatId, event, callbackId, sourceMessageId, chosenText;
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
    const text = (msg.text || '').trim();
    const cmd = text.match(/^\/(\w+)/);
    if (cmd) {
      const name = cmd[1].toLowerCase();
      const known = ['start', 'yangi', 'natija', 'yordam', 'help'];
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
  const { state, messages } = handle(prev || newState(), event);
  await db.save(chatId, state);

  if (callbackId) {
    await tg('answerCallbackQuery', { callback_query_id: callbackId });
    // Tugmalar o'rnida faqat tanlangan javob qoladi — chatda nima tanlangani ko'rinib turadi
    // va tugmani ikkinchi marta bosib bo'lmaydi.
    const keyboard = chosenText ? [[{ text: `👉 ${chosenText}`.slice(0, 64), callback_data: 'noop' }]] : [];
    await tg('editMessageReplyMarkup', { chat_id: chatId, message_id: sourceMessageId, reply_markup: { inline_keyboard: keyboard } }).catch(() => {});
  }
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  let thinkBudget = 2500; // bitta javobda "yozmoqda..." uchun ko'pi bilan 2,5 soniya
  for (const m of messages) {
    if (m.think && thinkBudget > 0) {
      const ms = Math.min(m.think, thinkBudget);
      thinkBudget -= ms;
      await tg('sendChatAction', { chat_id: chatId, action: m.image ? 'upload_photo' : 'typing' }).catch(() => {});
      await sleep(ms);
    }
    const markup = m.buttons
      ? { inline_keyboard: m.buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.data }))) }
      : undefined;
    if (m.image) {
      try {
        await sendEquation(tg, db, chatId, m, markup);
        continue;
      } catch (err) {
        console.error('rasm yuborilmadi, matn bilan yuboramiz', err && err.message);
      }
    }
    const text = m.image ? `${textEquation(m.image)}\n${m.text}` : m.text;
    const body = { chat_id: chatId, text, parse_mode: 'HTML' };
    if (markup) body.reply_markup = markup;
    await tg('sendMessage', body);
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
    try {
      await tg('sendPhoto', body);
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
  const result = await tg('sendPhoto', form);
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
