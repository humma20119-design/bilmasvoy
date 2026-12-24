// Samarqand — daryodan o'tish: sahna, sal, qahramonlarni bosib boshqarish. (SVU)
import { LEVELS, BEST, cross, solve, initial, isGoal } from './river.js';
import { art, WIDE, SMALL } from './art.js';
import { shell, fx } from './common.js';

// ------------------------------------------------------------------ sahna (fon)

const REGISTAN = `
  <g transform="translate(196 40) scale(1.22)">
    <g fill="#C9A77A"><rect x="0" y="12" width="40" height="22"/><rect x="48" y="8" width="44" height="26"/><rect x="100" y="12" width="40" height="22"/></g>
    <g fill="#B68E5E"><rect x="13" y="16" width="14" height="18" rx="7"/><rect x="62" y="12" width="16" height="22" rx="8"/><rect x="113" y="16" width="14" height="18" rx="7"/></g>
    <g fill="#2E8FA0"><path d="M14 16 q6 -10 12 0Z M63 12 q7 -12 14 0Z M114 16 q6 -10 12 0Z"/></g>
    <g fill="#3FB3C2"><ellipse cx="44" cy="10" rx="7" ry="7"/><ellipse cx="96" cy="8" rx="8" ry="8"/></g>
    <g fill="#C9A77A"><rect x="-4" y="0" width="5" height="34"/><rect x="39" y="0" width="5" height="34"/><rect x="92" y="-2" width="5" height="36"/><rect x="139" y="0" width="5" height="34"/></g>
    <g fill="#2E8FA0"><rect x="-4" y="2" width="5" height="3"/><rect x="39" y="2" width="5" height="3"/><rect x="92" y="0" width="5" height="3"/><rect x="139" y="2" width="5" height="3"/></g>
    <rect x="-6" y="-4" width="152" height="40" fill="#D6E6EE" opacity=".22"/>
  </g>`;

function poplar(x, y, h, c = '#4E7A3A') {
  return `<g><path d="M${x} ${y} l0 ${-h * 0.15}" stroke="#5A4128" stroke-width="2"/>
    <path d="M${x} ${y - h} Q${x + 7} ${y - h * 0.6} ${x + 5} ${y - h * 0.12} Q${x} ${y - h * 0.05} ${x - 5} ${y - h * 0.12} Q${x - 7} ${y - h * 0.6} ${x} ${y - h}Z" fill="${c}"/>
    <path d="M${x} ${y - h} Q${x + 7} ${y - h * 0.6} ${x + 5} ${y - h * 0.12} Q${x} ${y - h * 0.05} ${x - 5} ${y - h * 0.12} Q${x - 7} ${y - h * 0.6} ${x} ${y - h}Z" fill="url(#kv-shade-h)"/></g>`;
}
function tree(x, y, r, c = '#5E8F3E') {
  return `<g><path d="M${x} ${y} l-1 ${-r * 1.1} M${x} ${y - r * 0.7} l${r * 0.4} ${-r * 0.4}" stroke="#5A4128" stroke-width="${r * 0.22}" stroke-linecap="round"/>
    <circle cx="${x - r * 0.5}" cy="${y - r * 1.3}" r="${r * 0.7}" fill="${c}"/><circle cx="${x + r * 0.45}" cy="${y - r * 1.4}" r="${r * 0.75}" fill="${c}"/>
    <circle cx="${x}" cy="${y - r * 1.9}" r="${r * 0.75}" fill="${c}"/>
    <circle cx="${x - r * 0.1}" cy="${y - r * 1.6}" r="${r * 1.35}" fill="url(#kv-round)" opacity=".8"/></g>`;
}
function reeds(x, y, n, flip = 1) {
  return `<g stroke="#6F8A3A" stroke-width="1.4" fill="none" stroke-linecap="round">${Array.from({ length: n }, (_, i) => `<path d="M${x + i * 3 * flip} ${y} q${2 * flip} -10 ${(i % 2 ? 6 : -2) * flip} -${16 + (i % 3) * 5}"/>`).join('')}</g>
    <g fill="#8A6A3A">${Array.from({ length: Math.ceil(n / 2) }, (_, i) => `<ellipse cx="${x + i * 6 * flip + 4 * flip}" cy="${y - 20 - (i % 2) * 4}" rx="1.4" ry="4"/>`).join('')}</g>`;
}

