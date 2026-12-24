// Xiva — aravalarni surish (Sokoban turidagi jumboq). Mantiq: xarita, harakat, tiqilib qolish, eng qisqa yechim. (SVU)
//
// Xarita belgilari: # devor, . bo'sh joy, o — joy (arava shu yerga qo'yilishi kerak), $ arava, * joydagi arava,
// @ karvonboshi, + joydagi karvonboshi, ' ' — xaritadan tashqari.

export function parse(rows) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const walls = new Set();
  const goals = new Set();
  const boxes = [];
  let player = -1;
  const floor = new Set();
  rows.forEach((r, y) =>
    [...r.padEnd(w, ' ')].forEach((ch, x) => {
      const i = y * w + x;
      if (ch === '#') walls.add(i);
      if (ch === ' ') return;
      if (ch !== '#') floor.add(i);
      if (ch === 'o' || ch === '*' || ch === '+') goals.add(i);
      if (ch === '$' || ch === '*') boxes.push(i);
      if (ch === '@' || ch === '+') player = i;
    }),
  );
  return { w, h, walls, goals, floor, start: { player, boxes: boxes.sort((a, b) => a - b) } };
}

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Bitta qadam. Qaytaradi: { ok, state, pushed, error } */
export function step(map, st, dir) {
  const [dx, dy] = DIRS[dir];
  const x = st.player % map.w;
  const y = Math.floor(st.player / map.w);
  const nx = x + dx;
  const ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) return { ok: false, error: 'Devor' };
  const n = ny * map.w + nx;
  if (map.walls.has(n) || !map.floor.has(n)) return { ok: false, error: 'Devor' };
  const bi = st.boxes.indexOf(n);
  if (bi < 0) return { ok: true, state: { player: n, boxes: st.boxes }, pushed: false };
  const bx = nx + dx;
  const by = ny + dy;
  const b = by * map.w + bx;
  if (bx < 0 || by < 0 || bx >= map.w || by >= map.h || map.walls.has(b) || !map.floor.has(b)) return { ok: false, error: "Aravani devorga surib bo'lmaydi" };
  if (st.boxes.includes(b)) return { ok: false, error: "Ikki aravani birdan surib bo'lmaydi" };
  const boxes = [...st.boxes];
  boxes[bi] = b;
  boxes.sort((p, q) => p - q);
  return { ok: true, state: { player: n, boxes }, pushed: true, from: n, to: b };
}

export const isGoal = (map, st) => st.boxes.every((b) => map.goals.has(b));

/** Burchakka tiqilgan arava (joyda emas) — endi uni chiqarib bo'lmaydi. */
export function deadBox(map, st) {
  const wall = (i) => map.walls.has(i) || !map.floor.has(i);
  for (const b of st.boxes) {
    if (map.goals.has(b)) continue;
    const up = wall(b - map.w);
    const down = wall(b + map.w);
    const left = wall(b - 1);
    const right = wall(b + 1);
    if ((up || down) && (left || right)) return b;
  }
  // Devor bo'yida yonma-yon ikki arava (2x2 tiqilish)
  for (const b of st.boxes) {
    for (const [o1, o2] of [
      [1, map.w],
      [1, -map.w],
    ]) {
      const c = b + o1;
      if (!st.boxes.includes(c)) continue;
      if ((wall(b + o2) || st.boxes.includes(b + o2)) && (wall(c + o2) || st.boxes.includes(c + o2)) && !(map.goals.has(b) && map.goals.has(c))) return b;
    }
    for (const [o1, o2] of [
      [map.w, 1],
      [map.w, -1],
    ]) {
      const c = b + o1;
      if (!st.boxes.includes(c)) continue;
      if ((wall(b + o2) || st.boxes.includes(b + o2)) && (wall(c + o2) || st.boxes.includes(c + o2)) && !(map.goals.has(b) && map.goals.has(c))) return b;
    }
  }
  return null;
}

const keyOf = (st) => `${st.player}|${st.boxes.join(',')}`;

