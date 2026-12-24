// Samarqand — daryodan o'tish. Mantiq (grafikasiz): holat, qoidalar, eng qisqa yechim (BFS). (SVU)
//
// Holat: har bir qahramon chap (0) yoki o'ng (1) qirg'oqda, sal ham qaysidir qirg'oqda.
// Har bir suzishdan keyin ikkala qirg'oq va sal ichidagilar qoidalar bo'yicha tekshiriladi.

/** Qoida turlari:
 *  pair:      a guruhidan kimdir va b guruhidan kimdir birga, unless guruhidan hech kim yo'q — mumkin emas
 *  outnumber: a teglilar bor joyda b teglilar ulardan ko'p bo'lsa — mumkin emas
 */
export function breaks(level, group) {
  const has = (ids) => ids.some((id) => group.includes(id));
  for (const r of level.rules) {
    if (r.type === 'pair') {
      const a = r.a.filter((id) => group.includes(id));
      const b = r.b.filter((id) => group.includes(id));
      if (a.length && b.length && !has(r.unless || [])) return { rule: r, who: [a[0], b[0]] };
    } else if (r.type === 'outnumber') {
      const a = group.filter((id) => level.cast[id].tag === r.a).length;
      const b = group.filter((id) => level.cast[id].tag === r.b).length;
      if (a > 0 && b > a) return { rule: r, who: group.filter((id) => level.cast[id].tag === r.b).slice(0, 1) };
    }
  }
  return null;
}

const ids = (level) => Object.keys(level.cast);

/** Holat kaliti: qahramonlar joylashuvi bitlari + sal tomoni. */
export function keyOf(level, st) {
  return ids(level).map((id) => st.side[id]).join('') + st.boat;
}

export function initial(level) {
  return { side: Object.fromEntries(ids(level).map((id) => [id, 0])), boat: 0 };
}

export function isGoal(level, st) {
  return ids(level).every((id) => st.side[id] === 1);
}

/** Suzishni tekshiradi. Qaytaradi: { ok, error, state, broken } */
export function cross(level, st, riders) {
  const all = ids(level);
  if (!riders.length) return { ok: false, error: "Salga kamida bir kishini o'tkazing" };
  if (riders.length > level.cap) return { ok: false, error: `Salga ${level.cap} tadan ortiq sig'maydi` };
  if (riders.some((id) => st.side[id] !== st.boat)) return { ok: false, error: "Faqat sal turgan qirg'oqdagilar chiqa oladi" };
  if (!riders.some((id) => level.cast[id].rows)) return { ok: false, error: 'Salni boshqaradigan odam yo\'q' };
  if (level.maxWeight) {
    const w = riders.reduce((t, id) => t + (level.cast[id].weight || 0), 0);
    if (w > level.maxWeight) return { ok: false, error: `Sal ${level.maxWeight} kg dan ortig'ini ko'tarmaydi (hozir ${w} kg)` };
  }
  const next = { side: { ...st.side }, boat: 1 - st.boat };
  riders.forEach((id) => (next.side[id] = next.boat));
  // Tekshiruv: sal ichida, qolgan qirg'oqda va yetib borilgan qirg'oqda
  const groups = [
    { where: 'sal', list: riders },
    { where: st.boat === 0 ? 'beri' : 'narigi', list: all.filter((id) => next.side[id] === st.boat) },
    { where: next.boat === 0 ? 'beri' : 'narigi', list: all.filter((id) => next.side[id] === next.boat) },
  ];
  for (const g of groups) {
    const b = breaks(level, g.list);
    if (b) return { ok: true, state: next, broken: { ...b, where: g.where } };
  }
  return { ok: true, state: next, broken: null };
}

function subsets(list, max) {
  const out = [];
  const rec = (i, cur) => {
    if (cur.length) out.push(cur);
    if (cur.length === max) return;
    for (let j = i; j < list.length; j++) rec(j + 1, [...cur, list[j]]);
  };
  rec(0, []);
  return out;
}

/** Eng qisqa yechim (BFS). from — boshlang'ich holat (maslahat uchun joriy holatdan ham). */
export function solve(level, from = initial(level)) {
  const start = keyOf(level, from);
  const prev = new Map([[start, null]]);
  const queue = [from];
  while (queue.length) {
    const st = queue.shift();
    if (isGoal(level, st)) {
      const path = [];
      let k = keyOf(level, st);
      while (prev.get(k)) {
        const p = prev.get(k);
        path.unshift(p.riders);
        k = p.from;
      }
      return path;
    }
    const here = ids(level).filter((id) => st.side[id] === st.boat);
    for (const riders of subsets(here, level.cap)) {
      const r = cross(level, st, riders);
      if (!r.ok || r.broken) continue;
      const k = keyOf(level, r.state);
      if (prev.has(k)) continue;
      prev.set(k, { from: keyOf(level, st), riders });
      queue.push(r.state);
    }
  }
  return null;
}

