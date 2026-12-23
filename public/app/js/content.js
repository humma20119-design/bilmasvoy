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
  { xp: 5000, name: 'Bosh inspektor' },
  { xp: 8000, name: 'Bosh detektiv' },
  { xp: 12000, name: 'Afsonaviy izquvar' },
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
  safe: { name: 'Seyf kodi', icon: '🔐', short: 'Kodni top' },
  diff: { name: 'Kuzatuv kamerasi', icon: '📹', short: 'Nima o\'zgardi?' },
  memory: { name: 'Guvoh xotirasi', icon: '🧠', short: 'Eslab qol' },
  scale: { name: 'Tarozi', icon: '⚖️', short: 'Og\'irlikni top' },
  sequence: { name: 'Kod qatori', icon: '🔢', short: 'Keyingi son?' },
  matrix: { name: 'Soya naqshi', icon: '◆', short: 'Naqshni davom ettir' },
};

// Kampaniya: uchta tuman, 30 ta ish. Qiyinlik bosqichma-bosqich oshadi:
//   jumboqlar soni 2 → 6, qiyinlik d 1 → 5, gumonlanuvchilar 4 → 8, har tumanda yangi jumboq turlari.
// steps — jumboq turlari (har biri bitta dalil ochadi), d — qiyinlik (1–5), n — gumonlanuvchilar soni.
const c = (id, title, d, n, steps, item, story, extra = {}) => ({ id, title, d, n, steps, item, story, ...extra });

