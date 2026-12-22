// Telegram'siz sinash: node tools/simulate.js [seed] [qadamlar]
// Tasodifiy "o'quvchi" tugmalarni bosadi va javob yozadi, suhbat ekranga chiqadi.

import { handle, currentProgress } from '../src/engine.js';
import { getLesson } from '../src/lessons/index.js';
import { format, stack } from '../src/fraction.js';

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const seed = Number(process.argv[2] || 1);
const steps = Number(process.argv[3] || 30);
const rng = mulberry32(seed);
const student = mulberry32(seed * 7919);

let state = null;
let last = [];
const show = (msgs) => {
  for (const m of msgs) {
    if (m.image) console.log('🖼  ' + stack(m.image.map((t) => (t.frac ? t.frac : t.op ? t.op : '?'))).replace(/<\/?pre>/g, '').split('\n').join('\n   '));
    console.log('🤖 ' + m.text.replace(/<\/?b>/g, '').split('\n').join('\n   '));
    if (m.buttons) console.log('   ' + m.buttons.map((row) => row.map((b) => `[${b.text}]`).join(' ')).join(' '));
  }
};
const send = (event) => {
  const r = handle(state, { firstName: 'Ali', ...event }, rng);
  state = r.state;
  last = r.messages;
  show(r.messages);
};

send({ type: 'command', name: 'start', firstName: 'Ali' });
for (let i = 0; i < steps; i++) {
  const withButtons = [...last].reverse().find((m) => m.buttons);
  if (state.step === 'explain') {
    const answer = ["chunki bo'laklar kattaligi o'zgarmaydi", 'qoida shunaqa', 'bilmayman', "pitsa bo'laklari qo'shiladi"][Math.floor(student() * 4)];
    console.log(`\n👦 ${answer}`);
    send({ type: 'text', text: answer });
  } else if (state.step === 'fix') {
    const p = state.round;
    const good = getLesson(state.lesson).correct(p);
    const answer = student() < 0.6 ? format(good) : `${p.a + p.b}/${p.n * 2}`;
    console.log(`\n👦 ${answer}`);
    send({ type: 'text', text: answer });
  } else if (withButtons) {
    const all = withButtons.buttons.flat();
    const b = all[Math.floor(student() * all.length)];
    console.log(`\n👦 [${b.text}]`);
    send({ type: 'button', data: b.data });
  } else break;
}
const pr = currentProgress(state);
console.log('\n--- holat:', JSON.stringify({ lesson: state.lesson, xp: pr?.xp, level: pr?.level, stats: pr?.stats }));
