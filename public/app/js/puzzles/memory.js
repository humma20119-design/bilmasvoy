// Guvoh xotirasi: voqea joyidagi stolni bir necha soniya ko'rasiz, keyin u yopiladi va savollar beriladi.
// Qiyin darajada narsalar ko'proq, vaqt kamroq va savollar ikkita.

const ITEMS = [
  { icon: '🔑', name: 'kalit' }, { icon: '🕶️', name: "qora ko'zoynak" }, { icon: '📱', name: 'telefon' }, { icon: '💍', name: 'uzuk' },
  { icon: '🧤', name: "qo'lqop" }, { icon: '📕', name: 'kitob' }, { icon: '☕', name: 'piyola' }, { icon: '🕯️', name: 'sham' },
  { icon: '🔦', name: 'fonar' }, { icon: '✉️', name: 'xat' }, { icon: '🪙', name: 'tanga' }, { icon: '⌚', name: "qo'l soati" },
  { icon: '🧭', name: 'kompas' }, { icon: '🎫', name: 'chipta' }, { icon: '🖊️', name: 'ruchka' }, { icon: '🔍', name: 'lupa' },
  { icon: '🧣', name: 'sharf' }, { icon: '💊', name: 'dori' }, { icon: '🍎', name: 'olma' }, { icon: '📷', name: 'fotoapparat' },
];

export function generate(rng, d) {
  const m = d <= 1 ? 5 : d <= 2 ? 6 : d <= 3 ? 7 : d <= 4 ? 8 : 9;
  const seconds = d <= 2 ? 9 : d <= 4 ? 8 : 7;
  const chosen = rng.sample(ITEMS, m + 3);
  const shown = chosen.slice(0, m);
  const absent = chosen.slice(m);
  // Ba'zi narsalar bir nechta bo'ladi (sanash savoli uchun).
  const counts = shown.map(() => 1);
  if (d >= 3) {
    const extra = rng.sample([...shown.keys()], 2);
    counts[extra[0]] = rng.int(2, 3);
    counts[extra[1]] = rng.int(2, 4);
  }
  const table = rng.shuffle(shown.flatMap((it, i) => Array.from({ length: counts[i] }, () => it.icon)));
  const questions = [];
  // 1-savol: qaysi narsa stolda yo'q edi?
  const missing = absent[0];
  const opts1 = rng.shuffle([missing, ...rng.sample(shown, 3)]);
  questions.push({ text: 'Qaysi narsa stolda <b>yo\'q</b> edi?', options: opts1.map((x) => `${x.icon} ${x.name}`), answer: opts1.indexOf(missing) });
  if (d >= 3) {
    // 2-savol: nechta?
    const idx = counts.findIndex((c) => c > 1);
    const right = counts[idx];
    const opts2 = rng.shuffle([...new Set([right, right + 1, right - 1 || 4, right + 2])].slice(0, 4));
    questions.push({ text: `Stolda nechta ${shown[idx].icon} ${shown[idx].name} bor edi?`, options: opts2.map((x) => `${x} ta`), answer: opts2.indexOf(right) });
  } else if (d >= 2) {
    // 2-savol: qaysi narsa bor edi?
    const present = rng.pick(shown);
    const opts2 = rng.shuffle([present, ...absent.slice(1, 3), rng.pick(ITEMS.filter((x) => !chosen.includes(x)))]);
    questions.push({ text: 'Qaysi narsa stolda <b>bor</b> edi?', options: opts2.map((x) => `${x.icon} ${x.name}`), answer: opts2.indexOf(present) });
  }
  return {
    type: 'memory',
    d,
    table,
    seconds,
    questions,
    answer: questions.map((q) => q.answer),
    intro: `Guvoh voqea joyidagi stolni bir lahza ko'rgan. Siz ham ${seconds} soniya qarab, eslab qoling — keyin stol yopiladi va savollar beriladi.`,
    hints: [
      "Narsalarni ovoz chiqarib sanang: «kalit, telefon, piyola…» — shunda yaxshiroq eslab qolasiz.",
      `Stolda ${table.length} ta narsa bor edi.`,
      `Javob: ${questions.map((q) => q.options[q.answer]).join('; ')}.`,
    ],
  };
}

export function check(p, input) {
  return input.length === p.answer.length && input.every((x, i) => Number(x) === p.answer[i]);
}
