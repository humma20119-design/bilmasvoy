// Matnlar korpusi: barcha darslarda tasodifiy o'yinlar o'ynab, ilova/bot ko'rsatishi mumkin bo'lgan
// barcha matnlarni (raqamlar "#" bilan almashtirilgan holda) to'playdi. node tools/corpus.mjs [o'yinlar]
import { handle, newState } from '../src/engine.js';
import { decorate } from '../src/decorate.js';
import { LESSONS, getLesson } from '../src/lessons/index.js';

function rnd(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const games = Number(process.argv[2] || 40);
const seen = new Map();
const add = (kind, lesson, text) => {
  const key = text.replace(/\d+/g, '#').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+⁄[₀₁₂₃₄₅₆₇₈₉]+/g, '#⁄#');
  if (!seen.has(key)) seen.set(key, { kind, lesson, text, n: 0 });
  seen.get(key).n++;
};
for (const id of Object.keys(LESSONS)) {
  const L = getLesson(id);
  for (let g = 0; g < games; g++) {
    const rng = rnd(g * 31 + id.length * 7 + 1);
    const pick = rnd(g * 7919 + 3);
    let state = newState();
    let last = [];
    const send = (ev) => {
      const r = handle(state, { firstName: 'Ali', now: 1e12 + g * 1e7, ...ev }, rng);
      state = r.state;
      last = decorate(r.messages, state);
      for (const m of last) {
        add('msg', id, m.text);
        for (const b of (m.buttons || []).flat()) add('btn', id, b.text);
      }
    };
    send({ type: 'command', name: 'dars', lesson: id });
    for (let i = 0; i < 160; i++) {
      if (state.step === 'explain') {
        const s = L.why?.samples || {};
        const pool = [...(s.deep || []), ...(s.partial || []), ...(s.rule || []), ...(s.wrong || []), ...(s.unknown || []), 'chunki', 'xxxx'];
        send({ type: 'text', text: pool[Math.floor(pick() * pool.length)] });
      } else if (state.step === 'fix') {
        const good = L.answer.format(L.correct(state.round));
        const r = pick();
        const text = r < 0.55 ? good : r < 0.7 ? 'salom' : r < 0.8 ? '0/0' : r < 0.9 ? '7/3' : '12';
        send({ type: 'text', text });
      } else {
        const wb = [...last].reverse().find((m) => m.buttons);
        if (!wb) break;
        const all = wb.buttons.flat().filter((b) => !/:(home|topics|teacher)$/.test(b.data));
        if (!all.length) break;
        send({ type: 'button', data: all[Math.floor(pick() * all.length)].data });
      }
      if (i % 37 === 36) send({ type: 'command', name: 'natija' });
    }
  }
}
const out = [...seen.values()].sort((a, b) => (a.kind + a.text).localeCompare(b.kind + b.text));
console.log(JSON.stringify(out, null, 1));
console.error('unique texts:', out.length);
