// Izquvar — detektivlik o'yini (Telegram Mini App). Hammasi telefonda ishlaydi, server kerak emas:
// ishlar urug'dan tuziladi, natijalar Telegram bulutida (CloudStorage) va qurilmada saqlanadi.
import { buildCase, randomSpec, SOLVERS } from './case.js';
import { DISTRICT_1, PUZZLES, REVEAL, RANKS, rankOf, COLORS, PLACE_IN, capital } from './content.js';
import { portrait, describe, room, LENS } from './art.js';
import { shiftText, reverseWords } from './puzzles/cipher.js';

const tg = window.Telegram?.WebApp;
const $ = (id) => document.getElementById(id);
const app = $('app');
const LOCAL_KEY = 'izquvar-v1';
const CHUNK = 4000;

// ------------------------------------------------------------------ holat va saqlash

function fresh() {
  return { v: 1, xp: 0, coins: 30, cases: {}, runs: {}, streak: { last: null, days: 0 }, randomKey: null, seenIntro: false };
}
let S = fresh();
let ui = { screen: 'home' };

const cloud = Boolean(tg?.initData && tg.CloudStorage && (!tg.isVersionAtLeast || tg.isVersionAtLeast('6.9')));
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
    const n = Number((await cloudCall('getItem', 'iqn')) || 0);
    if (n > 0) {
      const keys = Array.from({ length: n }, (_, i) => `iq${i}`);
      const values = await cloudCall('getItems', keys);
      try {
        if (values) return JSON.parse(keys.map((k) => values[k] || '').join(''));
      } catch {
        /* buzilgan — qurilmadagi nusxa */
      }
    }
  }
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
  } catch {
    return null;
  }
}
let saving = null;
let again = false;
function save() {
  const json = JSON.stringify(S);
  try {
    localStorage.setItem(LOCAL_KEY, json);
  } catch {
    /* joy yo'q */
  }
  if (!cloud) return;
  if (saving) {
    again = true;
    return;
  }
  saving = (async () => {
    const parts = [];
    for (let i = 0; i < json.length; i += CHUNK) parts.push(json.slice(i, i + CHUNK));
    for (let i = 0; i < parts.length; i++) await cloudCall('setItem', `iq${i}`, parts[i]);
    await cloudCall('setItem', 'iqn', String(parts.length));
  })().finally(() => {
    saving = null;
    if (again) {
      again = false;
      save();
    }
  });
}

// ------------------------------------------------------------------ ishlar

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const cache = new Map();

function specOf(key) {
  const camp = DISTRICT_1.cases.find((c) => c.id === key);
  if (camp) return camp;
  const run = S.runs[key];
  const rank = run?.rank ?? rankOf(S.xp).index;
  if (key.startsWith('daily-')) return randomSpec(key, rank, 'Kun ishi');
  return randomSpec(key, rank);
}
function caseOf(key) {
  if (!cache.has(key)) cache.set(key, buildCase(specOf(key)));
  return cache.get(key);
}
function runOf(key) {
  if (!S.runs[key]) S.runs[key] = { solved: [], mistakes: 0, hints: {}, crossed: [], wrong: 0, done: false, rank: rankOf(S.xp).index };
  return S.runs[key];
}
function campaignIndex(key) {
  return DISTRICT_1.cases.findIndex((c) => c.id === key);
}
function unlocked(i) {
  return i === 0 || Boolean(S.cases[DISTRICT_1.cases[i - 1].id]);
}

