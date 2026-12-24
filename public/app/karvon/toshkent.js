// Toshkent — zargarning tarozisi: zargarlik do'koni, mis tarozi, oltin tangalar, daftar. (SVU)
import { LEVELS, initial, apply, adversary, judge, nextWeighing, solvable, hypotheses } from './coins.js';
import { human } from './art.js';
import { shell, fx } from './common.js';

function girih(x, y, w, h) {
  // O'ymakor yog'och panel: takrorlanuvchi yulduz naqsh
  const cells = [];
  for (let i = 0; i < Math.floor(w / 26); i++)
    for (let j = 0; j < Math.floor(h / 26); j++) {
      const cx = x + 13 + i * 26;
      const cy = y + 13 + j * 26;
      cells.push(`<path d="M${cx} ${cy - 10} L${cx + 3} ${cy - 3} L${cx + 10} ${cy} L${cx + 3} ${cy + 3} L${cx} ${cy + 10} L${cx - 3} ${cy + 3} L${cx - 10} ${cy} L${cx - 3} ${cy - 3}Z" fill="none" stroke="#3E2412" stroke-width="1.4"/>`);
    }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#ts-wood)"/>${cells.join('')}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#kv-shade-v)" opacity=".6"/>`;
}

const SCENE = `
<svg class="kv-bg" viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="ts-wood" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8A5A30"/><stop offset="1" stop-color="#5E3A1C"/></linearGradient>
    <linearGradient id="ts-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#E9D6B0"/><stop offset="1" stop-color="#CDB289"/></linearGradient>
    <linearGradient id="ts-velvet" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1F5A46"/><stop offset="1" stop-color="#0F3427"/></linearGradient>
    <linearGradient id="ts-view" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9ED0EE"/><stop offset="1" stop-color="#F2E2BE"/></linearGradient>
    <radialGradient id="ts-lamp" cx=".5" cy=".2" r=".7"><stop offset="0" stop-color="#FFF1C8" stop-opacity=".55"/><stop offset="1" stop-color="#FFF1C8" stop-opacity="0"/></radialGradient>
    <filter id="ts-cloth"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 .1  0 0 0 0 .05  0 0 0 .35 0" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="multiply"/></filter>
  </defs>
  <rect width="390" height="330" fill="url(#ts-wall)"/>
  ${girih(0, 0, 390, 52)}
  <!-- deraza: Ko'kaldosh madrasasi -->
  <g transform="translate(24 76)">
    <path d="M0 130 V40 Q40 -6 80 40 V130Z" fill="url(#ts-view)"/>
    <g transform="translate(8 58)"><rect x="6" y="34" width="52" height="38" fill="#D2B07C"/><rect x="20" y="20" width="24" height="52" fill="#C9A06A"/><path d="M26 72 V38 Q32 28 38 38 V72Z" fill="#3D6E8A"/>
      <path d="M44 34 q12 -20 22 0Z" fill="#35A0B0"/><rect x="0" y="22" width="6" height="50" fill="#C9A06A"/><rect x="58" y="22" width="6" height="50" fill="#C9A06A"/></g>
    <path d="M0 130 V40 Q40 -6 80 40 V130Z" fill="none" stroke="#5E3A1C" stroke-width="7"/>
    <path d="M40 -2 V130 M0 84 H80" stroke="#5E3A1C" stroke-width="3"/>
  </g>
  <!-- tokchalar: sopol idishlar -->
  <g transform="translate(270 82)">
    <rect x="0" y="40" width="104" height="6" fill="url(#ts-wood)"/><rect x="0" y="100" width="104" height="6" fill="url(#ts-wood)"/>
    <path d="M14 40 q-10 -14 0 -26 h10 q10 12 0 26Z" fill="#2E8FA0"/><path d="M14 40 q-10 -14 0 -26 h10 q10 12 0 26Z" fill="url(#kv-round)"/>
    <ellipse cx="52" cy="34" rx="16" ry="6" fill="#C9733F"/><path d="M36 34 q16 10 32 0 v-4 q-16 8 -32 0Z" fill="#E7A26A"/>
    <circle cx="88" cy="28" r="12" fill="#2B4FA8"/><circle cx="88" cy="28" r="12" fill="url(#kv-round)"/><circle cx="88" cy="28" r="5" fill="none" stroke="#F4EBD6"/>
    <g fill="url(#kv-gold)"><rect x="10" y="84" width="26" height="16" rx="3"/><circle cx="58" cy="92" r="8"/><path d="M76 100 l10 -18 l10 18Z"/></g>
  </g>
  <!-- osma chiroq -->
  <path d="M195 0 V40" stroke="#3E2412" stroke-width="1.5"/><path d="M180 40 h30 l-6 16 h-18Z" fill="url(#kv-gold)"/>
  <ellipse cx="195" cy="150" rx="190" ry="160" fill="url(#ts-lamp)"/>
  <!-- stol: baxmal -->
  <rect x="0" y="318" width="390" height="202" fill="url(#ts-velvet)" filter="url(#ts-cloth)"/>
  <path d="M0 318 H390" stroke="#C9A14A" stroke-width="3"/><path d="M0 324 H390" stroke="#C9A14A" stroke-width="1" stroke-dasharray="4 3"/>
</svg>`;