// ------------------------------------------------------------------ darajalar

const P = (name, o = {}) => ({ name, ...o });
const FAMILY = () => ({
  ota: P('Ota', { rows: true, art: 'ota' }),
  ona: P('Ona', { rows: true, art: 'ona' }),
  o1: P("O'g'il", { art: 'ogil' }),
  o2: P("O'g'il", { art: 'ogil2' }),
  q1: P('Qiz', { art: 'qiz' }),
  q2: P('Qiz', { art: 'qiz2' }),
  qor: P('Qorovul', { rows: true, art: 'qorovul' }),
  ogri: P("O'g'ri", { art: 'ogri' }),
});
const FAMILY_RULES = (kin = ['ota', 'ona', 'o1', 'o2', 'q1', 'q2']) => [
  { type: 'pair', a: ['ota'], b: ['q1', 'q2'], unless: ['ona'], text: "Ona yo'q joyda ota qizlar bilan qolmaydi", short: "Ota + qizlar — faqat ona bilan" },
  { type: 'pair', a: ['ona'], b: ['o1', 'o2'], unless: ['ota'], text: "Ota yo'q joyda ona o'g'illar bilan qolmaydi", short: "Ona + o'g'illar — faqat ota bilan" },
  { type: 'pair', a: ['ogri'], b: kin, unless: ['qor'], text: "Qorovul yo'q joyda o'g'ri oila a'zolari bilan qolmaydi", short: "O'g'ri + oila — faqat qorovul bilan" },
];

