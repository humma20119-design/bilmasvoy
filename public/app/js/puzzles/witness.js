// Guvohlar: har biri bitta gap aytadi. Qoida: ulardan aniq T tasi rost gapiryapti.
// O'yinchi kim rost gapirayotganini topadi. Yechim har doim yagona (to'liq tekshiriladi).

/** Gap turlari: a — guvohlar haqiqati (true — rostgo'y). */
const KINDS = {
  liar: { arity: 1, text: (n) => `${n[0]} yolg'on gapiryapti.`, value: (a, x) => !a[x[0]] },
  truth: { arity: 1, text: (n) => `${n[0]} rost gapiryapti.`, value: (a, x) => a[x[0]] },
  bothLie: { arity: 2, text: (n) => `${n[0]} ham, ${n[1]} ham yolg'onchi.`, value: (a, x) => !a[x[0]] && !a[x[1]] },
  oneOf: { arity: 2, text: (n) => `${n[0]} va ${n[1]} dan faqat bittasi rost gapiryapti.`, value: (a, x) => a[x[0]] !== a[x[1]] },
  same: { arity: 2, text: (n) => `${n[0]} bilan ${n[1]} ikkalasi bir xil: yo ikkalasi rost, yo ikkalasi yolg'on.`, value: (a, x) => a[x[0]] === a[x[1]] },
  meAnd: { arity: 1, self: true, text: (n) => `Men ham, ${n[0]} ham rost gapiryapmiz.`, value: (a, x, i) => a[i] && a[x[0]] },
};

function assignments(n, t) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) {
    const a = Array.from({ length: n }, (_, i) => Boolean(m & (1 << i)));
    if (a.filter(Boolean).length === t) out.push(a);
  }
  return out;
}

function consistent(stmts, a) {
  return stmts.every((s, i) => KINDS[s.kind].value(a, s.args, i) === a[i]);
}

/**
 * ctx: { names: [guvohlar ismlari], clue }
 */
export function generate(rng, d, ctx) {
  const n = d <= 2 ? 3 : d === 3 ? 4 : 5;
  const t = d >= 4 && rng.chance(0.5) ? 2 : 1;
  const kinds = d <= 1 ? ['liar', 'truth'] : d <= 2 ? ['liar', 'truth', 'bothLie'] : ['liar', 'truth', 'bothLie', 'oneOf', 'same', 'meAnd'];
  const all = assignments(n, t);
  for (let attempt = 0; attempt < 4000; attempt++) {
    const a = rng.pick(all);
    const stmts = [];
    for (let i = 0; i < n; i++) {
      let s = null;
      for (let tries = 0; tries < 60 && !s; tries++) {
        const kind = rng.pick(kinds);
        const others = rng.shuffle([...Array(n).keys()].filter((j) => j !== i));
        const args = others.slice(0, KINDS[kind].arity);
        if (KINDS[kind].value(a, args, i) === a[i]) s = { kind, args };
      }
      if (!s) break;
      stmts.push(s);
    }
    if (stmts.length < n) continue;
    const sols = all.filter((x) => consistent(stmts, x));
    if (sols.length !== 1) continue;
    const names = ctx.names.slice(0, n);
    const truthful = a.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    return {
      type: 'witness',
      d,
      t,
      names,
      statements: stmts.map((s) => KINDS[s.kind].text(s.args.map((j) => names[j]))),
      raw: stmts,
      answer: truthful,
      intro:
        t === 1
          ? `${n} nafar guvoh bor. Ulardan <b>faqat bittasi</b> rost gapiryapti, qolganlari yolg'onchi. Kim rostgo'y?`
          : `${n} nafar guvoh bor. Ulardan <b>aniq ikkitasi</b> rost gapiryapti. Ikkalasini ham toping.`,
      hints: [
        'Har bir guvohni navbat bilan «rostgo\'y» deb faraz qiling va qolgan gaplar shunga mos kelishini tekshiring.',
        `${names[pickWrong(truthful, n, rng)]} rost gapira olmaydi — u rostgo'y bo'lsa, rostgo'ylar soni ${t} ta bo'lmay qoladi.`,
        `Rostgo'y: ${truthful.map((i) => names[i]).join(' va ')}.`,
      ],
    };
  }
  throw new Error('witness: yechimi yagona jumboq topilmadi');
}

function pickWrong(truthful, n, rng) {
  const wrong = [...Array(n).keys()].filter((i) => !truthful.includes(i));
  return rng.pick(wrong);
}

/** input — tanlangan guvohlar indekslari. */
export function check(p, input) {
  const a = [...input].map(Number).sort();
  return a.length === p.answer.length && a.every((x, i) => x === p.answer[i]);
}

/** Test uchun: gaplar to'plamining yechimlari soni. */
export function countSolutions(p) {
  return assignments(p.names.length, p.t).filter((a) => consistent(p.raw, a)).length;
}
