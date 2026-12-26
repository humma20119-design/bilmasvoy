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

test("egasi: /egasi bir marta belgilanadi, /statistika faqat egasiga ishlaydi", async () => {
  const db = memDb();
  const f = fakes();
  const from = (id, text) => ({ message: { message_id: 1, chat: { id, type: 'private' }, from: { id, first_name: 'X' }, text } });
  const NOW = Date.UTC(2026, 11, 23, 15, 0);
  const deps = { telegram: f.telegram, appUrl: APP, store: db, now: NOW };
  // Egasi yo'q paytda /statistika — oddiy salom
  await processUpdate(from(10, '/statistika'), {}, deps);
  assert.match(f.calls.at(-1).body.text, /detektivlik agentligi/);
  await processUpdate(from(10, '/egasi'), {}, deps);
  assert.match(f.calls.at(-1).body.text, /egasi/);
  assert.ok(f.calls.some((c) => c.method === 'setMyCommands' && c.body.scope.chat_id === 10));
  // Boshqa odam egalikni ololmaydi va statistikani ko'rmaydi
  await processUpdate(from(20, '/egasi'), {}, deps);
  assert.match(f.calls.at(-1).body.text, /detektivlik agentligi/);
  await processUpdate(from(20, '/statistika'), {}, deps);
  assert.doesNotMatch(f.calls.at(-1).body.text, /statistikasi/);
  assert.equal(await db.getSetting('owner'), '10');
  // O'yin ma'lumoti bilan statistika
  await db.putNick(30, 'Agent <Tulki>', NOW);
  await db.putSolved(30, 'd1c1', 3);
  await db.addScore(30, 130, NOW);
  await db.insertRun({ id: 'r1', user_id: 30, key: 'd1c1', rank: 0, started_at: NOW - 1000 });
  await db.closeRun('r1', { status: 'done', submitted_at: NOW });
  await processUpdate(from(10, '/statistika'), {}, deps);
  const t = f.calls.at(-1).body.text;
  assert.match(t, /Izquvar statistikasi/);
  assert.equal(f.calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, 'oyinchilar');
  assert.match(f.calls.at(-1).body.reply_markup.inline_keyboard[1][0].web_app.url, /\?karvon=1$/, 'egasiga ikkinchi o\'yin sinov tugmasi');
  // Barcha o'yinchilar: buyruq va tugma (faqat egasiga)
  await db.putCoins(30, 145, NOW);
  await processUpdate(from(10, '/oyinchilar'), {}, deps);
  const pl = f.calls.at(-1).body.text;
  assert.match(pl, /Barcha o'yinchilar/);
  assert.match(pl, /Agent &lt;Tulki&gt;/);
  assert.match(pl, /⭐ 130 · 🔍 1 · 🐫 0 · 🔭 0 · 🐺 0 · 🪙 145/);
  assert.doesNotMatch(pl, /\b30\b.*Tulki/, 'Telegram ID ko\'rsatilmaydi');
  await processUpdate({ callback_query: { id: 'q2', data: 'oyinchilar', from: { id: 20 }, message: { message_id: 5, chat: { id: 20, type: 'private' } } } }, {}, deps);
  assert.doesNotMatch(f.calls.at(-1).body.text || '', /Barcha o'yinchilar/, 'boshqalarga ko\'rinmaydi');
  await processUpdate({ callback_query: { id: 'q3', data: 'oyinchilar', from: { id: 10 }, message: { message_id: 5, chat: { id: 10, type: 'private' } } } }, {}, deps);
  assert.match(f.calls.at(-1).body.text, /Barcha o'yinchilar/);
  await processUpdate(from(20, '/oyinchilar'), {}, deps);
  assert.doesNotMatch(f.calls.at(-1).body.text, /Barcha o'yinchilar/);
  assert.match(t, /Jami foydalanuvchilar: <b>2<\/b>/, 'ism emas, faqat ID hisoblanadi');
  assert.match(t, /Agent &lt;Tulki&gt; — 130 tajriba/);
  assert.match(t, /Bugun ochilgan ishlar: 1, yopilgan: 1/);
  assert.equal(db.botUsers.get(10).first_seen, NOW);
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
import { LIMITS } from '../src/ranked.js';
import { memDb } from './memdb.js';

const TOKEN2 = '999:API-test';
const NOW2 = Date.UTC(2026, 11, 23, 9, 0);
function signed(id) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(NOW2 / 1000)), user: JSON.stringify({ id, first_name: 'Ali' }) });
  const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(TOKEN2).digest();
  p.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
  return p.toString();
}
const call = (path, body, store, now = NOW2, more = {}) =>
  api(new Request(`https://x${path}`, { method: 'POST', body: JSON.stringify(body) }), { TELEGRAM_BOT_TOKEN: TOKEN2 }, { store, now, bot: 'izquvar_bot', ...more }).then((r) => r.json().then((j) => ({ status: r.status, ...j })));

// Halol o'yinchi: ishni xuddi telefon kabi tuzib, to'g'ri javoblarni yuboradi.
import { caseFor, minMs } from '../src/ranked.js';
import { fits } from '../public/app/js/case.js';
function honestLog(c, extra = {}) {
  const clears = {};
  c.suspects.forEach((s, i) => {
    if (i === c.culprit) return;
    clears[i] = c.steps.findIndex((st) => !st.fake && !fits(s, st.clue));
  });
  return { answers: Object.fromEntries(c.steps.map((st, i) => [i, st.puzzle.answer])), fake: c.fake ? c.steps.findIndex((s) => s.fake) : null, clears, mistakes: 0, hints: 0, wrong: 0, ...extra };
}
async function play(db, id, key, { after = 10 * 60e3, log, rank } = {}) {
  const st = await call('/api/run/start', { initData: signed(id), key, rank }, db);
  const c = caseFor(key, st.rank);
  const fin = await call('/api/run/finish', { initData: signed(id), run: st.run, log: log ? log(c) : honestLog(c) }, db, NOW2 + after);
  return { st, fin, c };
}

test("reyting: imzosiz so'rov rad etiladi, laqab standart holda haqiqiy ism emas", async () => {
  const db = memDb();
  assert.equal((await call('/api/sync', { initData: 'user=1&hash=x' }, db)).status, 401);
  const r = await call('/api/sync', { initData: signed(42) }, db);
  assert.equal(r.ok, true);
  assert.match(r.nick, /^Agent /);
  assert.doesNotMatch(r.nick, /Ali/);
  assert.equal(r.bot, 'izquvar_bot');
  assert.equal((await call('/api/sync', { initData: signed(1), nick: 'https://spam' }, db)).status, 400);
  assert.equal((await call('/api/sync', { initData: signed(1), nick: 'Detektiv Lola' }, db)).nick, 'Detektiv Lola');
  assert.equal(cleanNick('@kanal'), null);
  assert.equal(cleanNick("O'tkir izquvar"), "O'tkir izquvar");
});

test("himoya: telefon o'zi yuborgan ball reytingga yozilmaydi", async () => {
  const db = memDb();
  const r = await call('/api/sync', { initData: signed(1), xp: 999999, stars: 90, cases: 30, daily: { day: '2026-12-23', stars: 3, ms: 1000 } }, db);
  assert.equal(r.ok, true);
  assert.deepEqual(r.score, { xp: 0, stars: 0, cases: 0 });
  assert.equal((await call('/api/board', { initData: signed(1), kind: 'all' }, db)).rows.length, 0);
  assert.equal((await call('/api/board', { initData: signed(1), kind: 'daily', day: '2026-12-23' }, db)).rows.length, 0);
});

test("himoya: halol yechilgan ish tekshiriladi va ball server tomonidan hisoblanadi", async () => {
  const db = memDb();
  const { fin, c } = await play(db, 1, 'd1c1');
  assert.equal(fin.ok, true, fin.reason);
  assert.equal(fin.stars, 3);
  assert.equal(fin.xp, 20 * c.d * c.steps.length + 90);
  assert.deepEqual(fin.score, { xp: fin.xp, stars: 3, cases: 1 });
  // Bir xil ishni qayta yuborish ball qo'shmaydi
  const st = await call('/api/run/start', { initData: signed(1), key: 'd1c1' }, db);
  assert.equal(st.status, 'done');
  const again = await call('/api/run/finish', { initData: signed(1), run: st.run, log: honestLog(c) }, db, NOW2 + 20 * 60e3);
  assert.equal(again.score.xp, fin.xp);
  const all = await call('/api/board', { initData: signed(1), kind: 'all' }, db);
  assert.equal(all.rows[0].xp, fin.xp);
  assert.equal(all.rows[0].user_id, undefined, 'Telegram ID tashqariga chiqmaydi');
});

test("himoya: soxta javob, juda tez yechish, soxta dalil va so'roqsiz yakun rad etiladi", async () => {
  const cases = ['d1c3', 'd2c3', 'd2c7', 'd3c5'];
  const bad = {
    "noto'g'ri javob": (c) => honestLog(c, { answers: { ...honestLog(c).answers, 0: 'xato' } }),
    "javob yo'q": (c) => honestLog(c, { answers: {} }),
    'ichki ro\'yxat': (c) => honestLog(c, { answers: { ...honestLog(c).answers, 1: [[1, 2]] } }),
    "so'roqsiz": (c) => honestLog(c, { clears: {} }),
    'aybdorni oqlash': (c) => honestLog(c, { clears: { ...honestLog(c).clears, [c.culprit === 0 ? 1 : 0]: 99 } }),
    'manfiy xato': (c) => honestLog(c, { mistakes: -5 }),
  };
  for (const [name, log] of Object.entries(bad)) {
    const db = memDb();
    const { fin } = await play(db, 5, cases[0], { log });
    assert.equal(fin.ok, false, name);
    assert.equal((db.scores.get(5)?.xp || 0), 0, name);
  }
  // Juda tez
  const db = memDb();
  const fast = await play(db, 5, 'd1c3', { after: 3000 });
  assert.equal(fast.fin.ok, false);
  assert.match(fast.fin.reason, /tez/);
  // Soxta dalilli ishda soxtasini ko'rsatmaslik
  const fk = await play(memDb(), 5, 'd2c3', { log: (c) => honestLog(c, { fake: null }) });
  assert.equal(fk.c.fake, true);
  assert.equal(fk.fin.ok, false);
  // Rad etilgan ishni qayta yuborib bo'lmaydi
  const st = await call('/api/run/start', { initData: signed(5), key: 'd1c3' }, db);
  const retry = await call('/api/run/finish', { initData: signed(5), run: st.run, log: honestLog(caseFor('d1c3', 0)) }, db, NOW2 + 3600e3);
  assert.equal(retry.ok, false);
  // Barcha boshqa yurish ishlari halol yo'l bilan o'tadi
  for (const k of cases) assert.equal((await play(memDb(), 9, k)).fin.ok, true, k);
});

test("himoya: boshqa o'yinchining ishini yopib bo'lmaydi, bir vaqtda ikki so'rov ballni ikki marta qo'shmaydi", async () => {
  const db = memDb();
  const st = await call('/api/run/start', { initData: signed(1), key: 'd1c2' }, db);
  const c = caseFor('d1c2', 0);
  assert.equal((await call('/api/run/finish', { initData: signed(2), run: st.run, log: honestLog(c) }, db, NOW2 + 6e5)).status, 404);
  const [a, b] = await Promise.all([
    call('/api/run/finish', { initData: signed(1), run: st.run, log: honestLog(c) }, db, NOW2 + 6e5),
    call('/api/run/finish', { initData: signed(1), run: st.run, log: honestLog(c) }, db, NOW2 + 6e5),
  ]);
  // Ikkinchisi yo "tekshirilmoqda" (409) oladi, yo saqlangan natijani — lekin ball bir marta qo'shiladi.
  const won = [a, b].find((r) => r.ok && r.xp > 0);
  assert.ok(won);
  assert.equal(db.scores.get(1).xp, won.xp);
  assert.equal(db.runs.get(st.run).status, 'done');
  // Tekshiruv o'rtasida uzilib qolgan ish: 30 soniya ichida band, keyin qayta tekshirsa bo'ladi
  const st2 = await call('/api/run/start', { initData: signed(1), key: 'd1c4' }, db);
  Object.assign(db.runs.get(st2.run), { status: 'checking', claimed_at: NOW2 + 6e5, submitted_at: NOW2 + 6e5 });
  const busy = await call('/api/run/finish', { initData: signed(1), run: st2.run, log: honestLog(caseFor('d1c4', 0)) }, db, NOW2 + 6e5 + 5000);
  assert.equal(busy.status, 409);
  const later = await call('/api/run/finish', { initData: signed(1), run: st2.run, log: honestLog(caseFor('d1c4', 0)) }, db, NOW2 + 6e5 + 60e3);
  assert.equal(later.ok, true);
  assert.equal(db.runs.get(st2.run).ms, 6e5, "vaqt birinchi yuborilgan paytdan olinadi");
});

test("himoya: unvon serverdagi tajribadan oshmaydi, tasodifiy ishlar kuniga cheklangan", async () => {
  const db = memDb();
  const st = await call('/api/run/start', { initData: signed(3), key: 'rand-abc', rank: 7 }, db);
  assert.equal(st.rank, 0, "yangi o'yinchi eng qiyin ishni tanlay olmaydi");
  let counted = 0;
  for (let i = 0; i < LIMITS.randomPerDay + 2; i++) {
    const { fin } = await play(db, 4, `rand-k${i}`);
    assert.equal(fin.ok, true, fin.reason);
    if (fin.xp > 0) counted++;
  }
  assert.equal(counted, LIMITS.randomPerDay);
  assert.equal((await call('/api/run/start', { initData: signed(4), key: 'rand-../../x' }, db)).status, 400);
  assert.equal((await call('/api/run/start', { initData: signed(4), key: 'daily-2026-12-01' }, db)).status, 400, 'eski kun ishi');
});

test('himoya: kun ishi — faqat birinchi urinish, tartib yulduz va server vaqti bo\'yicha', async () => {
  const db = memDb();
  const day = 'daily-2026-12-23';
  await play(db, 1, day, { after: 9 * 60e3, log: (c) => honestLog(c, { mistakes: 3 }) }); // 2 yulduz
  await play(db, 2, day, { after: 12 * 60e3 });
  await play(db, 3, day, { after: 7 * 60e3 });
  const board = await call('/api/board', { initData: signed(1), kind: 'daily', day: '2026-12-23' }, db);
  assert.deepEqual(board.rows.map((r) => [r.stars, r.ms]), [[3, 7 * 60e3], [3, 12 * 60e3], [2, 9 * 60e3]]);
  assert.equal(board.mine, 3);
  // Qayta ochish o'sha ishni qaytaradi — vaqtni yangidan boshlab bo'lmaydi
  const again = await call('/api/run/start', { initData: signed(1), key: day }, db, NOW2 + 3600e3);
  assert.equal(again.status, 'done');
});

test('himoya: eng kam vaqt odam uchun yetarli, server bir ishni 10 ms ichida tekshiradi', async () => {
  const { ALL_CASES } = await import('../public/app/js/content.js');
  for (const s of ALL_CASES) {
    const c = caseFor(s.id, 0);
    assert.ok(minMs(c) <= 90e3, `${s.id}: ${minMs(c)}`);
  }
  const t = performance.now();
  for (const s of ALL_CASES) caseFor(s.id + '', 0);
  assert.ok(performance.now() - t < 50, 'kesh ishlaydi');
});

// ------------------------------------------------------------------ Ipak yo'li reytingi
import * as KR from '../public/app/karvon/river.js';
import * as KJ from '../public/app/karvon/jugs.js';
import * as KC from '../public/app/karvon/carts.js';
import * as KB from '../public/app/karvon/bridge.js';
import * as KT from '../public/app/karvon/coins.js';

function honestKarvon(id) {
  const find = (m) => m.LEVELS.find((l) => l.id === id);
  if (find(KR)) return { moves: KR.solve(find(KR)) };
  if (find(KJ)) return { moves: KJ.solve(find(KJ)) };
  if (find(KC)) return { moves: KC.solve(find(KC).map) };
  if (find(KB)) return { moves: KB.solve(find(KB)).path };
  const l = find(KT);
  KT.setRandom(() => 0.5);
  let st = KT.initial(l);
  const moves = [];
  for (let m = l.k; m > 0; m--) {
    const w = KT.nextWeighing(st, m);
    if (!w) break;
    const a = KT.adversary(st, w.left, w.right, m - 1);
    moves.push({ ...w, res: a.res });
    st = a.next;
  }
  KT.setRandom(Math.random);
  const coin = st.findIndex((s) => s !== 'g');
  return { moves, answer: { coin, heavy: st[coin] === 'h' || (st[coin] === 'u' ? true : false) } };
}
async function playKv(db, uid, id, log, after = 30 * 60e3) {
  const st = await call('/api/run/start', { initData: signed(uid), key: `kv-${id}` }, db);
  return call('/api/run/finish', { initData: signed(uid), run: st.run, log }, db, NOW2 + after);
}

test("Ipak yo'li: 35 ta jumboqning hammasi halol yechim bilan serverdan o'tadi va reytingga yoziladi", async () => {
  const db = memDb();
  let xp = 0;
  for (const m of [KR, KJ, KC, KB, KT])
    for (const l of m.LEVELS) {
      const log = honestKarvon(l.id);
      const r = await playKv(db, 7, l.id, { ...log, steps: log.moves.length, hints: 0, saw: false });
      assert.equal(r.ok, true, `${l.id}: ${r.reason}`);
      assert.equal(r.stars, 3, l.id);
      xp += r.xp;
    }
  assert.equal(db.scores.get(7).xp, xp);
  assert.equal(db.scores.get(7).cases, 35);
  // Maslahat statistikasi: bittasini maslahat bilan yechamiz
  const db3 = memDb();
  await playKv(db3, 3, 's1', { ...honestKarvon('s1'), steps: 7, hints: 0 });
  await playKv(db3, 3, 's2', { ...honestKarvon('s2'), steps: 11, hints: 2 });
  const { statsText } = await import('../src/worker.js');
  assert.match(await statsText(db3, NOW2), /Ipak yo'li jumboqlari: 1 \/ 2 maslahatsiz \(<b>50%<\/b>\)/);
});

test("Ipak yo'li: aldash rad etiladi", async () => {
  const db = memDb();
  const ok = honestKarvon('s1');
  // qoida buzilgan yo'l (cho'pon yolg'iz ketadi — bo'ri echkini yeydi)
  assert.equal((await playKv(db, 8, 's1', { moves: [['chopon'], ...ok.moves], steps: 8, hints: 0 })).ok, false);
  // yechilmagan
  assert.equal((await playKv(db, 8, 's2', { moves: [['s1', 'q1']], steps: 1, hints: 0 })).ok, false);
  // juda tez
  const b1 = honestKarvon('b1');
  assert.match((await playKv(db, 8, 'b1', { ...b1, steps: 6, hints: 0 }, 1000)).reason, /tez/);
  // qadamlar sonini kamaytirib ko'rsatish
  const x1 = honestKarvon('x1');
  assert.equal((await playKv(db, 8, 'x1', { ...x1, steps: 2, hints: 0 })).ok, false);
  // Toshkent: tarozi natijasini o'zgartirish ("omadli" natija) — rad
  const t7 = KT.LEVELS.find((l) => l.id === 't7');
  const lucky = { moves: [{ left: [0], right: [1], res: 'L' }, { left: [0], right: [2], res: 'L' }], answer: { coin: 0, heavy: true }, steps: 2, hints: 0 };
  assert.match((await playKv(db, 8, 't7', lucky)).reason, /natijasi/);
  assert.ok(t7);
  // Toshkent: javob aniq emas (tortmasdan javob)
  assert.equal((await playKv(db, 9, 't1', { moves: [], answer: { coin: 0, heavy: true }, steps: 0, hints: 0 })).ok, false);
  // Bir jumboq bir marta hisoblanadi
  const db2 = memDb();
  const first = await playKv(db2, 5, 's1', { ...ok, steps: 7, hints: 0 });
  const again = await call('/api/run/start', { initData: signed(5), key: 'kv-s1' }, db2);
  assert.equal(again.status, 'done');
  assert.equal(db2.scores.get(5).xp, first.xp);
  assert.equal((await call('/api/run/start', { initData: signed(5), key: 'kv-zz' }, db2)).status, 400);
});

// ------------------------------------------------------------------ detektiv kiyimi va karta
import { ITEM as WITEM } from '../public/app/js/wardrobe-data.js';
test("obraz: tayyor obrazlar saqlanadi, noyobi faqat server ko'rgan yutuq bilan; reytingda ko'rinadi", async () => {
  const db = memDb();
  // Sinov uchun barcha rasmlar tayyor deb olamiz
  const prev = Object.fromEntries(Object.values(WITEM).map((i) => [i.id, i.ready]));
  Object.values(WITEM).forEach((i) => (i.ready = true));
  try {
    let r = await call('/api/sync', { initData: signed(41), look: { base: 'girl', outfit: 'g-karvon', pet: 'mushuk', x: 1 } }, db);
    assert.deepEqual(r.look, { base: 'girl', outfit: 'g-oddiy', pet: 'mushuk', gadget: 'gad-none' }); // noyob obraz hali yopiq
    r = await call('/api/sync', { initData: signed(41), look: { base: 'girl', outfit: 'b-plashch', pet: 'yoq' } }, db);
    assert.deepEqual(r.look, { base: 'girl', outfit: 'g-oddiy', pet: 'pet-none', gadget: 'gad-none' }); // boshqa qahramonning obrazi, noma'lum hamroh
    for (const m of [KR, KJ, KC, KB, KT])
      for (const l of m.LEVELS) {
        const log = honestKarvon(l.id);
        assert.equal((await playKv(db, 41, l.id, { ...log, steps: log.moves.length, hints: 0 })).ok, true);
      }
    r = await call('/api/sync', { initData: signed(41), look: { base: 'girl', outfit: 'g-karvon', pet: 'it', gadget: 'dron' } }, db);
    assert.equal(r.look.outfit, 'g-karvon');
    assert.equal(r.look.gadget, 'dron');
    const board = await call('/api/board', { initData: signed(41), kind: 'all' }, db);
    assert.equal(board.rows[0].look.outfit, 'g-karvon');
    assert.equal(board.rows[0].look.pet, 'it');
  } finally {
    Object.values(WITEM).forEach((i) => (i.ready = prev[i.id]));
  }
  // Rasmi tayyor bo'lmagan obraz — boshlang'ich obrazga aylanadi
  const r = await call('/api/sync', { initData: signed(44), look: { base: 'boy', outfit: 'b-chopon' } }, db);
  assert.equal(WITEM[r.look.outfit].ready, true);
});

test('karta: PNG bot orqali yuboriladi va ulashishga tayyorlanadi', async () => {
  const db = memDb();
  const calls = [];
  const deps = {
    telegramUpload: async (method, fields, field, bytes) => (calls.push([method, fields, bytes.length]), { photo: [{ file_id: 'small' }, { file_id: 'BIG' }] }),
    telegram: async (method, body) => (calls.push([method, body]), { id: 'PREP1' }),
  };
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]).toString('base64');
  const r = await call('/api/share', { initData: signed(42), png }, db, NOW2, deps);
  assert.equal(r.prepared, 'PREP1');
  assert.equal(calls[0][0], 'sendPhoto');
  assert.equal(calls[0][1].chat_id, '42');
  assert.equal(calls[1][1].result.photo_file_id, 'BIG');
  assert.match(calls[1][1].result.caption, /Stajyor/);
  // Tez-tez yuborib bo'lmaydi, PNG bo'lmagani rad etiladi
  assert.equal((await call('/api/share', { initData: signed(42), png }, db, NOW2 + 5000, deps)).error !== undefined, true);
  assert.equal((await call('/api/share', { initData: signed(43), png: Buffer.from('hello').toString('base64') }, db, NOW2, deps)).error !== undefined, true);
});