export const LEVELS = [
  {
    id: 's1',
    title: "Cho'pon va bo'ri",
    story: "Cho'pon bozordan qo'lga o'rgatilgan bo'ri bolasi, echki va karam olib qaytyapti. Hammasini daryoning narigi qirg'og'iga o'tkazing.",
    cap: 2,
    cast: {
      chopon: P("Cho'pon", { rows: true, art: 'chopon' }),
      bori: P("Bo'ri", { art: 'bori' }),
      echki: P('Echki', { art: 'echki' }),
      karam: P('Karam', { art: 'karam' }),
    },
    rules: [
      { type: 'pair', a: ['bori'], b: ['echki'], unless: ['chopon'], text: "Cho'pon yo'q joyda bo'ri echkiga tashlanadi", short: "Bo'ri + echki — faqat cho'pon bilan" },
      { type: 'pair', a: ['echki'], b: ['karam'], unless: ['chopon'], text: "Cho'pon yo'q joyda echki karamni yeb qo'yadi", short: "Echki + karam — faqat cho'pon bilan" },
    ],
    notes: ["Salda 2 o'rin", "Salni faqat cho'pon boshqaradi"],
  },
  {
    id: 's2',
    title: 'Savdogarlar va qaroqchilar',
    story: "Uch savdogar va uch qaroqchi bitta salda daryodan o'tadi. Qaroqchilar ko'p bo'lib qolgan joyda savdogarlarni talab ketadi.",
    cap: 2,
    cast: {
      s1: P('Savdogar', { rows: true, tag: 'savdogar', art: 'savdogar' }),
      s2: P('Savdogar', { rows: true, tag: 'savdogar', art: 'savdogar2' }),
      s3: P('Savdogar', { rows: true, tag: 'savdogar', art: 'savdogar3' }),
      q1: P('Qaroqchi', { rows: true, tag: 'qaroqchi', art: 'qaroqchi' }),
      q2: P('Qaroqchi', { rows: true, tag: 'qaroqchi', art: 'qaroqchi2' }),
      q3: P('Qaroqchi', { rows: true, tag: 'qaroqchi', art: 'qaroqchi3' }),
    },
    rules: [{ type: 'outnumber', a: 'savdogar', b: 'qaroqchi', text: "Qirg'oqda yoki salda qaroqchilar savdogarlardan ko'p bo'lib qoldi — talab ketishdi", short: "Qaroqchilar savdogarlardan ko'p bo'lmasin (savdogar bor joyda)" }],
    notes: ["Salda 2 o'rin", 'Hamma salni boshqara oladi'],
  },
  {
    id: 's3',
    title: "Og'ir sal",
    story: "Oila qo'yini bozorga olib ketyapti. Sal eski — 80 kilogrammdan og'irini ko'tarmaydi.",
    cap: 2,
    maxWeight: 80,
    cast: {
      ota: P('Ota', { rows: true, weight: 80, art: 'ota' }),
      ona: P('Ona', { rows: true, weight: 60, art: 'ona' }),
      o1: P("O'g'il", { rows: true, weight: 30, art: 'ogil' }),
      q1: P('Qiz', { rows: true, weight: 30, art: 'qiz' }),
      qoy: P("Qo'y", { weight: 30, art: 'qoy' }),
    },
    rules: [],
    notes: ["Salda 2 o'rin", 'Sal 80 kg dan og\'irini ko\'tarmaydi', "Qo'y salni boshqarmaydi"],
  },
  {
    id: 's4',
    title: 'Ikki eshkakchi',
    story: "Yana o'sha uch savdogar va uch qaroqchi. Bu safar eshkak eshishni faqat ikkitasi biladi: bitta savdogar va bitta qaroqchi.",
    cap: 2,
    cast: {
      s1: P('Savdogar', { rows: true, tag: 'savdogar', art: 'savdogar', badge: 'eshkak' }),
      s2: P('Savdogar', { tag: 'savdogar', art: 'savdogar2' }),
      s3: P('Savdogar', { tag: 'savdogar', art: 'savdogar3' }),
      q1: P('Qaroqchi', { rows: true, tag: 'qaroqchi', art: 'qaroqchi', badge: 'eshkak' }),
      q2: P('Qaroqchi', { tag: 'qaroqchi', art: 'qaroqchi2' }),
      q3: P('Qaroqchi', { tag: 'qaroqchi', art: 'qaroqchi3' }),
    },
    rules: [{ type: 'outnumber', a: 'savdogar', b: 'qaroqchi', text: "Qirg'oqda yoki salda qaroqchilar savdogarlardan ko'p bo'lib qoldi — talab ketishdi", short: "Qaroqchilar savdogarlardan ko'p bo'lmasin (savdogar bor joyda)" }],
    notes: ["Salda 2 o'rin", 'Salni faqat eshkakli ikkitasi boshqaradi'],
  },
  {
    id: 's5',
    title: 'Oila, qorovul va o\'g\'ri',
    story: "Ota, ona, ikki o'g'il, ikki qiz, qorovul va qo'lga olingan o'g'ri. Mashhur yapon IQ testi — kattalar ham qiynaladi.",
    cap: 2,
    cast: FAMILY(),
    rules: FAMILY_RULES(),
    notes: ["Salda 2 o'rin", 'Salni ota, ona va qorovul boshqaradi'],
  },
  {
    id: 's6',
    title: 'Buvijon ham ketyapti',
    story: "Oilaga buvi qo'shildi. Buvi salni boshqara olmaydi, o'g'ri esa uning yonida ham qorovulsiz qolmasligi kerak.",
    cap: 2,
    cast: { ...FAMILY(), buvi: P('Buvi', { art: 'buvi' }) },
    rules: FAMILY_RULES(['ota', 'ona', 'o1', 'o2', 'q1', 'q2', 'buvi']),
    notes: ["Salda 2 o'rin", 'Salni ota, ona va qorovul boshqaradi'],
  },
  {
    id: 's7',
    title: "Katta ko'ch",
    story: "Oila butunlay ko'chib o'tyapti: iti va mushugi ham bor. It bilan mushuk kattalar yo'q joyda urishib ketadi.",
    cap: 2,
    boss: true,
    cast: { ...FAMILY(), it: P('It', { art: 'it' }), mushuk: P('Mushuk', { art: 'mushuk' }) },
    rules: [
      ...FAMILY_RULES(),
      { type: 'pair', a: ['it'], b: ['mushuk'], unless: ['ota', 'ona', 'qor'], text: "Kattalar yo'q joyda it bilan mushuk urishib ketdi", short: 'It + mushuk — faqat katta odam bilan' },
    ],
    notes: ["Salda 2 o'rin", 'Salni ota, ona va qorovul boshqaradi'],
  },
];

/** Har bir darajaning eng qisqa yechimi (qadamlar soni). Testlar buni BFS bilan tekshiradi. */
export const BEST = { s1: 7, s2: 11, s3: 11, s4: 13, s5: 17, s6: 19, s7: 21 };
