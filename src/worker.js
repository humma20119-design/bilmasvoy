// Izquvar boti — Cloudflare Worker. O'yinning o'zi Telegram Mini App'da (GitHub Pages) ishlaydi;
// bot esa o'yinni ochadigan tugmani beradi. Ism-familiya saqlanmaydi: statistika uchun faqat Telegram ID va
// vaqt, reyting uchun o'yinchi o'zi tanlagan laqab.
// (SVU)

import { keyKind, serverRank, caseFor, verifyLog, scoreOf, minMs, LIMITS, SOROQ } from './ranked.js';
import { verifyKarvon } from './karvon-verify.js';
import { cleanLook, ITEM, OUTFITS, PETS, GADGETS } from '../public/app/js/wardrobe-data.js';
import { rankOf, RANKS } from '../public/app/js/content.js';

/**
 * 2026-12-24 gacha server to'g'ri aybdorni ko'rsatgan, lekin hammani so'roq qilmagan o'yinchilarni
 * «So'roq yakunlanmagan» deb rad etgan (bu tekshiruv xatosi edi). Bunday ishlarda hamma jumboq javobi
 * allaqachon tekshirilgan va ilova ishni faqat to'g'ri aybdor ko'rsatilganda yopadi — shuning uchun
 * ularni eng past baho (1 yulduz) bilan hisobga olamiz. Vaqt sharti ham tekshiriladi.
 */
async function healSoroq(db, uid, now) {
  const out = [];
  for (const r of (await db.rejectedRuns(uid, SOROQ)) || []) {
    const kind = keyKind(r.key, r.started_at);
    let c;
    try {
      c = kind && kind !== 'karvon' ? caseFor(r.key, r.rank) : null;
    } catch {
      c = null;
    }
    if (!c || !r.ms || r.ms < minMs(c) || r.ms > LIMITS.maxAgeMs) continue;
    const stars = 1;
    let xp = 20 * c.d * c.steps.length + 30 * stars;
    if (kind === 'campaign') {
      const prev = await db.getSolved(uid, r.key);
      if (prev) xp = 0;
      else await db.putSolved(uid, r.key, stars);
    }
    if (kind === 'random' && (await db.countRandom(uid, now - 864e5)) >= LIMITS.randomPerDay) xp = 0;
    if (kind === 'daily') await db.putDaily({ day: r.key.slice(6), user_id: uid, stars, ms: r.ms, at: r.submitted_at || now });
    await db.closeRun(r.id, { status: 'done', stars, xp, ms: r.ms });
    await db.addScore(uid, xp, now);
    out.push({ key: r.key, xp });
  }
  return out;
}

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
      await processUpdate(update, env, { appUrl: env.APP_URL || null, store: env.DB ? d1Store(env.DB) : null });
    } catch (err) {
      console.error('update failed', err && err.stack ? err.stack : err);
    }
    // Telegram qayta yubormasligi uchun har doim 200 qaytaramiz.
    return new Response('ok');
  },
};

const WELCOME =
  "🕵️ <b>Izquvar</b> — detektivlik agentligi.\n\n" +
  "Sizni to'rtta sarguzasht kutmoqda:\n\n" +
  "🔍 <b>Shahar sirlari</b> — 30 ta ish. Shifrlangan xatlar, guvohlar, alibi jadvali va izlar orqali aybdorni toping.\n\n" +
  "🐫 <b>Ipak yo'li karvoni</b> — Samarqanddan Toshkentgacha 35 ta mantiqiy jumboq.\n\n" +
  "🔭 <b>Ulug'bek rasadxonasi</b> — nur ko'rinmaydi! Oynalarni xayolda hisoblab joylang, nurni faqat 3 marta yoqish mumkin.\n\n" +
  "🐺 <b>Men kimman?</b> — 50 daraja. Kim ekaningizni bilmaysiz: jonivorlarning munosabatidan o'zingizni toping.\n\n" +
  "🏆 Har kuni yangi «kun ishi», reyting va detektivingiz uchun kiyimlar.\n\n" +
  'Boshlash uchun pastdagi tugmani bosing 👇\n\n' +
  "🏫 <b>Arsif 18-maktab</b>\n" +
  "👨‍🏫 Muallif: <b>Homidjonov Suhrob</b> (SVU), matematika o'qituvchisi.\n" +
  "Taklif va xatolar uchun: @matematika_svu\n" +
  '© 2026 SVU';

const HELP =
  "🕵️ <b>Qanday o'ynaladi?</b>\n\n" +
  "<b>🔍 Shahar sirlari.</b> Ishni oching va gumonlanuvchilarga qarang. Har bir jumboq bitta dalil beradi (masalan, «Aybdor ko'zoynak taqadi»). Dalilga mos kelmaganlarni chiqarib, aybdorni ko'rsating.\n\n" +
  "<b>🐫 Ipak yo'li karvoni.</b> Hamma 30 ta ish yechilgach ochiladi. Har shaharda qoidalari bor jumboq: qoidani buzmasdan, iloji boricha kam qadamda yeching.\n\n" +
  "<b>🔭 Ulug'bek rasadxonasi.</b> Karvon manzilga yetgach ochiladi. Oyna, prizma va rangli shishani joylang — nur ko'rinmaydi, uni xayolda kuzating. Nurni faqat 3 marta yoqish mumkin.\n\n" +
  "<b>🐺 Men kimman?</b> Rasadxona tugagach ochiladi. Jonivorlarga yaqinlashing: kim qochadi, kim huradi, kim yaqin keladi? Shunga qarab o'zingiz kimligingizni toping.\n\n" +
  "💡 Maslahat kuniga 3 ta, har biri biroz kutish va tanga evaziga.\n" +
  "🏆 Natijalar server tomonidan tekshiriladi va reytingga tushadi.\n\n" +
  "🏫 Arsif 18-maktab · Savol va takliflar: @matematika_svu\n" +
  '<a href="https://humma20119-design.github.io/bilmasvoy/maxfiylik.html">Maxfiylik siyosati</a> · © 2026 SVU';

