// Toshkent — zargarning tarozisi: soxta tangani cheklangan tortishda topish. Mantiq, raqib (eng noqulay javob),
// strategiya yechuvchisi. (SVU)
//
// Har bir tanga holati: 'u' — og'ir ham, yengil ham bo'lishi mumkin; 'h' — faqat og'ir bo'lishi mumkin;
// 'l' — faqat yengil bo'lishi mumkin; 'g' — haqiqiy (soxta emas). Faraz — (tanga, ishora) juftligi.

/** Boshlang'ich holatlar: kind = 'heavy' | 'light' | 'unknown'; extra — qo'shimcha haqiqiy (namuna) tangalar. */
export function initial(level) {
  const s = level.kind === 'heavy' ? 'h' : level.kind === 'light' ? 'l' : 'u';
  return [...Array(level.n).fill(s), ...Array(level.extra || 0).fill('g')];
}

export const hypotheses = (st) => st.reduce((t, s) => t + (s === 'u' ? 2 : s === 'h' || s === 'l' ? 1 : 0), 0);

/** Bitta tortish natijasi bo'yicha yangi holat. res: 'L' (chap og'ir), 'R' (o'ng og'ir), 'E' (teng). */
export function apply(st, left, right, res) {
  return st.map((s, i) => {
    const inL = left.includes(i);
    const inR = right.includes(i);
    if (s === 'g') return 'g';
    if (res === 'E') return inL || inR ? 'g' : s;
    // Taroziga qo'yilmagan tanga — haqiqiy
    if (!inL && !inR) return 'g';
    const heavySide = res === 'L' ? inL : inR; // tanga og'ir tomonda
    if (heavySide) return s === 'u' || s === 'h' ? 'h' : 'g';
    return s === 'u' || s === 'l' ? 'l' : 'g';
  });
}

// ------------------------------------------------------------------ yechuvchi (sanoq bo'yicha)

const memo = new Map();
const count = (st) => {
  const c = { u: 0, h: 0, l: 0, g: 0 };
  st.forEach((s) => c[s]++);
  return c;
};

/** (u,h,l,g) holatida m tortish bilan aniq topib bo'ladimi; bo'lsa — birinchi tortish (sanoqlarda). */
export function plan(u, h, l, g, m) {
  const hyp = 2 * u + h + l;
  if (hyp <= 1) return { ok: true, w: null };
  if (m === 0 || hyp > 3 ** m) return { ok: false };
  const key = `${u},${h},${l},${g},${m}`;
  if (memo.has(key)) return memo.get(key);
  let found = { ok: false };
  const cap = 3 ** (m - 1);
  outer: for (let u1 = 0; u1 <= u; u1++)
    for (let u2 = 0; u2 <= u - u1; u2++)
      for (let h1 = 0; h1 <= h; h1++)
        for (let h2 = 0; h2 <= h - h1; h2++)
          for (let l1 = 0; l1 <= l; l1++)
            for (let l2 = 0; l2 <= l - l1; l2++) {
              const a = u1 + h1 + l1;
              const b = u2 + h2 + l2;
              // haqiqiy tangalar bilan tenglashtiramiz (faqat kam tomonga qo'shiladi)
              const need = Math.abs(a - b);
              if (need > g) continue;
              if (a + b === 0) continue;
              const L = 2 * 0 + (u1 + h1) + (u2 + l2);
              const R = (u2 + h2) + (u1 + l1);
              const E = 2 * (u - u1 - u2) + (h - h1 - h2) + (l - l1 - l2);
              if (L > cap || R > cap || E > cap) continue;
              const gNew = (x) => u + h + l + g - x;
              const pL = plan(0, u1 + h1, u2 + l2, gNew(u1 + h1 + u2 + l2), m - 1);
              if (!pL.ok) continue;
              const pR = plan(0, u2 + h2, u1 + l1, gNew(u2 + h2 + u1 + l1), m - 1);
              if (!pR.ok) continue;
              const pE = plan(u - u1 - u2, h - h1 - h2, l - l1 - l2, g + u1 + u2 + h1 + h2 + l1 + l2, m - 1);
              if (!pE.ok) continue;
              found = { ok: true, w: { u1, u2, h1, h2, l1, l2, g1: a < b ? need : 0, g2: b < a ? need : 0 } };
              break outer;
            }
  memo.set(key, found);
  return found;
}

/** Holatdan qolgan m tortishda yechib bo'ladimi. */
export function solvable(st, m) {
  const c = count(st);
  return plan(c.u, c.h, c.l, c.g, m).ok;
}

/** Eng kam tortishlar soni (daraja uchun). */
export function minWeighings(level) {
  const st = initial(level);
  for (let m = 0; m < 6; m++) if (solvable(st, m)) return m;
  return null;
}

