// Bilmasvoy suhbat mantig'i. Telegram'ga bog'liq emas: holat (state) va hodisa (event)
// olib, yangi holat va yuboriladigan xabarlar ro'yxatini qaytaradi.
//
// Hodisalar:
//   { type: 'command', name: 'start' | 'yangi' | 'natija' | 'yordam', firstName? }
//   { type: 'button', data: '<raund>:<qadam>:<qiymat>' }
//   { type: 'text', text }
//
// Xabar: { text, buttons?: [[{ text, data }]] }

import * as topic from './topics/kasrlar.js';
import { equal, parse, reduce, gcd } from './fraction.js';

const LEVELS = [
  { xp: 0, title: 'Bilmasvoy', face: '🤔' },
  { xp: 30, title: 'Ozgina biladigan Bilmasvoy', face: '🙂' },
  { xp: 70, title: 'Kasrchi Bilmasvoy', face: '😊' },
  { xp: 120, title: 'Kasr bilimdoni Bilmasvoy', face: '😎' },
  { xp: 180, title: 'Kasr ustasi Bilmasvoy', face: '🤓' },
  { xp: 260, title: 'Bilarmon (sobiq Bilmasvoy)', face: '🏆' },
];

export function newState() {
  return {
    v: 1,
    role: null,
    xp: 0,
    level: 0,
    roundNo: 0,
    step: 'menu',
    round: null,
    tries: 0,
    stats: {
      rounds: 0,
      spotted: 0, // xatoni darhol topdi
      missed: 0, // Bilmasvoyning xatosini "to'g'ri" dedi
      falseAlarm: 0, // to'g'ri yechimni "xato" dedi
      confirmed: 0, // to'g'ri yechimni to'g'ri deb tasdiqladi
      fixedFirst: 0,
      fixedLater: 0,
      why: { deep: 0, rule: 0, bad: 0 },
      own: {}, // o'quvchining o'zida uchragan xato tasavvurlar
    },
  };
}

export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  return i;
}

export function handle(prev, event, rng = Math.random) {
  const s = structuredClone(prev || newState());
  const out = [];
  // image — misol rasmi (render.js tokenlari); u xabar ustida chiqadi, text esa uning izohi bo'ladi.
  const say = (text, buttons, image) => {
    const m = { text };
    if (buttons) m.buttons = buttons;
    if (image) m.image = image;
    out.push(m);
  };
  say.out = out;

  if (event.type === 'command') {
    if (event.name === 'start') return start(s, say, event.firstName);
    if (event.name === 'yangi') {
      if (s.role !== 'student') return start(s, say, event.firstName);
      return nextRound(s, say, rng, true);
    }
    if (event.name === 'natija') {
      say(report(s), [[btn('➡️ Davom etamiz', s, 'go')]]);
      return { state: s, messages: out };
    }
    say(help(), [[btn('🏠 Bosh menyu', s, 'home')]]);
    return { state: s, messages: out };
  }

  if (event.type === 'button') {
    const [rn, step, value] = String(event.data || '').split(':');
    if (value === 'home') return start(s, say);
    if (Number(rn) !== s.roundNo || (step !== s.step && value !== 'go')) {
      say('Bu tugma eskirib qolgan 🙂 Eng oxirgi xabardagi tugmalardan foydalaning.');
      return { state: s, messages: out };
    }
    if (value === 'go') return resume(s, say, rng);
    return onButton(s, say, value, rng);
  }

  if (event.type === 'text') {
    if (s.step === 'fix') return onFix(s, say, event.text, rng);
    if (s.step === 'menu' && !s.role) return start(s, say);
    say("Men hozir tugmalar orqali gaplashyapman 🙂 Pastdagi tugmalardan birini bosing.");
    return { state: s, messages: out };
  }

  return { state: s, messages: out };
}

// ---------------------------------------------------------------- menyu

function start(s, say, firstName) {
  s.step = 'menu';
  s.roundNo++;
  const hi = firstName ? `Assalomu alaykum, ${escapeHtml(firstName).slice(0, 40)}!` : 'Assalomu alaykum!';
  say(
    `${hi} 👋\n\nMen — Bilmasvoy 🤔. Hech narsani tushunmayman, lekin o'rganishni juda xohlayman!\n\nSiz kimsiz?`,
    [[btn("🎒 Men o'quvchiman", s, 'student')], [btn("👩‍🏫 Men o'qituvchiman", s, 'teacher')]],
  );
  return { state: s, messages: drain(say) };
}

