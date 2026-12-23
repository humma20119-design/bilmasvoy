// Izquvar — o'yin matnlari va ma'lumotlari. Hammasi oddiy, hamma yoshdagilar tushunadigan tilda.

export const MEN = ['Akmal', 'Bobur', 'Doniyor', 'Farrux', 'Jasur', 'Otabek', 'Rustam', 'Sardor', 'Temur', 'Zafar', 'Shoxrux', 'Anvar', 'Ilhom', 'Komil'];
export const WOMEN = ['Dilnoza', 'Gulnora', 'Kamola', 'Laylo', 'Madina', 'Nigora', 'Sevara', 'Zarina', 'Malika', 'Nodira', 'Feruza', 'Shahlo', 'Yulduz', 'Robiya'];
export const JOBS = ['novvoy', 'sotuvchi', 'haydovchi', 'rassom', 'oshpaz', 'sartarosh', 'soatsoz', "bog'bon", 'pochtachi', 'tikuvchi', 'duradgor', 'musiqachi', 'kutubxonachi', 'fotograf'];

/** Gumonlanuvchilarning ko'rinadigan belgilari — aybdorni shular orqali topamiz. */
export const COLORS = [
  { id: 'red', name: 'qizil', hex: '#C8323C' },
  { id: 'blue', name: "ko'k", hex: '#2F5DA8' },
  { id: 'green', name: 'yashil', hex: '#2E8B57' },
  { id: 'yellow', name: 'sariq', hex: '#E0A526' },
];
export const BOOL_TRAITS = ['glasses', 'hat', 'scarf'];

/** Belgi haqidagi dalil matni. */
export function clueText(c) {
  const col = COLORS.find((x) => x.id === c.value);
  switch (c.trait) {
    case 'glasses':
      return c.value ? 'Aybdor ko\'zoynak taqadi' : "Aybdor ko'zoynak taqmaydi";
    case 'hat':
      return c.value ? 'Aybdor bosh kiyim kiygan' : 'Aybdorning boshida bosh kiyim yo\'q';
    case 'scarf':
      return c.value ? "Aybdorning bo'ynida sharf bor" : "Aybdor sharf taqmagan";
    case 'color':
      return `Aybdorning kiyimi ${col.name}`;
    case 'notColor':
      return `Aybdorning kiyimi ${col.name} emas`;
    default:
      return '';
  }
}

/** Shifrlanadigan xat uchun qisqa, katta harfli ko'rinish. */
export function clueShout(c) {
  return clueText(c).toUpperCase();
}

export const PLACES = ['choyxona', 'kutubxona', 'novvoyxona', 'bekat', "bog'", 'bozor', 'sartaroshxona', 'pochta'];
export const PLACE_IN = {
  choyxona: 'choyxonada',
  kutubxona: 'kutubxonada',
  novvoyxona: 'novvoyxonada',
  bekat: 'bekatda',
  "bog'": "bog'da",
  bozor: 'bozorda',
  sartaroshxona: 'sartaroshxonada',
  pochta: 'pochtada',
};

export const DRINKS = ['choy', 'qahva', 'kompot', 'ayron', 'sharbat'];

/** Vaqt chizig'i uchun voqealar to'plamlari: istalgan tartibda bo'lishi mumkin bo'lgan voqealar (tartibni faqat dalillar belgilaydi). */
export const EVENT_SETS = [
  ['Do\'kon eshigi ochildi', 'It qattiq hurdi', 'Ko\'chadagi chiroq o\'chdi', 'Soat to\'qqizga bong urdi', 'Yomg\'ir boshlandi', 'Mashina signal chaldi'],
  ['Choyxonachi samovarni qaynatdi', 'Pochtachi xat tashlab ketdi', 'Mushuk tomga chiqdi', 'Deraza oynasi sindi', 'Qo\'shni chiroqni yoqdi', 'Avtobus bekatdan jo\'nadi'],
  ['Telefon jiringladi', 'Qo\'shni darvozani taqillatdi', 'Choynak hushtak chaldi', 'Ko\'chada velosipedchi o\'tdi', 'Radio o\'chib qoldi', 'Kaptarlar uchib ketdi'],
  ['Qo\'ng\'iroq jiringladi', 'Chiroqlar miltilladi', 'Kimdir zinadan yugurib tushdi', 'Deraza pardasi qimirladi', 'Taksi to\'xtadi', 'Kuchuk vovulladi'],
];

