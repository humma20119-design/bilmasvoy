// Ish (jinoyat) tuzuvchi. Bir xil urug' — bir xil ish: gumonlanuvchilar, dalillar va jumboqlar.
//
// G'oya: aybdorning ko'rinadigan belgilari bor (ko'zoynak, bosh kiyim, sharf, kiyim rangi). Har bir jumboq
// bitta dalilni ochadi ("Aybdor ko'zoynak taqadi"). Dalillar birgalikda aybdorni yagona qilib ko'rsatadi,
// va ularning har biri kerak: bittasini olib tashlasangiz, gumonlanuvchi ikkita qoladi.
import { makeRng, seedOf } from './rng.js';
import { MEN, WOMEN, JOBS, COLORS, BOOL_TRAITS, PLACES, PLACE_IN, ITEMS, RANDOM_STORIES, clueText, PUZZLES, typesForRank, TEMPERS, ALIBI_TIMES, ALIBI_PLACES, MOTIVES } from './content.js';
import * as cipher from './puzzles/cipher.js';
import * as witness from './puzzles/witness.js';
import * as grid from './puzzles/grid.js';
import * as timeline from './puzzles/timeline.js';
import * as scene from './puzzles/scene.js';
import * as map from './puzzles/map.js';
import * as safe from './puzzles/safe.js';
import * as diff from './puzzles/diff.js';
import * as memory from './puzzles/memory.js';
import * as scale from './puzzles/scale.js';
import * as sequence from './puzzles/sequence.js';
import * as matrix from './puzzles/matrix.js';

export const SOLVERS = { cipher, witness, grid, timeline, scene, map, safe, diff, memory, scale, sequence, matrix };

/** Dalil gumonlanuvchiga mos keladimi. */
export function fits(s, c) {
  if (c.trait === 'color') return s.color === c.value;
  if (c.trait === 'notColor') return s.color !== c.value;
  return s[c.trait] === c.value;
}

function atomsFor(culprit) {
  const atoms = BOOL_TRAITS.map((t) => ({ trait: t, value: culprit[t] }));
  return { bools: atoms, color: { trait: 'color', value: culprit.color }, notColors: COLORS.filter((c) => c.id !== culprit.color).map((c) => ({ trait: 'notColor', value: c.id })) };
}

/** Dalillar to'plamini tanlaydi: k ta, bir-biriga zid emas. */
function chooseClues(rng, culprit, k) {
  const { bools, color, notColors } = atomsFor(culprit);
  for (let tries = 0; tries < 50; tries++) {
    const useEq = k <= 3 && rng.chance(0.4);
    const pool = useEq ? [...bools, color] : [...bools, ...notColors];
    if (pool.length < k) continue;
    return rng.sample(pool, k);
  }
  return rng.sample([...bools, ...notColors], k);
}

/** Dalil j ni buzadigan (faqat shu dalilga mos kelmaydigan) belgi o'zgarishi. */
function violate(rng, s, c, clues) {
  if (BOOL_TRAITS.includes(c.trait)) s[c.trait] = !c.value;
  else if (c.trait === 'color') s.color = rng.pick(COLORS.filter((x) => x.id !== c.value)).id;
  else s.color = c.value; // notColor
  // Rang o'zgarganda boshqa rang dalillari buzilmasin (faqat j buzilsin).
  return clues.every((o) => o === c || fits(s, o));
}

const sig = (s) => `${+s.glasses}${+s.hat}${+s.scarf}${s.color}`;

function makeSuspects(rng, n, k) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const culprit = { glasses: rng.chance(0.5), hat: rng.chance(0.5), scarf: rng.chance(0.5), color: rng.pick(COLORS).id };
    const clues = chooseClues(rng, culprit, k);
    const used = new Set(clues.map((c) => (c.trait === 'notColor' ? 'color' : c.trait)));
    const free = (s) => {
      for (const t of BOOL_TRAITS) if (!used.has(t)) s[t] = rng.chance(0.5);
      if (!used.has('color')) s.color = rng.pick(COLORS).id;
      return s;
    };
    const others = [];
    let ok = true;
    // Har bir dalil uchun — faqat shu dalil bilan chiqarib tashlanadigan bitta gumonlanuvchi.
    for (const c of clues) {
      let made = null;
      for (let t = 0; t < 30 && !made; t++) {
        const s = free({ ...culprit });
        if (!violate(rng, s, c, clues)) continue;
        if (sig(s) === sig(culprit) || others.some((o) => sig(o) === sig(s))) continue;
        made = s;
      }
      if (!made) {
        ok = false;
        break;
      }
      others.push(made);
    }
    if (!ok || others.length > n - 1) continue;
    // Qolganlari — kamida bitta dalilga mos kelmaydi.
    for (let t = 0; others.length < n - 1 && t < 300; t++) {
      const s = { glasses: rng.chance(0.5), hat: rng.chance(0.5), scarf: rng.chance(0.5), color: rng.pick(COLORS).id };
      if (clues.every((c) => fits(s, c))) continue;
      if (sig(s) === sig(culprit) || others.some((o) => sig(o) === sig(s))) continue;
      others.push(s);
    }
    if (others.length < n - 1) continue;
    const all = rng.shuffle([culprit, ...others]);
    return { list: all, culprit: all.indexOf(culprit), clues };
  }
  throw new Error('case: gumonlanuvchilar tuzilmadi');
}