function onButton(s, say, value, rng) {
  switch (s.step) {
    case 'menu':
      return onMenu(s, say, value, rng);
    case 'judge':
      return onJudge(s, say, value, rng);
    case 'recheck':
      return onRecheck(s, say, value, rng);
    case 'where':
      return onWhere(s, say, value, rng);
    case 'why':
      return onWhy(s, say, value, rng);
    case 'done':
      return onDone(s, say, value, rng);
    default:
      return { state: s, messages: drain(say) };
  }
}

/** "Davom etamiz" — joriy savolni qayta beradi yoki yangi misol boshlaydi. */
function resume(s, say, rng) {
  const r = s.round;
  switch (s.step) {
    case 'judge':
      say("Men shunday yechdim 👆 To'g'rimi?", [[btn("✅ To'g'ri", s, 'yes'), btn('❌ Xato', s, 'no')]], equation(r, r.shown, 'bilmasvoy'));
      break;
    case 'recheck':
      say(`Men shunday yozgandim 👆\n\nRasm bilan tekshirsak:\n${topic.picture(r)}\n\nTo'g'rimi?`, [
        [btn("✅ To'g'ri", s, 'yes'), btn('❌ Xato ekan', s, 'no')],
      ], equation(r, r.shown, 'bilmasvoy'));
      break;
    case 'where':
      askWhere(s, say, rng, 'Qayerda adashdim?');
      break;
    case 'why':
      askWhy(s, say, rng);
      break;
    case 'fix':
      say("To'g'ri javobni yozib yuboring (masalan: <b>3/4</b>).", null, equation(r, null));
      break;
    default:
      if (s.role === 'student') return nextRound(s, say, rng, false);
      return start(s, say);
  }
  return { state: s, messages: drain(say) };
}

function onMenu(s, say, value, rng) {
  if (value === 'student') {
    s.role = 'student';
    s.step = 'ready';
    say(
      `Zo'r! Unda siz mening ustozim bo'lasiz 🎓\n\nBugun darsda "${topic.title}" mavzusini o'tdik. ` +
        `Men misollarni yechdim, lekin to'g'ri yechdimmi — bilmayman 😅\n\n` +
        `Tekshirib berasizmi? Xato qilsam, qayerda adashganimni tushuntiring.`,
      [[btn("Ha, o'rgataman! 💪", s, 'go')]],
    );
    return { state: s, messages: drain(say) };
  }
  if (value === 'teacher') {
    s.role = 'teacher';
    say(
      "👩‍🏫 O'qituvchilar bo'limi — pedagogik simulyator — tayyorlanmoqda.\n\n" +
        "Unda Bilmasvoy haqiqiy qiynalayotgan o'quvchi rolini o'ynaydi, siz esa turli usullar bilan tushuntirasiz " +
        "va qaysi usul samara berganini ko'rasiz.\n\nHozircha o'quvchilar bo'limini sinab ko'ring:",
      [[btn("🎒 O'quvchi bo'limini ko'rish", s, 'student')]],
    );
    return { state: s, messages: drain(say) };
  }
  return { state: s, messages: drain(say) };
}

// ---------------------------------------------------------------- raund

function nextRound(s, say, rng, fresh) {
  s.roundNo++;
  s.round = topic.generate(rng);
  s.tries = 0;
  s.step = 'judge';
  const r = s.round;
  const face = LEVELS[s.level].face;
  const intro = fresh || s.stats.rounds === 0 ? 'Mana, bir misolni yechdim 👆' : pick(rng, [
    'Yana bittasini yechdim 👆',
    'Bunisini o\'zim yechdim, qarang 👆',
    'Endi bunisini yechib ko\'rdim 👆',
  ]);
  say(
    `${face} ${intro}\n\nTo'g'rimi?`,
    [[btn("✅ To'g'ri", s, 'yes'), btn('❌ Xato', s, 'no')]],
    equation(r, r.shown, 'bilmasvoy'),
  );
  return { state: s, messages: drain(say) };
}