/**
 * «Do'stlarga ko'rsatish»: o'yin Telegram'ning inline rejimini ochadi (@bot detektiv <obraz> <uskuna> <hamroh> r<unvon>).
 * Telegram so'rovni to'g'ridan-to'g'ri serverga yuboradi — o'yinchining tarmog'i serverga ulana olmasa ham ishlaydi.
 * Rasm — GitHub Pages'dagi tayyor karta (img/card/<obraz>.jpg); laqab va unvon — xabar matnida.
 */
async function answerCard(q, env, deps, tg, appUrl) {
  const db = deps.store || (env.DB ? d1Store(env.DB) : null);
  if (!appUrl) return tg('answerInlineQuery', { inline_query_id: q.id, results: [], cache_time: 0, is_personal: true }).catch(() => {});
  const words = String(q.query || '').toLowerCase().split(/\s+/);
  const pick = (list) => words.find((w) => list.some((i) => i.id === w));
  const clientRank = Number((words.find((w) => /^r\d$/.test(w)) || 'r0').slice(1));
  let stored = null;
  let sc = null;
  let done = { iq: 0, kv: 0, rs: 0 };
  let nick = defaultNick(q.from.id);
  if (db) {
    try {
      stored = (await db.getLooks([q.from.id])).get(q.from.id) || null;
      sc = await db.getScore(q.from.id);
      done = await db.countSolved(q.from.id);
      nick = (await db.getPlayer(q.from.id))?.nick || nick;
    } catch {
      /* baza javob bermasa ham karta chiqadi */
    }
  }
  const outfit = pick(OUTFITS);
  const wanted = outfit ? { base: ITEM[outfit].base, outfit, gadget: pick(GADGETS), pet: pick(PETS) } : stored;
  const look = cleanLook(wanted, { iq: done.iq, karvon: done.kv, rasad: done.rs, xp: sc?.xp || 0 });
  // Server ko'rgan tajriba bo'lsa — o'sha; natijalar hali serverga yetmagan bo'lsa — telefon aytgan unvon
  const rank = (sc?.xp ? rankOf(sc.xp) : RANKS[Math.min(clientRank, RANKS.length - 1)]).name;
  const bot = await botName(env, deps);
  const site = appUrl.split('?')[0].replace(/\/?$/, '/');
  const photo = `${site}img/card/${look.outfit}.jpg`;
  const extra = [look.gadget !== 'gad-none' ? `Uskuna: ${ITEM[look.gadget].name}` : '', look.pet !== 'pet-none' ? `Hamroh: ${ITEM[look.pet].name}` : ''].filter(Boolean);
  const caption = `🕵️ ${nick} — «${rank}», Izquvar detektivlik agentligi.\nObraz: ${ITEM[look.outfit].name}${extra.length ? ` · ${extra.join(' · ')}` : ''}\nMeni quvib o'ta olasanmi?${bot ? ` 👉 t.me/${bot}` : ''}`;
  const result = {
    type: 'photo',
    id: `c${look.outfit}`.slice(0, 60),
    photo_url: photo,
    thumbnail_url: photo,
    photo_width: 800,
    photo_height: 800,
    title: 'Mening detektivim',
    description: ITEM[look.outfit].name,
    caption,
    ...(bot ? { reply_markup: { inline_keyboard: [[{ text: "🔍 Izquvar'ni o'ynash", url: `https://t.me/${bot}` }]] } } : {}),
  };
  return tg('answerInlineQuery', { inline_query_id: q.id, results: [result], cache_time: 0, is_personal: true });
}