/** Keyingi tortish uchun aniq tangalar (maslahat): { left, right } yoki null. */
export function nextWeighing(st, m) {
  const c = count(st);
  const p = plan(c.u, c.h, c.l, c.g, m);
  if (!p.ok || !p.w) return null;
  const pool = { u: [], h: [], l: [], g: [] };
  st.forEach((s, i) => pool[s].push(i));
  const take = (cls, n) => pool[cls].splice(0, n);
  const { u1, u2, h1, h2, l1, l2, g1, g2 } = p.w;
  const left = [...take('u', u1), ...take('h', h1), ...take('l', l1)];
  const right = [...take('u', u2), ...take('h', h2), ...take('l', l2)];
  left.push(...take('g', g1));
  right.push(...take('g', g2));
  return { left: left.sort((a, b) => a - b), right: right.sort((a, b) => a - b) };
}

let rand = Math.random;
/** Testlar uchun: tasodif manbasini almashtirish. */
export const setRandom = (f) => (rand = f);

/** Raqib uchun "eng noqulay" natijalar: qolgan tortishlarda yechib bo'lmaydiganlari, bo'lmasa farazlari eng ko'plari. */
export function worstOutcomes(st, left, right, mLeft) {
  const opts = ['E', 'L', 'R']
    .map((res) => {
      const next = apply(st, left, right, res);
      return { res, next, hyp: hypotheses(next), dead: !solvable(next, mLeft) };
    })
    .filter((o) => o.hyp > 0);
  opts.sort((a, b) => Number(b.dead) - Number(a.dead) || b.hyp - a.hyp);
  return opts.filter((o) => o.dead === opts[0].dead && o.hyp === opts[0].hyp);
}

/** Raqib: eng noqulay natijalardan biri (teng bo'lsa — tasodifan, tarozi har xil og'adi). */
export function adversary(st, left, right, mLeft) {
  const top = worstOutcomes(st, left, right, mLeft);
  return top[Math.floor(rand() * top.length)];
}

/** Javobni tekshirish: { ok } yoki { ok:false, truth: {coin, heavy} } (raqib boshqa farazni tanlaydi). */
export function judge(level, st, coin, heavy) {
  const left = [];
  st.forEach((s, i) => {
    if (s === 'u') left.push({ coin: i, heavy: true }, { coin: i, heavy: false });
    if (s === 'h') left.push({ coin: i, heavy: true });
    if (s === 'l') left.push({ coin: i, heavy: false });
  });
  const needSign = level.kind === 'unknown';
  const match = (f) => f.coin === coin && (!needSign || f.heavy === heavy);
  const others = left.filter((f) => !match(f));
  if (left.some(match) && others.length === 0) return { ok: true };
  if (!needSign && left.every((f) => f.coin === coin) && left.length) return { ok: true };
  return { ok: false, truth: others[0] || left[0] };
}

// ------------------------------------------------------------------ darajalar

export const LEVELS = [
  { id: 't1', title: 'Uch tanga', story: "Zargar uchta oltin tanga ko'rsatdi: bittasi soxta va boshqalaridan og'irroq. Tarozidan faqat bir marta foydalanish mumkin.", n: 3, kind: 'heavy', k: 1 },
  { id: 't2', title: "To'qqiz tanga", story: "To'qqiz tanga, bittasi og'ir soxta. Tarozi ikki marta tortadi. Uchtadan uchta guruhga bo'lib ko'ring.", n: 9, kind: 'heavy', k: 2 },
  { id: 't3', title: 'Yengil tanga', story: "Sakkiz tanga, bittasi soxta — u yengilroq. Ikki marta tortish mumkin.", n: 8, kind: 'light', k: 2 },
  { id: 't4', title: 'Namuna tanga', story: "To'rt tanga, bittasi soxta — lekin og'irmi yoki yengilmi, noma'lum. Zargar yana bitta haqiqiy namuna tanga berdi. Ikki tortishda soxtasini va uning og'ir-yengilligini toping.", n: 4, extra: 1, kind: 'unknown', k: 2 },
  { id: 't5', title: 'Yigirma yetti tanga', story: "Katta xazina: 27 tanga, bittasi og'ir soxta. Bor-yo'g'i uch marta tortish mumkin.", n: 27, kind: 'heavy', k: 3 },
  { id: 't6', title: "O'n tanga", story: "O'n tanga, bittasi soxta — og'irmi yengilmi, noma'lum. Uch tortishda soxtasini va uning og'ir-yengilligini toping.", n: 10, kind: 'unknown', k: 3 },
  { id: 't7', title: "O'n ikki tanga", story: "Mashhur jumboq. 12 tanga, bittasi soxta — og'irmi yengilmi, noma'lum. Uch tortishda soxta tangani ham, uning og'ir yoki yengilligini ham aniq toping.", n: 12, kind: 'unknown', k: 3, boss: true },
];
