// Izquvar — jumboq va ish tuzuvchilarining testlari: har bir jumboqning yechimi yagona,
// javob tekshiruvdan o'tadi, ish dalillari aybdorni yagona qilib ko'rsatadi va har bir dalil kerak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../public/app/js/rng.js';
import { buildCase, randomSpec, remaining, realSteps, fits, SOLVERS } from '../public/app/js/case.js';
import { ALL_CASES } from '../public/app/js/content.js';
import * as cipher from '../public/app/js/puzzles/cipher.js';

const NAMES = ['Ali', 'Vali', 'Lola', 'Sardor', 'Nodira'];

/** Soxta dalil: hammasi birga — hech kim; soxtasiz — aybdor; boshqa dalilsiz — bitta odam emas. */
function checkFake(c, spec) {
  const fakes = c.steps.map((s, i) => (s.fake ? i : -1)).filter((i) => i >= 0);
  assert.equal(fakes.length, spec.fake ? 1 : 0, `${spec.id}: soxta dalillar soni`);
  if (!spec.fake) return;
  const all = c.steps.map((_, i) => i);
  assert.deepEqual(remaining(c, all), [], `${spec.id}: dalillar zid bo'lishi kerak`);
  assert.ok(!fits(c.suspects[c.culprit], c.steps[fakes[0]].clue));
  for (const j of realSteps(c)) assert.notEqual(remaining(c, all.filter((x) => x !== j)).length, 1, `${spec.id}: ${j} ham soxtaga o'xshaydi`);
  assert.ok(fakes[0] > 0, 'birinchi dalil soxta bo\'lmaydi');
}

test('shifr: siljitish, raqam va teskari yozuv qaytariladi', () => {
  const t = "AYBDORNING KIYIMI KO'K EMAS";
  assert.equal(cipher.shiftText(cipher.shiftText(t, 7), -7), t);
  assert.equal(cipher.fromNumbers(cipher.toNumbers(t, 4), 4), t);
  assert.equal(cipher.reverseWords(cipher.reverseWords(t)), t);
});

for (let d = 1; d <= 5; d++) {
  test(`jumboqlar, qiyinlik ${d}: yechim yagona, javob to'g'ri qabul qilinadi`, () => {
    for (let s = 0; s < 40; s++) {
      const rng = makeRng(1000 * d + s);
      for (const t of ['safe', 'diff', 'memory', 'scale', 'sequence', 'matrix']) {
        const p = SOLVERS[t].generate(rng, d);
        assert.ok(SOLVERS[t].check(p, p.answer), `${t} d${d}`);
        if (t === 'safe') assert.equal(SOLVERS.safe.countSolutions(p), 1);
        if (t === 'diff') {
          assert.equal(p.answer.length, p.k);
          p.before.forEach((x, i) => assert.equal(x !== p.after[i], p.answer.includes(i)));
        }
        if (t === 'matrix') assert.equal(new Set(p.options.map((o) => JSON.stringify(o))).size, p.options.length);
        if (t === 'memory') p.questions.forEach((q) => assert.equal(new Set(q.options).size, q.options.length));
      }
      const w = SOLVERS.witness.generate(rng, d, { names: NAMES });
      assert.equal(SOLVERS.witness.countSolutions(w), 1);
      assert.ok(SOLVERS.witness.check(w, w.answer));
      const g = SOLVERS.grid.generate(rng, d, { names: NAMES, places: ['choyxona', 'bozor', 'bekat', 'pochta', 'kutubxona'], crimePlace: 'bozor' });
      assert.equal(SOLVERS.grid.countSolutions(g), 1);
      assert.ok(SOLVERS.grid.check(g, g.answer));
      assert.ok(!SOLVERS.grid.check(g, [...g.answer].reverse()) || g.answer.length === 1);
      const tl = SOLVERS.timeline.generate(rng, d);
      assert.equal(SOLVERS.timeline.countSolutions(tl), 1);
      assert.ok(SOLVERS.timeline.check(tl, tl.answer));
      const sc = SOLVERS.scene.generate(rng, d, { witness: 'Qorovul Bahrom' });
      assert.equal(sc.claims.length, new Set(sc.claims).size);
      assert.ok(sc.answer >= 0 && SOLVERS.scene.check(sc, sc.answer));
      const m = SOLVERS.map.generate(rng, d);
      assert.ok(m.answer[0] >= 0 && m.answer[0] < m.size && m.answer[1] >= 0 && m.answer[1] < m.size);
      assert.ok(SOLVERS.map.check(m, m.answer));
      const c = SOLVERS.cipher.generate(rng, d, { clue: "Aybdor ko'zoynak taqadi", decoys: ['Aybdor sharf taqmagan', 'Aybdorning kiyimi sariq'] });
      assert.equal(c.options[c.answer], "Aybdor ko'zoynak taqadi");
      if (c.kind === 'shift') assert.equal(cipher.shiftText(c.text, -c.key), c.plain);
    }
  });
}

