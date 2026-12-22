import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, newState, upgrade, newProgress } from '../src/engine.js';
import { normalize } from '../src/explain.js';
import * as adaptive from '../src/adaptive.js';
import * as persona from '../src/persona.js';
import * as topic from '../src/lessons/kasrlar.js';
import { DEFAULT_LESSON } from '../src/lessons/index.js';

const analyze = topic.why.analyze;
import { format } from '../src/fraction.js';

/** Joriy darsdagi yutuq. */
const pr = (st) => st.lessons[st.lesson];

function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}
const T0 = Date.UTC(2026, 11, 22, 4, 0); // Toshkentda 09:00

function session(seed = 1, now = T0) {
  const rng = rngFrom(seed);
  let state = newState();
  let last = [];
  const ctx = { now };
  const send = (ev) => {
    const r = handle(state, { now: ctx.now, ...ev }, rng);
    state = r.state;
    last = r.messages;
    return r.messages;
  };
  const click = (value) => {
    const b = [...last].reverse().find((m) => m.buttons)?.buttons.flat().find((x) => x.data.endsWith(':' + value));
    assert.ok(b, `tugma yo'q: ${value}`);
    return send({ type: 'button', data: b.data });
  };
  return { send, click, ctx, get state() { return state; }, set state(v) { state = v; }, get last() { return last; } };
}
function toRound(s) {
  s.send({ type: 'command', name: 'start' });
  s.click('student');
  s.click('g4');
  s.click('m4.11');
  s.click('l4.11.1');
  s.click('go');
}

// --------------------------------------------------- o'z so'zi bilan tushuntirish

test("tushuntirish tahlili: lotin va kirill yozuvida", () => {
  assert.equal(analyze("Chunki bo'laklarning kattaligi o'zgarmaydi"), 'deep');
  assert.equal(analyze('bolaklar olchami bir xil qoladi'), 'deep');
  assert.equal(analyze('Бўлаклар катталиги ўзгармайди'), 'deep');
  assert.equal(analyze("maxraj butun nechta bo'lakka bo'linganini bildiradi"), 'deep');
  assert.equal(analyze("pitsa bo'laklari kichraymaydi"), 'deep');
  assert.equal(analyze("pitsa bo'laklarini qo'shamiz"), 'partial');
  assert.equal(analyze("qoida shunaqa"), 'rule');
  assert.equal(analyze("maxraj o'zgarmaydi"), 'rule');
  assert.equal(analyze("chunki katta son yutadi"), 'wrong');
  assert.equal(analyze("maxrajni ham qo'shamiz"), 'wrong');
  assert.equal(analyze('bilmadim'), 'unknown');
  assert.equal(analyze('ok'), 'unknown');
  assert.equal(normalize('Bo‘lak O’ZGARMAYDI'), 'bolak ozgarmaydi');
});

function toWhy(seed) {
  for (let k = seed; k < seed + 80; k++) {
    const s = session(k);
    toRound(s);
    if (s.state.round.mis === null) {
      s.click('yes');
      assert.equal(s.state.step, 'why');
      return s;
    }
  }
  throw new Error("to'g'ri raund topilmadi");
}

test("o'z so'zi bilan chuqur tushuntirish — bonus va raund tugaydi", () => {
  const s = toWhy(1);
  const xp = pr(s.state).xp;
  const msgs = s.send({ type: 'text', text: "bo'laklar kattaligi o'zgarmaydi, faqat soni ko'payadi" });
  assert.match(msgs[0].text, /siz aytyapsizki/);
  assert.equal(s.state.step, 'done');
  assert.equal(pr(s.state).stats.explained, 1);
  assert.equal(pr(s.state).xp, xp + 15);
});

test("qisman tushuntirish — Bilmasvoy aniqlashtiruvchi savol beradi", () => {
  const s = toWhy(3);
  s.click('explain');
  assert.equal(s.state.step, 'explain');
  s.send({ type: 'text', text: "pitsa bo'laklarini qo'shamiz" });
  assert.equal(s.state.step, 'probe');
  s.click('no');
  assert.equal(s.state.step, 'done');
  assert.equal(pr(s.state).stats.explained, 1);
});

