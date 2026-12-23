// Shifrlangan xat. Dalil matni shifrlanadi; o'yinchi kalitni topib, xatni o'qiydi va ma'nosini tanlaydi.
// Turlar: shift — har harf alifboda bir necha qadam siljigan (g'ildirak bilan ochiladi);
//         number — harflar raqam bilan yozilgan (A=1 yoki A=k);
//         reverse — so'zlar teskari yozilgan; flip — siljish + teskari (qiyin).

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function shiftText(text, k) {
  return [...text]
    .map((ch) => {
      const i = ABC.indexOf(ch);
      return i < 0 ? ch : ABC[(((i + k) % 26) + 26) % 26];
    })
    .join('');
}

export function reverseWords(text) {
  return text
    .split(' ')
    .map((w) => [...w].reverse().join(''))
    .join(' ');
}

/** Raqamli yozuv: har so'z — sonlar ro'yxati (harf bo'lmagan belgilar o'zicha qoladi). */
export function toNumbers(text, start = 1) {
  return text.split(' ').map((w) => [...w].map((ch) => (ABC.includes(ch) ? ABC.indexOf(ch) + start : ch)));
}

export function fromNumbers(words, start = 1) {
  return words.map((w) => w.map((x) => (typeof x === 'number' ? ABC[x - start] : x)).join('')).join(' ');
}

/**
 * @param rng  urug'li generator
 * @param d    qiyinlik 1–5
 * @param ctx  { clue: 'Aybdor ko'zoynak taqadi', decoys: [boshqa ikki dalil matni] }
 */
export function generate(rng, d, ctx) {
  const plain = ctx.clue.toUpperCase();
  const kinds = d <= 1 ? ['shift', 'reverse'] : d === 2 ? ['shift', 'number', 'reverse'] : d === 3 ? ['shift', 'number'] : ['shift', 'number', 'flip'];
  const kind = ctx.kind || rng.pick(kinds);
  const options = rng.shuffle([ctx.clue, ...ctx.decoys.slice(0, 2)]);
  const base = { type: 'cipher', kind, d, plain, options, answer: options.indexOf(ctx.clue) };

  if (kind === 'shift' || kind === 'flip') {
    const max = d <= 1 ? 3 : d === 2 ? 6 : 25;
    const k = rng.int(1, max);
    let text = shiftText(plain, k);
    if (kind === 'flip') text = reverseWords(text);
    return {
      ...base,
      key: k,
      text,
      intro:
        kind === 'flip'
          ? "Bu safar o'g'ri ikki marta yashirgan: harflarni siljitgan va so'zlarni teskari yozgan. G'ildirakni aylantiring va kerak bo'lsa so'zlarni ag'daring."
          : "Har bir harf alifboda bir necha qadam siljitib yozilgan. G'ildirakni aylantiring — to'g'ri kalitda xat o'qiladigan bo'ladi.",
      hints: [
        "Qisqa so'zlarga qarang: «AYBDOR» so'zi deyarli har bir xatda bor.",
        kind === 'flip' ? "Avval «Ag'darish» tugmasini bosing, keyin g'ildirakni aylantiring." : `Kalit ${k <= 13 ? '13 dan kichik' : '13 dan katta'}.`,
        `Kalit — ${k}.`,
      ],
    };
  }
  if (kind === 'number') {
    const start = d >= 4 ? rng.int(2, 9) : 1;
    return {
      ...base,
      start,
      words: toNumbers(plain, start),
      intro:
        start === 1
          ? "Xat raqamlar bilan yozilgan: A=1, B=2, C=3… Jadvaldan foydalanib, so'zlarni o'qing."
          : "Xat raqamlar bilan yozilgan, lekin alifbo 1 dan boshlanmaydi. Birinchi so'z — «AYBDOR». Shundan kalitni toping.",
      hints: [
        "Birinchi so'z deyarli doim «AYBDOR» bo'ladi.",
        start === 1 ? 'A=1, E=5, J=10, O=15, T=20, Y=25 — shularni eslab qolsangiz tezroq o\'qiysiz.' : `A harfi ${start} raqami bilan yozilgan.`,
        `Xatning birinchi ikki so'zi: «${plain.split(' ').slice(0, 2).join(' ')}».`,
      ],
    };
  }
  return {
    ...base,
    text: reverseWords(plain),
    intro: "Xatdagi har bir so'z teskari yozilgan — oxiridan boshiga qarab o'qing. Ko'zgu tugmasi yordam beradi.",
    hints: ["Birinchi so'zni oxiridan o'qing: R-O-D-B-Y-A…", "Birinchi so'z — «AYBDOR».", `Xat: «${plain}».`],
  };
}

export function check(p, input) {
  return Number(input) === p.answer;
}