// Paxsa uy: tekis tom, yog'och ayvon, eshik
function house(x, y, k = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <rect x="-30" y="-24" width="60" height="26" fill="#D9BC8C"/><rect x="-30" y="-24" width="60" height="26" fill="url(#kv-shade-h)"/>
    <rect x="-33" y="-28" width="66" height="5" fill="#A88457"/><rect x="-33" y="-28" width="66" height="2" fill="#C9A472"/>
    <rect x="-28" y="-23" width="22" height="24" fill="#8E6A42" opacity=".35"/>
    <g fill="url(#kv-wood)"><rect x="-28" y="-23" width="2.4" height="24"/><rect x="-17" y="-23" width="2.4" height="24"/><rect x="-7" y="-23" width="2.4" height="24"/></g>
    <rect x="6" y="-16" width="9" height="17" rx="1" fill="#6E4A26"/><rect x="19" y="-16" width="7" height="7" fill="#3E5A6A"/>
    <path d="M19 -12.5 h7 M22.5 -16 v7" stroke="#D9BC8C" stroke-width=".8"/>
  </g>`;
}
function camel(x, y, k = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">
    <ellipse cx="0" cy="4" rx="34" ry="5" fill="url(#kv-ground-shadow)"/>
    <path d="M-30 2 Q-32 -10 -20 -14 Q-12 -26 0 -20 Q8 -30 18 -20 Q28 -18 30 -6 Q32 2 24 4Z" fill="#C79A5E"/>
    <path d="M-30 2 Q-32 -10 -20 -14 Q-12 -26 0 -20 Q8 -30 18 -20 Q28 -18 30 -6 Q32 2 24 4Z" fill="url(#kv-shade-v)"/>
    <path d="M-24 -10 Q-34 -22 -36 -34 Q-38 -42 -46 -40 Q-52 -38 -50 -33 Q-44 -34 -42 -28 Q-40 -16 -30 -4Z" fill="#C49458"/>
    <path d="M-50 -33 q-4 1 -5 4 q4 2 8 0" fill="#B38450"/><circle cx="-44" cy="-36" r="1.1" fill="#2A1A0C"/>
    <rect x="-8" y="-26" width="22" height="8" rx="2" fill="#C2273A"/><path d="M-6 -22 h18" stroke="#E2B24A" stroke-width="1.6" stroke-dasharray="2.4 1.6"/>
    <path d="M-6 -18 l-2 10 M12 -18 l2 10" stroke="#7A2A1E" stroke-width="1.4"/>
  </g>`;
}
const tulips = (pts) => pts.map(([x, y, c]) => `<g><path d="M${x} ${y} v-7" stroke="#4E7A2E" stroke-width="1.1"/><path d="M${x - 2.6} ${y - 7} q0 -5 2.6 -5.4 q2.6 .4 2.6 5.4 q-2.6 1.6 -5.2 0Z" fill="${c}"/></g>`).join('');
const vines = () => Array.from({ length: 4 }, (_, i) => `<path d="M${36 + i * 4} ${168 - i * 9} L${150 - i * 6} ${166 - i * 9}" stroke="#4F7A32" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="5 2.5"/>`).join('');

