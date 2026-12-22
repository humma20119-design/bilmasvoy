import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, equal, reduce, bar, format } from '../src/fraction.js';
import * as topic from '../src/lessons/kasrlar.js';

function rngFrom(seed) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

test('kasrni o\'qish', () => {
  assert.deepEqual(parse('3/4'), [3, 4]);
  assert.deepEqual(parse(' 3 / 4 '), [3, 4]);
  assert.deepEqual(parse('3:4'), [3, 4]);
  assert.deepEqual(parse('1'), [1, 1]);
  assert.equal(parse('uch chorak'), null);
  assert.equal(parse('3/'), null);
  assert.equal(parse(''), null);
});

test('kasrlarni solishtirish va qisqartirish', () => {
  assert.ok(equal([2, 4], [1, 2]));
  assert.ok(!equal([2, 4], [2, 8]));
  assert.ok(!equal([1, 0], [1, 0]), "maxraji 0 bo'lgan kasr hech narsaga teng emas");
  assert.deepEqual(reduce([6, 8]), [3, 4]);
  assert.equal(format([3, 1]), '3');
  assert.equal(bar([2, 4]), '🟩🟩⬜⬜');
  assert.equal(bar([1, 0]), null);
});

test('5000 ta tasodifiy masala: shartlar va xatolar to\'g\'ri', () => {
  const rng = rngFrom(42);
  let wrongCount = 0;
  const seen = new Set();
  for (let i = 0; i < 5000; i++) {
    const p = topic.generate(rng, { kinds: { mashq: 1, matnli: 1, nostandart: 1 } });
    assert.ok(p.n >= 3 && p.n <= 12);
    assert.ok(p.a >= 1 && p.b >= 1);
    const right = topic.correct(p);
    if (p.op === '+') assert.ok(p.a + p.b < p.n, "javob to'g'ri kasr bo'lishi kerak");
    else assert.ok(p.a > p.b, 'ayirmada javob musbat');
    if (p.mis === null) {
      assert.deepEqual(p.shown, right);
      continue;
    }
    wrongCount++;
    seen.add(p.mis);
    const m = topic.findMisconception(p.mis);
    assert.equal(m.op, p.op);
    // Bilmasvoyning xato javobi hech qachon tasodifan to'g'ri bo'lib qolmasin.
    assert.ok(!(p.shown[1] !== 0 && equal(p.shown, right)), `${JSON.stringify(p)}`);
    // O'z xatosini diagnoz qila olishi kerak.
    assert.equal(topic.diagnose(p, p.shown).id, p.mis);
    // "Qayerda adashdim?" — aynan bitta to'g'ri tanlov, matnlar takrorlanmaydi.
    const opts = topic.whereOptions(p, rng);
    assert.equal(opts.filter((o) => o.id === 'right').length, 1);
    assert.equal(new Set(opts.map((o) => o.text)).size, opts.length);
    assert.ok(opts.length >= 3);
  }
  assert.ok(wrongCount > 3000 && wrongCount < 4300, `xato ulushi: ${wrongCount}`);
  assert.deepEqual([...seen].sort(), topic.misconceptions.map((m) => m.id).sort());
});

test('to\'g\'ri javob hech bir xato qoidaga mos kelmaydi', () => {
  for (let n = 3; n <= 12; n++)
    for (let a = 1; a < n; a++)
      for (let b = 1; b < n; b++)
        for (const op of ['+', '-']) {
          if (op === '+' && a + b >= n) continue;
          if (op === '-' && a <= b) continue;
          for (const kind of ['mashq', 'matnli', 'nostandart']) {
            const p = { kind, op, a, b, n };
            assert.equal(topic.diagnose(p, topic.correct(p)), null, `${kind} ${op} ${a} ${b} ${n}`);
          }
        }
});

test("kasrlar ustma-ust chiziladi va ustunlar tekis turadi", async () => {
  const { stack } = await import('../src/fraction.js');
  const out = stack([[2, 8], '+', [2, 8], '=', [12, 16]]);
  assert.ok(out.startsWith('<pre>') && out.endsWith('</pre>'));
  const [top, mid, bot] = out.slice(5, -6).split('\n');
  assert.equal(mid, '─── + ─── = ────');
  // Har bir surat va maxraj o'z chizig'ining ustida/ostida turadi.
  assert.equal(top.indexOf('2'), 1);
  assert.equal(bot.indexOf('8'), 1);
  assert.equal(top.lastIndexOf('12'), 13);
  assert.equal(bot.lastIndexOf('16'), 13);
  // Butun son va '?' o'rta qatorda.
  const q = stack([[3, 4], '=', '?']).slice(5, -6).split('\n');
  assert.equal(q[1], '─── = ?');
  const whole = stack([[4, 4], '=', [1, 1]]).slice(5, -6).split('\n');
  assert.equal(whole[1], '─── = 1');
});