// ------------------------------------------------------------------ yordamchilar

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STAR = '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>';
const stars = (n, total = 3) =>
  `<span class="stars" aria-label="${n} yulduz">${Array.from({ length: total }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : 'off'}">${STAR}</svg>`).join('')}</span>`;
const BACK = '<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19"/></svg>';

function haptic(kind = 'light') {
  try {
    tg?.HapticFeedback?.impactOccurred(kind);
  } catch {
    /* Telegram'dan tashqarida */
  }
}
function notify(kind) {
  try {
    tg?.HapticFeedback?.notificationOccurred(kind);
  } catch {
    /* Telegram'dan tashqarida */
  }
}
function toast(text) {
  const t = $('toast');
  t.hidden = true;
  void t.offsetWidth;
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), 2700);
}
function coinsHtml() {
  return `<span class="coins" aria-label="${S.coins} tanga"><i></i>${S.coins}</span>`;
}
function topbar(small, title) {
  return `<div class="topbar"><button class="back" data-act="back" aria-label="Orqaga">${BACK}</button><div class="where"><small>${esc(small)}</small><b>${esc(title)}</b></div>${coinsHtml()}</div>`;
}

function go(next) {
  ui = next;
  render();
  window.scrollTo(0, 0);
}
function back() {
  haptic('soft');
  if (ui.screen === 'puzzle' || ui.screen === 'accuse') return go({ screen: 'case', key: ui.key });
  return go({ screen: 'home' });
}

function openSheet(html, bind) {
  const sh = $('sheet');
  sh.innerHTML = `<div class="sheet-card" role="dialog" aria-modal="true">${html}</div>`;
  sh.hidden = false;
  sh.onclick = (e) => {
    if (e.target === sh) closeSheet();
  };
  bind?.(sh);
  sh.querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').hidden = true;
  $('sheet').innerHTML = '';
}

// ------------------------------------------------------------------ ekranlar

function render() {
  try {
    if (ui.screen === 'home') tg?.BackButton?.hide();
    else tg?.BackButton?.show();
  } catch {
    /* eski Telegram */
  }
  const screens = { home: homeScreen, case: caseScreen, puzzle: puzzleScreen, accuse: accuseScreen };
  app.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'screen';
  app.append(el);
  screens[ui.screen](el);
  el.querySelectorAll('[data-act="back"]').forEach((b) => (b.onclick = back));
}

function homeScreen(el) {
  const r = rankOf(S.xp);
  const span = r.next ? r.next.xp - r.xp : 1;
  const pct = r.next ? Math.round(((S.xp - r.xp) / span) * 100) : 100;
  const nextIdx = DISTRICT_1.cases.findIndex((c) => !S.cases[c.id]);
  const current = Object.keys(S.runs).find((k) => !S.runs[k].done && S.runs[k].solved.length > 0 && (campaignIndex(k) >= 0 || k === S.randomKey || k === `daily-${today()}`));
  const featuredKey = current || (nextIdx >= 0 ? DISTRICT_1.cases[nextIdx].id : null);
  const featured = featuredKey ? caseOf(featuredKey) : null;
  const fRun = featuredKey ? S.runs[featuredKey] : null;
  const dailyKey = `daily-${today()}`;
  const dailyDone = S.runs[dailyKey]?.done;
  const randomOpen = Boolean(S.cases.d1c3);
  const name = tg?.initDataUnsafe?.user?.first_name;

  el.innerHTML = `
    <div class="hq-head">
      <div class="hq-logo">${LENS}</div>
      <div class="hq-name"><div class="t">IZQUVAR</div><div class="s">${name ? `Detektiv ${esc(name)}` : 'Detektivlik agentligi'}</div></div>
      ${coinsHtml()}
    </div>
    <div class="badge">
      <svg class="star" viewBox="0 0 24 24" fill="currentColor">${STAR}</svg>
      <div class="rank">${r.name}</div>
      <div class="meta">${S.xp} tajriba${r.next ? ` · keyingi unvon «${r.next.name}» — yana ${r.next.xp - S.xp}` : ' · eng yuqori unvon'}${S.streak.days > 1 ? ` · 🔥 ${S.streak.days} kun` : ''}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>
    ${
      featured
        ? `<button class="folder" data-tab="${fRun?.solved?.length ? 'DAVOM ETAYOTGAN ISH' : 'YANGI ISH'}" data-open="${featuredKey}">
            <span class="stamp">MAXFIY</span>
            <div class="no">${campaignIndex(featuredKey) >= 0 ? `ISH № ${campaignIndex(featuredKey) + 1} · ${DISTRICT_1.name}` : featuredKey.startsWith('daily') ? 'KUN ISHI' : 'TASODIFIY ISH'}</div>
            <h2>${esc(featured.title)}</h2>
            <p>${esc(featured.story)}</p>
            <span class="open">${fRun?.solved?.length ? `Davom etish · ${fRun.solved.length}/${featured.steps.length} dalil` : 'Ishni ochish'}</span>
          </button>`
        : `<div class="folder" data-tab="TUMAN YOPILDI"><span class="stamp teal">BAJARILDI</span><h2>${DISTRICT_1.name} tinch</h2><p>Barcha ishlar yopildi. Kun ishi va tasodifiy ishlarni yeching — keyingi tuman tez orada ochiladi.</p></div>`
    }
    <div class="tiles">
      <button class="tile" data-daily>
        ${dailyDone ? '<span class="done">YECHILDI</span>' : ''}
        <span class="ic">📰</span><b>Kun ishi</b><small>${dailyDone ? 'Ertaga yangisi chiqadi' : "Har kuni yangi ish. Ketma-ket kunlar uchun qo'shimcha tanga"}</small>
      </button>
      <button class="tile${randomOpen ? '' : ' locked'}" data-random>
        <span class="ic">🎲</span><b>Tasodifiy ish</b><small>${randomOpen ? 'Cheksiz ishlar — unvoningizga mos qiyinlikda' : "3-ishni yopgach ochiladi"}</small>
      </button>
    </div>
    <h2 class="section-title">Ishlar xaritasi</h2>
    <section class="district">
      <h3>1. ${DISTRICT_1.name}</h3>
      <p>${DISTRICT_1.intro}</p>
      <ol class="trail">
        ${DISTRICT_1.cases
          .map((c, i) => {
            const done = S.cases[c.id];
            const open = unlocked(i);
            return `<li class="${done ? 'solved' : open ? 'open' : 'locked'}${c.boss ? ' boss' : ''}">
              <span class="pin">${c.boss ? '☠' : i + 1}</span>
              <button class="case-row" ${open ? `data-open="${c.id}"` : 'disabled'}>
                <b>${open ? esc(c.title) : 'Yopiq ish'}</b>
                <small>${open ? `${c.steps.map((s) => PUZZLES[s].icon).join(' ')} · ${c.n} gumonlanuvchi` : 'Oldingi ishni yoping'}</small>
                ${done ? stars(done.stars) : ''}
              </button>
            </li>`;
          })
          .join('')}
      </ol>
    </section>
    <div class="soon"><b>👥 Guruh bo'lib o'ynash — tez orada.</b> Do'stlar bilan bitta ishni bo'lishib yechasiz: har kim faqat o'z dalillarini ko'radi.</div>
  `;
  el.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openCase(b.dataset.open)));
  el.querySelector('[data-daily]').onclick = () => openCase(dailyKey);
  el.querySelector('[data-random]').onclick = () => {
    if (!randomOpen) return toast('Tasodifiy ishlar 3-ishdan keyin ochiladi');
    if (!S.randomKey || S.runs[S.randomKey]?.done) {
      S.randomKey = `rand-${Date.now().toString(36)}`;
      save();
    }
    openCase(S.randomKey);
  };
}

function openCase(key) {
  haptic();
  runOf(key);
  save();
  go({ screen: 'case', key });
}

function caseScreen(el) {
  const c = caseOf(ui.key);
  const run = runOf(ui.key);
  const idx = campaignIndex(ui.key);
  const label = idx >= 0 ? `Ish № ${idx + 1} · ${DISTRICT_1.name}` : ui.key.startsWith('daily') ? 'Kun ishi' : 'Tasodifiy ish';
  const all = run.solved.length === c.steps.length;
  el.innerHTML = `
    ${topbar(label, c.title)}
    <article class="file" data-tab="ISH PAPKASI">
      <span class="stamp">${run.done ? 'YOPILDI' : 'MAXFIY'}</span>
      <h2>${esc(c.title)}</h2>
      <p class="story">${esc(c.story)}</p>
      <div class="meta">Yo'qolgan narsa: <b>${esc(c.item)}</b></div>
      <h3>Gumonlanuvchilar <small>${c.suspects.length} kishi · birini bosing</small></h3>
      <div class="suspects">${c.suspects.map((s, i) => polaroid(s, i, run.crossed.includes(i))).join('')}</div>
      <h3>Dalillar <small>${run.solved.length}/${c.steps.length} ochildi</small></h3>
      <ol class="steps">
        ${c.steps
          .map((st, i) => {
            const solved = run.solved.includes(i);
            return `<li><button class="step${solved ? ' solved' : ''}" data-step="${i}">
              <span class="ic">${solved ? '✓' : PUZZLES[st.type].icon}</span>
              <span><b>${PUZZLES[st.type].name}</b><small>${solved ? 'Dalil ochildi:' : PUZZLES[st.type].short}</small>${solved ? `<span class="clue">${esc(st.clueText)}</span>` : ''}</span>
              ${solved ? '' : '<span class="go">Ochish ›</span>'}
            </button></li>`;
          })
          .join('')}
      </ol>
      <button class="big-btn" data-accuse ${all ? '' : 'disabled'}>${run.done ? "Natijani ko'rish" : all ? '⚖️ Aybdorni ko\'rsatish' : `Aybdorni ko'rsatish uchun barcha dalillarni oching`}</button>
    </article>
  `;
  el.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => go({ screen: 'puzzle', key: ui.key, step: Number(b.dataset.step) })));
  el.querySelectorAll('[data-suspect]').forEach((b) => (b.onclick = () => suspectSheet(c, Number(b.dataset.suspect), false)));
  el.querySelector('[data-accuse]').onclick = () => {
    if (run.done) return showResult(ui.key, run.result);
    go({ screen: 'accuse', key: ui.key });
  };
}

function polaroid(s, i, out) {
  return `<button class="polaroid${out ? ' out' : ''}" data-suspect="${i}" aria-label="${esc(s.name)}, ${esc(s.job)}">${portrait(s, { crossed: out })}<b>${esc(s.name)}</b><small>${esc(s.job)}</small></button>`;
}

function suspectSheet(c, i, accuseMode) {
  const s = c.suspects[i];
  const run = runOf(ui.key);
  const out = run.crossed.includes(i);
  const col = COLORS.find((x) => x.id === s.color);
  openSheet(
    `<div class="suspect-big"><div class="polaroid">${portrait(s, { crossed: out })}<b>${esc(s.name)}</b><small>${esc(s.job)}</small></div>
      <ul class="traits">
        <li>👓 ${s.glasses ? "Ko'zoynak taqadi" : "Ko'zoynak taqmaydi"}</li>
        <li>🧢 ${s.hat ? `Bosh kiyim bor (${s.male ? "do'ppi" : 'beret'})` : "Bosh kiyim yo'q"}</li>
        <li>🧣 ${s.scarf ? 'Sharf taqqan' : 'Sharf taqmagan'}</li>
        <li><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${col.hex};vertical-align:-1px"></span> Kiyimi ${col.name}</li>
      </ul></div>
      <button class="ghost-btn" data-cross>${out ? '↩ Qaytarish' : "✗ Ro'yxatdan chiqarish"}</button>
      ${accuseMode ? `<button class="big-btn" data-blame>⚖️ Aybdor — ${esc(s.name)}!</button>` : ''}
      <button class="ghost-btn" data-close>Yopish</button>`,
    (sh) => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-cross]').onclick = () => {
        run.crossed = out ? run.crossed.filter((x) => x !== i) : [...run.crossed, i];
        save();
        haptic('soft');
        closeSheet();
        render();
      };
      const blame = sh.querySelector('[data-blame]');
      if (blame) blame.onclick = () => accuse(i);
    },
  );
}

// ------------------------------------------------------------------ jumboq

function puzzleScreen(el) {
  const c = caseOf(ui.key);
  const run = runOf(ui.key);
  const st = c.steps[ui.step];
  const p = st.puzzle;
  const used = run.hints[ui.step] || 0;
  const solved = run.solved.includes(ui.step);
  el.innerHTML = `
    ${topbar(c.title, PUZZLES[st.type].name)}
    <section class="puzzle">
      <div class="tools">
        <span class="mistakes">${run.mistakes ? `Xatolar: ${run.mistakes}` : 'Xato yo\'q'}</span>
        ${solved || used >= p.hints.length ? '' : `<button class="hint-btn" data-hint>💡 Maslahat · ${hintCost(used)}</button>`}
      </div>
      ${used ? `<ul class="hints">${p.hints.slice(0, used).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      <p class="intro">${p.intro}</p>
      <div data-body></div>
      <div class="feedback" data-fb></div>
    </section>`;
  const body = el.querySelector('[data-body]');
  const fb = el.querySelector('[data-fb]');
  const submit = (input) => {
    if (solved) return;
    if (SOLVERS[st.type].check(p, input)) return solve(c, run, ui.step);
    run.mistakes++;
    save();
    notify('error');
    fb.className = 'feedback bad';
    fb.textContent = wrongText();
    body.classList.remove('shake');
    void body.offsetWidth;
    body.classList.add('shake');
    el.querySelector('.mistakes').textContent = `Xatolar: ${run.mistakes}`;
  };
  UI[st.type](body, p, submit, solved);
  const hb = el.querySelector('[data-hint]');
  if (hb)
    hb.onclick = () => {
      const cost = hintCost(used);
      if (S.coins < cost) return toast(`Maslahat uchun ${cost} tanga kerak`);
      S.coins -= cost;
      run.hints[ui.step] = used + 1;
      save();
      haptic();
      render();
    };
}