function onJudge(s, say, value, rng) {
  const r = s.round;
  const wrong = r.mis !== null;
  if (value === 'no' && wrong) {
    s.stats.spotted++;
    addXp(s, say, 5);
    s.step = 'where';
    askWhere(s, say, rng, 'Voy! 😳 Qayerda adashdim?');
    return { state: s, messages: drain(say) };
  }
  if (value === 'yes' && !wrong) {
    s.stats.confirmed++;
    addXp(s, say, 5);
    s.step = 'why';
    say('Yashasin, to\'g\'ri yechibman! 🥳');
    askWhy(s, say, rng);
    return { state: s, messages: drain(say) };
  }
  if (value === 'yes' && wrong) {
    // O'quvchi Bilmasvoyning xatosiga qo'shildi — ehtimol o'zida ham shu tasavvur bor.
    s.stats.missed++;
    s.stats.own[r.mis] = (s.stats.own[r.mis] || 0) + 1;
    s.step = 'recheck';
    say(
      `Hurraa! 🥳 ...Shoshmang, rasm chizib tekshirib ko'ray-chi:\n\n${topic.picture(r)}\n\n` +
        `Hmm... rasmda boshqacha chiqyapti 🤔 Men esa yuqoridagidek yozgandim 👆\n\nBaribir to'g'rimi?`,
      [[btn("✅ To'g'ri", s, 'yes'), btn('❌ Xato ekan', s, 'no')]],
      equation(r, r.shown, 'bilmasvoy'),
    );
    return { state: s, messages: drain(say) };
  }
  // value === 'no' && !wrong — to'g'ri yechimni xato deb o'yladi
  s.stats.falseAlarm++;
  s.step = 'fix';
  say(
    `Rostdanmi? 😮 Men rasm chizib tekshirgandim:\n\n${topic.picture(r)}\n\n` +
      `Unda to'g'ri javob nima? Kasrni <b>3/4</b> ko'rinishida yozib yuboring.`,
  );
  return { state: s, messages: drain(say) };
}

function onRecheck(s, say, value, rng) {
  const r = s.round;
  const m = topic.findMisconception(r.mis);
  if (value === 'no') {
    addXp(s, say, 3);
    s.step = 'where';
    askWhere(s, say, rng, 'Ha, rasm yolg\'on gapirmaydi 😅 Unda qayerda adashdim?');
    return { state: s, messages: drain(say) };
  }
  // Ikkinchi marta ham "to'g'ri" dedi — Bilmasvoy o'zi tushunib, yumshoq tushuntiradi.
  s.step = 'fix';
  say(
    `Men o'ylab ko'rdim va o'zim tushundim shekilli 🤔\n\n${m.hint(r)}\n\n` +
      `Demak men xato qilganman. Endi siz to'g'ri javobni yozib bering — men solishtiraman. (Masalan: <b>3/4</b>)`,
  );
  return { state: s, messages: drain(say) };
}

function askWhere(s, say, rng, question) {
  const opts = topic.whereOptions(s.round, rng);
  say(question, opts.map((o) => [btn(o.text, s, o.id)]));
}

function onWhere(s, say, value, rng) {
  const r = s.round;
  if (value === 'right') {
    addXp(s, say, 5);
    s.step = 'fix';
    s.tries = 0;
    say("Aha, endi tushundim qayerda adashganimni! 💡\n\nUnda to'g'ri javob nima chiqadi? Yozib yuboring (masalan: <b>3/4</b>).");
    return { state: s, messages: drain(say) };
  }
  s.tries++;
  if (s.tries < 2) {
    say(
      'Hmm, unaqa emas shekilli 🤔 Men yozgan misolga yana bir qarang 👆 Surat va maxrajni alohida tekshiring.',
      null,
      equation(r, r.shown, 'bilmasvoy'),
    );
    askWhere(s, say, rng, 'Qayerda adashdim?');
    return { state: s, messages: drain(say) };
  }
  const m = topic.findMisconception(r.mis);
  s.step = 'fix';
  s.tries = 0;
  say(`Men o'zim topdim: <b>${m.where.toLowerCase()}</b> 😅\n\n${m.hint(r)}\n\nEndi to'g'ri javobni yozib bering (masalan: <b>3/4</b>).`);
  return { state: s, messages: drain(say) };
}

