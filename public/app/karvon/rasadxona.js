// «Ulug'bek rasadxonasi» — uchinchi bob. Nur ko'rinmaydi: oynalarni xayolda hisoblab qo'yasiz,
// keyin «Nurni yoqish» (har darajada 3 marta). Tungi Samarqand, sekstant, yulduzli osmon. (SVU)
import { OPTICS_LEVELS } from './optics-levels.js';
import { board, trace, solved, COLORS } from './optics.js';
import { shell, fx } from './common.js';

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
const CORE_HEX = { w: '#FFFFFF', r: '#FF9A8C', b: '#A8DCFF' };
const COL = 'ABCDEFGH';
const cellName = (x, y) => `${COL[x]}${y + 1}`;
const pieceName = (p) => (p.t === 'm' ? `oyna «${p.o}»` : p.t === 'p' ? `prizma «${p.o}»` : `${COLORS[p.c]} shisha`);

// ------------------------------------------------------------------ realistik sahna (Blender'da chizilgan rasmlar)
// Kamera 35° qiyalikda: katak eni 40, chuqurligi 32.8. Buyum rasmi 48×64, pol markazi rasmda (24, 42).
const CX = 40;
const CY = 32.8;
const K = 1.3; // buyumlar katakka nisbatan biroz kattaroq — telefonda yaxshi ko'rinsin
const LIFT = 9.6 * K; // nur buyumlar o'rtasidan (0.42 katak balandlikda) o'tadi
const IMG = 'img/rs/';
const px = (x) => x * CX + CX / 2;
const py = (y) => y * CY + CY / 2;
const img = (name, x, y, cls = '') => `<image class="${cls}" href="${IMG}${name}.webp" x="${px(x) - 24 * K}" y="${py(y) - 42 * K}" width="${48 * K}" height="${64 * K}" decoding="async"/>`;
const SPRITE = {
  m: (p) => `mirror-${p.o === '/' ? 'a' : 'b'}`,
  x: (p) => `fixed-${p.o === '/' ? 'a' : 'b'}`,
  p: (p) => `prism-${p.o === '/' ? 'a' : 'b'}`,
  f: (p) => `filter-${p.c}`,
};
const pieceSprite = (p, fixed) => SPRITE[fixed ? 'x' : p.t](p);

const DEFS = `<defs>
  <filter id="rs-blur-l" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="rs-blur-m" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
  ${['w', 'r', 'b']
    .map(
      (c) => `<radialGradient id="rs-halo-${c}"><stop offset="0" stop-color="${CORE_HEX[c]}" stop-opacity=".95"/><stop offset=".25" stop-color="${COLOR_HEX[c]}" stop-opacity=".6"/><stop offset="1" stop-color="${COLOR_HEX[c]}" stop-opacity="0"/></radialGradient>`,
    )
    .join('')}
  <radialGradient id="rs-vign" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
</defs>`;

