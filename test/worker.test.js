// Izquvar boti: o'yinni ochadigan tugma, eski tugmalarga javob, webhook va Telegram imzosi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import worker, { processUpdate, webhookSecret, verifyInitData } from '../src/worker.js';

const APP = 'https://x.github.io/bilmasvoy/';

function fakes() {
  const calls = [];
  return { calls, telegram: async (method, body) => (calls.push({ method, body }), {}) };
}
const msg = (text, type = 'private') => ({ message: { message_id: 5, chat: { id: 7, type }, from: { first_name: 'Ali' }, text } });

test("/start o'yinni ochadigan web_app tugmasini beradi", async () => {
  const f = fakes();
  await processUpdate(msg('/start'), {}, { telegram: f.telegram, appUrl: APP });
  const send = f.calls.find((c) => c.method === 'sendMessage');
  assert.match(send.body.text, /Izquvar/);
  assert.equal(send.body.reply_markup.inline_keyboard[0][0].web_app.url, APP);
});

test('yordam buyrug\'i o\'yin qoidasini tushuntiradi, oddiy matnga ham tugma beriladi', async () => {
  const f = fakes();
  await processUpdate(msg('/yordam'), {}, { telegram: f.telegram, appUrl: APP });
  await processUpdate(msg('salom'), {}, { telegram: f.telegram, appUrl: APP });
  const [help, hello] = f.calls.filter((c) => c.method === 'sendMessage');
  assert.match(help.body.text, /Qanday o'ynaladi/);
  assert.ok(hello.body.reply_markup.inline_keyboard[0][0].web_app);
});

test("Mini App manzili bo'lmasa, tugmasiz va tushuntirish bilan javob beradi", async () => {
  const f = fakes();
  await processUpdate(msg('/start'), {}, { telegram: f.telegram });
  const send = f.calls.find((c) => c.method === 'sendMessage');
  assert.equal(send.body.reply_markup, undefined);
  assert.match(send.body.text, /yangilanmoqda/);
});

test('eski xabardagi tugma bosilsa — javob, eski tugmalar olinadi, yangi o\'yin taklif qilinadi', async () => {
  const f = fakes();
  await processUpdate({ callback_query: { id: 'q1', data: '3:judge:yes', message: { message_id: 9, chat: { id: 7, type: 'private' } } } }, {}, { telegram: f.telegram, appUrl: APP });
  assert.deepEqual(
    f.calls.map((c) => c.method),
    ['answerCallbackQuery', 'editMessageReplyMarkup', 'sendMessage'],
  );
});

test('guruh chatlariga javob bermaydi', async () => {
  const f = fakes();
  await processUpdate(msg('/start', 'group'), {}, { telegram: f.telegram, appUrl: APP });
  assert.equal(f.calls.length, 0);
});

test('webhook maxfiy kaliti tekshiriladi', async () => {
  const env = { TELEGRAM_BOT_TOKEN: '123:ABC' };
  const bad = await worker.fetch(new Request('https://x/webhook', { method: 'POST', body: '{}' }), env);
  assert.equal(bad.status, 403);
  const ok = await worker.fetch(
    new Request('https://x/webhook', { method: 'POST', body: '{}', headers: { 'X-Telegram-Bot-Api-Secret-Token': await webhookSecret('123:ABC') } }),
    env,
  );
  assert.equal(ok.status, 200);
});

test("maxfiy kalit GitHub Actions'dagi sha256sum bilan bir xil", async () => {
  const token = '123456:ABC-def_GHI';
  const fromShell = execSync(`printf %s '${token}' | sha256sum | cut -c1-32`).toString().trim();
  assert.equal(await webhookSecret(token), fromShell);
});

test("Telegram Mini App imzosi to'g'ri tekshiriladi", async () => {
  const TOKEN = '123456:TEST-token';
  const NOW = Date.UTC(2026, 11, 23, 6, 0);
  const initData = (user = { id: 77, first_name: 'Ali' }, authSec = Math.floor(NOW / 1000), token = TOKEN) => {
    const p = new URLSearchParams({ auth_date: String(authSec), query_id: 'AAE', user: JSON.stringify(user) });
    const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
    const secret = createHmac('sha256', 'WebAppData').update(token).digest();
    p.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
    return p.toString();
  };
  assert.equal((await verifyInitData(initData(), TOKEN, NOW)).id, 77);
  assert.equal(await verifyInitData(initData(undefined, undefined, 'boshqa:token'), TOKEN, NOW), null);
  assert.equal(await verifyInitData(initData().replace('Ali', 'Vali'), TOKEN, NOW), null);
  assert.equal(await verifyInitData(initData(undefined, Math.floor(NOW / 1000) - 2 * 86400), TOKEN, NOW), null);
});

// ---------------------------------------------------------------- reyting API
import { api, defaultNick, cleanNick } from '../src/worker.js';

function memDb() {
  const players = new Map();
  const daily = new Map();
  return {
    players,
    daily,
    getPlayer: async (id) => players.get(id) || null,
    putPlayer: async (p) => players.set(p.user_id, { ...p }),
    putDaily: async (d) => {
      const k = `${d.day}:${d.user_id}`;
      const old = daily.get(k);
      if (!old || d.stars > old.stars || (d.stars === old.stars && d.ms < old.ms)) daily.set(k, { ...d });
    },
    topAll: async (me) => {
      const rows = [...players.values()].sort((a, b) => b.xp - a.xp);
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows: rows.slice(0, 30), mine: i >= 0 ? i + 1 : null };
    },
    topDaily: async (day, me) => {
      const rows = [...daily.values()].filter((d) => d.day === day).sort((a, b) => b.stars - a.stars || a.ms - b.ms).map((d) => ({ ...d, nick: players.get(d.user_id)?.nick || defaultNick(d.user_id) }));
      const i = rows.findIndex((r) => r.user_id === me);
      return { rows, mine: i >= 0 ? i + 1 : null };
    },
  };
}