// ---------------------------------------------------------------- to'g'ri javobni yozish

function onFix(s, say, text, rng) {
  const r = s.round;
  const ans = parse(text);
  if (!ans) {
    say('Kasrni raqamlar bilan, masalan <b>3/4</b> ko\'rinishida yozing 🙂');
    return { state: s, messages: drain(say) };
  }
  const right = topic.correct(r);
  if (equal(ans, right)) {
    if (s.tries === 0) s.stats.fixedFirst++;
    else s.stats.fixedLater++;
    addXp(s, say, s.tries === 0 ? 10 : 5);
    const tokens = equation(r, ans, 'right');
    let note = '';
    const red = reduce(ans);
    if (gcd(ans[0], ans[1]) > 1 && red[1] !== 1) {
      tokens.push({ op: '=' }, { frac: red, color: 'right' });
      note = " Uni qisqartirsa ham bo'lar ekan.";
    }
    // Bilmasvoy — o'rganuvchi: baho qo'ymaydi, ustozidan o'rganib, rasm bilan o'zi ishonch hosil qiladi.
    say(
      `${pick(rng, ['Aha, javob shunday ekan-da! 💡', 'Voy, endi tushundim! 💡', 'Ana endi tushunarli! 💡'])}${note}\n\n` +
        `Rasm chizib tekshirib ko'rdim — haqiqatan ham shunday chiqdi:\n\n${topic.picture(r)}`,
      null,
      tokens,
    );
    s.step = 'why';
    askWhy(s, say, rng);
    return { state: s, messages: drain(say) };
  }
  s.tries++;
  const m = topic.diagnose(r, ans);
  if (m) s.stats.own[m.id] = (s.stats.own[m.id] || 0) + 1;
  if (s.tries >= 3) {
    say(
      `Ustoz, keling, rasm chizib birga hisoblab ko'raylik 🤝\n\n${topic.picture(r)}\n\n` +
        (m ? m.hint(r) : 'Maxraj o\'zgarmaydi, faqat suratlar bilan amal bajariladi.'),
      null,
      equation(r, right, 'right'),
    );
    s.step = 'why';
    askWhy(s, say, rng);
    return { state: s, messages: drain(say) };
  }
  if (m) {
    say(
      `Voy, ustoz, siz ham men kabi qildingizmi? 🙈 Men rasm chizib o'ylab ko'rdim:\n\n${m.hint(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      equation(r, ans, 'student'),
    );
  } else {
    say(
      `Hmm, ustoz, men rasm chizib tekshirib ko'rdim — boshqacha chiqyapti 🤔\n\n${pictureNoAnswer(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      equation(r, ans, 'student'),
    );
  }
  return { state: s, messages: drain(say) };
}

// ---------------------------------------------------------------- nega?

function askWhy(s, say, rng) {
  s.step = 'why';
  s.tries = 0;
  const opts = topic.whyOptions(s.round, rng);
  say('Yana bir savolim bor 🤔 <b>Nega maxraj o\'zgarmay qoladi?</b>', opts.map((o) => [btn(o.text, s, o.id)]));
}

function onWhy(s, say, value, rng) {
  const r = s.round;
  if (value === 'deep') {
    if (s.tries === 0) s.stats.why.deep++;
    addXp(s, say, s.tries === 0 ? 10 : 5);
    say(
      `💡 Tushundim! Pitsani ${r.n} bo'lakka bo'lsak, har bir bo'lak — butunning ${r.n} dan biri. ` +
        `Bo'laklarni ${r.op === '+' ? "qo'shsak" : 'olib tashlasak'} ham, bo'laklarning o'zi kichrayib yoki kattalashib qolmaydi!`,
    );
    return finishRound(s, say, rng);
  }
  if (value === 'rule') {
    if (s.tries === 0) s.stats.why.rule++;
    s.tries++;
    say(
      "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\n" +
        'Pitsa bo\'laklarini o\'ylab ko\'ring 🍕',
      topic.whyOptions(r, rng).filter((o) => o.id !== 'rule').map((o) => [btn(o.text, s, o.id)]),
    );
    return { state: s, messages: drain(say) };
  }
  if (s.tries === 0) s.stats.why.bad++;
  s.tries++;
  if (s.tries >= 2) {
    say(
      `Men shunday tushundim: ${r.n} — butun nechta bo'lakka bo'linganini bildiradi. ` +
        `Biz bo'laklarni ${r.op === '+' ? "qo'shdik" : 'olib tashladik'}, lekin butunni qaytadan bo'lmadik. Shuning uchun maxraj o'zgarmaydi 🍕`,
    );
    return finishRound(s, say, rng);
  }
  say(
    "Hmm, bunga ishonmayman 🤨 Rasmga qarang — bo'laklarning kattaligi o'zgardimi?\n\n" + topic.picture(r),
    topic.whyOptions(r, rng).map((o) => [btn(o.text, s, o.id)]),
  );
  return { state: s, messages: drain(say) };
}

