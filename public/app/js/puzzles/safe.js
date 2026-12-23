// Seyf kodi: o'g'ri seyfni ochishga urinib, izlarini qoldirgan. Har bir urinish yonida —
// nechta raqam to'g'ri va o'z joyidaligi. Kodni toping (raqamlar takrorlanmaydi). Yechim yagona.

const WORDS = ['', 'bitta', 'ikkita', 'uchta', "to'rtta"];

export function feedback(code, guess) {
  let exact = 0;
  let near = 0;
  for (let i = 0; i < code.length; i++) {
    if (guess[i] === code[i]) exact++;
    else if (code.includes(guess[i])) near++;
  }
  return [exact, near];
}

export function phrase([exact, near]) {
  if (!exact && !near) return "hech bir raqam to'g'ri emas";
  const parts = [];
  if (exact) parts.push(`${WORDS[exact]} raqam to'g'ri va o'z joyida`);
  if (near) parts.push(`${WORDS[near]} raqam to'g'ri, lekin joyi boshqa`);
  return parts.join('; ');
}

function allCodes(n) {
  const out = [];
  const rec = (cur) => {
    if (cur.length === n) return out.push(cur);
    for (let d = 0; d <= 9; d++) if (!cur.includes(String(d))) rec(cur + d);
  };
  rec('');
  return out;
}
const CODES = { 3: allCodes(3), 4: allCodes(4) };

// Tez tekshirish uchun har bir kod oldindan raqamlar va bitmaska ko'rinishida saqlanadi.
// Raqamlar takrorlanmagani uchun: joyi boshqa = umumiy raqamlar − o'z joyidagilar.
const encode = (c) => ({ s: c, d: [...c].map(Number), m: [...c].reduce((m, x) => m | (1 << Number(x)), 0) });
const ENC = { 3: CODES[3].map(encode), 4: CODES[4].map(encode) };
const popcount = (x) => {
  let n = 0;
  for (; x; x &= x - 1) n++;
  return n;
};
function fbFast(c, g) {
  let exact = 0;
  for (let i = 0; i < c.d.length; i++) if (c.d[i] === g.d[i]) exact++;
  return [exact, popcount(c.m & g.m) - exact];
}

function solutions(n, rows, limit = 2) {
  const rs = rows.map((r) => ({ g: encode(r.guess), e: r.fb[0], x: r.fb[1] }));
  const out = [];
  for (const c of ENC[n]) {
    let ok = true;
    for (const r of rs) {
      const [e, x] = fbFast(c, r.g);
      if (e !== r.e || x !== r.x) {
        ok = false;
        break;
      }
    }
    if (ok) {
      out.push(c.s);
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function generate(rng, d) {
  const n = d <= 2 ? 3 : 4;
  // Oson darajada "hech biri to'g'ri emas" qatori ko'proq — u ko'p raqamni darhol yo'q qiladi.
  for (let attempt = 0; attempt < 300; attempt++) {
    const code = rng.pick(CODES[n]);
    const rows = [];
    for (let i = 0; i < 40 && rows.length < 12; i++) {
      const guess = rng.pick(CODES[n]);
      if (guess === code || rows.some((r) => r.guess === guess)) continue;
      const fb = feedback(code, guess);
      if (d >= 4 && fb[0] + fb[1] === 0 && rows.some((r) => r.fb[0] + r.fb[1] === 0)) continue;
      rows.push({ guess, fb });
      if (solutions(n, rows).length === 1) break;
    }
    if (solutions(n, rows).length !== 1) continue;
    for (let i = rows.length - 1; i >= 0; i--) {
      const without = rows.filter((_, j) => j !== i);
      if (solutions(n, without).length === 1) rows.splice(i, 1);
    }
    const max = d <= 1 ? 7 : d <= 3 ? 6 : 6;
    if (rows.length > max || rows.length < 3) continue;
    return {
      type: 'safe',
      d,
      n,
      rows: rng.shuffle(rows).map((r) => ({ guess: r.guess, fb: r.fb, text: phrase(r.fb) })),
      answer: code,
      intro: `Seyfda ${n} xonali kod bor, raqamlari takrorlanmaydi. O'g'ri bir necha marta urinib ko'rgan — har bir urinish yonida seyf nima deganini yozib qo'yibdi. Kodni toping.`,
      hints: [
        "«Hech bir raqam to'g'ri emas» degan qatordagi raqamlarni darhol o'chirib tashlang.",
        `Kodning birinchi raqami — ${code[0]}.`,
        `Kod: ${code}.`,
      ],
    };
  }
  throw new Error('safe: yechimi yagona kod topilmadi');
}

export function check(p, input) {
  return String(input) === p.answer;
}

export function countSolutions(p) {
  return solutions(p.n, p.rows, 5).length;
}
