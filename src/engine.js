// Bilmasvoy suhbat mantig'i. Telegram'ga bog'liq emas: holat (state) va hodisa (event)
// olib, yangi holat va yuboriladigan xabarlar ro'yxatini qaytaradi.
//
// Hodisalar (barchasida ixtiyoriy: firstName — ism, faqat shu xabar uchun; now — vaqt, ms):
//   { type: 'command', name: 'start' | 'yangi' | 'natija' | 'yordam' }
//   { type: 'button', data: '<raund>:<qadam>:<qiymat>' }
//   { type: 'text', text }
//
// Xabar: { text, buttons?: [[{ text, data }]], image?: tokens, think?: ms }
//   image — misol rasmi (render.js), think — "yozmoqda..." ko'rinadigan vaqt.

import * as topic from './topics/kasrlar.js';
import { equal, parse, reduce, gcd } from './fraction.js';
import * as persona from './persona.js';
import * as adaptive from './adaptive.js';
import { analyze } from './explain.js';

export const LEVELS = [
  { xp: 0, title: 'Bilmasvoy' },
  { xp: 30, title: 'Ozgina biladigan Bilmasvoy' },
  { xp: 70, title: 'Kasrchi Bilmasvoy' },
  { xp: 120, title: 'Kasr bilimdoni Bilmasvoy' },
  { xp: 180, title: 'Kasr ustasi Bilmasvoy' },
  { xp: 260, title: 'Bilarmon (sobiq Bilmasvoy)' },
];

export function newState() {
  return upgrade({});
}

/** Eski versiyadagi holatni yangi maydonlar bilan to'ldiradi. */
export function upgrade(s) {
  s.v = 2;
  s.role ??= null;
  s.xp ??= 0;
  s.level ??= 0;
  s.roundNo ??= 0;
  s.step ??= 'menu';
  s.round ??= null;
  s.tries ??= 0;
  s.mood ??= 0;
  s.streak ??= 0;
  s.struggles ??= 0;
  s.stats ??= {};
  const st = s.stats;
  for (const k of ['rounds', 'spotted', 'missed', 'falseAlarm', 'confirmed', 'fixedFirst', 'fixedLater', 'trustTrap', 'explained', 'reviewsCaught'])
    st[k] ??= 0;
  st.why ??= { deep: 0, rule: 0, bad: 0 };
  st.own ??= {};
  adaptive.ensure(s);
  return s;
}

export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  return i;
}

export function handle(prev, event, rng = Math.random) {
  const s = upgrade(structuredClone(prev || {}));
  const out = [];
  const say = (text, buttons, image, think) => {
    const m = { text };
    if (buttons) m.buttons = buttons;
    if (image) m.image = image;
    if (think) m.think = think;
    out.push(m);
  };
  say.out = out;
  const ctx = {
    now: event.now ?? Date.now(),
    name: event.firstName ? escapeHtml(String(event.firstName).slice(0, 30)) : null,
    rng,
  };

  const welcome = persona.welcomeBack(s, ctx.now, ctx.name);
  if (welcome && !(event.type === 'command' && event.name === 'start')) say(welcome);

  if (event.type === 'command') {
    if (event.name === 'start') return start(s, say, ctx);
    if (event.name === 'yangi') {
      if (s.role !== 'student') return start(s, say, ctx);
      return nextRound(s, say, ctx);
    }
    if (event.name === 'natija') {
      say(report(s), [[btn('➡️ Davom etamiz', s, 'go')]]);
      return done(s, say);
    }
    say(help(), [[btn('🏠 Bosh menyu', s, 'home')]]);
    return done(s, say);
  }

  if (event.type === 'button') {
    const [rn, step, value] = String(event.data || '').split(':');
    if (value === 'home') return start(s, say, ctx);
    if (Number(rn) !== s.roundNo || (step !== s.step && value !== 'go')) {
      say('Bu tugma eskirib qolgan 🙂 Eng oxirgi xabardagi tugmalardan foydalaning.');
      return done(s, say);
    }
    if (value === 'go') return resume(s, say, ctx);
    switch (s.step) {
      case 'menu':
        return onMenu(s, say, value, ctx);
      case 'judge':
        return onJudge(s, say, value, ctx);
      case 'recheck':
        return onRecheck(s, say, value, ctx);
      case 'where':
        return onWhere(s, say, value, ctx);
      case 'why':
        return onWhy(s, say, value, ctx);
      case 'probe':
        return onProbe(s, say, value, ctx);
      case 'done':
        return onDone(s, say, value, ctx);
      default:
        return done(s, say);
    }
  }

  if (event.type === 'text') {
    if (s.step === 'fix') return onFix(s, say, event.text, ctx);
    if (s.step === 'why' || s.step === 'explain') return onExplain(s, say, event.text, ctx);
    if (s.step === 'menu' && !s.role) return start(s, say, ctx);
    say('Men hozir tugmalar orqali gaplashyapman 🙂 Pastdagi tugmalardan birini bosing.');
    return done(s, say);
  }

  return done(s, say);
}