const hintCost = (used) => 5 * (used + 1);
const WRONG = ["Yo'q, bu emas. Dalillarga yana bir qarang.", 'Hmm, mos kelmayapti. Qayta urinib ko\'ring.', "Detektiv shoshilmaydi. Yana tekshirib ko'ring.", "Bu yo'l olib bormadi. Boshqasini sinang."];
const wrongText = () => WRONG[Math.floor(Math.random() * WRONG.length)];

function solve(c, run, i) {
  notify('success');
  run.solved = [...new Set([...run.solved, i])];
  save();
  const st = c.steps[i];
  const p = st.puzzle;
  let who = '';
  if (st.type === 'witness') who = p.answer.map((j) => p.names[j]).join(' va ');
  if (st.type === 'grid') who = p.names[p.witness];
  if (st.type === 'scene') who = p.witness.replace(/^Qorovul /, 'Qorovul ');
  const text = st.type === 'grid' ? REVEAL.grid(st.clueText, who, p.places[p.crime]) : REVEAL[st.type](st.clueText, who);
  const left = c.steps.length - run.solved.length;
  openSheet(
    `<h2>Dalil topildi!</h2><p>${esc(text)}</p>
     <p style="font-family:var(--type);color:var(--red);font-size:20px;margin:14px 0">📌 ${esc(st.clueText)}</p>
     <p>${left ? `Yana ${left} ta dalil qoldi.` : "Barcha dalillar qo'lingizda. Endi aybdorni ko'rsating!"}</p>
     <button class="big-btn dark" data-ok>${left ? 'Ish papkasiga qaytish' : '⚖️ Aybdorni ko\'rsatish'}</button>`,
    (sh) =>
      (sh.querySelector('[data-ok]').onclick = () => {
        closeSheet();
        go({ screen: left ? 'case' : 'accuse', key: ui.key });
      }),
  );
}