const COIN = (label, silver) => `<svg viewBox="0 0 40 40" class="ts-coin-art" aria-hidden="true">
  <circle cx="20" cy="21" r="18" fill="#000" opacity=".25"/>
  <circle cx="20" cy="20" r="18" fill="${silver ? 'url(#kv-steel)' : 'url(#kv-gold)'}"/>
  <circle cx="20" cy="20" r="14.5" fill="none" stroke="${silver ? '#6B7580' : '#8E6216'}" stroke-width="1.2"/>
  <circle cx="20" cy="20" r="16.6" fill="none" stroke="${silver ? '#C9D1D8' : '#FFE9A8'}" stroke-width=".8" stroke-dasharray="1.2 1.4"/>
  <text x="20" y="25" text-anchor="middle" font-size="${String(label).length > 1 ? 13 : 15}" font-weight="800" fill="${silver ? '#3A4450' : '#6E4610'}">${label}</text>
</svg>`;

const SCALE = `<svg viewBox="0 0 300 220" class="ts-scale-art" aria-hidden="true">
  <defs><linearGradient id="ts-brass" x1="0" x2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".5" stop-color="#C9962E"/><stop offset="1" stop-color="#7A5414"/></linearGradient></defs>
  <ellipse cx="150" cy="212" rx="70" ry="8" fill="#000" opacity=".3"/>
  <path d="M110 210 h80 l-10 -14 h-60Z" fill="url(#ts-brass)"/>
  <rect x="145" y="40" width="10" height="160" fill="url(#ts-brass)"/>
  <circle cx="150" cy="40" r="9" fill="url(#ts-brass)"/>
  <path d="M150 20 l6 12 h-12Z" fill="url(#ts-brass)"/>
  <g class="ts-beam">
    <rect x="22" y="36" width="256" height="8" rx="4" fill="url(#ts-brass)"/>
    <circle cx="26" cy="40" r="5" fill="#7A5414"/><circle cx="274" cy="40" r="5" fill="#7A5414"/>
    <path d="M150 44 l-5 22 h10Z" fill="#7A5414"/>
  </g>
</svg>`;

const PAN = `<svg viewBox="0 0 120 100" class="ts-pan-art" aria-hidden="true" preserveAspectRatio="none">
  <path d="M60 0 L14 70 M60 0 L106 70 M60 0 L60 70" stroke="#8E6216" stroke-width="1.4" stroke-dasharray="3 2"/>
  <path d="M6 70 Q60 104 114 70Z" fill="url(#ts-brass)"/><ellipse cx="60" cy="70" rx="54" ry="7" fill="#E2B24A"/><ellipse cx="60" cy="70" rx="54" ry="7" fill="url(#kv-round)" opacity=".6"/>
</svg>`;

const RES = { E: 'teng', L: 'chap palla og\'ir', R: "o'ng palla og'ir" };

