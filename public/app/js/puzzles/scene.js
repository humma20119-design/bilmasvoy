// Voqea joyi: xona rasmi va guvohning gaplari. Gaplardan bittasi rasmga to'g'ri kelmaydi — o'shani toping.

const FACTS = {
  clock: {
    make: (rng) => rng.int(1, 12),
    say: (v) => `Men chiqib ketayotganimda devordagi soat ${v} ni ko'rsatib turgan edi.`,
    lie: (rng, v) => ((v - 1 + rng.int(2, 10)) % 12) + 1,
    subtle: 2,
  },
  window: { make: (rng) => rng.chance(0.5), say: (v) => (v ? 'Deraza ochiq qolgan edi.' : 'Derazani mahkam yopib ketgan edim.'), lie: (rng, v) => !v, subtle: 1 },
  lamp: { make: (rng) => rng.chance(0.5), say: (v) => (v ? 'Stol chirog\'i yonib turgan edi.' : "Chiroqni o'chirib ketganman."), lie: (rng, v) => !v, subtle: 1 },
  cups: { make: (rng) => rng.int(1, 4), say: (v) => `Stolda ${v} ta piyola bor edi.`, lie: (rng, v) => (v === 1 ? 2 : v === 4 ? 3 : v + rng.pick([-1, 1])), subtle: 3 },
  umbrella: { make: (rng) => rng.chance(0.5), say: (v) => (v ? 'Eshik yonida soyabon turgan edi.' : 'Xonada soyabon yo\'q edi.'), lie: (rng, v) => !v, subtle: 1 },
  cat: { make: (rng) => rng.chance(0.5), say: (v) => (v ? 'Mushuk stul ustida uxlab yotgan edi.' : 'Xonada hech qanday hayvon yo\'q edi.'), lie: (rng, v) => !v, subtle: 1 },
  picture: { make: (rng) => rng.chance(0.5), say: (v) => (v ? 'Devordagi surat qiyshayib qolgan edi.' : 'Devordagi surat tekis osilgan edi.'), lie: (rng, v) => !v, subtle: 2 },
  books: { make: (rng) => rng.int(2, 5), say: (v) => `Javonda ${v} ta kitob turgan edi.`, lie: (rng, v) => (v === 2 ? 3 : v === 5 ? 4 : v + rng.pick([-1, 1])), subtle: 3 },
};

/** ctx: { witness: 'Qorovul Bahrom aka' } */
export function generate(rng, d, ctx) {
  const scene = {};
  for (const [k, f] of Object.entries(FACTS)) scene[k] = f.make(rng);
  const nClaims = d <= 1 ? 3 : d <= 3 ? 4 : 5;
  const maxSubtle = d <= 1 ? 1 : d <= 2 ? 2 : 3;
  const usable = Object.keys(FACTS).filter((k) => FACTS[k].subtle <= maxSubtle);
  const chosen = rng.sample(usable, Math.min(nClaims, usable.length));
  // Qiyin darajada yolg'on — nozik belgida (soat, piyolalar soni, kitoblar).
  const lieCandidates = d >= 3 ? chosen.filter((k) => FACTS[k].subtle >= 2) : chosen;
  const lieKey = rng.pick(lieCandidates.length ? lieCandidates : chosen);
  const claims = chosen.map((k) => {
    const v = k === lieKey ? FACTS[k].lie(rng, scene[k]) : scene[k];
    return { key: k, text: FACTS[k].say(v), lie: k === lieKey };
  });
  const order = rng.shuffle(claims);
  return {
    type: 'scene',
    d,
    scene,
    witness: ctx.witness,
    claims: order.map((c) => c.text),
    keys: order.map((c) => c.key),
    answer: order.findIndex((c) => c.lie),
    intro: `Bu — voqea joyining rasmi. ${ctx.witness} xonadan oxirgi chiqqan va hech narsaga tegmaganini aytyapti. Rasmga diqqat bilan qarang: uning qaysi gapi rasmga to'g'ri kelmaydi?`,
    hints: [
      "Har bir gapni rasmdagi bitta narsa bilan solishtiring: soat, deraza, chiroq, piyolalar…",
      `«${order.find((c) => !c.lie).text}» — bu gap rasmga mos, demak rost.`,
      `Yolg'on gap: «${order.find((c) => c.lie).text}»`,
    ],
  };
}

export function check(p, input) {
  return Number(input) === p.answer;
}