// Har bir jumboq turi uchun o'yin maydoni.
const UI = {
  cipher(body, p, submit) {
    let key = 0;
    let flipped = false;
    let pick = null;
    const draw = () => {
      let text = p.text;
      if (p.kind === 'shift' || p.kind === 'flip') {
        text = shiftText(text, -key);
        if (flipped) text = reverseWords(text);
      } else if (p.kind === 'reverse' && flipped) text = reverseWords(text);
      const words =
        p.kind === 'number'
          ? p.words.map((w) => `<div class="word num">${w.map((x) => `<span>${x}</span>`).join('')}</div>`).join('')
          : text.split(' ').map((w) => `<div class="word">${[...w].map((ch) => `<span>${esc(ch)}</span>`).join('')}</div>`).join('');
      const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      body.innerHTML = `
        <div class="cipher-text" aria-label="Shifrlangan xat">${words}</div>
        ${
          p.kind === 'shift' || p.kind === 'flip'
            ? `<div class="wheel"><button data-k="-1" aria-label="Kalitni kamaytirish">◀</button><div class="key"><b>${key}</b><small>kalit</small></div><button data-k="1" aria-label="Kalitni oshirish">▶</button></div>
               <div class="strip" aria-hidden="true">${[...abc.slice(0, 13)].map((ch) => `<div>${shiftText(ch, key)}<span>${ch}</span></div>`).join('')}</div>`
            : ''
        }
        ${p.kind === 'flip' || p.kind === 'reverse' ? `<button class="toggle" data-flip aria-pressed="${flipped}">🪞 So'zlarni ag'darish</button>` : ''}
        ${p.kind === 'number' ? `<div class="abc" aria-label="Alifbo jadvali">${[...abc].map((ch, i) => `<div>${ch}<small>${i + 1}</small></div>`).join('')}</div>` : ''}
        <div class="q">Xatda nima deyilgan?</div>
        <div class="choices">${p.options.map((o, i) => `<button class="choice" data-o="${i}" aria-pressed="${pick === i}">${esc(o)}</button>`).join('')}</div>
        <button class="big-btn dark" data-check ${pick === null ? 'disabled' : ''}>Tekshirish</button>`;
      body.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => ((key = (key + Number(b.dataset.k) + 26) % 26), haptic('soft'), draw())));
      const f = body.querySelector('[data-flip]');
      if (f) f.onclick = () => ((flipped = !flipped), haptic('soft'), draw());
      body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => ((pick = Number(b.dataset.o)), draw())));
      body.querySelector('[data-check]').onclick = () => submit(pick);
    };
    draw();
  },

  witness(body, p, submit) {
    let sel = [];
    const colors = ['#2F5DA8', '#C2273A', '#2E8B57', '#B7791F', '#6B4C9A'];
    const draw = () => {
      body.innerHTML = `
        <div class="witnesses">${p.names
          .map(
            (n, i) =>
              `<button class="witness" data-w="${i}" aria-pressed="${sel.includes(i)}"><span class="ava" style="background:${colors[i % 5]}">${esc(n[0])}</span><span><b>${esc(n)}</b><q>${esc(p.statements[i])}</q></span></button>`,
          )
          .join('')}</div>
        <button class="big-btn dark" data-check ${sel.length === p.t ? '' : 'disabled'}>${p.t === 1 ? "Shu odam rost gapiryapti" : 'Shu ikkisi rost gapiryapti'}</button>`;
      body.querySelectorAll('[data-w]').forEach(
        (b) =>
          (b.onclick = () => {
            const i = Number(b.dataset.w);
            haptic('soft');
            if (sel.includes(i)) sel = sel.filter((x) => x !== i);
            else sel = p.t === 1 ? [i] : [...sel, i].slice(-p.t);
            draw();
          }),
      );
      body.querySelector('[data-check]').onclick = () => submit(sel);
    };
    draw();
  },

  grid(body, p, submit) {
    const n = p.names.length;
    const m = Array.from({ length: n }, () => Array(n).fill(0)); // 0 bo'sh, 1 ✗, 2 ✓
    const used = new Set();
    const draw = () => {
      body.innerHTML = `
        <ul class="notes">${p.clues.map((t, i) => `<li><button class="${used.has(i) ? 'used' : ''}" data-c="${i}">${esc(t)}</button></li>`).join('')}</ul>
        <div class="grid-wrap"><table class="lgrid" role="grid">
          <tr><th></th>${p.places.map((pl) => `<th class="col"><span>${esc(capital(pl))}</span></th>`).join('')}</tr>
          ${p.names
            .map(
              (nm, r) =>
                `<tr><th class="row">${esc(nm)}</th>${p.places
                  .map((pl, c) => `<td><button class="cell ${['', 'x', 'v'][m[r][c]]}" data-r="${r}" data-col="${c}" aria-label="${esc(nm)} — ${esc(pl)}">${['', '✗', '✓'][m[r][c]]}</button></td>`)
                  .join('')}</tr>`,
            )
            .join('')}
        </table></div>
        <p class="intro" style="font-size:13.5px;margin:8px 0 0">Katakni bosing: bir marta — ✗, ikki marta — ✓. Ishlatilgan dalilni bosib, o'chirib qo'yishingiz mumkin.</p>
        <button class="big-btn dark" data-check>Tekshirish</button>`;
      body.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => (used.has(+b.dataset.c) ? used.delete(+b.dataset.c) : used.add(+b.dataset.c), draw())));
      body.querySelectorAll('[data-r]').forEach(
        (b) =>
          (b.onclick = () => {
            const r = +b.dataset.r;
            const c = +b.dataset.col;
            m[r][c] = (m[r][c] + 1) % 3;
            haptic('soft');
            draw();
          }),
      );
      body.querySelector('[data-check]').onclick = () => {
        const answer = m.map((row) => row.indexOf(2));
        const full = m.every((row) => row.filter((x) => x === 2).length === 1) && new Set(answer).size === n;
        if (!full) return toast("Har bir qatorda va ustunda bittadan ✓ bo'lsin");
        submit(answer);
      };
    };
    draw();
  },

  timeline(body, p, submit) {
    let seq = [];
    const used = new Set();
    const draw = () => {
      body.innerHTML = `
        <ul class="notes">${p.clues.map((t, i) => `<li><button class="${used.has(i) ? 'used' : ''}" data-c="${i}">${esc(t)}</button></li>`).join('')}</ul>
        <ol class="slots">${p.events.map((_, i) => `<li><button class="slot${seq[i] !== undefined ? ' filled' : ''}" data-slot="${i}">${seq[i] !== undefined ? esc(p.events[seq[i]]) : 'bo\'sh'}</button></li>`).join('')}</ol>
        <div class="pool">${p.shown.filter((e) => !seq.includes(e)).map((e) => `<button class="event" data-e="${e}">${esc(p.events[e])}</button>`).join('')}</div>
        <button class="big-btn dark" data-check ${seq.length === p.events.length ? '' : 'disabled'}>Tekshirish</button>`;
      body.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => (used.has(+b.dataset.c) ? used.delete(+b.dataset.c) : used.add(+b.dataset.c), draw())));
      body.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => ((seq = [...seq, +b.dataset.e]), haptic('soft'), draw())));
      body.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => ((seq = seq.slice(0, +b.dataset.slot)), draw())));
      body.querySelector('[data-check]').onclick = () => submit(seq);
    };
    draw();
  },

  scene(body, p, submit) {
    let pick = null;
    const draw = () => {
      body.innerHTML = `
        ${room(p.scene)}
        <div class="q">${esc(p.witness)}ning gaplari:</div>
        <div class="claims">${p.claims.map((t, i) => `<button class="choice" data-o="${i}" aria-pressed="${pick === i}">«${esc(t)}»</button>`).join('')}</div>
        <button class="big-btn dark" data-check ${pick === null ? 'disabled' : ''}>Bu gap yolg'on!</button>`;
      body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => ((pick = +b.dataset.o), haptic('soft'), draw())));
      body.querySelector('[data-check]').onclick = () => submit(pick);
    };
    draw();
  },

  map(body, p, submit) {
    let pick = null;
    const at = (r, c) => p.marks.find((x) => x.r === r && x.c === c);
    const draw = () => {
      body.innerHTML = `
        <ol class="route">${p.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="compass">⬆ shimol</div>
        <div class="city" style="grid-template-columns:repeat(${p.size},1fr)">
          ${Array.from({ length: p.size * p.size }, (_, i) => {
            const r = Math.floor(i / p.size);
            const c = i % p.size;
            const mk = at(r, c);
            const isStart = r === p.start.r && c === p.start.c;
            return `<button class="block${isStart ? ' start' : ''}${pick && pick[0] === r && pick[1] === c ? ' pick' : ''}" data-r="${r}" data-c="${c}" aria-label="${r + 1}-qator, ${c + 1}-ustun${mk ? `, ${mk.name}` : ''}">${mk ? `${mk.icon}<small>${esc(mk.name)}</small>` : ''}</button>`;
          }).join('')}
        </div>
        <button class="big-btn dark" data-check ${pick ? '' : 'disabled'}>Qochoq shu yerda!</button>`;
      body.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => ((pick = [+b.dataset.r, +b.dataset.c]), haptic('soft'), draw())));
      body.querySelector('[data-check]').onclick = () => submit(pick);
    };
    draw();
  },
};

