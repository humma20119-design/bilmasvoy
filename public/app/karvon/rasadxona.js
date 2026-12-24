// «Ulug'bek rasadxonasi» — uchinchi bob. Nur ko'rinmaydi: oynalarni xayolda hisoblab qo'yasiz,
// keyin «Nurni yoqish» (har darajada 3 marta). Tungi Samarqand, sekstant, yulduzli osmon. (SVU)
import { OPTICS_LEVELS } from './optics-levels.js';
import { board, trace, solved, COLORS } from './optics.js';
import { shell, fx } from './common.js';

const CELL = 40;
const SHOTS = 3;
const NAMES = {
  'rs-oyna': ['Birinchi yulduz', 'Ikki oyna', "Mo'ljal", 'Rasadxona yo\'lagi', 'Sekstant tagida', 'Zuhra nuri', 'Ustozning sinovi'],
  'rs-prizma': ['Ikkiga bo\'lingan nur', 'Uyqudagi boyo\'g\'li', 'Uch kristall', 'Shoxobchalar', 'Ikki prizma', 'Yulduzlar xaritasi', 'Prizmalar zali'],
  'rs-rang': ['Qizil shisha', "Ko'k osmon", 'Rangli kristallar', 'Ikki rang', 'Kamalak', 'Rangli labirint', 'Mirzo kutubxonasi'],
  'rs-eshik': ['Kalit-kristall', 'Yashirin xona', "Qo'riqchi eshik", 'Ikki qulf', 'Sirli yo\'lak', 'Qulflar zanjiri', 'Xazina xonasi'],
  'rs-usta': ['Ikki manba', 'Qizil va oq', 'Egizak nurlar', 'Uchrashuv', "Ko'k va qizil", 'Ustozning kitobi', "Ulug'bek jadvali"],
};
const STORIES = {
  'rs-oyna': "Oynalar nurni buradi. Nur yo'lini xayolda kuzating — keyin yoqing.",
  'rs-prizma': "Prizma nurni ikkiga bo'ladi: biri o'tadi, biri buriladi. Boyo'g'lini uyg'otmang!",
  'rs-rang': "Rangli shisha oq nurni bo'yaydi, boshqa rangni esa o'tkazmaydi. Kristall o'z rangini kutadi.",
  'rs-eshik': "Raqamli kristall yonsa, o'sha raqamli eshik ochiladi va nur narigi xonaga o'tadi.",
  'rs-usta': "Bir nechta manba, hamma qoidalar birga. Ustoz Ulug'bekning eng qiyin sinovlari.",
};

/** Bo'limlar (Ipak yo'li shaharlari bilan bir qatorda keladi). */
export const SECTIONS = [
  { id: 'rs-oyna', name: 'Rasadxona: oynalar', puzzle: 'Oynalar bilan nur yo\'li' },
  { id: 'rs-prizma', name: 'Rasadxona: prizmalar', puzzle: "Prizmalar va boyo'g'lilar" },
  { id: 'rs-rang', name: 'Rasadxona: ranglar', puzzle: 'Rangli shishalar' },
  { id: 'rs-eshik', name: 'Rasadxona: eshiklar', puzzle: 'Kalit-kristallar va eshiklar' },
  { id: 'rs-usta', name: "Ustoz Ulug'bek", puzzle: 'Hamma qoidalar birga' },
].map((s, i) => ({
  ...s,
  intro: STORIES[s.id],
  levels: OPTICS_LEVELS.filter((l) => l.sec === i).map((l, j) => ({ ...l, title: NAMES[s.id][j], story: STORIES[s.id] })),
}));
export const LEVELS = SECTIONS.flatMap((s) => s.levels);

const COLOR_HEX = { w: '#FFF3C4', r: '#FF5A4E', b: '#4FB4FF' };
const COL = 'ABCDEFGH';
const cellName = (x, y) => `${COL[x]}${y + 1}`;
const pieceName = (p) => (p.t === 'm' ? `oyna «${p.o}»` : p.t === 'p' ? `prizma «${p.o}»` : `${COLORS[p.c]} shisha`);

