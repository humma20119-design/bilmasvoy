import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { apiEvent, verifyInitData, processUpdate } from '../src/worker.js';

const TOKEN = '123456:TEST-token';
const NOW = Date.UTC(2026, 11, 22, 6, 0);

/** Telegram qanday imzolasa, xuddi shunday initData yasaydi. */
function initData(user = { id: 77, first_name: 'Ali' }, authSec = Math.floor(NOW / 1000), token = TOKEN) {
  const p = new URLSearchParams({ auth_date: String(authSec), query_id: 'AAE', user: JSON.stringify(user) });
  const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  p.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
  return p.toString();
}

function memStore() {
  const db = new Map();
  return {
    db,
    load: async (id) => (db.has(id) ? JSON.parse(db.get(id)) : null),
    save: async (id, st) => db.set(id, JSON.stringify(st)),
  };
}

const call = (body, store) =>
  apiEvent(new Request('https://x/api/event', { method: 'POST', body: JSON.stringify(body) }), { TELEGRAM_BOT_TOKEN: TOKEN }, { store, now: NOW });

test("Telegram imzosi to'g'ri tekshiriladi", async () => {
  assert.equal((await verifyInitData(initData(), TOKEN, NOW)).id, 77);
  assert.equal(await verifyInitData(initData(undefined, undefined, 'boshqa:token'), TOKEN, NOW), null, 'soxta imzo');
  assert.equal(await verifyInitData(initData().replace('Ali', 'Vali'), TOKEN, NOW), null, "o'zgartirilgan ma'lumot");
  assert.equal(await verifyInitData(initData(undefined, Math.floor(NOW / 1000) - 2 * 86400), TOKEN, NOW), null, 'eskirgan havola');
  assert.equal(await verifyInitData('', TOKEN, NOW), null);
});

test("imzosiz so'rov rad etiladi", async () => {
  const res = await call({ initData: 'user=%7B%22id%22%3A1%7D&hash=abc', event: { type: 'resume' } }, memStore());
  assert.equal(res.status, 401);
});

test("Mini App: birinchi ochilishda salom, ism saqlanmaydi", async () => {
  const store = memStore();
  const res = await call({ initData: initData(), event: { type: 'resume' } }, store);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.match(data.messages[0].text, /Ali/);
  assert.equal(data.state.step, 'menu');
  assert.ok(!store.db.get(77).includes('Ali'));
});

test('Mini App va chat bir xil holatdan foydalanadi', async () => {
  const store = memStore();
  // Mini App'da o'quvchi rolini tanlab, misolni boshlaydi.
  let data = await (await call({ initData: initData(), event: { type: 'resume' } }, store)).json();
  const student = data.messages[0].buttons.flat().find((b) => b.data.endsWith(':student'));
  data = await (await call({ initData: initData(), event: { type: 'button', data: student.data } }, store)).json();
  const go = data.messages.at(-1).buttons.flat()[0];
  data = await (await call({ initData: initData(), event: { type: 'button', data: go.data } }, store)).json();
  assert.equal(data.state.step, 'judge');
  const roundInApp = data.state.round;

  // Endi chatda /natija — xuddi shu foydalanuvchi (chat ID = user ID).
  const calls = [];
  await processUpdate(
    { message: { chat: { id: 77, type: 'private' }, from: { first_name: 'Ali' }, text: '/natija' } },
    {},
    { telegram: async (m, b) => (calls.push({ m, b }), {}), store, sleep: async () => {} },
  );
  assert.deepEqual(JSON.parse(store.db.get(77)).round, roundInApp);

  // Mini App qayta ochilsa — o'sha misol davom etadi.
  data = await (await call({ initData: initData(), event: { type: 'resume' } }, store)).json();
  assert.equal(data.state.step, 'judge');
  assert.deepEqual(data.state.round, roundInApp);
});

test("noma'lum amal va juda uzun matn xavfsiz qayta ishlanadi", async () => {
  const store = memStore();
  assert.equal((await call({ initData: initData(), event: { type: 'hack' } }, store)).status, 400);
  const res = await call({ initData: initData(), event: { type: 'text', text: 'x'.repeat(10000) } }, store);
  assert.equal(res.status, 200);
});

test("chatdagi /start javobida Daftarni ochish tugmasi bor", async () => {
  const calls = [];
  await processUpdate(
    { message: { chat: { id: 5, type: 'private' }, from: { first_name: 'Ali' }, text: '/start' } },
    {},
    { telegram: async (m, b) => (calls.push({ m, b }), {}), store: memStore(), sleep: async () => {}, appUrl: 'https://x/app/' },
  );
  const kb = calls.find((c) => c.m === 'sendMessage').b.reply_markup.inline_keyboard;
  assert.deepEqual(kb[0][0], { text: '📓 Daftarni ochish', web_app: { url: 'https://x/app/' } });
});
