// Buxoro — ko'zalar bilan suv o'lchash. Mantiq (grafikasiz): holat, harakatlar, eng qisqa yechim (BFS). (SVU)
//
// Idishlar: ko'zalar (hajmi bor), ariq (cheksiz suv: to'ldirish va to'kish), dalalar (faqat qabul qiladi,
// quyilgan suvni qaytarib olib bo'lmaydi). Bitta harakat — bitta quyish.

/** Harakat: { from, to } — indekslar; 'ariq' — ariq. */
export function pour(level, amounts, from, to) {
  const jugs = level.jugs;
  if (from === to) return { ok: false, error: "Bir idishdan o'ziga quyib bo'lmaydi" };
  if (from === 'ariq') {
    if (!level.ariq) return { ok: false, error: "Bu yerda ariq yo'q" };
    const j = jugs[to];
    if (j.field) return { ok: false, error: "Dalaga to'g'ridan-to'g'ri ariqdan suv berilmaydi — o'lchab, ko'za bilan quying" };
    if (amounts[to] === j.cap) return { ok: false, error: `${j.name} allaqachon to'la` };
    const next = [...amounts];
    next[to] = j.cap;
    return { ok: true, amounts: next };
  }
  const a = jugs[from];
  if (a.field) return { ok: false, error: "Daladagi suvni qaytarib olib bo'lmaydi" };
  if (amounts[from] === 0) return { ok: false, error: `${a.name} bo'sh` };
  if (to === 'ariq') {
    if (!level.ariq) return { ok: false, error: "Bu yerda suvni to'kib bo'lmaydi — u qimmatli" };
    const next = [...amounts];
    next[from] = 0;
    return { ok: true, amounts: next };
  }
  const b = jugs[to];
  const room = b.field ? Infinity : b.cap - amounts[to];
  if (room === 0) return { ok: false, error: `${b.name} to'la` };
  const moved = Math.min(amounts[from], room);
  const next = [...amounts];
  next[from] -= moved;
  next[to] += moved;
  return { ok: true, amounts: next };
}

export function isGoal(level, amounts) {
  return level.goal.every((g, i) => g === null || amounts[i] === g);
}

function moves(level) {
  const n = level.jugs.length;
  const out = [];
  if (level.ariq) for (let i = 0; i < n; i++) out.push(['ariq', i], [i, 'ariq']);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) out.push([i, j]);
  return out;
}

/** Eng qisqa yechim: harakatlar ro'yxati [[from, to], …]. Dalaga ortiqcha quyib bo'lmaydi (goal'dan oshsa — chiqib bo'lmas holat). */
export function solve(level, from = level.start) {
  const key = (a) => a.join(',');
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  const all = moves(level);
  while (queue.length) {
    const a = queue.shift();
    if (isGoal(level, a)) {
      const path = [];
      let k = key(a);
      while (prev.get(k)) {
        const p = prev.get(k);
        path.unshift(p.move);
        k = p.from;
      }
      return path;
    }
    for (const [f, t] of all) {
      const r = pour(level, a, f, t);
      if (!r.ok) continue;
      if (level.jugs.some((j, i) => j.field && level.goal[i] !== null && r.amounts[i] > level.goal[i])) continue;
      const k = key(r.amounts);
      if (prev.has(k)) continue;
      prev.set(k, { from: key(a), move: [f, t] });
      queue.push(r.amounts);
    }
  }
  return null;
}

/** Dalaga belgilangandan ko'p suv quyildimi (tuzatib bo'lmaydigan xato). */
export function overflowed(level, amounts) {
  const i = level.jugs.findIndex((j, k) => j.field && level.goal[k] !== null && amounts[k] > level.goal[k]);
  return i >= 0 ? level.jugs[i] : null;
}

// ------------------------------------------------------------------ darajalar

const K = (cap, name) => ({ cap, name: name || `${cap} litrlik ko'za` });
const F = (name) => ({ field: true, name });