export const DISTRICTS = [
  {
    id: 'd1',
    name: 'Eski shahar',
    intro:
      "Eski shaharda g'alati voqealar ko'payib ketdi. Agentlik boshlig'i Inspektor Zufar sizni stajyorlikka oldi. Birinchi ishlar kichik, lekin har birida kimdir iz qoldirgan.",
    cases: [
      c('d1c1', "Yo'qolgan kalit", 1, 4, ['cipher', 'witness'], 'novvoyxona kaliti',
        "Ertalab novvoy Halim aka novvoyxona kalitini topolmadi. Eshik oldida kimdir qoldirgan g'alati xat va to'rtta gumonlanuvchi bor. Xatni oching, guvohlarni so'roq qiling."),
      c('d1c2', 'Novvoyxonadagi shovqin', 1, 4, ['scene', 'cipher'], 'pul qutisi',
        "Kechasi novvoyxonadan shovqin eshitildi. Ertalab pul qutisi joyida yo'q edi. Qorovul hammasini ko'rganini aytyapti — lekin u rost gapiryaptimi?"),
      c('d1c3', 'Sirli xat', 1, 5, ['grid', 'cipher'], 'eski kitob',
        "Kutubxonadan eng eski kitob g'oyib bo'ldi. Javonda shifrlangan xat qoldi. O'sha kuni kim qayerda bo'lganini aniqlang."),
      c('d1c4', 'Bozordagi soat', 2, 5, ['timeline', 'witness', 'scene'], 'oltin soat',
        "Soatsoz ustaning do'konidan oltin soat o'g'irlandi. Bozordagilar har xil gapiryapti. Avval voqealar qanday tartibda bo'lganini tiklang."),
      c('d1c5', 'Choyxona siri', 2, 5, ['grid', 'safe', 'timeline'], 'kumush choynak',
        "Choyxonadagi seyf ochilgan, kumush choynak yo'q. O'g'ri seyf kodini topguncha bir necha marta adashgan — izlari qolgan."),
      c('d1c6', 'Qochoq', 2, 6, ['map', 'scene', 'witness'], 'qimmatbaho marka',
        "Pochtadan qimmatbaho marka o'g'irlandi, o'g'ri esa yugurib qochdi. Guvohlar uning yo'lini aytib berishdi — izdan boring!"),
      c('d1c7', 'Rassomning surati', 3, 6, ['cipher', 'safe', 'map'], "ko'rgazmadagi surat",
        "Ko'rgazma ochilishidan bir soat oldin eng chiroyli surat yo'qoldi. O'g'ri izlarini yashirishga urinibdi, lekin xatini unutib qoldiribdi."),
      c('d1c8', 'Bekatdagi chamadon', 3, 6, ['timeline', 'map', 'witness', 'scene'], 'qora chamadon',
        "Bekatda bir sayyohning qora chamadoni almashtirib ketildi. Avtobus jo'nashidan oldin nimalar bo'lganini birma-bir tiklang.",
        { timed: 12 }),
      c('d1c9', "Ko'prik ostida", 3, 7, ['grid', 'cipher', 'safe', 'map'], 'shahar xaritasi',
        "Hokimiyatdagi eski shahar xaritasi o'g'irlandi. Xaritada yer osti yo'llari belgilangan. Kimdir shaharning sirlarini bilib olmoqchi..."),
      c('d1c10', 'Soya izi', 4, 7, ['witness', 'grid', 'scene', 'timeline', 'safe'], 'maxfiy papka',
        "Agentlikning o'zidan maxfiy papka g'oyib bo'ldi! Stol ustida qora qog'ozga chizilgan soya rasmi qoldi. Bu shunchaki o'g'ri emas — bu Soya. Uning yordamchisini toping.",
        { boss: true, fake: true }),
    ],
    outro: "Soyaning yordamchisi qo'lga olindi. U so'roqda faqat bitta gapni aytdi: «Soya Katta bozorda kutyapti».",
  },
  {
    id: 'd2',
    name: 'Katta bozor',
    intro:
      "Katta bozor — shaharning eng gavjum joyi. Bu yerda kameralar, tarozilar va raqamli qulflar bor, demak dalillar ham boshqacha. Soyaning odamlari shu yerda yashirinmoqda.",
    cases: [
      c('d2c1', 'Kuzatuv kamerasi', 2, 5, ['diff', 'witness', 'cipher'], 'zargarning uzugi',
        "Zargarlik do'konidan uzuk yo'qoldi. Kamera xonani kecha va bugun suratga olgan — nimalar o'zgarganini toping."),
      c('d2c2', "Ziravorlar do'koni", 2, 5, ['memory', 'grid', 'scene'], 'zafaron xaltasi',
        "Ziravorchi Salim aka eng qimmat zafaron xaltasini topolmayapti. Uning shogirdi stolda nimalar borligini bir lahza ko'rgan."),
      c('d2c3', 'Tarozibon', 2, 6, ['scale', 'timeline', 'diff'], 'kumush tarozi toshi',
        "Bozor tarozisining kumush toshi almashtirib qo'yilibdi. Qutilarni tortib, qaysi biri yengil ekanini aniqlang.",
        { fake: true }),
      c('d2c4', 'Raqamli qulf', 3, 6, ['sequence', 'safe', 'map'], "do'kon kassasi",
        "Kassaning raqamli qulfi ochilgan. O'g'ri kodlarni qog'ozga qator qilib yozib yurgan ekan — qoidasini toping."),
      c('d2c5', 'Gilamfurush', 3, 6, ['memory', 'cipher', 'witness', 'grid'], 'qadimiy gilam',
        "Gilamfurushning qadimiy gilami tunda g'oyib bo'ldi. Bir nechta guvoh bor, lekin hammasi ham rost gapirmayapti.",
        { timed: 14 }),
      c('d2c6', 'Qalbaki tanga', 3, 6, ['scale', 'sequence', 'scene', 'timeline'], 'oltin tangalar',
        "Bozorda qalbaki tangalar paydo bo'ldi, haqiqiylari esa xazinadan yo'qolgan. Tarozi yolg'on gapirmaydi."),
      c('d2c7', 'Karvonsaroy', 3, 7, ['diff', 'map', 'safe', 'memory'], 'savdogarning sandig\'i',
        "Karvonsaroyda savdogarning sandig'i ochilgan. Xonalar ko'p, yo'laklar chalkash — izdan adashmang.",
        { fake: true }),
      c('d2c8', 'Tungi bozor', 4, 7, ['grid', 'scale', 'witness', 'cipher', 'timeline'], 'bozor muhri',
        "Tungi bozorda bozorning rasmiy muhri o'g'irlandi. Endi kimdir soxta hujjatlar yasashi mumkin. Vaqt kam!",
        { timed: 16 }),
      c('d2c9', "Yo'qolgan karvon", 4, 7, ['map', 'sequence', 'memory', 'scene', 'safe'], 'karvon yuklari',
        "Shaharga kelayotgan karvon yo'lda g'oyib bo'ldi. Faqat bitta haydovchi qaytib keldi va u nimanidir yashiryapti.",
        { fake: true }),
      c('d2c10', 'Bozor qiroli', 4, 8, ['diff', 'grid', 'scale', 'cipher', 'timeline', 'witness'], 'bozor kaliti',
        "Bozorning bosh kalitini o'g'irlagan odam o'zini «Bozor qiroli» deb ataydi. U Soyaning eng ishonchli odami. Uni toping!",
        { boss: true, fake: true, timed: 22 }),
    ],
    outro: "«Bozor qiroli» qo'lga olindi. Uning cho'ntagidan eski qal'aning chizmasi topildi. Soya o'sha yerda.",
  },
  {
    id: 'd3',
    name: "Eski qal'a",
    intro:
      "Shahar chetidagi eski qal'a — Soyaning uyasi. Bu yerda har bir eshik jumboq bilan qulflangan, guvohlar esa qo'rqib, chalkash gapiradi. Eng qiyin ishlar shu yerda.",
    cases: [
      c('d3c1', "Qal'a darvozasi", 3, 6, ['matrix', 'cipher', 'safe', 'witness'], 'darvoza kaliti',
        "Qal'a darvozasida g'alati naqshlar chizilgan. Ular — Soyaning maxfiy belgilari. Naqshni davom ettirsangiz, darvoza ochiladi."),
      c('d3c2', "Minoradagi qo'ng'iroq", 4, 6, ['timeline', 'matrix', 'scale', 'map'], "qo'ng'iroq tili",
        "Qal'a minorasidagi qo'ng'iroq yarim tunda o'z-o'zidan chalindi, keyin uning tili yo'qoldi.",
        { fake: true }),
      c('d3c3', "Kutubxona yerto'lasi", 4, 7, ['cipher', 'memory', 'grid', 'sequence'], "qo'lyozma",
        "Qal'a yerto'lasidagi kutubxonadan qadimiy qo'lyozma olib ketildi. Javonlar orasida shifrlar va raqamlar yozilgan."),
      c('d3c4', 'Ko\'zgular zali', 4, 7, ['diff', 'matrix', 'witness', 'scene', 'safe'], 'kumush ko\'zgu',
        "Ko'zgular zalida hamma narsa ikki karra ko'rinadi. Haqiqiysini aksidan ajrating.",
        { timed: 16 }),
      c('d3c5', 'Soat minorasi', 4, 7, ['timeline', 'sequence', 'scale', 'map', 'cipher'], 'minora soati mexanizmi',
        "Qal'aning katta soati to'xtadi — kimdir uning mexanizmidan bir qismini olib ketgan. Har bir daqiqa muhim.",
        { fake: true }),
      c('d3c6', 'Yashirin yo\'lak', 5, 7, ['map', 'safe', 'matrix', 'memory', 'grid'], 'yashirin yo\'lak chizmasi',
        "Qal'a devorlari ichida yashirin yo'lak bor. Uni topgan odam Soyaga yetib boradi.",
        { timed: 16 }),
      c('d3c7', 'Soyaning xatlari', 5, 8, ['cipher', 'witness', 'sequence', 'diff', 'timeline'], 'Soyaning kundaligi',
        "Soya o'z odamlariga shifrlangan xatlar yuboradi. Bittasini qo'lga oldik — endi uni o'qish va jo'natuvchini topish kerak.",
        { fake: true }),
      c('d3c8', 'Qalbaki inspektor', 5, 8, ['witness', 'scene', 'grid', 'scale', 'matrix', 'safe'], 'inspektor guvohnomasi',
        "Kimdir Inspektor Zufarning guvohnomasini o'g'irlab, o'zini inspektor deb tanishtiryapti. U agentlikning ichida!",
        { fake: true, timed: 20 }),
      c('d3c9', 'Oxirgi ogohlantirish', 5, 8, ['memory', 'map', 'cipher', 'timeline', 'sequence', 'diff'], 'shahar kaliti',
        "Soya shaharga oxirgi ogohlantirish yubordi: «Ertaga shahar kaliti meniki bo'ladi». Uning rejasini buzing.",
        { fake: true }),
      c('d3c10', 'Soya', 5, 8, ['matrix', 'grid', 'safe', 'witness', 'scale', 'cipher'], 'shahar kaliti',
        "Mana, oxirgi ish. Soya qal'aning eng baland xonasida. Uning atrofida sakkiz kishi — ulardan biri Soyaning o'zi. Barcha mahoratingizni ishga soling!",
        { boss: true, final: true, fake: true, timed: 26 }),
    ],
    outro: "Soya qo'lga olindi! Shahar tinch. Inspektor Zufar sizga agentlikning eng yuqori nishonini topshirdi. Endi siz — afsonaviy izquvar.",
  },
];