// ------------------------------------------------------------------ ayblash va natija

function accuseScreen(el) {
  const c = caseOf(ui.key);
  const run = runOf(ui.key);
  el.innerHTML = `
    ${topbar(c.title, 'Aybdorni toping')}
    <section class="puzzle">
      <p class="intro">Barcha dalillar qo'lingizda. Ularga mos kelmaydiganlarni ro'yxatdan chiqaring — bittasi qoladi. Gumonlanuvchini bosib, uni ayblang.</p>
      <ul class="clues-pinned">${c.steps.map((s) => `<li>${esc(s.clueText)}</li>`).join('')}</ul>
      <div class="board">${c.suspects.map((s, i) => polaroid(s, i, run.crossed.includes(i))).join('')}</div>
      <div class="feedback" data-fb>${run.wrong ? `Noto'g'ri ayblovlar: ${run.wrong}` : ''}</div>
    </section>`;
  el.querySelectorAll('[data-suspect]').forEach((b) => (b.onclick = () => suspectSheet(c, Number(b.dataset.suspect), true)));
}

function accuse(i) {
  const c = caseOf(ui.key);
  const run = runOf(ui.key);
  closeSheet();
  if (i !== c.culprit) {
    run.wrong++;
    run.crossed = [...new Set([...run.crossed, i])];
    save();
    notify('error');
    toast(`${c.suspects[i].name} aybsiz ekan. Dalillarni yana bir solishtiring.`);
    return render();
  }
  finish(ui.key);
}

