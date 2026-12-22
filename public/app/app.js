// Bilmasvoy Mini App. Bot bilan bir xil "miya" (engine) va bir xil rasm chizuvchi ishlatiladi;
// hammasi telefonning o'zida ishlaydi — serverga murojaat yo'q (ba'zi mobil tarmoqlarda Cloudflare
// manzillariga QUIC/HTTP3 ulanishi uziladi, ilova esa GitHub Pages'da joylashgan).
// Natijalar Telegram bulutida (CloudStorage) saqlanadi, Telegram'dan tashqarida — qurilmaning o'zida.

import { handle, newState, LEVELS, levelFor, currentProgress } from './lib/engine.js';
import * as adaptive from './lib/adaptive.js';
import { decorate } from './lib/decorate.js';
import { draw } from './lib/render.js';
import { getLesson } from './lib/lessons/index.js';

const tg = window.Telegram && window.Telegram.WebApp;
const firstName = tg?.initDataUnsafe?.user?.first_name || null;
const LOCAL_KEY = 'bilmasvoy-v3';
const CHUNK = 4000; // CloudStorage: bitta qiymat 4096 belgigacha

const $ = (id) => document.getElementById(id);
const page = $('page');
const dock = $('dock');

let state = null;
let busy = false;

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

// ------------------------------------------------------------------ suhbat

async function send(event) {
  if (busy) return;
  busy = true;
  dock.replaceChildren();
  const prevMood = state?.mood ?? 0;
  const result = handle(state || newState(), { ...event, firstName, now: Date.now() });
  state = result.state;
  save();
  const messages = decorate(result.messages, state);
  await play(messages);
  renderTop(prevMood);
  renderDock(messages);
  requestAnimationFrame(scrollDown);
  busy = false;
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
    }
    page.append(note(m));
    if (m.effect) celebrate();
    scrollDown();
    await wait(reduced() ? 0 : 160);
  }
}

function note(m) {
  const el = document.createElement('section');
  el.className = 'entry appear';
  const box = document.createElement('div');
  box.className = 'note';
  if (m.image) box.append(picture(m.image));
  const p = document.createElement('div');
  p.innerHTML = formatText(m.text);
  box.append(p);
  el.append(box);
  return el;
}