export const ALL_CASES = DISTRICTS.flatMap((d) => d.cases.map((cs) => ({ ...cs, district: d.id })));
/** Eski kod bilan moslik uchun. */
export const DISTRICT_1 = DISTRICTS[0];

/** Unvon bo'yicha tasodifiy/kunlik ishlarda qaysi jumboq turlari chiqadi. */
export function typesForRank(rankIndex) {
  const base = ['cipher', 'witness', 'grid', 'timeline', 'scene', 'map', 'safe'];
  if (rankIndex >= 4) return [...base, 'diff', 'memory', 'scale', 'sequence', 'matrix'];
  if (rankIndex >= 2) return [...base, 'diff', 'memory', 'scale', 'sequence'];
  return base;
}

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
  safe: (clue) => `Seyf ochildi! Ichida xat bor ekan: «${clue}».`,
  diff: (clue) => `Kamera surati kattalashtirildi. Unda o'g'rining qiyofasi ko'rindi: ${clue.charAt(0).toLowerCase()}${clue.slice(1)}.`,
  memory: (clue) => `Guvoh hammasini esladi: «${clue}».`,
  scale: (clue) => `Eng yengil qutining ichidan dalil chiqdi: «${clue}».`,
  sequence: (clue) => `Kod to'g'ri keldi — qulf ochildi. Ichida yozuv bor: «${clue}».`,
  matrix: (clue) => `Naqsh tugallandi va yashirin yozuv paydo bo'ldi: «${clue}».`,
};