test("karta: inline so'rovga bot GitHub Pages'dagi kartani laqab va unvon bilan qaytaradi", async () => {
  const db = memDb();
  const calls = [];
  const deps = { store: db, appUrl: 'https://u.github.io/bilmasvoy/?v=abc', bot: 'izquvar_bot', telegram: async (m, b) => (calls.push([m, b]), true) };
  await db.putNick(51, 'Humma', NOW2);
  await processUpdate({ inline_query: { id: 'q1', from: { id: 51 }, query: 'detektiv g-vazir dron qoy r3' } }, {}, deps);
  const [m, b] = calls.at(-1);
  assert.equal(m, 'answerInlineQuery');
  const res = b.results[0];
  assert.equal(res.photo_url, 'https://u.github.io/bilmasvoy/img/card/g-vazir.jpg');
  assert.match(res.caption, /Humma — «Inspektor»/);
  assert.match(res.caption, /Saroy vaziri · Uskuna: Detektiv droni/);
  assert.match(res.caption, /t\.me\/izquvar_bot/);
  // Noyob obrazni yutuqsiz ko'rsatib bo'lmaydi
  await processUpdate({ inline_query: { id: 'q2', from: { id: 52 }, query: 'detektiv b-karvon' } }, {}, deps);
  assert.notEqual(calls.at(-1)[1].results[0].photo_url.split('/').pop(), 'b-karvon.jpg');
});