/** Bot bilan bir xil rasm: render.js chizgan piksellar canvas'ga ko'chiriladi. */
function picture(spec) {
  const img = draw(spec);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.className = 'figure';
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', describe(spec));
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
  return c;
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

/** Bot matnini daftarga moslaydi: o'ylash qatorlari qalamda, javob namunalari olib tashlanadi (pastda klaviatura bor). */
function formatText(text) {
  return text
    .replace(/\s*\((M|m)asalan:[^)]*\)/g, '')
    .replace(/(Javobni|Kasrni|To'g'ri belgini|Noto'g'ri kasr ko'rinishida|Aralash son ko'rinishida|Noma'lum sonni|Faqat belgini)[^.]*?(yozib yuboring|yozing)[^.]*\./g, 'Javobni pastda yozing.')
    .replace(/<blockquote>💭 ([\s\S]*?)<\/blockquote>/g, (_, t) => `<div class="think">💭 ${t.replace(/\n/g, '<br>')}</div>`)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .split(/\n\n/)
    .map((para) => (para.startsWith('<div') ? para : `<p>${para.replace(/\n/g, '<br>')}</p>`))
    .join('');
}

function typing() {
  const el = document.createElement('div');
  el.className = 'entry typing';
  el.innerHTML = '<span class="pen" aria-hidden="true">✏️</span> Bilmasvoy yozmoqda…';
  page.append(el);
  scrollDown();
  return el;
}

/** O'quvchining javobi — qizil ruchka bilan. */
function mark(content, kind) {
  const el = document.createElement('section');
  el.className = 'entry appear mark';
  if (kind === 'yes' || kind === 'no') el.append(strokeIcon(kind));
  if (content instanceof Node) el.append(content);
  else el.append(document.createTextNode(content));
  page.append(el);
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

function celebrate() {
  notify('success');
  const el = document.createElement('div');
  el.className = 'confetti';
  el.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i');
    s.style.left = `${5 + Math.random() * 90}%`;
    s.style.animationDelay = `${Math.random() * 0.3}s`;
    s.style.background = ['#4C7DF0', '#F2A33A', '#1F9D55', '#D7263D'][i % 4];
    el.append(s);
  }
  document.body.append(el);
  setTimeout(() => el.remove(), 1600);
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
      el.append(document.createTextNode(label));
      el.onclick = () => choose(b, label, v);
      grid.append(el);
    }
    return dock.append(grid);
  }

  // Sinflar — ikki ustunda, modullar ro'yxati uzun bo'lsa — aylantiriladi.
  if (values.every((v) => /^g\d+$/.test(v))) {
    const grid = document.createElement('div');
    grid.className = 'grades';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = 'btn option';
      el.textContent = b.text;
      el.onclick = () => choose(b, b.text, b.data.split(':')[2]);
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
    el.textContent = b.text;
    el.onclick = () => (['stats', 'topics', 'back'].includes(v) ? send({ type: 'button', data: b.data }) : choose(b, b.text, v));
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

function renderTop(prevMood = 0) {
  if (!state) return;
  const mood = state.mood || 0;
  const av = $('avatar');
  av.innerHTML = avatar(mood);
  av.classList.remove('bounce', 'shake');
  void av.offsetWidth;
  if (mood > prevMood) {
    av.classList.add('bounce');
    notify('success');
  }
  if (mood < prevMood) {
    av.classList.add('shake');
    notify('warning');
  }
  // Yutuqlar har bir dars uchun alohida; dars tanlanmagan bo'lsa — nol.
  const L = state.lesson ? getLesson(state.lesson) : null;
  const pr = currentProgress(state) || { xp: 0, adapt: { level: 1, recent: [] } };
  const lvl = levelFor(pr.xp);
  $('title').textContent = L ? `${L.grade}-sinf · ${L.short} · ${adaptive.params(pr, L).label}` : 'Mavzu tanlanmagan';
  $('xp').textContent = `⭐ ${pr.xp}`;
  const streak = $('streak');
  streak.hidden = !(state.days >= 2);
  streak.textContent = `🔥 ${state.days}`;
  const cur = LEVELS[lvl].xp;
  const next = LEVELS[lvl + 1]?.xp;
  $('progress').style.width = next ? `${Math.round(((pr.xp - cur) / (next - cur)) * 100)}%` : '100%';
}

/** Bilmasvoy qahramoni — kayfiyatiga qarab yuz ifodasi o'zgaradi. */
function avatar(mood) {
  const mouths = {
    '-2': 'M17 36 Q23 30 29 36',
    '-1': 'M17 34 Q23 31 29 34',
    0: 'M18 33 L27 32',
    1: 'M17 32 Q23 37 29 32',
    2: 'M16 31 Q23 40 30 31 Z',
    3: 'M15 30 Q23 42 31 30 Z',
  };
  const m = Math.max(-2, Math.min(3, Math.round(mood)));
  const eyes =
    m >= 3
      ? '<path d="M14 21 l2 -4 l2 4 l-4 -2.5 h4 z M27 21 l2 -4 l2 4 l-4 -2.5 h4 z" fill="#F2A33A"/>'
      : '<circle cx="16" cy="21" r="2.4" fill="#2340A8"/><circle cx="30" cy="21" r="2.4" fill="#2340A8"/>';
  const brows =
    m <= -1
      ? '<path d="M12 15 L19 17 M34 15 L27 17" stroke="#2340A8" stroke-width="2" stroke-linecap="round"/>'
      : m === 0
        ? '<path d="M12 16 Q16 13 20 16 M26 14 Q30 12 34 15" stroke="#2340A8" stroke-width="2" fill="none" stroke-linecap="round"/>'
        : '<path d="M12 15 Q16 12 20 15 M26 15 Q30 12 34 15" stroke="#2340A8" stroke-width="2" fill="none" stroke-linecap="round"/>';
  const fill = m >= 2 ? '#2340A8' : 'none';
  const tear = m <= -2 ? '<path d="M31 25 q1.5 3 0 4 q-1.5 -1 0 -4" fill="#4C7DF0"/>' : '';
  const thought = m === 0 ? '<circle cx="40" cy="8" r="1.6" fill="#7C8498"/><circle cx="43" cy="4" r="2.2" fill="#7C8498"/>' : '';
  return (
    `<svg viewBox="0 0 46 46">` +
    `<circle cx="23" cy="25" r="18" fill="#FFE3B3" stroke="#2340A8" stroke-width="2"/>` +
    `<path d="M20 7 q3 -6 7 -1 q-4 -1 -4 3" fill="none" stroke="#2340A8" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="11" cy="29" r="2.6" fill="#F6A6A6" opacity=".7"/><circle cx="35" cy="29" r="2.6" fill="#F6A6A6" opacity=".7"/>` +
    brows + eyes +
    `<path d="${mouths[m]}" stroke="#2340A8" stroke-width="2.2" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>` +
    tear + thought +
    `</svg>`
  );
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
      div.textContent = clean;
    } else if (kv) {
      div.className = 'stat';
      div.innerHTML = '<span></span><b></b>';
      div.firstChild.textContent = kv[1];
      div.lastChild.textContent = kv[2];
    } else {
      div.className = 'stat';
      div.textContent = clean;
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
$('menuBtn').onclick = (e) => {
  e.stopPropagation();
  $('menu').hidden = !$('menu').hidden;
};
document.addEventListener('click', () => ($('menu').hidden = true));
$('menu').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    $('menu').hidden = true;
    const cmd = b.dataset.cmd;
    if (cmd === 'start') page.replaceChildren();
    send({ type: 'command', name: cmd });
  };
});

// ------------------------------------------------------------------ yordamchilar

function span(cls, text) {
  const s = document.createElement('span');
  s.className = cls;
  s.textContent = text;
  return s;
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
  tg.setHeaderColor?.('#FFFFFF');
  tg.setBackgroundColor?.('#FCFDFF');
}

(async () => {
  state = await load();
  renderTop();
  if (state && state.role) send({ type: 'button', data: `${state.roundNo}:${state.step}:go` });
  else send({ type: 'command', name: 'start' });
})();