/** Eng qisqa yechim (qadamlar bo'yicha, BFS): yo'nalishlar ro'yxati. */
export function solve(map, from = map.start, limit = 400000) {
  const prev = new Map([[keyOf(from), null]]);
  const queue = [from];
  let head = 0;
  while (head < queue.length) {
    const st = queue[head++];
    if (isGoal(map, st)) {
      const path = [];
      let k = keyOf(st);
      while (prev.get(k)) {
        const p = prev.get(k);
        path.unshift(p.dir);
        k = p.from;
      }
      return path;
    }
    if (prev.size > limit) return null;
    for (const dir of Object.keys(DIRS)) {
      const r = step(map, st, dir);
      if (!r.ok) continue;
      if (r.pushed && deadBox(map, r.state) !== null) continue;
      const k = keyOf(r.state);
      if (prev.has(k)) continue;
      prev.set(k, { from: keyOf(st), dir });
      queue.push(r.state);
    }
  }
  return null;
}

export const pushes = (map, path) => {
  let st = map.start;
  let n = 0;
  for (const d of path) {
    const r = step(map, st, d);
    if (r.pushed) n++;
    st = r.state;
  }
  return n;
};

// ------------------------------------------------------------------ darajalar
// Xaritalar generator bilan topilgan (teskari "tortish" qidiruvi), har biri BFS bilan tekshirilgan.

export const LEVELS = [
  { id: 'x1', title: 'Tor ko\'cha', story: "Ichan qal'aning tor ko'chasida bitta yuk aravasi yo'lni to'sib qo'ydi. Uni belgilangan joyga — ayvon tagiga surib qo'ying.", rows: ['#######', '#...o.#', '#...###', '#.....#', '#...#.#', '#.$..##', '##@#..#', '#######'] },
  { id: 'x2', title: 'Burilish', story: "Arava burchakda turibdi. Ehtiyot bo'ling: arava devor burchagiga tiqilsa, uni hech kim chiqara olmaydi.", rows: ['#######', '#.o#@##', '##..$##', '#..#..#', '#..#..#', '#.....#', '##...##', '#######'] },
  { id: 'x3', title: 'Ikki arava', story: "Endi ikkita arava. Qaysi birini birinchi surish kerakligini o'ylang — noto'g'ri tartib yo'lni berkitib qo'yadi.", rows: ['#######', '#o....#', '#.$#..#', '##..$##', '#...@.#', '#..#..#', '#....o#', '#######'] },
  { id: 'x4', title: 'Uzoq yo\'l', story: "Arava hovlining narigi chetida. Uni ko'p burilishli yo'l bilan olib o'tish kerak.", rows: ['########', '#o.....#', '#..#...#', '#..##..#', '#....#.#', '##...$@#', '#....#.#', '########'] },
  { id: 'x5', title: 'Darvoza oldi', story: "Ikki arava darvoza oldida yonma-yon turibdi. Ular bir-biriga xalaqit beradi.", rows: ['#######', '###.@##', '#.$.$.#', '#..#.##', '#.o#..#', '##....#', '##o...#', '#######'] },
  { id: 'x6', title: 'Uch arava', story: "Karvonsaroy hovlisida uchta arava. Bittasi allaqachon o'z joyida — lekin uni ham surishga to'g'ri kelishi mumkin.", rows: ['########', '#oo.#.##', '##@$...#', '#..#$..#', '#....#*#', '#....#.#', '########'] },
  { id: 'x7', title: 'Xon darvozasi', story: "Karvon Xivadan chiqishi uchun uchala aravani ham o'z joyiga qo'yish kerak. Xivaning eng chalkash ko'chasi.", boss: true, rows: ['########', '##....##', '#o.o...#', '#..#.#.#', '##...$.#', '#...#$$#', '####..+#', '########'] },
].map((l) => ({ ...l, map: parse(l.rows) }));

/** Eng qisqa yechimlar (qadamlar) — testlar BFS bilan tekshiradi. */
export const BEST = { x1: 8, x2: 13, x3: 16, x4: 22, x5: 28, x6: 42, x7: 60 };