test("kampaniya ishlari: dalillar aybdorni yagona ko'rsatadi, har bir dalil kerak, natija o'zgarmas", () => {
  for (const spec of ALL_CASES) {
    const c = buildCase(spec);
    assert.equal(c.suspects.length, spec.n);
    assert.equal(c.steps.length, spec.steps.length);
    const all = realSteps(c);
    assert.deepEqual(remaining(c, all), [c.culprit], spec.id);
    for (const j of all) assert.ok(remaining(c, all.filter((x) => x !== j)).length > 1, `${spec.id}: ${j}-dalil ortiqcha`);
    // Har bir haqiqiy dalil aybdorga mos
    for (const j of all) assert.ok(fits(c.suspects[c.culprit], c.steps[j].clue));
    checkFake(c, spec);
    // Ko'rinishlari takrorlanmaydi
    const sigs = c.suspects.map((s) => `${s.glasses}${s.hat}${s.scarf}${s.color}`);
    assert.equal(new Set(sigs).size, sigs.length);
    // Ismlar takrorlanmaydi
    assert.equal(new Set(c.suspects.map((s) => s.name)).size, c.suspects.length);
    assert.deepEqual(JSON.stringify(buildCase(spec)), JSON.stringify(c));
  }
});

test('tasodifiy va kunlik ishlar: 300 ta urug\'da ham shartlar bajariladi', () => {
  for (let i = 0; i < 300; i++) {
    const spec = randomSpec(`r${i}`, i % 7);
    const c = buildCase(spec);
    const all = realSteps(c);
    assert.deepEqual(remaining(c, all), [c.culprit]);
    for (const j of all) assert.ok(remaining(c, all.filter((x) => x !== j)).length > 1);
    checkFake(c, spec);
  }
});

test("kampaniya qiyinligi bosqichma-bosqich oshadi va yangi turlar asta-sekin qo'shiladi", () => {
  let prev = { d: 0, k: 0 };
  const seen = new Set();
  const firstAt = {};
  ALL_CASES.forEach((c, i) => {
    // Har tumanda qiyinlik va jumboqlar soni kamaymaydi (tuman boshida biroz pasayishi mumkin).
    if (c.id.endsWith('c1')) prev = { d: 0, k: 0 };
    assert.ok(c.d >= prev.d && c.steps.length >= prev.k, `${c.id}: qiyinlik pasaydi`);
    prev = { d: c.d, k: c.steps.length };
    const fresh = c.steps.filter((t) => !seen.has(t));
    assert.ok(fresh.length <= 2, `${c.id}: bir ishda juda ko'p yangi tur`);
    fresh.forEach((t) => ((firstAt[t] = i), seen.add(t)));
  });
  assert.equal(seen.size, Object.keys(SOLVERS).length, "barcha jumboq turlari kampaniyada bor");
  assert.ok(ALL_CASES.at(-1).steps.length === 6 && ALL_CASES.at(-1).d === 5);
});
