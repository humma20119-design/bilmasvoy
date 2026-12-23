// Kod qatori: o'g'ri seyf kodlarini qandaydir qoida bilan yozib qoldirgan. Keyingi sonni toping.

const RULES = {
  // d1
  add: (rng) => {
    const a = rng.int(1, 20);
    const k = rng.int(2, 9);
    return { terms: [0, 1, 2, 3, 4, 5].map((i) => a + i * k), rule: `har safar ${k} qo'shiladi` };
  },
  sub: (rng) => {
    const k = rng.int(2, 8);
    const a = rng.int(6 * k, 6 * k + 30);
    return { terms: [0, 1, 2, 3, 4, 5].map((i) => a - i * k), rule: `har safar ${k} ayiriladi` };
  },
  // d2
  mul: (rng) => {
    const a = rng.int(1, 5);
    const k = rng.int(2, 3);
    return { terms: [0, 1, 2, 3, 4, 5].map((i) => a * k ** i), rule: `har safar ${k} ga ko'paytiriladi` };
  },
  alt: (rng) => {
    const p = rng.int(3, 9);
    const q = rng.int(1, p - 1);
    const out = [rng.int(1, 10)];
    for (let i = 1; i < 7; i++) out.push(out.at(-1) + (i % 2 ? p : -q));
    return { terms: out.slice(0, 6), rule: `navbat bilan ${p} qo'shiladi va ${q} ayiriladi`, next: out[6] };
  },
  // d3
  grow: (rng) => {
    const a = rng.int(1, 10);
    const s = rng.int(1, 3);
    const out = [a];
    for (let i = 0; i < 6; i++) out.push(out.at(-1) + s + i);
    return { terms: out.slice(0, 6), rule: `qo'shiladigan son har safar 1 taga oshadi (${s}, ${s + 1}, ${s + 2}, …)`, next: out[6] };
  },
  squares: (rng) => {
    const s = rng.int(1, 4);
    const out = [0, 1, 2, 3, 4, 5, 6].map((i) => (s + i) ** 2);
    return { terms: out.slice(0, 6), rule: `ketma-ket sonlarning kvadratlari: ${s}×${s}, ${s + 1}×${s + 1}, …`, next: out[6] };
  },
  // d4
  fib: (rng) => {
    const out = [rng.int(1, 4), rng.int(2, 6)];
    while (out.length < 7) out.push(out.at(-1) + out.at(-2));
    return { terms: out.slice(0, 6), rule: 'har bir son oldingi ikkitasining yig\'indisi', next: out[6] };
  },
  interleave: (rng) => {
    const a = rng.int(1, 9);
    const k = rng.int(2, 5);
    const b = rng.int(20, 40);
    const m = rng.int(1, 4);
    const out = [];
    for (let i = 0; i < 7; i++) out.push(i % 2 === 0 ? a + (i / 2) * k : b - ((i - 1) / 2) * m);
    return { terms: out.slice(0, 6), rule: `ikki qator aralashgan: toq o'rinlarda ${k} qo'shiladi, juft o'rinlarda ${m} ayiriladi`, next: out[6] };
  },
  // d5
  double1: (rng) => {
    const out = [rng.int(1, 4)];
    const add = rng.pick([1, -1, 2]);
    while (out.length < 7) out.push(out.at(-1) * 2 + add);
    return { terms: out.slice(0, 6), rule: `har bir son ikki baravar qilinib, ${add > 0 ? `${add} qo'shiladi` : `${-add} ayiriladi`}`, next: out[6] };
  },
  diffs2: (rng) => {
    const out = [rng.int(1, 6)];
    let step = rng.int(1, 3);
    while (out.length < 7) {
      out.push(out.at(-1) + step);
      step *= 2;
    }
    return { terms: out.slice(0, 6), rule: "qo'shiladigan son har safar ikki baravar oshadi", next: out[6] };
  },
  tri: (rng) => {
    const out = [1, 1, 2];
    const start = rng.int(0, 1);
    while (out.length < 10) out.push(out.at(-1) + out.at(-2) + out.at(-3));
    const t = out.slice(start + 2, start + 9);
    return { terms: t.slice(0, 6), rule: "har bir son oldingi uchtasining yig'indisi", next: t[6] };
  },
};

const BY_LEVEL = {
  1: ['add', 'sub'],
  2: ['mul', 'alt', 'add'],
  3: ['grow', 'squares', 'alt'],
  4: ['fib', 'interleave', 'grow'],
  5: ['double1', 'diffs2', 'tri', 'interleave'],
};

export function generate(rng, d) {
  const kind = rng.pick(BY_LEVEL[Math.max(1, Math.min(5, d))]);
  const r = RULES[kind](rng);
  const next = r.next ?? (kind === 'add' || kind === 'sub' ? r.terms[5] + (r.terms[1] - r.terms[0]) : r.terms[5] * (r.terms[1] / r.terms[0]));
  return {
    type: 'sequence',
    d,
    kind,
    terms: r.terms,
    answer: next,
    rule: r.rule,
    intro: "O'g'ri seyf kodlarini qog'ozga qandaydir qoida bilan ketma-ket yozib qo'yibdi. Oxirgi kod o'chib ketgan. Qoidani toping va keyingi sonni yozing.",
    hints: [
      "Qo'shni sonlar orasidagi farqni yozib chiqing — ko'pincha qoida o'shanda ko'rinadi.",
      `Qoida: ${r.rule}.`,
      `Keyingi son — ${next}.`,
    ],
  };
}

export function check(p, input) {
  return Number(input) === p.answer;
}
