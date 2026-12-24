// Buxoro — ko'zalar bilan suv o'lchash: hovli, Kalon minorasi, ariq, sopol ko'zalar, dalalar. (SVU)
import { LEVELS, BEST, pour, isGoal, solve, overflowed } from './jugs.js';
import { shell, fx } from './common.js';

// ------------------------------------------------------------------ fon

const SKYLINE = `
  <g>
    <!-- Mir Arab gumbazlari (uzoqda) -->
    <g opacity=".85">
      <rect x="24" y="118" width="70" height="40" fill="#CFAE7E"/><rect x="24" y="118" width="70" height="40" fill="url(#kv-shade-h)"/>
      <path d="M30 120 q14 -30 28 0Z" fill="#3FA7B6"/><path d="M60 120 q14 -30 28 0Z" fill="#3FA7B6"/>
      <path d="M30 120 q14 -30 28 0Z M60 120 q14 -30 28 0Z" fill="url(#kv-round)"/>
      <path d="M36 112 q8 -14 16 0 M66 112 q8 -14 16 0" stroke="#fff" stroke-opacity=".3" fill="none"/>
    </g>
    <!-- Kalon masjidi: peshtoq va katta gumbaz -->
    <g>
      <rect x="150" y="104" width="120" height="58" fill="#D4B07C"/><rect x="150" y="104" width="120" height="58" fill="url(#kv-shade-h)"/>
      <rect x="178" y="84" width="54" height="78" fill="#C9A06A"/>
      <path d="M190 162 V112 Q205 92 220 112 V162Z" fill="#7A5232"/><path d="M194 162 V114 Q205 98 216 114 V162Z" fill="#3D6E8A"/>
      <path d="M178 88 h54 M178 94 h54" stroke="#2E8FA0" stroke-width="3"/>
      <g fill="#2E8FA0"><rect x="182" y="100" width="6" height="6"/><rect x="222" y="100" width="6" height="6"/></g>
      <rect x="244" y="96" width="16" height="10" fill="#C9A06A"/>
      <path d="M232 104 q24 -44 48 0Z" fill="#35A0B0"/><path d="M232 104 q24 -44 48 0Z" fill="url(#kv-round)"/>
      <path d="M240 98 q16 -26 32 0" stroke="#7FD3DD" stroke-width="1.2" fill="none" opacity=".7"/>
      <rect x="253" y="58" width="6" height="8" fill="#C9A06A"/>
    </g>
    <!-- Kalon minorasi -->
    <g>
      <path d="M316 162 L320 28 L342 28 L346 162Z" fill="#CDA36A"/>
      <path d="M316 162 L320 28 L342 28 L346 162Z" fill="url(#kv-shade-h)"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${316.4 + i * 0.4} ${150 - i * 12} H${345.6 - i * 0.4}" stroke="#A97D48" stroke-width="${i % 3 === 0 ? 3 : 1.2}" stroke-dasharray="${i % 2 ? '3 2' : '6 2'}"/>`).join('')}
      <path d="M318 50 H344" stroke="#2E8FA0" stroke-width="3"/>
      <path d="M314 30 H348 L346 18 H316Z" fill="#C49660"/>
      <g fill="#6E4A2A">${[318, 324, 330, 336, 342].map((x) => `<path d="M${x} 28 V22 q2 -3 4 0 V28Z"/>`).join('')}</g>
      <path d="M318 18 q13 -14 26 0Z" fill="#C49660"/><path d="M318 18 q13 -14 26 0Z" fill="url(#kv-round)"/>
      <rect x="316" y="28" width="32" height="134" fill="#E8D3B0" opacity=".12"/>
    </g>
  </g>`;

function mulberry(x, y) {
  return `<g><path d="M${x} ${y} q-4 -40 2 -70 M${x + 1} ${y - 40} q16 -12 26 -28 M${x} ${y - 52} q-14 -10 -24 -26" stroke="#5A3D22" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${[
      [-28, -86, 26],
      [0, -104, 30],
      [28, -88, 26],
      [-10, -72, 22],
      [18, -66, 20],
    ]
      .map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="#4E7F34"/>`)
      .join('')}
    <circle cx="${x}" cy="${y - 88}" r="52" fill="url(#kv-round)" opacity=".7"/>
    <g fill="#3E2346">${[[-20, -80], [10, -96], [26, -78], [-4, -66], [-26, -98]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="2.2"/>`).join('')}</g></g>`;
}

function scene(level) {
  return `