function finishRound(s, say, rng = Math.random) {
  s.stats.rounds++;
  s.step = 'done';
  const lvl = levelFor(s.xp);
  if (lvl > s.level) {
    s.level = lvl;
    const L = LEVELS[lvl];
    // Bilmasvoy o'rganganini ko'rsatadi: yangi misolni o'zi to'g'ri yechadi.
    let demo = topic.generate(rng);
    demo = { ...demo, mis: null, shown: topic.correct(demo) };
    say(
      `🎉 <b>Yangi daraja!</b> Endi men — ${L.face} <b>${L.title}</b>!\n\n` +
        `Qarang, endi o'zim yecha olaman 😎👆\n` +
        `Bularning hammasini siz o'rgatdingiz, ustoz!`,
      null,
      equation(demo, demo.shown, 'right'),
    );
  }
  const L = LEVELS[s.level];
  say(`${L.face} Rahmat, ustoz! Darajam: <b>${L.title}</b> · ⭐ ${s.xp}`, [
    [btn('➡️ Yana bitta misol', s, 'next')],
    [btn('📊 Natijalarim', s, 'stats')],
  ]);
  return { state: s, messages: drain(say) };
}

function onDone(s, say, value, rng) {
  if (value === 'next' || value === 'go') return nextRound(s, say, rng, false);
  if (value === 'stats') {
    say(report(s), [[btn('➡️ Yana bitta misol', s, 'next')]]);
    return { state: s, messages: drain(say) };
  }
  return { state: s, messages: drain(say) };
}

// ---------------------------------------------------------------- yordamchilar

function addXp(s, say, n) {
  s.xp += n;
  // Yangi daraja haqidagi xabar raund oxirida (finishRound) chiqadi.
}

function report(s) {
  const st = s.stats;
  const judged = st.spotted + st.missed;
  const whyTotal = st.why.deep + st.why.rule + st.why.bad;
  const L = LEVELS[s.level];
  const lines = [
    '📊 <b>Sizning natijalaringiz</b>',
    '',
    `Bilmasvoyga o'tgan darslar: ${st.rounds}`,
    judged ? `Xatoni darhol topdingiz: ${st.spotted}/${judged}` : null,
    st.missed ? `Xatoga qo'shilib ketdingiz: ${st.missed} marta` : null,
    `To'g'ri javobni birinchi urinishda yozdingiz: ${st.fixedFirst}`,
    whyTotal ? `"Nega?" savoliga chuqur javob: ${st.why.deep}/${whyTotal}` : null,
    '',
    `Bilmasvoy darajasi: ${L.face} ${L.title} · ⭐ ${s.xp}`,
  ].filter((x) => x !== null);
  const top = Object.entries(st.own).sort((a, b) => b[1] - a[1])[0];
  if (top) {
    const m = topic.findMisconception(top[0]);
    if (m) lines.push('', `💡 Diqqat qiling: ba'zan siz ham "${m.where.toLowerCase()}" xatosini qilyapsiz.`);
  }
  return lines.join('\n');
}

function help() {
  return (
    "Bilmasvoy — siz o'rgatadigan bot 🤔\n\n" +
    'Bilmasvoy misollarni yechadi, ba\'zan xato qiladi. Siz xatoni topib, tushuntirib berasiz.\n\n' +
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

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// say() xabarlarni yig'adi; drain() yig'ilgan xabarlarni qaytaradi.
function drain(say) {
  return say.out;
}