export const ITEMS = ['oltin soat', 'eski xarita', 'kumush qoshiq', 'kamalak rangli vaza', 'sirli quti', 'qimmatbaho marka', 'antiqa kalit', 'rassomning cho\'tkasi'];

export const RANKS = [
  { xp: 0, name: 'Stajyor' },
  { xp: 250, name: 'Kichik detektiv' },
  { xp: 700, name: 'Detektiv' },
  { xp: 1500, name: 'Inspektor' },
  { xp: 3000, name: 'Katta inspektor' },
  { xp: 5500, name: 'Bosh detektiv' },
  { xp: 9000, name: 'Afsonaviy izquvar' },
];

export function rankOf(xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  return { index: i, ...RANKS[i], next: RANKS[i + 1] || null };
}

/** Jumboq turlari — nomi va o'yinchiga qisqa tushuntirish. */
export const PUZZLES = {
  cipher: { name: 'Shifrlangan xat', icon: '✉️', short: 'Xatni och' },
  witness: { name: 'Guvohlar', icon: '🗣️', short: 'Kim rost gapiryapti?' },
  grid: { name: 'Alibi jadvali', icon: '▦', short: 'Kim qayerda edi?' },
  timeline: { name: 'Voqealar tartibi', icon: '⏱️', short: 'Nima qachon bo\'ldi?' },
  scene: { name: 'Voqea joyi', icon: '🔍', short: 'Yolg\'onni top' },
  map: { name: 'Izdan borish', icon: '🗺️', short: 'Qochoq qayerda?' },
};

/**
 * 1-tuman: Eski shahar. Har bir ish — hikoya, jumboqlar zanjiri va oxirida aybdorni ko'rsatish.
 * steps — jumboq turlari (har biri bitta dalil ochadi), d — qiyinlik (1–5), n — gumonlanuvchilar soni.
 */
