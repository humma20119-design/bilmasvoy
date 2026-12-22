// Har bir dars uchun majburiy 8 bandli standart (o'quv xaritasidagi jadval bo'yicha).
// Yangi dars src/lessons/index.js ga qo'shilishi bilan shu testlar avtomatik unga ham qo'llanadi.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { GRADES, findModule } from '../src/curriculum.js';
import { handle, newState, newProgress } from '../src/engine.js';
import { decorate } from '../src/decorate.js';
import { draw } from '../src/render.js';

function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

const KINDS = ['mashq', 'matnli', 'nostandart'];
const ALL = { mashq: 1, matnli: 1, nostandart: 1 };

test("o'quv rejasi: 4–11-sinflar, 85 ta modul, id'lar takrorlanmaydi, tugmaga sig'adi", () => {
  assert.deepEqual(GRADES.map((g) => g.grade), [4, 5, 6, 7, 8, 9, 10, 11]);
  const counts = GRADES.map((g) => g.modules.length);
  assert.deepEqual(counts, [15, 13, 10, 12, 9, 9, 9, 8]);
  const ids = GRADES.flatMap((g) => g.modules.map((m) => m.id));
  assert.equal(ids.length, 85);
  assert.equal(new Set(ids).size, 85);
  for (const g of GRADES) {
    for (const m of g.modules) {
      assert.ok(m.short.length <= 30, `qisqa nom uzun: ${m.short}`);
      for (const id of m.lessons) assert.ok(LESSONS[id], `modulda ro'yxatga olinmagan dars: ${id}`);
    }
  }
});

