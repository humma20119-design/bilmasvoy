// Bilmasvoy Mini App — "Jonli daftar". Bot bilan bir xil "miya" (engine) va bir xil rasm chizuvchi;
// hammasi telefonning o'zida ishlaydi — serverga murojaat yo'q (ba'zi mobil tarmoqlarda Cloudflare
// manzillariga QUIC/HTTP3 ulanishi uziladi, ilova esa GitHub Pages'da joylashgan).
// Natijalar Telegram bulutida (CloudStorage) saqlanadi, Telegram'dan tashqarida — qurilmaning o'zida.

import { handle, newState, upgrade, LEVELS, levelFor, levelTitle, currentProgress } from './lib/engine.js';
import * as adaptive from './lib/adaptive.js';
import { decorate } from './lib/decorate.js';
import { draw } from './lib/render.js';
import { getLesson } from './lib/lessons/index.js';
import { GRADES } from './lib/curriculum.js';
import { bilmasvoy, stamp } from './character.js';

const tg = window.Telegram && window.Telegram.WebApp;
const firstName = tg?.initDataUnsafe?.user?.first_name || null;
const LOCAL_KEY = 'bilmasvoy-v3';
const THEME_KEY = 'bilmasvoy-theme';
const CHUNK = 4000; // CloudStorage: bitta qiymat 4096 belgigacha
const ACTIVE_STEPS = ['judge', 'recheck', 'where', 'why', 'explain', 'probe', 'fix', 'ready'];

const $ = (id) => document.getElementById(id);
const page = $('page');
const dock = $('dock');

let state = null;
let busy = false;
let pageLesson = null; // dars varag'ida qaysi darsning yozuvlari turibdi
let lastLabel = null;
let shownGrade = null;
let pendingLevel = null;
const MID_ROUND = ['recheck', 'where', 'why', 'explain', 'probe', 'fix'];

// ------------------------------------------------------------------ saqlash

const cloud = Boolean(tg && tg.initData && tg.CloudStorage && (!tg.isVersionAtLeast || tg.isVersionAtLeast('6.9')));

function cloudCall(method, ...args) {
  return new Promise((resolve) => {
    try {
      tg.CloudStorage[method](...args, (err, value) => resolve(err ? null : value));
    } catch {
      resolve(null);
    }
  });
}