export const LEVELS = [
  {
    id: 'b1',
    title: "To'rt litr",
    story: "Choyxonachi aniq 4 litr suv so'radi. Ariq yonida faqat 3 va 5 litrlik ko'zalar bor, ularda o'lchov chizig'i yo'q.",
    ariq: true,
    jugs: [K(3), K(5)],
    start: [0, 0],
    goal: [null, 4],
    goalText: "5 litrlik ko'zada aniq 4 litr bo'lsin",
  },
  {
    id: 'b2',
    title: "Teng bo'lish",
    story: "Ikki aka-uka 8 litr sharbatni teng bo'lishmoqchi. Ariq yo'q — sharbatni to'kib bo'lmaydi. Qo'shimcha idishlar: 5 va 3 litrlik.",
    ariq: false,
    jugs: [K(8), K(5), K(3)],
    start: [8, 0, 0],
    goal: [4, 4, 0],
    goalText: "8 va 5 litrlik ko'zalarda 4 litrdan bo'lsin",
  },
  {
    id: 'b3',
    title: 'Dalaga suv',
    story: "Dehqonning ko'chatiga aniq 7 litr suv kerak — ko'p ham, kam ham emas. Daladagi suvni qaytarib olib bo'lmaydi.",
    ariq: true,
    jugs: [K(4), K(9), F('Dala')],
    start: [0, 0, 0],
    goal: [null, null, 7],
    goalText: 'Dalaga aniq 7 litr quyilsin',
  },
  {
    id: 'b4',
    title: "Uch ko'za",
    story: "Ariq yo'q. 10 litrlik ko'za suvga to'la, 7 va 3 litrlik ko'zalar bo'sh. Suvni ikki mehmonga teng — 5 va 5 litrdan bo'lish kerak.",
    ariq: false,
    jugs: [K(10), K(7), K(3)],
    start: [10, 0, 0],
    goal: [5, 5, 0],
    goalText: "10 va 7 litrlik ko'zalarda 5 litrdan bo'lsin",
  },
  {
    id: 'b5',
    title: 'Bir litr',
    story: "Tabib dori qaynatish uchun aniq 1 litr suv so'radi. Idishlar: 7 va 11 litrlik ko'zalar.",
    ariq: true,
    jugs: [K(7), K(11)],
    start: [0, 0],
    goal: [1, null],
    goalText: "7 litrlik ko'zada aniq 1 litr bo'lsin",
  },
  {
    id: 'b6',
    title: 'Katta qozon',
    story: "To'yga 16 litr sharbat tayyorlandi. Ikki dasturxonga teng — 8 litrdan bo'lish kerak. Yordamchi idishlar: 11 va 5 litrlik. To'kib bo'lmaydi.",
    ariq: false,
    jugs: [K(16, 'Qozon (16 l)'), K(11), K(5)],
    start: [16, 0, 0],
    goal: [8, 8, 0],
    goalText: "Qozonda va 11 litrlik ko'zada 8 litrdan bo'lsin",
  },
  {
    id: 'b7',
    title: 'Ikki payvand',
    story: "Bog'bon ikki nozik payvand o'tqazdi: birinchisiga aniq 2 litr, ikkinchisiga aniq 7 litr suv kerak. Ortig'i ham, kami ham payvandni nobud qiladi. Idishlar: 5 va 9 litrlik ko'zalar.",
    ariq: true,
    boss: true,
    jugs: [K(5), K(9), F('1-payvand'), F('2-payvand')],
    start: [0, 0, 0, 0],
    goal: [null, null, 2, 7],
    goalText: '1-payvandga 2 litr, 2-payvandga 7 litr',
  },
];

/** Eng qisqa yechimlar (testlar BFS bilan tekshiradi). */
export const BEST = { b1: 6, b2: 7, b3: 9, b4: 9, b5: 10, b6: 15, b7: 19 };