// ------------------------------------------------------------------ chizmalar (katak = 40)
const DEFS = `<defs>
  <radialGradient id="rs-stone" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#3B4660"/><stop offset="1" stop-color="#252C40"/></radialGradient>
  <linearGradient id="rs-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#C9D4E2"/><stop offset=".55" stop-color="#8E9BB0"/><stop offset="1" stop-color="#E8EEF6"/></linearGradient>
  <linearGradient id="rs-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6D98A"/><stop offset=".5" stop-color="#B8862E"/><stop offset="1" stop-color="#6E4A14"/></linearGradient>
  <linearGradient id="rs-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9FBFF" stop-opacity=".95"/><stop offset=".5" stop-color="#9FD8F0" stop-opacity=".6"/><stop offset="1" stop-color="#5B9BC4" stop-opacity=".8"/></linearGradient>
  <linearGradient id="rs-brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C08A5A"/><stop offset="1" stop-color="#7A4E2E"/></linearGradient>
  <linearGradient id="rs-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3418"/><stop offset=".5" stop-color="#8A5A30"/><stop offset="1" stop-color="#5A3418"/></linearGradient>
  ${['w', 'r', 'b']
    .map(
      (c) => `<radialGradient id="rs-gem-${c}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${COLOR_HEX[c]}"/><stop offset="1" stop-color="${c === 'w' ? '#B89A4A' : c === 'r' ? '#8A1410' : '#14448A'}"/></radialGradient>`,
    )
    .join('')}
  <filter id="rs-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="rs-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
</defs>`;

const at = (x, y, inner, cls = '') => `<g class="${cls}" transform="translate(${x * CELL} ${y * CELL})">${inner}</g>`;
const ROT = { R: 0, D: 90, L: 180, U: 270 };

const art = {
  tile: (x, y) => at(x, y, `<rect x="1" y="1" width="38" height="38" rx="5" fill="url(#rs-stone)"/><path d="M4 36 L36 36 M36 4 L36 36" stroke="#000" stroke-opacity=".25"/><path d="M4 4 L36 4" stroke="#fff" stroke-opacity=".06"/>`),
  wall: (x, y) =>
    at(
      x,
      y,
      `<rect x="2" y="2" width="36" height="36" rx="3" fill="url(#rs-brick)"/>
       <path d="M2 14 H38 M2 26 H38 M14 2 V14 M26 14 V26 M14 26 V38" stroke="#4E2E18" stroke-width="1.4" opacity=".7"/>
       <rect x="2" y="2" width="36" height="5" fill="#fff" opacity=".12"/>`,
    ),
  src: (x, y, d, c) =>
    at(
      x,
      y,
      `<g transform="rotate(${ROT[d]} 20 20)">
        <circle cx="20" cy="20" r="15" fill="#1A2034" stroke="url(#rs-brass)" stroke-width="3"/>
        <rect x="14" y="14" width="20" height="12" rx="3" fill="url(#rs-brass)"/>
        <circle cx="34" cy="20" r="5" fill="${COLOR_HEX[c]}" filter="url(#rs-glow)"/>
        <path d="M8 20 l6 -5 v10Z" fill="#F6D98A"/>
      </g>`,
      'rs-src',
    ),
  tgt: (x, y, c, i, keyNo) =>
    at(
      x,
      y,
      `<circle cx="20" cy="20" r="16" fill="#151A2A" stroke="url(#rs-brass)" stroke-width="2.4"/>
       <path d="M20 8 L29 18 L20 32 L11 18Z" fill="url(#rs-gem-${c})" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>
       <path d="M11 18 H29 M20 8 L16 18 L20 32 L24 18Z" stroke="#fff" stroke-opacity=".35" fill="none" stroke-width=".7"/>
       ${keyNo ? `<g transform="translate(28 28)"><circle r="7.5" fill="#F6D98A" stroke="#6E4A14"/><text y="3.6" text-anchor="middle" class="rs-no">${keyNo}</text></g>` : ''}`,
      `rs-tgt rs-tgt-${i}`,
    ),
  owl: (x, y) =>
    at(
      x,
      y,
      `<ellipse cx="20" cy="24" rx="12" ry="13" fill="#7A5A3A"/><ellipse cx="20" cy="27" rx="7" ry="8" fill="#C9A77A"/>
       <path d="M10 14 L13 7 L17 13 Z M30 14 L27 7 L23 13Z" fill="#7A5A3A"/>
       <g class="rs-owl-eyes"><circle cx="15" cy="19" r="4.6" fill="#F6E7B8"/><circle cx="25" cy="19" r="4.6" fill="#F6E7B8"/>
       <path class="rs-lid" d="M10.4 19 a4.6 4.6 0 0 1 9.2 0Z M20.4 19 a4.6 4.6 0 0 1 9.2 0Z" fill="#5E4226"/>
       <circle class="rs-pupil" cx="15" cy="20" r="2" fill="#1a120c"/><circle class="rs-pupil" cx="25" cy="20" r="2" fill="#1a120c"/></g>
       <path d="M18.5 23 l1.5 3 l1.5 -3Z" fill="#E8A040"/>`,
      'rs-owl',
    ),
  door: (x, y, i, no) =>
    at(
      x,
      y,
      `<rect x="4" y="2" width="32" height="36" rx="12" fill="url(#rs-wood)" stroke="#3A2210" stroke-width="1.5"/>
       <path d="M20 4 V38 M8 14 H32 M8 26 H32" stroke="#3A2210" stroke-width="1.2" opacity=".7"/>
       <circle cx="20" cy="20" r="7" fill="url(#rs-brass)" stroke="#3A2210" stroke-width=".8"/><text x="20" y="23.6" text-anchor="middle" class="rs-no">${no}</text>`,
      `rs-door rs-door-${i}`,
    ),
  piece: (p, fixed) => {
    if (p.t === 'f')
      return `<rect x="9" y="5" width="22" height="30" rx="3" fill="${COLOR_HEX[p.c]}" opacity=".72" stroke="url(#rs-brass)" stroke-width="2.4"/>
        <path d="M13 9 L19 9 L13 22Z" fill="#fff" opacity=".45"/>`;
    const rot = p.o === '/' ? -45 : 45;
    const body =
      p.t === 'm'
        ? `<rect x="3" y="16" width="34" height="8" rx="3" fill="url(#rs-silver)" stroke="${fixed ? '#4A5266' : 'url(#rs-brass)'}" stroke-width="1.8"/>
           <rect x="5" y="17.5" width="30" height="2" rx="1" fill="#fff" opacity=".8"/>`
        : `<rect x="3" y="15" width="34" height="10" rx="2" fill="url(#rs-glass)" stroke="url(#rs-brass)" stroke-width="1.6"/>
           <path d="M6 17 L34 17" stroke="#fff" stroke-opacity=".9" stroke-width="1"/><path d="M10 23 L30 23" stroke="#C25BFF" stroke-opacity=".5"/>`;
    return `${fixed ? '<circle cx="20" cy="20" r="6" fill="#4A5266"/><circle cx="20" cy="20" r="2" fill="#A8B2C6"/>' : '<circle cx="20" cy="20" r="5" fill="url(#rs-brass)"/>'}
      <g transform="rotate(${rot} 20 20)">${body}</g>`;
  },
};