function done(s, say) {
  return { state: s, messages: say.out };
}

// ---------------------------------------------------------------- menyu

function start(s, say, ctx) {
  s.step = 'menu';
  s.roundNo++;
  say(
    `${persona.hello(ctx.now, ctx.name)}\n\nMen — Bilmasvoy 🤔. Hech narsani tushunmayman, lekin o'rganishni juda xohlayman!\n\nSiz kimsiz?`,
    [[btn("🎒 Men o'quvchiman", s, 'student')], [btn("👩‍🏫 Men o'qituvchiman", s, 'teacher')]],
  );
  return done(s, say);
}

function onMenu(s, say, value, ctx) {
  if (value === 'student') {
    s.role = 'student';
    s.step = 'ready';
    say(
      `Zo'r! Unda siz mening ustozim bo'lasiz 🎓\n\nBugun darsda "${topic.title}" mavzusini o'tdik. ` +
        `Men misollarni yechdim, lekin to'g'ri yechdimmi — bilmayman 😅\n\n` +
        `Tekshirib berasizmi? Xato qilsam, qayerda adashganimni tushuntiring.`,
      [[btn("Ha, o'rgataman! 💪", s, 'go')]],
    );
    return done(s, say);
  }
  if (value === 'teacher') {
    s.role = 'teacher';
    say(
      "👩‍🏫 O'qituvchilar bo'limi — pedagogik simulyator — tayyorlanmoqda.\n\n" +
        "Unda Bilmasvoy haqiqiy qiynalayotgan o'quvchi rolini o'ynaydi, siz esa turli usullar bilan tushuntirasiz " +
        "va qaysi usul samara berganini ko'rasiz.\n\nHozircha o'quvchilar bo'limini sinab ko'ring:",
      [[btn("🎒 O'quvchi bo'limini ko'rish", s, 'student')]],
    );
    return done(s, say);
  }
  return done(s, say);
}

/** "Davom etamiz" — joriy savolni qayta beradi yoki yangi misol boshlaydi. */
function resume(s, say, ctx) {
  const r = s.round;
  switch (s.step) {
    case 'judge':
      say("Men shunday yechdim 👆 To'g'rimi?", judgeButtons(s), equation(r, r.shown, 'bilmasvoy'));
      break;
    case 'recheck':
      say(`Men shunday yozgandim 👆\n\nRasm bilan tekshirsak:\n${topic.picture(r)}\n\nTo'g'rimi?`, judgeButtons(s, '❌ Xato ekan'), equation(r, r.shown, 'bilmasvoy'));
      break;
    case 'where':
      askWhere(s, say, ctx, 'Qayerda adashdim?');
      break;
    case 'why':
      askWhy(s, say, ctx);
      break;
    case 'explain':
      say("O'z so'zlaringiz bilan yozib yuboring: nega maxraj o'zgarmaydi? ✍️");
      break;
    case 'probe':
      askProbe(s, say);
      break;
    case 'fix':
      say("To'g'ri javobni yozib yuboring (masalan: <b>3/4</b>).", null, equation(r, null));
      break;
    default:
      if (s.role === 'student') return nextRound(s, say, ctx);
      return start(s, say, ctx);
  }
  return done(s, say);
}

// ---------------------------------------------------------------- raund

