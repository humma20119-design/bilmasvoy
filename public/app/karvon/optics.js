// «Ulug'bek rasadxonasi» — nur jumbog'i mantig'i. Telefon, server va generator uchun umumiy. (SVU)
//
// Taxta: w×h kataklar. Nur manbadan chiqadi, katakma-katak yuradi:
//   oyna '/' yoki '\' — buriladi; prizma — ham o'tadi, ham buriladi; rangli shisha — oq nurni bo'yaydi,
//   boshqa rangni to'sadi; devor, boyo'g'li (tegsa — xavotir), yopiq eshik — to'xtatadi;
//   nishon — nurni yutadi (rangi mos bo'lsa yonadi). Kalit-nishon yonsa, uning eshigi ochiladi.
// O'yinchi zaxiradagi oyna/prizma/shishalarni bo'sh kataklarga qo'yadi. Hamma nishon to'g'ri rangda yonsa
// va hech bir boyo'g'liga nur tegmasa — yechildi.

export const DIRS = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
export const COLORS = { w: 'oq', r: 'qizil', b: "ko'k" };
const key = (x, y) => `${x},${y}`;

/** Daraja → tez ishlatiladigan taxta. */
export function board(level) {
  const cells = new Map();
  const put = (x, y, v) => cells.set(key(x, y), v);
  (level.walls || []).forEach(([x, y]) => put(x, y, { k: 'wall' }));
  (level.owls || []).forEach(([x, y]) => put(x, y, { k: 'owl' }));
  (level.src || []).forEach((s, i) => put(s.x, s.y, { k: 'src', i }));
  (level.tgt || []).forEach((t, i) => put(t.x, t.y, { k: 'tgt', i, c: t.c }));
  (level.doors || []).forEach((d, i) => put(d.x, d.y, { k: 'door', i, key: d.key }));
  (level.fixed || []).forEach((p) => put(p.x, p.y, { k: 'piece', fixed: true, t: p.t, o: p.o, c: p.c }));
  return { w: level.w, h: level.h, cells };
}

/** Bo'sh katakmi (o'yinchi narsa qo'ya oladimi). */
export const isFree = (b, x, y) => x >= 0 && y >= 0 && x < b.w && y < b.h && !b.cells.has(key(x, y));

const reflect = (o, dx, dy) => (o === '/' ? [-dy, -dx] : [dy, dx]);

/**
 * Nurni yuritadi. placed: [{x,y,t:'m'|'p'|'f',o:'/'|'\\',c}].
 * Qaytaradi: { segs:[{x1,y1,x2,y2,c}], lit:Set(nishon), wrong:Set(nishon), owl:boolean, open:Set(eshik), path:[{x,y}] }
 */
export function trace(level, placed = [], b = board(level)) {
  const pl = new Map(placed.map((p) => [key(p.x, p.y), p]));
  let open = new Set();
  for (let round = 0; round < 8; round++) {
    const r = traceOnce(level, b, pl, open);
    const next = new Set((level.doors || []).map((d, i) => (r.lit.has(d.key) ? i : -1)).filter((i) => i >= 0));
    if (next.size === open.size && [...next].every((i) => open.has(i))) return { ...r, open };
    open = next;
  }
  return { ...traceOnce(level, b, pl, open), open };
}

function traceOnce(level, b, pl, open) {
  const segs = [];
  const lit = new Set();
  const wrong = new Set();
  const path = [];
  const pathSeen = new Set();
  let owl = false;
  const seen = new Set();
  const queue = (level.src || []).map((s) => ({ x: s.x, y: s.y, dx: DIRS[s.d][0], dy: DIRS[s.d][1], c: s.c || 'w' }));
  let guard = 0;
  while (queue.length && guard++ < 400) {
    const beam = queue.shift();
    let { x, y, dx, dy, c } = beam;
    const sx = x;
    const sy = y;
    for (;;) {
      const nx = x + dx;
      const ny = y + dy;
      const st = `${nx},${ny},${dx},${dy},${c}`;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h || seen.has(st)) {
        segs.push({ x1: sx, y1: sy, x2: x + dx * 0.5, y2: y + dy * 0.5, c, edge: true });
        break;
      }
      seen.add(st);
      x = nx;
      y = ny;
      const cell = b.cells.get(key(x, y)) || pl.get(key(x, y)) || null;
      if (!cell) {
        if (!pathSeen.has(key(x, y))) pathSeen.add(key(x, y)), path.push({ x, y });
        continue;
      }
      const k = cell.k || 'piece';
      if (k === 'wall' || k === 'src' || (k === 'door' && !open.has(cell.i))) {
        segs.push({ x1: sx, y1: sy, x2: x - dx * 0.5, y2: y - dy * 0.5, c });
        break;
      }
      if (k === 'door') continue; // ochiq eshik
      if (k === 'owl') {
        owl = true;
        segs.push({ x1: sx, y1: sy, x2: x, y2: y, c, owl: true });
        break;
      }
      if (k === 'tgt') {
        segs.push({ x1: sx, y1: sy, x2: x, y2: y, c });
        if (cell.c === c) lit.add(cell.i);
        else wrong.add(cell.i);
        break;
      }
      // narsa: oyna, prizma, shisha
      segs.push({ x1: sx, y1: sy, x2: x, y2: y, c });
      if (cell.t === 'f') {
        if (c !== 'w' && c !== cell.c) break; // boshqa rangni to'sadi
        queue.push({ x, y, dx, dy, c: cell.c });
        break;
      }
      const [rx, ry] = reflect(cell.o, dx, dy);
      queue.push({ x, y, dx: rx, dy: ry, c });
      if (cell.t === 'p') queue.push({ x, y, dx, dy, c });
      break;
    }
  }
  return { segs, lit, wrong, owl, path };
}