function finish(key) {
  const c = caseOf(key);
  const run = runOf(key);
  const hints = Object.values(run.hints).reduce((a, b) => a + b, 0);
  const score = run.mistakes + hints + run.wrong * 2;
  const st = score <= 1 ? 3 : score <= 4 ? 2 : 1;
  const k = c.steps.length;
  const before = rankOf(S.xp);
  const first = !S.cases[key];
  let xp = 20 * c.d * k + 30 * st;
  let coins = 5 * k + 5 * st;
  const daily = key.startsWith('daily-');
  if (daily) {
    const y = new Date(Date.now() - 864e5);
    const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    S.streak = { last: today(), days: S.streak.last === yesterday ? S.streak.days + 1 : 1 };
    coins += 10 + 5 * Math.min(S.streak.days - 1, 6);
  }
  if (campaignIndex(key) >= 0 && !first) {
    xp = Math.round(xp * 0.3);
    coins = 0;
  }
  S.xp += xp;
  S.coins += coins;
  run.done = true;
  run.result = { stars: st, xp, coins, rankUp: rankOf(S.xp).index > before.index ? rankOf(S.xp).name : null };
  if (campaignIndex(key) >= 0) S.cases[key] = { stars: Math.max(st, S.cases[key]?.stars || 0) };
  save();
  notify('success');
  showResult(key, run.result);
}