// ------------------------------------------------------------------ Ulug'bek rasadxonasi (server tekshiruvi)
import { OPTICS_LEVELS as RS } from '../public/app/karvon/optics-levels.js';
test("Rasadxona: halol yechim o'tadi, soxta joylashuv va juda tez yechim rad etiladi", async () => {
  const db = memDb();
  for (const l of RS) {
    const r = await playKv(db, 61, l.id, { place: l.sol, steps: 1, hints: 0, saw: false });
    assert.equal(r.ok, true, `${l.id}: ${r.reason}`);
    assert.equal(r.stars, 3);
  }
  assert.equal(db.scores.get(61).cases, 35);
  assert.equal((await db.countSolved(61)).rs, 35);
  assert.equal((await db.countSolved(61)).kv, 0, "rasadxona Ipak yo'li hisobiga qo'shilmaydi");
  const l = RS[10];
  const db2 = memDb();
  assert.equal((await playKv(db2, 62, l.id, { place: [], steps: 1, hints: 0 })).ok, false);
  assert.equal((await playKv(db2, 66, l.id, { place: [...l.sol, { x: 99, y: 0, t: 'm', o: '/' }], steps: 1, hints: 0 })).ok, false);
  assert.equal((await playKv(db2, 67, l.id, { place: l.sol.map((p) => ({ ...p, t: 'm', o: '/' })), steps: 1, hints: 0 })).ok, false);
  assert.match((await playKv(db2, 64, l.id, { place: l.sol, steps: 1, hints: 0 }, 1500)).reason, /tez/);
  assert.equal((await playKv(db2, 65, l.id, { place: l.sol, steps: 0, hints: 0 })).ok, false);
  // 3 marta yoqib yechsa — 2 yulduz
  const db3 = memDb();
  assert.equal((await playKv(db3, 63, l.id, { place: l.sol, steps: 3, hints: 0 })).stars, 2);
});