function nextRound(s, say, ctx) {
  const { rng, now } = ctx;
  persona.settleMood(s);
  s.roundNo++;
  const lv = adaptive.params(s);
  const review = adaptive.dueReview(s, now);
  s.round = topic.generate(rng, { ...lv, forceMis: review });
  s.round.review = Boolean(review && s.round.mis === review);
  // Bilmasvoy o'ziga qanchalik ishonadi — bu to'g'rilikka bog'liq emas (o'quvchi tekshirishni o'rgansin).
  const c = rng();
  s.round.conf = c < 0.35 ? 'sure' : c < 0.6 ? 'unsure' : null;
  s.round.firstTry = true;
  s.tries = 0;
  s.step = 'judge';
  const r = s.round;

  let text = `${persona.face(s.mood)} ${persona.phrase(s, 'present', rng)}`;
  // Ovoz chiqarib o'ylash: oson darajada doim, o'rtada ba'zan, qiyin darajada hech qachon.
  if (rng() < lv.reasoning) text += `\n\n💭 <i>${topic.reasoning(r).join('\n')}</i>`;
  if (r.conf) text += `\n\n${persona.phrase(s, r.conf, rng)}`;
  text += "\n\nTo'g'rimi?";
  say(text, judgeButtons(s), equation(r, r.shown, 'bilmasvoy'), 900 + Math.floor(rng() * 700));
  return done(s, say);
}

function judgeButtons(s, noText = '❌ Xato') {
  return [[btn("✅ To'g'ri", s, 'yes'), btn(noText, s, 'no')]];
}

function onJudge(s, say, value, ctx) {
  const { rng, now } = ctx;
  const r = s.round;
  const wrong = r.mis !== null;
  if (value === 'no' && wrong) {
    s.stats.spotted++;
    addXp(s, 5);
    persona.changeMood(s, 1);
    if (r.review) {
      s.stats.reviewsCaught++;
      adaptive.caught(s, r.mis, now);
      say("🎯 Ura! Bu safar bu tuzoqqa tushmadingiz! O'tgan safar ikkalamiz ham shu joyda adashgandik.");
    }
    if (r.conf === 'sure') say("Men shunchalik ishonch bilan aytgandim-a... 😳 Demak, ishonch — hali to'g'rilik degani emas ekan!");
    s.step = 'where';
    askWhere(s, say, ctx, persona.phrase(s, 'spotted', rng));
    return done(s, say);
  }
  if (value === 'yes' && !wrong) {
    s.stats.confirmed++;
    addXp(s, 5);
    persona.changeMood(s, 1);
    say(persona.phrase(s, 'confirmed', rng));
    askWhy(s, say, ctx);
    return done(s, say);
  }
  if (value === 'yes' && wrong) {
    // O'quvchi Bilmasvoyning xatosiga qo'shildi — ehtimol o'zida ham shu tasavvur bor.
    s.stats.missed++;
    s.stats.own[r.mis] = (s.stats.own[r.mis] || 0) + 1;
    if (r.conf === 'sure') s.stats.trustTrap++;
    r.firstTry = false;
    adaptive.fell(s, r.mis, now);
    s.step = 'recheck';
    say(
      `Hurraa! 🥳 ...Shoshmang, rasm chizib tekshirib ko'ray-chi:\n\n${topic.picture(r)}\n\n` +
        `Hmm... rasmda boshqacha chiqyapti 🤔 Men esa yuqoridagidek yozgandim 👆\n\nBaribir to'g'rimi?`,
      judgeButtons(s, '❌ Xato ekan'),
      equation(r, r.shown, 'bilmasvoy'),
      1200,
    );
    return done(s, say);
  }
  // To'g'ri yechimni xato deb o'yladi.
  s.stats.falseAlarm++;
  r.firstTry = false;
  s.step = 'fix';
  say(
    `Rostdanmi? 😮 Men rasm chizib tekshirgandim:\n\n${topic.picture(r)}\n\n` +
      `Unda to'g'ri javob nima? Kasrni <b>3/4</b> ko'rinishida yozib yuboring.`,
  );
  return done(s, say);
}

