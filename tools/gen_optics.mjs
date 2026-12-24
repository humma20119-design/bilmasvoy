// «Ulug'bek rasadxonasi» darajalarini yaratadi va tekshiradi: har biri yechiladi va yechimi yagona. (SVU)
// Ishga tushirish: node tools/gen_optics.mjs  → public/app/karvon/optics-levels.js
import { writeFile, readFile } from 'node:fs/promises';
import { trace, solved, solve, placementKey, DIRS } from '../public/app/karvon/optics.js';

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const K = (x, y) => `${x},${y}`;

function build(spec, rnd) {
  const { w, h } = spec;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pickOf = (arr) => arr[Math.floor(rnd() * arr.length)];
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const occ = new Map(); // katak → nima turibdi
  const onPath = new Set();
  const level = { w, h, src: [], tgt: [], walls: [], owls: [], fixed: [], doors: [], inv: { m: 0, p: 0, f: {} } };
  const sol = [];
  const beams = [];
  // Manbalar — chetda, ichkariga qaragan
  for (const c of spec.srcColors) {
    for (let tries = 0; tries < 40; tries++) {
      const side = ri(0, 3);
      const x = side === 0 ? 0 : side === 1 ? w - 1 : ri(1, w - 2);
      const y = side === 2 ? 0 : side === 3 ? h - 1 : ri(1, h - 2);
      const d = side === 0 ? 'R' : side === 1 ? 'L' : side === 2 ? 'D' : 'U';
      if (occ.has(K(x, y))) continue;
      occ.set(K(x, y), 'src');
      level.src.push({ x, y, d, c });
      beams.push({ x, y, dx: DIRS[d][0], dy: DIRS[d][1], c, cells: [] });
      break;
    }
  }
  if (level.src.length !== spec.srcColors.length) return null;
  const walk = (b, steps) => {
    const cells = [];
    let { x, y } = b;
    for (let s = 0; s < steps; s++) {
      x += b.dx;
      y += b.dy;
      if (!inside(x, y)) return null;
      const o = occ.get(K(x, y));
      if (o) return null;
      cells.push([x, y]);
    }
    return cells;
  };
  const left = [...spec.pieces];
  while (left.length) {
    // shisha faqat oq nurga qo'yiladi; oq nur bo'lmasa — avval boshqa narsa
    const canF = beams.some((x) => x.c === 'w');
    const choices = left.filter((p) => canF || !p.startsWith('f'));
    if (!choices.length) return null;
    const pc = pickOf(choices);
    left.splice(left.indexOf(pc), 1);
    let ok = false;
    for (let tries = 0; tries < 60 && !ok; tries++) {
      const cand = pc.startsWith('f') ? beams.filter((b) => b.c === 'w') : beams;
      if (!cand.length) return null;
      const b = pickOf(cand);
      const cells = walk(b, ri(1, 4));
      if (!cells) continue;
      const [px, py] = cells[cells.length - 1];
      if (onPath.has(K(px, py))) continue; // boshqa nur yo'liga narsa qo'ymaymiz
      const t = pc[0];
      const o = rnd() < 0.5 ? '/' : '\\';
      const out = [];
      if (t === 'f') out.push({ dx: b.dx, dy: b.dy, c: pc.split(':')[1] });
      else {
        const [rx, ry] = o === '/' ? [-b.dy, -b.dx] : [b.dy, b.dx];
        out.push({ dx: rx, dy: ry, c: b.c });
        if (t === 'p') out.push({ dx: b.dx, dy: b.dy, c: b.c });
      }
      // har bir chiqish yo'nalishida kamida bitta bo'sh katak bo'lsin
      if (!out.every((d) => inside(px + d.dx, py + d.dy) && !occ.has(K(px + d.dx, py + d.dy)))) continue;
      cells.slice(0, -1).forEach(([x, y]) => onPath.add(K(x, y)));
      b.cells.push(...cells.slice(0, -1));
      const piece = t === 'f' ? { x: px, y: py, t, c: pc.split(':')[1] } : { x: px, y: py, t, o };
      occ.set(K(px, py), 'piece');
      sol.push(piece);
      if (t === 'f') level.inv.f[piece.c] = (level.inv.f[piece.c] || 0) + 1;
      else level.inv[t]++;
      beams.splice(beams.indexOf(b), 1, ...out.map((d) => ({ x: px, y: py, ...d, cells: [] })));
      ok = true;
    }
    if (!ok) return null;
  }
  // Har bir nur oxiriga nishon
  for (const b of beams) {
    let placed = false;
    for (let tries = 0; tries < 30 && !placed; tries++) {
      const cells = walk(b, ri(1, 5));
      if (!cells) continue;
      const [tx, ty] = cells[cells.length - 1];
      if (onPath.has(K(tx, ty))) continue;
      cells.slice(0, -1).forEach(([x, y]) => onPath.add(K(x, y)));
      b.cells.push(...cells.slice(0, -1));
      occ.set(K(tx, ty), 'tgt');
      level.tgt.push({ x: tx, y: ty, c: b.c });
      b.tgt = level.tgt.length - 1;
      placed = true;
    }
    if (!placed) return null;
  }
  // Eshiklar: bir nishonning yo'lida eshik, kaliti — boshqa nishon
  for (let d = 0; d < (spec.doors || 0); d++) {
    const withCells = beams.filter((b) => b.cells.length && !level.doors.some((x) => x.lock === b.tgt));
    if (!withCells.length || level.tgt.length < 2) return null;
    const b = pickOf(withCells);
    const [dx, dy] = pickOf(b.cells);
    const keys = level.tgt.map((_, i) => i).filter((i) => i !== b.tgt && !level.doors.some((x) => x.key === i));
    if (!keys.length) return null;
    occ.set(K(dx, dy), 'door');
    onPath.delete(K(dx, dy));
    level.doors.push({ x: dx, y: dy, key: pickOf(keys), lock: b.tgt });
  }
  const free = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!occ.has(K(x, y)) && !onPath.has(K(x, y))) free.push([x, y]);
  const take = (n, near) => {
    const out = [];
    for (let i = 0; i < n && free.length; i++) {
      let pool = free;
      if (near) {
        const nearPath = free.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => onPath.has(K(x + a, y + c))));
        if (nearPath.length) pool = nearPath;
      }
      const c = pickOf(pool);
      free.splice(free.indexOf(c), 1);
      out.push(c);
    }
    return out;
  };
  level.owls = take(spec.owls || 0, true);
  level.fixed = take(spec.fixed || 0, true).map(([x, y]) => ({ x, y, t: 'm', o: rnd() < 0.5 ? '/' : '\\' }));
  level.walls = take(Math.round(free.length * (spec.walls || 0)), false);
  level.doors = level.doors.map(({ x, y, key }) => ({ x, y, key }));
  if (!Object.keys(level.inv.f).length) delete level.inv.f;
  return { level, sol };
}

