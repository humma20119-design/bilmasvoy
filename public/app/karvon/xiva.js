// Xiva — aravalarni surish: Ichan qal'a ko'chalari, paxsa devorlar, katta g'ildirakli aravalar. (SVU)
import { LEVELS, BEST, step, isGoal, deadBox, solve, DIRS } from './carts.js';
import { shell, fx } from './common.js';
import { human } from './art.js';

// ------------------------------------------------------------------ fon (qal'a devori va minoralar)

const SKY_H = 120;
function skyline() {
  const battl = Array.from({ length: 24 }, (_, i) => `<path d="M${i * 17} 92 q8.5 -12 17 0Z" fill="#C8A574"/>`).join('');
  return `
    <rect width="390" height="${SKY_H}" fill="url(#xv-sky)"/>
    <g class="kv-clouds"><g class="kv-cloud" style="--d:80s"><ellipse cx="90" cy="24" rx="26" ry="7" fill="#fff" opacity=".8"/><ellipse cx="104" cy="19" rx="14" ry="8" fill="#fff" opacity=".85"/></g></g>
    <!-- Islom Xo'ja minorasi -->
    <g><path d="M322 96 L326 10 L338 10 L342 96Z" fill="#D9B98A"/><path d="M322 96 L326 10 L338 10 L342 96Z" fill="url(#kv-shade-h)"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M${322.5 + i * 0.5} ${88 - i * 10} H${341.5 - i * 0.5}" stroke="${i % 2 ? '#2E8FA0' : '#3D6E8A'}" stroke-width="${i % 3 ? 2 : 3}"/>`).join('')}
      <path d="M324 10 H340 L338 2 H326Z" fill="#C9A06A"/><path d="M326 2 q6 -8 12 0Z" fill="#35A0B0"/></g>
    <!-- Kalta Minor -->
    <g><path d="M210 98 L214 34 Q236 26 258 34 L262 98Z" fill="#2E8FA0"/>
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${211 + i * 0.6} ${90 - i * 11} H${261 - i * 0.6}" stroke="${['#E8E1CC', '#3D6E8A', '#7FC9D3'][i % 3]}" stroke-width="${i % 2 ? 4 : 2.4}"/>`).join('')}
      <path d="M210 98 L214 34 Q236 26 258 34 L262 98Z" fill="url(#kv-shade-h)"/>
      <ellipse cx="236" cy="33" rx="22" ry="5" fill="#C9A06A"/></g>
    <!-- gumbaz -->
    <g><rect x="64" y="66" width="70" height="32" fill="#D2B07C"/><path d="M74 68 q25 -38 50 0Z" fill="#35A0B0"/><path d="M74 68 q25 -38 50 0Z" fill="url(#kv-round)"/></g>
    <!-- qal'a devori -->
    <rect x="0" y="92" width="390" height="${SKY_H - 92}" fill="#C8A574"/>${battl}
    <rect x="0" y="92" width="390" height="${SKY_H - 92}" fill="url(#kv-shade-v)"/>
    <g fill="#B08A58"><ellipse cx="30" cy="104" rx="14" ry="18"/><ellipse cx="360" cy="104" rx="14" ry="18"/></g>`;
}

// ------------------------------------------------------------------ taxta (statik qism)

function board(map) {
  const S = 40;
  const W = map.w * S;
  const H = map.h * S;
  const cells = [];
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      const i = y * map.w + x;
      if (!map.floor.has(i) && !map.walls.has(i)) continue;
      if (map.walls.has(i)) continue;
      cells.push(`<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="url(#xv-stone)"/>`);
      if (map.goals.has(i))
        cells.push(`<g transform="translate(${x * S + 4} ${y * S + 4})"><rect width="${S - 8}" height="${S - 8}" rx="3" fill="#A8323A"/><rect x="3" y="3" width="${S - 14}" height="${S - 14}" rx="2" fill="none" stroke="#E8C35A" stroke-width="1.6"/>
          <path d="M${(S - 8) / 2} 7 l6 ${(S - 8) / 2 - 7} l-6 ${(S - 8) / 2 - 7} l-6 ${-(S - 8) / 2 + 7}Z" fill="#1F3E7A"/><circle cx="${(S - 8) / 2}" cy="${(S - 8) / 2}" r="3" fill="#E8C35A"/></g>`);
    }
  const walls = [];
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      const i = y * map.w + x;
      if (!map.walls.has(i)) continue;
      // Yoniq devor faqat polga tutashgan bo'lsa chiziladi (atrofdagi bo'shliq — qal'a)
      walls.push(`<g transform="translate(${x * S} ${y * S})">
        <rect width="${S}" height="${S}" fill="url(#xv-brick)"/>
        <rect width="${S}" height="${S * 0.72}" fill="#fff" opacity=".08"/>
        <rect y="${S * 0.72}" width="${S}" height="${S * 0.28}" fill="#000" opacity=".22"/>
        <rect width="${S}" height="2" fill="#fff" opacity=".25"/></g>`);
    }
  return `<svg class="xv-board-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="#8E6E48"/>
    ${cells.join('')}
    <rect width="${W}" height="${H}" fill="url(#xv-vign)"/>
    ${walls.join('')}
  </svg>`;
}

const CART = `<svg viewBox="0 0 100 90" class="xv-cart-art" aria-hidden="true">
  <ellipse cx="50" cy="84" rx="42" ry="5" fill="url(#kv-ground-shadow)"/>
  <path d="M4 52 L30 50" stroke="url(#kv-wood)" stroke-width="4" stroke-linecap="round"/>
  <rect x="22" y="34" width="70" height="22" rx="3" fill="url(#kv-wood)" filter="url(#kv-grain)"/>
  <path d="M22 41 H92 M22 48 H92" stroke="#4A2E16" stroke-width=".9" opacity=".7"/>
  <g filter="url(#kv-wool)"><ellipse cx="44" cy="30" rx="16" ry="11" fill="#F4EEE2"/><ellipse cx="68" cy="28" rx="17" ry="12" fill="#EFE7D8"/><ellipse cx="56" cy="20" rx="13" ry="9" fill="#F7F2E8"/></g>
  <path d="M30 32 q14 -8 28 0 M54 30 q12 -9 28 -1" stroke="#C9B89A" stroke-width="1.2" fill="none"/>
  <g class="xv-wheel" transform="translate(58 62)"><circle r="24" fill="none" stroke="#5E3B1E" stroke-width="5"/><circle r="24" fill="none" stroke="#8E5E33" stroke-width="2"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M0 0 L${(Math.cos((i * Math.PI) / 4) * 22).toFixed(1)} ${(Math.sin((i * Math.PI) / 4) * 22).toFixed(1)}" stroke="#7A4E2A" stroke-width="2.4"/>`).join('')}
    <circle r="5" fill="#4A2E16"/></g>