function onRecheck(s, say, value, ctx) {
  const r = s.round;
  const m = topic.findMisconception(r.mis);
  if (value === 'no') {
    addXp(s, 3);
    s.step = 'where';
    askWhere(s, say, ctx, "Ha, rasm yolg'on gapirmaydi 😅 Unda qayerda adashdim?");
    return done(s, say);
  }
  // Ikkinchi marta ham "to'g'ri" dedi — Bilmasvoy o'zi tushunib, yumshoq tushuntiradi.
  s.step = 'fix';
  say(
    `Men o'ylab ko'rdim va o'zim tushundim shekilli 🤔\n\n${m.hint(r)}\n\n` +
      `Demak men xato qilganman. Endi siz to'g'ri javobni yozib bering — men solishtiraman. (Masalan: <b>3/4</b>)`,
    null,
    null,
    1500,
  );
  return done(s, say);
}

function askWhere(s, say, ctx, question) {
  const opts = topic.whereOptions(s.round, ctx.rng);
  say(question, opts.map((o) => [btn(o.text, s, o.id)]));
}

function onWhere(s, say, value, ctx) {
  const r = s.round;
  if (value === 'right') {
    addXp(s, 5);
    s.step = 'fix';
    s.tries = 0;
    say("Aha, endi tushundim qayerda adashganimni! 💡\n\nUnda to'g'ri javob nima chiqadi? Yozib yuboring (masalan: <b>3/4</b>).");
    return done(s, say);
  }
  s.tries++;
  r.firstTry = false;
  if (s.tries < 2) {
    say(
      'Hmm, unaqa emas shekilli 🤔 Men yozgan misolga yana bir qarang 👆 Surat va maxrajni alohida tekshiring.' +
        `\n\n💭 <i>${topic.reasoning(r).join('\n')}</i>`,
      null,
      equation(r, r.shown, 'bilmasvoy'),
    );
    askWhere(s, say, ctx, 'Qayerda adashdim?');
    return done(s, say);
  }
  const m = topic.findMisconception(r.mis);
  s.step = 'fix';
  s.tries = 0;
  say(`Men o'zim topdim: <b>${m.where.toLowerCase()}</b> 😅\n\n${m.hint(r)}\n\nEndi to'g'ri javobni yozib bering (masalan: <b>3/4</b>).`, null, null, 1200);
  return done(s, say);
}

// ---------------------------------------------------------------- to'g'ri javobni yozish

function onFix(s, say, text, ctx) {
  const { rng, now } = ctx;
  const r = s.round;
  const ans = parse(text);
  if (!ans) {
    say("Kasrni raqamlar bilan, masalan <b>3/4</b> ko'rinishida yozing 🙂");
    return done(s, say);
  }
  const right = topic.correct(r);
  if (equal(ans, right)) {
    if (s.tries === 0) s.stats.fixedFirst++;
    else s.stats.fixedLater++;
    addXp(s, s.tries === 0 ? 10 : 5);
    const tokens = equation(r, ans, 'right');
    let note = '';
    const red = reduce(ans);
    if (gcd(ans[0], ans[1]) > 1 && red[1] !== 1) {
      tokens.push({ op: '=' }, { frac: red, color: 'right' });
      note = " Uni qisqartirsa ham bo'lar ekan.";
    }
    // Bilmasvoy — o'rganuvchi: baho qo'ymaydi, ustozidan o'rganib, rasm bilan o'zi ishonch hosil qiladi.
    say(
      `${persona.phrase(s, 'learned', rng)}${note}\n\nRasm chizib tekshirib ko'rdim — haqiqatan ham shunday chiqdi:\n\n${topic.picture(r)}`,
      null,
      tokens,
      700,
    );
    askWhy(s, say, ctx);
    return done(s, say);
  }
  s.tries++;
  r.firstTry = false;
  const m = topic.diagnose(r, ans);
  if (m) {
    s.stats.own[m.id] = (s.stats.own[m.id] || 0) + 1;
    adaptive.fell(s, m.id, now);
  }
  if (s.tries >= 3) {
    say(
      `Ustoz, keling, rasm chizib birga hisoblab ko'raylik 🤝\n\n${topic.picture(r)}\n\n` +
        (m ? m.hint(r) : "Maxraj o'zgarmaydi, faqat suratlar bilan amal bajariladi."),
      null,
      equation(r, right, 'right'),
      1200,
    );
    askWhy(s, say, ctx);
    return done(s, say);
  }
  if (m) {
    say(
      `Voy, ustoz, siz ham men kabi qildingizmi? 🙈 Men rasm chizib o'ylab ko'rdim:\n\n${m.hint(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      equation(r, ans, 'student'),
      1000,
    );
  } else {
    say(
      `Hmm, ustoz, men rasm chizib tekshirib ko'rdim — boshqacha chiqyapti 🤔\n\n${pictureNoAnswer(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      equation(r, ans, 'student'),
      1000,
    );
  }
  return done(s, say);
}

