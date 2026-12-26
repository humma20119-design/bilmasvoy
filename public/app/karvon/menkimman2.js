// «Men kimman?» 4–10-bo'limlar ekrani. Jadval ham, munosabat yozuvi ham yo'q: fe'l-atvor har urinishda yangi,
// uni o'yinchi «Kuzatish»da o'zi o'rganadi. O'yindan chiqib qaytsa — yangi o'tloq. (SVU)
import { pick, build, seen, natural, narrow, answerOf, solver, guide, unique, form } from './men2.js';
import { shell } from './common.js';
import { meadow, SLOT } from './mensahna.js';

const IMG = 'img/men/';
const VOICE = { it: 'bark', qoy: 'baa', sichqon: 'squeak', tovuq: 'cluck' };
const LOOK = (id, x) => (x === 0 ? (id === 'it' ? 'A' : 'Q') : x === 1 ? 'Y' : 'P');
const SHADE = ['Siz', '2-soya', '3-soya'];
/** O'yinchining fikri («Do'stim» / «O'zim») — faqat shu telefonda */
const fikr = (x) => {
  try {
    if (x) localStorage.setItem('mk-fikr', x);
    return localStorage.getItem('mk-fikr');
  } catch {
    return null;
  }
};

export function playMen2(el, ctx, level, sec, NAME) {
  const low = (x) => NAME[x].toLowerCase();
  let w;
  let v;
  let H;
  let log = [];
  let busy = false;
  let run = 0;
  let u = 0; // tanlangan soya
  let crossed = [];
  let watch = null; // kuzatish: { phase }
  let said = null;
  let first = null; // guvohli bo'limda birinchi tanlangan jonivor
  let started = false;
  const fresh = () => {
    v = pick(level);
    w = build(level, v);
    H = w.H;
    log = [];
    crossed = Array.from({ length: level.souls }, () => new Set());
  };
  fresh();

  const rules = [];
  if (level.day) rules.push({ short: 'Har qadamdan keyin kun va tun almashadi', text: "Birinchi qadam kunduzi. Har qadamdan keyin kun tunga, tun kunga almashadi. Tunda jonivorlar boshqacha tutadi o'zini." });
  if (level.mask) rules.push({ short: 'Bitta jonivor niqobda: teskarisini ko\'rsatadi', text: "Yo'lda bitta jonivor niqobda bo'ladi: qo'rqishi kerak bo'lsa yaqin keladi, yaqin kelishi kerak bo'lsa qo'rqadi. Parvo qilmasa, parvo qilmaydi. «Kuzatish»da hamma o'z holida." });
  if (level.souls > 1) rules.push({ short: `${level.souls} soya — ${level.souls} xil qiyofa`, text: `Bu yerda ${level.souls} ta soya bor, hammasi har xil. Jonivorga qaysi soyani yuborishni pastdan tanlaysiz.` });
  if (level.wit) rules.push({ short: 'Borgan joyingiz ko\'rinmaydi, guvohga qarang', text: "Avval boradigan jonivorni, keyin guvohni bosasiz. Borganingizni tuman yopadi: uning nima qilganini faqat guvoh ko'radi va unga o'zicha munosabat bildiradi." });
  if (level.cyc) rules.push({ short: `Har qadamda keyingi qiyofaga ${level.mir ? 'aylanadi' : 'aylanasiz'}`, text: "Pastdagi qator bo'ylab har qadamdan keyin keyingi qiyofaga o'tiladi, oxirgisidan keyin birinchisi keladi." });
  if (level.mir) rules.push({ short: "Soya munosabatlarga qarab o'zini tanisin", text: "Soyaning kimligini siz ko'rasiz, o'zi bilmaydi. Shunday jonivorlarni tanlangki, ularning munosabati boshqa hech bir nomzodga to'g'ri kelmasin." });
  if (!rules.length) rules.push({ short: "Fe'l-atvorni «Kuzatish»da o'rganing", text: '' });

  const ui = shell(el, ctx, {
    city: sec.name,
    index: sec.levels.findIndex((l) => l.id === level.id),
    total: sec.levels.length,
    level,
    best: level.best,
    unit: 'qadam',
    goal: level.mir ? 'Soyani o\'zini tanishga olib boring' : level.souls > 1 ? 'Hamma soyalar kim ekanini toping' : level.cyc ? 'Hozirgi qiyofangizni toping' : 'Kimligingizni toping',
    notes: [`Ko'pi bilan ${level.k} qadam`],
    rules,
    howto: "Jadval yo'q. «Kuzatish»ni bosib, qiyofalarni birma-bir tanlang: jonivorlar unga navbat bilan munosabat qiladi. Kuzatish qadam olmaydi, xohlagancha qaytaring, qog'ozga belgilab boring. Har urinishda jonivorlarning fe'li yangi. O'yindan chiqib qaytsangiz ham o'tloq yangilanadi.",
    ratio: 1.187,
    sceneClass: 'mk',
    sceneHtml: `<div class="mk-night"></div><div data-hits></div><div class="mk-choose" data-choose hidden></div>`,
    dockExtra: `<div class="mk-row">${level.souls > 1 ? `<span class="mk-souls">${SHADE.slice(0, level.souls).map((n, i) => `<button data-u="${i}" class="s${i}">${n}</button>`).join('')}</span>` : `<small data-note></small>`}<button class="mk-watch" data-watch>Kuzatish</button></div><div class="mk-cands${level.cyc ? ' ring' : ''}" data-cands></div>`,
    action: { label: level.mir ? "O'zini tanidimi?" : 'Men kimman?', run: ask },
    winTitle: level.mir ? "Soya o'zini tanidi!" : 'Tuman tarqaldi!',
    skill: "kuzatish va eslab qolish, istisno qilish, bir necha noma'lumni birga yechish",
    record: () => ({ v, moves: log, answer: said }),
    solution,
    hint,
    reset: () => !ui.over() && again(),
  });
  let view = null;
  const choose = el.querySelector('[data-choose]');
  const hits = el.querySelector('[data-hits]');
  const phaseNow = () => (level.day ? (watch ? watch.phase : log.length % 2) : 0);
  const later = (ms, fn) => {
    const my = run;
    setTimeout(() => my === run && el.isConnected && fn(), ms);
  };

  function scene() {
    ui.scene.querySelectorAll('.mk-bg, .mk-gl, .mk-fog').forEach((n) => n.remove());
    view = meadow(ui.scene, w.seers, { souls: level.souls, back: true });
    if (level.mir) view.show(w.cand[w.truth.ids[0]], 0.4);
    hits.innerHTML = w.seers.map((s, i) => `<button class="mk-hit" data-seer="${i}" aria-label="${NAME[s]}" style="left:${SLOT[s][0] * 100}%;top:${SLOT[s][1] * 100}%"><span>${NAME[s]}</span></button>`).join('');
    hits.querySelectorAll('[data-seer]').forEach((b) => (b.onclick = () => tap(Number(b.dataset.seer))));
  }

  function paint() {
    const now = level.mir ? form(w, w.truth.ids[0], log.length) : -1;
    el.querySelector('[data-cands]').innerHTML = w.cand
      .map((c, i) => `<button class="mk-cand${!watch && crossed[u].has(i) ? ' off' : ''}${watch?.c === i || (!watch && now === i) ? ' cur' : ''}" data-c="${i}" aria-label="${NAME[c]}"><img src="${IMG}h-${c}.webp" alt=""><small>${NAME[c]}</small></button>`)
      .join('');
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => cand(Number(b.dataset.c))));
    el.querySelectorAll('[data-u]').forEach((b) => b.classList.toggle('on', Number(b.dataset.u) === u));
    el.querySelector('[data-watch]').textContent = watch ? 'Kuzatishni tugatish' : 'Kuzatish';
    el.querySelector('[data-watch]').classList.toggle('on', Boolean(watch));
    const note = el.querySelector('[data-note]');
    if (note) note.textContent = watch ? 'Qiyofani bosib kuzating' : level.mir ? 'Belgilangani — soyaning qiyofasi' : level.cyc ? "Qatorda o'ngga aylanasiz" : "Mos kelmaganini o'chiring";
    ui.scene.classList.toggle('night', phaseNow() === 1);
    ui.scene.classList.toggle('watching', Boolean(watch));
    hits.querySelectorAll('[data-seer]').forEach((b) => b.classList.toggle('pick', first === Number(b.dataset.seer)));
  }

  // ---------------------------------------------------------------- kuzatish
  function panel() {
    choose.hidden = !watch;
    if (!watch) return;
    choose.innerHTML = `<b>Kuzatish: qiyofani bosing${level.wit ? ', guvohlar uchun jonivorni bosing' : ''}</b>${level.day ? ['Kunduzi', 'Tunda'].map((t, i) => `<button class="kv-btn ${watch.phase === i ? 'main' : 'ghost'}" data-ph="${i}">${t}</button>`).join('') : ''}`;
    choose.querySelectorAll('[data-ph]').forEach((b) => (b.onclick = () => {
      if (busy) return;
      watch.phase = Number(b.dataset.ph);
      panel();
      paint();
    }));
  }
  el.querySelector('[data-watch]').onclick = () => {
    if (ui.over() || (busy && !watch)) return;
    run += 1;
    busy = false;
    first = null;
    started = true;
    watch = watch ? null : { phase: log.length % 2, c: null };
    view.show(watch ? w.cand[0] : level.mir ? w.cand[form(w, w.truth.ids[0], log.length)] : null, watch ? 0 : 0.4);
    if (watch) watch.c = 0;
    ui.tip(watch ? '' : level.mir ? 'Soyani jonivorga olib boring' : 'Endi jonivorga yaqinlashing');
    panel();
    paint();
    if (watch) demo(0);
  };
  const react = (i, x, d = 0) => {
    const s = w.seers[i];
    view.act(s, LOOK(s, x), d / 1000);
    if (x < 2) later(d, () => ctx.sfx(VOICE[s]));
  };
  function demo(c) {
    busy = true;
    watch.c = c;
    view.show(w.cand[c]);
    paint();
    w.seers.forEach((_, i) => later(500 + i * 1500, () => react(i, natural(w, i, c, watch.phase))));
    later(500 + w.seers.length * 1500 + 700, () => (busy = false));
  }
  function demoWitness(i) {
    busy = true;
    const others = w.seers.map((_, j) => j).filter((j) => j !== i);
    const gap = 1700 + others.length * 1300;
    [0, 1, 2].forEach((x) => {
      later(x * gap, () => {
        ui.tip(`${NAME[w.seers[i]]}ga qarang, keyin guvohlarga`);
        react(i, x);
      });
      others.forEach((j, n) => later(x * gap + 1500 + n * 1300, () => react(j, w.g[j][x])));
    });
    later(3 * gap, () => ((busy = false), ui.tip('')));
  }
  function cand(i) {
    if (watch) return busy ? ctx.toast("Jonivorlarni oxirigacha kuzating") : demo(i);
    if (level.mir) return;
    crossed[u].has(i) ? crossed[u].delete(i) : crossed[u].add(i);
    ctx.haptic('soft');
    paint();
  }

  // ---------------------------------------------------------------- qadam
  function tap(i) {
    if (ui.over()) return;
    if (watch) return busy ? undefined : level.wit ? demoWitness(i) : ctx.toast('Kuzatish: pastdan qiyofa tanlang');
    if (busy) return;
    if (log.length >= level.k) return ctx.toast(`Qadamlar tugadi. «${level.mir ? "O'zini tanidimi?" : 'Men kimman?'}»ni bosing`);
    if (!level.wit) return go({ s: i, u });
    if (first === null) {
      first = i;
      ui.tip(`${NAME[w.seers[i]]}ga borasiz. Endi guvohni bosing`);
      return paint();
    }
    if (first === i) {
      first = null;
      ui.tip('Boradigan jonivorni bosing');
      return paint();
    }
    const a = { s: first, w: i, u: 0 };
    first = null;
    go(a);
  }
  function go(a) {
    busy = true;
    started = true;
    const t = log.length;
    const res = seen(w, w.truth, a, t);
    H = narrow(w, H, a, t, res);
    const main = w.seers[a.s];
    ui.step();
    ctx.haptic();
    ui.tip(level.wit ? `Tuman ${low(main)}ni yopdi. Guvoh — ${low(w.seers[a.w])}` : `${NAME[main]}ga qarang…`);
    paint();
    if (level.wit) {
      view.meet(main, 'n', null, 0);
      view.veil(main);
      ui.scene.classList.add('veil');
      later(1700, () => react(a.w, res));
    } else {
      view.meet(main, 'n', LOOK(main, res), a.u);
      if (res < 2) later(1000, () => ctx.sfx(VOICE[main]));
    }
    later(level.wit ? 4300 : 3700, () => {
      log.push(a);
      busy = false;
      view.veil(null);
      later(600, () => ui.scene.classList.remove('veil'));
      if (level.mir) view.show(w.cand[form(w, w.truth.ids[0], log.length)], 0.4);
      ui.tip(log.length >= level.k ? (level.mir ? "Qadam tugadi. Soya o'zini tanidimi?" : "Qadam tugadi. Endi ayting: siz kimsiz?") : level.day ? (log.length % 2 ? 'Tun tushdi' : 'Tong otdi') : level.cyc ? 'Qiyofa almashdi' : '');
      paint();
    });
  }

  // ---------------------------------------------------------------- javob
  function ask() {
    if (busy || ui.over()) return;
    if (watch) return ctx.toast('Avval kuzatishni tugating');
    if (level.mir) return unique(H) ? won() : lost(`Soya hali ikkilanyapti: u o'zini ${names(other())} deb ham o'ylashi mumkin.`);
    const sel = [];
    ctx.openSheet(
      `<div class="kv-sheet"><h2>${level.souls > 1 ? 'Kim kim?' : level.cyc ? 'Hozir men kimman?' : 'Men kimman?'}</h2>${Array.from({ length: level.souls }, (_, i) => `${level.souls > 1 ? `<h3 class="mk-who s${i}">${SHADE[i]}</h3>` : ''}<div class="mk-cands big" data-g="${i}">${w.cand.map((c, j) => `<button class="mk-cand${crossed[i].has(j) ? ' off' : ''}" data-a="${j}"><img src="${IMG}h-${c}.webp" alt=""><small>${NAME[c]}</small></button>`).join('')}</div>`).join('')}<button class="kv-btn main wide" data-yes disabled>Javobim shu</button><button class="kv-btn ghost wide" data-no>Hali bilmayman</button></div>`,
      (sh) => {
        const yes = sh.querySelector('[data-yes]');
        sh.querySelector('[data-no]').onclick = ctx.closeSheet;
        sh.querySelectorAll('[data-g]').forEach((g) =>
          g.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
            sel[Number(g.dataset.g)] = Number(b.dataset.a);
            g.querySelectorAll('[data-a]').forEach((x) => x.classList.toggle('cur', x === b));
            yes.disabled = new Set(sel.filter((x) => x !== undefined)).size < level.souls;
          })),
        );
        yes.onclick = () => (ctx.closeSheet(), say(sel.join()));
      },
    );
  }
  const names = (key) => key.split(',').map((c) => low(w.cand[c])).join(', ').replace(/, ([^,]*)$/, ' va $1');
  const other = (not) => answerOf(w, H.find((h) => answerOf(w, h, log.length) !== (not ?? answerOf(w, w.truth, log.length))) || w.truth, log.length);
  function say(key) {
    const t = log.length;
    if (unique(H) && key === answerOf(w, w.truth, t)) return won();
    if (!H.some((h) => answerOf(w, h, t) === key)) return lost("Bu javob ko'rganlaringizga to'g'ri kelmaydi.");
    lost(`Hali aniq emas: ko'rganlaringizga ${names(other(key))} ham to'g'ri keladi.`);
  }
  function won() {
    said = answerOf(w, w.truth, log.length);
    ui.over(true);
    ctx.sfx('good');
    hits.innerHTML = '';
    said.split(',').forEach((c, i) => view.reveal(w.cand[c], i));
    ui.tip(level.mir ? "Soya o'zini tanidi" : `${level.souls > 1 ? '' : 'Siz — '}${names(said)}!`);
    const before = fikr();
    const q = level.id === 'mk-ozgarish1' || level.id === 'mk-ozgarish5';
    const extra = `<p class="mk-thought">${ctx.esc(level.thought)}</p>${q ? `<div class="mk-ask"><p>Sizni kim yaxshiroq biladi?${level.id.endsWith('5') && before ? ` Bo'lim boshida «${ctx.esc(before)}» degan edingiz.` : ''}</p><button class="kv-btn ghost" data-fikr="Do'stim">Do'stim</button><button class="kv-btn ghost" data-fikr="O'zim">O'zim</button></div>` : ''}`;
    if (q)
      document.addEventListener('click', function pickOne(e) {
        const b = e.target.closest('[data-fikr]');
        if (!b) return;
        document.removeEventListener('click', pickOne);
        const old = before;
        const now = b.dataset.fikr;
        fikr(now);
        b.parentElement.innerHTML = `<p>${level.id.endsWith('5') && old ? (old === now ? `Fikringiz o'zgarmadi: «${ctx.esc(old)}».` : `Fikringiz o'zgardi: avval «${ctx.esc(old)}», endi «${ctx.esc(now)}».`) : "Yozib qo'ydim. Bo'lim oxirida yana so'rayman."}</p>`;
      });
    later(2300, () => ui.win(extra));
  }
  function lost(text) {
    if (!level.mir) answerOf(w, w.truth, log.length).split(',').forEach((c, i) => view.reveal(w.cand[c], i));
    ui.fail({ title: level.mir ? 'Yo\'l yetmadi' : 'Bu javob o\'tmadi', text, advice: "Endi yangi o'tloq: jonivorlarning fe'li ham, kimligingiz ham boshqa.", delay: level.mir ? 700 : 2400 }, null, again);
  }

  function again(msg) {
    run += 1;
    busy = false;
    watch = null;
    first = null;
    u = 0;
    started = false;
    fresh();
    ui.restartClock();
    scene();
    panel();
    paint();
    ui.tip(typeof msg === 'string' ? msg : "Yangi o'tloq. Avval «Kuzatish»ni bosing");
  }

  // O'yindan chiqib qaytsa (masalan, boshqa ilovaga) — yangi o'tloq
  let hidden = 0;
  document.addEventListener('visibilitychange', function away() {
    if (!el.isConnected) return document.removeEventListener('visibilitychange', away);
    if (document.hidden) hidden = Date.now();
    else if (hidden && Date.now() - hidden > 1500 && started && !ui.over()) {
      ctx.closeSheet();
      again("Siz chiqib ketdingiz: o'tloq yangilandi");
    }
  });

  // ---------------------------------------------------------------- maslahat, yechim
  const word = (a, x = w) => (level.wit ? `${low(x.seers[a.s])}ga boring, guvoh — ${low(x.seers[a.w])}` : `${level.souls > 1 ? `${SHADE[a.u]}: ` : ''}${low(x.seers[a.s])}ga boring`);
  function hint(stage) {
    if (busy || watch) return ctx.toast('Avval kuzatishni tugating'), false;
    const left = level.k - log.length;
    const n = new Set(H.map((h) => h.ids.join())).size;
    if (stage === 1) {
      ui.tip(n === 1 ? 'Maslahat: endi javob aniq' : `Maslahat: hozir ${n} ta javob mumkin`);
      return true;
    }
    const a = n > 1 && (level.mir ? guide(w, H, log.length, left)[0]?.[0] : solver(w).best(H, log.length, left)[0]);
    ui.tip(n === 1 ? 'Maslahat: endi javob aniq' : a ? `Maslahat: ${word(a)}` : "Maslahat: qolgan qadam yetmaydi, «Qaytadan»ni bosing");
    return true;
  }
  function solution() {
    if (level.mir) return guide(w)[0].map((a) => word(a));
    const S = solver(w);
    const out = [];
    let h = w.H;
    for (let t = 0; t < level.k && !unique(h); t++) {
      const a = S.best(h, t, level.k - t)[0];
      h = narrow(w, h, a, t, seen(w, w.truth, a, t));
      out.push(word(a));
    }
    out[out.length - 1] += `. Javob: ${names(answerOf(w, w.truth, out.length))}`;
    return out;
  }

  el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => {
    u = Number(b.dataset.u);
    ctx.haptic('soft');
    paint();
  }));
  scene();
  paint();
  ui.tip("Avval «Kuzatish»ni bosing");
}