test("reyting: bot egasi ko'rsatilmaydi, boshqalarning o'rni to'g'ri", async () => {
  const db = memDb();
  await play(db, 1, 'd1c1');
  await play(db, 2, 'd1c1');
  await db.setSetting('owner', '1');
  const other = await call('/api/board', { initData: signed(2), kind: 'all' }, db);
  assert.equal(other.rows.length, 1);
  assert.equal(other.mine, 1);
  const own = await call('/api/board', { initData: signed(1), kind: 'all' }, db);
  assert.equal(own.rows.length, 1);
  assert.equal(own.mine, null);
  assert.equal(own.hidden, true);
  assert.equal(other.hidden, false);
});

test("so'roqsiz, lekin to'g'ri aybdor ko'rsatilsa — qabul; noto'g'ri odam — rad; eski rad etilgan ish qayta ochiladi", async () => {
  const db = memDb();
  // To'g'ri aybdor, hech kim so'roq qilinmagan — qabul
  const ok = await play(db, 71, 'd1c2', { log: (c) => honestLog(c, { clears: {}, accused: c.culprit }) });
  assert.equal(ok.fin.ok, true, ok.fin.reason);
  // Noto'g'ri odam «aybdor» deb yuborilgan va so'roq yo'q — rad
  const bad = await play(db, 72, 'd1c2', { log: (c) => honestLog(c, { clears: {}, accused: (c.culprit + 1) % c.suspects.length }) });
  assert.equal(bad.fin.ok, false);
  // Eski ilova: accused yo'q va so'roq yo'q — rad etiladi, lekin keyingi ochilishda qayta imkon beriladi
  const old = await play(db, 73, 'd1c3', { log: (c) => honestLog(c, { clears: {} }) });
  assert.equal(old.fin.reason, "So'roq yakunlanmagan");
  const again = await play(db, 73, 'd1c3', { log: (c) => honestLog(c, { clears: {}, accused: c.culprit }) });
  assert.equal(again.st.status, 'open');
  assert.equal(again.fin.ok, true, again.fin.reason);
});

