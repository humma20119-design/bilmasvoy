// «Men kimman?» — to'rtinchi bob: o'zingizni boshqalarning munosabatidan toping. O'yin ekrani. (SVU)
import { SECTIONS as RAW, LEVELS, initial, options, apply, react, worstOutcomes, judge, bestMoves, costOf, need } from './men.js';
import { shell } from './common.js';
import { meadow, SLOT } from './mensahna.js';
import { SECTIONS2, LEVELS2 } from './men2.js';
import { playMen2 } from './menkimman2.js';
import { loadVoices } from '../js/audio.js';

const IMG = 'img/men/';
export const NAME = { bori: "Bo'ri", tulki: 'Tulki', mushuk: 'Mushuk', chopon: "Cho'pon", it: 'It', qoy: "Qo'y", sichqon: 'Sichqon', tovuq: 'Tovuq' };
const DID = { A: 'hurdi', Q: 'qochdi', Y: 'yaqin keldi', P: 'parvo qilmadi' };
const DOES = { A: 'huradi', Q: 'qochadi', Y: 'yaqin keladi', P: 'parvo qilmaydi' };
const VOICE = { it: 'bark', qoy: 'baa', sichqon: 'squeak', tovuq: 'cluck' };
const PUZZLE = ['Jonivorlar munosabati', 'Oz savol, aniq javob', 'Uzoqdan va yaqindan', 'Kun va tun', 'Bittasi niqobda', 'Ikki noma\'lum soya', 'Boshqaning ko\'zi bilan', 'Uch noma\'lum soya', 'Har qadamda yangi qiyofa', 'Boshqaga yo\'l ko\'rsatish'];
const INTRO = [
  "O'zingizni ko'rmaysiz. Jonivorlarga yaqinlashing: kim qochadi, kim yaqin keladi — shundan kimligingizni toping.",
  "Yaqinlashish soni kam. Kimdan boshlashni oldindan o'ylang.",
  "Jonivor uzoqdan boshqacha, yaqindan boshqacha munosabat qiladi. Qochgani esa qaytmaydi.",
  "Bundan buyon jadval yo'q: har safar jonivorlarning fe'li yangi, uni o'zingiz kuzatib o'rganasiz. Kunduzi va tunda ular boshqacha.",
  "Jonivorlardan biri niqobda va teskarisini ko'rsatadi. Kimga ishonishni o'zingiz hal qilasiz.",
  "Yoningizda yana bir soya bor, u ham o'zini bilmaydi. Ikkalangizni ham toping.",
  "Siz borgan jonivorni tuman yopadi. Faqat guvohning munosabatini ko'rasiz.",
  "Uchta soya, hech kim o'zini bilmaydi. Hammasini toping.",
  "Har qadamdan keyin boshqa qiyofaga aylanasiz. Hozir kimsiz?",
  "Hammasi teskari: endi siz bilasiz, adashgan soya esa bilmaydi. Uni o'ziga olib boring.",
];
export const SECTIONS = [...RAW, ...SECTIONS2].map((s, i) => ({ ...s, puzzle: PUZZLE[i], intro: INTRO[i] }));

