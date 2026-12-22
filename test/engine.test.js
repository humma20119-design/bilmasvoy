import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, newState, levelFor } from '../src/engine.js';
import * as topic from '../src/lessons/kasrlar.js';
import { format } from '../src/fraction.js';
import { getLesson } from '../src/lessons/index.js';

/** Joriy darsdagi yutuq. */
const pr = (st) => st.lessons[st.lesson];

function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

function session(seed = 1) {
  const rng = rngFrom(seed);
  let state = newState();
  let last = [];
  const send = (event) => {
    const r = handle(state, event, rng);
    state = r.state;
    last = r.messages;
    return r.messages;
  };
  const buttons = () => [...last].reverse().find((m) => m.buttons)?.buttons.flat() || [];
  const click = (match) => {
    const b = buttons().find((x) => (typeof match === 'string' ? x.data.endsWith(':' + match) : match(x)));
    assert.ok(b, `tugma topilmadi: ${match}; bor: ${buttons().map((x) => x.data).join(', ')}`);
    return send({ type: 'button', data: b.data });
  };
  return { send, click, buttons, get state() { return state; }, get last() { return last; } };
}

function toStudentRound(s) {
  s.send({ type: 'command', name: 'start', firstName: 'Ali' });
  s.click('student');
  // Mavzu tanlash: 4-sinf → "Kasrlar bilan amallar" → birinchi dars.
  s.click('g4');
  s.click('m4.11');
  s.click('l4.11.1');
  s.click('go');
  assert.equal(s.state.step, 'judge');
}

test("o'quvchi to'liq raundni to'g'ri o'tadi", () => {
  // Bilmasvoy xato qilgan raund topilguncha urinib ko'ramiz.
  for (let seed = 1; seed < 50; seed++) {
    const s = session(seed);
    toStudentRound(s);
    const r = s.state.round;
    if (r.mis === null) continue;
    s.click('no');
    assert.equal(s.state.step, 'where');
    s.click('right');
    assert.equal(s.state.step, 'fix');
    s.send({ type: 'text', text: format(topic.correct(r)) });
    assert.equal(s.state.step, 'why');
    s.click('deep');
    assert.equal(s.state.step, 'done');
    assert.equal(pr(s.state).stats.rounds, 1);
    assert.equal(pr(s.state).stats.spotted, 1);
    assert.equal(pr(s.state).stats.fixedFirst, 1);
    assert.equal(pr(s.state).stats.why.deep, 1);
    assert.equal(pr(s.state).xp, 30);
    return;
  }
  assert.fail('xato raund topilmadi');
});

test("o'quvchi Bilmasvoyning xatosiga qo'shilsa, bu qayd etiladi va yumshoq tuzatiladi", () => {
  for (let seed = 1; seed < 50; seed++) {
    const s = session(seed);
    toStudentRound(s);
    const r = s.state.round;
    if (r.mis === null) continue;
    s.click('yes');
    assert.equal(s.state.step, 'recheck');
    assert.equal(pr(s.state).stats.missed, 1);
    assert.equal(pr(s.state).stats.own[r.mis], 1);
    s.click('yes');
    assert.equal(s.state.step, 'fix');
    // O'quvchi ham xuddi shu xatoni yozadi — diagnoz qilinadi.
    const msgs = s.send({ type: 'text', text: `${r.shown[0]}/${r.shown[1]}` });
    assert.match(msgs[0].text, /siz ham men kabi/);
    assert.equal(pr(s.state).stats.own[r.mis], 2);
    return;
  }
  assert.fail('xato raund topilmadi');
});

test("to'g'ri yechimni xato deyish va 3 ta noto'g'ri urinishdan keyin yordam", () => {
  for (let seed = 1; seed < 80; seed++) {
    const s = session(seed);
    toStudentRound(s);
    if (s.state.round.mis !== null) continue;
    s.click('no');
    assert.equal(pr(s.state).stats.falseAlarm, 1);
    assert.equal(s.state.step, 'fix');
    s.send({ type: 'text', text: 'bilmadim' });
    assert.equal(s.state.step, 'fix', "tushunarsiz matn urinish hisoblanmaydi");
    s.send({ type: 'text', text: '99/98' });
    s.send({ type: 'text', text: '97/98' });
    const msgs = s.send({ type: 'text', text: '96/98' });
    assert.match(msgs[0].text, /birga hisoblab/);
    assert.equal(s.state.step, 'why');
    return;
  }
  assert.fail("to'g'ri raund topilmadi");
});

test('eskirgan tugma hech narsani buzmaydi', () => {
  const s = session(3);
  toStudentRound(s);
  const old = s.buttons()[0].data;
  s.click('no'); // yoki 'yes' — qadam o'zgaradi
  const snap = (st) => JSON.stringify({ ...st, lastSeen: 0 }); // oxirgi kelgan vaqt har doim yangilanadi
  const before = snap(s.state);
  const msgs = s.send({ type: 'button', data: old });
  assert.match(msgs[0].text, /eskirib qolgan/);
  assert.equal(snap(s.state), before);
});

test('/natija buyrug\'i va "Davom etamiz" joriy savolni qaytaradi', () => {
  const s = session(5);
  toStudentRound(s);
  const msgs = s.send({ type: 'command', name: 'natija' });
  assert.match(msgs[0].text, /natijalaringiz/);
  s.click('go');
  assert.equal(s.state.step, 'judge');
  assert.ok(s.buttons().some((b) => b.data.endsWith(':yes')));
});

