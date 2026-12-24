// Qo'qon — ko'prik va fonar. Mantiq: holat, o'tish, cheklovlar, eng tez yechim (Dijkstra). (SVU)
//
// Har kim o'z tezligida yuradi, birga o'tganlar sekinrog'ining tezligida. Fonarsiz o'tib bo'lmaydi, fonar bitta.
// Fonardagi moy cheklangan: umumiy vaqt chegaradan oshsa — fonar o'chadi.

/** Guruh o'ta oladimi. Qaytaradi xato matni yoki null. */
export function groupError(level, group) {
  if (!group.length) return "Ko'prikka kamida bir kishini chiqaring";
  if (group.length > level.cap) return `Ko'prik bir vaqtda ${level.cap} kishidan ortig'ini ko'tarmaydi`;
  for (const id of group) {
    const p = level.people[id];
    if (p.notAlone && group.length === 1) return `${p.name} yolg'iz o'ta olmaydi — u qorong'idan qo'rqadi`;
  }
  for (const r of level.rules || []) {
    if (r.type === 'together' && group.includes(r.a) && !group.includes(r.b)) return r.text || 'Qoida buzildi';
    if (r.type === 'apart' && group.includes(r.a) && group.includes(r.b)) return r.text || 'Qoida buzildi';
  }
  return null;
}

export const timeOf = (level, group) => Math.max(...group.map((id) => level.people[id].t));

export function initial(level) {
  return { side: Object.fromEntries(Object.keys(level.people).map((id) => [id, 0])), lamp: 0, time: 0 };
}

export const isGoal = (level, st) => Object.keys(level.people).every((id) => st.side[id] === 1);

