// Izdan borish: shahar xaritasi va qochoqning yo'li. Yo'lni boshidan oxirigacha bosib, yashirin joyni toping.

export const LANDMARKS = [
  { icon: '⛲', name: 'favvora' },
  { icon: '🌳', name: "bog'" },
  { icon: '🏪', name: "do'kon" },
  { icon: '🚏', name: 'bekat' },
  { icon: '🏫', name: 'maktab' },
  { icon: '🏥', name: 'shifoxona' },
  { icon: '🍞', name: 'novvoyxona' },
  { icon: '☕', name: 'choyxona' },
  { icon: '📮', name: 'pochta' },
  { icon: '🏛️', name: 'muzey' },
  { icon: '🎡', name: "charxpalak" },
];

// Yo'nalishlar: 0 — shimol (yuqoriga), 1 — sharq (o'ngga), 2 — janub (pastga), 3 — g'arb (chapga).
const DIRS = [
  { dr: -1, dc: 0, abs: 'shimolga' },
  { dr: 0, dc: 1, abs: 'sharqqa' },
  { dr: 1, dc: 0, abs: 'janubga' },
  { dr: 0, dc: -1, abs: "g'arbga" },
];
const FROM = ['shimolga qarab', 'sharqqa qarab', 'janubga qarab', "g'arbga qarab"];

export function generate(rng, d, ctx = {}) {
  const size = d <= 2 ? 5 : d === 3 ? 6 : 7;
  const relative = d >= 3;
  const nMoves = d <= 1 ? 2 : d <= 2 ? 3 : d <= 3 ? 4 : 5;
  for (let attempt = 0; attempt < 500; attempt++) {
    const cells = rng.shuffle([...Array(size * size).keys()]);
    const marks = rng.sample(LANDMARKS, Math.min(LANDMARKS.length, size + 2)).map((m, i) => ({ ...m, r: Math.floor(cells[i] / size), c: cells[i] % size }));
    const start = marks[0];
    let r = start.r;
    let c = start.c;
    let facing = rng.int(0, 3);
    const moves = [];
    const visited = new Set([`${r},${c}`]);
    let ok = true;
    for (let i = 0; i < nMoves && ok; i++) {
      let turn = 0;
      let dir;
      if (relative) {
        if (i > 0) turn = rng.pick([1, 3]);
        dir = (facing + turn) % 4;
      } else {
        const prev = moves.at(-1)?.dir;
        dir = rng.pick([0, 1, 2, 3].filter((x) => prev === undefined || (x !== prev && x !== (prev + 2) % 4)));
      }
      const len = rng.int(1, d <= 1 ? 2 : 3);
      for (let s = 0; s < len; s++) {
        r += DIRS[dir].dr;
        c += DIRS[dir].dc;
        if (r < 0 || c < 0 || r >= size || c >= size || visited.has(`${r},${c}`)) {
          ok = false;
          break;
        }
        visited.add(`${r},${c}`);
      }
      moves.push({ dir, len, turn });
      facing = dir;
    }
    if (!ok) continue;
    const endMark = marks.find((m) => m.r === r && m.c === c);
    const steps = moves.map((m, i) => {
      const n = `${m.len} kvartal`;
      if (!relative) return `${n} ${DIRS[m.dir].abs} yurdi.`;
      if (i === 0) return `${start.name.charAt(0).toUpperCase() + start.name.slice(1)} oldidan ${FROM[m.dir]} ${n} to'g'ri yugurdi.`;
      return `${m.turn === 1 ? "O'ngga" : 'Chapga'} burilib, ${n} yurdi.`;
    });
    if (!relative) steps.unshift(`Qochoq ${start.name} oldidan chiqdi.`);
    return {
      type: 'map',
      d,
      size,
      marks,
      start: { r: start.r, c: start.c, name: start.name },
      steps,
      relative,
      answer: [r, c],
      endName: endMark?.name || null,
      intro: relative
        ? "Guvohlar qochoqning yo'lini aytib berdi, lekin «o'ngga», «chapga» deb — qochoqning o'zi qayoqqa qarab turganiga qarab. Yo'lni xaritada kuzating va u to'xtagan katakni bosing."
        : "Guvohlar qochoqning yo'lini aytib berdi. Xaritaning yuqorisi — shimol. Yo'lni kuzating va u to'xtagan katakni bosing.",
      hints: [
        relative ? "O'zingizni qochoqning o'rniga qo'ying: o'ngga burilish — uning o'ng qo'li tomonga." : 'Shimol — yuqoriga, janub — pastga, sharq — o\'ngga, g\'arb — chapga.',
        `Qochoq ${start.name} yonidan chiqdi — o'sha katakdan sanashni boshlang.`,
        `Yashirin joy: yuqoridan ${r + 1}-qator, chapdan ${c + 1}-ustun.`,
      ],
    };
  }
  throw new Error("map: yo'l topilmadi");
}

export function check(p, input) {
  return Number(input[0]) === p.answer[0] && Number(input[1]) === p.answer[1];
}