function check(level, sol, budget, maxSols) {
  if (!solved(level, sol)) return null;
  if (solved(level, [])) return null;
  const r = solve(level, { max: maxSols + 1, budget });
  if (r.solutions.length > maxSols) return null;
  // Eng kam yechim ham zaxiradagi hamma narsani talab qiladi (ortiqcha narsa yo'q)
  if (r.solutions.some((x) => x.length !== sol.length)) return null;
  if (r.exhausted) {
    // Katta darajalar: kamroq narsali yechim yo'qligi to'liq tekshirilgan bo'lsa — qabul (soni noma'lum)
    if (r.depthReached < sol.length) return null;
    return { nodes: r.nodes, count: Math.max(1, r.solutions.length) + 1 };
  }
  if (!r.solutions.some((x) => placementKey(x) === placementKey(sol))) return null;
  return { nodes: r.nodes, count: r.solutions.length };
}

const SECTIONS = [
  {
    id: 'rs-oyna',
    name: 'Oynalar',
    specs: [
      { w: 5, h: 5, srcColors: ['w'], pieces: ['m'], walls: 0.15, owls: 0 },
      { w: 5, h: 5, srcColors: ['w'], pieces: ['m', 'm'], walls: 0.2, owls: 0 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['m', 'm'], walls: 0.15, fixed: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['m', 'm', 'm'], walls: 0.18, fixed: 1 },
      { w: 6, h: 7, srcColors: ['w'], pieces: ['m', 'm', 'm'], walls: 0.15, fixed: 2 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['m', 'm', 'm', 'm'], walls: 0.24, fixed: 2 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['m', 'm', 'm', 'm'], walls: 0.22, fixed: 3, owls: 1, boss: true },
    ],
  },
  {
    id: 'rs-prizma',
    name: 'Prizmalar',
    specs: [
      { w: 5, h: 6, srcColors: ['w'], pieces: ['p'], walls: 0.15, owls: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['p', 'm'], walls: 0.15, owls: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['p', 'm', 'm'], walls: 0.14, owls: 2 },
      { w: 6, h: 7, srcColors: ['w'], pieces: ['p', 'm', 'm'], walls: 0.12, owls: 2, fixed: 1 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['p', 'p', 'm'], walls: 0.12, owls: 2 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['p', 'p', 'm', 'm'], walls: 0.12, owls: 3, fixed: 1 },
      { w: 7, h: 8, srcColors: ['w'], pieces: ['p', 'p', 'm', 'm'], walls: 0.1, owls: 3, fixed: 2, boss: true },
    ],
  },
  {
    id: 'rs-rang',
    name: 'Rangli shishalar',
    specs: [
      { w: 5, h: 6, srcColors: ['w'], pieces: ['f:r', 'm'], walls: 0.15, owls: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['f:b', 'p', 'm'], walls: 0.14, owls: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['f:r', 'p', 'm'], walls: 0.12, owls: 2 },
      { w: 6, h: 7, srcColors: ['w'], pieces: ['f:r', 'f:b', 'p', 'm'], walls: 0.12, owls: 1 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['f:b', 'p', 'm', 'm'], walls: 0.12, owls: 2, fixed: 1 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['f:r', 'f:b', 'p', 'm', 'm'], walls: 0.1, owls: 2 },
      { w: 7, h: 8, srcColors: ['w'], pieces: ['f:r', 'f:b', 'p', 'p', 'm'], walls: 0.1, owls: 3, fixed: 1, boss: true },
    ],
  },
  {
    id: 'rs-eshik',
    name: 'Sirli eshiklar',
    specs: [
      { w: 6, h: 6, srcColors: ['w'], pieces: ['p', 'm'], walls: 0.12, owls: 1, doors: 1 },
      { w: 6, h: 6, srcColors: ['w'], pieces: ['p', 'm', 'm'], walls: 0.12, owls: 1, doors: 1 },
      { w: 6, h: 7, srcColors: ['w'], pieces: ['p', 'f:r', 'm'], walls: 0.12, owls: 2, doors: 1 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['p', 'p', 'm'], walls: 0.1, owls: 2, doors: 2 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['p', 'f:b', 'm', 'm'], walls: 0.1, owls: 2, doors: 1, fixed: 1 },
      { w: 7, h: 7, srcColors: ['w'], pieces: ['p', 'p', 'f:r', 'm'], walls: 0.1, owls: 2, doors: 2 },
      { w: 7, h: 8, srcColors: ['w'], pieces: ['p', 'p', 'f:r', 'm', 'm'], walls: 0.1, owls: 3, doors: 2, boss: true },
    ],
  },
  {
    id: 'rs-usta',
    name: 'Ustoz Ulug\'bek',
    specs: [
      { w: 6, h: 7, srcColors: ['w', 'r'], pieces: ['m', 'm'], walls: 0.12, owls: 1 },
      { w: 7, h: 7, srcColors: ['w', 'b'], pieces: ['p', 'm', 'm'], walls: 0.1, owls: 2 },
      { w: 7, h: 7, srcColors: ['w', 'w'], pieces: ['f:r', 'p', 'm', 'm'], walls: 0.1, owls: 2 },
      { w: 7, h: 7, srcColors: ['r', 'b'], pieces: ['p', 'p', 'm', 'm'], walls: 0.1, owls: 2, doors: 1 },
      { w: 7, h: 8, srcColors: ['w', 'r'], pieces: ['f:b', 'p', 'm', 'm', 'm'], walls: 0.1, owls: 2, doors: 1 },
      { w: 7, h: 8, srcColors: ['w', 'b'], pieces: ['f:r', 'p', 'p', 'm', 'm'], walls: 0.08, owls: 3, doors: 1, fixed: 1 },
      { w: 7, h: 8, srcColors: ['w', 'w'], pieces: ['f:r', 'f:b', 'p', 'm', 'm'], walls: 0.08, owls: 3, doors: 2, boss: true },
    ],
  },
];