// ---------------------------------------------------------------- gumonlanuvchilarning xarakteri

/**
 * Har bir gumonlanuvchining fe'l-atvori bor: u so'roqda o'zini shunga qarab tutadi.
 * alibi — o'zini oqlash gapi; cleared — dalil uni oqlaganda; protest — dalil unga mos kelib qolganda;
 * confess — aybdor bo'lsa, tan olishi.
 */
export const TEMPERS = [
  {
    id: 'nervous',
    name: 'asabiy',
    icon: '😰',
    alibi: (a) => `M-men… ${a.time} ${a.where} edim! Ha, aniq o'sha yerda. Nega hamma menga qarayapti?!`,
    cleared: ['Uh-h… Rahmat! Yuragim yorilib ketay dedi-ya.', "Ko'rdingizmi? Men aybsizman! Endi uyga ketsam bo'ladimi?"],
    protest: ["Bu… bu hech narsani isbotlamaydi! Men… men shunchaki shunaqaman!", 'To\'g\'ri, lekin bunaqa odamlar shaharda ko\'p-ku!'],
    confess: (c) => [`Bo'ldi, bo'ldi! Men oldim… ${c.item}ni men oldim!`, `${capital(c.motive)}. Kechiring… boshqa qilmayman!`],
  },
  {
    id: 'calm',
    name: 'xotirjam',
    icon: '😌',
    alibi: (a) => `Shoshilmang, detektiv. ${capital(a.time)} men ${a.where} edim. Buni tekshirishingiz mumkin.`,
    cleared: ['Aytdim-ku. Haqiqat har doim yuzaga chiqadi.', 'Yaxshi ishlayapsiz, detektiv. Aybdorni topishingizga ishonaman.'],
    protest: ['Bu dalil menga mos keladi, ha. Lekin u meni aybdor qilmaydi.', 'Mantiqan o\'ylang: bu faqat meni emas, boshqalarni ham anglatadi.'],
    confess: (c) => [`Hmm. Siz o'ylaganimdan aqlliroq ekansiz.`, `Ha, ${c.item} — mening ishim. ${capital(c.motive)}.`],
  },
  {
    id: 'proud',
    name: 'maqtanchoq',
    icon: '😏',
    alibi: (a) => `Men?! Shaharning eng hurmatli ${a.job}ni gumon qilyapsizmi? ${capital(a.time)} men ${a.where} edim, hamma meni ko'rgan!`,
    cleared: ['Albatta! Men bunday ishga hech qachon tushmayman.', 'Kechirim so\'rashingizni kutaman, detektiv.'],
    protest: ['Bu dalil menga mos keladi? Xo\'sh, menga ko\'p narsa mos keladi — men mukammalman!', 'Pff. Bu hech narsani anglatmaydi.'],
    confess: (c) => [`Qanday qilib… Mening rejam mukammal edi!`, `Mayli. ${capital(c.motive)}. ${capital(c.item)} menga ko'proq yarashardi.`],
  },
  {
    id: 'scared',
    name: "qo'rqoq",
    icon: '😨',
    alibi: (a) => `Iltimos, meni qamamang… ${a.time} ${a.where} edim, qorong'ida yolg'iz qolishdan qo'rqaman-ku…`,
    cleared: ['Voy, xudoga shukur… Rahmat sizga!', "Endi qo'rqmasam ham bo'ladimi? Rahmat, detektiv!"],
    protest: ['Yo\'q-yo\'q, bu tasodif! Iltimos, yana tekshiring!', 'Men… men hech narsa qilmadim… shekilli…'],
    confess: (c) => [`Kechiring… qo'rqib ketgandim, nima qilayotganimni bilmay qoldim!`, `${capital(c.motive)}. ${capital(c.item)}ni qaytarib beraman, faqat qamamang…`],
  },
  {
    id: 'cheerful',
    name: 'quvnoq',
    icon: '😄',
    alibi: (a) => `Ha-ha, detektiv! ${capital(a.time)} men ${a.where} edim, do'stlarim bilan latifa aytib o'tirgandik!`,
    cleared: ['Ana ko\'rdingizmi! Endi bitta latifa aytib beraymi?', 'Zo\'r! Bu kunni nishonlash kerak!'],
    protest: ['He-he… bu dalil menga ham to\'g\'ri keladi-a? Qiziq…', 'Hazillashyapsizmi? Bu hammasi emas-ku!'],
    confess: (c) => [`He-he… bu safar hazil chiqmadi, shekilli.`, `${capital(c.motive)}. ${capital(c.item)} — shu yerda, mana.`],
  },
  {
    id: 'grumpy',
    name: 'jahldor',
    icon: '😠',
    alibi: (a) => `Vaqtimni olmang! ${capital(a.time)} men ${a.where} edim. Boshqa savol yo'qmi?!`,
    cleared: ['Hmph. Boshidanoq aytgandim.', 'Yaxshi. Endi ishimga qaytsam bo\'ladimi?'],
    protest: ['Xo\'sh?! Menga mos kelsa nima bo\'pti?!', 'Bu dalil bilan meni ayblaysizmi? Kulgili!'],
    confess: (c) => [`Eh, bo'ldi! Ha, men!`, `${capital(c.motive)}. ${capital(c.item)}ni olgan menman. Mamnunmisiz endi?`],
  },
];

export const ALIBI_TIMES = ['kechqurun soat 7 da', 'soat 8 larda', 'tushdan keyin', 'ertalab soat 9 da', 'yarim tunda', 'kechki ovqat paytida'];
export const ALIBI_PLACES = ['uyda', 'choyxonada', 'bozorda', 'kutubxonada', "bog'da", 'bekatda', "do'stimnikida", 'ishxonada'];
export const MOTIVES = [
  "qarzimni to'lashim kerak edi",
  "Soya menga katta pul va'da qildi",
  'uni bir ko\'rib, o\'zimga olib qo\'ygim keldi',
  "egasidan o'ch olmoqchi edim — u meni xafa qilgan",
  "uni sotib, o'z do'konimni ochmoqchi edim",
  "Soya buni bajarmasam, sirimni ochaman dedi",
];
