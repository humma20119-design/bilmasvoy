// Farqni top: kuzatuv kamerasining ikki surati — kecha va bugun. Bugungi suratda nimalar o'zgargan?
// Qiyin darajada narsalar bir-biriga juda o'xshash narsaga almashadi (🍎 → 🍏, 🔑 → 🗝️).

// O'xshash juftlar — qiyin farqlar uchun.
const TWINS = [
  ['🍎', '🍏'], ['🔑', '🗝️'], ['📕', '📗'], ['☕', '🍵'], ['🕐', '🕑'], ['🧦', '🧤'], ['🔵', '🟣'], ['📘', '📙'],
  ['🌷', '🌹'], ['🥛', '🧃'], ['💍', '📿'], ['🔦', '🕯️'], ['🍋', '🍊'], ['🎩', '🧢'], ['✏️', '🖊️'], ['🧸', '🐻'],
];
// Turli narsalar — oson farqlar uchun.
const THINGS = ['📦', '🎒', '💼', '🧳', '📷', '📻', '⏰', '🖼️', '🪴', '🕰️', '🎻', '🧭', '🔒', '📜', '🪑', '🧺', '🏺', '🎁', '💡', '🪞', '🧹', '🪣', '📯', '🎲'];

export function generate(rng, d) {
  const rows = d <= 1 ? 4 : d <= 3 ? 5 : 6;
  const cols = d <= 2 ? 4 : 5;
  const k = d <= 1 ? 3 : d <= 2 ? 4 : d <= 3 ? 4 : d <= 4 ? 5 : 6;
  const size = rows * cols;
  const pool = [...THINGS, ...TWINS.flat()];
  const before = Array.from({ length: size }, (_, i) => (rng.chance(0.18) && i % 3 !== 0 ? '' : rng.pick(pool)));
  const after = [...before];
  const cells = rng.sample([...Array(size).keys()], k);
  const subtle = d >= 3 ? Math.min(k, d - 1) : 0; // nechta farq "nozik" bo'ladi
  cells.forEach((c, i) => {
    if (i < subtle) {
      const t = rng.pick(TWINS);
      before[c] = t[0];
      after[c] = t[1];
      if (rng.chance(0.5)) [before[c], after[c]] = [after[c], before[c]];
    } else if (before[c] && rng.chance(0.35)) after[c] = '';
    else {
      let x = rng.pick(THINGS);
      while (x === before[c]) x = rng.pick(THINGS);
      if (!before[c]) before[c] = '';
      after[c] = x;
    }
  });
  return {
    type: 'diff',
    d,
    rows,
    cols,
    before,
    after,
    k,
    answer: [...cells].sort((a, b) => a - b),
    intro: `Kuzatuv kamerasi bir xonani kecha va bugun suratga olgan. Bugungi suratda <b>${k} ta</b> narsa o'zgargan: biri almashgan, biri yo'qolgan yoki paydo bo'lgan. Bugungi suratda o'zgargan kataklarni bosing.`,
    hints: [
      'Suratlarni qatorma-qator solishtiring: avval yuqori qator, keyin keyingisi.',
      d >= 3 ? "Ba'zi narsalar juda o'xshash narsaga almashgan: rangiga va shakliga diqqat qiling." : `Bitta farq ${Math.floor(cells[0] / cols) + 1}-qatorda.`,
      `O'zgargan kataklar: ${[...cells].sort((a, b) => a - b).map((c) => `${Math.floor(c / cols) + 1}-qator ${(c % cols) + 1}-ustun`).join(', ')}.`,
    ],
  };
}

export function check(p, input) {
  const a = [...input].map(Number).sort((x, y) => x - y);
  return a.length === p.answer.length && a.every((x, i) => x === p.answer[i]);
}