test("xato rad etilgan ishlar ilova ochilganda 1 yulduz bilan hisobga olinadi (bir marta)", async () => {
  const db = memDb();
  const old = await play(db, 81, 'd1c1', { log: (c) => honestLog(c, { clears: {} }) });
  assert.equal(old.fin.ok, false);
  const s1 = await call('/api/sync', { initData: signed(81) }, db);
  assert.equal(s1.healed.length, 1);
  assert.equal(s1.healed[0].key, 'd1c1');
  assert.equal(s1.score.cases, 1);
  assert.ok(s1.score.xp > 0);
  const s2 = await call('/api/sync', { initData: signed(81) }, db);
  assert.equal(s2.healed, undefined);
  assert.equal(s2.score.xp, s1.score.xp);
  // Juda tez rad etilgani (vaqt sharti bajarilmagan) hisobga olinmaydi
  const fast = await play(db, 82, 'd1c2', { after: 1000, log: (c) => honestLog(c, { clears: {} }) });
  assert.equal(fast.fin.ok, false);
  const s3 = await call('/api/sync', { initData: signed(82) }, db);
  assert.equal(s3.healed, undefined);
});

import * as MK from '../public/app/karvon/men.js';
test("Men kimman: halol yechim o'tadi, soxta munosabat va tavakkal rad etiladi, Ipak yo'li hisobiga qo'shilmaydi", async () => {
  const db = memDb();
  const honest = (l) => {
    let st = MK.initial(l);
    let left = l.k;
    const moves = [];
    while (st.cand.length > 1) {
      const m = MK.bestMoves(l, st)[0];
      left -= MK.costOf(l, m.d);
      const r = MK.worstOutcomes(l, st, m, left)[0];
      moves.push({ ...m, res: r.res });
      st = r.next;
    }
    return { moves, answer: st.cand[0], steps: l.k - left, hints: 0, saw: false };
  };
  for (const l of MK.LEVELS) {
    const r = await playKv(db, 91, l.id, honest(l));
    assert.equal(r.ok, true, `${l.id}: ${r.reason}`);
    assert.equal(r.stars, 3, l.id);
  }
  assert.equal((await db.countSolved(91)).kv, 0);
  const l = MK.LEVELS[9];
  assert.equal((await playKv(db, 92, l.id, { moves: [], answer: 'bori', steps: 1, hints: 0 })).ok, false);
  const h = honest(l);
  assert.equal((await playKv(db, 93, l.id, { ...h, answer: h.answer === 'bori' ? 'tulki' : 'bori' })).ok, false);
  assert.equal((await playKv(db, 94, l.id, { ...h, moves: h.moves.map((m) => ({ ...m, res: 'X' })) })).ok, false);
});