function people(rng, count) {
  const pool = rng.shuffle([...MEN.map((name) => ({ name, male: true })), ...WOMEN.map((name) => ({ name, male: false }))]);
  return pool.slice(0, count);
}

/**
 * Ishni tuzadi.
 * spec: { id, title, story, item, d, n, steps: ['cipher', …], boss? }
 */
export function buildCase(spec, seed = spec.id) {
  const rng = makeRng(seedOf(`izquvar:${seed}`));
  const k = spec.steps.length;
  const { list, culprit, clues } = makeSuspects(rng.fork('suspects'), spec.n, k);
  const folk = people(rng.fork('people'), spec.n + 16);
  const jobs = rng.shuffle(JOBS);
  const suspects = list.map((s, i) => ({
    ...s,
    ...folk[i],
    job: jobs[i % jobs.length],
    skin: rng.int(0, 3),
    hair: rng.int(0, 3),
    face: rng.int(0, 2),
  }));
  // Fe'l-atvor va alibi alohida urug'dan — jumboqlar o'zgarmasin.
  const prng0 = rng.fork('persona');
  const tempers = prng0.shuffle(TEMPERS.map((t) => t.id));
  suspects.forEach((s, i) => {
    s.temper = tempers[i % tempers.length];
    s.alibi = { time: prng0.pick(ALIBI_TIMES), where: prng0.pick(ALIBI_PLACES), job: s.job };
  });
  const motive = prng0.pick(MOTIVES);
  const witnesses = folk.slice(spec.n).map((p) => p.name);
  const place = spec.place || rng.pick(PLACES);
  const order = rng.shuffle([...clues.keys()]);
  let w = 0;
  const takeNames = (m) => {
    const out = witnesses.slice(w, w + m);
    w += m;
    return out.length === m ? out : rng.sample(witnesses, m);
  };
  const steps = spec.steps.map((type, i) => {
    const clue = clues[order[i]];
    const text = clueText(clue);
    const d = Math.max(1, Math.min(5, spec.d - (i === 0 && spec.d > 1 ? 1 : 0)));
    const prng = rng.fork(`step${i}:${type}`);
    const decoys = falseClues(prng, suspects[culprit], text);
    let ctx = {};
    if (type === 'cipher') ctx = { clue: text, decoys };
    if (type === 'witness') ctx = { names: takeNames(5) };
    if (type === 'grid') {
      const places = [place, ...prng.sample(PLACES.filter((p) => p !== place), 4)];
      ctx = { names: takeNames(5), places: prng.shuffle(places.slice(0, d <= 1 ? 3 : d <= 3 ? 4 : 5)), crimePlace: place };
    }
    if (type === 'scene') ctx = { witness: `Qorovul ${takeNames(1)[0]}` };
    const puzzle = SOLVERS[type].generate(prng, d, ctx);
    return { type, d, clue, clueText: text, puzzle, title: PUZZLES[type].name };
  });
  return {
    id: spec.id,
    seed,
    title: spec.title,
    story: spec.story || rng.pick(RANDOM_STORIES)(spec.item, PLACE_IN[place]),
    item: spec.item,
    place,
    d: spec.d,
    boss: Boolean(spec.boss),
    motive,
    suspects,
    culprit,
    steps,
  };
}

/** Aybdorga to'g'ri kelmaydigan dalil matnlari (shifr variantlari uchun). */
function falseClues(rng, culprit, truth) {
  const out = [];
  for (const t of BOOL_TRAITS) out.push({ trait: t, value: !culprit[t] });
  for (const c of COLORS) if (c.id !== culprit.color) out.push({ trait: 'color', value: c.id });
  out.push({ trait: 'notColor', value: culprit.color });
  return rng.shuffle(out.map(clueText).filter((x) => x !== truth));
}

/** Ochilgan dalillarga mos keladigan gumonlanuvchilar. */
export function remaining(c, solvedSteps) {
  return c.suspects.map((s, i) => i).filter((i) => solvedSteps.every((j) => fits(c.suspects[i], c.steps[j].clue)));
}

/** Kunlik va tasodifiy ishlar uchun spesifikatsiya. */
export function randomSpec(seed, rankIndex, label) {
  const rng = makeRng(seedOf(`spec:${seed}`));
  // Unvon oshgan sari: qiyinlik, jumboqlar soni, gumonlanuvchilar va jumboq turlari ko'payadi.
  const d = Math.min(5, 1 + Math.floor(rankIndex * 0.7));
  const k = Math.min(6, 2 + Math.floor(rankIndex / 1.4));
  const steps = rng.sample(typesForRank(rankIndex), k);
  return {
    id: seed,
    title: label || rng.pick(['Tungi mehmon', "G'oyib bo'lgan sovg'a", 'Ochiq qolgan eshik', 'Sirli qadam izlari', "Yarim tundagi qo'ng'iroq", "Unutilgan qo'lqop", 'Qorong\'i hovli', 'Ikkinchi kalit']),
    item: rng.pick(ITEMS),
    d,
    n: Math.min(8, Math.max(k + 1, 4 + Math.floor(rankIndex / 1.2))),
    steps,
  };
}