export function playScale(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const best = level.k;
  const total = level.n + (level.extra || 0);
  const label = (i) => (i < level.n ? String(i + 1) : 'N');
  let st = initial(level);
  let where = Array(total).fill('t'); // 't' stol, 'L', 'R'
  let used = 0;
  let log = [];
  let answering = false;
  let busy = false;
  let lastAnswer = null;

  const kindText = level.kind === 'heavy' ? "Soxta tanga og'irroq" : level.kind === 'light' ? 'Soxta tanga yengilroq' : "Soxta tanga og'irmi yoki yengilmi — noma'lum";
  const ui = shell(el, ctx, {
    city: 'Toshkent',
    index: LEVELS.indexOf(level),
    total: LEVELS.length,
    level,
    best,
    unit: 'tortish',
    goal: level.kind === 'unknown' ? `${level.k} tortishda soxta tangani va uning og'ir-yengilligini topish` : `${level.k} tortishda soxta tangani topish`,
    notes: [kindText, ...(level.extra ? ["«N» — haqiqiy namuna tanga (soxta emas)"] : []), 'Pallalarda tangalar soni teng bo\'lsin'],
    rules: [{ text: "Taxmin qilib topib bo'lmaydi: zargar har safar siz uchun eng noqulay natijani ko'rsatadi. Javob aniq bo'lishi kerak", short: "Taxmin emas — aniq isbot kerak" }],
    howto: "Tangani bosing: bir marta — chap pallaga, ikki marta — o'ng pallaga, uch marta — stolga qaytadi. Keyin «Tortish». Aniq bilganingizda — «Javob berish».",
    ratio: 520 / 390,
    sceneClass: 'ts',
    winTitle: 'Soxta tanga topildi!',
    sceneHtml: `${SCENE}
      <div class="ts-jeweler">${human({ robe: 'url(#kv-stripe-c)', belt: '#C9962E', hat: 'doppi', beard: 'full', beardColor: '#D9D2C8', old: true, browColor: '#BDB6AC' })}</div>
      <div class="ts-scale" data-scale style="--tilt:0">
        ${SCALE}
        <div class="ts-pan l" data-pan="L">${PAN}<div class="ts-pile" data-pile="L"></div></div>
        <div class="ts-pan r" data-pan="R">${PAN}<div class="ts-pile" data-pile="R"></div></div>
      </div>
      <div class="ts-log" data-log></div>
      <div class="ts-table" data-table style="--n:${total}"></div>`,
    dockExtra: `<div class="ts-row"><button class="kv-btn ghost" data-clear>Pallalarni bo'shatish</button><button class="kv-btn ghost" data-answer>Javob berish</button></div>`,
    action: { label: 'Tortish', run: weigh },
    record: () => ({ moves: log.map((x) => ({ left: x.left, right: x.right, res: x.res })), answer: lastAnswer }),
    hint,
    reset,
    solution: () => strategy(initial(level), level.k, ''),
  });
  const { scene } = ui;
  const scaleEl = el.querySelector('[data-scale]');
  const table = el.querySelector('[data-table]');
  const piles = { L: el.querySelector('[data-pile="L"]'), R: el.querySelector('[data-pile="R"]') };
  // Tanga o'lchami: soni ko'p bo'lsa — kichikroq (stolga sig'sin)
  scene.style.setProperty('--cs', `${total <= 4 ? 52 : total <= 9 ? 44 : total <= 13 ? 38 : 31}px`);
  const coins = Array.from({ length: total }, (_, i) => {
    const b = document.createElement('button');
    b.className = `ts-coin${i >= level.n ? ' sample' : ''}`;
    b.setAttribute('aria-label', i < level.n ? `${i + 1}-tanga` : 'Namuna tanga');
    b.innerHTML = COIN(label(i), i >= level.n);
    b.onclick = () => tap(i);
    table.append(b);
    return b;
  });

  function draw() {
    coins.forEach((c, i) => {
      const parent = where[i] === 't' ? table : piles[where[i]];
      if (c.parentElement !== parent) parent.append(c);
      c.classList.remove('glow');
    });
    // Stoldagi tartibni saqlash
    coins.forEach((c, i) => where[i] === 't' && table.append(c));
    const l = where.filter((w) => w === 'L').length;
    const r = where.filter((w) => w === 'R').length;
    const left = level.k - used;
    if (answering) ui.tip('Soxta deb bilgan tangangizni bosing');
    else if (left === 0) ui.tip("Tortishlar tugadi — «Javob berish»ni bosing");
    else ui.tip(`Chap: ${l} ta · o'ng: ${r} ta · qolgan tortish: ${left}`);
    el.querySelector('[data-go]').disabled = left === 0;
    el.querySelector('[data-answer]').classList.toggle('on', answering);
    renderLog();
  }

  function renderLog() {
    el.querySelector('[data-log]').innerHTML = log.length
      ? `<b>Daftar</b>${log.map((x, i) => `<div><span>${i + 1})</span> ${x.left.map(label).join(' ')} <i>—</i> ${x.right.map(label).join(' ')} <em class="${x.res}">${RES[x.res]}</em></div>`).join('')}`
      : '';
  }

  function tap(i) {
    if (busy || ui.over()) return;
    if (answering) return answer(i);
    where[i] = where[i] === 't' ? 'L' : where[i] === 'L' ? 'R' : 't';
    ctx.sfx('tap');
    ctx.haptic();
    draw();
  }

  function weigh() {
    if (busy) return;
    if (used >= level.k) return ctx.toast("Tortishlar tugadi — javob bering");
    const left = where.map((w, i) => (w === 'L' ? i : -1)).filter((i) => i >= 0);
    const right = where.map((w, i) => (w === 'R' ? i : -1)).filter((i) => i >= 0);
    if (!left.length || !right.length) {
      ctx.toast("Ikkala pallaga ham tanga qo'ying");
      return fx.shake(scaleEl, ctx);
    }
    if (left.length !== right.length) {
      ctx.toast(`Pallalarda tangalar soni teng bo'lsin (hozir ${left.length} va ${right.length})`);
      return fx.shake(scaleEl, ctx);
    }
    busy = true;
    used += 1;
    ui.step();
    const a = adversary(st, left, right, level.k - used);
    st = a.next;
    log.push({ left, right, res: a.res });
    ctx.sfx('stamp');
    ctx.haptic('heavy');
    scaleEl.style.setProperty('--tilt', a.res === 'L' ? '1' : a.res === 'R' ? '-1' : '0');
    scaleEl.classList.add('weighing');
    setTimeout(() => {
      renderLog();
      ui.tip(`Natija: ${RES[a.res]}`);
    }, 700);
    setTimeout(() => {
      busy = false;
      scaleEl.classList.remove('weighing');
      scaleEl.style.setProperty('--tilt', '0');
      where = where.map(() => 't');
      draw();
      if (used >= level.k) toggleAnswer(true);
    }, 2200);
  }

  function toggleAnswer(on) {
    answering = on ?? !answering;
    if (answering) where = where.map(() => 't');
    scene.classList.toggle('answering', answering);
    draw();
  }

  function answer(i) {
    if (i >= level.n) return ctx.toast('Namuna tanga — haqiqiy');
    coins[i].classList.add('picked');
    if (level.kind !== 'unknown') return finish(i, level.kind === 'heavy');
    ctx.openSheet(
      `<div class="kv-sheet"><h2>${i + 1}-tanga soxta</h2><p>U og'irroqmi yoki yengilroqmi?</p>
        <button class="kv-btn main wide" data-h>Og'irroq</button><button class="kv-btn main wide" data-l>Yengilroq</button>
        <button class="kv-btn ghost wide" data-x>Bekor qilish</button></div>`,
      (sh) => {
        sh.querySelector('[data-h]').onclick = () => (ctx.closeSheet(), finish(i, true));
        sh.querySelector('[data-l]').onclick = () => (ctx.closeSheet(), finish(i, false));
        sh.querySelector('[data-x]').onclick = () => (ctx.closeSheet(), coins[i].classList.remove('picked'));
      },
    );
  }

  function finish(i, heavy) {
    const j = judge(level, st, i, heavy);
    if (j.ok) {
      lastAnswer = { coin: i, heavy };
      coins[i].classList.add('fake');
      return ui.win(`<p>Siz ${used} tortishda aniq isbotladingiz: ${i + 1}-tanga soxta${level.kind === 'unknown' ? ` va ${heavy ? "og'irroq" : 'yengilroq'}` : ''}.</p>`);
    }
    const t = j.truth;
    coins[t.coin]?.classList.add('fake');
    ui.fail(
      {
        title: "Noto'g'ri!",
        text: `Zargar boshqa tangani ko'rsatdi: soxtasi — ${t.coin + 1}-tanga${level.kind === 'unknown' ? ` (${t.heavy ? "og'irroq" : 'yengilroq'})` : ''}. Tortishlaringiz uni ${i + 1}-tangadan ajrata olmadi`,
        advice: hypotheses(initial(level)) > 3 ** level.k ? '' : "Har bir tortishda farazlarni uchta teng guruhga bo'lishga harakat qiling: teng, chap og'ir, o'ng og'ir.",
      },
      null,
      reset,
    );
  }

  function reset() {
    st = initial(level);
    where = Array(total).fill('t');
    used = 0;
    log = [];
    answering = false;
    busy = false;
    coins.forEach((c) => c.classList.remove('picked', 'fake'));
    scene.classList.remove('alarm', 'won', 'answering');
    ui.restartClock();
    draw();
  }

  // Maslahat: 1-bosqich — bo'lish g'oyasi, 2-bosqich — har pallaga nechta tanga (qaysilari emas).
  function hint(stage) {
    if (busy) return false;
    const left = level.k - used;
    if (hypotheses(st) <= 1 || (level.kind !== 'unknown' && new Set(st.map((s, i) => (s !== 'g' ? i : -1)).filter((x) => x >= 0)).size === 1)) {
      ui.tip('Maslahat: daftarni tahlil qiling — javob allaqachon aniq. «Javob berish»ni bosing.');
      return true;
    }
    if (!solvable(st, left)) return void ctx.toast("Endi aniq topib bo'lmaydi — «Qaytadan» bosing");
    const w = nextWeighing(st, left);
    if (!w) return false;
    if (stage === 1) {
      ui.tip(`Maslahat: tangalarni uchga bo'ling — chap palla, o'ng palla va stolda qolganlar. Tarozi uch xil natija beradi: har biridan keyin shubhali tangalar taxminan teng qolsin. Tortishlar: yana ${left} ta.`);
    } else {
      ui.tip(`Maslahat: bu tortishda har pallaga ${w.left.length} tadan tanga qo'ying. Qaysilarini — daftardagi ma'lumotga qarab o'zingiz tanlang.`);
    }
    return true;
  }


  // O'qituvchi uchun: to'liq strategiya daraxti
  function strategy(s0, m, pad) {
    const left = s0.map((s, i) => (s !== 'g' ? i : -1)).filter((x) => x >= 0);
    const facts = [];
    s0.forEach((s, i) => {
      if (s === 'u') facts.push(`${i + 1} (og'ir yoki yengil)`);
      if (s === 'h') facts.push(level.kind === 'heavy' ? `${i + 1}` : `${i + 1} og'ir`);
      if (s === 'l') facts.push(level.kind === 'light' ? `${i + 1}` : `${i + 1} yengil`);
    });
    if (hypotheses(s0) <= 1 || (level.kind !== 'unknown' && left.length === 1)) return [`${pad}→ soxta: ${facts.join(', ') || '—'}`];
    const w = nextWeighing(s0, m);
    if (!w) return [`${pad}(yechim yo'q)`];
    const out = [`${pad}Tortish: ${w.left.map(label).join(' ')} — ${w.right.map(label).join(' ')}`];
    for (const res of ['E', 'L', 'R']) {
      const next = apply(s0, w.left, w.right, res);
      if (hypotheses(next) === 0) continue;
      const sub = strategy(next, m - 1, `${pad}   `);
      out.push(`${pad} • ${RES[res]}: ${sub[0].trim()}`, ...sub.slice(1));
    }
    return out;
  }

  el.querySelector('[data-clear]').onclick = () => {
    if (busy || answering) return;
    where = where.map(() => 't');
    draw();
  };
  el.querySelector('[data-answer]').onclick = () => !busy && !ui.over() && toggleAnswer();
  draw();
}

export { LEVELS };