test("ismdagi HTML belgilar xavfsiz ko'rsatiladi", () => {
  const s = session(1);
  const msgs = s.send({ type: 'command', name: 'start', firstName: '<b>Ali & Vali</b>' });
  assert.match(msgs[0].text, /&lt;b&gt;Ali &amp; Vali/);
});

test('darajalar', () => {
  assert.equal(levelFor(0), 0);
  assert.equal(levelFor(29), 0);
  assert.equal(levelFor(30), 1);
  assert.equal(levelFor(10000), 5);
});

test('2000 qadamlik tasodifiy o\'quvchi: xatosiz, Telegram cheklovlariga mos', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = session(seed);
    const pickRng = rngFrom(seed * 31);
    s.send({ type: 'command', name: 'start' });
    for (let i = 0; i < 100; i++) {
      for (const m of s.last) {
        assert.ok(m.text.length > 0 && m.text.length < (m.image ? 1024 : 4096), 'rasm izohi 1024 belgidan oshmasin');
        if (m.image) assert.ok(!/<pre>|undefined/.test(JSON.stringify(m.image)));
        assert.ok(!/undefined|NaN|\[object/.test(m.text), m.text);
        for (const b of (m.buttons || []).flat()) {
          assert.ok(new TextEncoder().encode(b.data).length <= 64, 'callback_data <= 64 bayt');
          assert.ok(b.text.length > 0 && b.text.length <= 34, `tugma yozuvi telefonga sig'masligi mumkin: ${b.text}`);
        }
      }
      if (s.state.step === 'explain') {
        const opts = ["bo'laklar kattaligi o'zgarmaydi", 'qoida', 'xyz', "maxrajni ham qo'shamiz", "pitsa bo'laklari"];
        s.send({ type: 'text', text: opts[Math.floor(pickRng() * opts.length)] });
        continue;
      }
      if (s.state.step === 'fix') {
        const r = s.state.round;
        const L = getLesson(s.state.lesson);
        const opts = [L.answer.format(L.correct(r)), L.answer.format(r.shown[1] ? r.shown : [r.shown[0], 1]), '5/7', '2 1/3', 'salom'];
        s.send({ type: 'text', text: opts[Math.floor(pickRng() * opts.length)] });
        continue;
      }
      const bs = s.buttons();
      assert.ok(bs.length > 0, `qadam ${s.state.step}da tugma yo'q`);
      const b = bs[Math.floor(pickRng() * bs.length)];
      s.send({ type: 'button', data: b.data });
    }
    assert.ok(!s.state.lesson || pr(s.state).stats.rounds >= 0);
  }
});

test("ilova mundarijasidan darsni to'g'ridan-to'g'ri ochish", () => {
  let r = handle(newState(), { type: 'command', name: 'dars', lesson: '4.10.3', now: 1 });
  assert.equal(r.state.lesson, '4.10.3');
  assert.equal(r.state.step, 'ready');
  assert.equal(r.state.role, 'student');
  assert.match(r.messages.at(-1).text, /Kasrlarni taqqoslash/);
  const go = r.messages.at(-1).buttons.flat().find((b) => b.data.endsWith(':go'));
  r = handle(r.state, { type: 'button', data: go.data, now: 2 });
  assert.equal(r.state.step, 'judge');
  // Noma'lum dars — sinflar ro'yxati
  r = handle(newState(), { type: 'command', name: 'dars', lesson: '9.9.9', now: 1 });
  assert.equal(r.state.step, 'grade');
});

test("doska mavzusida ham rasm chiziladi va ranglar farq qiladi", async () => {
  const { draw } = await import('../src/render.js');
  const paper = draw({ eq: [{ frac: [1, 2] }], label: '1-misol' });
  const chalk = draw({ eq: [{ frac: [1, 2] }], label: '1-misol', theme: 'chalk' });
  assert.equal(paper.width, chalk.width);
  // Fon rangi (katak ichidagi nuqta): daftar oq, doska qorong'i
  const at = (img) => img.px[5 * img.stride + 1 + 5 * 3];
  assert.ok(at(paper) > 240 && at(chalk) < 60, `${at(paper)} / ${at(chalk)}`);
  // Keyingi chizish yana odatiy mavzuda
  assert.ok(at(draw({ eq: [{ frac: [1, 2] }], label: '1-misol' })) > 240);
});

test("chatda kasrlar ustma-ust ko'rinishda: 3/4 → ³⁄₄, buyruqlar va nisbatlarga tegmaydi", async () => {
  const { prettyText } = await import('../src/fraction.js');
  assert.equal(prettyText('2 3/4 va 12/5'), '2 ³⁄₄ va ¹²⁄₅');
  assert.equal(prettyText('/mavzu — 3:4'), '/mavzu — 3:4');
  assert.equal(prettyText('1 = 5/5.'), '1 = ⁵⁄₅.');
});

test("4-sinf o'quvchisiga tushunarsiz so'zlar matnlarda yo'q", async () => {
  const { LESSONS, getLesson } = await import('../src/lessons/index.js');
  const bad = /qisqartir|sobiq|ligicha|maxrajcha|birlik kesma|natural|modeli|\bhad\b|%|±/i;
  for (const id of Object.keys(LESSONS)) {
    const L = getLesson(id);
    for (const t of [L.title, L.short, ...L.goals, ...L.titles, ...Object.values(L.kinds), ...L.misconceptions.map((m) => m.where)]) {
      assert.ok(!bad.test(t), `${id}: ${t}`);
    }
  }
});
