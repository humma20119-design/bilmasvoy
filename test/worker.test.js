import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import worker, { processUpdate, webhookSecret } from '../src/worker.js';

function fakes() {
  const calls = [];
  const db = new Map();
  const images = new Map();
  const fail = { photo: false };
  return {
    calls,
    db,
    images,
    fail,
    deps: {
      telegram: async (method, body) => {
        calls.push({ method, body });
        if (method === 'sendPhoto' && fail.photo) throw new Error('sendPhoto: Bad Request');
        if (method === 'sendPhoto') return { photo: [{ file_id: 'small' }, { file_id: 'F' + calls.length }] };
        return {};
      },
      store: {
        load: async (id) => (db.has(id) ? JSON.parse(db.get(id)) : null),
        save: async (id, st) => db.set(id, JSON.stringify(st)),
        getImage: async (k) => images.get(k) || null,
        saveImage: async (k, v) => images.set(k, v),
      },
      sleep: async () => {},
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

async function toFirstProblem(f) {
  await processUpdate(msg('/start'), {}, f.deps);
  // O'quvchi → 4-sinf → "Kasrlar bilan amallar" → birinchi dars → boshlash.
  for (const [i, value] of ['student', 'g4', 'm4.11', 'l4.11.1', 'go'].entries()) {
    const kb = [...f.calls].reverse().find((c) => c.body?.reply_markup?.inline_keyboard).body.reply_markup.inline_keyboard;
    const b = kb.flat().find((x) => x.callback_data.endsWith(':' + value));
    assert.ok(b, `tugma yo'q: ${value}`);
    await processUpdate({ callback_query: { id: `q${i}`, data: b.callback_data, message: { message_id: i + 1, chat: { id: 7, type: 'private' }, reply_markup: { inline_keyboard: kb } } } }, {}, f.deps);
  }
}

test('misol rasm bo\'lib yuboriladi, file_id saqlanadi va qayta ishlatiladi', async () => {
  const f = fakes();
  await toFirstProblem(f);
  const photo = f.calls.find((c) => c.method === 'sendPhoto');
  assert.ok(photo, 'sendPhoto chaqirilmadi');
  assert.ok(photo.body instanceof FormData);
  const file = photo.body.get('photo');
  const bytes = new Uint8Array(await file.arrayBuffer());
  assert.deepEqual([...bytes.slice(1, 4)], [80, 78, 71]); // "PNG"
  assert.match(photo.body.get('caption'), /To'g'rimi/);
  assert.ok(JSON.parse(photo.body.get('reply_markup')).inline_keyboard.length > 0);
  assert.equal(f.images.size, 1);
  const [key, fileId] = [...f.images.entries()][0];
  assert.ok(fileId.startsWith('F'), 'eng katta o\'lchamdagi file_id saqlanadi');
  // Xuddi shu misol qayta kerak bo'lsa — rasm chizilmaydi, file_id ishlatiladi.
  const st = JSON.parse(f.db.get(7));
  f.calls.length = 0;
  await processUpdate(msg('/natija'), {}, f.deps);
  const goKb = f.calls.at(-1).body.reply_markup.inline_keyboard;
  await processUpdate({ callback_query: { id: 'c', data: goKb[0][0].callback_data, message: { message_id: 3, chat: { id: 7, type: 'private' } } } }, {}, f.deps);
  const again = f.calls.find((c) => c.method === 'sendPhoto');
  assert.ok(!(again.body instanceof FormData));
  assert.equal(again.body.photo, fileId);
  assert.ok(key.includes(String(st.round.n)));
});

test('rasm yuborilmasa, misol matn bilan ustma-ust ko\'rsatiladi', async () => {
  const f = fakes();
  f.fail.photo = true;
  await toFirstProblem(f);
  const last = f.calls.at(-1);
  assert.equal(last.method, 'sendMessage');
  assert.match(last.body.text, /<pre>[\s\S]*───[\s\S]*<\/pre>/);
  assert.match(last.body.text, /To'g'rimi/);
});

test("/izquvar detektiv o'yinini ochadigan tugma beradi va Bilmasvoy holatiga tegmaydi", async () => {
  const f = fakes();
  await processUpdate(msg('/izquvar'), {}, { ...f.deps, appUrl: 'https://x.github.io/bilmasvoy/' });
  const send = f.calls.find((c) => c.method === 'sendMessage');
  assert.match(send.body.text, /Izquvar/);
  assert.equal(send.body.reply_markup.inline_keyboard[0][0].web_app.url, 'https://x.github.io/bilmasvoy/izquvar/');
  assert.equal(f.db.size, 0);
});