export const DISTRICT_1 = {
  id: 'd1',
  name: 'Eski shahar',
  intro:
    "Eski shaharda g'alati voqealar ko'payib ketdi. Agentlik boshlig'i Inspektor Zufar sizni stajyorlikka oldi. Birinchi ishlar kichik, lekin har birida kimdir iz qoldirgan.",
  cases: [
    {
      id: 'd1c1',
      title: "Yo'qolgan kalit",
      d: 1,
      n: 4,
      steps: ['cipher', 'witness'],
      item: 'novvoyxona kaliti',
      story:
        "Ertalab novvoy Halim aka novvoyxona kalitini topolmadi. Eshik oldida kimdir qoldirgan g'alati xat va to'rtta gumonlanuvchi bor. Xatni oching, guvohlarni so'roq qiling.",
    },
    {
      id: 'd1c2',
      title: 'Novvoyxonadagi shovqin',
      d: 1,
      n: 4,
      steps: ['scene', 'cipher'],
      item: 'kassadagi pul qutisi',
      story:
        "Kechasi novvoyxonadan shovqin eshitildi. Ertalab pul qutisi joyida yo'q edi. Qorovul hammasini ko'rganini aytyapti — lekin u rost gapiryaptimi?",
    },
    {
      id: 'd1c3',
      title: 'Sirli xat',
      d: 1,
      n: 5,
      steps: ['cipher', 'grid'],
      item: 'kutubxonadagi eski kitob',
      story:
        "Kutubxonadan eng eski kitob g'oyib bo'ldi. Javonda shifrlangan xat qoldi. O'sha kuni kim qayerda bo'lganini aniqlang.",
    },
    {
      id: 'd1c4',
      title: 'Bozordagi soat',
      d: 2,
      n: 5,
      steps: ['timeline', 'witness', 'scene'],
      item: 'soatsozning oltin soati',
      story:
        "Soatsoz ustaning do'konidan oltin soat o'g'irlandi. Bozordagilar har xil gapiryapti. Avval voqealar qanday tartibda bo'lganini tiklang.",
    },
    {
      id: 'd1c5',
      title: 'Choyxona siri',
      d: 2,
      n: 5,
      steps: ['grid', 'timeline', 'cipher'],
      item: 'choyxonachining kumush choynagi',
      story:
        "Choyxonadagi kumush choynak kechki payt yo'qoldi. O'sha kechasi choyxonada beshta mehmon o'tirgan edi. Kim qaysi stolda bo'lganini toping.",
    },
    {
      id: 'd1c6',
      title: 'Qochoq',
      d: 2,
      n: 6,
      steps: ['map', 'scene', 'witness'],
      item: "pochtadagi qimmatbaho marka",
      story:
        "Pochtadan qimmatbaho marka o'g'irlandi, o'g'ri esa yugurib qochdi. Guvohlar uning yo'lini aytib berishdi — izdan boring!",
    },
    {
      id: 'd1c7',
      title: 'Rassomning surati',
      d: 3,
      n: 6,
      steps: ['cipher', 'grid', 'map'],
      item: "ko'rgazmadagi surat",
      story:
        "Ko'rgazma ochilishidan bir soat oldin eng chiroyli surat yo'qoldi. O'g'ri izlarini yashirishga urinibdi, lekin xatini unutib qoldiribdi.",
    },
    {
      id: 'd1c8',
      title: 'Bekatdagi chamadon',
      d: 3,
      n: 6,
      steps: ['timeline', 'map', 'witness', 'scene'],
      item: 'qora chamadon',
      story:
        "Bekatda bir sayyohning qora chamadoni almashtirib ketildi. Avtobus jo'nashidan oldin nimalar bo'lganini birma-bir tiklang.",
    },
    {
      id: 'd1c9',
      title: "Ko'prik ostida",
      d: 4,
      n: 7,
      steps: ['grid', 'cipher', 'timeline', 'map'],
      item: 'shahar xaritasi',
      story:
        "Hokimiyatdagi eski shahar xaritasi o'g'irlandi. Xaritada yer osti yo'llari belgilangan. Kimdir shaharning sirlarini bilib olmoqchi...",
    },
    {
      id: 'd1c10',
      title: 'Soya izi',
      d: 4,
      n: 7,
      steps: ['witness', 'grid', 'scene', 'timeline', 'cipher'],
      item: "agentlikdagi maxfiy papka",
      boss: true,
      story:
        "Agentlikning o'zidan maxfiy papka g'oyib bo'ldi! Stol ustida qora qog'ozga chizilgan soya rasmi qoldi. Bu shunchaki o'g'ri emas — bu Soya. Uning yordamchisini toping.",
    },
  ],
};

/** Tasodifiy va kunlik ishlar uchun hikoya andozalari. */
export const RANDOM_STORIES = [
  (item, place) => `${capital(place)} ${item} g'oyib bo'ldi. Gumonlanuvchilar ko'p, dalillar esa sochilib yotibdi.`,
  (item, place) => `Kechasi ${place} kimdir ${item}ni olib ketibdi. Ertalab faqat izlar qoldi.`,
  (item, place) => `${capital(place)} ${item} yo'qoldi. Guvohlar bor, lekin hammasi ham rost gapirmayapti.`,
  (item, place) => `Shahar shov-shuvda: ${place} ${item} o'g'irlandi! Agentlik sizga ishonyapti.`,
];

export function capital(t) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Har bir jumboq hal bo'lganda dalil qanday ochilishi (hikoya qismi). */
export const REVEAL = {
  cipher: (clue) => `Xat ochildi: «${clue}».`,
  witness: (clue, who) => `${who} rost gapirdi. U shunday dedi: «${clue}».`,
  grid: (clue, who, place) => `${capital(PLACE_IN[place] || place)} ${who} o'tirgan ekan. U hammasini ko'rgan: «${clue}».`,
  timeline: (clue) => `Voqealar tartibi tiklandi. Endi aniq: ${clue.charAt(0).toLowerCase()}${clue.slice(1)}.`,
  scene: (clue, who) => `${who}ning yolg'oni fosh bo'ldi. U tan oldi: «${clue}».`,
  map: (clue) => `Yashirin joyda qog'oz parchasi topildi: «${clue}».`,
};