const STARS = (() => {
  let s = 31;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 70 }, (_, i) => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * 120).toFixed(1)}" r="${(0.4 + r() * 1.3).toFixed(2)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}" class="${i % 5 ? '' : 'qq-twinkle'}"/>`).join('');
})();

/** Ulug'bek rasadxonasi siluetini o'z ichiga olgan tungi osmon (sahna yuqorisi). */
const SKY = `<svg class="rs-sky" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="rs-night" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#070B1E"/><stop offset="1" stop-color="#1B2550"/></linearGradient></defs>
  <rect width="400" height="120" fill="url(#rs-night)"/>${STARS}
  <path d="M60 30 q40 -18 80 -10 q40 8 80 -4" stroke="#9FB4FF" stroke-opacity=".25" fill="none"/>
  <g fill="#0F1430"><path d="M0 120 V96 Q60 86 120 94 L150 70 Q200 40 250 70 L280 94 Q340 86 400 96 V120Z"/>
  <path d="M168 120 V78 A32 32 0 0 1 232 78 V120Z" fill="#141A3C"/></g>
  <path d="M176 120 A28 28 0 0 1 224 120" stroke="#C9A14A" stroke-width="1.4" fill="none" opacity=".7"/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${180 + i * 5} ${120 - Math.sin(((i + 1) / 10) * Math.PI) * 24} l0 3" stroke="#C9A14A" stroke-width="1" opacity=".7"/>`).join('')}
