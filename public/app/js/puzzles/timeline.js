// Voqealar tartibi: voqealar aralash berilgan, dalillar bo'yicha to'g'ri tartibni tiklash kerak.
import { permutations } from '../rng.js';
import { EVENT_SETS } from '../content.js';

// pos[e] — e voqeaning o'rni (0 — birinchi).
const CLUES = {
  before: { text: (E) => `«${E[0]}» — «${E[1]}» dan oldin bo'lgan.`, ok: (pos, c) => pos[c.e[0]] < pos[c.e[1]] },
  after: { text: (E) => `«${E[0]}» — «${E[1]}» dan keyin bo'lgan.`, ok: (pos, c) => pos[c.e[0]] > pos[c.e[1]] },
  first: { text: (E) => `Hammasi «${E[0]}» bilan boshlangan.`, ok: (pos, c) => pos[c.e[0]] === 0 },
  last: { text: (E) => `«${E[0]}» — eng oxirgi voqea.`, ok: (pos, c, n) => pos[c.e[0]] === n - 1 },
  notFirst: { text: (E) => `«${E[0]}» birinchi bo'lmagan.`, ok: (pos, c) => pos[c.e[0]] !== 0 },
  next: { text: (E) => `«${E[0]}» dan keyin darhol «${E[1]}» bo'lgan.`, ok: (pos, c) => pos[c.e[1]] === pos[c.e[0]] + 1 },
  gap: { text: (E) => `«${E[0]}» bilan «${E[1]}» orasida aynan bitta voqea bo'lgan.`, ok: (pos, c) => Math.abs(pos[c.e[0]] - pos[c.e[1]]) === 2 },
};

function posOf(order) {
  const pos = [];
  order.forEach((e, i) => (pos[e] = i));
  return pos;
}

function count(perms, clues, n, limit = 2) {
  let k = 0;
  for (const order of perms) {
    const pos = posOf(order);
    if (clues.every((c) => CLUES[c.kind].ok(pos, c, n))) {
      k++;
      if (k >= limit) break;
    }
  }
  return k;
}

export function generate(rng, d, ctx = {}) {
  const n = d <= 1 ? 4 : d <= 3 ? 5 : 6;
  const set = ctx.events || rng.pick(EVENT_SETS);
  const events = rng.sample(set, n); // events[e] — matn; haqiqiy tartib — rng bilan
  const perms = permutations(n);
  const kinds = d <= 1 ? ['before', 'before', 'first', 'last', 'after'] : d <= 3 ? ['before', 'after', 'next', 'notFirst', 'last'] : ['before', 'after', 'next', 'gap', 'notFirst', 'gap'];
  for (let attempt = 0; attempt < 300; attempt++) {
    const truth = rng.pick(perms);
    const pos = posOf(truth);
    const pool = [];
    for (let i = 0; i < 200; i++) {
      const kind = rng.pick(kinds);
      const e = rng.sample([...Array(n).keys()], 2);
      const c = { kind, e };
      if (CLUES[kind].ok(pos, c, n)) pool.push(c);
    }
    const clues = [];
    for (const c of pool) {
      clues.push(c);
      if (count(perms, clues, n) === 1) break;
    }
    if (count(perms, clues, n) !== 1) continue;
    for (let i = clues.length - 1; i >= 0; i--) {
      const without = clues.filter((_, j) => j !== i);
      if (count(perms, without, n) === 1) clues.splice(i, 1);
    }
    return {
      type: 'timeline',
      d,
      events,
      shown: rng.shuffle([...Array(n).keys()]),
      clues: clues.map((c) => CLUES[c.kind].text(c.e.map((i) => events[i]))),
      raw: clues,
      answer: truth,
      intro: "Voqealar aralashib ketgan. Dalillarni o'qing va voqealarni bo'lgan tartibida bosing: birinchi bo'lganini birinchi.",
      hints: [
        clues.some((c) => c.kind === 'first' || c.kind === 'last')
          ? "Avval «birinchi» yoki «oxirgi» degan dalilni qidiring — u voqeani darhol joyiga qo'yadi."
          : clues.some((c) => c.kind === 'next')
            ? "Avval «darhol» degan dalilni toping: o'sha ikki voqeani yonma-yon juft qilib oling. Keyin juftni o'rinlarga qo'yib, qolgan dalillarni birma-bir tekshiring."
            : "Bitta voqeani tanlab, har bir o'ringa qo'yib ko'ring va dalillarni birma-bir tekshiring: mos kelmagan o'rinlar tushib qoladi.",
        `Birinchi voqea: «${events[truth[0]]}».`,
        `To'g'ri tartib: ${truth.map((e) => `«${events[e]}»`).join(' → ')}.`,
      ],
    };
  }
  throw new Error('timeline: yechimi yagona tartib topilmadi');
}

export function check(p, input) {
  return input.length === p.answer.length && input.every((x, i) => Number(x) === p.answer[i]);
}

export function countSolutions(p) {
  return count(permutations(p.events.length), p.raw, p.events.length, 10);
}
