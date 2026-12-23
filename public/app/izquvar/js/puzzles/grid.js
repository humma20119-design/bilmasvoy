// Alibi jadvali: n kishi va n joy. Har kim bitta joyda bo'lgan. Dalillardan jadvalni to'ldiring.
import { permutations } from '../rng.js';
import { PLACE_IN, capital } from '../content.js';

const IN = (x) => PLACE_IN[x] || `${x}da`;

const CLUES = {
  is: { text: (P, X) => `${P[0]} ${IN(X[0])} edi.`, ok: (s, c) => s[c.p[0]] === c.x[0] },
  not: { text: (P, X) => `${P[0]} ${IN(X[0])} emas edi.`, ok: (s, c) => s[c.p[0]] !== c.x[0] },
  either: { text: (P, X) => `${P[0]} yo ${IN(X[0])}, yo ${IN(X[1])} edi.`, ok: (s, c) => s[c.p[0]] === c.x[0] || s[c.p[0]] === c.x[1] },
  placeNot: {
    text: (P, X) => `${capital(IN(X[0]))}gi odam ${P[0]} ham, ${P[1]} ham emas edi.`,
    ok: (s, c) => s[c.p[0]] !== c.x[0] && s[c.p[1]] !== c.x[0],
  },
  notBoth: {
    text: (P, X) => `${P[0]} ham, ${P[1]} ham ${IN(X[0])} emas, ${IN(X[1])} ham emas edi.`,
    ok: (s, c) => ![c.x[0], c.x[1]].includes(s[c.p[0]]) && ![c.x[0], c.x[1]].includes(s[c.p[1]]),
  },
};

function count(perms, clues, limit = 2) {
  let k = 0;
  for (const s of perms) {
    if (clues.every((c) => CLUES[c.kind].ok(s, c))) {
      k++;
      if (k >= limit) break;
    }
  }
  return k;
}

/** ctx: { names: [kishilar], places: [joylar], crimePlace } */
export function generate(rng, d, ctx) {
  const n = d <= 1 ? 3 : d <= 3 ? 4 : 5;
  const names = ctx.names.slice(0, n);
  const places = ctx.places.slice(0, n);
  const perms = permutations(n);
  const kinds = d <= 1 ? ['is', 'not', 'not', 'either'] : d <= 3 ? ['not', 'not', 'either', 'placeNot'] : ['not', 'either', 'placeNot', 'notBoth', 'notBoth'];
  for (let attempt = 0; attempt < 400; attempt++) {
    const sol = rng.pick(perms); // sol[kishi] = joy indeksi
    const pool = [];
    for (let i = 0; i < 160; i++) {
      const kind = rng.pick(kinds);
      const p = rng.sample([...Array(n).keys()], 2);
      const x = rng.sample([...Array(n).keys()], 2);
      const c = { kind, p, x };
      if (CLUES[kind].ok(sol, c) && !(kind === 'is' && pool.some((q) => q.kind === 'is'))) pool.push(c);
    }
    const clues = [];
    for (const c of pool) {
      clues.push(c);
      if (count(perms, clues) === 1) break;
    }
    if (count(perms, clues) !== 1) continue;
    // Ortiqcha dalillarni olib tashlaymiz — har biri kerakli bo'lsin.
    for (let i = clues.length - 1; i >= 0; i--) {
      const without = clues.filter((_, j) => j !== i);
      if (count(perms, without) === 1) clues.splice(i, 1);
    }
    if (clues.length < n - 1) continue;
    const crime = places.indexOf(ctx.crimePlace) >= 0 ? places.indexOf(ctx.crimePlace) : 0;
    return {
      type: 'grid',
      d,
      names,
      places,
      clues: clues.map((c) => CLUES[c.kind].text(c.p.map((i) => names[i]), c.x.map((i) => places[i]))),
      raw: clues,
      answer: sol,
      crime,
      witness: sol.indexOf(crime),
      intro: `Voqea paytida ${n} kishi ${n} xil joyda edi — har joyda bittadan. Dalillarni o'qing va jadvalni to'ldiring: ✓ — shu yerda edi, ✗ — bu yerda emas.`,
      hints: [
        '«emas» degan har bir gap — jadvaldagi bitta ✗. Avval hammasini belgilang.',
        "Qatorda bitta bo'sh katak qolsa — o'sha ✓. Ustunda ham shunday.",
        `${names[sol.indexOf(crime)]} — ${IN(places[crime])}.`,
      ],
    };
  }
  throw new Error('grid: yechimi yagona jadval topilmadi');
}

/** input: har kishi uchun joy indeksi. */
export function check(p, input) {
  return input.length === p.answer.length && input.every((x, i) => Number(x) === p.answer[i]);
}

export function countSolutions(p) {
  return count(permutations(p.names.length), p.raw, 10);
}
