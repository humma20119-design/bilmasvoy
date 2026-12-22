// Bilmasvoy Mini App. Bot bilan bir xil "miya" (engine) ishlatiladi; bu fayl faqat ko'rinish uchun.

import { handle, newState, LEVELS, levelFor, currentProgress } from './lib/engine.js';
import * as adaptive from './lib/adaptive.js';

const tg = window.Telegram && window.Telegram.WebApp;
const firstName = tg?.initDataUnsafe?.user?.first_name || null;
// Telegram ichida ochilsa — natijalar serverda, chatdagi bot bilan umumiy.
// Oddiy brauzerda — namuna rejimi, natijalar faqat shu qurilmada.
const ONLINE = Boolean(tg && tg.initData);
const STORE_KEY = 'bilmasvoy-demo-v1';

const $ = (id) => document.getElementById(id);
const page = $('page');
const dock = $('dock');

let state = ONLINE ? null : load();
let busy = false;
let lastRound = null;

// ------------------------------------------------------------------ holat

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* saqlab bo'lmasa — xotirada ishlayveradi */
  }
}

async function run(event) {
  if (!ONLINE) return handle(state || newState(), { ...event, firstName, now: Date.now() });
  // Ba'zi mobil tarmoqlarda birinchi ulanish (QUIC/HTTP3) uziladi; brauzer keyingi urinishda
  // oddiy ulanishga o'tadi. Shuning uchun tarmoq xatosida 2 marta qayta urinamiz.
  const delays = [0, 500, 1500];
  let lastErr;
  for (const d of delays) {
    if (d) await wait(d);
    try {
      const res = await fetch('../api/event', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData, event }),
      });
      if (res.status >= 500) throw new Error(String(res.status));
      if (!res.ok) throw Object.assign(new Error(String(res.status)), { final: true });
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (err.final) break;
    }
  }
  throw lastErr;
}

async function send(event) {
  if (busy) return;
  busy = true;
  dock.replaceChildren();
  let result;
  try {
    result = await run(event);
  } catch {
    busy = false;
    return showError(event);
  }
  const prevMood = state?.mood ?? 0;
  state = result.state;
  if (!ONLINE) save();
  await play(result.messages, state.round);
  renderTop(prevMood);
  renderDock(result.messages);
  requestAnimationFrame(scrollDown);
  busy = false;
}

// ------------------------------------------------------------------ xabarlar

async function play(messages, round) {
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
    // Har bir yangi misol daftardagidek raqam bilan boshlanadi.
    if (m.image && round && round !== lastRound && /To'g'rimi\?/.test(m.text) && state.step === 'judge') {
      lastRound = round;
      const h = document.createElement('div');
      h.className = 'entry exercise';
      h.textContent = `${(currentProgress(state)?.stats.rounds || 0) + 1}-misol`;
      page.append(h);
    }
    page.append(note(m, round));
    scrollDown();
    await wait(reduced() ? 0 : 160);
  }
}

function note(m, round) {
  const el = document.createElement('section');
  el.className = 'entry appear';
  const box = document.createElement('div');
  box.className = 'note';
  if (m.image) box.append(equation(m.image));

  let text = m.text;
  const barLines = (text.match(/^[🟦🟧🟩⬜].*$/gmu) || []).length;
  text = text.replace(/^[🟦🟧🟩⬜].*$\n?/gmu, '');
  const p = document.createElement('div');
  p.innerHTML = formatText(text);
  box.append(p);
  if (barLines && round) box.append(pies(round, barLines >= 3));
  el.append(box);
  return el;
}