import * as M2 from '../public/app/karvon/men2.js';
import { POOL as M2P } from '../public/app/karvon/men2-pool.js';
test("Men kimman 4–10: 35 daraja, server har o'yinchini o'z o'tlog'i bo'yicha tekshiradi", async () => {
  assert.equal(M2.LEVELS2.length, 35);
  const db = memDb();
  const honest = (l, v) => {
    const w = M2.build(l, v);
    let H = w.H;
    const moves = [];
    const S = l.mir ? null : M2.solver(w);
    const path = l.mir ? M2.guide(w)[0] : null;
    while (!M2.unique(H)) {
      const t = moves.length;
      const a = l.mir ? path[t] : S.best(H, t, l.k - t)[0];
      assert.ok(a && t < l.k, l.id);
      H = M2.narrow(w, H, a, t, M2.seen(w, w.truth, a, t));
      moves.push(a);
    }
    return { v, moves, answer: M2.answerOf(w, w.truth, moves.length), steps: moves.length, hints: 0, saw: false };
  };
  for (const l of M2.LEVELS2) {
    assert.ok(M2P[l.id]?.length >= 30, `${l.id}: tuzilma kam`);
    const r = await playKv(db, 95, l.id, honest(l, [M2P[l.id][3], 777]));
    assert.equal(r.ok, true, `${l.id}: ${r.reason}`);
    assert.equal(r.stars, 3);
  }
  assert.equal((await db.countSolved(95)).kv, 0);
  const l = M2.LEVELS2[4];
  const h = honest(l, [M2P[l.id][0], 5]);
  assert.equal((await playKv(db, 96, l.id, { ...h, moves: [] , steps: 1 })).ok, false);
  assert.equal((await playKv(db, 97, l.id, { ...h, v: [999999, 5] })).ok, false);
  assert.equal((await playKv(db, 98, l.id, { ...h, answer: '9' })).ok, false);
});