const SCENE = `
<svg class="kv-bg" viewBox="0 34 390 546" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sq-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8CC8EC"/><stop offset=".7" stop-color="#D7ECF4"/><stop offset="1" stop-color="#F6E9CC"/></linearGradient>
    <radialGradient id="sq-sun" cx=".12" cy=".05" r=".6"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".95"/><stop offset=".3" stop-color="#FFE9A8" stop-opacity=".35"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
    <linearGradient id="sq-far" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9DBA6A"/><stop offset=".6" stop-color="#7FA34C"/><stop offset="1" stop-color="#C8B07A"/></linearGradient>
    <linearGradient id="sq-water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4E9FB0"/><stop offset=".35" stop-color="#2D7F95"/><stop offset=".75" stop-color="#1F6A82"/><stop offset="1" stop-color="#2A7A8C"/></linearGradient>
    <linearGradient id="sq-near" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#D9C18A"/><stop offset=".25" stop-color="#9DB45E"/><stop offset="1" stop-color="#6E9140"/></linearGradient>
    <linearGradient id="sq-mount1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9FB6C9"/><stop offset="1" stop-color="#C9D8E2"/></linearGradient>
    <linearGradient id="sq-mount2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7E9AAE"/><stop offset="1" stop-color="#B2C6CF"/></linearGradient>
    <filter id="sq-grass" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".9 .25" numOctaves="3" seed="9" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .2  0 0 0 0 .05  0 0 0 .6 -.1" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
    </filter>
    <filter id="sq-sand" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .45 -.05" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
    </filter>
    <pattern id="sq-ripple" width="60" height="18" patternUnits="userSpaceOnUse">
      <path d="M0 9 q7 -5 15 0 t15 0 t15 0 t15 0" stroke="#fff" stroke-opacity=".22" stroke-width="1.3" fill="none"/>
    </pattern>
  </defs>
  <rect width="390" height="250" fill="url(#sq-sky)"/>
  <rect width="390" height="250" fill="url(#sq-sun)"/>
  <g class="kv-clouds">
    <g class="kv-cloud" style="--d:70s"><ellipse cx="80" cy="30" rx="30" ry="9" fill="#fff" opacity=".85"/><ellipse cx="98" cy="25" rx="18" ry="10" fill="#fff" opacity=".9"/><ellipse cx="66" cy="27" rx="14" ry="8" fill="#fff" opacity=".8"/></g>
    <g class="kv-cloud" style="--d:95s;--o:-40s"><ellipse cx="260" cy="20" rx="26" ry="7" fill="#fff" opacity=".75"/><ellipse cx="275" cy="16" rx="14" ry="8" fill="#fff" opacity=".8"/></g>
  </g>
  <path d="M0 74 L30 52 L58 64 L92 40 L128 60 L160 46 L200 62 L236 42 L280 58 L318 38 L352 56 L390 44 L390 90 L0 90Z" fill="url(#sq-mount1)"/>
  <path d="M0 84 L40 66 L76 78 L118 60 L150 76 L196 64 L250 80 L296 62 L340 76 L390 64 L390 96 L0 96Z" fill="url(#sq-mount2)" opacity=".85"/>
  ${REGISTAN}
  <path d="M0 86 Q120 78 200 86 T390 84 L390 236 L0 236Z" fill="url(#sq-far)" filter="url(#sq-grass)"/>
  ${poplar(18, 104, 52, '#57813F')}${poplar(30, 100, 44, '#4E7A3A')}${tree(70, 100, 12, '#6A9446')}${poplar(352, 102, 50, '#57813F')}${poplar(366, 106, 58, '#4E7A3A')}${tree(318, 98, 11, '#6A9446')}
  ${vines()}
  ${house(296, 132, 0.9)}${house(240, 118, 0.62)}
  ${tulips([[60, 196, '#D8323C'], [72, 204, '#E8505A'], [118, 200, '#D8323C'], [286, 200, '#E8505A'], [300, 206, '#D8323C'], [330, 198, '#F0B23A']])}
  <path d="M0 220 Q100 212 200 222 T390 218 L390 240 L0 240Z" fill="#C8AE72" filter="url(#sq-sand)"/>
  <rect y="232" width="390" height="166" fill="url(#sq-water)"/>
  <rect x="-60" y="232" width="510" height="166" fill="url(#sq-ripple)" class="kv-ripple"/>
  <g class="kv-glints" fill="#fff"><ellipse cx="70" cy="262" rx="16" ry="1.4" opacity=".5"/><ellipse cx="300" cy="300" rx="22" ry="1.6" opacity=".4"/><ellipse cx="120" cy="352" rx="18" ry="1.3" opacity=".35"/><ellipse cx="250" cy="380" rx="12" ry="1.2" opacity=".4"/></g>
  <path d="M0 232 Q100 240 200 234 T390 236 L390 244 Q290 250 200 242 T0 240Z" fill="#000" opacity=".12"/>
  ${reeds(8, 244, 6)}${reeds(380, 246, 6, -1)}
  <path d="M0 392 Q90 384 200 392 T390 388 L390 620 L0 620Z" fill="url(#sq-near)" filter="url(#sq-grass)"/>
  <path d="M0 392 Q90 384 200 392 T390 388 L390 412 Q300 402 200 410 T0 408Z" fill="#D4BC86" filter="url(#sq-sand)"/>
  ${reeds(6, 400, 7)}${reeds(384, 398, 7, -1)}
  ${camel(46, 446, 0.85)}${camel(346, 452, 0.78, -1)}
  <g transform="translate(300 430)"><path d="M-14 0 q14 -8 28 0 l-3 10 h-22Z" fill="#8C2A2E"/><path d="M-14 0 q14 -8 28 0" stroke="#E2B24A" stroke-width="1.4" fill="none"/><path d="M-10 4 h20" stroke="#E2B24A" stroke-dasharray="2 2"/></g>
  <g transform="translate(96 440)" class="kv-fire"><path d="M-10 4 l20 -4 M-10 0 l20 4" stroke="#5A3A1E" stroke-width="3" stroke-linecap="round"/><path class="kv-flame" d="M0 -16 q8 8 4 16 q-4 3 -8 0 q-4 -8 4 -16Z" fill="#F2A33A"/><path class="kv-flame f2" d="M0 -9 q4 5 2 9 q-2 2 -4 0 q-2 -5 2 -9Z" fill="#FFE07A"/><circle cx="0" cy="-4" r="16" fill="#FFB84A" opacity=".16"/></g>
  ${tulips([[150, 470, '#D8323C'], [162, 478, '#E8505A'], [232, 474, '#F0B23A'], [246, 468, '#D8323C']])}
  <g fill="#8E8778"><ellipse cx="40" cy="418" rx="9" ry="5"/><ellipse cx="54" cy="422" rx="6" ry="3.6"/><ellipse cx="340" cy="420" rx="10" ry="5"/></g>
  <g fill="url(#kv-round)"><ellipse cx="40" cy="418" rx="9" ry="5"/><ellipse cx="340" cy="420" rx="10" ry="5"/></g>
  <!-- iskala (yog'och taxta) ikkala qirg'oqda -->
  <g><rect x="160" y="384" width="70" height="16" fill="url(#kv-wood)" filter="url(#kv-grain)"/><path d="M160 392 h70" stroke="#4A2E16" stroke-width=".8"/><rect x="164" y="398" width="4" height="10" fill="#4A2E16"/><rect x="222" y="398" width="4" height="10" fill="#4A2E16"/></g>
  <g><rect x="166" y="226" width="58" height="10" fill="url(#kv-wood)" filter="url(#kv-grain)"/><rect x="170" y="234" width="3" height="7" fill="#4A2E16"/><rect x="217" y="234" width="3" height="7" fill="#4A2E16"/></g>
</svg>`;

