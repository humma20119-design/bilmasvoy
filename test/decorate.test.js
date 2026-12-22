import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decorate, reactionFor, EFFECTS } from '../src/decorate.js';
import { processUpdate } from '../src/worker.js';
import { renderPng, draw } from '../src/render.js';

const round = { op: '+', a: 2, b: 3, n: 8, mis: 'add_both', shown: [5, 16] };
const state = { mood: 2, round, stats: { rounds: 4 } };

test("kvadratchalar o'rniga pitsalar rasmda; matndan olib tashlanadi", () => {
  const [m] = decorate([{ text: "Rasm chizib tekshirib ko'rdim — haqiqatan ham shunday chiqdi:\n\n🟦🟦⬜\n🟧⬜⬜  qo'shamiz\n🟩🟩⬜  jami", image: [{ frac: [5, 8] }] }], state);
  assert.ok(!/🟦|🟧|🟩/.test(m.text));
  assert.match(m.text, /chiqdi 👆$/);
  assert.deepEqual(m.image.pies, { a: 2, b: 3, n: 8, op: '+', result: true });
  assert.equal(m.image.mood, 2);
  assert.ok(m.fallbackText.includes('🟦'));
});

test('faqat ikki pitsa (javobsiz) va rasmsiz xabarga ham rasm qo\'shiladi', () => {
  const [m] = decorate([{ text: "Hmm, rasmga qarang:\n\n🟦🟦⬜\n🟧⬜⬜  qo'shamiz\n\nQayta hisoblab ko'rasizmi?" }], state);
  assert.equal(m.image.pies.result, false);
  assert.equal(m.image.eq, undefined);
  assert.match(m.text, /Qayta hisoblab/);
});

test("yangi misolga 'N-misol' sarlavhasi, o'ylash — iqtibos blokida, tugmalar rangli", () => {
  const [m] = decorate(
    [{ text: "🤔 Mana 👆\n\n💭 <i>Suratlar: 2 + 3 = 5\nMaxraj: 8</i>\n\nTo'g'rimi?", image: [{ frac: [2, 8] }], buttons: [[{ text: "✅ To'g'ri", data: '3:judge:yes' }, { text: '❌ Xato', data: '3:judge:no' }]] }],
    state,
  );
  assert.equal(m.image.label, '5-misol');
  assert.match(m.text, /<blockquote>💭 Suratlar: 2 \+ 3 = 5\nMaxraj: 8<\/blockquote>/);
  assert.deepEqual(m.buttons[0].map((b) => b.style), ['success', 'danger']);
});

test('javob variantlari rangsiz qoladi (javobni oshkor qilmaslik uchun)', () => {
  const [m] = decorate([{ text: 'Nega?', buttons: [[{ text: "Bo'laklar kattaligi o'zgarmaydi", data: '3:why:deep' }], [{ text: 'Qoida', data: '3:why:rule' }]] }], state);
  assert.deepEqual(m.buttons.flat().map((b) => b.style), [undefined, undefined]);
});

test("ketma-ket oddiy matnlar birlashadi, effektli xabar alohida qoladi", () => {
  const out = decorate(
    [
      { text: 'Bir' },
      { text: 'Ikki' },
      { text: '🎉 <b>Yangi daraja!</b>' },
      { text: 'Rahmat', buttons: [[{ text: '➡️ Yana bitta misol', data: '4:done:next' }]] },
    ],
    state,
  );
  assert.equal(out.length, 3);
  assert.equal(out[0].text, 'Bir\n\nIkki');
  assert.equal(out[1].effect, EFFECTS.party);
  assert.equal(out[2].buttons[0][0].style, 'primary');
});

test("o'quvchi yozgan javobga reaksiya", () => {
  const prev = { step: 'fix', stats: { fixedFirst: 0, fixedLater: 0 } };
  assert.equal(reactionFor(prev, { step: 'why', stats: { fixedFirst: 1, fixedLater: 0 } }, { type: 'text' }), '👏');
  assert.equal(reactionFor(prev, { step: 'fix', stats: { fixedFirst: 0, fixedLater: 0 } }, { type: 'text' }), '🤔');
  assert.equal(reactionFor({ step: 'explain', stats: { explained: 0 } }, { step: 'done', stats: { explained: 1 } }, { type: 'text' }), '🤓');
  assert.equal(reactionFor(prev, prev, { type: 'button' }), null);
});

test('daftar rasmi: pitsalar, yuz va sarlavha bilan to\'g\'ri PNG', async () => {
  for (const mood of [-2, -1, 0, 1, 2, 3]) {
    const png = await renderPng({ label: '12-misol', mood, eq: [{ frac: [2, 8] }, { op: '+' }, { frac: [3, 8] }, { op: '=' }, { q: true }], pies: { a: 2, b: 3, n: 8, op: '+', result: true } });
    assert.deepEqual([...png.slice(1, 4)], [80, 78, 71]);
  }
  const { width, height } = draw({ pies: { a: 1, b: 1, n: 3, op: '-', result: false } });
  assert.ok(width >= 560 && height > 100);
});

test('Telegram effekti rad etilsa, xabar effektsiz qayta yuboriladi', async () => {
  const calls = [];
  const saved = { v: 2, role: 'student', step: 'why', roundNo: 2, xp: 25, level: 0, tries: 0, mood: 0, stats: { rounds: 1 }, round: { ...round, firstTry: true } };
  const deps = {
    telegram: async (method, body) => {
      const effect = body instanceof FormData ? body.get('message_effect_id') : body.message_effect_id;
      calls.push({ method, effect });
      if (effect) throw new Error('Bad Request: EFFECT_ID_INVALID');
      if (method === 'sendPhoto') return { photo: [{ file_id: 'F' }] };
      return {};
    },
    store: { load: async () => structuredClone(saved), save: async () => {} },
    sleep: async () => {},
  };
  // "Nega?" savoliga chuqur javob → raund tugaydi → 30 ball → yangi daraja (🎉 effekt).
  await processUpdate({ callback_query: { id: 'q', data: '2:why:deep', message: { message_id: 9, chat: { id: 1, type: 'private' } } } }, {}, deps);
  const withEffect = calls.filter((c) => c.effect === EFFECTS.party);
  assert.equal(withEffect.length, 1, '🎉 effekti bilan urinish bo\'ldi');
  const idx = calls.indexOf(withEffect[0]);
  assert.equal(calls[idx + 1].method, withEffect[0].method);
  assert.equal(calls[idx + 1].effect ?? null, null, 'effektsiz qayta yuborildi');
});