</svg>`;

export function playOptics(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const sec = SECTIONS.find((s) => s.levels.includes(level));
  const b = board(level);
  const inv = { m: level.inv.m || 0, p: level.inv.p || 0, ...Object.fromEntries(Object.entries(level.inv.f || {}).map(([c, n]) => [`f:${c}`, n])) };
  const tools = Object.keys(inv).filter((k) => inv[k] > 0);
  let placed = [];
  let tool = tools[0];
  let shots = SHOTS;
  let busy = false;
  let wins = false;

  const W = level.w * CELL;
  const H = level.h * CELL;
  const ruleList = [
    { text: "Oyna nurni 90° ga buradi. Uni bosib burchagini almashtirasiz («/» ↔ «\\»), yana bossangiz — olib qo'yasiz.", short: 'Oyna nurni buradi' },
    ...(level.inv.p ? [{ text: "Prizma nurni ikkiga bo'ladi: bir qismi to'g'ri o'tadi, bir qismi oynadek buriladi.", short: "Prizma nurni ikkiga bo'ladi" }] : []),
    ...(level.inv.f || level.src.some((s) => s.c !== 'w') ? [{ text: "Rangli shisha oq nurni o'z rangiga bo'yaydi, boshqa rangdagi nurni esa o'tkazmaydi. Kristall faqat o'z rangidagi nurdan yonadi.", short: "Kristall o'z rangida yonadi" }] : []),
    ...(level.owls?.length ? [{ text: "Boyo'g'liga nur tegsa, u uyg'onib, hammasini buzadi.", short: "Boyo'g'liga nur tegmasin" }] : []),
    ...(level.doors?.length ? [{ text: "Raqamli kristall yonsa, o'sha raqamli eshik ochiladi va nur eshikdan o'tadi.", short: 'Raqamli kristall shu raqamli eshikni ochadi' }] : []),
  ];

  const ui = shell(el, ctx, {
    city: sec.name,
    index: sec.levels.indexOf(level),
    total: sec.levels.length,
    level,
    best: 1,
    unit: 'yoqish',
    stepLabel: 'Nur',
    goal: level.tgt.length > 1 ? `Hamma ${level.tgt.length} ta kristallni yoqing` : 'Kristallni yoqing',
    notes: [`Nur ko'rinmaydi — «Nurni yoqish» faqat ${SHOTS} marta`, `Zaxirada: ${zaxira()}`],
    rules: ruleList,
    howto: `Pastdan narsani tanlang va katakni bosing. Nur yo'lini xayolda kuzatib chiqing, keyin «Nurni yoqish»ni bosing. ${SHOTS} marta yoqib ham yecha olmasangiz, daraja boshidan boshlanadi.`,
    ratio: (H + 28 + 70) / (W + 28),
    k: 1,
    sceneClass: 'rs',
    winTitle: 'Kristallar yondi!',
    skill: "nur yo'lini xayolda kuzatish, bir necha qadam oldinni hisoblash",
    sceneHtml: `${SKY}<svg class="rs-board" viewBox="-14 -14 ${W + 28} ${H + 28}" data-board>${DEFS}<g data-static></g><g data-pieces></g><g data-beams></g><g data-hot></g></svg>`,
    dockExtra: `<div class="rs-dockrow"><div class="rs-shots" data-shots></div><div class="rs-tray" data-tray></div></div>`,
    action: { label: 'Nurni yoqish', run: fire },
    record: () => ({ place: placed.map((p) => ({ ...p })) }),
    hint,
    reset,
    solution: () => [...level.sol].map((p) => `${cellName(p.x, p.y)} katakka — ${pieceName(p)}`),
  });

  function zaxira() {
    const parts = [];
    if (level.inv.m) parts.push(`${level.inv.m} oyna`);
    if (level.inv.p) parts.push(`${level.inv.p} prizma`);
    Object.entries(level.inv.f || {}).forEach(([c, n]) => parts.push(`${n} ${COLORS[c]} shisha`));
    return parts.join(', ');
  }

  ui.scene.style.setProperty('--sky', `${((70 / (H + 98)) * 100).toFixed(2)}%`);
  const svg = el.querySelector('[data-board]');
  const gStatic = svg.querySelector('[data-static]');
  const gPieces = svg.querySelector('[data-pieces]');
  const gBeams = svg.querySelector('[data-beams]');
  const gHot = svg.querySelector('[data-hot]');
  const tray = el.querySelector('[data-tray]');
  const shotsEl = el.querySelector('[data-shots]');

  // Doimiy qism: kataklar, devorlar, manbalar, kristallar, eshiklar, boyo'g'lilar, mahkam oynalar, koordinatalar
  let html = '';
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) html += art.tile(x, y);
  level.walls.forEach(([x, y]) => (html += art.wall(x, y)));
  level.owls.forEach(([x, y]) => (html += art.owl(x, y)));
  (level.doors || []).forEach((d, i) => (html += art.door(d.x, d.y, i, i + 1)));
  const keyNo = (i) => (level.doors || []).findIndex((d) => d.key === i) + 1;
  level.tgt.forEach((t, i) => (html += art.tgt(t.x, t.y, t.c, i, keyNo(i))));
  level.src.forEach((s) => (html += art.src(s.x, s.y, s.d, s.c)));
  (level.fixed || []).forEach((p) => (html += at(p.x, p.y, art.piece(p, true), 'rs-fixed')));
  for (let x = 0; x < level.w; x++) html += `<text class="rs-coord" x="${x * CELL + 20}" y="-4" text-anchor="middle">${COL[x]}</text>`;
  for (let y = 0; y < level.h; y++) html += `<text class="rs-coord" x="-7" y="${y * CELL + 24}" text-anchor="middle">${y + 1}</text>`;
  gStatic.innerHTML = html;

  // Bosiladigan kataklar (faqat bo'shlari)
  let hot = '';
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) if (!b.cells.has(`${x},${y}`)) hot += `<rect class="rs-hot" data-x="${x}" data-y="${y}" x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}" fill="transparent"/>`;
  gHot.innerHTML = hot;
  gHot.querySelectorAll('.rs-hot').forEach((r) => (r.onclick = () => tap(Number(r.dataset.x), Number(r.dataset.y))));

  const left = (k) => inv[k] - placed.filter((p) => (p.t === 'f' ? `f:${p.c}` : p.t) === k).length;
  function drawTray() {
    tray.innerHTML = tools
      .map((k) => {
        const p = k.startsWith('f') ? { t: 'f', c: k.slice(2) } : { t: k, o: '/' };
        const label = k === 'm' ? 'Oyna' : k === 'p' ? 'Prizma' : `${COLORS[k.slice(2)][0].toUpperCase()}${COLORS[k.slice(2)].slice(1)} shisha`;
        return `<button class="rs-tool${tool === k ? ' on' : ''}${left(k) ? '' : ' empty'}" data-tool="${k}" aria-label="${label}">
          <svg viewBox="0 0 40 40">${art.piece(p)}</svg><b>${left(k)}</b><small>${label}</small></button>`;
      })
      .join('');
    tray.querySelectorAll('[data-tool]').forEach((t) => (t.onclick = () => ((tool = t.dataset.tool), ctx.haptic('soft'), drawTray())));
  }
  function drawPieces() {
    gPieces.innerHTML = placed.map((p) => at(p.x, p.y, art.piece(p), 'rs-placed')).join('');
  }
  function drawShots() {
    shotsEl.innerHTML = `${Array.from({ length: SHOTS }, (_, i) => `<i class="${i < shots ? 'on' : ''}"></i>`).join('')}<span>nur: ${shots}/${SHOTS}</span>`;
  }

  function tap(x, y) {
    if (busy || ui.over()) return;
    const i = placed.findIndex((p) => p.x === x && p.y === y);
    if (i >= 0) {
      const p = placed[i];
      if (p.t !== 'f' && p.o === '/') p.o = '\\';
      else placed.splice(i, 1);
      ctx.sfx('tap');
    } else {
      if (!tool) return ctx.toast('Pastdan narsani tanlang');
      if (left(tool) <= 0) return ctx.toast("Bu narsa tugadi — boshqasini tanlang yoki birini olib qo'ying");
      placed.push(tool.startsWith('f') ? { x, y, t: 'f', c: tool.slice(2) } : { x, y, t: tool, o: '/' });
      ctx.sfx('page');
      ctx.haptic('soft');
      if (left(tool) <= 0) tool = tools.find((k) => left(k) > 0) || tool;
    }
    clearBeams();
    drawPieces();
    drawTray();
  }

  function clearBeams() {
    gBeams.innerHTML = '';
    svg.querySelectorAll('.lit, .wrong, .awake, .open').forEach((n) => n.classList.remove('lit', 'wrong', 'awake', 'open'));
  }

  function drawBeams(r) {
    const C = (v) => v * CELL + CELL / 2;
    gBeams.innerHTML = r.segs
      .map((s, i) => {
        const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * CELL;
        return `<g class="rs-beam" style="--len:${len.toFixed(1)};--dl:${(i * 0.18).toFixed(2)}s">
          <line x1="${C(s.x1)}" y1="${C(s.y1)}" x2="${C(s.x2)}" y2="${C(s.y2)}" stroke="${COLOR_HEX[s.c]}" stroke-width="7" opacity=".35" filter="url(#rs-soft)"/>
          <line x1="${C(s.x1)}" y1="${C(s.y1)}" x2="${C(s.x2)}" y2="${C(s.y2)}" stroke="${COLOR_HEX[s.c]}" stroke-width="2.6" stroke-linecap="round"/></g>`;
      })
      .join('');
    const delay = Math.min(2400, r.segs.length * 180 + 500);
    setTimeout(() => {
      r.lit.forEach((i) => svg.querySelector(`.rs-tgt-${i}`)?.classList.add('lit'));
      r.wrong.forEach((i) => svg.querySelector(`.rs-tgt-${i}`)?.classList.add('wrong'));
      r.open.forEach((i) => svg.querySelector(`.rs-door-${i}`)?.classList.add('open'));
      if (r.owl) svg.querySelectorAll('.rs-owl').forEach((n) => n.classList.add('awake'));
    }, delay);
    return delay;
  }

  function fire() {
    if (busy || ui.over()) return;
    busy = true;
    shots--;
    ui.step();
    drawShots();
    ctx.sfx('clue');
    ctx.haptic('medium');
    const r = trace(level, placed, b);
    const ok = solved(level, placed, r);
    const delay = drawBeams(r);
    setTimeout(() => {
      if (ok) {
        wins = true;
        ui.tip('Hamma kristallar yondi!');
        return ui.win();
      }
      ctx.sfx('bad');
      const litN = r.lit.size;
      const msg = r.owl
        ? "Boyo'g'li uyg'onib ketdi!"
        : r.wrong.size
          ? "Kristallga boshqa rangdagi nur tegdi."
          : `${level.tgt.length} ta kristalldan ${litN} tasi yondi.`;
      if (shots <= 0) {
        busy = false;
        return ui.fail({ title: 'Nur tugadi', text: msg, advice: `Nur ${SHOTS} marta yoqildi. Endi har bir narsada nur qayerga burilishini qog'ozga chizib ko'ring.` }, null, restart);
      }
      ui.tip(`${msg} Nur yana ${shots} marta yoqiladi — yaxshilab o'ylang.`);
      fx.shake(svg, ctx);
      setTimeout(() => {
        if (!wins) clearBeams();
        busy = false;
      }, 1800);
    }, delay + 300);
  }

  function restart() {
    placed = [];
    shots = SHOTS;
    tool = tools[0];
    ui.over(false);
    clearBeams();
    drawPieces();
    drawTray();
    drawShots();
    ui.tip('Yana boshidan. Shoshilmang — avval nur yo\'lini xayolda kuzating.');
  }
  // «Qaytadan» tugmasi: narsalarni olib qo'yadi (nur sonini qaytarmaydi — aks holda xayolda hisoblash ma'nosi yo'qoladi)
  function reset() {
    if (busy) return;
    placed = [];
    clearBeams();
    drawPieces();
    drawTray();
    ui.tip("Narsalar olib qo'yildi.");
  }

  // Maslahat: 1 — nechta narsa to'g'ri joyda; 2 — bitta to'g'ri narsaning joyi va turi
  function hint(stage) {
    if (busy) return false;
    const same = (a, p) => a.x === p.x && a.y === p.y && a.t === p.t && (p.t === 'f' ? a.c === p.c : a.o === p.o);
    const right = placed.filter((p) => level.sol.some((s) => same(s, p))).length;
    if (stage === 1) {
      ui.tip(
        `Maslahat: yechimda ${level.sol.length} ta narsa bor. Siz qo'ygan ${placed.length} ta narsadan ${right} tasi kompyuter topgan yechimdagi joyida turibdi. Nurni manbadan boshlab, har bir burilishni birma-bir kuzating.`,
      );
      return true;
    }
    const target = level.sol.find((s) => !placed.some((p) => same(s, p))) || level.sol[0];
    svg.querySelectorAll('.rs-hint').forEach((n) => n.remove());
    gStatic.insertAdjacentHTML('beforeend', at(target.x, target.y, '<rect x="2" y="2" width="36" height="36" rx="6" fill="none" stroke="#F6D98A" stroke-width="3" stroke-dasharray="6 4"/>', 'rs-hint'));
    ui.tip(`Maslahat: ${cellName(target.x, target.y)} katakka ${target.t === 'm' ? 'oyna' : target.t === 'p' ? 'prizma' : `${COLORS[target.c]} shisha`} qo'yiladi. Burchagini o'zingiz toping.`);
    return true;
  }

  drawTray();
  drawPieces();
  drawShots();
  ui.tip("Nur yo'lini xayolda kuzating, keyin yoqing.");
}