function showResult(key, r) {
  const c = caseOf(key);
  const s = c.suspects[c.culprit];
  const boss = c.boss;
  openSheet(
    `<div class="result">
      <div class="verdict">ISH YOPILDI</div>
      <div class="big-stars">${stars(r.stars)}</div>
      <div class="suspect-big" style="text-align:left"><div class="polaroid">${portrait(s)}<b>${esc(s.name)}</b><small>${esc(s.job)}</small></div>
        <p>${esc(s.name)} aybini tan oldi. ${esc(capital(c.item))} egasiga qaytarildi.${boss ? ' Lekin u faqat yordamchi ekan… Soya hali ham shaharda.' : ''}</p></div>
      <div class="gain"><span>⭐ +${r.xp} tajriba</span><span>🪙 +${r.coins}</span></div>
      ${r.rankUp ? `<div class="rankup">Yangi unvon!<b>${esc(r.rankUp)}</b></div>` : ''}
      ${boss ? '<p><b>Keyingi tuman — «Yer osti yo\'llari» — tez orada ochiladi.</b></p>' : ''}
      <button class="big-btn dark" data-home>Agentlikka qaytish</button>
    </div>`,
    (sh) =>
      (sh.querySelector('[data-home]').onclick = () => {
        closeSheet();
        go({ screen: 'home' });
      }),
  );
}

