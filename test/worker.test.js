import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import worker, { processUpdate, webhookSecret } from '../src/worker.js';

function fakes() {
  const calls = [];
  const db = new Map();
  return {
    calls,
    db,
    deps: {
      telegram: async (method, body) => {
        calls.push({ method, body });
        return {};
      },
      store: {
        load: async (id) => (db.has(id) ? JSON.parse(db.get(id)) : null),
        save: async (id, st) => db.set(id, JSON.stringify(st)),
      },
    },
  };
}

const msg = (text, type = 'private') => ({ message: { chat: { id: 7, type }, from: { first_name: 'Ali' }, text } });

test('/start salomlashadi va ikki rol tugmasini beradi', async () => {
  const f = fakes();
  await processUpdate(msg('/start'), {}, f.deps);
  const send = f.calls.find((c) => c.method === 'sendMessage');
  assert.match(send.body.text, /Bilmasvoy/);
  assert.equal(send.body.parse_mode, 'HTML');
  assert.equal(send.body.reply_markup.inline_keyboard.length, 2);
  assert.ok(f.db.has(7));
});

test('tugma bosilganda javob beriladi va eski tugmalar olib tashlanadi', async () => {
  const f = fakes();
  await processUpdate(msg('/start'), {}, f.deps);
  const data = f.calls[0].body.reply_markup.inline_keyboard[0][0].callback_data;
  f.calls.length = 0;
  await processUpdate(
    { callback_query: { id: 'q1', data, message: { message_id: 10, chat: { id: 7, type: 'private' } } } },
    {},
    f.deps,
  );
  assert.deepEqual(f.calls.map((c) => c.method), ['answerCallbackQuery', 'editMessageReplyMarkup', 'sendMessage']);
});

test('bosilgan tugma o\'rnida tanlangan javob qoladi, u qayta bosilmaydi', async () => {
  const f = fakes();
  await processUpdate(msg('/start'), {}, f.deps);
  const keyboard = f.calls[0].body.reply_markup.inline_keyboard;
  const data = keyboard[0][0].callback_data;
  f.calls.length = 0;
  await processUpdate(
    { callback_query: { id: 'q1', data, message: { message_id: 10, chat: { id: 7, type: 'private' }, reply_markup: { inline_keyboard: keyboard } } } },
    {},
    f.deps,
  );
  const edit = f.calls.find((c) => c.method === 'editMessageReplyMarkup');
  assert.equal(edit.body.reply_markup.inline_keyboard[0][0].text, "👉 🎒 Men o'quvchiman");
  assert.equal(edit.body.reply_markup.inline_keyboard[0][0].callback_data, 'noop');
  const before = JSON.stringify([...f.db.entries()]);
  f.calls.length = 0;
  await processUpdate({ callback_query: { id: 'q2', data: 'noop', message: { message_id: 10, chat: { id: 7, type: 'private' } } } }, {}, f.deps);
  assert.deepEqual(f.calls.map((c) => c.method), ['answerCallbackQuery']);
  assert.equal(JSON.stringify([...f.db.entries()]), before);
});

test('guruh chatlariga javob bermaydi', async () => {
  const f = fakes();
  await processUpdate(msg('/start', 'group'), {}, f.deps);
  assert.equal(f.calls.length, 0);
});

test("noma'lum buyruq yordam xabarini chiqaradi", async () => {
  const f = fakes();
  await processUpdate(msg('/nimadir'), {}, f.deps);
  assert.match(f.calls[0].body.text, /\/natija/);
});

test('webhook maxfiy kaliti tekshiriladi', async () => {
  const env = { TELEGRAM_BOT_TOKEN: '123:ABC' };
  const bad = await worker.fetch(new Request('https://x/webhook', { method: 'POST', body: '{}' }), env);
  assert.equal(bad.status, 403);
  const ok = await worker.fetch(
    new Request('https://x/webhook', {
      method: 'POST',
      body: '{}',
      headers: { 'X-Telegram-Bot-Api-Secret-Token': await webhookSecret('123:ABC') },
    }),
    env,
  );
  assert.equal(ok.status, 200);
});

test("maxfiy kalit GitHub Actions'dagi sha256sum bilan bir xil", async () => {
  const token = '123456:ABC-def_GHI';
  const fromShell = execSync(`printf %s '${token}' | sha256sum | cut -c1-32`).toString().trim();
  assert.equal(await webhookSecret(token), fromShell);
});