async function load() {
  if (cloud) {
    const meta = await cloudCall('getItem', 'sn');
    const n = Number(meta || 0);
    if (n > 0) {
      const keys = Array.from({ length: n }, (_, i) => `s${i}`);
      const values = await cloudCall('getItems', keys);
      if (values) {
        try {
          return JSON.parse(keys.map((k) => values[k] || '').join(''));
        } catch {
          /* buzilgan bo'lsa — qurilmadagi nusxa */
        }
      }
    }
  }
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let saving = null;
let pending = false;
/** Oxirgi holatni saqlaydi; saqlash davom etayotgan bo'lsa, tugagach yana bir marta saqlaydi. */
function save() {
  const json = JSON.stringify(state);
  try {
    localStorage.setItem(LOCAL_KEY, json);
  } catch {
    /* joy yo'q — bulutdagi nusxa yetarli */
  }
  if (!cloud) return;
  if (saving) {
    pending = true;
    return;
  }
  saving = (async () => {
    const parts = [];
    for (let i = 0; i < json.length; i += CHUNK) parts.push(json.slice(i, i + CHUNK));
    for (let i = 0; i < parts.length; i++) await cloudCall('setItem', `s${i}`, parts[i]);
    await cloudCall('setItem', 'sn', String(parts.length));
  })().finally(() => {
    saving = null;
    if (pending) {
      pending = false;
      save();
    }
  });
}

// ------------------------------------------------------------------ kunduz / tun

function themePref() {
  try {
    return localStorage.getItem(THEME_KEY) || 'auto';
  } catch {
    return 'auto';
  }
}

function currentTheme() {
  const pref = themePref();
  if (pref !== 'auto') return pref;
  if (tg?.colorScheme) return tg.colorScheme === 'dark' ? 'chalk' : 'paper';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'chalk' : 'paper';
}

function applyTheme() {
  const theme = currentTheme();
  const changed = document.documentElement.dataset.theme !== theme;
  document.documentElement.dataset.theme = theme;
  const chrome = theme === 'chalk' ? '#16221D' : '#FFFFFF';
  document.querySelector('meta[name="theme-color"]').content = chrome;
  try {
    tg?.setHeaderColor?.(chrome);
    tg?.setBackgroundColor?.(theme === 'chalk' ? '#1F2E28' : '#FBFCFF');
    tg?.setBottomBarColor?.(chrome);
  } catch {
    /* eski Telegram */
  }
  $('themeBtn').innerHTML =
    theme === 'chalk'
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round" style="color:var(--pencil)"><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>';
  $('themeItem').textContent = theme === 'chalk' ? '☀️ Kunduzgi daftar' : '🌙 Tungi rejim (doska)';
  if (changed) for (const c of document.querySelectorAll('canvas.figure')) paint(c, c._spec);
}

function toggleTheme() {
  const next = currentTheme() === 'chalk' ? 'paper' : 'chalk';
  // Telegram mavzusiga mos kelsa — "avto"ga qaytamiz.
  const auto = tg?.colorScheme ? (tg.colorScheme === 'dark' ? 'chalk' : 'paper') : null;
  try {
    localStorage.setItem(THEME_KEY, next === auto ? 'auto' : next);
  } catch {
    /* saqlab bo'lmadi — faqat shu safar */
  }
  haptic('light');
  applyTheme();
}

// ------------------------------------------------------------------ ko'rinishlar

function setView(view) {
  document.body.dataset.view = view;
  $('home').hidden = view !== 'home';
  $('lesson').hidden = view !== 'lesson';
  try {
    if (view === 'lesson') tg?.BackButton?.show();
    else tg?.BackButton?.hide();
  } catch {
    /* eski Telegram */
  }
}

function progressOf(id) {
  return state?.lessons?.[id] || null;
}

function starsHtml(n, total = 5) {
  let out = '';
  for (let i = 1; i <= total; i++) {
    out += `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : 'off'}" aria-hidden="true"><path stroke-width="2" stroke-linejoin="round" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg>`;
  }
  return `<span class="stars" role="img" aria-label="${n} ta yulduz">${out}</span>`;
}

function showHome() {
  setView('home');
  renderHome();
  $('homePage').scrollTop = 0;
}

function renderHome() {
  const name = firstName ? `, ${escapeHtml(firstName)}` : '';
  const cur = state?.lesson ? getLesson(state.lesson) : null;
  const mood = cur ? Math.max(1, state.mood || 1) : 1;
  $('heroBv').innerHTML = bilmasvoy({ mood });
  $('heroSpeech').innerHTML = cur
    ? `Salom${name}! Men kecha yana ozgina o'ylab ko'rdim… Tekshirib berasizmi?`
    : `Salom${name}! Men Bilmasvoyman. Misollarni yechaman, siz esa xatolarimni topib, menga o'rgatasiz.`;

  const streak = $('homeStreak');
  streak.hidden = !(state?.days >= 2);
  streak.textContent = `🔥 ${state?.days || 0}`;

  // Davom etish stikeri
  const cont = $('continue');
  cont.replaceChildren();
  if (cur) {
    const pr = progressOf(cur.id);
    const lvl = levelFor(pr?.xp || 0);
    const midRound = state.round && ACTIVE_STEPS.includes(state.step);
    const b = document.createElement('button');
    b.className = 'sticky';
    b.innerHTML =
      `<small>${cur.grade}-sinf · ${escapeHtml(cur.short)}</small>` +
      `<strong>${escapeHtml(cur.title)}</strong>` +
      `<span class="go">${midRound ? 'Misolni davom ettirish' : 'Davom etamiz'} <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span> ` +
      starsHtml(lvl);
    b.onclick = () => openLesson(cur.id);
    cont.append(b);
  }

  // Sinflar
  const grade = shownGrade || cur?.grade || 4;
  shownGrade = grade;
  const tabs = $('gradeTabs');
  tabs.replaceChildren();
  tabs.setAttribute('role', 'tablist');
  for (const g of GRADES) {
    const ready = g.modules.some((m) => m.lessons.length);
    const t = document.createElement('button');
    t.className = `gtab${ready ? ' ready' : ''}`;
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', String(g.grade === grade));
    t.setAttribute('aria-label', `${g.grade}-sinf`);
    t.innerHTML = `${g.grade}<small>-sinf</small>${ready ? '<span class="dot" aria-hidden="true"></span>' : ''}`;
    t.onclick = () => {
      haptic('soft');
      shownGrade = g.grade;
      renderHome();
    };
    tabs.append(t);
    if (g.grade === grade) requestAnimationFrame(() => t.scrollIntoView({ inline: 'center', block: 'nearest' }));
  }

  // Mundarija
  const toc = $('toc');
  toc.replaceChildren();
  const G = GRADES.find((g) => g.grade === grade);
  if (!G.modules.some((m) => m.lessons.length)) {
    const p = document.createElement('li');
    p.className = 'empty-grade';
    p.textContent = `${grade}-sinf darslarini hozir tayyorlayapmiz. Mavzular ro'yxati — pastda.`;
    toc.append(p);
  }
  G.modules.forEach((m, i) => {
    const li = document.createElement('li');
    const ready = m.lessons.length > 0;
    li.className = `mod${ready ? '' : ' soon'}`;
    const done = m.lessons.filter((id) => (progressOf(id)?.xp || 0) > 0).length;
    li.innerHTML =
      `<div class="mod-head"><span class="no">${i + 1}.</span><span class="t">${escapeHtml(m.title)}</span>` +
      `<span class="lead" aria-hidden="true"></span><span class="meta">${ready ? `${done}/${m.lessons.length} dars` : 'tez orada'}</span></div>`;
    if (ready) {
      const ul = document.createElement('ul');
      ul.className = 'lessons';
      m.lessons.forEach((id, j) => {
        const L = getLesson(id);
        if (!L) return;
        const pr = progressOf(id);
        const xp = pr?.xp || 0;
        const lvl = levelFor(xp);
        const rounds = pr?.stats?.rounds || 0;
        const row = document.createElement('li');
        const b = document.createElement('button');
        b.className = `les${state?.lesson === id ? ' current' : ''}`;
        b.innerHTML =
          `<span class="n">${i + 1}.${j + 1}</span>` +
          `<span class="body"><span class="name">${escapeHtml(L.title)}</span>` +
          `<span class="sub">${rounds ? `${rounds} ta misol · ⭐ ${xp}` : 'Hali boshlanmagan'}</span></span>` +
          starsHtml(lvl);
        b.onclick = () => openLesson(id);
        row.append(b);
        ul.append(row);
      });
      li.append(ul);
    }
    toc.append(li);
  });

  // Muhrlar — har bir dars uchun erishilgan eng yuqori daraja
  const box = $('stamps');
  box.replaceChildren();
  const earned = Object.entries(state?.lessons || {})
    .map(([id, pr]) => ({ L: getLesson(id), lvl: levelFor(pr?.xp || 0) }))
    .filter((x) => x.L && x.lvl > 0);
  if (!earned.length) {
    const p = document.createElement('p');
    p.className = 'stamps-empty';
    p.textContent = "Bilmasvoy yangi darajaga chiqqanda, shu yerga o'qituvchi muhri bosiladi.";
    box.append(p);
  }
  for (const { L, lvl } of earned) {
    const d = document.createElement('div');
    d.className = 'stamp-item';
    d.innerHTML = `${stamp(levelTitle(L, lvl), `${lvl}-daraja`)}<span>${escapeHtml(L.short)}</span>`;
    box.append(d);
  }
}

function openLesson(id) {
  haptic('light');
  setView('lesson');
  if (state?.lesson === id && pageLesson === id && page.childElementCount) {
    // Varaq o'z joyida — faqat davom etamiz.
    renderTop();
    requestAnimationFrame(scrollDown);
    return;
  }
  page.replaceChildren();
  dock.replaceChildren();
  lastLabel = null;
  pageLesson = id;
  if (state?.lesson === id && state.role === 'student') send({ type: 'button', data: `${state.roundNo}:${state.step}:go` });
  else send({ type: 'command', name: 'dars', lesson: id });
}

// ------------------------------------------------------------------ suhbat

async function send(event) {
  if (busy) return;
  busy = true;
  dock.replaceChildren();
  const before = snapshot();
  const result = handle(state || newState(), { ...event, firstName, now: Date.now() });
  state = result.state;
  pageLesson = state.lesson || pageLesson;
  save();
  const messages = decorate(result.messages, state);
  // Engine mavzu tanlashga qaytsa — ilovada bu Mundarija.
  const picker = messages.some((m) => m.buttons?.flat().some((b) => /:(g\d+|m[\d.]+|home|student|teacher)$/.test(b.data)));
  if (picker && !messages.some((m) => m.text.startsWith('📊'))) {
    busy = false;
    renderTop();
    return showHome();
  }
  await play(messages);
  renderTop(before.mood);
  renderDock(messages);
  requestAnimationFrame(scrollDown);
  busy = false;
  afterRound(before);
}

function snapshot() {
  const pr = state?.lesson ? progressOf(state.lesson) : null;
  return { lesson: state?.lesson, mood: state?.mood ?? 0, level: levelFor(pr?.xp || 0), adapt: pr?.adapt?.level ?? null };
}

/** Daraja oshgan bo'lsa — bayram; misollar qiyinlashsa yoki yengillashsa — kichik xabar. */
function afterRound(before) {
  const now = snapshot();
  if (!now.lesson || now.lesson !== before.lesson) return;
  const L = getLesson(now.lesson);
  if (now.level > before.level) pendingLevel = { L, level: now.level };
  // Bayram misol tugagach — o'quvchini javob yozish o'rtasida to'xtatmaymiz.
  if (pendingLevel && !MID_ROUND.includes(state.step)) {
    const p = pendingLevel;
    pendingLevel = null;
    return levelUp(p.L, p.level);
  }
  if (before.adapt != null && now.adapt != null && now.adapt !== before.adapt) {
    const label = adaptive.params(progressOf(now.lesson), L).label;
    toast(now.adapt > before.adapt ? `Misollar qiyinlashdi: ${label} 💪` : `Biroz yengilroq misollar: ${label}`);
  }
}

async function play(messages) {
  let budget = 1800;
  for (const m of messages) {
    if (m.text.startsWith('📊')) {
      openReport(m.text);
      continue;
    }
    if (m.think && budget > 0 && !reduced()) {
      const ms = Math.min(m.think, budget, 1200);
      budget -= ms;
      const t = typing();
      await wait(ms);
      t.remove();
      setThinking(false);
    }
    const label = m.image && !Array.isArray(m.image) ? m.image.label : null;
    if (label && label !== lastLabel) {
      lastLabel = label;
      const sep = document.createElement('div');
      sep.className = 'exercise';
      sep.textContent = label;
      page.append(sep);
    }
    page.append(note(m));
    look('down');
    if (m.effect) confetti(18);
    scrollDown();
    await wait(reduced() ? 0 : 180);
  }
}

function note(m) {
  const el = document.createElement('section');
  el.className = 'entry appear';
  const box = document.createElement('div');
  box.className = 'note';
  if (m.image) {
    const wrap = document.createElement('div');
    wrap.className = 'paste reveal';
    wrap.append(picture(m.image));
    box.append(wrap);
  }
  const p = document.createElement('div');
  p.innerHTML = formatText(m.text);
  inkIn(p);
  box.append(p);
  el.append(box);
  return el;
}

/** Matn so'zma-so'z "yoziladi": har bir so'z ketma-ket paydo bo'ladi (jami ≤ 0,9 s). */
function inkIn(root) {
  if (reduced()) return;
  // Matn bo'laklari va kasrlar (kasr — bitta "so'z" bo'lib, butunligicha paydo bo'ladi) hujjat tartibida.
  const nodes = [];
  const walk = (el) => {
    for (const child of [...el.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) nodes.push(child);
      else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.matches('.ifr, .imix')) nodes.push(child);
        else walk(child);
      }
    }
  };
  walk(root);
  let i = 0;
  for (const t of nodes) {
    if (t.nodeType === Node.ELEMENT_NODE) {
      t.classList.add('w');
      t.style.setProperty('--i', i++);
      continue;
    }
    const parts = t.textContent.split(/(\s+)/);
    if (parts.length < 2 && !t.textContent.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) frag.append(part);
      else {
        const s = document.createElement('span');
        s.className = 'w';
        s.style.setProperty('--i', i++);
        s.textContent = part;
        frag.append(s);
      }
    }
    t.replaceWith(frag);
  }
  root.classList.add('ink');
  root.style.setProperty('--step', `${Math.max(8, Math.min(34, Math.round(900 / Math.max(1, i))))}ms`);
}

