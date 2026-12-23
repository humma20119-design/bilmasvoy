// Tarozi: dalil qutilarining og'irligi. Tarozilar muvozanatda — ulardan noma'lum og'irlikni toping.
// Har bir tarozi: chap pallada narsalar, o'ng pallada narsalar yoki kilogramm toshi.

const OBJ = [
  { icon: '📦', name: 'quti' }, { icon: '🎒', name: 'sumka' }, { icon: '🧳', name: 'chamadon' }, { icon: '💼', name: 'portfel' },
  { icon: '🏺', name: "ko'za" }, { icon: '🧺', name: 'savat' }, { icon: '🎁', name: "sovg'a" }, { icon: '🪣', name: 'chelak' },
];

/** Tarozi: { left: [{o, n}], right: [{o, n}] yoki kg } — o — narsa indeksi, n — soni. */
function weigh(side, w) {
  return side.reduce((s, x) => s + (x.kg ?? w[x.o] * x.n), 0);
}

export function generate(rng, d) {
  const objs = rng.sample(OBJ, 3);
  let w;
  let scales;
  let ask;
  for (let attempt = 0; attempt < 200; attempt++) {
    if (d <= 1) {
      // A + A = B, B = kg → A?
      const a = rng.int(2, 9);
      const k = rng.int(2, 3);
      w = [a, a * k];
      scales = [
        { left: [{ o: 0, n: k }], right: [{ o: 1, n: 1 }] },
        { left: [{ o: 1, n: 1 }], right: [{ kg: a * k }] },
      ];
      ask = 0;
    } else if (d === 2) {
      // kA = B, A + B = kg → B?
      const a = rng.int(2, 8);
      const k = rng.int(2, 4);
      w = [a, a * k];
      scales = [
        { left: [{ o: 0, n: k }], right: [{ o: 1, n: 1 }] },
        { left: [{ o: 0, n: 1 }, { o: 1, n: 1 }], right: [{ kg: a + a * k }] },
      ];
      ask = 1;
    } else if (d === 3) {
      // 2A = B, B + A = C, C + A = kg → A?
      const a = rng.int(2, 7);
      w = [a, 2 * a, 3 * a];
      scales = [
        { left: [{ o: 0, n: 2 }], right: [{ o: 1, n: 1 }] },
        { left: [{ o: 1, n: 1 }, { o: 0, n: 1 }], right: [{ o: 2, n: 1 }] },
        { left: [{ o: 2, n: 1 }, { o: 0, n: 1 }], right: [{ kg: 4 * a }] },
      ];
      ask = rng.int(0, 2);
    } else if (d === 4) {
      // A+B, B+C, A+C ma'lum → bittasi?
      w = [rng.int(2, 12), rng.int(2, 12), rng.int(2, 12)];
      if (new Set(w).size < 3) continue;
      scales = [
        { left: [{ o: 0, n: 1 }, { o: 1, n: 1 }], right: [{ kg: w[0] + w[1] }] },
        { left: [{ o: 1, n: 1 }, { o: 2, n: 1 }], right: [{ kg: w[1] + w[2] }] },
        { left: [{ o: 0, n: 1 }, { o: 2, n: 1 }], right: [{ kg: w[0] + w[2] }] },
      ];
      ask = rng.int(0, 2);
    } else {
      // 2A + B = x, A + 2B = y, C = A + B + kg → C?
      w = [rng.int(2, 9), rng.int(2, 9), 0];
      if (w[0] === w[1]) continue;
      const extra = rng.int(1, 5);
      w[2] = w[0] + w[1] + extra;
      scales = [
        { left: [{ o: 0, n: 2 }, { o: 1, n: 1 }], right: [{ kg: 2 * w[0] + w[1] }] },
        { left: [{ o: 0, n: 1 }, { o: 1, n: 2 }], right: [{ kg: w[0] + 2 * w[1] }] },
        { left: [{ o: 2, n: 1 }], right: [{ o: 0, n: 1 }, { o: 1, n: 1 }, { kg: extra }] },
      ];
      ask = 2;
    }
    break;
  }
  if (!scales.every((s) => weigh(s.left, w) === weigh(s.right, w))) throw new Error('scale: tarozi muvozanatda emas');
  const items = objs.map((o) => ({ ...o }));
  const describeSide = (side) =>
    side.map((x) => (x.kg != null ? `${x.kg} kg` : `${x.n > 1 ? `${x.n} ta ` : ''}${items[x.o].name}`)).join(' + ');
  return {
    type: 'scale',
    d,
    items,
    scales,
    ask,
    answer: w[ask],
    lines: scales.map((s) => `${describeSide(s.left)} = ${describeSide(s.right)}`),
    intro: `Dalillar xonasida qutilar tortib ko'rildi. Hamma tarozilar muvozanatda turibdi. <b>Bitta ${items[ask].name}</b> necha kilogramm?`,
    hints: [
      d <= 2 ? "Kilogramm toshi turgan tarozidan boshlang." : "Bir tarozidagi narsani boshqasiga almashtirib ko'ring: teng narsalarni teng narsa bilan almashtirish mumkin.",
      d >= 4 ? 'Uchala tarozining kilogrammlarini qo\'shing: bu har bir narsaning ikki baravari.' : `Eng yengil narsa — ${Math.min(...w.filter(Boolean))} kg.`,
      `${items[ask].name} — ${w[ask]} kg.`,
    ],
  };
}

export function check(p, input) {
  return Number(input) === p.answer;
}
