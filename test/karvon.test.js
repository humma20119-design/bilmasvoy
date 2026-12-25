// Ipak yo'li karvoni: har bir darajaning yechimi bor va eng qisqa yechim e'lon qilinganiga teng (BFS).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, BEST, solve, cross, initial, isGoal, breaks } from '../public/app/karvon/river.js';

test("Samarqand: har bir darajaning yechimi bor, eng qisqasi BEST ga teng, qiyinlik o'sib boradi", () => {
  let prev = 0;
  for (const l of LEVELS) {
    const path = solve(l);
    assert.ok(path, `${l.id}: yechim yo'q`);
    assert.equal(path.length, BEST[l.id], l.id);
    assert.ok(path.length >= prev, `${l.id}: oldingisidan oson`);
    prev = path.length;
    // Yechimni qadam-baqadam qayta o'ynash — hech bir qoida buzilmaydi va oxirida hamma o'tadi
    let st = initial(l);
    for (const riders of path) {
      const r = cross(l, st, riders);
      assert.ok(r.ok && !r.broken, `${l.id}: ${riders}`);
      st = r.state;
    }
    assert.ok(isGoal(l, st));
    // Har bir qoida matni va qisqa matni bor (ekranda ko'rsatiladi)
    for (const rule of l.rules) assert.ok(rule.text && rule.short);
    // Har bir qahramonning rasmi bor
    for (const c of Object.values(l.cast)) assert.ok(c.art);
  }
  assert.ok(BEST.s7 > BEST.s5, "oxirgi daraja Yapon testidan qiyin");
});