/** Bot bilan bir xil rasm: render.js chizgan piksellar canvas'ga ko'chiriladi (doska rejimida — bo'r ranglari). */
function picture(spec) {
  const c = document.createElement('canvas');
  c.className = 'figure';
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', describe(spec));
  paint(c, spec);
  return c;
}

function paint(c, spec) {
  c._spec = spec;
  const base = Array.isArray(spec) ? { eq: spec } : spec;
  const img = draw({ ...base, theme: currentTheme(), margin: false });
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  const data = ctx.createImageData(img.width, img.height);
  const out = data.data;
  for (let y = 0; y < img.height; y++) {
    const row = y * img.stride + 1;
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      const j = row + x * 3;
      out[i] = img.px[j];
      out[i + 1] = img.px[j + 1];
      out[i + 2] = img.px[j + 2];
      out[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
}

/** Ekran o'quvchi dasturlar uchun rasm tavsifi. */
function describe(spec) {
  const eq = Array.isArray(spec) ? spec : spec.eq || [];
  return eq
    .map((t) => {
      if (t.q) return 'nechchi';
      if (t.word) return t.word;
      if (t.cmp) return { '<': 'kichik', '>': 'katta', '=': 'teng' }[t.cmp];
      if (t.frac) return `${t.whole ? `${t.whole} butun ` : ''}${t.frac[1] === 1 ? t.frac[0] : `${t.frac[1]} dan ${t.frac[0]}`}`;
      return { '+': "qo'shuv", '−': 'ayiruv', '×': "ko'paytiruv", ':': "bo'luv", '=': 'teng' }[t.op] || '';
    })
    .join(' ');
}

// ------------------------------------------------------------------ ustma-ust kasrlar

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const VULGAR = { '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅛': [1, 8] };
const fromScript = (t, set) => [...t].map((c) => set.indexOf(c)).join('');

function stackedFrac(num, den, whole) {
  const fr = `<span class="ifr" role="img" aria-label="${den} dan ${num}"><span class="ifr-n">${num}</span><span class="ifr-d">${den}</span></span>`;
  return whole ? `<span class="imix" aria-label="${whole} butun">${whole}\u2009${fr}</span>` : fr;
}

/**
 * HTML matndagi barcha kasrlarni ustma-ust ko'rinishga o'tkazadi: "3/4", "2 3/4", "³⁄₄", "2 ³⁄₄", "½",
 * shuningdek "?/8" (noma'lum surat). Teglar ichiga tegmaydi (faqat matn qismlari almashtiriladi).
 */
export function stackFractions(html) {
  return String(html)
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (part.startsWith('<')) return part;
      let t = part;
      t = t.replace(/(\d{1,4})\s+([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, w, a, b) => stackedFrac(fromScript(a, SUP), fromScript(b, SUB), w));
      t = t.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, a, b) => stackedFrac(fromScript(a, SUP), fromScript(b, SUB)));
      t = t.replace(/(^|[^\d/])(\d{1,4})[ \u00a0](\d{1,4})\/(\d{1,4})(?![\d/])/g, (_, pre, w, a, b) => pre + stackedFrac(a, b, w));
      t = t.replace(/(^|[^\d/])(\d{1,4})\/(\d{1,4})(?![\d/])/g, (_, pre, a, b) => pre + stackedFrac(a, b));
      t = t.replace(/\?\/(\d{1,4})/g, (_, b) => stackedFrac('?', b));
      t = t.replace(/[½⅓⅔¼¾⅕⅛]/g, (c) => stackedFrac(...VULGAR[c]));
      return t;
    })
    .join('')
    .replace(/<b>\?<\/b>\/(\d{1,4})/g, (_, b) => `<b>${stackedFrac('?', b)}</b>`);
}