const RAFT = (cap) => {
  const w = cap > 2 ? 230 : 170;
  const logs = Array.from({ length: 5 }, (_, i) => `<rect x="4" y="${4 + i * 9}" width="${w - 8}" height="10" rx="5" fill="url(#kv-wood)"/><ellipse cx="${w - 6}" cy="${9 + i * 9}" rx="3.4" ry="4.4" fill="#C79A63"/><ellipse cx="${w - 6}" cy="${9 + i * 9}" rx="1.6" ry="2.2" fill="#8E5E33"/>`).join('');
  return `<svg class="kv-raft-art" viewBox="0 0 ${w} 56" aria-hidden="true">
    <g filter="url(#kv-grain)">${logs}</g>
    <g stroke="#C9A867" stroke-width="2.2"><path d="M22 2 v50 M${w / 2} 2 v50 M${w - 26} 2 v50"/></g>
    <g stroke="#8C6E3A" stroke-width="1" opacity=".8"><path d="M22 2 v50 M${w / 2} 2 v50 M${w - 26} 2 v50" stroke-dasharray="2 3"/></g>
    <path d="M${w - 12} 30 L${w + 40} 50" stroke="url(#kv-wood)" stroke-width="4" stroke-linecap="round" class="kv-oar"/>
  </svg>`;
};

// ------------------------------------------------------------------ o'yin ekrani