const LENS = { R: [16.6 * K, 0], L: [-16.6 * K, 0], U: [0, -13.6 * K], D: [0, 13.6 * K] };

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

  const W = level.w * CX;
  const H = level.h * CY;
  const TOP = 38;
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
    ratio: (H + TOP + 16 + 70) / (W + 28),
    k: 1,
    sceneClass: 'rs',
    winTitle: 'Kristallar yondi!',
    skill: "nur yo'lini xayolda kuzatish, bir necha qadam oldinni hisoblash",
    sceneHtml: `${SKY}<svg class="rs-board" viewBox="-14 ${-TOP} ${W + 28} ${H + TOP + 16}" data-board>${DEFS}<g data-floor></g><g data-sprites></g><g data-beams></g><g data-marks></g><g data-hot></g></svg>`,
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

  ui.scene.style.setProperty('--sky', `${((70 / (H + TOP + 86)) * 100).toFixed(2)}%`);
  const svg = el.querySelector('[data-board]');
  const gFloor = svg.querySelector('[data-floor]');
  const gSprites = svg.querySelector('[data-sprites]');
  const gBeams = svg.querySelector('[data-beams]');
  const gMarks = svg.querySelector('[data-marks]');
  const gHot = svg.querySelector('[data-hot]');
  const tray = el.querySelector('[data-tray]');
  const shotsEl = el.querySelector('[data-shots]');

  // Pol: tosh plitalar (3 xil), chetida koordinatalar
  let floor = `<linearGradient id="rs-band" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1B2550"/><stop offset="1" stop-color="#090C18"/></linearGradient>
    <rect x="-14" y="${-TOP}" width="${W + 28}" height="${TOP}" fill="url(#rs-band)"/><rect x="-14" y="0" width="${W + 28}" height="${H + 16}" fill="#090C18"/>`;
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) floor += `<image href="${IMG}floor${(x * 7 + y * 3 + ((x * y) % 5)) % 3}.webp" x="${x * CX}" y="${y * CY}" width="${CX}" height="${CY + 0.4}" preserveAspectRatio="none"/>`;
  for (let x = 0; x < level.w; x++) floor += `<text class="rs-coord" x="${px(x)}" y="${H + 11}" text-anchor="middle">${COL[x]}</text>`;
  for (let y = 0; y < level.h; y++) floor += `<text class="rs-coord" x="-7" y="${py(y) + 3}" text-anchor="middle">${y + 1}</text>`;
  gFloor.innerHTML = floor;

  const keyNo = (i) => (level.doors || []).findIndex((d) => d.key === i) + 1;
  let look = { lit: new Set(), wrong: new Set(), open: new Set(), awake: new Set() };

  // Hamma buyumlar bitta qatlamda, orqadagi qatordan oldingisiga qarab — oldingi buyum orqadagini to'sadi
  function drawSprites() {
    const items = [];
    const add = (x, y, html) => items.push({ x, y, html });
    level.walls.forEach(([x, y]) => add(x, y, img('wall', x, y)));
    level.owls.forEach(([x, y]) => add(x, y, img(look.awake.has(`${x},${y}`) ? 'owl-awake' : 'owl', x, y, look.awake.has(`${x},${y}`) ? 'rs-awake' : '')));
    (level.doors || []).forEach((d, i) => {
      const open = look.open.has(i);
      add(d.x, d.y, img(open ? 'door-open' : 'door', d.x, d.y) + (open ? '' : `<text class="rs-no rs-plate" x="${px(d.x)}" y="${py(d.y) - 12.4 * K + 2.8}" text-anchor="middle">${i + 1}</text>`));
    });
    level.tgt.forEach((t, i) => {
      const lit = look.lit.has(i);
      const k = keyNo(i);
      add(
        t.x,
        t.y,
        (lit ? `<circle class="rs-halo" cx="${px(t.x)}" cy="${py(t.y) - 10}" r="30" fill="url(#rs-halo-${t.c})"/>` : '') +
          img(`gem-${t.c}${lit ? '-lit' : ''}`, t.x, t.y, look.wrong.has(i) ? 'rs-wrong' : '') +
          (k ? `<g transform="translate(${px(t.x) + 13} ${py(t.y) + 9})"><circle r="6.5" class="rs-badge"/><text y="3.3" text-anchor="middle" class="rs-no">${k}</text></g>` : ''),
      );
    });
    level.src.forEach((s) => {
      const [lx, ly] = LENS[s.d];
      add(s.x, s.y, `${img(`scope-${s.d}`, s.x, s.y)}<circle cx="${px(s.x) + lx}" cy="${py(s.y) - 10.8 * K + ly}" r="10" fill="url(#rs-halo-${s.c})" class="rs-lens"/>`);
    });
    (level.fixed || []).forEach((p) => add(p.x, p.y, img(pieceSprite(p, true), p.x, p.y)));
    placed.forEach((p) => add(p.x, p.y, img(pieceSprite(p), p.x, p.y, p.fresh ? 'rs-placed' : '')));
    placed.forEach((p) => delete p.fresh);
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    gSprites.innerHTML = items.map((i) => i.html).join('');
  }

  // Bosiladigan kataklar (faqat bo'shlari)
  let hot = '';
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) if (!b.cells.has(`${x},${y}`)) hot += `<rect class="rs-hot" data-x="${x}" data-y="${y}" x="${x * CX}" y="${y * CY}" width="${CX}" height="${CY}" fill="transparent"/>`;
  gHot.innerHTML = hot;
  gHot.querySelectorAll('.rs-hot').forEach((r) => (r.onclick = () => tap(Number(r.dataset.x), Number(r.dataset.y))));

  const left = (k) => inv[k] - placed.filter((p) => (p.t === 'f' ? `f:${p.c}` : p.t) === k).length;
  function drawTray() {
    tray.innerHTML = tools
      .map((k) => {
        const p = k.startsWith('f') ? { t: 'f', c: k.slice(2) } : { t: k, o: '/' };
        const label = k === 'm' ? 'Oyna' : k === 'p' ? 'Prizma' : `${COLORS[k.slice(2)][0].toUpperCase()}${COLORS[k.slice(2)].slice(1)} shisha`;
        return `<button class="rs-tool${tool === k ? ' on' : ''}${left(k) ? '' : ' empty'}" data-tool="${k}" aria-label="${label}">
          <span class="rs-ico" style="background-image:url(${IMG}${pieceSprite(p)}.webp)"></span><b>${left(k)}</b><small>${label}</small></button>`;
      })
      .join('');
    tray.querySelectorAll('[data-tool]').forEach((t) => (t.onclick = () => ((tool = t.dataset.tool), ctx.haptic('soft'), drawTray())));
  }
  const drawPieces = () => drawSprites();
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
      Object.defineProperty(placed.at(-1), 'fresh', { value: true, enumerable: false, configurable: true });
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
    if (look.lit.size || look.wrong.size || look.open.size || look.awake.size) {
      look = { lit: new Set(), wrong: new Set(), open: new Set(), awake: new Set() };
      drawSprites();
    }
  }

  // Haqiqiy nurga o'xshash: keng yumshoq nur, o'rta qatlam, oppoq o'zak va nur bo'ylab uchqunlar (ekranda qo'shiladi)
  function drawBeams(r) {
    const X = (v) => px(v);
    const Y = (v) => py(v) - LIFT;
    let html = '';
    const hits = new Map();
    r.segs.forEach((s, i) => {
      const x1 = X(s.x1);
      const y1 = Y(s.y1);
      const x2 = X(s.x2);
      const y2 = Y(s.y2);
      const len = Math.hypot(x2 - x1, y2 - y1);
      const c = COLOR_HEX[s.c];
      html += `<g class="rs-beam" style="--len:${len.toFixed(1)};--dl:${(i * 0.16).toFixed(2)}s">
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="14" opacity=".6" filter="url(#rs-blur-l)"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="5" opacity=".9" filter="url(#rs-blur-m)"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${CORE_HEX[s.c]}" stroke-width="1.8" stroke-linecap="round"/>
        <line class="rs-spark" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.1 11"/>
      </g>`;
      hits.set(`${s.x2},${s.y2}`, { x: x2, y: y2, c: s.c, i });
      if (i === 0 || !hits.has(`${s.x1},${s.y1}`)) hits.set(`${s.x1},${s.y1}`, { x: x1, y: y1, c: s.c, i });
    });
    hits.forEach((h) => (html += `<circle class="rs-flare" style="--dl:${(h.i * 0.16 + 0.2).toFixed(2)}s" cx="${h.x}" cy="${h.y}" r="9" fill="url(#rs-halo-${h.c})"/>`));
    gBeams.innerHTML = html;
    const delay = Math.min(2400, r.segs.length * 160 + 500);
    setTimeout(() => {
      look = {
        lit: new Set(r.lit),
        wrong: new Set(r.wrong),
        open: new Set(r.open),
        awake: new Set(r.segs.filter((s) => s.owl).map((s) => `${s.x2},${s.y2}`)),
      };
      drawSprites();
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
    gMarks.innerHTML = `<rect class="rs-hint" x="${target.x * CX + 2}" y="${target.y * CY + 2}" width="${CX - 4}" height="${CY - 4}" rx="5"/>`;
    ui.tip(`Maslahat: ${cellName(target.x, target.y)} katakka ${target.t === 'm' ? 'oyna' : target.t === 'p' ? 'prizma' : `${COLORS[target.c]} shisha`} qo'yiladi. Burchagini o'zingiz toping.`);
    return true;
  }

  drawTray();
  drawPieces();
  drawShots();
  ui.tip("Nur yo'lini xayolda kuzating, keyin yoqing.");
}
