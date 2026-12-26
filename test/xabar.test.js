// Yangilik xabari: sinov faqat egasiga; hammaga — bir martadan, rad etganlarga va egasiga bormaydi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { broadcast } from '../tools/xabar.mjs';
import { processUpdate } from '../src/worker.js';
import { memDb } from './memdb.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync('schema.sql', 'utf8'));
  db.exec("INSERT INTO settings VALUES ('owner','1'); INSERT INTO bot_users VALUES (1,0,0,1),(2,0,0,1),(3,0,0,1),(4,0,0,1); INSERT INTO players (user_id,nick,updated_at) VALUES (2,'a',0),(5,'b',0); INSERT INTO news_mute VALUES (3,0)");
  const sent = [];
  const q = async (sql, ...p) => db.prepare(sql).all(...p);
  return { db, sent, q, now: () => Date.UTC(2026, 11, 26, 7), sleep: async () => {} };
}

test('xabar: sinov faqat egasiga', async () => {
  const s = setup();
  await broadcast({ ...s, mode: 'sinov', send: async (id) => (s.sent.push(id), { ok: true }) });
  assert.deepEqual(s.sent, [1]);
});

test('xabar: hammaga bir martadan, qayta ishga tushsa takrorlanmaydi', async () => {
  const s = setup();
  let busy = true;
  const send = async (id) => {
    if (id === 2 && busy) return (busy = false), { ok: false, code: 429, wait: 1 };
    s.sent.push(id);
    return id === 4 ? { ok: false, code: 403 } : { ok: true };
  };
  assert.deepEqual(await broadcast({ ...s, mode: 'hammaga', send }), { royxat: 3, yuborildi: 2, yetmadi: 1, xato: 0 });
  assert.deepEqual(s.sent.sort(), [2, 4, 5]);
  assert.equal((await broadcast({ ...s, mode: 'hammaga', send })).royxat, 0);
});

test('xabar: tunda hammaga yuborilmaydi', async () => {
  const s = setup();
  await assert.rejects(broadcast({ ...s, now: () => Date.UTC(2026, 11, 26, 20), mode: 'hammaga', send: async () => ({ ok: true }) }), /9:00/);
});

test('«Bunday xabar kelmasin» saqlanadi va tugma olinadi', async () => {
  const store = memDb();
  const calls = [];
  await processUpdate({ callback_query: { id: 'q', data: 'xabar-yoq', from: { id: 8 }, message: { message_id: 1, chat: { id: 8, type: 'private' } } } }, {}, { store, appUrl: 'https://x/', telegram: async (m, b) => (calls.push([m, b]), {}) });
  assert.ok(store.muted.has(8));
  assert.deepEqual(calls.map((c) => c[0]), ['answerCallbackQuery', 'editMessageReplyMarkup']);
  assert.equal(calls[1][1].reply_markup.inline_keyboard.length, 1);
});