/** Oddiy matnni (tugma yozuvi va h.k.) xavfsiz HTML'ga aylantirib, kasrlarni ustma-ust qiladi. */
function richText(text) {
  return stackFractions(escapeHtml(text));
}

/** Bot matnini daftarga moslaydi: o'ylash qatorlari qalamda, javob namunalari olib tashlanadi (pastda klaviatura bor). */
function formatText(text) {
  const html = text
    .replace(/\s*\((M|m)asalan:[^)]*\)/g, '')
    .replace(/(Javobni|Kasrni|To'g'ri belgini|Noto'g'ri kasr ko'rinishida|Aralash son ko'rinishida|Noma'lum sonni|Faqat belgini)[^.]*?(yozib yuboring|yozing)[^.]*\./g, 'Javobni pastda yozing.')
    .replace(/<blockquote>💭 ([\s\S]*?)<\/blockquote>/g, (_, t) => `<div class="think">💭 ${t.replace(/\n/g, '<br>')}</div>`)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .split(/\n\n/)
    .map((para) => (para.startsWith('<div') ? para : `<p>${para.replace(/\n/g, '<br>')}</p>`))
    .join('');
  return stackFractions(html);
}

function typing() {
  const el = document.createElement('div');
  el.className = 'entry typing';
  el.innerHTML =
    '<svg class="pen" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 18 q3 -8 6 0 t6 0 t6 0 t4 -2"/></svg> Bilmasvoy yozmoqda…';
  page.append(el);
  setThinking(true);
  scrollDown();
  return el;
}

/** O'quvchining javobi — qizil ruchka bilan, ostidan chiziladi. */
function mark(content, kind) {
  const el = document.createElement('section');
  el.className = 'entry appear mark';
  if (kind === 'yes' || kind === 'no') el.append(strokeIcon(kind));
  if (content instanceof Node) el.append(content);
  else el.insertAdjacentHTML('beforeend', `<span>${richText(content)}</span>`);
  el.insertAdjacentHTML('beforeend', '<svg class="scrawl" viewBox="0 0 220 8" preserveAspectRatio="none" aria-hidden="true"><path d="M3 5 Q40 1 80 4 T160 4 T217 3"/></svg>');
  page.append(el);
  look('right');
  scrollDown();
}

/** O'quvchi yozgan son: butun qism va ustma-ust kasr. */
function written({ whole, num, den, sign }) {
  const wrap = document.createElement('span');
  wrap.className = 'eq student';
  if (sign) {
    wrap.append(span('whole', sign));
    return wrap;
  }
  if (whole) wrap.append(span('whole', whole));
  if (num || den) {
    const fr = document.createElement('span');
    fr.className = 'fr';
    fr.append(span('num', num), span('bar', ''), span('den', den));
    wrap.append(fr);
  }
  return wrap;
}

function strokeIcon(kind) {
  const wrap = document.createElement('span');
  wrap.innerHTML =
    kind === 'yes'
      ? '<svg class="stroke" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 21 L17 30 L33 10"/></svg>'
      : '<svg class="stroke" viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10 L30 30 M30 10 L10 30"/></svg>';
  return wrap.firstChild;
}

function confetti(n) {
  notify('success');
  if (reduced()) return;
  const el = document.createElement('div');
  el.className = 'confetti';
  el.setAttribute('aria-hidden', 'true');
  const colors = ['#4C7DF0', '#F2A33A', '#1F9D55', '#D7263D', '#FFE36E'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    if (i % 3 === 0) s.className = 'star';
    s.style.left = `${3 + Math.random() * 94}%`;
    s.style.animationDelay = `${Math.random() * 0.4}s`;
    s.style.animationDuration = `${1.3 + Math.random() * 0.9}s`;
    s.style.background = colors[i % colors.length];
    el.append(s);
  }
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

// ------------------------------------------------------------------ yangi daraja

function levelUp(L, level) {
  $('luBv').innerHTML = bilmasvoy({ mood: 3 });
  $('luStamp').innerHTML = stamp('Yangi daraja', `${level}-daraja`);
  $('luName').textContent = levelTitle(L, level);
  const next = LEVELS[level + 1];
  const xp = progressOf(L.id)?.xp || 0;
  $('luText').textContent = next
    ? `Siz o'rgatgan Bilmasvoy "${L.short}" mavzusini yaxshiroq tushunyapti. Keyingi darajaga yana ${next.xp - xp} ⭐ kerak.`
    : `"${L.short}" mavzusi bo'yicha Bilmasvoy endi hammasini biladi. Siz zo'r o'qituvchisiz!`;
  $('levelup').hidden = false;
  confetti(36);
  setTimeout(() => $('luClose').focus(), 300);
}
$('luClose').onclick = () => {
  $('levelup').hidden = true;
  haptic('light');
};

function toast(text) {
  const t = $('toast');
  t.hidden = true;
  void t.offsetWidth;
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2900);
}

// ------------------------------------------------------------------ pastki panel

function inputMode() {
  const L = state?.lesson ? getLesson(state.lesson) : null;
  const m = L?.answer?.input || 'fraction';
  return typeof m === 'function' ? m(state.round) : m;
}

function renderDock(messages) {
  dock.replaceChildren();
  dock.classList.remove('long');
  if (state.step === 'fix') return dock.append(answerInput(inputMode()));
  if (state.step === 'explain') return dock.append(writeBox());
  const withButtons = [...messages].reverse().find((m) => m.buttons);
  if (!withButtons) return;
  const buttons = withButtons.buttons.flat();
  const values = buttons.map((b) => b.data.split(':')[2]);

  if (values.includes('yes') && values.includes('no') && values.length === 2) {
    const grid = document.createElement('div');
    grid.className = 'verdicts';
    for (const b of buttons) {
      const v = b.data.split(':')[2];
      const label = b.text.replace(/^[✅❌]\s*/u, '');
      const el = document.createElement('button');
      el.className = `verdict ${v}`;
      el.append(strokeIcon(v === 'yes' ? 'yes' : 'no'));
      el.insertAdjacentHTML('beforeend', `<span>${richText(label)}</span>`);
      el.onclick = () => choose(b, label, v);
      grid.append(el);
    }
    return dock.append(grid);
  }
  if (buttons.length > 5) dock.classList.add('long');

  buttons.forEach((b, i) => {
    const v = b.data.split(':')[2];
    const el = document.createElement('button');
    const primary = ['next', 'go', 'student'].includes(v) || buttons.length === 1;
    const ghost = ['stats', 'teacher', 'home', 'back', 'topics'].includes(v);
    el.className = `btn ${primary ? 'primary' : ghost ? 'ghost' : 'option'}`;
    el.innerHTML = v === 'topics' ? '📚 Mundarijaga qaytish' : richText(b.text);
    el.onclick = () => {
      if (v === 'topics' || v === 'home') return showHome();
      if (['stats', 'back'].includes(v)) return send({ type: 'button', data: b.data });
      choose(b, b.text, v);
    };
    dock.append(el);
    if (i === 0 && primary) el.focus({ preventScroll: true });
  });
}

function choose(b, label, value) {
  haptic('light');
  const silent = ['go', 'next', 'student', 'teacher', 'home'].includes(value) || /^[gml]\d/.test(value);
  if (!silent) mark(label, value === 'yes' || value === 'no' ? value : null);
  send({ type: 'button', data: b.data });
}

/**
 * Javob klaviaturasi. mode:
 *   'int'      — butun son;
 *   'fraction' — surat va maxraj;
 *   'mixed'    — butun qism (ixtiyoriy), surat va maxraj;
 *   'sign'     — <, = yoki >.
 */
function answerInput(mode) {
  const box = document.createElement('div');
  if (mode === 'sign') {
    box.className = 'signs';
    for (const [sign, label] of [['<', 'kichik'], ['=', 'teng'], ['>', 'katta']]) {
      const el = document.createElement('button');
      el.className = 'sign';
      el.innerHTML = `<b>${sign === '<' ? '&lt;' : sign === '>' ? '&gt;' : '='}</b><small>${label}</small>`;
      el.setAttribute('aria-label', label);
      el.onclick = () => {
        haptic('light');
        mark(written({ sign }));
        send({ type: 'text', text: sign });
      };
      box.append(el);
    }
    return box;
  }

  const names = mode === 'int' ? ['whole'] : mode === 'fraction' ? ['num', 'den'] : ['whole', 'num', 'den'];
  const labels = { whole: 'Butun qism', num: 'Surat', den: 'Maxraj' };
  const val = { whole: '', num: '', den: '' };
  let active = names[0];

  const field = document.createElement('div');
  field.className = `answer-field ${mode}`;
  const slots = {};
  for (const n of names) {
    const s = document.createElement('button');
    s.className = `slot ${n}`;
    s.setAttribute('aria-label', labels[n]);
    s.onclick = () => {
      active = n;
      refresh();
    };
    slots[n] = s;
  }
  if (slots.whole) field.append(slots.whole);
  if (slots.num) {
    const fr = document.createElement('div');
    fr.className = 'slots';
    const bar = document.createElement('span');
    bar.className = 'bar';
    fr.append(slots.num, bar, slots.den);
    field.append(fr);
  }

  const hint = document.createElement('div');
  hint.className = 'answer-hint';

  const keys = document.createElement('div');
  keys.className = 'keys';
  const sendBtn = document.createElement('button');
  const ready = () => {
    const frac = val.num !== '' && val.den !== '';
    const partial = (val.num !== '') !== (val.den !== '');
    if (mode === 'int') return val.whole !== '';
    if (mode === 'fraction') return frac;
    return !partial && (frac || val.whole !== '');
  };
  const refresh = () => {
    for (const n of names) {
      slots[n].textContent = val[n];
      slots[n].classList.toggle('active', n === active);
    }
    hint.textContent =
      mode === 'mixed' ? `${labels[active]} · butun qism bo'lmasa, bo'sh qoldiring` : mode === 'fraction' ? labels[active] : 'Javob';
    sendBtn.disabled = !ready();
  };
  const next = () => {
    active = names[(names.indexOf(active) + 1) % names.length];
  };
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '→']) {
    const el = document.createElement('button');
    el.className = 'key';
    el.textContent = k;
    el.setAttribute('aria-label', { '⌫': "O'chirish", '→': 'Keyingi katak' }[k] || k);
    if (k === '→' && names.length === 1) el.style.visibility = 'hidden';
    el.onclick = () => {
      haptic('soft');
      if (k === '→') next();
      else if (k === '⌫') {
        if (val[active] === '' && names.indexOf(active) > 0) active = names[names.indexOf(active) - 1];
        else val[active] = val[active].slice(0, -1);
      } else if (val[active].length < 4) val[active] += k;
      refresh();
    };
    keys.append(el);
  }
  sendBtn.className = 'key send';
  sendBtn.textContent = 'Yuborish';
  sendBtn.onclick = () => {
    if (!ready()) return;
    const { whole, num, den } = val;
    const text = num !== '' ? `${whole ? `${whole} ` : ''}${num}/${den}` : whole;
    mark(written({ whole, num, den }));
    send({ type: 'text', text });
  };
  keys.append(sendBtn);
  box.append(field, hint, keys);
  refresh();
  return box;
}