test("tushunarsiz javoblardan keyin Bilmasvoy o'zi tushuntirib raundni yopadi", () => {
  const s = toWhy(5);
  s.send({ type: 'text', text: 'bilmadim' });
  assert.equal(s.state.step, 'explain');
  s.send({ type: 'text', text: 'qoida' });
  const msgs = s.send({ type: 'text', text: 'xyz abc' });
  assert.match(msgs[0].text, /butun nechta bo'lakka/);
  assert.equal(s.state.step, 'done');
});

// --------------------------------------------------- moslashish

test('daraja: 4 ta ketma-ket muvaffaqiyat — qiyinroq, 3 tadan 2 xato — osonroq', () => {
  const s = newProgress();
  for (let i = 0; i < 3; i++) assert.equal(adaptive.recordRound(s, true), null);
  assert.equal(adaptive.recordRound(s, true), 'up');
  assert.equal(s.adapt.level, 2);
  adaptive.recordRound(s, false);
  adaptive.recordRound(s, true);
  assert.equal(adaptive.recordRound(s, false), 'down');
  assert.equal(s.adapt.level, 1);
  // 1-darajadan pastga tushmaydi.
  for (let i = 0; i < 5; i++) adaptive.recordRound(s, false);
  assert.equal(s.adapt.level, 1);
});

test('qiyinlik misollar maxrajiga ta\'sir qiladi', () => {
  const rng = rngFrom(9);
  for (let i = 0; i < 300; i++) {
    const easy = topic.generate(rng, adaptive.params({ adapt: { level: 1, recent: [] } }, topic));
    assert.ok(easy.n >= 3 && easy.n <= 6, `oson: ${easy.n}`);
    assert.equal(easy.kind, 'mashq', '1-darajada faqat oddiy misollar');
    const hard = topic.generate(rng, adaptive.params({ adapt: { level: 3, recent: [] } }, topic));
    assert.ok(hard.n >= 5 && hard.n <= 12, `qiyin: ${hard.n}`);
  }
});

test("o'quvchi tushgan xato 3 raunddan keyin va ertasi kuni qayta sinaladi", () => {
  const s = newProgress();
  adaptive.fell(s, 'add_both', T0);
  assert.equal(adaptive.dueReview(s, T0), null);
  s.stats.rounds = 3;
  assert.equal(adaptive.dueReview(s, T0), 'add_both');
  adaptive.caught(s, 'add_both', T0);
  assert.equal(adaptive.dueReview(s, T0 + 3600e3), null, 'topdi — darhol takrorlanmaydi');
  assert.equal(adaptive.dueReview(s, T0 + 25 * 3600e3), 'add_both', 'bir kundan keyin yana');
  for (let i = 0; i < 4; i++) adaptive.caught(s, 'add_both', T0);
  assert.equal(s.review.add_both, undefined, "4 marta topsa — o'zlashtirilgan");
});

test('qayta sinov raundida aynan shu xato chiqadi va topilsa maqtaladi', () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = session(seed);
    toRound(s);
    const st = s.state;
    adaptive.fell(pr(st), 'sub_both', T0 - 2 * 86400e3);
    pr(st).review.sub_both.dueAt = T0 - 1;
    st.step = 'done';
    s.state = st;
    s.send({ type: 'command', name: 'yangi' });
    const r = s.state.round;
    assert.equal(r.mis, 'sub_both');
    assert.equal(r.review, true);
    const msgs = s.click('no');
    assert.ok(msgs.some((m) => /tuzoqqa tushmadingiz/.test(m.text)));
    assert.equal(pr(s.state).review.sub_both.box, 1);
    return;
  }
});

// --------------------------------------------------- hissiyot va o'ylash

