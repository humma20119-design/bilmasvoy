// Bilmasvoy suhbat mantig'i. Telegram'ga bog'liq emas: holat (state) va hodisa (event)
// olib, yangi holat va yuboriladigan xabarlar ro'yxatini qaytaradi.
// Mavzuga xos hamma narsa (masalalar, xatolar, rasmlar, "nega?" savoli) dars faylida — src/lessons/.
//
// Hodisalar (barchasida ixtiyoriy: firstName — ism, faqat shu xabar uchun; now — vaqt, ms):
//   { type: 'command', name: 'start' | 'yangi' | 'mavzu' | 'natija' | 'yordam' }
//   { type: 'command', name: 'dars', lesson: '4.10.1' } — darsni to'g'ridan-to'g'ri ochish (ilova mundarijasi)
//   { type: 'button', data: '<raund>:<qadam>:<qiymat>' }
//   { type: 'text', text }
//
// Xabar: { text, buttons?: [[{ text, data }]], image?: tokens, think?: ms }
//   image — misol rasmi (render.js), think — "yozmoqda..." ko'rinadigan vaqt.
//
// Holat: umumiy maydonlar (rol, kayfiyat, kunlik seriya) + har bir dars bo'yicha alohida yutuq:
//   s.lesson — joriy dars id'si, s.lessons[id] = { xp, level, stats, adapt, review }.

import * as persona from './persona.js';
import * as adaptive from './adaptive.js';
import { getLesson, DEFAULT_LESSON } from './lessons/index.js';
import { GRADES, findGrade, findModule, readyCount } from './curriculum.js';

/** Bilmasvoy darajalari uchun XP chegaralari; nomlari dars faylida (lesson.titles). */
export const LEVELS = [{ xp: 0 }, { xp: 30 }, { xp: 70 }, { xp: 120 }, { xp: 180 }, { xp: 260 }];

const DEFAULT_TITLES = [
  'Bilmasvoy',
  'Ozgina biladigan Bilmasvoy',
  'Mavzuni tushunayotgan Bilmasvoy',
  'Bilimdon Bilmasvoy',
  'Usta Bilmasvoy',
  "Bilarmon (avval Bilmasvoy edi)",
];

const STAT_KEYS = ['rounds', 'spotted', 'missed', 'falseAlarm', 'confirmed', 'fixedFirst', 'fixedLater', 'trustTrap', 'explained', 'reviewsCaught'];

export function newState() {
  return upgrade({});
}

export function newProgress() {
  const pr = { xp: 0, level: 0, stats: {} };
  for (const k of STAT_KEYS) pr.stats[k] = 0;
  pr.stats.why = { deep: 0, rule: 0, bad: 0 };
  pr.stats.own = {};
  adaptive.ensure(pr);
  return pr;
}

/** Eski versiyadagi holatni yangi tuzilishga o'tkazadi. */
export function upgrade(s) {
  if ((s.v || 0) < 3 && (s.xp !== undefined || s.stats)) {
    // 2-versiya: yutuqlar bitta (kasrlar) mavzu uchun ildizda saqlanardi.
    const pr = newProgress();
    pr.xp = s.xp ?? 0;
    pr.level = s.level ?? 0;
    pr.stats = { ...pr.stats, ...(s.stats || {}) };
    pr.adapt = s.adapt || pr.adapt;
    pr.review = s.review || pr.review;
    s.lessons = { [DEFAULT_LESSON]: pr };
    s.lesson = DEFAULT_LESSON;
    for (const k of ['xp', 'level', 'stats', 'adapt', 'review']) delete s[k];
  }
  s.v = 3;
  s.role ??= null;
  s.lesson ??= null;
  s.lessons ??= {};
  s.roundNo ??= 0;
  s.step ??= 'menu';
  s.round ??= null;
  s.tries ??= 0;
  s.mood ??= 0;
  s.streak ??= 0;
  s.struggles ??= 0;
  s.pick ??= null;
  for (const pr of Object.values(s.lessons)) fillProgress(pr);
  return s;
}

