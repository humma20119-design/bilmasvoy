// Naqsh: 3×3 jadvaldagi shakllar qoida bilan joylashgan, bitta katak bo'sh. Qaysi variant to'g'ri keladi?
// Har bir belgi (shakl, soni, rangi, to'ldirilishi) o'z qoidasiga bo'ysunadi:
//   same  — butun jadvalda bir xil;   row — qatorda bir xil, qatorlar har xil;
//   latin — har qatorda har bir qiymat bir martadan;   step — qatorda bittadan oshadi.

export const SHAPES = ['circle', 'square', 'triangle'];
export const COLORS = ['#C2273A', '#2F5DA8', '#2A7F7A'];
const ATTRS = ['shape', 'count', 'color', 'fill'];
const RANGE = { shape: 3, count: 3, color: 3, fill: 2 };

function valueAt(rule, r, c, base, perm) {
  if (rule === 'same') return base;
  if (rule === 'row') return perm[r];
  if (rule === 'latin') return perm[(r + c) % 3];
  return c; // step: 0,1,2 har qatorda
}

export function generate(rng, d) {
  const nVary = d <= 1 ? 1 : d <= 3 ? 2 : 3;
  const varied = rng.sample(['shape', 'count', 'color'], Math.min(3, nVary));
  // Eng qiyin darajada "to'liq/bo'sh" belgisi ham qatorma-qator almashadi.
  if (d >= 5) varied.push('fill');
  const rules = {};
  for (const a of ATTRS) {
    if (!varied.includes(a)) rules[a] = 'same';
    else if (a === 'fill') rules[a] = 'row';
    else rules[a] = a === 'count' ? rng.pick(d <= 2 ? ['step', 'latin'] : ['step', 'latin', 'row']) : rng.pick(d <= 2 ? ['latin', 'row'] : ['latin', 'row', 'latin']);
  }
  const base = Object.fromEntries(ATTRS.map((a) => [a, rng.int(0, RANGE[a] - 1)]));
  const perms = Object.fromEntries(ATTRS.map((a) => [a, rng.shuffle([0, 1, 2])]));
  const cell = (r, c) => Object.fromEntries(ATTRS.map((a) => [a, valueAt(rules[a], r, c, base[a], perms[a]) % RANGE[a]]));
  const grid = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(cell(r, c));
  const answerCell = grid[8];
  // Variantlar: to'g'ri javob va undan bitta belgisi bilan farq qiladiganlar.
  const nOpt = d <= 2 ? 4 : 6;
  const options = [answerCell];
  const key = (x) => ATTRS.map((a) => x[a]).join(',');
  for (let t = 0; t < 200 && options.length < nOpt; t++) {
    const a = rng.pick(d <= 2 ? [...varied, rng.pick(ATTRS)] : ATTRS);
    const v = { ...answerCell, [a]: (answerCell[a] + rng.int(1, RANGE[a] - 1)) % RANGE[a] };
    if (!options.some((o) => key(o) === key(v))) options.push(v);
  }
  const shuffled = rng.shuffle(options);
  const ruleText = {
    same: 'hamma joyda bir xil',
    row: 'har qatorda bir xil, qatorlar har xil',
    latin: 'har qatorda har bir turi bir martadan',
    step: "qatorda chapdan o'ngga bittadan ko'payadi",
  };
  const names = { shape: 'shakl', count: 'soni', color: 'rang', fill: "to'liq yoki bo'sh" };
  const used = ATTRS.filter((a) => rules[a] !== 'same');
  return {
    type: 'matrix',
    d,
    grid: grid.slice(0, 8),
    options: shuffled,
    answer: shuffled.findIndex((o) => key(o) === key(answerCell)),
    intro: "Soya o'z belgilarini qoldirdi: jadvaldagi shakllar qoida bilan joylashgan. Har qatorni chapdan o'ngga o'qing va bo'sh katakka qaysi variant mos kelishini toping.",
    hints: [
      "Har bir belgini alohida tekshiring: avval shaklni, keyin sonini, keyin rangini.",
      `O'zgaradigan belgilar: ${used.map((a) => names[a]).join(', ')}.`,
      used.map((a) => `${names[a]} — ${ruleText[rules[a]]}`).join('; ') + '.',
    ],
  };
}

export function check(p, input) {
  return Number(input) === p.answer;
}
