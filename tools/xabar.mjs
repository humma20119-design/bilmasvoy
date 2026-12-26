// Yangilik xabari: «sinov» — faqat bot egasiga, «hammaga» — qolgan o'yinchilarga bir martadan.
// GitHub Actions'dagi «Yangilik xabari» ish oqimi ishga tushiradi. Jurnal ochiq: ID raqamlar chiqarilmaydi. (SVU)
import { pathToFileURL } from 'node:url';

export const NEWS = 'men-kimman';
export const TEXT =
  "🔥 <b>SHOSHILING! 4-o'yin keldi: «MEN KIMMAN?»</b>\n\n" +
  "Siz notanish o'tloqda uyg'onasiz. Kim ekaningizni bilmaysiz. Qo'y sizdan qochdi, it esa hurdi... Nega? Siz kimsiz? 🐺\n\n" +
  "Bu o'yinda javobni hech kim aytmaydi. Uni boshqalarning ko'zidan o'zingiz topasiz. 10 bo'lim, 50 daraja, har biri oldingisidan qiyinroq!\n\n" +
  "🔒 <b>Lekin bu eshik hammaga ochilmaydi.</b> Avval uchta sinovdan o'ting:\n\n" +
  "🕵️ Izquvar: 30 ta ish\n🐫 Ipak yo'li karvoni: 35 daraja\n🔭 Ulug'bek rasadxonasi: 35 daraja\n\n" +
  "Chala qolgan ishlaringiz sizni kutyapti. Har bir yechilgan jumboq sizni o'sha eshikka yaqinlashtiradi.\n\n" +
  "<b>Eshikni birinchi bo'lib kim ochadi? Balki sizdirsiz!</b> 🏆";
export const keyboard = (app) => ({
  inline_keyboard: [[{ text: '🚀 Davom ettirish', web_app: { url: app } }], [{ text: 'Bunday xabar kelmasin', callback_data: 'xabar-yoq' }]],
});
export const goodHour = (now) => {
  const h = new Date(now + 5 * 3600e3).getUTCHours(); // Toshkent vaqti
  return h >= 9 && h < 21;
};

/** send(id) → { ok, code, wait }; q(sql, ...params) → qatorlar */
export async function broadcast({ mode, q, send, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const owner = Number((await q("SELECT value FROM settings WHERE key = 'owner'"))[0]?.value);
  if (!owner) throw new Error('Bot egasi belgilanmagan (/egasi)');
  if (mode === 'sinov') {
    const r = await send(owner);
    if (!r.ok) throw new Error(`Sinov xabari ketmadi: ${r.code}`);
    return { yuborildi: 1 };
  }
  if (mode !== 'hammaga') throw new Error("Noma'lum amal");
  if (!goodHour(now())) throw new Error('Hammaga faqat 9:00–21:00 orasida (Toshkent) yuboriladi');
  const list = await q(
    `SELECT user_id FROM (SELECT user_id FROM bot_users UNION SELECT user_id FROM players)
     WHERE user_id != ? AND user_id NOT IN (SELECT user_id FROM news_mute) AND user_id NOT IN (SELECT user_id FROM news_sent WHERE news = ?)`,
    owner,
    NEWS,
  );
  const out = { royxat: list.length, yuborildi: 0, yetmadi: 0, xato: 0 };
  for (const { user_id: id } of list) {
    // Avval belgilanadi, keyin yuboriladi: jarayon uzilib qayta boshlansa ham ikkinchi marta bormaydi
    const got = await q('INSERT OR IGNORE INTO news_sent (news, user_id, at) VALUES (?, ?, ?) RETURNING user_id', NEWS, id, now());
    if (!got.length) continue;
    let r = await send(id);
    for (let i = 0; i < 3 && r.code === 429; i++) {
      await sleep((r.wait || 5) * 1000 + 500);
      r = await send(id);
    }
    const status = r.ok ? 'yuborildi' : r.code === 403 || r.code === 400 ? 'yetmadi' : 'xato';
    out[status]++;
    await q('UPDATE news_sent SET status = ? WHERE news = ? AND user_id = ?', status, NEWS, id);
    await sleep(60);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { CLOUDFLARE_API_TOKEN: cf, CLOUDFLARE_ACCOUNT_ID: acc, D1_ID: db, TELEGRAM_BOT_TOKEN: bot, APP } = process.env;
  const q = async (sql, ...params) => {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/d1/database/${db}/query`, {
      method: 'POST',
      headers: { authorization: `Bearer ${cf}`, 'content-type': 'application/json' },
      body: JSON.stringify({ sql, params }),
    });
    const d = await res.json();
    if (!d.success) throw new Error(`D1: ${d.errors?.[0]?.message || res.status}`);
    return d.result[0].results;
  };
  const send = async (chat_id) => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id, text: TEXT, parse_mode: 'HTML', reply_markup: keyboard(APP) }),
      });
      const d = await res.json();
      return { ok: d.ok, code: d.error_code, wait: d.parameters?.retry_after };
    } catch {
      return { ok: false, code: 'tarmoq' };
    }
  };
  console.log(JSON.stringify(await broadcast({ mode: process.argv[2], q, send })));
}