export function playMen(el, ctx, levelId) {
  loadVoices();
  const hard = LEVELS2.find((l) => l.id === levelId);
  if (hard) return playMen2(el, ctx, hard, SECTIONS[hard.sec], NAME);
  const level = LEVELS.find((l) => l.id === levelId);
  const sec = SECTIONS[level.sec];
  let st = initial(level);
  let used = 0;
  let log = [];
  let busy = false;
  let crossed = new Set();
  let answer = null;
  let run = 0; // «Qaytadan» bosilsa, eski kechikkan amallar bekor bo'ladi

  const ui = shell(el, ctx, {
    city: sec.name,
    index: sec.levels.findIndex((l) => l.id === levelId),
    total: sec.levels.length,
    level,
    best: level.best,
    unit: 'qadam',
    goal: 'Siz kimsiz? Jonivorlar munosabatidan toping',
    notes: [`Ko'pi bilan ${level.k} qadam`],
    rules: [
      ...(level.far ? [{ text: "Uzoqdan ko'rinish — 1 qadam, yaqin borish — 2 qadam. Jonivor uzoqdan va yaqindan har xil munosabat qilishi mumkin.", short: 'Uzoqdan 1, yaqindan 2 qadam' }, { text: 'Qochib ketgan jonivor qaytib kelmaydi.', short: 'Qochgani qaytmaydi' }] : []),
      { text: "Kim kimga qanday munosabat qilishi «Jadval»da yozilgan. Uni istalgan payt ochish mumkin.", short: 'Munosabatlar «Jadval»da' },
    ],
    howto: "Jonivorni bosing — soyangiz unga yaqinlashadi. Mos kelmagan nomzodlarni pastda bosib o'chirib boring. Bitta nomzod qolgach, «Men kimman?»ni bosing. Tavakkal o'tmaydi: ikki kimlik mumkin bo'lsa, javob qabul qilinmaydi.",
    ratio: 1.187,
    sceneClass: 'mk',
    sceneHtml: `${level.seers.map((s) => `<button class="mk-hit" data-seer="${s}" aria-label="${NAME[s]}ga yaqinlashish" style="left:${(SLOT[s][0] * 100).toFixed(0)}%;top:${(SLOT[s][1] * 100).toFixed(0)}%"><span data-tag></span></button>`).join('')}<div class="mk-choose" data-choose hidden></div>`,
    dockExtra: `<div class="mk-row"><small>Mos kelmaganini bosib o'chiring</small><button class="kv-link" data-table>Jadval</button></div><div class="mk-cands" data-cands></div>`,
    action: { label: 'Men kimman?', run: ask },
    winTitle: 'Tuman tarqaldi!',
    skill: "istisno qilish, eng foydali savolni tanlash, boshqaning ko'zi bilan qarash",
    record: () => ({ moves: log.map(({ who, d, res }) => ({ who, d, res })), answer }),
    solution,
    hint,
    reset,
  });
  const view = meadow(ui.scene, level.seers);
  const choose = el.querySelector('[data-choose]');
  const left = () => level.k - used;
  const can = (s) => options(level, st).filter((o) => o.who === s && costOf(level, o.d) <= left());

  function paint() {
    el.querySelector('[data-cands]').innerHTML = level.cand
      .map((c) => `<button class="mk-cand${crossed.has(c) ? ' off' : ''}" data-c="${c}" aria-pressed="${crossed.has(c)}" aria-label="${NAME[c]}"><img src="${IMG}h-${c}.webp" alt=""><small>${NAME[c]}</small></button>`)
      .join('');
    el.querySelectorAll('[data-c]').forEach(
      (b) =>
        (b.onclick = () => {
          const c = b.dataset.c;
          crossed.has(c) ? crossed.delete(c) : crossed.add(c);
          ctx.haptic('soft');
          paint();
        }),
    );
    el.querySelectorAll('[data-seer]').forEach((b) => {
      const s = b.dataset.seer;
      const seen = log.filter((x) => x.who === s && x.shown);
      b.querySelector('[data-tag]').textContent = seen.length ? seen.map((x) => `${level.far ? (x.d === 'f' ? 'uzoqdan ' : 'yaqindan ') : ''}${DID[x.res]}`).join(', ') : NAME[s];
      b.classList.toggle('seen', seen.length > 0);
      b.classList.toggle('spent', !can(s).length);
    });
  }

  function tap(s) {
    if (busy || ui.over()) return;
    choose.hidden = true;
    const o = can(s);
    if (!o.length) {
      if (!left()) return ctx.toast("Qadamlar tugadi. Endi «Men kimman?»ni bosing");
      return ctx.toast(st.av[s] ? 'Yaqin borishga qadam yetmaydi' : log.some((x) => x.who === s && x.res === 'Q') ? `${NAME[s]} qochib ketgan` : `${NAME[s]} javobini berib bo'ldi`);
    }
    if (!level.far) return go(o[0]);
    choose.innerHTML = `<b>${NAME[s]}</b>${['f', 'n'].map((d) => `<button class="kv-btn ghost" data-d="${d}" ${o.some((x) => x.d === d) ? '' : 'disabled'}>${d === 'f' ? "Uzoqdan ko'rinish · 1" : 'Yaqin borish · 2'}</button>`).join('')}`;
    choose.hidden = false;
    choose.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => ((choose.hidden = true), go({ who: s, d: b.dataset.d }))));
  }

  function go(m) {
    busy = true;
    const my = run;
    const c = costOf(level, m.d);
    used += c;
    for (let i = 0; i < c; i++) ui.step();
    const top = worstOutcomes(level, st, m, left());
    const res = top[Math.floor(Math.random() * top.length)].res;
    st = apply(st, m, res);
    const item = { ...m, res, shown: false };
    log.push(item);
    ctx.haptic();
    ui.tip(`${NAME[m.who]} sizga qarayapti…`);
    view.meet(m.who, m.d, res);
    setTimeout(() => {
      if (my !== run) return;
      if (res !== 'P') ctx.sfx(VOICE[m.who]);
      if (res === 'A') ctx.notify('warning');
      item.shown = true;
      ui.tip(`${NAME[m.who]} ${m.d === 'f' && level.far ? 'uzoqdan ' : ''}${DID[res]}`);
      paint();
    }, 1000);
    setTimeout(() => {
      if (my !== run) return;
      busy = false;
      if (left() < 1 || !level.seers.some((s) => can(s).length)) ui.tip("Boshqa qadam yo'q. Endi ayting: siz kimsiz?");
    }, 2900);
    paint();
  }

  function table() {
    const one = (d, title) => `${title ? `<h3>${title}</h3>` : ''}<div class="mk-tablewrap"><table class="mk-table"><tr><th>Siz…</th>${level.seers.map((s) => `<th><img src="${IMG}h-${s}.webp" alt="">${NAME[s]}</th>`).join('')}</tr>${level.cand
      .map((c) => `<tr><th><img src="${IMG}h-${c}.webp" alt="">${NAME[c]}</th>${level.seers.map((s) => `<td class="r${react(s, d, c)}">${DOES[react(s, d, c)]}</td>`).join('')}</tr>`)
      .join('')}</table></div>`;
    ctx.openSheet(`<div class="kv-sheet"><h2>Kim kimga qanday?</h2><p class="kv-muted">Chapda — siz kim bo'lishingiz mumkin, tepada — jonivor nima qiladi.</p>${level.far ? one('f', 'Uzoqdan') + one('n', 'Yaqindan') : one('n')}<button class="kv-btn main wide" data-ok>Yopish</button></div>`, (sh) => (sh.querySelector('[data-ok]').onclick = ctx.closeSheet));
  }

  function ask() {
    if (busy) return;
    choose.hidden = true;
    ctx.openSheet(
      `<div class="kv-sheet"><h2>Men kimman?</h2><p>Kuzatuvlaringizdan bitta kimlik qolgan bo'lsa, uni tanlang.</p><div class="mk-cands big">${level.cand.map((c) => `<button class="mk-cand${crossed.has(c) ? ' off' : ''}" data-a="${c}"><img src="${IMG}h-${c}.webp" alt=""><small>${NAME[c]}</small></button>`).join('')}</div><button class="kv-btn ghost wide" data-no>Hali bilmayman</button></div>`,
      (sh) => {
        sh.querySelector('[data-no]').onclick = ctx.closeSheet;
        sh.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => (ctx.closeSheet(), say(b.dataset.a))));
      },
    );
  }

  function say(who) {
    if (ui.over() || busy) return;
    const j = judge(st, who);
    if (j.ok) {
      answer = who;
      ui.over(true);
      ui.tip(`Siz — ${NAME[who].toLowerCase()}!`);
      ctx.sfx('good');
      view.reveal(who);
      el.querySelectorAll('.mk-hit').forEach((b) => (b.hidden = true));
      return void setTimeout(() => el.isConnected && ui.win(`<p class="mk-thought">${ctx.esc(level.thought)}</p>`), 2300);
    }
    const clash = log.find((x) => react(x.who, x.d, who) !== x.res);
    const my = run;
    view.reveal(j.truth);
    ui.fail(
      {
        title: j.possible ? 'Bu hali aniq emas' : 'Siz u emassiz',
        text: clash
          ? `${NAME[who]} bo'lganingizda, ${NAME[clash.who].toLowerCase()} ${level.far ? (clash.d === 'f' ? 'uzoqdan ' : 'yaqindan ') : ''}boshqacha qilardi: u ${DOES[react(clash.who, clash.d, who)]}, lekin ${DID[clash.res]}.`
          : `Siz ${NAME[who].toLowerCase()} ham, ${NAME[j.truth].toLowerCase()} ham bo'lishingiz mumkin edi. Kuzatuvlar ikkalasiga ham mos keladi.`,
        advice: 'Avval qaysi jonivor nomzodlarni teng ajratishini jadvaldan toping.',
        delay: 2400,
      },
      null,
      () => my === run && restart(),
    );
  }

  function restart() {
    run += 1;
    st = initial(level);
    used = 0;
    log = [];
    busy = false;
    crossed = new Set();
    ui.restartClock();
    view.reset();
    choose.hidden = true;
    ui.tip('Jonivorni bosing — unga yaqinlashasiz');
    paint();
  }
  function reset() {
    if (ui.over()) return;
    restart();
  }

  function hint(stage) {
    if (busy) return false;
    if (stage === 1) {
      ui.tip(st.cand.length === 1 ? "Maslahat: kuzatuvlarga endi faqat bitta nomzod mos keladi" : `Maslahat: hozir ${st.cand.length} ta nomzod mos keladi`);
      return true;
    }
    const m = st.cand.length > 1 && need(level, st) <= left() && bestMoves(level, st)[0];
    ui.tip(st.cand.length === 1 ? 'Maslahat: endi javob bersangiz bo\'ladi' : m ? `Maslahat: ${NAME[m.who].toLowerCase()}ga ${level.far && m.d === 'f' ? "uzoqdan ko'rining" : 'yaqin boring'}` : "Maslahat: qolgan qadam yetmaydi, «Qaytadan»ni bosing");
    return true;
  }

  function solution() {
    // Eng yomon holatdagi yo'l
    const out = [];
    let s = initial(level);
    let l = level.k;
    while (s.cand.length > 1) {
      const m = bestMoves(level, s)[0];
      l -= costOf(level, m.d);
      const r = worstOutcomes(level, s, m, l)[0];
      out.push(`${NAME[m.who]}ga ${level.far && m.d === 'f' ? "uzoqdan ko'rining" : 'yaqin boring'}. Masalan, ${DID[r.res]}: ${r.next.cand.map((c) => NAME[c].toLowerCase()).join(', ')} qoladi`);
      s = r.next;
    }
    return out;
  }

  el.querySelectorAll('[data-seer]').forEach((b) => (b.onclick = () => tap(b.dataset.seer)));
  el.querySelector('[data-table]').onclick = table;
  ui.tip('Jonivorni bosing — unga yaqinlashasiz');
  paint();
}