<svg class="kv-bg" viewBox="0 0 390 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="bx-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9ED0EE"/><stop offset=".75" stop-color="#F4E3C0"/><stop offset="1" stop-color="#F0D7A8"/></linearGradient>
    <radialGradient id="bx-sun" cx=".1" cy=".04" r=".7"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6D8" stop-opacity="0"/></radialGradient>
    <pattern id="bx-brick" width="24" height="12" patternUnits="userSpaceOnUse">
      <rect width="24" height="12" fill="#C99C68"/>
      <path d="M0 0 H24 M0 6 H24 M6 0 V6 M18 6 V12" stroke="#A9794A" stroke-width="1"/>
      <rect x="1" y="1" width="4" height="4" fill="#D6AC78" opacity=".6"/><rect x="13" y="7" width="4" height="4" fill="#D6AC78" opacity=".6"/>
    </pattern>
    <linearGradient id="bx-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></linearGradient>
    <linearGradient id="bx-water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5DB5C9"/><stop offset="1" stop-color="#256F86"/></linearGradient>
    <pattern id="bx-ripple" width="40" height="10" patternUnits="userSpaceOnUse"><path d="M0 5 q5 -3 10 0 t10 0 t10 0 t10 0" stroke="#fff" stroke-opacity=".35" stroke-width="1.1" fill="none"/></pattern>
  </defs>
  <rect width="390" height="200" fill="url(#bx-sky)"/><rect width="390" height="200" fill="url(#bx-sun)"/>
  <g class="kv-clouds"><g class="kv-cloud" style="--d:90s"><ellipse cx="120" cy="34" rx="28" ry="8" fill="#fff" opacity=".8"/><ellipse cx="136" cy="29" rx="16" ry="9" fill="#fff" opacity=".85"/></g></g>
  ${SKYLINE}
  <!-- hovli devori -->
  <rect x="0" y="158" width="390" height="34" fill="url(#bx-brick)"/><rect x="0" y="158" width="390" height="34" fill="url(#kv-shade-v)"/>
  <rect x="0" y="154" width="390" height="6" fill="#B38455"/>
  <!-- hovli poli: g'isht -->
  <rect x="0" y="192" width="390" height="${level.ariq ? 230 : 308}" fill="url(#bx-brick)" transform="" opacity=".95"/>
  <rect x="0" y="192" width="390" height="${level.ariq ? 230 : 308}" fill="url(#bx-floor)"/>
  ${mulberry(30, 250)}
  <ellipse cx="40" cy="258" rx="60" ry="12" fill="#000" opacity=".12"/>
  ${
    level.ariq
      ? `<!-- ariq -->
  <rect x="0" y="420" width="390" height="80" fill="#9A8A70"/>
  <rect x="0" y="424" width="390" height="10" fill="#B9A887"/><rect x="0" y="488" width="390" height="12" fill="#B9A887"/>
  <g fill="#8A7A62">${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30 + 2}" y="425" width="26" height="8" rx="2"/><rect x="${i * 30 + 14}" y="489" width="26" height="9" rx="2"/>`).join('')}</g>
  <rect x="0" y="434" width="390" height="54" fill="url(#bx-water)"/>
  <rect x="-40" y="434" width="470" height="54" fill="url(#bx-ripple)" class="bx-flow"/>
  <g class="kv-glints" fill="#fff"><ellipse cx="80" cy="452" rx="14" ry="1.3" opacity=".5"/><ellipse cx="260" cy="470" rx="18" ry="1.4" opacity=".4"/></g>`
      : ''
  }
</svg>`;
}

// ------------------------------------------------------------------ ko'za va dala