export function playRiver(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const best = BEST[level.id];
  const ids = Object.keys(level.cast);
  let st = initial(level);
  let raft = []; // salda turganlar
  let busy = false;
  let history = []; // bekor qilish uchun

  const k = ids.length <= 4 ? 1.25 : ids.length <= 6 ? 1 : ids.length <= 8 ? 0.9 : 0.8;
  const ui = shell(el, ctx, {
    city: 'Samarqand',
    index: LEVELS.indexOf(level),
    total: LEVELS.length,
    level,
    best,
    unit: 'suzish',
    goal: "Hammani narigi (yuqoridagi) qirg'oqqa o'tkazish",
    notes: level.notes,
    rules: level.rules,
    howto: 'Qahramonni bosing — salga chiqadi, yana bossangiz — tushadi.',
    ratio: 546 / 390,
    k,
    winTitle: "Hamma o'tdi!",
    sceneHtml: `${SCENE}
      <div class="kv-bank far l" data-bank="1"></div><div class="kv-bank far r" data-bank="1r"></div>
      <div class="kv-raft at-0" data-raft style="--cap:${level.cap}"><div class="kv-deck" data-deck></div>${RAFT(level.cap)}<div class="kv-reflect">${RAFT(level.cap)}</div></div>
      <div class="kv-bank near" data-bank="0"></div>`,
    action: { label: 'Suzish', run: go },
    record: () => ({ moves: history.map((h) => h.raft) }),
    hint,
    reset,
    solution: () => solve(level).map((rs, i) => `${rs.map((id) => level.cast[id].name).join(' + ')} → ${i % 2 === 0 ? "narigi qirg'oqqa" : 'orqaga'}`),
  });
  const { scene } = ui;
  const raftEl = el.querySelector('[data-raft]');
  const deck = el.querySelector('[data-deck]');
  const near = el.querySelector('[data-bank="0"]');
  const farL = el.querySelector('[data-bank="1"]');
  const farR = el.querySelector('[data-bank="1r"]');
  // Narigi qirg'oqda o'rta joy sal uchun bo'sh qoladi: tushganlar chap va o'ng tomonga bo'linadi.
  const bankEl = (side) => (side === 0 ? near : farL.children.length <= farR.children.length ? farL : farR);

  const token = (id) => {
    const c = level.cast[id];
    const kind = WIDE.has(c.art) ? 'wide' : SMALL.has(c.art) ? 'small' : 'tall';
    const b = document.createElement('button');
    b.className = `kv-tok ${kind}`;
    b.dataset.id = id;
    b.style.setProperty('--dl', `${(id.length * 0.37 + ids.indexOf(id) * 0.73) % 4}s`);
    b.setAttribute('aria-label', c.name);
    b.innerHTML = `${art(c.art)}<span class="kv-name">${ctx.esc(c.name)}${c.weight ? ` · ${c.weight} kg` : ''}${c.rows ? ' <i class="oar" title="Salni boshqaradi"></i>' : ''}</span>`;
    b.onclick = () => tap(id);
    return b;
  };
  const toks = Object.fromEntries(ids.map((id) => [id, token(id)]));
  ids.forEach((id) => near.append(toks[id]));

  // Qahramonni bir joydan boshqasiga sakratib o'tkazish (FLIP)
  function moveTo(id, parent) {
    const t = toks[id];
    const a = t.getBoundingClientRect();
    parent.append(t);
    const b = t.getBoundingClientRect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    t.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 34}px)`, offset: 0.5 }, { transform: 'translate(0,0)' }],
      { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' },
    );
  }

  function tap(id) {
    if (busy || ui.over()) return;
    if (raft.includes(id)) {
      raft = raft.filter((x) => x !== id);
      moveTo(id, bankEl(st.boat));
      ctx.sfx('tap');
    } else if (st.side[id] === st.boat) {
      if (raft.length >= level.cap) {
        ctx.toast(`Salda faqat ${level.cap} o'rin bor`);
        return fx.shake(raftEl, ctx);
      }
      raft.push(id);
      moveTo(id, deck);
      ctx.sfx('tap');
    } else {
      ctx.toast("Sal narigi qirg'oqda");
      return;
    }
    ctx.haptic();
    clearGlow();
    updateTip();
  }

  function updateTip() {
    if (!raft.length) ui.tip("Qahramonni bosing — salga chiqadi, so'ng «Suzish»");
    else ui.tip(`Salda: ${raft.map((id) => level.cast[id].name).join(', ')}${level.maxWeight ? ` (${raft.reduce((t, id) => t + (level.cast[id].weight || 0), 0)} kg)` : ''}`);
  }
  const clearGlow = () => el.querySelectorAll('.kv-tok.glow').forEach((t) => t.classList.remove('glow'));

  function go() {
    if (busy) return;
    const r = cross(level, st, raft);
    if (!r.ok) {
      ctx.toast(r.error);
      ctx.sfx('bad');
      return fx.shake(raftEl, ctx);
    }
    busy = true;
    history.push({ st, raft: [...raft] });
    ui.step();
    ctx.sfx('page');
    ctx.haptic('medium');
    raftEl.classList.add('moving');
    raftEl.classList.remove(`at-${st.boat}`);
    raftEl.classList.add(`at-${r.state.boat}`);
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 1500;
    setTimeout(() => {
      raftEl.classList.remove('moving');
      st = r.state;
      busy = false;
      if (r.broken) return broken(r.broken);
      if (isGoal(level, st)) return ui.win();
      updateTip();
    }, dur);
  }

  function broken(b) {
    const [a, v] = b.who;
    const ta = toks[a];
    const tv = toks[v];
    if (ta && tv && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ra = ta.getBoundingClientRect();
      const rv = tv.getBoundingClientRect();
      ta.animate(
        [{ transform: 'translate(0,0)' }, { transform: `translate(${(rv.left - ra.left) * 0.6}px, ${(rv.top - ra.top) * 0.6 - 20}px) scale(1.08)` }, { transform: `translate(${(rv.left - ra.left) * 0.45}px, ${(rv.top - ra.top) * 0.45}px)` }],
        { duration: 700, easing: 'ease-out', fill: 'forwards' },
      );
      tv.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], { duration: 600, delay: 300 });
    }
    ui.fail(
      { text: b.rule.text, where: b.where === 'sal' ? 'salda' : `${b.where} qirg'oqda`, advice: 'Oldindan bir-ikki qadamni o\'ylab ko\'ring: kim kim bilan qolyapti?' },
      undo,
      reset,
    );
  }

  function layout() {
    raftEl.className = `kv-raft at-${st.boat}`;
    ids.forEach((id) => {
      toks[id].getAnimations().forEach((x) => x.cancel());
      (raft.includes(id) ? deck : bankEl(st.side[id])).append(toks[id]);
    });
    updateTip();
  }

  function undo() {
    const h = history.pop();
    if (!h) return reset();
    st = h.st;
    raft = h.raft;
    layout();
  }

  function reset() {
    st = initial(level);
    raft = [];
    history = [];
    ui.restartClock();
    scene.classList.remove('alarm', 'won');
    layout();
  }

  // Maslahat: 1-bosqich — qoida/yo'nalish, 2-bosqich — keyingi suzishdagi bitta qahramon. Javobni to'liq bermaydi.
  function hint(stage) {
    if (busy) return false;
    const path = solve(level, st);
    if (!path) return void ctx.toast("Bu holatdan yechim yo'q — qaytadan boshlang");
    const next = path[0];
    const back = st.boat === 1;
    const nm = (id) => level.cast[id].name;
    clearGlow();
    if (stage === 1) {
      const idea = back
        ? next.length > 1
          ? "Bu safar qaytishda salda ikki kishi bo'lsin — kimnidir orqaga olib kelish kerak."
          : "Qaytishga bitta eshkakchi yetadi. Narigi qirg'oqda kim bilan kim qolishini tekshiring."
        : "Narigi qirg'oqqa olib o'tgan kishingiz u yerda kim bilan qolishini oldindan o'ylang.";
      ui.tip(`Maslahat: ${idea} Bu holatdan yechimgacha kamida ${path.length} ta suzish.`);
    } else {
      if (next.length > 1) {
        const who = next.find((id) => !level.cast[id].rows) || next[0]; // eshkakchi emas — topish qiyinrog'i
        toks[who].classList.add('glow');
        ui.tip(`Maslahat: keyingi suzishda salda ${nm(who)} bo'lsin. Sherigini o'zingiz toping.`);
      } else ui.tip("Maslahat: keyingi suzishda salda faqat bitta kishi bo'ladi. Qaysi eshkakchi — o'zingiz toping.");
    }
    return true;
  }


  updateTip();
}

export { LEVELS };