test("Samarqand: qoidalar to'g'ri ishlaydi", () => {
  const l = LEVELS[0];
  // Cho'pon yolg'iz ketsa — bo'ri echkiga tashlanadi
  const r = cross(l, initial(l), ['chopon']);
  assert.ok(r.ok);
  assert.equal(r.broken.rule.a[0], 'bori');
  assert.equal(r.broken.where, 'beri');
  // Salga sig'maydi / boshqaradigan yo'q / narigi qirg'oqdagini olib bo'lmaydi
  assert.equal(cross(l, initial(l), ['chopon', 'bori', 'echki']).ok, false);
  assert.equal(cross(l, initial(l), ['bori']).ok, false);
  assert.match(cross(l, { side: { chopon: 1, bori: 0, echki: 0, karam: 0 }, boat: 1 }, ['bori']).error, /qirg'oq/);
  // Og'ir sal: 80 kg dan oshmaydi
  const w = LEVELS.find((x) => x.id === 's3');
  assert.match(cross(w, initial(w), ['ota', 'ona']).error, /80 kg/);
  // Savdogarlar: qaroqchilar ko'p bo'lsa — buziladi, savdogar bo'lmasa — yo'q
  const m = LEVELS.find((x) => x.id === 's2');
  assert.ok(breaks(m, ['s1', 'q1', 'q2']));
  assert.equal(breaks(m, ['q1', 'q2', 'q3']), null);
  // Yapon testi: o'g'ri qorovulsiz oila bilan
  const j = LEVELS.find((x) => x.id === 's5');
  assert.ok(breaks(j, ['ogri', 'o1']));
  assert.equal(breaks(j, ['ogri', 'o1', 'qor']), null);
});

test('Samarqand: maslahat (BFS) oraliq holatdan ham ishlaydi va tez', () => {
  const l = LEVELS.find((x) => x.id === 's7');
  const full = solve(l);
  let st = initial(l);
  for (const riders of full.slice(0, 5)) st = cross(l, st, riders).state;
  const t = performance.now();
  const rest = solve(l, st);
  assert.equal(rest.length, full.length - 5);
  assert.ok(performance.now() - t < 200);
});

import * as J from '../public/app/karvon/jugs.js';

test("Buxoro: har bir daraja yechiladi, eng qisqa yechim BEST ga teng, qiyinlik o'sib boradi", () => {
  let prev = 0;
  for (const l of J.LEVELS) {
    const path = J.solve(l);
    assert.ok(path, `${l.id}: yechim yo'q`);
    assert.equal(path.length, J.BEST[l.id], l.id);
    assert.ok(path.length >= prev, `${l.id}: oldingisidan oson`);
    prev = path.length;
    let a = [...l.start];
    for (const [f, t] of path) {
      const r = J.pour(l, a, f, t);
      assert.ok(r.ok, `${l.id}: ${f}->${t}`);
      a = r.amounts;
      assert.equal(J.overflowed(l, a), null);
    }
    assert.ok(J.isGoal(l, a));
    assert.ok(l.goalText && l.story);
  }
});

test("Buxoro: quyish qoidalari", () => {
  const [b1, , b3] = J.LEVELS;
  assert.deepEqual(J.pour(b1, [0, 0], 'ariq', 1).amounts, [0, 5]);
  assert.deepEqual(J.pour(b1, [0, 5], 1, 0).amounts, [3, 2]);
  assert.match(J.pour(b1, [0, 0], 0, 1).error, /bo'sh/);
  assert.match(J.pour(b3, [0, 0, 3], 2, 0).error, /qaytarib/);
  assert.match(J.pour(b3, [0, 0, 0], 'ariq', 2).error, /Dalaga/);
  const noAriq = J.LEVELS.find((l) => !l.ariq);
  assert.equal(J.pour(noAriq, noAriq.start, 0, 'ariq').ok, false);
  // Dalaga ortiqcha quyish — tuzatib bo'lmaydigan xato
  assert.equal(J.overflowed(b3, [0, 0, 8]).name, 'Dala');
});

import * as C from '../public/app/karvon/carts.js';

test("Xiva: har bir daraja yechiladi, eng qisqa yechim BEST ga teng, qiyinlik o'sib boradi", () => {
  let prev = 0;
  for (const l of C.LEVELS) {
    const path = C.solve(l.map);
    assert.ok(path, `${l.id}: yechim yo'q`);
    assert.equal(path.length, C.BEST[l.id], l.id);
    assert.ok(path.length >= prev, `${l.id}: oldingisidan oson`);
    prev = path.length;
    assert.equal(l.map.goals.size, l.map.start.boxes.length, `${l.id}: joylar soni aravalar soniga teng`);
    let st = l.map.start;
    for (const d of path) {
      const r = C.step(l.map, st, d);
      assert.ok(r.ok);
      st = r.state;
      assert.equal(C.deadBox(l.map, st), null, `${l.id}: yechim yo'lida tiqilish yo'q`);
    }
    assert.ok(C.isGoal(l.map, st));
  }
});

test('Xiva: surish qoidalari va tiqilib qolish', () => {
  const m = C.parse(['#####', '#@$.#', '#...#', '#####']);
  assert.equal(C.step(m, m.start, 'right').pushed, true);
  const st = C.step(m, m.start, 'right').state;
  assert.match(C.step(m, st, 'right').error, /devorga/);
  // burchakdagi arava — tiqilgan
  assert.notEqual(C.deadBox(m, st), null);
  const two = C.parse(['######', '#@$$.#', '#....#', '######']);
  assert.match(C.step(two, two.start, 'right').error, /Ikki aravani/);
});

import * as Q from '../public/app/karvon/bridge.js';

test("Qo'qon: har bir darajaning eng tez yechimi fonar moyiga aynan teng, o'tishlar soni BEST ga teng", () => {
  let prev = 0;
  for (const l of Q.LEVELS) {
    const s = Q.solve(l);
    assert.ok(s, `${l.id}: yechim yo'q`);
    assert.equal(s.time, l.limit, `${l.id}: moy eng tez yechimga aynan yetadi`);
    assert.equal(s.time, Q.FASTEST[l.id]);
    assert.equal(s.path.length, Q.BEST[l.id], l.id);
    assert.ok(s.time >= prev || l.id === 'q5' || l.id === 'q3', `${l.id}: oldingisidan oson`);
    prev = s.time;
    let st = Q.initial(l);
    for (const g of s.path) {
      const r = Q.cross(l, st, g);
      assert.ok(r.ok && !r.dark, `${l.id}: ${g}`);
      st = r.state;
    }
    assert.ok(Q.isGoal(l, st));
  }
});

test("Qo'qon: ko'prik qoidalari", () => {
  const q3 = Q.LEVELS.find((l) => l.id === 'q3');
  assert.match(Q.groupError(q3, ['a']), /yolg'iz/);
  const q6 = Q.LEVELS.find((l) => l.id === 'q6');
  assert.match(Q.groupError(q6, ['a', 'b']), /arazlashgan/);
  const q7 = Q.LEVELS.find((l) => l.id === 'q7');
  assert.match(Q.groupError(q7, ['g', 'd']), /Buvi/);
  assert.equal(Q.groupError(q7, ['g', 'e']), null);
  const q2 = Q.LEVELS.find((l) => l.id === 'q2');
  assert.match(Q.groupError(q2, ['a', 'b', 'c']), /2 kishidan/);
  // 19 daqiqalik "oddiy" yo'l — fonar o'chadi
  let st = Q.initial(q2);
  for (const g of [['a', 'd'], ['a'], ['a', 'c'], ['a'], ['a', 'b']]) st = Q.cross(q2, st, g).state;
  assert.equal(st.time, 19);
  assert.ok(st.time > q2.limit);
});

import * as T from '../public/app/karvon/coins.js';

test('Toshkent: har bir darajada eng kam tortish k ga teng; strategiya raqibga qarshi doim aniq topadi', () => {
  for (const l of T.LEVELS) {
    assert.equal(T.minWeighings(l), l.k, l.id);
    // Raqibning har qanday tanlovida ham (barcha shoxlar) oxirida bitta faraz qoladi
    const walk = (st, m) => {
      if (T.hypotheses(st) <= 1 || (l.kind !== 'unknown' && new Set(st.map((s, i) => (s !== 'g' ? i : -1)).filter((x) => x >= 0)).size === 1)) return true;
      const w = T.nextWeighing(st, m);
      assert.ok(w, `${l.id}: tortish yo'q`);
      assert.equal(w.left.length, w.right.length);
      return ['E', 'L', 'R'].every((res) => {
        const next = T.apply(st, w.left, w.right, res);
        return T.hypotheses(next) === 0 || walk(next, m - 1);
      });
    };
    assert.ok(walk(T.initial(l), l.k), l.id);
  }
});

test('Toshkent: taxmin bilan topib bo\'lmaydi — raqib boshqa tangani ko\'rsatadi', () => {
  const t7 = T.LEVELS.find((l) => l.id === 't7');
  T.setRandom(() => 0);
  // Yomon tortish: 6 ga 6 — keyin 2 tortishda topib bo'lmaydi, raqib shuni tanlaydi
  const a = T.adversary(T.initial(t7), [0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11], 2);
  assert.equal(a.dead, true);
  // Hech narsa tortmasdan javob — noto'g'ri
  assert.equal(T.judge(t7, T.initial(t7), 0, true).ok, false);
  // Bitta faraz qolganda — to'g'ri
  const st = T.initial(t7).map((s, i) => (i === 4 ? 'l' : 'g'));
  assert.equal(T.judge(t7, st, 4, false).ok, true);
  assert.equal(T.judge(t7, st, 4, true).ok, false);
  T.setRandom(Math.random);
});

// ------------------------------------------------------------------ Ulug'bek rasadxonasi
import { OPTICS_LEVELS } from '../public/app/karvon/optics-levels.js';
import * as OP from '../public/app/karvon/optics.js';

test("Rasadxona: 35 daraja, har biri yechimi bilan yechiladi, bo'sh maydon yechilmaydi", () => {
  assert.equal(OPTICS_LEVELS.length, 35);
  assert.equal(new Set(OPTICS_LEVELS.map((l) => l.id)).size, 35);
  for (const l of OPTICS_LEVELS) {
    assert.ok(OP.validPlacement(l, l.sol), `${l.id}: yechim zaxiraga sig'maydi`);
    assert.ok(OP.solved(l, l.sol), `${l.id}: yechim kristallarni yoqmaydi`);
    assert.ok(!OP.solved(l, []), `${l.id}: narsasiz yechiladi`);
    // Bitta narsani olib tashlasa — yechilmaydi (ortiqcha narsa yo'q)
    for (let i = 0; i < l.sol.length; i++) assert.ok(!OP.solved(l, l.sol.filter((_, j) => j !== i)), `${l.id}: ${i}-narsa ortiqcha`);
  }
});

test("Rasadxona: kichik darajalarda yechim yagona yoki juda kam (taxmin bilan topilmaydi)", () => {
  for (const l of OPTICS_LEVELS.filter((x) => x.sol.length <= 3)) {
    const r = OP.solve(l, { max: 4, budget: 60000 });
    assert.ok(!r.exhausted, l.id);
    assert.ok(r.solutions.length >= 1 && r.solutions.length <= 3, `${l.id}: ${r.solutions.length} ta yechim`);
  }
});

test("Rasadxona: qoidalar — rangli shisha boshqa rangni to'sadi, boyo'g'li uyg'onadi", () => {
  const base = { w: 5, h: 1, src: [{ x: 0, y: 0, d: 'R', c: 'r' }], tgt: [{ x: 4, y: 0, c: 'r' }], walls: [], owls: [], inv: { m: 0, p: 0, f: { b: 1 } } };
  assert.ok(OP.solved(base, []));
  assert.ok(!OP.solved(base, [{ x: 2, y: 0, t: 'f', c: 'b' }]));
  const owl = { ...base, owls: [[2, 0]] };
  const r = OP.trace(owl, []);
  assert.ok(r.owl && !OP.solved(owl, []));
});

// ------------------------------------------------------------------ Men kimman?
import * as MK from '../public/app/karvon/men.js';
test('Men kimman: 15 daraja, eng yomon holatda ham ruxsat etilgan qadamda aniq topiladi', () => {
  assert.equal(MK.LEVELS.length, 15);
  const walk = (l, st, left) => {
    if (st.cand.length === 1) return;
    const m = MK.bestMoves(l, st)[0];
    assert.ok(m, l.id);
    const rest = left - MK.costOf(l, m.d);
    assert.ok(rest >= 0, l.id);
    for (const r of MK.outcomes(st, m)) walk(l, MK.apply(st, m, r), rest);
  };
  for (const l of MK.LEVELS) {
    assert.ok(l.best >= 1 && l.best <= l.k, l.id);
    walk(l, MK.initial(l), l.k);
    assert.equal(MK.judge(MK.initial(l), l.cand[0]).ok, false, 'tavakkal o\'tmaydi');
  }
});