function writeBox() {
  const box = document.createElement('div');
  box.className = 'write';
  const ta = document.createElement('textarea');
  ta.placeholder = "O'z so'zlaringiz bilan yozing…";
  ta.setAttribute('aria-label', 'Tushuntirish');
  const btn = document.createElement('button');
  btn.className = 'btn primary';
  btn.textContent = 'Yuborish';
  btn.onclick = () => {
    const text = ta.value.trim();
    if (!text) return ta.focus();
    mark(text);
    send({ type: 'text', text });
  };
  box.append(ta, btn);
  setTimeout(() => ta.focus(), 50);
  return box;
}

// ------------------------------------------------------------------ yuqori panel

function renderTop(prevMood) {
  if (!state) return;
  const mood = state.mood || 0;
  const av = $('avatar');
  av.innerHTML = bilmasvoy({ mood, head: true });
  if (prevMood != null && mood !== prevMood) {
    av.classList.remove('hop', 'droop');
    void av.offsetWidth;
    av.classList.add(mood > prevMood ? 'hop' : 'droop');
    notify(mood > prevMood ? 'success' : 'warning');
  }
  const L = state.lesson ? getLesson(state.lesson) : null;
  const pr = currentProgress(state) || { xp: 0, adapt: { level: 1, recent: [] } };
  const lvl = levelFor(pr.xp);
  $('lessonName').textContent = L ? L.title : 'Bilmasvoy';
  $('title').textContent = L ? `${levelTitle(L, lvl)} · ${adaptive.params(pr, L).label}` : '';
  $('xp').textContent = `⭐ ${pr.xp}`;
  const cur = LEVELS[lvl].xp;
  const next = LEVELS[lvl + 1]?.xp;
  $('progress').style.width = next ? `${Math.round(((pr.xp - cur) / (next - cur)) * 100)}%` : '100%';
}