</svg>`;

// ------------------------------------------------------------------ o'yin

const DIR_UZ = { up: 'yuqoriga', down: 'pastga', left: 'chapga', right: "o'ngga" };
const ARROW = { up: 'M12 5 L19 13 H14 V19 H10 V13 H5Z', down: 'M12 19 L19 11 H14 V5 H10 V11 H5Z', left: 'M5 12 L13 5 V10 H19 V14 H13 V19Z', right: 'M19 12 L11 5 V10 H5 V14 H11 V19Z' };

export function playCarts(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const map = level.map;
  const best = BEST[level.id];
  let st = map.start;
  let busy = false;
  let history = [];
  let queue = [];
  let dirs = []; // server tekshiruvi uchun: bajarilgan qadamlar

  const ui = shell(el, ctx, {
    city: 'Xiva',
    index: LEVELS.indexOf(level),
    total: LEVELS.length,
    level,
    best,
    unit: 'qadam',
    goal: `Hamma aravalarni (${map.start.boxes.length} ta) gilam to'shalgan joylarga qo'yish`,
    notes: ['Aravani faqat itarish mumkin, tortib bo\'lmaydi', "Bir vaqtda faqat bitta aravani surish mumkin"],
    rules: [{ text: "Arava burchakka (yoki devor yonida boshqa arava bilan) tiqilsa — uni endi chiqarib bo'lmaydi", short: "Aravani burchakka tiqmang" }],
    howto: "Yo'nalish tugmalarini bosing yoki taxtani suring. Bo'sh katakni bossangiz, karvonboshi o'sha joyga o'zi boradi.",
    ratio: (SKY_H / 390) + map.h / map.w + 0.02,
    sceneClass: 'xv',
    winTitle: "Yo'l ochildi!",
    sceneHtml: `
      <svg class="kv-bg xv-sky" viewBox="0 0 390 ${SKY_H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="xv-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#92C9EA"/><stop offset="1" stop-color="#F2E2BE"/></linearGradient>
          <pattern id="xv-brick" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="#B98E5C"/><path d="M0 0 H20 M0 5 H20 M5 0 V5 M15 5 V10" stroke="#8E6A3E" stroke-width="1"/><rect x="1" y="1" width="3" height="3" fill="#CFA572" opacity=".6"/></pattern>
          <pattern id="xv-stone" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#CDBB9A"/><path d="M1 1 h8 v8 h-8Z M11 1 h8 v5 h-8Z M11 8 h8 v11 h-8Z M1 11 h8 v8 h-8Z" fill="#D9C9AA" stroke="#B5A07C" stroke-width=".8"/></pattern>
          <radialGradient id="xv-vign" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
        </defs>
        ${skyline()}
      </svg>
      <div class="xv-board" data-board style="--w:${map.w};--h:${map.h}">
        ${board(map)}
        <div class="xv-layer" data-layer></div>
      </div>`,
    dockExtra: `<div class="xv-pad">${['left', 'up', 'down', 'right'].map((d) => `<button class="kv-btn ghost" data-dir="${d}" aria-label="${DIR_UZ[d]}"><svg viewBox="0 0 24 24"><path d="${ARROW[d]}"/></svg></button>`).join('')}</div>`,
    action: { label: 'Bekor qilish', run: undo },
    record: () => ({ moves: dirs }),
    hint,
    reset,
    solution: () => {
      // Ketma-ket bir xil yo'nalishlarni birlashtirib o'qishga qulay qilamiz
      const path = solve(map);
      const out = [];
      let s0 = map.start;
      for (const d of path) {
        const r = step(map, s0, d);
        const word = `${DIR_UZ[d]}${r.pushed ? ' (surish)' : ''}`;
        const last = out[out.length - 1];
        if (last && last.word === word) last.n += 1;
        else out.push({ word, n: 1 });
        s0 = r.state;
      }
      return out.map((x) => `${x.n > 1 ? `${x.n} marta ` : ''}${x.word}`);
    },
  });
  const { scene } = ui;
  const boardEl = el.querySelector('[data-board]');
  const layer = el.querySelector('[data-layer]');

  // Harakatlanuvchi qismlar: karvonboshi va aravalar
  const pos = (i) => ({ x: i % map.w, y: Math.floor(i / map.w) });
  const place = (node, i) => {
    const { x, y } = pos(i);
    node.style.setProperty('--x', x);
    node.style.setProperty('--y', y);
  };
  const player = document.createElement('div');
  player.className = 'xv-player';
  player.innerHTML = human({ robe: 'url(#kv-stripe-b)', belt: '#2A6E55', hat: 'salla', beard: 'full', beardColor: '#3A2618' });
  let carts = map.start.boxes.map((b) => {
    const n = document.createElement('div');
    n.className = 'xv-cart';
    n.innerHTML = CART;
    layer.append(n);
    return { node: n, at: b };
  });
  layer.append(player);

  function draw() {
    place(player, st.player);
    // Aravalar tartibi saqlansin: har biri qaysi katakda ekanini kuzatamiz
    carts.forEach((c) => {
      place(c.node, c.at);
      c.node.classList.toggle('home', map.goals.has(c.at));
      c.node.style.zIndex = String(10 + pos(c.at).y);
    });
    player.style.zIndex = String(10 + pos(st.player).y);
    const left = st.boxes.filter((b) => !map.goals.has(b)).length;
    ui.tip(left ? `Joyiga qo'yilmagan arava: ${left} ta` : '');
  }

  function syncCarts(r) {
    if (r.pushed) carts.find((c) => c.at === r.from).at = r.to;
  }

  function move(dir) {
    if (busy || ui.over()) return false;
    const r = step(map, st, dir);
    if (!r.ok) {
      ctx.sfx('bad');
      fx.shake(player, null);
      if (r.error !== 'Devor') ctx.toast(r.error);
      return false;
    }
    history.push({ st, carts: carts.map((c) => c.at) });
    dirs.push(dir);
    st = r.state;
    syncCarts(r);
    ui.step();
    player.classList.toggle('flip', dir === 'left');
    if (r.pushed) {
      ctx.sfx('tap');
      ctx.haptic('medium');
      const c = carts.find((x) => x.at === r.to);
      c.node.classList.remove('roll');
      void c.node.offsetWidth;
      c.node.classList.add('roll');
    }
    draw();
    if (isGoal(map, st)) {
      queue = [];
      setTimeout(() => ui.win(), 250);
      return true;
    }
    const dead = r.pushed ? deadBox(map, st) : null;
    if (dead !== null) {
      queue = [];
      carts.find((c) => c.at === dead)?.node.classList.add('stuck');
      ui.fail({ title: 'Arava tiqilib qoldi!', text: "Arava burchakka (yoki boshqa arava bilan devor yoniga) tiqilib qoldi — uni endi hech kim chiqara olmaydi", advice: "Aravani surishdan oldin: uni keyin qaysi tomondan itarasiz?" }, undo, reset);
      return false;
    }
    return true;
  }

  // Bo'sh katakka avtomatik borish (aravalarni surmasdan)
  function walkTo(target) {
    const prev = new Map([[st.player, null]]);
    const q = [st.player];
    while (q.length) {
      const c = q.shift();
      if (c === target) break;
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        const x = (c % map.w) + dx;
        const y = Math.floor(c / map.w) + dy;
        const n = y * map.w + x;
        if (x < 0 || y < 0 || x >= map.w || y >= map.h || !map.floor.has(n) || st.boxes.includes(n) || prev.has(n)) continue;
        prev.set(n, { c, d });
        q.push(n);
      }
    }
    if (!prev.has(target)) return ctx.toast("U yerga aravalar orasidan o'tib bo'lmaydi");
    const path = [];
    for (let c = target; prev.get(c); c = prev.get(c).c) path.unshift(prev.get(c).d);
    run(path);
  }

  function run(dirs) {
    queue = [...dirs];
    const tick = () => {
      if (!queue.length || !el.isConnected) return;
      const d = queue.shift();
      if (move(d)) setTimeout(tick, 110);
      else queue = [];
    };
    tick();
  }

  function undo() {
    const h = history.pop();
    if (!h) return;
    dirs.pop();
    queue = [];
    st = h.st;
    carts.forEach((c, i) => {
      c.at = h.carts[i];
      c.node.classList.remove('stuck');
    });
    draw();
  }

  function reset() {
    queue = [];
    st = map.start;
    history = [];
    dirs = [];
    carts.forEach((c, i) => {
      c.at = map.start.boxes[i];
      c.node.classList.remove('stuck');
    });
    ui.restartClock();
    scene.classList.remove('alarm', 'won');
    draw();
  }

  // Maslahat: 1-bosqich — g'oya, 2-bosqich — keyingi qaysi arava suriladi (yo'nalishi aytilmaydi).
  function hint(stage) {
    if (busy) return false;
    const path = solve(map, st);
    if (!path) return void ctx.toast("Bu holatdan yechim yo'q — «Bekor qilish» yoki «Qaytadan»");
    let s0 = st;
    let push = null;
    for (const d of path) {
      const r = step(map, s0, d);
      s0 = r.state;
      if (r.pushed) {
        push = r;
        break;
      }
    }
    if (stage === 1 || !push) {
      ui.tip(`Maslahat: aravani burchakka yoki devor yoniga tiqib qo'ymang — u yerdan qaytarib bo'lmaydi. Ba'zan avval boshqa aravaga yo'l ochish kerak. Yechimgacha kamida ${path.length} qadam.`);
    } else {
      const c = carts.find((x) => x.at === push.from);
      c?.node.classList.add('glow');
      setTimeout(() => c?.node.classList.remove('glow'), 3000);
      ui.tip("Maslahat: keyingi surish yaltirab turgan aravaga tegishli. Qaysi tomonga — o'zingiz toping.");
    }
    return true;
  }


  // Boshqarish: tugmalar, klaviatura, surish (swipe), katakni bosish
  el.querySelectorAll('[data-dir]').forEach((b) => (b.onclick = () => (ctx.haptic(), move(b.dataset.dir))));
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const onKey = (e) => {
    if (!el.isConnected) return removeEventListener('keydown', onKey);
    if (keys[e.key] && document.getElementById('sheet').hidden) {
      e.preventDefault();
      move(keys[e.key]);
    }
  };
  addEventListener('keydown', onKey);
  let touch = null;
  boardEl.addEventListener('pointerdown', (e) => (touch = { x: e.clientX, y: e.clientY }));
  boardEl.addEventListener('pointerup', (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    touch = null;
    if (Math.hypot(dx, dy) > 24) return move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    // bosish: qaysi katak?
    const r = boardEl.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * map.w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * map.h);
    const i = y * map.w + x;
    const p = pos(st.player);
    if (Math.abs(x - p.x) + Math.abs(y - p.y) === 1) return move(x > p.x ? 'right' : x < p.x ? 'left' : y > p.y ? 'down' : 'up');
    if (map.floor.has(i) && !st.boxes.includes(i) && i !== st.player) walkTo(i);
  });
  draw();
}

export { LEVELS };