// ---------------------------------------------------------------- nega?

function askWhy(s, say, ctx) {
  s.step = 'why';
  s.tries = 0;
  const opts = topic.whyOptions(s.round, ctx.rng);
  say(
    "Yana bir savolim bor 🤔 <b>Nega maxraj o'zgarmay qoladi?</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️",
    [...opts.map((o) => [btn(o.text, s, o.id)]), [btn("✍️ O'zim tushuntiraman", s, 'explain')]],
  );
}

function onWhy(s, say, value, ctx) {
  const r = s.round;
  if (value === 'explain') {
    s.step = 'explain';
    say("Zo'r! Eshitaman 👂 Nega maxraj o'zgarmasligini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: pitsa yoki olma bo'laklari haqida o'ylab ko'ring 🍕</i>");
    return done(s, say);
  }
  if (value === 'deep') {
    if (s.tries === 0) s.stats.why.deep++;
    addXp(s, s.tries === 0 ? 10 : 5);
    say(
      `💡 Tushundim! Pitsani ${r.n} bo'lakka bo'lsak, har bir bo'lak — butunning ${r.n} dan biri. ` +
        `Bo'laklarni ${r.op === '+' ? "qo'shsak" : 'olib tashlasak'} ham, bo'laklarning o'zi kichrayib yoki kattalashib qolmaydi!`,
    );
    return finishRound(s, say, ctx);
  }
  if (value === 'rule') {
    if (s.tries === 0) s.stats.why.rule++;
    s.tries++;
    r.firstTry = false;
    say(
      "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nPitsa bo'laklarini o'ylab ko'ring 🍕",
      [
        ...topic.whyOptions(r, ctx.rng).filter((o) => o.id !== 'rule').map((o) => [btn(o.text, s, o.id)]),
        [btn("✍️ O'zim tushuntiraman", s, 'explain')],
      ],
    );
    return done(s, say);
  }
  if (s.tries === 0) s.stats.why.bad++;
  s.tries++;
  r.firstTry = false;
  if (s.tries >= 2) {
    say(explainMyself(r));
    return finishRound(s, say, ctx);
  }
  say(
    "Hmm, bunga ishonmayman 🤨 Rasmga qarang — bo'laklarning kattaligi o'zgardimi?\n\n" + topic.picture(r),
    topic.whyOptions(r, ctx.rng).map((o) => [btn(o.text, s, o.id)]),
  );
  return done(s, say);
}

/** O'quvchining o'z so'zlari bilan yozgan tushuntirishi. */
function onExplain(s, say, text, ctx) {
  const r = s.round;
  const verdict = analyze(text);
  const verb = r.op === '+' ? "qo'shamiz" : 'ayiramiz';
  if (verdict === 'deep') {
    s.stats.explained++;
    if (s.tries === 0) s.stats.why.deep++;
    addXp(s, 15);
    persona.changeMood(s, 1);
    say(
      `💡 Demak, siz aytyapsizki: bo'laklarning <b>kattaligi o'zgarmaydi</b>, biz faqat ularning <b>sonini</b> ${verb}. ` +
        `Shuning uchun maxraj o'sha-o'sha qoladi!\n\nVoy, o'z so'zlaringiz bilan juda zo'r tushuntirdingiz! Endi buni hech qachon unutmayman 🤗`,
      null,
      null,
      1100,
    );
    return finishRound(s, say, ctx);
  }
  s.tries++;
  r.firstTry = false;
  if (verdict === 'partial') {
    s.step = 'probe';
    say("Bo'laklar haqida to'g'ri gapiryapsiz! 👍 Lekin bitta narsani tushunmadim...", null, null, 800);
    askProbe(s, say);
    return done(s, say);
  }
  if (s.tries >= 3) {
    say(`Men ham o'ylab ko'rdim... ${explainMyself(r)}`, null, null, 1000);
    return finishRound(s, say, ctx);
  }
  s.step = 'explain';
  if (verdict === 'rule') {
    if (s.tries === 1) s.stats.why.rule++;
    say("Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Qoidani unutsam, qanday eslab qolaman? Pitsa bo'laklari haqida o'ylab, yana yozib ko'ring 🍕");
  } else if (verdict === 'wrong') {
    if (s.tries === 1) s.stats.why.bad++;
    say(`Hmm, bunga ishonmayman 🤨 Rasmga qarang — bo'laklarning kattaligi o'zgardimi?\n\n${topic.picture(r)}\n\nBoshqacha tushuntirib ko'rasizmi?`);
  } else {
    say("Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: bo'laklar haqida yoki maxraj nimani bildirishi haqida.");
  }
  return done(s, say);
}