for (const L of Object.values(LESSONS)) {
  const name = `${L.id} "${L.title}"`;

  test(`${name}: o'quv rejasida o'z modulida turadi`, () => {
    const mod = findModule(L.module);
    assert.ok(mod, `modul yo'q: ${L.module}`);
    assert.equal(mod.grade, L.grade);
    assert.ok(mod.lessons.includes(L.id));
    assert.ok(L.short.length <= 30);
  });

  test(`${name}: 1) maqsad — 2–4 ta aniq natija`, () => {
    assert.ok(Array.isArray(L.goals) && L.goals.length >= 2 && L.goals.length <= 4);
    for (const g of L.goals) assert.ok(g.length >= 20, `juda qisqa maqsad: ${g}`);
  });

  test(`${name}: 2) "nega?" bosqichi bor — chuqur, qoida va noto'g'ri tanlovlar`, () => {
    const p = L.generate(rngFrom(1), { kinds: ALL });
    const ids = L.why.options(p, rngFrom(2)).map((o) => o.id);
    assert.ok(ids.includes('deep') && ids.includes('rule'));
    assert.ok(ids.filter((x) => x.startsWith('bad')).length >= 1);
    for (const o of L.why.options(p, rngFrom(3))) assert.ok(o.text.length <= 34, o.text);
    assert.ok(L.why.probeOptions.some((o) => o.id === L.why.probeRight));
    // Matnlar satr yoki masalaga bog'liq funksiya bo'lishi mumkin.
    for (const k of ['ask', 'askShort', 'explainPrompt', 'rule', 'bad', 'partial', 'ruleText', 'unknown', 'probeOk', 'probeBad']) {
      const v = typeof L.why[k] === 'function' ? L.why[k](p) : L.why[k];
      assert.equal(typeof v, 'string', `why.${k}`);
      assert.ok(!/undefined|NaN/.test(v), `why.${k}: ${v}`);
    }
    for (const k of ['deep', 'echo', 'probe', 'explainMyself', 'analyze']) assert.equal(typeof L.why[k], 'function', `why.${k}`);
  });

  test(`${name}: 3) xatolar bazasi — har xato qayta hosil qilinadi va to'g'ri javobga to'g'ri kelmaydi`, () => {
    const used = new Set(L.misconceptions.flatMap((m) => m.kinds));
    assert.ok(L.misconceptions.length >= 4, 'mavzuda kamida 4 ta tipik xato');
    for (const kind of used) {
      assert.ok(L.misconceptions.filter((m) => m.kinds.includes(kind)).length >= 3, `${kind}: kamida 3 ta xato`);
    }
    for (const m of L.misconceptions) {
      for (const k of ['where', 'id']) assert.equal(typeof m[k], 'string');
      assert.ok(m.where.length <= 34, `tugma uzun: ${m.where}`);
      for (const k of ['result', 'hint', 'think']) assert.equal(typeof m[k], 'function');
    }
    const rng = rngFrom(11);
    const seen = new Set();
    for (let i = 0; i < 6000; i++) {
      const p = L.generate(rng, { kinds: ALL, minN: 3, maxN: 12 });
      const right = L.correct(p);
      if (p.mis === null) {
        assert.ok(L.answer.equal(p.shown, right));
        assert.equal(L.diagnose(p, right), null, `to'g'ri javob xato deb topildi: ${JSON.stringify(p)}`);
        continue;
      }
      seen.add(p.mis);
      // Xato javob hech qachon tasodifan to'g'ri bo'lib qolmaydi va aynan o'z xatosi bo'yicha aniqlanadi.
      assert.ok(!L.answer.equal(p.shown, right), JSON.stringify(p));
      assert.equal(L.diagnose(p, p.shown).id, p.mis, JSON.stringify(p));
      const opts = L.whereOptions(p, rng);
      assert.equal(opts.filter((o) => o.id === 'right').length, 1);
      assert.equal(new Set(opts.map((o) => o.text)).size, opts.length);
      assert.ok(opts.length >= 3);
      for (const line of L.reasoning(p)) assert.ok(!/undefined|NaN/.test(line), line);
      assert.ok(!/undefined|NaN/.test(L.findMisconception(p.mis).hint(p)));
    }
    assert.deepEqual([...seen].sort(), L.misconceptions.map((m) => m.id).sort(), 'har bir xato amalda uchraydi');
    // Bitta masalada mos keladigan xatolarning javoblari o'zaro va to'g'ri javobdan farq qiladi —
    // aks holda o'quvchining xatosini aniq aniqlab bo'lmaydi.
    const same = (r, x) => (r[1] === 0 ? x[1] === 0 && r[0] === x[0] : x[1] !== 0 && r[0] * x[1] === r[1] * x[0]);
    const applies = (m, p) => m.kinds.includes(p.kind) && (!m.op || m.op === p.op) && (!m.when || m.when(p));
    for (let lv = 1; lv <= 3; lv++) {
      for (let i = 0; i < 8000; i++) {
        const p = L.generate(rng, { ...L.levels[lv], kinds: ALL, pCorrect: 1 });
        const right = L.correct(p);
        const list = L.applicable ? L.applicable(p) : L.misconceptions.filter((m) => applies(m, p));
        const res = list.map((m) => [m.id, m.result(p)]);
        for (const [mid, r] of res) assert.ok(!same(r, right), `${mid} to'g'ri javob bilan bir xil: ${JSON.stringify(p)}`);
        for (let x = 0; x < res.length; x++)
          for (let y = x + 1; y < res.length; y++)
            assert.ok(!same(res[x][1], res[y][1]), `${res[x][0]} va ${res[y][0]} bir xil javob: ${JSON.stringify(p)}`);
      }
    }
    // Majburiy qayta sinov: istalgan xato uchun mos masala yaratiladi.
    for (const m of L.misconceptions) {
      for (let i = 0; i < 50; i++) assert.equal(L.generate(rng, { kinds: ALL, forceMis: m.id }).mis, m.id);
    }
  });

  test(`${name}: 4) uch daraja masala — oddiy, matnli va nostandart`, () => {
    for (const k of KINDS) assert.equal(typeof L.kinds[k], 'string', `masala turi yo'q: ${k}`);
    assert.deepEqual(Object.keys(L.levels).sort(), ['1', '2', '3']);
    const levelKinds = new Set(Object.values(L.levels).flatMap((lv) => Object.keys(lv.kinds)));
    for (const k of KINDS) assert.ok(levelKinds.has(k), `${k} hech bir darajada yo'q`);
    const rng = rngFrom(21);
    for (const k of KINDS) {
      const texts = new Set();
      for (let i = 0; i < 400; i++) {
        const p = L.generate(rng, { ...L.levels[3], kinds: { [k]: 1 } });
        assert.equal(p.kind, k);
        const st = L.statement(p);
        if (k === 'mashq') assert.equal(st, null);
        else {
          assert.ok(st && st.length < 600 && !/undefined|NaN/.test(st), st);
          // Masala — matn va rasm birga (ba'zi darslarda sonlar faqat rasmda, masalan, sonli nurda).
          texts.add(st + JSON.stringify(L.tokens(p, null)));
        }
      }
      // Masalalar har safar yangidan yaratiladi.
      if (k === 'matnli') assert.ok(texts.size > 50, `matnli masalalar xilma-xil emas: ${texts.size}`);
    }
  });

  test(`${name}: ilovadagi klaviatura javob turiga mos`, () => {
    const rng = rngFrom(41);
    for (let i = 0; i < 500; i++) {
      const p = L.generate(rng, { ...L.levels[3], kinds: ALL });
      const mode = typeof L.answer.input === 'function' ? L.answer.input(p) : L.answer.input;
      assert.ok(['int', 'fraction', 'mixed', 'sign'].includes(mode), `klaviatura turi: ${mode}`);
      // Klaviaturada kiritiladigan shakl javob sifatida qabul qilinishi kerak.
      const right = L.correct(p);
      let text = L.answer.format(right);
      if (mode === 'fraction' && !text.includes('/')) text = `${text}/1`;
      if (mode === 'int') assert.match(text, /^\d+$/, `butun son kutilgan: ${text}`);
      const ans = L.answer.parse(text);
      assert.ok(ans && L.answer.equal(ans, right), `klaviaturadan kiritilgan javob qabul qilinmadi: ${text}`);
      assert.equal(L.answer.checkForm?.(ans, right, p) ?? null, null, `shakl talabi: ${text}`);
    }
  });

  test(`${name}: 5) o'z so'zi bilan tushuntirish — lotin va kirill namunalari`, () => {
    const s = L.why.samples;
    for (const verdict of ['deep', 'partial', 'rule', 'wrong', 'unknown']) {
      assert.ok(s[verdict]?.length, `namuna yo'q: ${verdict}`);
      for (const text of s[verdict]) assert.equal(L.why.analyze(text), verdict, `"${text}"`);
    }
    const cyr = Object.values(s).flat().filter((t) => /[а-яўқғҳ]/i.test(t));
    assert.ok(cyr.length >= 3, 'kirill yozuvidagi namunalar kerak');
  });

  test(`${name}: 6) ko'rgazma — har bir masala uchun rasm to'g'ri chiziladi`, () => {
    const rng = rngFrom(31);
    for (let i = 0; i < 300; i++) {
      const p = L.generate(rng, { kinds: ALL });
      for (const value of [p.shown, L.correct(p), null]) {
        // Rasm — tokenlar ro'yxati yoki to'liq tavsif ({ eq, numline, ... }).
        const img0 = L.tokens(p, value, 'bilmasvoy');
        const spec = Array.isArray(img0) ? { eq: img0 } : img0;
        assert.equal(spec.eq.filter((t) => t.q).length, value ? 0 : 1, "javob o'rni bitta bo'lishi kerak");
        const img = draw({ ...spec, ...(L.visual?.(p, 3) || {}), label: '1-misol', mood: 1 });
        assert.ok(img.width > 0 && img.height > 0);
      }
      assert.ok(L.picture(p).length > 0);
      // Yordamchi rasm javobni oshkor qilmaydi.
      const hint = L.pictureHint(p);
      if (p.kind === 'nostandart') {
        assert.ok(!hint.includes('olamiz') && !hint.includes("qo'shamiz") && !hint.includes('marta'), hint);
        // Yordamchi rasm pitsa/chiziqqa aylansa, unda noma'lum yashirilgan bo'lishi kerak.
        const bars = (hint.match(/^[🟦🟧🟩⬜].*$/gmu) || []).length;
        if (bars) assert.match(JSON.stringify(L.visual(p, bars)), /hideB|hidden|"\?"/, "noma'lum yashirilmagan");
      }
    }
  });

  test(`${name}: 7–8) to'liq dars engine orqali: har bir turda oxirigacha, takrorlash bilan`, () => {
    for (const kind of KINDS) {
      let finished = 0;
      for (let seed = 1; seed < 400 && finished < 3; seed++) {
        const rng = rngFrom(seed);
        let state = newState();
        state.role = 'student';
        state.lesson = L.id;
        // 3-darajada uchala masala turi ham uchraydi.
        state.lessons = { [L.id]: newProgress() };
        state.lessons[L.id].adapt.level = 3;
        let last = [];
        const send = (ev) => {
          const r = handle(state, ev, rng);
          state = r.state;
          last = r.messages;
          decorate(last, state); // bezak ham xatosiz ishlashi kerak
          return last;
        };
        // Shu turdagi masala chiqquncha /yangi.
        let tries = 0;
        do send({ type: 'command', name: 'yangi' });
        while (state.round.kind !== kind && ++tries < 30);
        if (state.round.kind !== kind) continue;
        const r = state.round;
        const click = (value) => {
          const b = [...last].reverse().find((m) => m.buttons)?.buttons.flat().find((x) => x.data.endsWith(':' + value));
          assert.ok(b, `tugma yo'q: ${value}`);
          return send({ type: 'button', data: b.data });
        };
        if (r.mis === null) {
          click('yes');
        } else {
          click('no');
          click('right');
          assert.equal(state.step, 'fix');
          send({ type: 'text', text: L.answer.format(L.correct(r)) });
        }
        assert.equal(state.step, 'why');
        send({ type: 'text', text: L.why.samples.deep[0] });
        assert.equal(state.step, 'done');
        assert.equal(state.lessons[L.id].stats.rounds, 1);
        finished++;
      }
      assert.equal(finished, 3, `${kind} turidagi dars oxirigacha o'tmadi`);
    }
  });
}