/** Bot matnini daftarga moslaydi: o'ylash qatorlari qalamda, qolgani ruchkada. */
function formatText(text) {
  return text
    // Mini App'da javob ustma-ust katakchalarga kiritiladi — "3/4 deb yozing" izohlari kerak emas.
    .replace(/\s*\(masalan: <b>3\/4<\/b>\)/gi, '')
    .replace(/ Kasrni <b>3\/4<\/b> ko'rinishida yozib yuboring\./g, ' Pastda kasrni yozib yuboring.')
    .replace(/💭 <i>([\s\S]*?)<\/i>/g, (_, t) => `<div class="think">${t.replace(/\n/g, '<br>')}</div>`)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .split(/\n\n/)
    .map((para) => (para.startsWith('<div') ? para : `<p>${para.replace(/\n/g, '<br>')}</p>`))
    .join('');
}

function equation(tokens) {
  const eq = document.createElement('div');
  eq.className = 'eq';
  eq.setAttribute('role', 'img');
  eq.setAttribute('aria-label', tokens.map(spoken).join(' '));
  for (const t of tokens) {
    if (t.frac && t.frac[1] !== 1) {
      const fr = document.createElement('span');
      fr.className = `fr ${t.color || ''}`;
      fr.innerHTML = `<span class="num">${t.frac[0]}</span><span class="bar"></span><span class="den">${t.frac[1]}</span>`;
      eq.append(fr);
    } else if (t.frac) {
      eq.append(span(`whole ${t.color || ''}`, String(t.frac[0])));
    } else if (t.q) {
      eq.append(span('q', '?'));
    } else {
      eq.append(span('op', t.op));
    }
  }
  return eq;
}

function spoken(t) {
  if (t.frac) return t.frac[1] === 1 ? String(t.frac[0]) : `${t.frac[1]} dan ${t.frac[0]}`;
  if (t.q) return 'nechchi';
  return { '+': "qo'shuv", '−': 'ayiruv', '=': 'teng' }[t.op] || t.op;
}

/** Pitsa rasmlari: a/n, b/n va natija. */
function pies(r, withResult) {
  const wrap = document.createElement('div');
  wrap.className = 'pies';
  const result = r.op === '+' ? r.a + r.b : r.a - r.b;
  wrap.append(pie(r.a, r.n, 'var(--slice-a)'));
  wrap.append(span('op', r.op === '+' ? '+' : '−'));
  wrap.append(pie(r.b, r.n, 'var(--slice-b)'));
  if (withResult) {
    wrap.append(span('op', '='));
    wrap.append(pie(result, r.n, 'var(--green)'));
  }
  return wrap;
}

function pie(k, n, color) {
  const R = 33;
  const C = 37;
  let paths = '';
  for (let i = 0; i < n; i++) {
    const a0 = ((i / n) * 360 - 90) * (Math.PI / 180);
    const a1 = (((i + 1) / n) * 360 - 90) * (Math.PI / 180);
    const x0 = C + R * Math.cos(a0);
    const y0 = C + R * Math.sin(a0);
    const x1 = C + R * Math.cos(a1);
    const y1 = C + R * Math.sin(a1);
    const large = 360 / n > 180 ? 1 : 0;
    const fill = i < k ? color : '#FFF7E6';
    paths += `<path d="M${C},${C} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${fill}" stroke="#E2B979" stroke-width="1.5"/>`;
  }
  const fig = document.createElement('figure');
  fig.innerHTML =
    `<svg viewBox="0 0 74 74" role="img" aria-label="${n} bo'lakdan ${k} tasi">` +
    `<circle cx="${C}" cy="${C}" r="${R + 2}" fill="#E9B872"/>${paths}</svg>`;
  return fig;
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

function strokeIcon(kind) {
  const wrap = document.createElement('span');
  wrap.innerHTML =
    kind === 'yes'
      ? '<svg class="stroke" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 21 L17 30 L33 10"/></svg>'
      : '<svg class="stroke" viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10 L30 30 M30 10 L10 30"/></svg>';
  return wrap.firstChild;
}

// ------------------------------------------------------------------ pastki panel

function renderDock(messages) {
  dock.replaceChildren();
  if (state.step === 'fix') return dock.append(fractionInput());
  if (state.step === 'explain') return dock.append(writeBox());
  const withButtons = [...messages].reverse().find((m) => m.buttons);
  if (!withButtons) return;
  const buttons = withButtons.buttons.flat();
  const values = buttons.map((b) => b.data.split(':')[2]);

  if (values.includes('yes') && values.includes('no')) {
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

  buttons.forEach((b, i) => {
    const v = b.data.split(':')[2];
    const el = document.createElement('button');
    const primary = ['next', 'go', 'student'].includes(v) || (buttons.length === 1);
    const ghost = ['stats', 'teacher', 'home'].includes(v);
    el.className = `btn ${primary ? 'primary' : ghost ? 'ghost' : 'option'}`;
    el.textContent = b.text;
    el.onclick = () => (v === 'stats' ? send({ type: 'button', data: b.data }) : choose(b, b.text, v));
    dock.append(el);
    if (i === 0 && primary) el.focus({ preventScroll: true });
  });
}

function choose(b, label, value) {
  haptic('light');
  if (!['go', 'next', 'student', 'teacher', 'home'].includes(value)) mark(label, value === 'yes' || value === 'no' ? value : null);
  send({ type: 'button', data: b.data });
}

function fractionInput() {
  const box = document.createElement('div');
  let parts = ['', ''];
  let active = 0;
  box.innerHTML = `
    <div class="fraction-input">
      <div class="slots" aria-label="Javob: surat va maxraj">
        <button class="slot active" data-i="0" aria-label="Surat"></button>
        <span class="bar"></span>
        <button class="slot" data-i="1" aria-label="Maxraj"></button>
      </div>
    </div>
    <div class="keys"></div>`;
  const slots = box.querySelectorAll('.slot');
  const keys = box.querySelector('.keys');
  const sendBtn = document.createElement('button');
  const refresh = () => {
    slots.forEach((s, i) => {
      s.textContent = parts[i];
      s.classList.toggle('active', i === active);
    });
    sendBtn.disabled = !(parts[0] && parts[1]);
  };
  slots.forEach((s) => (s.onclick = () => ((active = Number(s.dataset.i)), refresh())));
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '↓']) {
    const el = document.createElement('button');
    el.className = 'key';
    el.textContent = k;
    el.setAttribute('aria-label', { '⌫': "O'chirish", '↓': "Maxrajga o'tish" }[k] || k);
    el.onclick = () => {
      haptic('soft');
      if (k === '↓') active = active === 0 ? 1 : 0;
      else if (k === '⌫') {
        if (!parts[active] && active === 1) active = 0;
        else parts[active] = parts[active].slice(0, -1);
      } else if (parts[active].length < 3) parts[active] += k;
      refresh();
    };
    keys.append(el);
  }
  sendBtn.className = 'key send';
  sendBtn.textContent = 'Yuborish';
  sendBtn.style.gridColumn = '1 / -1';
  sendBtn.onclick = () => {
    const tokens = [{ frac: [Number(parts[0]), Number(parts[1])], color: 'student' }];
    mark(equation(tokens));
    send({ type: 'text', text: `${parts[0]}/${parts[1]}` });
  };
  keys.append(sendBtn);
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

function showError(event) {
  const el = document.createElement('section');
  el.className = 'entry appear note';
  el.textContent = "Internet bilan aloqa uzildi 📶 Ulanishni tekshirib, qayta urinib ko'ring.";
  page.append(el);
  const retry = document.createElement('button');
  retry.className = 'btn primary';
  retry.textContent = 'Qayta urinish';
  retry.onclick = () => {
    el.remove();
    send(event);
  };
  dock.replaceChildren(retry);
  scrollDown();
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
  const pr = currentProgress(state) || { xp: 0, adapt: { level: 1, recent: [] } };
  const lvl = levelFor(pr.xp);
  $('title').textContent = `${lvl + 1}-daraja · qiyinlik ${adaptive.params(pr).label}`;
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
  const m = Math.max(-2, Math.min(3, mood));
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
renderTop();
if (ONLINE) send({ type: 'resume' });
else if (state && state.role) send({ type: 'button', data: `${state.roundNo}:${state.step}:go` });
else send({ type: 'command', name: 'start' });