function askProbe(s, say) {
  const verb = s.round.op === '+' ? "qo'shganimizda" : 'olib tashlaganimizda';
  say(`Bo'laklarni ${verb}, har bir bo'lakning <b>kattaligi</b> o'zgaradimi?`, [
    [btn("Ha, o'zgaradi", s, 'yes'), btn("Yo'q, o'zgarmaydi", s, 'no')],
  ]);
}

function onProbe(s, say, value, ctx) {
  const r = s.round;
  if (value === 'no') {
    s.stats.explained++;
    addXp(s, 10);
    say(
      `💡 Aha! Bo'laklar o'sha-o'sha kattalikda qoladi, faqat soni o'zgaradi — shuning uchun maxraj ham o'zgarmaydi! ` +
        `Siz menga o'z fikringiz bilan tushuntirdingiz, rahmat 🤗`,
    );
    return finishRound(s, say, ctx);
  }
  say(`Hmm, rasmga qarang 🤔\n\n${topic.picture(r)}\n\nKatakchalar o'lchami bir xil-ku! ${explainMyself(r)}`, null, null, 900);
  return finishRound(s, say, ctx);
}

function explainMyself(r) {
  return (
    `Men shunday tushundim: ${r.n} — butun nechta bo'lakka bo'linganini bildiradi. ` +
    `Biz bo'laklarni ${r.op === '+' ? "qo'shdik" : 'olib tashladik'}, lekin butunni qaytadan bo'lmadik. Shuning uchun maxraj o'zgarmaydi 🍕`
  );
}

// ---------------------------------------------------------------- raund oxiri

function finishRound(s, say, ctx) {
  const { rng } = ctx;
  const r = s.round;
  s.stats.rounds++;
  s.step = 'done';
  const success = Boolean(r && r.firstTry);
  const mood = persona.streakReaction(s, success, rng);
  if (!success) persona.changeMood(s, -1);
  if (mood) say(mood);

  const change = adaptive.recordRound(s, success);
  if (change === 'up') say(`💪 Ustoz, siz juda zo'rsiz! Endi qiyinroq misollar yechib ko'raman. Daraja: ${adaptive.params(s).label}`);
  if (change === 'down') say(`🌱 Keling, biroz osonroq misollar bilan mashq qilaylik — shoshmasdan, puxta o'rganamiz. Daraja: ${adaptive.params(s).label}`);

  const lvl = levelFor(s.xp);
  if (lvl > s.level) {
    s.level = lvl;
    persona.changeMood(s, 2);
    // Bilmasvoy o'rganganini ko'rsatadi: yangi misolni o'zi to'g'ri yechadi.
    let demo = topic.generate(rng, adaptive.params(s));
    demo = { ...demo, mis: null, shown: topic.correct(demo) };
    say(
      `🎉 <b>Yangi daraja!</b> Endi men — ${persona.face(s.mood)} <b>${LEVELS[lvl].title}</b>!\n\n` +
        `Qarang, endi o'zim yecha olaman 😎👆\nBularning hammasini siz o'rgatdingiz, ${persona.call(ctx.name, rng)}!`,
      null,
      equation(demo, demo.shown, 'right'),
      1000,
    );
  }
  say(`${persona.face(s.mood)} ${persona.phrase(s, 'thanks', rng).replace('ustoz!', `${persona.call(ctx.name, rng)}!`)} Darajam: <b>${LEVELS[s.level].title}</b> · ⭐ ${s.xp}`, [
    [btn('➡️ Yana bitta misol', s, 'next')],
    [btn('📊 Natijalarim', s, 'stats')],
  ]);
  return done(s, say);
}