export function cross(level, st, group) {
  const err = groupError(level, group);
  if (err) return { ok: false, error: err };
  if (group.some((id) => st.side[id] !== st.lamp)) return { ok: false, error: "Fonar narigi tomonda — faqat fonar turgan tomondagilar o'ta oladi" };
  const side = { ...st.side };
  group.forEach((id) => (side[id] = 1 - st.lamp));
  const time = st.time + timeOf(level, group);
  return { ok: true, state: { side, lamp: 1 - st.lamp, time }, dark: time > level.limit };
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

/** Eng tez yechim (Dijkstra, vaqt bo'yicha; teng bo'lsa — kamroq o'tish). Qaytaradi { time, path } yoki null. */
export function solve(level, from = initial(level)) {
  const ids = Object.keys(level.people);
  const key = (st) => ids.map((id) => st.side[id]).join('') + st.lamp;
  const dist = new Map([[key(from), [from.time, 0]]]);
  const prev = new Map([[key(from), null]]);
  const open = [{ st: from, t: from.time, n: 0 }];
  while (open.length) {
    open.sort((a, b) => a.t - b.t || a.n - b.n);
    const { st, t, n } = open.shift();
    const k = key(st);
    const d = dist.get(k);
    if (d[0] !== t || d[1] !== n) continue;
    if (isGoal(level, st)) {
      const path = [];
      let kk = k;
      while (prev.get(kk)) {
        const p = prev.get(kk);
        path.unshift(p.group);
        kk = p.from;
      }
      return { time: t, path };
    }
    const here = ids.filter((id) => st.side[id] === st.lamp);
    for (const g of subsets(here, level.cap)) {
      const r = cross(level, st, g);
      if (!r.ok) continue;
      const nk = key(r.state);
      const nd = [r.state.time, n + 1];
      const old = dist.get(nk);
      if (old && (old[0] < nd[0] || (old[0] === nd[0] && old[1] <= nd[1]))) continue;
      dist.set(nk, nd);
      prev.set(nk, { from: k, group: g });
      open.push({ st: r.state, t: nd[0], n: nd[1] });
    }
  }
  return null;
}

// ------------------------------------------------------------------ darajalar

const P = (name, t, art, o = {}) => ({ name, t, art, ...o });

export const LEVELS = [
  {
    id: 'q1',
    title: "Uch yo'lovchi",
    story: "Tun. Daradan o'tadigan osma ko'prik tor — bir vaqtda faqat ikki kishi o'tadi. Fonar bitta, unda 8 daqiqalik moy qoldi.",
    cap: 2,
    limit: 8,
    people: { a: P("O'g'il", 1, 'ogil'), b: P('Qiz', 2, 'qiz'), c: P('Ota', 5, 'ota') },
  },
  {
    id: 'q2',
    title: '17 daqiqa',
    story: "To'rt kishi: biri chaqqon, biri juda sekin. Fonardagi moy roppa-rosa 17 daqiqaga yetadi. Mashhur jumboq — ko'pchilik 19 daqiqadan kamiga erisha olmaydi.",
    cap: 2,
    limit: 17,
    people: { a: P("O'g'il", 1, 'ogil'), b: P('Qiz', 2, 'qiz'), c: P('Ona', 5, 'ona'), d: P('Buvi', 10, 'buvi') },
  },
  {
    id: 'q3',
    title: "Qo'rqoq qiz",
    story: "Kichik qiz qorong'idan qo'rqadi: u ko'prikdan hech qachon yolg'iz o'tmaydi. Fonar moyi 17 daqiqaga yetadi.",
    cap: 2,
    limit: 17,
    people: { a: P('Qiz', 1, 'qiz2', { notAlone: true }), b: P("O'g'il", 2, 'ogil'), c: P('Ona', 4, 'ona'), d: P('Ota', 7, 'ota') },
  },
  {
    id: 'q4',
    title: 'Besh kishi',
    story: "Karvondagi besh kishi bir fonar bilan o'tishi kerak. Moy 29 daqiqaga yetadi.",
    cap: 2,
    limit: 29,
    people: { a: P("O'g'il", 1, 'ogil'), b: P('Qiz', 3, 'qiz'), c: P('Ona', 6, 'ona'), d: P('Ota', 8, 'ota'), e: P('Buvi', 12, 'buvi') },
  },
  {
    id: 'q5',
    title: "Mustahkam ko'prik",
    story: "Bu ko'prik mustahkamroq — uch kishini ko'taradi. Lekin yo'lovchilar ham ko'p: olti kishi. Moy 21 daqiqaga yetadi.",
    cap: 3,
    limit: 21,
    people: { a: P("O'g'il", 1, 'ogil'), b: P('Qiz', 2, 'qiz'), c: P('Savdogar', 4, 'savdogar'), d: P('Ona', 6, 'ona'), e: P('Ota', 9, 'ota'), f: P('Buvi', 12, 'buvi') },
  },
  {
    id: 'q6',
    title: 'Arazlashgan aka-singil',
    story: "Aka bilan singil urishib qolishdi — endi ko'prikdan birga o'tishmaydi. Ular eng chaqqonlar edi! Moy 37 daqiqaga yetadi.",
    cap: 2,
    limit: 37,
    people: { a: P('Aka', 1, 'ogil'), b: P('Singil', 2, 'qiz'), e: P('Savdogar', 4, 'savdogar'), c: P('Ona', 5, 'ona'), d: P('Ota', 8, 'ota'), g: P('Buvi', 10, 'buvi') },
    rules: [{ type: 'apart', a: 'a', b: 'b', text: "Aka bilan singil arazlashgan — ular ko'prikdan birga o'tmaydi", short: "Aka + singil birga o'tmaydi" }],
  },
  {
    id: 'q7',
    title: "Qo'qon tuni",
    story: "Karvonning hamma odami bir tunda o'tishi kerak. Yetti kishi, ko'prik ikki kishini ko'taradi. Aka-singil hamon arazda, buvi esa faqat o'g'li — ota bilan o'tadi. Moy 50 daqiqaga yetadi.",
    cap: 2,
    limit: 50,
    boss: true,
    people: { a: P('Aka', 1, 'ogil'), b: P('Singil', 2, 'qiz'), c: P('Savdogar', 4, 'savdogar'), d: P('Ona', 5, 'ona'), e: P('Ota', 7, 'ota'), f: P('Qorovul', 9, 'qorovul'), g: P('Buvi', 13, 'buvi') },
    rules: [
      { type: 'apart', a: 'a', b: 'b', text: "Aka bilan singil arazlashgan — ular ko'prikdan birga o'tmaydi", short: "Aka + singil birga o'tmaydi" },
      { type: 'together', a: 'g', b: 'e', text: "Buvi ko'prikdan faqat o'g'li — ota bilan o'tadi", short: 'Buvi faqat ota bilan o\'tadi' },
    ],
  },
];

/** Eng tez yechim: vaqt (daqiqa) va o'tishlar soni — testlar Dijkstra bilan tekshiradi. */
export const BEST = { q1: 3, q2: 5, q3: 5, q4: 7, q5: 5, q6: 9, q7: 11 };
export const FASTEST = { q1: 8, q2: 17, q3: 17, q4: 29, q5: 21, q6: 37, q7: 50 };