/** Bilmasvoy qayerga qarayapti: o'z yozuviga (pastga) yoki o'quvchi belgisiga (o'ngga). */
function look(where) {
  const av = $('avatar');
  av.classList.remove('look-down', 'look-right');
  av.classList.add(`look-${where}`);
  clearTimeout(look.timer);
  look.timer = setTimeout(() => av.classList.remove('look-down', 'look-right'), 1600);
}

function setThinking(on) {
  $('avatar').classList.toggle('thinking', on);
}

// ------------------------------------------------------------------ natijalar oynasi va menyu

function openReport(text) {
  const lines = text.split('\n').filter((l) => l.trim());
  const body = $('sheetBody');
  body.innerHTML = '<h2>Natijalaringiz</h2>';
  for (const line of lines.slice(1)) {
    const clean = line.replace(/<\/?b>/g, '');
    const kv = clean.match(/^(.+?):\s*(.+)$/);
    const div = document.createElement('div');
    if (/^(💡|🧠)/u.test(clean)) {
      div.className = 'tip';
      div.innerHTML = richText(clean);
    } else if (kv) {
      div.className = 'stat';
      div.innerHTML = '<span></span><b></b>';
      div.firstChild.innerHTML = richText(kv[1]);
      div.lastChild.innerHTML = richText(kv[2]);
    } else {
      div.className = 'stat';
      div.innerHTML = richText(clean);
    }
    body.append(div);
  }
  $('sheet').hidden = false;
  $('sheetClose').focus();
}