const out = [];
let seed = 7001;
// Oraliq natijalar keshi: uzoq ish to'xtab qolsa, tayyor darajalar qayta hisoblanmaydi (spec o'zgarsa — kesh eskiradi)
const CACHE = process.env.OPTICS_CACHE || '/tmp/optics-cache.json';
let cache = {};
try {
  cache = JSON.parse(await readFile(CACHE, 'utf8'));
} catch {
  cache = {};
}
for (const [si, sec] of SECTIONS.entries()) {
  for (const [li, spec] of sec.specs.entries()) {
    const want = spec.pieces.length >= 5 ? 5 : spec.pieces.length >= 4 ? 8 : spec.pieces.length === 3 ? 15 : 25; // shuncha nomzoddan eng "chuqur"ini olamiz
    const cid = `${sec.id}${li + 1}`;
    const ck = JSON.stringify({ spec, seed });
    if (cache[cid]?.ck === ck) {
      out.push(cache[cid].row);
      seed = cache[cid].seedAfter;
      console.log(cid, 'keshdan');
      continue;
    }
    let best = null;
    let got = 0;
    for (let t = 0; t < 6000 && got < want; t++) {
      const rnd = mulberry32(seed++);
      const g = build(spec, rnd);
      if (!g) continue;
      const maxSols = spec.pieces.length >= 4 ? 3 : spec.pieces.length === 3 ? 2 : 1;
      const c = check(g.level, g.sol, spec.pieces.length >= 5 ? 60000 : 150000, maxSols);
      if (c === null) continue;
      got++;
      const score = c.nodes / c.count;
      if (!best || score > best.score) best = { ...g, nodes: c.nodes, sols: c.count, score };
    }
    if (!best) throw new Error(`${sec.id} ${li + 1}: daraja topilmadi`);
    const id = `${sec.id}${li + 1}`;
    const row = { sec: si, id, ...best.level, sol: best.sol, boss: Boolean(spec.boss), nodes: best.nodes };
    out.push(row);
    cache[id] = { ck, row, seedAfter: seed };
    await writeFile(CACHE, JSON.stringify(cache));
    console.log(id, `${spec.w}x${spec.h}`, 'narsa', best.sol.length, 'nomzod', got, 'chuqurlik', best.nodes, 'yechimlar', best.sols);
  }
}
const file = `// Avtomatik yaratilgan: node tools/gen_optics.mjs — qo'lda o'zgartirmang. (SVU)
// Har bir daraja yechiladi va yechimi yagona (tools/gen_optics.mjs tekshiradi).
export const OPTICS_LEVELS = ${JSON.stringify(out)};
`;
await writeFile('public/app/karvon/optics-levels.js', file);
console.log('jami', out.length);