const TOKEN2 = '999:API-test';
const NOW2 = Date.UTC(2026, 11, 23, 9, 0);
function signed(id) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(NOW2 / 1000)), user: JSON.stringify({ id, first_name: 'Ali' }) });
  const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(TOKEN2).digest();
  p.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
  return p.toString();
}
const call = (path, body, store) =>
  api(new Request(`https://x${path}`, { method: 'POST', body: JSON.stringify(body) }), { TELEGRAM_BOT_TOKEN: TOKEN2 }, { store, now: NOW2, bot: 'izquvar_bot' }).then((r) => r.json().then((j) => ({ status: r.status, ...j })));

test("reyting: imzosiz so'rov rad etiladi, laqab standart holda haqiqiy ism emas", async () => {
  const db = memDb();
  assert.equal((await call('/api/sync', { initData: 'user=1&hash=x', xp: 5 }, db)).status, 401);
  const r = await call('/api/sync', { initData: signed(42), xp: 300, stars: 7, cases: 3 }, db);
  assert.equal(r.ok, true);
  assert.match(r.nick, /^Agent /);
  assert.doesNotMatch(r.nick, /Ali/);
  assert.equal(r.bot, 'izquvar_bot');
});

test('reyting: tajriba kamaymaydi, qiymatlar chegaralanadi, laqab tekshiriladi', async () => {
  const db = memDb();
  await call('/api/sync', { initData: signed(1), xp: 900, stars: 12, cases: 4 }, db);
  await call('/api/sync', { initData: signed(1), xp: 100, stars: 999, cases: 99 }, db);
  const p = db.players.get(1);
  assert.equal(p.xp, 900);
  assert.equal(p.stars, 90);
  assert.equal(p.cases, 30);
  assert.equal((await call('/api/sync', { initData: signed(1), nick: 'https://spam' }, db)).status, 400);
  assert.equal((await call('/api/sync', { initData: signed(1), nick: "Detektiv Lola" }, db)).nick, 'Detektiv Lola');
  assert.equal(cleanNick('@kanal'), null);
  assert.equal(cleanNick("O'tkir izquvar"), "O'tkir izquvar");
});

test("reyting: umumiy va kun ishi — tartib va o'z o'rni", async () => {
  const db = memDb();
  await call('/api/sync', { initData: signed(1), xp: 500, daily: { day: '2026-12-23', stars: 2, ms: 60000 } }, db);
  await call('/api/sync', { initData: signed(2), xp: 900, daily: { day: '2026-12-23', stars: 3, ms: 90000 } }, db);
  await call('/api/sync', { initData: signed(3), xp: 100, daily: { day: '2026-12-23', stars: 3, ms: 50000 } }, db);
  const all = await call('/api/board', { initData: signed(1), kind: 'all' }, db);
  assert.deepEqual(all.rows.map((r) => r.xp), [900, 500, 100]);
  assert.equal(all.mine, 2);
  assert.ok(all.rows[1].me && !all.rows[0].me);
  assert.equal(all.rows[0].user_id, undefined, 'Telegram ID tashqariga chiqmaydi');
  const day = await call('/api/board', { initData: signed(1), kind: 'daily', day: '2026-12-23' }, db);
  assert.deepEqual(day.rows.map((r) => r.stars), [3, 3, 2]);
  assert.equal(day.rows[0].ms, 50000);
  assert.equal(day.mine, 3);
});