/** Yechildimi: hamma nishon to'g'ri rangda yongan, noto'g'ri rang yo'q, boyo'g'liga tegmagan. */
export function solved(level, placed, r = trace(level, placed)) {
  return !r.owl && r.wrong.size === 0 && (level.tgt || []).every((_, i) => r.lit.has(i));
}

/** Zaxira: { m: oyna soni, p: prizma soni, f: { r: 1, b: 1 } }. Joylashuv zaxiraga sig'adimi. */
export function fitsInventory(level, placed) {
  const inv = level.inv || {};
  const n = { m: 0, p: 0 };
  const f = {};
  for (const p of placed) {
    if (p.t === 'f') f[p.c] = (f[p.c] || 0) + 1;
    else n[p.t] = (n[p.t] || 0) + 1;
  }
  if (n.m > (inv.m || 0) || n.p > (inv.p || 0)) return false;
  return Object.entries(f).every(([c, k]) => k <= (inv.f?.[c] || 0));
}

/** Joylashuv to'g'rimi (bo'sh kataklarda, takrorsiz, ruxsat etilgan narsalar). */
export function validPlacement(level, placed, b = board(level)) {
  if (!Array.isArray(placed) || placed.length > 12) return false;
  const seen = new Set();
  for (const p of placed) {
    if (!p || !Number.isInteger(p.x) || !Number.isInteger(p.y)) return false;
    if (!['m', 'p', 'f'].includes(p.t)) return false;
    if (p.t !== 'f' && !['/', '\\'].includes(p.o)) return false;
    if (p.t === 'f' && !COLORS[p.c]) return false;
    if (!isFree(b, p.x, p.y) || seen.has(key(p.x, p.y))) return false;
    seen.add(key(p.x, p.y));
  }
  return fitsInventory(level, placed);
}

const pieceKey = (p) => `${p.x},${p.y},${p.t},${p.t === 'f' ? p.c : p.o}`;
export const placementKey = (placed) => placed.map(pieceKey).sort().join('|');

/**
 * Barcha eng kam yechimlarni topadi (narsalar faqat nur o'tayotgan kataklarga qo'yiladi — bu yetarli:
 * har qanday yechimdagi narsalarni nur yetib borish tartibida birin-ketin qo'yish mumkin).
 * opts.max — nechta yechim topilganda to'xtash; opts.budget — tekshiriladigan holatlar chegarasi.
 */
export function solve(level, opts = {}) {
  const max = opts.max ?? 2;
  const budget = opts.budget ?? 200000;
  const b = board(level);
  const inv = level.inv || {};
  const kinds = [];
  if (inv.m) kinds.push({ t: 'm', o: '/' }, { t: 'm', o: '\\' });
  if (inv.p) kinds.push({ t: 'p', o: '/' }, { t: 'p', o: '\\' });
  Object.keys(inv.f || {}).forEach((c) => inv.f[c] && kinds.push({ t: 'f', c }));
  const total = (inv.m || 0) + (inv.p || 0) + Object.values(inv.f || {}).reduce((a, x) => a + x, 0);
  const sols = [];
  const seen = new Set();
  let nodes = 0;
  let depthReached = 0;
  // Kam narsali yechimlar avval topilsin — chuqurlik bo'yicha bosqichma-bosqich
  for (let depth = 0; depth <= total && sols.length < max && nodes <= budget; depth++) {
    depthReached = depth;
    const dfs = (placed) => {
      if (sols.length >= max || nodes > budget) return;
      const kk = placementKey(placed);
      if (seen.has(`${depth}:${kk}`)) return;
      seen.add(`${depth}:${kk}`);
      nodes++;
      const r = trace(level, placed, b);
      if (solved(level, placed, r)) {
        if (placed.length === depth && !sols.some((s) => s.key === kk)) sols.push({ key: kk, placed: [...placed] });
        return;
      }
      if (placed.length >= depth || r.owl) return;
      for (const cell of r.path) {
        if (placed.some((p) => p.x === cell.x && p.y === cell.y)) continue;
        for (const k of kinds) {
          const p = { x: cell.x, y: cell.y, ...k };
          const next = [...placed, p];
          if (!fitsInventory(level, next)) continue;
          dfs(next);
        }
      }
    };
    dfs([]);
  }
  // exhausted bo'lsa ham, depthReached'dan kichik chuqurliklar to'liq tekshirilgan
  return { solutions: sols.map((s) => s.placed), nodes, exhausted: nodes > budget, depthReached };
}
