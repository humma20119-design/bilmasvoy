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