function fillProgress(pr) {
  pr.xp ??= 0;
  pr.level ??= 0;
  pr.stats ??= {};
  for (const k of STAT_KEYS) pr.stats[k] ??= 0;
  pr.stats.why ??= { deep: 0, rule: 0, bad: 0 };
  pr.stats.own ??= {};
  adaptive.ensure(pr);
}

/** Joriy darsdagi yutuq (dars tanlanmagan bo'lsa null). Decorate va Mini App ham foydalanadi. */
export function currentProgress(s) {
  if (!s || !s.lesson) return null;
  s.lessons ??= {};
  if (!s.lessons[s.lesson]) s.lessons[s.lesson] = newProgress();
  return s.lessons[s.lesson];
}

export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  return i;
}

export function levelTitle(lesson, level) {
  return (lesson?.titles || DEFAULT_TITLES)[level];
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
      if (!lessonOf(s)) return showGrades(s, say);
      return nextRound(s, say, ctx);
    }
    if (event.name === 'dars') {
      if (!getLesson(event.lesson)) return showGrades(s, say);
      s.role = s.role || 'student';
      return onLessonPick(s, say, `l${event.lesson}`);
    }
    if (event.name === 'mavzu') {
      if (s.role !== 'student') return start(s, say, ctx);
      return showGrades(s, say);
    }
    if (event.name === 'natija') {
      if (!lessonOf(s)) {
        say("Hali birorta mavzuni boshlamadik 🙂 Avval mavzuni tanlang.", [[btn('📚 Mavzuni tanlash', s, 'topics')]]);
        return done(s, say);
      }
      say(report(s), [[btn('➡️ Davom etamiz', s, 'go')]]);
      return done(s, say);
    }
    say(help(), [[btn('🏠 Bosh menyu', s, 'home')]]);
    return done(s, say);
  }

  if (event.type === 'button') {
    const [rn, step, value] = String(event.data || '').split(':');
    if (value === 'home') return start(s, say, ctx);
    const global = value === 'go' || value === 'topics';
    if (Number(rn) !== s.roundNo || (step !== s.step && !global)) {
      say('Bu tugma eskirib qolgan 🙂 Eng oxirgi xabardagi tugmalardan foydalaning.');
      return done(s, say);
    }
    if (value === 'topics') return showGrades(s, say);
    if (value === 'go') return resume(s, say, ctx);
    switch (s.step) {
      case 'menu':
        return onMenu(s, say, value, ctx);
      case 'grade':
        return onGrade(s, say, value);
      case 'module':
        return onModule(s, say, value);
      case 'lesson':
        return onLessonPick(s, say, value);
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

function lessonOf(s) {
  return s.lesson ? getLesson(s.lesson) : null;
}

/** Dars sozlamasi qiymat yoki masalaga bog'liq funksiya bo'lishi mumkin. */
function opt(v, r) {
  return typeof v === 'function' ? v(r) : v;
}

/** Rasmga qo'shimcha tokenlar (masalan, qisqartirilgan javob) qo'shadi; rasm tavsif obyekti ham bo'lishi mumkin. */
function withExtra(img, extra) {
  if (!extra?.length) return img;
  if (Array.isArray(img)) return [...img, ...extra];
  return img?.eq ? { ...img, eq: [...img.eq, ...extra] } : img;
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
    const L = lessonOf(s);
    if (L) {
      s.step = 'ready';
      say(
        `Zo'r! Unda siz mening ustozim bo'lasiz 🎓\n\nOxirgi marta <b>"${L.title}"</b> mavzusini o'rganayotgan edik. Davom etamizmi?`,
        [[btn('➡️ Davom etamiz', s, 'go')], [btn('📚 Boshqa mavzu', s, 'topics')]],
      );
      return done(s, say);
    }
    say("Zo'r! Unda siz mening ustozim bo'lasiz 🎓");
    return showGrades(s, say);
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

// ---------------------------------------------------------------- mavzu tanlash: sinf → modul → dars

function showGrades(s, say) {
  s.role = s.role || 'student';
  s.step = 'grade';
  s.roundNo++;
  s.pick = null;
  const rows = [];
  for (let i = 0; i < GRADES.length; i += 2) {
    rows.push(GRADES.slice(i, i + 2).map((g) => btn(`${readyCount(g.grade) ? '✅' : '⏳'} ${g.grade}-sinf`, s, `g${g.grade}`)));
  }
  say(
    "📚 <b>Qaysi sinf mavzusini o'rganamiz?</b>\n\n✅ — tayyor darslari bor, ⏳ — tayyorlanmoqda.\n" +
      "Har bir dars 8 bandli standart bo'yicha to'liq tekshirilgandan keyingina ochiladi.",
    rows,
  );
  return done(s, say);
}

function onGrade(s, say, value) {
  const g = findGrade(String(value).replace(/^g/, ''));
  if (!g) return showGrades(s, say);
  return showModules(s, say, g.grade);
}

function showModules(s, say, grade, note) {
  const g = findGrade(grade);
  s.step = 'module';
  s.roundNo++;
  s.pick = { grade };
  const rows = g.modules.map((mod) => [btn(`${mod.lessons.length ? '✅' : '⏳'} ${mod.short}`, s, `m${mod.id}`)]);
  rows.push([btn('⬅️ Sinflar', s, 'back')]);
  say(`${note ? `${note}\n\n` : ''}📗 <b>${grade}-sinf matematika</b> — modulni tanlang:`, rows);
  return done(s, say);
}

function onModule(s, say, value) {
  if (value === 'back') return showGrades(s, say);
  const mod = findModule(String(value).replace(/^m/, ''));
  if (!mod) return showGrades(s, say);
  if (!mod.lessons.length) {
    return showModules(
      s,
      say,
      mod.grade,
      `⏳ <b>"${mod.title}"</b> moduli tayyorlanmoqda. Uning darslari to'liq tekshirilgandan keyin ochiladi. Hozircha ✅ belgili modullardan birini tanlang.`,
    );
  }
  s.step = 'lesson';
  s.roundNo++;
  s.pick = { grade: mod.grade, module: mod.id };
  const rows = mod.lessons.map((id) => getLesson(id)).filter(Boolean).map((L) => [btn(`✅ ${L.short}`, s, `l${L.id}`)]);
  rows.push([btn('⬅️ Modullar', s, 'back')]);
  say(`📘 <b>${mod.title}</b> — darsni tanlang:`, rows);
  return done(s, say);
}

function onLessonPick(s, say, value) {
  if (value === 'back') return showModules(s, say, s.pick?.grade || 4);
  const L = getLesson(String(value).replace(/^l/, ''));
  if (!L) return showGrades(s, say);
  s.lesson = L.id;
  s.round = null;
  currentProgress(s);
  s.step = 'ready';
  s.roundNo++;
  const goals = L.goals.map((g) => `• ${g}`).join('\n');
  say(
    `Bugun darsda <b>"${L.title}"</b> mavzusini o'rganamiz 📖\n\n🎯 <b>Dars oxirida siz:</b>\n${goals}\n\n` +
      `Men misollarni yechdim, lekin to'g'ri yechdimmi — bilmayman 😅 Tekshirib berasizmi? Xato qilsam, qayerda adashganimni tushuntiring.`,
    [[btn("Ha, o'rgataman! 💪", s, 'go')]],
  );
  return done(s, say);
}

/** "Davom etamiz" — joriy savolni qayta beradi yoki yangi misol boshlaydi. */
function resume(s, say, ctx) {
  const L = lessonOf(s);
  const r = s.round;
  if (!L || (!r && ['judge', 'recheck', 'where', 'why', 'explain', 'probe', 'fix'].includes(s.step))) {
    if (s.role === 'student') return L ? nextRound(s, say, ctx) : showGrades(s, say);
    return start(s, say, ctx);
  }
  switch (s.step) {
    case 'judge':
      say("Men shunday yechdim 👆 To'g'rimi?", judgeButtons(s), L.tokens(r, r.shown, 'bilmasvoy'));
      break;
    case 'recheck':
      say(`Men shunday yozgandim 👆\n\nRasm bilan tekshirsak:\n${L.picture(r)}\n\nTo'g'rimi?`, judgeButtons(s, '❌ Xato ekan'), L.tokens(r, r.shown, 'bilmasvoy'));
      break;
    case 'where':
      askWhere(s, say, ctx, 'Qayerda adashdim?');
      break;
    case 'why':
      askWhy(s, say, ctx);
      break;
    case 'explain':
      say(opt(L.why.askShort, r));
      break;
    case 'probe':
      askProbe(s, say);
      break;
    case 'fix':
      say(`To'g'ri javobni yozib yuboring (masalan: <b>${opt(L.answer.example, r)}</b>).`, null, L.tokens(r, null));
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
  const L = lessonOf(s);
  if (!L) return showGrades(s, say);
  const pr = currentProgress(s);
  persona.settleMood(s);
  s.roundNo++;
  const lv = adaptive.params(pr, L);
  const review = adaptive.dueReview(pr, now);
  s.round = L.generate(rng, { ...lv, forceMis: review });
  s.round.lesson = L.id;
  s.round.review = Boolean(review && s.round.mis === review);
  // Bilmasvoy o'ziga qanchalik ishonadi — bu to'g'rilikka bog'liq emas (o'quvchi tekshirishni o'rgansin).
  const c = rng();
  s.round.conf = c < 0.35 ? 'sure' : c < 0.6 ? 'unsure' : null;
  s.round.firstTry = true;
  s.tries = 0;
  s.step = 'judge';
  const r = s.round;

  const cond = L.statement(r);
  let text = `${cond ? `${cond}\n\n` : ''}${persona.face(s.mood)} ${persona.phrase(s, 'present', rng)}`;
  // Ovoz chiqarib o'ylash: oson darajada doim, o'rtada ba'zan, qiyin darajada hech qachon.
  if (rng() < lv.reasoning) text += `\n\n💭 <i>${L.reasoning(r).join('\n')}</i>`;
  if (r.conf) text += `\n\n${persona.phrase(s, r.conf, rng)}`;
  text += "\n\nTo'g'rimi?";
  say(text, judgeButtons(s), L.tokens(r, r.shown, 'bilmasvoy'), 900 + Math.floor(rng() * 700));
  return done(s, say);
}

function judgeButtons(s, noText = '❌ Xato') {
  return [[btn("✅ To'g'ri", s, 'yes'), btn(noText, s, 'no')]];
}

function onJudge(s, say, value, ctx) {
  const { rng, now } = ctx;
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  const wrong = r.mis !== null;
  if (value === 'no' && wrong) {
    pr.stats.spotted++;
    addXp(pr, 5);
    persona.changeMood(s, 1);
    if (r.review) {
      pr.stats.reviewsCaught++;
      adaptive.caught(pr, r.mis, now);
      say("🎯 Ura! Bu safar bu tuzoqqa tushmadingiz! O'tgan safar ikkalamiz ham shu joyda adashgandik.");
    }
    if (r.conf === 'sure') say("Men shunchalik ishonch bilan aytgandim-a... 😳 Demak, ishonch — hali to'g'rilik degani emas ekan!");
    s.step = 'where';
    askWhere(s, say, ctx, persona.phrase(s, 'spotted', rng));
    return done(s, say);
  }
  if (value === 'yes' && !wrong) {
    pr.stats.confirmed++;
    addXp(pr, 5);
    persona.changeMood(s, 1);
    say(persona.phrase(s, 'confirmed', rng));
    askWhy(s, say, ctx);
    return done(s, say);
  }
  if (value === 'yes' && wrong) {
    // O'quvchi Bilmasvoyning xatosiga qo'shildi — ehtimol o'zida ham shu tasavvur bor.
    pr.stats.missed++;
    pr.stats.own[r.mis] = (pr.stats.own[r.mis] || 0) + 1;
    if (r.conf === 'sure') pr.stats.trustTrap++;
    r.firstTry = false;
    adaptive.fell(pr, r.mis, now);
    s.step = 'recheck';
    say(
      `Hurraa! 🥳 ...Shoshmang, rasm chizib tekshirib ko'ray-chi:\n\n${L.picture(r)}\n\n` +
        `Hmm... rasmda boshqacha chiqyapti 🤔 Men esa yuqoridagidek yozgandim 👆\n\nBaribir to'g'rimi?`,
      judgeButtons(s, '❌ Xato ekan'),
      L.tokens(r, r.shown, 'bilmasvoy'),
      1200,
    );
    return done(s, say);
  }
  // To'g'ri yechimni xato deb o'yladi.
  pr.stats.falseAlarm++;
  r.firstTry = false;
  s.step = 'fix';
  say(`Rostdanmi? 😮 Men rasm chizib tekshirgandim:\n\n${L.picture(r)}\n\nUnda to'g'ri javob nima? ${opt(L.answer.prompt, r)}`);
  return done(s, say);
}

function onRecheck(s, say, value, ctx) {
  const L = lessonOf(s);
  const r = s.round;
  const m = L.findMisconception(r.mis);
  if (value === 'no') {
    addXp(currentProgress(s), 3);
    s.step = 'where';
    askWhere(s, say, ctx, "Ha, rasm yolg'on gapirmaydi 😅 Unda qayerda adashdim?");
    return done(s, say);
  }
  // Ikkinchi marta ham "to'g'ri" dedi — Bilmasvoy o'zi tushunib, yumshoq tushuntiradi.
  s.step = 'fix';
  say(
    `Men o'ylab ko'rdim va o'zim tushundim shekilli 🤔\n\n${m.hint(r)}\n\n` +
      `Demak men xato qilganman. Endi siz to'g'ri javobni yozib bering — men solishtiraman. (Masalan: <b>${opt(L.answer.example, r)}</b>)`,
    null,
    null,
    1500,
  );
  return done(s, say);
}

function askWhere(s, say, ctx, question) {
  const opts = lessonOf(s).whereOptions(s.round, ctx.rng);
  say(question, opts.map((o) => [btn(o.text, s, o.id)]));
}

function onWhere(s, say, value, ctx) {
  const L = lessonOf(s);
  const r = s.round;
  if (value === 'right') {
    addXp(currentProgress(s), 5);
    s.step = 'fix';
    s.tries = 0;
    say(`Aha, endi tushundim qayerda adashganimni! 💡\n\nUnda to'g'ri javob nima chiqadi? Yozib yuboring (masalan: <b>${opt(L.answer.example, r)}</b>).`);
    return done(s, say);
  }
  s.tries++;
  r.firstTry = false;
  if (s.tries < 2) {
    say(`${L.whereRetry}\n\n💭 <i>${L.reasoning(r).join('\n')}</i>`, null, L.tokens(r, r.shown, 'bilmasvoy'));
    askWhere(s, say, ctx, 'Qayerda adashdim?');
    return done(s, say);
  }
  const m = L.findMisconception(r.mis);
  s.step = 'fix';
  s.tries = 0;
  say(`Men o'zim topdim: <b>${m.where.toLowerCase()}</b> 😅\n\n${m.hint(r)}\n\nEndi to'g'ri javobni yozib bering (masalan: <b>${opt(L.answer.example, r)}</b>).`, null, null, 1200);
  return done(s, say);
}

// ---------------------------------------------------------------- to'g'ri javobni yozish

function onFix(s, say, text, ctx) {
  const { rng, now } = ctx;
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  const ans = L.answer.parse(text);
  if (!ans) {
    say(opt(L.answer.invalid, r));
    return done(s, say);
  }
  const right = L.correct(r);
  // Qiymati to'g'ri, lekin so'ralgan shaklda emas (masalan, aralash son o'rniga noto'g'ri kasr) — xato hisoblanmaydi.
  const formNote = L.answer.checkForm?.(ans, right, r);
  if (formNote) {
    say(formNote);
    return done(s, say);
  }
  if (L.answer.equal(ans, right)) {
    if (s.tries === 0) pr.stats.fixedFirst++;
    else pr.stats.fixedLater++;
    addXp(pr, s.tries === 0 ? 10 : 5);
    const { note, extra } = L.onCorrect(r, ans);
    // Bilmasvoy — o'rganuvchi: baho qo'ymaydi, ustozidan o'rganib, rasm bilan o'zi ishonch hosil qiladi.
    say(
      `${persona.phrase(s, 'learned', rng)}${note}\n\nRasm chizib tekshirib ko'rdim — haqiqatan ham shunday chiqdi:\n\n${L.picture(r)}`,
      null,
      withExtra(L.tokens(r, ans, 'right'), extra),
      700,
    );
    askWhy(s, say, ctx);
    return done(s, say);
  }
  s.tries++;
  r.firstTry = false;
  const m = L.diagnose(r, ans);
  if (m) {
    pr.stats.own[m.id] = (pr.stats.own[m.id] || 0) + 1;
    adaptive.fell(pr, m.id, now);
  }
  if (s.tries >= 3) {
    say(
      `Ustoz, keling, rasm chizib birga hisoblab ko'raylik 🤝\n\n${L.picture(r)}\n\n${m ? m.hint(r) : L.genericHint(r)}`,
      null,
      L.tokens(r, right, 'right'),
      1200,
    );
    askWhy(s, say, ctx);
    return done(s, say);
  }
  if (m) {
    say(
      `Voy, ustoz, siz ham men kabi qildingizmi? 🙈 Men rasm chizib o'ylab ko'rdim:\n\n${m.hint(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      L.tokens(r, ans, 'student'),
      1000,
    );
  } else {
    say(
      `Hmm, ustoz, men rasm chizib tekshirib ko'rdim — boshqacha chiqyapti 🤔\n\n${L.pictureHint(r)}\n\nQayta hisoblab ko'rasizmi?`,
      null,
      L.tokens(r, ans, 'student'),
      1000,
    );
  }
  return done(s, say);
}

// ---------------------------------------------------------------- nega?

function askWhy(s, say, ctx) {
  const L = lessonOf(s);
  s.step = 'why';
  s.tries = 0;
  const opts = L.why.options(s.round, ctx.rng);
  say(opt(L.why.ask, s.round), [...opts.map((o) => [btn(o.text, s, o.id)]), [btn("✍️ O'zim tushuntiraman", s, 'explain')]]);
}

function onWhy(s, say, value, ctx) {
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  if (value === 'explain') {
    s.step = 'explain';
    say(opt(L.why.explainPrompt, r));
    return done(s, say);
  }
  if (value === 'deep') {
    if (s.tries === 0) pr.stats.why.deep++;
    addXp(pr, s.tries === 0 ? 10 : 5);
    say(L.why.deep(r));
    return finishRound(s, say, ctx);
  }
  if (value === 'rule') {
    if (s.tries === 0) pr.stats.why.rule++;
    s.tries++;
    r.firstTry = false;
    say(opt(L.why.rule, r), [
      ...L.why.options(r, ctx.rng).filter((o) => o.id !== 'rule').map((o) => [btn(o.text, s, o.id)]),
      [btn("✍️ O'zim tushuntiraman", s, 'explain')],
    ]);
    return done(s, say);
  }
  if (s.tries === 0) pr.stats.why.bad++;
  s.tries++;
  r.firstTry = false;
  if (s.tries >= 2) {
    say(L.why.explainMyself(r));
    return finishRound(s, say, ctx);
  }
  say(`${opt(L.why.bad, r)}\n\n${L.picture(r)}`, L.why.options(r, ctx.rng).map((o) => [btn(o.text, s, o.id)]));
  return done(s, say);
}

/** O'quvchining o'z so'zlari bilan yozgan tushuntirishi. */
function onExplain(s, say, text, ctx) {
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  const verdict = L.why.analyze(text);
  if (verdict === 'deep') {
    pr.stats.explained++;
    if (s.tries === 0) pr.stats.why.deep++;
    addXp(pr, 15);
    persona.changeMood(s, 1);
    say(`${L.why.echo(r)}\n\nVoy, o'z so'zlaringiz bilan juda zo'r tushuntirdingiz! Endi buni hech qachon unutmayman 🤗`, null, null, 1100);
    return finishRound(s, say, ctx);
  }
  s.tries++;
  r.firstTry = false;
  if (verdict === 'partial') {
    s.step = 'probe';
    say(opt(L.why.partial, r), null, null, 800);
    askProbe(s, say);
    return done(s, say);
  }
  if (s.tries >= 3) {
    say(`Men ham o'ylab ko'rdim... ${L.why.explainMyself(r)}`, null, null, 1000);
    return finishRound(s, say, ctx);
  }
  s.step = 'explain';
  if (verdict === 'rule') {
    if (s.tries === 1) pr.stats.why.rule++;
    say(opt(L.why.ruleText, r));
  } else if (verdict === 'wrong') {
    if (s.tries === 1) pr.stats.why.bad++;
    say(`${opt(L.why.bad, r)}\n\n${L.picture(r)}\n\nBoshqacha tushuntirib ko'rasizmi?`);
  } else {
    say(opt(L.why.unknown, r));
  }
  return done(s, say);
}

function askProbe(s, say) {
  const L = lessonOf(s);
  say(L.why.probe(s.round), [L.why.probeOptions.map((o) => btn(o.text, s, o.id))]);
}

function onProbe(s, say, value, ctx) {
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  if (value === L.why.probeRight) {
    pr.stats.explained++;
    addXp(pr, 10);
    say(opt(L.why.probeOk, r));
    return finishRound(s, say, ctx);
  }
  say(`${opt(L.why.probeBad, r).replace('{picture}', L.picture(r))} ${L.why.explainMyself(r)}`, null, null, 900);
  return finishRound(s, say, ctx);
}

// ---------------------------------------------------------------- raund oxiri

function finishRound(s, say, ctx) {
  const { rng } = ctx;
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const r = s.round;
  pr.stats.rounds++;
  s.step = 'done';
  const success = Boolean(r && r.firstTry);
  const mood = persona.streakReaction(s, success, rng);
  if (!success) persona.changeMood(s, -1);
  if (mood) say(mood);

  const change = adaptive.recordRound(pr, success);
  if (change === 'up') say(`💪 Ustoz, siz juda zo'rsiz! Endi qiyinroq misollar yechib ko'raman. Daraja: ${adaptive.params(pr, L).label}`);
  if (change === 'down') say(`🌱 Keling, biroz osonroq misollar bilan mashq qilaylik — shoshmasdan, puxta o'rganamiz. Daraja: ${adaptive.params(pr, L).label}`);

  const lvl = levelFor(pr.xp);
  if (lvl > pr.level) {
    pr.level = lvl;
    persona.changeMood(s, 2);
    // Bilmasvoy o'rganganini ko'rsatadi: yangi oddiy misolni o'zi to'g'ri yechadi.
    let demo = L.generate(rng, { ...adaptive.params(pr, L), kinds: { mashq: 1 } });
    demo = { ...demo, mis: null, shown: L.correct(demo) };
    say(
      `🎉 <b>Yangi daraja!</b> Endi men — ${persona.face(s.mood)} <b>${levelTitle(L, lvl)}</b>!\n\n` +
        `Qarang, endi o'zim yecha olaman 😎👆\nBularning hammasini siz o'rgatdingiz, ${persona.call(ctx.name, rng)}!`,
      null,
      L.tokens(demo, demo.shown, 'right'),
      1000,
    );
  }
  say(`${persona.face(s.mood)} ${persona.phrase(s, 'thanks', rng).replace('ustoz!', `${persona.call(ctx.name, rng)}!`)} Darajam: <b>${levelTitle(L, pr.level)}</b> · ⭐ ${pr.xp}`, [
    [btn('➡️ Yana bitta misol', s, 'next')],
    [btn('📊 Natijalarim', s, 'stats'), btn('📚 Boshqa mavzu', s, 'topics')],
  ]);
  return done(s, say);
}

function onDone(s, say, value, ctx) {
  if (value === 'next') return nextRound(s, say, ctx);
  if (value === 'stats') {
    say(report(s), [[btn('➡️ Yana bitta misol', s, 'next')], [btn('📚 Boshqa mavzu', s, 'topics')]]);
    return done(s, say);
  }
  return done(s, say);
}

// ---------------------------------------------------------------- yordamchilar

function addXp(pr, n) {
  pr.xp += n;
  // Yangi daraja haqidagi xabar raund oxirida (finishRound) chiqadi.
}

function report(s) {
  const L = lessonOf(s);
  const pr = currentProgress(s);
  const st = pr.stats;
  const judged = st.spotted + st.missed;
  const whyTotal = st.why.deep + st.why.rule + st.why.bad;
  const lines = [
    '📊 <b>Sizning natijalaringiz</b>',
    `📘 Mavzu: ${L.title} (${L.grade}-sinf)`,
    '',
    `Oxirigacha yechilgan misollar: ${st.rounds} ta`,
    judged ? `Xatoni darhol topdingiz: ${judged} ta misoldan ${st.spotted} tasida` : null,
    st.missed ? `Xato yechimni "to'g'ri" deb qo'ydingiz: ${st.missed} marta` : null,
    `To'g'ri javobni birinchi urinishda yozdingiz: ${st.fixedFirst} marta`,
    whyTotal ? `"Nega?" savoliga to'liq javob berdingiz: ${whyTotal} tadan ${st.why.deep} tasida` : null,
    st.explained ? `O'z so'zlaringiz bilan tushuntirdingiz: ${st.explained} marta ✍️` : null,
    st.reviewsCaught ? `Ilgari qilgan xatoingizni endi o'zingiz topdingiz: ${st.reviewsCaught} marta 🎯` : null,
    '',
    `Misollar qiyinligi: ${adaptive.params(pr, L).label}`,
    `Bilmasvoy: ${persona.face(s.mood)} ${levelTitle(L, pr.level)} · ⭐ ${pr.xp}`,
    progressLine(pr),
    s.days >= 2 ? `🔥 ${s.days} kun ketma-ket` : null,
  ].filter((x) => x !== null);
  if (st.trustTrap) {
    lines.push('', `🧠 Bilmasvoy "aniq ishonaman" deganda unga ${st.trustTrap} marta ishonib qoldingiz. Esda tuting: ishonch bilan aytilgan gap ham xato bo'lishi mumkin — doim tekshiring!`);
  }
  const top = Object.entries(st.own).sort((a, b) => b[1] - a[1])[0];
  if (top) {
    const m = L.findMisconception(top[0]);
    if (m) lines.push('', `💡 Diqqat qiling: ba'zan siz ham "${m.where.toLowerCase()}" xatosini qilyapsiz.`);
  }
  return lines.join('\n');
}

/** Keyingi darajagacha qolgan yo'l: 🟩🟩🟩⬜⬜ (yana 20 ball) */
function progressLine(pr) {
  const cur = LEVELS[pr.level];
  const next = LEVELS[pr.level + 1];
  if (!next) return 'Eng yuqori daraja: 🏆';
  const part = Math.max(0, Math.min(1, (pr.xp - cur.xp) / (next.xp - cur.xp)));
  const filled = Math.round(part * 8);
  return `Keyingi darajagacha: ${'🟩'.repeat(filled)}${'⬜'.repeat(8 - filled)} (yana ${next.xp - pr.xp} ⭐)`;
}

function help() {
  return (
    "Bilmasvoy — siz o'rgatadigan bot 🤔\n\n" +
    "Bilmasvoy misollarni yechadi, ba'zan xato qiladi. Siz xatoni topib, tushuntirib berasiz.\n\n" +
    '/start — boshidan boshlash\n/mavzu — sinf va mavzuni tanlash\n/yangi — yangi misol\n/natija — natijalarim'
  );
}

function escapeHtml(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function btn(text, s, value) {
  return { text, data: `${s.roundNo}:${s.step}:${value}` };
}