export async function processUpdate(update, env, deps = {}) {
  const tg = deps.telegram || telegram(env.TELEGRAM_BOT_TOKEN);
  const appUrl = deps.appUrl || null;
  const button = appUrl ? { reply_markup: { inline_keyboard: [[{ text: '🔍 Agentlikka kirish', web_app: { url: appUrl } }]] } } : {};
  const offline = "\n\n⏳ O'yin sahifasi hozir yangilanmoqda — birozdan keyin /start yuboring.";

  if (update.inline_query) return answerCard(update.inline_query, env, deps, tg, appUrl);

  if (update.callback_query) {
    const cq = update.callback_query;
    // Egasining «Barcha o'yinchilar» tugmasi
    if (cq.data === 'oyinchilar' && deps.store && cq.from && (await deps.store.getSetting('owner')) === String(cq.from.id)) {
      await tg('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      return sendPlayers(tg, deps.store, cq.message.chat.id, deps.now || Date.now());
    }
    // Yangilik xabaridagi «Bunday xabar kelmasin» (tools/xabar.mjs keyingi safar bu odamni o'tkazib yuboradi)
    if (cq.data === 'xabar-yoq' && cq.from) {
      let ok = false;
      try {
        if (deps.store) ok = Boolean(await deps.store.muteNews(cq.from.id, deps.now || Date.now()));
      } catch {
        /* quyida aytiladi */
      }
      await tg('answerCallbackQuery', { callback_query_id: cq.id, text: ok ? "Xo'p, bunday xabarlar endi kelmaydi." : "Hozir saqlanmadi, birozdan keyin qayta bosing.", show_alert: !ok }).catch(() => {});
      if (ok && cq.message)
        await tg('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, ...(button.reply_markup ? button : { reply_markup: { inline_keyboard: [] } }) }).catch(() => {});
      return;
    }
    // Eski xabarlardagi tugmalar (oldingi versiyadan qolgan) — yangi o'yinga yo'naltiramiz.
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
  const db = deps.store || null;
  const now = deps.now || Date.now();
  const uid = msg.from && msg.from.id;
  if (db && uid) await db.seenBotUser(uid, now).catch(() => {});

  // Egasi uchun: /egasi (bir marta) va /statistika. Boshqalarga bu buyruqlar oddiy javob qaytaradi.
  if (db && uid && (cmd === 'egasi' || cmd === 'statistika' || cmd === 'oyinchilar')) {
    const owner = await db.getSetting('owner');
    if (cmd === 'egasi' && !owner) {
      await db.setSetting('owner', String(uid));
      await tg('setMyCommands', {
        scope: { type: 'chat', chat_id: msg.chat.id },
        commands: [
          { command: 'start', description: "O'yinni ochish" },
          { command: 'statistika', description: "O'yin statistikasi (faqat siz uchun)" },
          { command: 'oyinchilar', description: "Barcha o'yinchilar va tangalari (faqat siz uchun)" },
          { command: 'yordam', description: "Qanday o'ynaladi" },
        ],
      }).catch(() => {});
      return tg('sendMessage', { chat_id: msg.chat.id, parse_mode: 'HTML', text: "✅ Siz botning <b>egasi</b> sifatida belgilandingiz.\n\nEndi /statistika yuborsangiz, o'yin statistikasini ko'rasiz. Bu buyruq faqat sizga ishlaydi." });
    }
    if (owner === String(uid)) {
      if (cmd === 'egasi') return tg('sendMessage', { chat_id: msg.chat.id, text: 'Siz allaqachon botning egasisiz. /statistika' });
      // Egasi uchun sinov tugmasi: ikkinchi o'yin (Ipak yo'li karvoni) Izquvar tugashini kutmasdan ochiladi.
      if (cmd === 'oyinchilar') return sendPlayers(tg, db, msg.chat.id, now);
      const rows = [[{ text: "👥 Barcha o'yinchilar va tangalar", callback_data: 'oyinchilar' }]];
      if (appUrl) rows.push([{ text: "🔭 Sinov rejimi: hamma o'yinlar ochiq", web_app: { url: `${appUrl}${appUrl.includes('?') ? '&' : '?'}karvon=1` } }]);
      return tg('sendMessage', { chat_id: msg.chat.id, parse_mode: 'HTML', text: await statsText(db, now), reply_markup: { inline_keyboard: rows } });
    }
  }
  await tg('sendMessage', {
    chat_id: msg.chat.id,
    text: (help ? HELP : WELCOME) + (appUrl ? '' : offline),
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    ...button,
  });
}

// ------------------------------------------------------------------ egasi uchun: barcha o'yinchilar

const escH = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Hamma o'yinchilar ro'yxati (tajriba bo'yicha), bir nechta xabarga bo'lib yuboriladi. Telegram ID ko'rsatilmaydi. */
async function sendPlayers(tg, db, chatId, now) {
  const list = await db.allPlayers();
  const owner = Number(await db.getSetting('owner'));
  const tz = (ms) => new Date(ms + 5 * 3600e3); // Toshkent vaqti
  const when = (ms) => {
    if (!ms) return '—';
    const d = tz(ms);
    const today = tz(now).toISOString().slice(0, 10);
    const hm = d.toISOString().slice(11, 16);
    return d.toISOString().slice(0, 10) === today ? `bugun ${hm}` : `${d.toISOString().slice(8, 10)}.${d.toISOString().slice(5, 7)} ${hm}`;
  };
  const totalCoins = list.reduce((t, p) => t + (p.coins || 0), 0);
  const head =
    `👥 <b>Barcha o'yinchilar</b> — ${list.length} ta\n` +
    `Jami tangalar: ${totalCoins} 🪙\n\n` +
    `<i>⭐ tajriba (server tekshirgan) · 🔍 yechilgan ishlar · 🐫 Ipak yo'li · 🔭 Rasadxona · 🐺 Men kimman · 🪙 tangalar (telefonidagi, oxirgi kirganda) · 🕑 oxirgi faollik</i>\n`;
  const lines = list.map(
    (p, i) =>
      `\n${i + 1}. <b>${escH(p.nick || 'Nomsiz')}</b>${p.user_id === owner ? ' (siz)' : ''}\n` +
      `   ⭐ ${p.xp} · 🔍 ${p.iq} · 🐫 ${p.kv} · 🔭 ${p.rs} · 🐺 ${p.mk || 0} · 🪙 ${p.coins ?? '—'} · 🕑 ${when(p.last)}`,
  );
  const parts = [];
  let cur = head;
  for (const l of lines) {
    if (cur.length + l.length > 3800) {
      parts.push(cur);
      cur = '';
    }
    cur += l;
  }
  if (!list.length) cur += "\nHali hech kim o'ynamagan.";
  parts.push(cur);
  if (list.some((p) => p.coins == null)) parts[parts.length - 1] += "\n\n🪙 «—» — bu o'yinchi yangi versiyani hali ochmagan, tangalari keyingi kirishida ko'rinadi.";
  for (const text of parts) await tg('sendMessage', { chat_id: chatId, parse_mode: 'HTML', text });
}

// ------------------------------------------------------------------ egasi uchun statistika

const TZ = 5 * 3600e3; // Toshkent vaqti (UTC+5)
const dayStart = (now) => Math.floor((now + TZ) / 864e5) * 864e5 - TZ;
const escHtml = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const hintsOf = (log) => (Number.isInteger(log?.hints) ? Math.min(Math.max(log.hints, 0), 50) : 0);
const hintLine = (name, h) =>
  h.all ? `${name}: ${h.free} / ${h.all} maslahatsiz (<b>${Math.round((100 * h.free) / h.all)}%</b>)${h.week ? `, oxirgi 7 kunda ${Math.round((100 * h.weekFree) / h.week)}%` : ''}` : `${name}: hali ma'lumot yo'q`;

export async function statsText(db, now) {
  const today = dayStart(now);
  const st = await db.stats({ today, week: today - 6 * 864e5, day: new Date(now + TZ).toISOString().slice(0, 10) });
  const clock = new Date(now + TZ).toISOString().slice(0, 16).replace('T', ' ');
  const top = st.top.length ? st.top.map((r, i) => `${i + 1}. ${escHtml(r.nick)} — ${r.xp} tajriba`).join('\n') : "hali hech kim yo'q";
  return (
    `📊 <b>Izquvar statistikasi</b> (${clock})\n\n` +
    `👥 <b>Bot</b>\n` +
    `Jami foydalanuvchilar: <b>${st.users}</b>\n` +
    `Bugun yozganlar: ${st.usersToday} (yangi: ${st.newToday})\n` +
    `Oxirgi 7 kunda: ${st.usersWeek}\n\n` +
    `🕵️ <b>O'yin</b> (server ko'rgan qismi)\n` +
    `Serverga ulangan o'yinchilar: ${st.players}\n` +
    `Bugun ochilgan ishlar: ${st.runsToday}, yopilgan: ${st.doneToday}\n` +
    `Jami tasdiqlangan ishlar: ${st.doneAll}\n` +
    `Rad etilgan (aldash yoki xato): ${st.rejectedAll}\n` +
    `Bugungi kun ishini yechganlar: ${st.dailyToday}\n\n` +
    `💡 <b>Maslahatsiz yechilganlar</b>\n` +
    `${hintLine('Izquvar ishlari', st.hints.iq)}\n${hintLine("Ipak yo'li jumboqlari", st.hints.kv)}\n\n` +
    `🏆 <b>Reyting (top 5)</b>\n${top}\n\n` +
    `<i>Eslatma: o'yinchilar progressi ularning telefonida saqlanadi. Tarmog'i serverga ulanmagan o'yinchilarning o'yini bu yerda ko'rinmaydi; botni menyu tugmasi orqali ochganlar ham «bot» qatorida hisoblanmaydi.</i>`
  );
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

  // Laqab. Ballarni telefon endi yubormaydi — ularni server o'zi hisoblaydi (/api/run/*).
  if (path === '/api/sync') {
    const healed = await healSoroq(db, user.id, now);
    if (Number.isInteger(body.coins) && body.coins >= 0 && body.coins < 1e7) await db.putCoins(user.id, body.coins, now);
    const prev = await db.getPlayer(user.id);
    if (body.nick !== undefined && body.nick !== null && !cleanNick(body.nick)) return json({ error: "Laqab 2–20 harf bo'lsin (havola va @ mumkin emas)" }, 400);
    const nick = cleanNick(body.nick) || prev?.nick || defaultNick(user.id);
    if (!prev || prev.nick !== nick) await db.putNick(user.id, nick, now);
    const sc = await db.getScore(user.id);
    let look;
    if (body.look && typeof body.look === 'object') {
      // Oddiy narsalar tanga bilan (telefonda) olinadi; noyoblari — faqat server ko'rgan yutuq bilan.
      const done = await db.countSolved(user.id);
      look = cleanLook(body.look, { iq: done.iq, karvon: done.kv, rasad: done.rs, xp: sc?.xp || 0 });
      await db.putLook(user.id, JSON.stringify(look), now);
    }
    return json({ ok: true, nick, score: publicScore(await db.getScore(user.id)), bot: await botName(env, deps), ...(look ? { look } : {}), ...(healed.length ? { healed } : {}) });
  }

  // Ish ochildi: server vaqtni o'z soati bo'yicha belgilaydi.
  if (path === '/api/run/start') {
    const kind = keyKind(body.key, now);
    if (!kind) return json({ error: 'Ish topilmadi' }, 400);
    const old = await db.getRun(user.id, body.key);
    // Xato tekshiruv tufayli rad etilgan ish — o'yinchi aybdor emas, unga yangi imkoniyat beramiz.
    if (old?.status === 'rejected' && old.reason === SOROQ) {
      await db.reopenRun(old.id, now);
      return json({ ok: true, run: old.id, rank: old.rank, status: 'open' });
    }
    if (old) return json({ ok: true, run: old.id, rank: old.rank, status: old.status });
    if ((await db.countStarts(user.id, now - 3600e3)) >= LIMITS.startsPerHour) return json({ error: "Juda ko'p ish ochildi — birozdan keyin" }, 429);
    const sc = await db.getScore(user.id);
    const top = serverRank(sc?.xp);
    const asked = Number.isInteger(body.rank) && body.rank >= 0 ? body.rank : top;
    const run = { id: crypto.randomUUID(), user_id: user.id, key: body.key, rank: kind === 'campaign' || kind === 'karvon' ? 0 : Math.min(asked, top), started_at: now };
    try {
      await db.insertRun(run);
    } catch {
      const again = await db.getRun(user.id, body.key); // bir vaqtda ikki marta ochilgan
      if (again) return json({ ok: true, run: again.id, rank: again.rank, status: again.status });
      throw new Error('run insert failed');
    }
    if (!(await db.getPlayer(user.id))) await db.putNick(user.id, defaultNick(user.id), now);
    return json({ ok: true, run: run.id, rank: run.rank, status: 'open' });
  }

  // Ish yopildi: javoblarni tekshirib, ballni hisoblaymiz.
  if (path === '/api/run/finish') {
    const run = typeof body.run === 'string' ? await db.getRunById(body.run) : null;
    if (!run || run.user_id !== user.id) return json({ error: 'Ish topilmadi' }, 404);
    if (run.status === 'done') return json({ ok: true, xp: run.xp, stars: run.stars, score: publicScore(await db.getScore(user.id)) });
    if (run.status === 'rejected') return json({ ok: false, reason: run.reason });
    // Ishni "tekshirilmoqda" deb band qilamiz: bir vaqtda kelgan ikkinchi so'rov ball qo'sha olmaydi.
    // Birinchi kelgan vaqt saqlanadi — tekshiruv uzilib qolib, qayta yuborilsa ham vaqt o'zgarmaydi.
    const claimed = await db.claimRun(run.id, now);
    if (!claimed) return json({ ok: false, pending: true, reason: 'Tekshirilmoqda' }, 409);
    const elapsed = claimed.submitted_at - run.started_at;
    const reject = async (reason) => (await db.closeRun(run.id, { status: 'rejected', reason, ms: elapsed }), json({ ok: false, reason }));
    if (elapsed > LIMITS.maxAgeMs) return reject('Ish juda eskirgan');
    const kind = keyKind(run.key, run.started_at);
    if (kind === 'karvon') {
      // Ipak yo'li: harakatlarni qayta o'ynab tekshiramiz; har bir jumboq bir marta hisoblanadi
      const v = verifyKarvon(run.key, body.log, elapsed);
      if (!v.ok) return reject(v.reason);
      const prev = await db.getSolved(user.id, run.key);
      const xp = prev ? 0 : v.xp;
      if (!prev || v.stars > prev.stars) await db.putSolved(user.id, run.key, v.stars);
      await db.closeRun(run.id, { status: 'done', stars: v.stars, xp, ms: elapsed });
      await db.logHints(run.id, 'kv', hintsOf(body.log), now);
      const score = await db.addScore(user.id, xp, now);
      return json({ ok: true, xp, stars: v.stars, score: publicScore(score) });
    }
    let c;
    try {
      c = caseFor(run.key, run.rank);
    } catch {
      return reject('Ish tuzilmadi');
    }
    const v = verifyLog(c, body.log, elapsed);
    if (!v.ok) return reject(v.reason);
    let { stars, xp } = scoreOf(c, body.log, elapsed);
    if (kind === 'campaign') {
      const prev = await db.getSolved(user.id, run.key);
      if (prev) xp = 0; // yurish ishi bir marta hisoblanadi
      if (!prev || stars > prev.stars) await db.putSolved(user.id, run.key, stars);
    }
    if (kind === 'random' && (await db.countRandom(user.id, now - 864e5)) >= LIMITS.randomPerDay) xp = 0;
    if (kind === 'daily') await db.putDaily({ day: run.key.slice(6), user_id: user.id, stars, ms: elapsed, at: now });
    await db.closeRun(run.id, { status: 'done', stars, xp, ms: elapsed });
    await db.logHints(run.id, 'iq', hintsOf(body.log), now);
    const score = await db.addScore(user.id, xp, now);
    return json({ ok: true, xp, stars, score: publicScore(score) });
  }

  if (path === '/api/board') {
    const me = await db.getPlayer(user.id);
    const hide = Number(await db.getSetting('owner')) || -1;
    const extra = { nick: me?.nick || defaultNick(user.id), score: publicScore(await db.getScore(user.id)), bot: await botName(env, deps), hidden: user.id === hide };
    if (body.kind === 'daily') {
      const day = /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
      if (!day) return json({ error: 'Kun noto\'g\'ri' }, 400);
      const { rows, mine } = await db.topDaily(day, user.id, hide);
      const looks = await db.getLooks(rows.map((x) => x.user_id));
      return json({ rows: rows.map(publicRow(user.id, looks)), mine, ...extra });
    }
    const { rows, mine } = await db.topAll(user.id, hide);
    const looks = await db.getLooks(rows.map((x) => x.user_id));
    return json({ rows: rows.map(publicRow(user.id, looks)), mine, ...extra });
  }

  // Detektiv kartasi: telefon rasmni chizadi, bot uni yuboradi va ulashish uchun tayyorlaydi.
  if (path === '/api/share') {
    const last = Number((await db.getSetting(`share:${user.id}`)) || 0);
    if (now - last < 20e3) return json({ error: 'Birozdan keyin urinib ko\'ring' }, 429);
    const b64 = typeof body.png === 'string' ? body.png : '';
    if (!b64 || b64.length > 3e6) return json({ error: 'Rasm noto\'g\'ri' }, 400);
    let bytes;
    try {
      bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    } catch {
      return json({ error: 'Rasm noto\'g\'ri' }, 400);
    }
    if (!(bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)) return json({ error: 'Rasm noto\'g\'ri' }, 400);
    await db.setSetting(`share:${user.id}`, String(now));
    const me = await db.getPlayer(user.id);
    const sc = await db.getScore(user.id);
    const bot = await botName(env, deps);
    const nick = me?.nick || defaultNick(user.id);
    const caption = `🕵️ ${nick} — «${rankOf(sc?.xp || 0).name}», Izquvar detektivlik agentligi.\nMeni quvib o'ta olasanmi?${bot ? ` 👉 t.me/${bot}` : ''}`;
    const button = bot ? { inline_keyboard: [[{ text: "🔍 Izquvar'ni o'ynash", url: `https://t.me/${bot}` }]] } : undefined;
    try {
      const sent = await tgUpload(env, deps, 'sendPhoto', { chat_id: String(user.id), caption: `${caption}\n\n(Kartangiz tayyor — uni do'stlaringizga ulashing.)` }, 'photo', bytes);
      const fileId = sent.photo?.at(-1)?.file_id;
      let prepared = null;
      try {
        const tg = deps.telegram || telegram(env.TELEGRAM_BOT_TOKEN);
        const p = await tg('savePreparedInlineMessage', {
          user_id: user.id,
          result: { type: 'photo', id: `c${now}`, photo_file_id: fileId, caption, ...(button ? { reply_markup: button } : {}) },
          allow_user_chats: true,
          allow_group_chats: true,
        });
        prepared = p.id;
      } catch {
        /* eski Bot API — rasm chatda bor, o'yinchi uni o'zi ulashadi */
      }
      return json({ ok: true, prepared });
    } catch {
      return json({ error: "Bot rasmni yubora olmadi — botga /start yozib, qayta urinib ko'ring" }, 502);
    }
  }
  return json({ error: 'Topilmadi' }, 404);
}

const publicScore = (s) => ({ xp: s?.xp || 0, stars: s?.stars || 0, cases: s?.cases || 0 });
const publicRow = (me, looks = new Map()) => (r) => ({ nick: r.nick, xp: r.xp, stars: r.stars, cases: r.cases, ms: r.ms, me: r.user_id === me, ...(looks.get(r.user_id) ? { look: looks.get(r.user_id) } : {}) });

/** Telegram'ga fayl yuborish (multipart). Testlarda deps.telegramUpload. */
async function tgUpload(env, deps, method, fields, fileField, bytes) {
  if (deps.telegramUpload) return deps.telegramUpload(method, fields, fileField, bytes);
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  fd.append(fileField, new Blob([bytes], { type: 'image/png' }), 'izquvar.png');
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(`${method}: ${data.description || res.status}`);
  return data.result;
}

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
  const one = (sql, ...a) => DB.prepare(sql).bind(...a).first();
  const run = (sql, ...a) => DB.prepare(sql).bind(...a).run();
  return {
    getPlayer: (id) => one('SELECT * FROM players WHERE user_id = ?', id),
    putNick: (id, nick, now) =>
      run(
        'INSERT INTO players (user_id, nick, xp, stars, cases, updated_at) VALUES (?, ?, 0, 0, 0, ?) ON CONFLICT(user_id) DO UPDATE SET nick = excluded.nick',
        id,
        nick,
        now,
      ),
    getScore: (id) => one('SELECT * FROM scores WHERE user_id = ?', id),
    getRun: (id, key) => one('SELECT * FROM runs WHERE user_id = ? AND key = ?', id, key),
    getRunById: (id) => one('SELECT * FROM runs WHERE id = ?', id),
    insertRun: (r) => run("INSERT INTO runs (id, user_id, key, rank, started_at, status) VALUES (?, ?, ?, ?, ?, 'open')", r.id, r.user_id, r.key, r.rank, r.started_at),
    countStarts: async (id, since) => (await one('SELECT COUNT(*) AS n FROM runs WHERE user_id = ? AND started_at > ?', id, since)).n,
    countRandom: async (id, since) =>
      (await one("SELECT COUNT(*) AS n FROM runs WHERE user_id = ? AND key LIKE 'rand-%' AND status = 'done' AND xp > 0 AND submitted_at > ?", id, since)).n,
    async claimRun(id, now) {
      const r = await run(
        "UPDATE runs SET status = 'checking', claimed_at = ?, submitted_at = COALESCE(submitted_at, ?) WHERE id = ? AND (status = 'open' OR (status = 'checking' AND claimed_at < ?))",
        now,
        now,
        id,
        now - 30000,
      );
      return r.meta && r.meta.changes ? one('SELECT * FROM runs WHERE id = ?', id) : null;
    },
    rejectedRuns: async (id, reason) => (await DB.prepare("SELECT * FROM runs WHERE user_id = ? AND status = 'rejected' AND reason = ?").bind(id, reason).all()).results,
    reopenRun: (id, now) =>
      run("UPDATE runs SET status = 'open', started_at = ?, submitted_at = NULL, claimed_at = NULL, stars = NULL, xp = NULL, ms = NULL, reason = NULL WHERE id = ?", now, id),
    closeRun: (id, f) => run('UPDATE runs SET status = ?, stars = ?, xp = ?, ms = ?, reason = ? WHERE id = ?', f.status, f.stars ?? null, f.xp ?? null, f.ms ?? null, f.reason ?? null, id),
    getSolved: (id, caseId) => one('SELECT * FROM solved WHERE user_id = ? AND case_id = ?', id, caseId),
    putSolved: (id, caseId, stars) =>
      run('INSERT INTO solved (user_id, case_id, stars) VALUES (?, ?, ?) ON CONFLICT(user_id, case_id) DO UPDATE SET stars = MAX(solved.stars, excluded.stars)', id, caseId, stars),
    async addScore(id, xp, now) {
      await run(
        'INSERT INTO scores (user_id, xp, stars, cases, updated_at) VALUES (?, ?, 0, 0, ?) ON CONFLICT(user_id) DO UPDATE SET xp = scores.xp + excluded.xp, updated_at = excluded.updated_at',
        id,
        xp,
        now,
      );
      await run(
        'UPDATE scores SET stars = (SELECT COALESCE(SUM(stars), 0) FROM solved WHERE user_id = ?), cases = (SELECT COUNT(*) FROM solved WHERE user_id = ?) WHERE user_id = ?',
        id,
        id,
        id,
      );
      return one('SELECT * FROM scores WHERE user_id = ?', id);
    },
    putCoins: (id, coins, now) => run('INSERT INTO coins (user_id, coins, at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET coins = excluded.coins, at = excluded.at', id, coins, now),
    allPlayers: async () =>
      (
        await DB.prepare(
          `SELECT p.user_id, p.nick, COALESCE(s.xp, 0) AS xp, c.coins AS coins,
             MAX(COALESCE(s.updated_at, 0), COALESCE(c.at, 0), p.updated_at) AS last,
             (SELECT COUNT(*) FROM solved v WHERE v.user_id = p.user_id AND v.case_id NOT LIKE 'kv-%') AS iq,
             (SELECT COUNT(*) FROM solved v WHERE v.user_id = p.user_id AND v.case_id LIKE 'kv-%' AND v.case_id NOT LIKE 'kv-rs-%' AND v.case_id NOT LIKE 'kv-mk-%') AS kv,
             (SELECT COUNT(*) FROM solved v WHERE v.user_id = p.user_id AND v.case_id LIKE 'kv-rs-%') AS rs,
             (SELECT COUNT(*) FROM solved v WHERE v.user_id = p.user_id AND v.case_id LIKE 'kv-mk-%') AS mk
           FROM players p LEFT JOIN scores s ON s.user_id = p.user_id LEFT JOIN coins c ON c.user_id = p.user_id
           ORDER BY xp DESC, last DESC LIMIT 1000`,
        ).all()
      ).results,
    seenBotUser: (id, now) =>
      run(
        'INSERT INTO bot_users (user_id, first_seen, last_seen, messages) VALUES (?, ?, ?, 1) ON CONFLICT(user_id) DO UPDATE SET last_seen = excluded.last_seen, messages = bot_users.messages + 1',
        id,
        now,
        now,
      ),
    async muteNews(id, now) {
      await run('INSERT OR IGNORE INTO news_mute (user_id, at) VALUES (?, ?)', id, now);
      return true;
    },
    getSetting: async (k) => (await one('SELECT value FROM settings WHERE key = ?', k))?.value ?? null,
    setSetting: (k, v) => run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, v),
    async stats({ today, week, day }) {
      const n = async (sql, ...a) => (await one(sql, ...a)).n;
      const { results: top } = await DB.prepare(
        'SELECT s.user_id, s.xp, p.nick FROM scores s LEFT JOIN players p ON p.user_id = s.user_id WHERE s.xp > 0 ORDER BY s.xp DESC LIMIT 5',
      ).all();
      return {
        users: await n('SELECT COUNT(*) AS n FROM bot_users'),
        usersToday: await n('SELECT COUNT(*) AS n FROM bot_users WHERE last_seen >= ?', today),
        newToday: await n('SELECT COUNT(*) AS n FROM bot_users WHERE first_seen >= ?', today),
        usersWeek: await n('SELECT COUNT(*) AS n FROM bot_users WHERE last_seen >= ?', week),
        players: await n('SELECT COUNT(*) AS n FROM players'),
        runsToday: await n('SELECT COUNT(*) AS n FROM runs WHERE started_at >= ?', today),
        doneToday: await n("SELECT COUNT(*) AS n FROM runs WHERE status = 'done' AND submitted_at >= ?", today),
        doneAll: await n("SELECT COUNT(*) AS n FROM runs WHERE status = 'done'"),
        rejectedAll: await n("SELECT COUNT(*) AS n FROM runs WHERE status = 'rejected'"),
        dailyToday: await n('SELECT COUNT(*) AS n FROM vdaily WHERE day = ?', day),
        hints: Object.fromEntries(
          await Promise.all(
            ['iq', 'kv'].map(async (g) => [
              g,
              {
                all: await n('SELECT COUNT(*) AS n FROM hint_log WHERE game = ?', g),
                free: await n('SELECT COUNT(*) AS n FROM hint_log WHERE game = ? AND hints = 0', g),
                week: await n('SELECT COUNT(*) AS n FROM hint_log WHERE game = ? AND at >= ?', g, week),
                weekFree: await n('SELECT COUNT(*) AS n FROM hint_log WHERE game = ? AND at >= ? AND hints = 0', g, week),
              },
            ]),
          ),
        ),
        top: top.map((x) => ({ xp: x.xp, nick: x.nick || defaultNick(x.user_id) })),
      };
    },
    async countSolved(id) {
      const r = await one("SELECT SUM(CASE WHEN case_id LIKE 'kv-%' THEN 0 ELSE 1 END) AS iq, SUM(CASE WHEN case_id LIKE 'kv-%' AND case_id NOT LIKE 'kv-rs-%' AND case_id NOT LIKE 'kv-mk-%' THEN 1 ELSE 0 END) AS kv, SUM(CASE WHEN case_id LIKE 'kv-rs-%' THEN 1 ELSE 0 END) AS rs FROM solved WHERE user_id = ?", id);
      return { iq: r?.iq || 0, kv: r?.kv || 0, rs: r?.rs || 0 };
    },
    putLook: (id, look, now) => run('INSERT INTO looks (user_id, look, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET look = excluded.look, updated_at = excluded.updated_at', id, look, now),
    async getLooks(ids) {
      const m = new Map();
      if (!ids.length) return m;
      const { results } = await DB.prepare(`SELECT user_id, look FROM looks WHERE user_id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
      for (const x of results) {
        try {
          m.set(x.user_id, JSON.parse(x.look));
        } catch {
          /* buzilgan */
        }
      }
      return m;
    },
    logHints: (runId, game, hints, at) => run('INSERT OR IGNORE INTO hint_log (run_id, game, hints, at) VALUES (?, ?, ?, ?)', runId, game, hints, at),
    putDaily: (d) => run('INSERT OR IGNORE INTO vdaily (day, user_id, stars, ms, at) VALUES (?, ?, ?, ?, ?)', d.day, d.user_id, d.stars, d.ms, d.at),
    // hide — reytingda ko'rsatilmaydigan hisob (bot egasi: u sinov rejimida darajalarni o'tkazib yuborishi mumkin)
    async topAll(me, hide = -1) {
      const { results } = await DB.prepare(
        'SELECT s.user_id, s.xp, s.stars, s.cases, s.updated_at, p.nick FROM scores s LEFT JOIN players p ON p.user_id = s.user_id WHERE s.xp > 0 AND s.user_id != ? ORDER BY s.xp DESC, s.updated_at ASC LIMIT 30',
      )
        .bind(hide)
        .all();
      const p = me === hide ? null : await one('SELECT xp, updated_at FROM scores WHERE user_id = ? AND xp > 0', me);
      let mine = null;
      if (p) mine = (await one('SELECT COUNT(*) AS n FROM scores WHERE user_id != ? AND (xp > ? OR (xp = ? AND updated_at < ?))', hide, p.xp, p.xp, p.updated_at)).n + 1;
      return { rows: results.map((x) => ({ ...x, nick: x.nick || defaultNick(x.user_id) })), mine };
    },
    async topDaily(day, me, hide = -1) {
      const { results } = await DB.prepare(
        'SELECT d.user_id, d.stars, d.ms, p.nick FROM vdaily d LEFT JOIN players p ON p.user_id = d.user_id WHERE d.day = ? AND d.user_id != ? ORDER BY d.stars DESC, d.ms ASC LIMIT 30',
      )
        .bind(day, hide)
        .all();
      const m = me === hide ? null : await one('SELECT stars, ms FROM vdaily WHERE day = ? AND user_id = ?', day, me);
      let mine = null;
      if (m) mine = (await one('SELECT COUNT(*) AS n FROM vdaily WHERE day = ? AND user_id != ? AND (stars > ? OR (stars = ? AND ms < ?))', day, hide, m.stars, m.stars, m.ms)).n + 1;
      return { rows: results.map((x) => ({ ...x, nick: x.nick || defaultNick(x.user_id) })), mine };
    },
  };
}