function onDone(s, say, value, ctx) {
  if (value === 'next') return nextRound(s, say, ctx);
  if (value === 'stats') {
    say(report(s), [[btn('➡️ Yana bitta misol', s, 'next')]]);
    return done(s, say);
  }
  return done(s, say);
}

// ---------------------------------------------------------------- yordamchilar

function addXp(s, n) {
  s.xp += n;
  // Yangi daraja haqidagi xabar raund oxirida (finishRound) chiqadi.
}

function report(s) {
  const st = s.stats;
  const judged = st.spotted + st.missed;
  const whyTotal = st.why.deep + st.why.rule + st.why.bad;
  const lines = [
    '📊 <b>Sizning natijalaringiz</b>',
    '',
    `Oxirigacha o'tilgan darslar: ${st.rounds}`,
    judged ? `Xatoni darhol topdingiz: ${st.spotted}/${judged}` : null,
    st.missed ? `Xatoga qo'shilib ketdingiz: ${st.missed} marta` : null,
    `To'g'ri javobni birinchi urinishda yozdingiz: ${st.fixedFirst}`,
    whyTotal ? `"Nega?" savoliga chuqur javob: ${st.why.deep}/${whyTotal}` : null,
    st.explained ? `O'z so'zlaringiz bilan tushuntirdingiz: ${st.explained} marta ✍️` : null,
    st.reviewsCaught ? `Avval adashgan xatoni keyin topdingiz: ${st.reviewsCaught} marta 🎯` : null,
    '',
    `Misollar qiyinligi: ${adaptive.params(s).label}`,
    `Bilmasvoy: ${persona.face(s.mood)} ${LEVELS[s.level].title} · ⭐ ${s.xp}`,
    progressLine(s),
    s.days >= 2 ? `🔥 ${s.days} kun ketma-ket` : null,
  ].filter((x) => x !== null);
  if (st.trustTrap) {
    lines.push('', `🧠 Bilmasvoy "100% ishonaman" deganda unga ${st.trustTrap} marta ishonib qoldingiz. Esda tuting: ishonch bilan aytilgan gap ham xato bo'lishi mumkin — doim tekshiring!`);
  }
  const top = Object.entries(st.own).sort((a, b) => b[1] - a[1])[0];
  if (top) {
    const m = topic.findMisconception(top[0]);
    if (m) lines.push('', `💡 Diqqat qiling: ba'zan siz ham "${m.where.toLowerCase()}" xatosini qilyapsiz.`);
  }
  return lines.join('\n');
}

/** Keyingi darajagacha qolgan yo'l: ▰▰▰▱▱▱ */
function progressLine(s) {
  const cur = LEVELS[s.level];
  const next = LEVELS[s.level + 1];
  if (!next) return 'Eng yuqori daraja: 🏆';
  const part = Math.max(0, Math.min(1, (s.xp - cur.xp) / (next.xp - cur.xp)));
  const done = Math.round(part * 8);
  return `Keyingi darajagacha: ${'🟩'.repeat(done)}${'⬜'.repeat(8 - done)} ${Math.round(part * 100)}%`;
}

function help() {
  return (
    "Bilmasvoy — siz o'rgatadigan bot 🤔\n\n" +
    "Bilmasvoy misollarni yechadi, ba'zan xato qiladi. Siz xatoni topib, tushuntirib berasiz.\n\n" +
    '/start — boshidan boshlash\n/yangi — yangi misol\n/natija — natijalarim'
  );
}

function pictureNoAnswer(r) {
  return topic.picture(r).split('\n').slice(0, 2).join('\n');
}

/** Misol rasmi uchun tokenlar: a/n ± b/n = javob (javob null bo'lsa — "?"). */
function equation(r, result, color) {
  const [a, op, b] = topic.parts(r);
  return [{ frac: a }, { op }, { frac: b }, { op: '=' }, result ? { frac: result, color } : { q: true }];
}

function escapeHtml(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function btn(text, s, value) {
  return { text, data: `${s.roundNo}:${s.step}:${value}` };
}