// ------------------------------------------------------------------ ishga tushirish

if (tg) {
  tg.ready();
  tg.expand();
  try {
    tg.setHeaderColor?.('#142028');
    tg.setBackgroundColor?.('#142028');
    tg.setBottomBarColor?.('#142028');
    tg.BackButton?.onClick(() => (!$('sheet').hidden ? closeSheet() : back()));
  } catch {
    /* eski Telegram */
  }
}
$('splash').querySelector('.splash-lens').innerHTML = LENS;

(async () => {
  const started = Date.now();
  const loaded = await load();
  if (loaded?.v === 1) S = { ...fresh(), ...loaded };
  render();
  setTimeout(() => $('splash').classList.add('gone'), Math.max(0, 1100 - (Date.now() - started)));
  if (!S.seenIntro) {
    S.seenIntro = true;
    save();
    setTimeout(
      () =>
        openSheet(
          `<h2>Xush kelibsiz, stajyor!</h2>
           <p>Men — Inspektor Zufar, «Izquvar» agentligi boshlig'iman. Eski shaharda g'alati ishlar ko'payib ketdi.</p>
           <p>Har bir ishda bir nechta <b>gumonlanuvchi</b> bor. Jumboqlarni yechib <b>dalil</b> to'playsiz: «Aybdor ko'zoynak taqadi» kabi. Dalillar yig'ilgach — kim aybdor ekanini ko'rsatasiz.</p>
           <p>Xato qilsangiz yoki maslahat olsangiz, yulduzlar kamayadi. Tangalarga maslahat sotib olasiz.</p>
           <button class="big-btn" data-go>Birinchi ishni boshlash</button>`,
          (sh) =>
            (sh.querySelector('[data-go]').onclick = () => {
              closeSheet();
              openCase(DISTRICT_1.cases[0].id);
            }),
        ),
      1300,
    );
  }
})();

// Testlar uchun (brauzerda konsoldan ham ishlatsa bo'ladi).
window.__izquvar = { get state() {
  return S;
}, caseOf, RANKS, PLACE_IN, describe };