/** Sopol ko'za (kesim ko'rinishida — ichidagi suv ko'rinadi). */
function jugSvg(j, i) {
  const body = 'M38 10 Q36 20 34 26 Q10 36 8 74 Q6 116 30 132 L70 132 Q94 116 92 74 Q90 36 66 26 Q64 20 62 10Z';
  const inner = 'M42 14 Q40 22 38 30 Q16 40 14 74 Q12 112 33 126 L67 126 Q88 112 86 74 Q84 40 62 30 Q60 22 58 14Z';
  const glaze = ['#2E8FA0', '#2B4FA8', '#1F7A5C', '#7A2A1E'][i % 4];
  return `<svg class="bx-svg" viewBox="0 0 100 140" aria-hidden="true">
    <defs>
      <clipPath id="bx-in-${i}"><path d="${inner}"/></clipPath>
      <linearGradient id="bx-clay-${i}" x1="0" x2="1"><stop offset="0" stop-color="#E7A26A"/><stop offset=".45" stop-color="#C9733F"/><stop offset="1" stop-color="#8A4422"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="134" rx="38" ry="5" fill="url(#kv-ground-shadow)"/>
    <path d="M90 50 Q104 52 102 72 Q100 88 88 92" stroke="url(#bx-clay-${i})" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="${inner}" fill="#6E3518"/>
    <g clip-path="url(#bx-in-${i})">
      <g class="bx-water"><rect x="0" y="12" width="100" height="116" fill="url(#bx-water)"/><rect x="0" y="12" width="100" height="5" fill="#9AD6E4" opacity=".7"/>
        <rect x="-20" y="12" width="140" height="4" fill="url(#bx-ripple)" class="bx-flow"/></g>
    </g>
    <path d="${inner}" fill="url(#kv-shade-h)" opacity=".7"/>
    <path d="${body}" fill="none" stroke="url(#bx-clay-${i})" stroke-width="6.5" stroke-linejoin="round"/>
    <path d="M14 46 Q50 34 86 46 L87 54 Q50 42 13 54Z" fill="${glaze}"/>
    <g fill="#F4EBD6">${[22, 36, 50, 64, 78].map((x) => `<circle cx="${x}" cy="${46 - Math.sin(((x - 14) / 72) * Math.PI) * 4}" r="1.8"/>`).join('')}</g>
    <ellipse cx="50" cy="10" rx="14" ry="3.6" fill="#B0622F" stroke="#7A3A18" stroke-width="1.4"/>
    <path d="M22 60 Q18 86 26 112" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function fieldSvg() {
  return `<svg class="bx-svg" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="96" rx="56" ry="20" fill="#5A3A22"/>
    <ellipse cx="60" cy="92" rx="54" ry="18" fill="#7A4E2E"/>
    <g stroke="#5E3A20" stroke-width="2" opacity=".7"><path d="M14 90 q46 -8 92 0 M18 98 q42 -6 84 0 M24 84 q36 -6 72 0"/></g>
    <ellipse class="bx-puddle" cx="60" cy="92" rx="50" ry="15" fill="#3E7E96"/>
    <ellipse cx="60" cy="92" rx="50" ry="15" fill="url(#kv-round)" opacity=".4"/>
    <g class="bx-plant">
      <path d="M60 92 Q58 66 60 38" stroke="#6B4A2A" stroke-width="3.2" fill="none"/>
      <path d="M60 60 Q42 52 38 40 Q52 40 60 54Z M60 52 Q78 42 84 30 Q68 30 60 46Z M60 40 Q50 28 52 16 Q62 22 60 36Z" fill="#5E9A3C"/>
      <path d="M60 60 Q42 52 38 40 Q52 40 60 54Z M60 52 Q78 42 84 30 Q68 30 60 46Z M60 40 Q50 28 52 16 Q62 22 60 36Z" fill="url(#kv-round)"/>
      <path d="M57 92 q-3 -6 0 -10 l6 0 q3 4 0 10Z" fill="#8A6A44"/>
    </g>
  </svg>`;
}

// ------------------------------------------------------------------ o'yin

const from = (j) => (j.field ? `${j.name}dan` : `${j.name}dan`);
const to = (j) => `${j.name}ga`;

export function playJugs(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const best = BEST[level.id];
  const jugs = level.jugs;
  const maxCap = Math.max(...jugs.filter((j) => !j.field).map((j) => j.cap));
  let amounts = [...level.start];
  let sel = null; // tanlangan: indeks yoki 'ariq'
  let busy = false;
  let history = [];
  let moves = []; // server tekshiruvi uchun: bajarilgan quyishlar

  const describe = ([f, t]) => (f === 'ariq' ? `Ariqdan ${to(jugs[t]).replace(/ga$/, 'ni')} to'ldiring` : t === 'ariq' ? `${jugs[f].name}ni ariqqa to'king` : `${from(jugs[f])} ${to(jugs[t])} quying`);

  const ui = shell(el, ctx, {
    city: 'Buxoro',
    index: LEVELS.indexOf(level),
    total: LEVELS.length,
    level,
    best,
    unit: 'quyish',
    goal: level.goalText,
    notes: [
      level.ariq ? "Ariqdan ko'zani to'ldirish va ariqqa to'kish mumkin" : "Ariq yo'q: suvni to'kib bo'lmaydi",
      "Quyganda: yo manba bo'shaydi, yo qabul qiluvchi to'ladi",
      ...(jugs.some((j) => j.field) ? ["Daladagi suvni qaytarib olib bo'lmaydi"] : []),
    ],
    rules: jugs.some((j) => j.field) ? [{ text: "Dalaga keragidan ko'p suv quyilsa — ko'chat nobud bo'ladi", short: "Dalaga ortiqcha quyib bo'lmaydi" }] : [],
    howto: "Ko'zani bosing — u ko'tariladi. Keyin qayerga quyishni bosing: boshqa ko'za, dala yoki ariq. Ko'zani to'ldirish uchun avval ariqni, keyin ko'zani bosing.",
    ratio: 500 / 390,
    sceneClass: 'bx',
    winTitle: 'Aniq o\'lchandi!',
    sceneHtml: `${scene(level)}
      <div class="bx-row" data-row>
        ${jugs
          .map((j, i) => {
            const h = j.field ? 0.62 : 0.42 + 0.58 * Math.sqrt(j.cap / maxCap);
            return `<button class="bx-cont${j.field ? ' field' : ''}" data-i="${i}" style="--h:${h.toFixed(3)}" aria-label="${ctx.esc(j.name)}">
              ${j.field ? fieldSvg() : jugSvg(j, i)}
              <span class="bx-label"><b data-amt>0</b>${j.field ? `<small> / ${level.goal[i]} l kerak</small><i>${ctx.esc(j.name)}</i>` : `<small> / ${j.cap} l</small>`}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${level.ariq ? '<button class="bx-ariq" data-ariq aria-label="Ariq"><span>Ariq</span></button>' : ''}
      <svg class="bx-stream" data-stream aria-hidden="true"><path d="" fill="none"/></svg>`,
    hint,
    reset,
    record: () => ({ moves }),
    solution: () => solve(level).map(describe),
  });
  const { scene: sc } = ui;
  const conts = [...el.querySelectorAll('.bx-cont')];
  const ariqBtn = el.querySelector('[data-ariq]');
  const stream = el.querySelector('[data-stream]');

  function render() {
    conts.forEach((c, i) => {
      const j = jugs[i];
      c.querySelector('[data-amt]').textContent = amounts[i];
      if (j.field) {
        const g = level.goal[i];
        c.style.setProperty('--f', String(Math.min(1, amounts[i] / Math.max(1, g))));
        c.classList.toggle('ok', amounts[i] === g);
        c.classList.toggle('over', amounts[i] > g);
      } else c.style.setProperty('--f', String(amounts[i] / j.cap));
      c.classList.toggle('sel', sel === i);
      c.classList.toggle('glow', false);
    });
    ariqBtn?.classList.toggle('sel', sel === 'ariq');
    ariqBtn?.classList.remove('glow');
    if (sel === null) ui.tip(level.ariq ? "Ko'zani bosing (yoki to'ldirish uchun — ariqni)" : "Qaysi ko'zadan quyasiz? Bosing");
    else if (sel === 'ariq') ui.tip("Qaysi ko'zani to'ldiramiz? Ko'zani bosing");
    else ui.tip(`${from(jugs[sel])} qayerga quyamiz?${level.ariq ? ' (ariqqa — to\'kish)' : ''}`);
  }

  function select(x) {
    if (busy || ui.over()) return;
    ctx.haptic();
    if (sel === null) {
      if (x !== 'ariq' && jugs[x].field) return ctx.toast("Daladagi suvni qaytarib olib bo'lmaydi");
      if (x !== 'ariq' && amounts[x] === 0) {
        ctx.toast(`${jugs[x].name} bo'sh${level.ariq ? " — avval ariqni, keyin uni bosib to'ldiring" : ''}`);
        return fx.shake(conts[x], ctx);
      }
      sel = x;
      ctx.sfx('tap');
      return render();
    }
    if (sel === x) {
      sel = null;
      return render();
    }
    move(sel, x);
  }

  function center(node, top = false) {
    const r = node.getBoundingClientRect();
    const s = sc.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: (top ? r.top + r.height * 0.12 : r.top + r.height / 2) - s.top, w: r.width, h: r.height };
  }

  function move(f, t) {
    const r = pour(level, amounts, f, t);
    if (!r.ok) {
      ctx.toast(r.error);
      ctx.sfx('bad');
      sel = null;
      render();
      return fx.shake(t === 'ariq' ? ariqBtn : conts[t], ctx);
    }
    busy = true;
    history.push(amounts);
    moves.push([f, t]);
    ui.step();
    ctx.sfx('page');
    // Oqim: manbadan qabul qiluvchiga suv yoyi
    const a = f === 'ariq' ? { ...center(conts[t], true), y: sc.clientHeight * 0.88 } : center(conts[f], true);
    const b = t === 'ariq' ? { x: a.x, y: sc.clientHeight * 0.9 } : center(conts[t], true);
    const srcNode = (f === 'ariq' ? conts[t] : conts[f]).querySelector('.bx-svg');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      if (f === 'ariq') srcNode.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(18px)' }, { transform: 'translateY(0)' }], { duration: 700 });
      else {
        const dir = b.x >= a.x ? 1 : -1;
        srcNode.animate([{ transform: 'rotate(0)' }, { transform: `translateY(-10px) rotate(${dir * 38}deg)`, offset: 0.35 }, { transform: `translateY(-10px) rotate(${dir * 38}deg)`, offset: 0.75 }, { transform: 'rotate(0)' }], { duration: 900 });
        const sx = a.x + dir * a.w * 0.34;
        const sy = a.y - 8;
        stream.setAttribute('viewBox', `0 0 ${sc.clientWidth} ${sc.clientHeight}`);
        const p = stream.querySelector('path');
        p.setAttribute('d', `M${sx} ${sy} Q${(sx + b.x) / 2} ${Math.min(sy, b.y) - 40} ${b.x} ${b.y}`);
        stream.classList.remove('on');
        void stream.getBoundingClientRect();
        stream.classList.add('on');
      }
    }
    setTimeout(() => {
      amounts = r.amounts;
      sel = null;
      busy = false;
      stream.classList.remove('on');
      render();
      const over = overflowed(level, amounts);
      if (over) {
        conts[jugs.indexOf(over)].classList.add('drown');
        return ui.fail({ title: "Ko'chat nobud bo'ldi!", text: `${to(over)} keragidan ko'p suv quyildi (${amounts[jugs.indexOf(over)]} l, kerak edi ${level.goal[jugs.indexOf(over)]} l)`, advice: "Dalaga quyishdan oldin ko'zada aniq miqdor borligiga ishonch hosil qiling." }, undo, reset);
      }
      if (isGoal(level, amounts)) return ui.win();
    }, reduced ? 60 : 900);
  }

  function undo() {
    const h = history.pop();
    if (!h) return reset();
    moves.pop();
    amounts = h;
    sel = null;
    el.querySelectorAll('.drown').forEach((n) => n.classList.remove('drown'));
    render();
  }

  function reset() {
    amounts = [...level.start];
    sel = null;
    history = [];
    moves = [];
    ui.restartClock();
    sc.classList.remove('alarm', 'won');
    el.querySelectorAll('.drown').forEach((n) => n.classList.remove('drown'));
    render();
  }

  // Maslahat: 1-bosqich — g'oya, 2-bosqich — keyingi quyish qaysi ko'zadan boshlanishi.
  function hint(stage) {
    if (busy) return false;
    const path = solve(level, amounts);
    if (!path) return void ctx.toast("Bu holatdan yechim yo'q — orqaga qayting yoki qaytadan boshlang");
    sel = null;
    render();
    const [f, t] = path[0];
    if (stage === 1) {
      const idea =
        t === 'ariq'
          ? "ba'zan suvni ariqqa to'kib yuborish ham kerak bo'ladi."
          : f === 'ariq'
            ? "ko'zani ariqdan to'la to'ldirish — eng aniq o'lchov."
            : "bir ko'zadan ikkinchisiga quyganda, u to'lguncha quyiladi — qolgan qoldiq kerakli miqdorni beradi.";
      ui.tip(`Maslahat: ${idea} Bu holatdan yechimgacha kamida ${path.length} ta quyish.`);
    } else {
      (f === 'ariq' ? ariqBtn : conts[f]).classList.add('glow');
      ui.tip(f === 'ariq' ? 'Maslahat: keyingi quyish ariqdan boshlanadi. Qaysi ko\'zaga — o\'zingiz toping.' : `Maslahat: keyingi quyish ${from(jugs[f])} boshlanadi. Qayerga — o'zingiz toping.`);
    }
    return true;
  }


  conts.forEach((c, i) => (c.onclick = () => select(i)));
  if (ariqBtn) ariqBtn.onclick = () => select('ariq');
  render();
}

export { LEVELS };