$('sheetClose').onclick = () => ($('sheet').hidden = true);
$('sheet').onclick = (e) => {
  if (e.target === $('sheet')) $('sheet').hidden = true;
};
for (const id of ['menuBtn', 'homeMenuBtn']) {
  $(id).onclick = (e) => {
    e.stopPropagation();
    $('menu').hidden = !$('menu').hidden;
  };
}
document.addEventListener('click', () => ($('menu').hidden = true));
$('menu').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    $('menu').hidden = true;
    const cmd = b.dataset.cmd;
    if (cmd === 'theme') return toggleTheme();
    if (cmd === 'home') return showHome();
    if (!state?.lesson) {
      $('sheetBody').innerHTML = "<h2>Hali dars boshlanmagan</h2><p>Mundarijadan mavzu tanlang — Bilmasvoy birinchi misolni yechib beradi.</p>";
      $('sheet').hidden = false;
      return;
    }
    if (cmd === 'yangi' && document.body.dataset.view !== 'lesson') return openLesson(state.lesson);
    send({ type: 'command', name: cmd });
  };
});
$('themeBtn').onclick = toggleTheme;
$('backBtn').onclick = showHome;

// ------------------------------------------------------------------ yordamchilar

function span(cls, text) {
  const s = document.createElement('span');
  s.className = cls;
  s.textContent = text;
  return s;
}
function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function scrollDown() {
  page.scrollTop = page.scrollHeight;
}
function notify(kind) {
  try {
    tg?.HapticFeedback?.notificationOccurred(kind);
  } catch {
    /* Telegram'dan tashqarida — tebranish yo'q */
  }
}
function haptic(kind) {
  try {
    tg?.HapticFeedback?.impactOccurred(kind);
  } catch {
    /* Telegram'dan tashqarida — tebranish yo'q */
  }
}

// ------------------------------------------------------------------ ishga tushirish

if (tg) {
  tg.ready();
  tg.expand();
  try {
    tg.onEvent('themeChanged', applyTheme);
    tg.BackButton?.onClick(showHome);
  } catch {
    /* eski Telegram */
  }
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
applyTheme();

(async () => {
  const loaded = await load();
  state = loaded ? upgrade(structuredClone(loaded)) : null;
  showHome();
})();