test("misol 'yozmoqda...' bilan keladi; ishonch ohangi va o'ylash qadamlari", () => {
  let sure = 0;
  let reasoning = 0;
  for (let seed = 1; seed < 60; seed++) {
    const s = session(seed);
    toRound(s);
    const m = s.last.find((x) => x.image);
    assert.ok(m.think >= 900 && m.think <= 1600);
    if (/ishonaman|100%|shubham/.test(m.text)) sure++;
    if (/💭/.test(m.text)) reasoning++;
  }
  assert.ok(sure > 5, `ishonch: ${sure}`);
  assert.equal(reasoning, 59, "1-darajada Bilmasvoy doim ovoz chiqarib o'ylaydi");
});

test('ishonch bilan aytilgan xatoga ishonsa — hisobotda ogohlantirish', () => {
  for (let seed = 1; seed < 200; seed++) {
    const s = session(seed);
    toRound(s);
    const r = s.state.round;
    if (r.mis === null || r.conf !== 'sure') continue;
    s.click('yes');
    assert.equal(pr(s.state).stats.trustTrap, 1);
    const msgs = s.send({ type: 'command', name: 'natija' });
    assert.match(msgs[0].text, /ishonch bilan aytilgan gap ham xato/);
    return;
  }
  assert.fail('mos raund topilmadi');
});

test('vaqtga qarab salomlashish va ism (saqlanmaydi)', () => {
  const s = session(1, Date.UTC(2026, 11, 22, 1, 0)); // 06:00
  const msgs = s.send({ type: 'command', name: 'start', firstName: 'Suhrob' });
  assert.match(msgs[0].text, /Xayrli tong, Suhrob/);
  assert.ok(!JSON.stringify(s.state).includes('Suhrob'), 'ism holatda saqlanmasligi kerak');
  assert.match(persona.hello(Date.UTC(2026, 11, 22, 14, 0)), /Xayrli kech/); // 19:00
});

test("qaytib kelganda kutib oladi va kunlik seriyani sanaydi", () => {
  const s = session(2);
  toRound(s);
  s.ctx.now = T0 + 24 * 3600e3; // ertasi kuni
  const msgs = s.send({ type: 'command', name: 'natija' });
  assert.match(msgs[0].text, /Yana kelganingizdan xursandman/);
  assert.match(msgs[0].text, /2 kun ketma-ket/);
  s.ctx.now = T0 + 4 * 24 * 3600e3;
  const later = s.send({ type: 'command', name: 'natija' });
  assert.match(later[0].text, /sog'indim/);
  assert.equal(s.state.days, 1, 'seriya uzildi');
});

test('ketma-ket qiyinchilikda dalda beradi, ketma-ket yutuqda quvonadi', () => {
  const s = upgrade({});
  assert.equal(persona.streakReaction(s, false), null);
  assert.match(persona.streakReaction(s, false), /taslim|birga/);
  persona.streakReaction(s, true);
  persona.streakReaction(s, true);
  assert.match(persona.streakReaction(s, true), /Uchta misolni ketma-ket/);
});

test('eski (1-versiya) holat xatosiz yangilanadi', () => {
  const old = {
    v: 1, role: 'student', xp: 40, level: 1, roundNo: 7, step: 'done', round: null, tries: 0,
    stats: { rounds: 3, spotted: 2, missed: 1, falseAlarm: 0, confirmed: 1, fixedFirst: 2, fixedLater: 0, why: { deep: 1, rule: 1, bad: 0 }, own: { add_both: 1 } },
  };
  const r = handle(old, { type: 'button', data: '7:done:next', now: T0 }, rngFrom(1));
  assert.equal(r.state.v, 3);
  assert.equal(r.state.lesson, DEFAULT_LESSON, "eski yutuqlar kasrlar darsiga o'tadi");
  assert.equal(pr(r.state).xp, 40);
  assert.equal(pr(r.state).stats.rounds, 3);
  assert.equal(pr(r.state).stats.own.add_both, 1);
  assert.equal(r.state.step, 'judge');
  assert.equal(pr(r.state).adapt.level, 1);
  assert.equal(r.state.xp, undefined, "ildizda eski maydonlar qolmaydi");
});
