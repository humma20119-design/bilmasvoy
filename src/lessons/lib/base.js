// Darslar uchun umumiy mexanika: masala yaratish, xatoni aniqlash, "Qayerda adashdim?" tanlovlari.
//
// def:
//   misconceptions: [{ id, kinds, op?, when?(p), result(p), where, think(p), hint(p) }]
//   correct(p)                          — to'g'ri javob qiymati
//   makeProblem(kind, int, opts, op)    — { op, ...sonlar }; op — majburiy xato talab qilgan amal (yoki null)
//   think(p)                            — to'g'ri yechimdagi fikrlash qadamlari
//   whereExtra(p)                       — qo'shimcha chalg'ituvchi tanlov matni
//   same(r, ans)                        — xato javob o'quvchi javobiga mosmi

export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickKind(rng, weights) {
  const entries = Object.entries(weights);
  let x = rng() * entries.reduce((t, [, w]) => t + w, 0);
  for (const [k, w] of entries) {
    if ((x -= w) < 0) return k;
  }
  return entries[0][0];
}

export function makeTools(def) {
  const find = (misId) => def.misconceptions.find((m) => m.id === misId) || null;
  const applies = (m, p) => m.kinds.includes(p.kind) && (!m.op || m.op === p.op) && (!m.when || m.when(p));

  /**
   * Shu masalada ishlatsa bo'ladigan xatolar: javobi to'g'ri javobdan va boshqa mos xatolarning
   * javoblaridan farq qiladi. Ikki xato bir xil javob bersa, o'quvchining xatosini aniq aniqlab
   * bo'lmaydi — bunday xatolar bu masalada ishlatilmaydi.
   */
  function applicable(p) {
    const right = def.correct(p);
    const list = def.misconceptions.filter((m) => applies(m, p)).map((m) => ({ m, r: m.result(p) }));
    return list
      .filter(({ m, r }) => !def.same(r, right) && !list.some((o) => o.m !== m && def.same(o.r, r)))
      .map(({ m }) => m);
  }

  function generate(rng = Math.random, opts = {}) {
    const allowed = opts.kinds || { mashq: 1 };
    const forced = opts.forceMis ? find(opts.forceMis) : null;
    let kind = opts.kind || pickKind(rng, allowed);
    if (forced && !forced.kinds.includes(kind)) kind = forced.kinds.find((k) => k in allowed) || forced.kinds[0];
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    for (let attempt = 0; attempt < 200; attempt++) {
      const p = { kind, ...def.makeProblem(kind, int, opts, forced?.op || null) };
      if (forced) {
        if (!applicable(p).includes(forced)) continue;
        return { ...p, mis: forced.id, shown: forced.result(p) };
      }
      const candidates = applicable(p);
      if (rng() < (opts.pCorrect ?? 0.25) || candidates.length === 0) return { ...p, mis: null, shown: def.correct(p) };
      const m = candidates[int(0, candidates.length - 1)];
      return { ...p, mis: m.id, shown: m.result(p) };
    }
    // Juda kam uchraydigan holat: majburiy xatoga mos masala topilmadi — oddiy masala.
    return generate(rng, { ...opts, forceMis: null });
  }

  function diagnose(p, ans) {
    for (const m of applicable(p)) {
      if (def.same(m.result(p), ans)) return m;
    }
    return null;
  }

  function whereOptions(p, rng = Math.random) {
    const right = find(p.mis);
    const others = def.misconceptions
      .filter((m) => m.kinds.includes(p.kind) && (!m.op || m.op === p.op) && m.where !== right.where)
      .map((m) => m.where);
    const pool = [...new Set([...shuffle(others, rng), def.whereExtra(p)])].slice(0, 2);
    return shuffle([{ id: 'right', text: right.where }, ...pool.map((text, i) => ({ id: `w${i}`, text }))], rng);
  }

  function reasoning(p) {
    const m = find(p.mis);
    return m ? m.think(p) : def.think(p);
  }

  return { generate, diagnose, whereOptions, reasoning, findMisconception: find, applies, applicable };
}

/** "Nega?" bosqichidagi umumiy tugmalar: tanlovlar aralashtiriladi. */
export function whyOptions(list) {
  return (p, rng = Math.random) => shuffle(typeof list === 'function' ? list(p) : list, rng);
}

/** Ikki tanlovli aniqlashtiruvchi savol tugmalari. */
export const YES_NO = [
  { id: 'yes', text: 'Ha' },
  { id: 'no', text: "Yo'q" },
];
