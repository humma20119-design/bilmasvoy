// Qo'qon — ko'prik va fonar: tungi dara, osma ko'prik, Xudoyorxon o'rdasi, fonar yorug'ligi. (SVU)
import { LEVELS, BEST, FASTEST, cross, solve, initial, isGoal, groupError, timeOf } from './bridge.js';
import { art } from './art.js';
import { shell, fx } from './common.js';

function stars() {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 60 }, (_, i) => `<circle cx="${(r() * 390).toFixed(1)}" cy="${(r() * 150).toFixed(1)}" r="${(0.4 + r() * 1.2).toFixed(2)}" fill="#fff" class="${i % 4 === 0 ? 'qq-twinkle' : ''}" style="animation-delay:${(r() * 3).toFixed(2)}s" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`).join('');
}

const PALACE = `
  <g transform="translate(118 92)">
    <rect x="0" y="22" width="154" height="44" fill="#2C2A3E"/>
    <rect x="52" y="0" width="50" height="66" fill="#34324A"/>
    <path d="M60 66 V26 Q77 10 94 26 V66Z" fill="#1E1C2C"/>
    <g fill="#3E8FA8" opacity=".75"><rect x="52" y="4" width="50" height="4"/><rect x="0" y="24" width="154" height="3"/></g>
    <rect x="-6" y="6" width="10" height="60" fill="#34324A"/><rect x="150" y="6" width="10" height="60" fill="#34324A"/>
    <path d="M-6 6 q5 -10 10 0Z M150 6 q5 -10 10 0Z" fill="#3E8FA8"/>
    <g fill="#FFC867" class="qq-windows">${[10, 26, 118, 134].map((x) => `<rect x="${x}" y="38" width="8" height="12" rx="4"/>`).join('')}<rect x="73" y="36" width="8" height="14" rx="4"/></g>
  </g>`;

const SCENE = `
<svg class="kv-bg" viewBox="0 0 390 565" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="qq-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0B1430"/><stop offset=".6" stop-color="#1E2B55"/><stop offset="1" stop-color="#3A3B66"/></linearGradient>
    <linearGradient id="qq-cliff" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5A5068"/><stop offset="1" stop-color="#2E2838"/></linearGradient>
    <linearGradient id="qq-gorge" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#14121E"/><stop offset=".5" stop-color="#0A0910"/><stop offset="1" stop-color="#16141F"/></linearGradient>
    <radialGradient id="qq-moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8DC"/><stop offset=".7" stop-color="#F3E6B0"/><stop offset="1" stop-color="#F3E6B0" stop-opacity="0"/></radialGradient>
    <filter id="qq-rock" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".05 .12" numOctaves="4" seed="5" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .14  0 0 0 .7 -.15" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="multiply"/></filter>
    <linearGradient id="qq-mist" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#A9B3D6" stop-opacity="0"/><stop offset=".5" stop-color="#A9B3D6" stop-opacity=".22"/><stop offset="1" stop-color="#A9B3D6" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="390" height="200" fill="url(#qq-sky)"/>
  ${stars()}
  <circle cx="320" cy="40" r="26" fill="url(#qq-moon)"/><circle cx="320" cy="40" r="15" fill="#FFF6D2"/><circle cx="327" cy="35" r="13" fill="#1A2550" opacity=".92"/>
  <path d="M0 120 L40 92 L70 108 L110 80 L150 104 L190 86 L240 110 L280 84 L320 100 L360 82 L390 96 L390 160 L0 160Z" fill="#232848"/>
  ${PALACE}
  <!-- narigi jarlik -->
  <path d="M0 150 Q100 140 200 148 T390 146 L390 196 Q300 210 200 202 T0 204Z" fill="url(#qq-cliff)" filter="url(#qq-rock)"/>
  <!-- dara -->
  <path d="M0 200 Q100 210 200 204 T390 200 L390 372 Q290 362 200 370 T0 366Z" fill="url(#qq-gorge)"/>
  <rect x="0" y="250" width="390" height="70" fill="url(#qq-mist)" class="qq-mist"/>
  <!-- osma ko'prik (perspektiva) -->
  <g>
    <path d="M150 372 L174 202 L216 202 L240 372Z" fill="#000" opacity=".25"/>
    ${Array.from({ length: 16 }, (_, i) => {
      const t = i / 15;
      const y = 370 - t * 166;
      const half = 46 - t * 24;
      return `<rect x="${195 - half}" y="${y - 4 + Math.sin(t * Math.PI) * 6}" width="${half * 2}" height="${7 - t * 3}" rx="1" fill="${i % 2 ? '#7A5532' : '#8A6038'}"/>`;
    }).join('')}
    <path d="M147 330 Q170 290 172 196 M243 330 Q220 290 218 196" stroke="#B89668" stroke-width="2" fill="none"/>
    <path d="M149 372 Q176 300 173 200 M241 372 Q214 300 217 200" stroke="#C9A877" stroke-width="2.6" fill="none"/>
    ${Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      const y = 368 - t * 164;
      const half = 46 - t * 24;
      return `<path d="M${195 - half} ${y} l-2 ${-30 + t * 14} M${195 + half} ${y} l2 ${-30 + t * 14}" stroke="#9C7A4E" stroke-width="1"/>`;
    }).join('')}
    <rect x="140" y="320" width="6" height="56" fill="#5A3D22"/><rect x="244" y="320" width="6" height="56" fill="#5A3D22"/>
    <rect x="168" y="186" width="4" height="22" fill="#5A3D22"/><rect x="218" y="186" width="4" height="22" fill="#5A3D22"/>
  </g>
  <!-- beri jarlik -->
  <path d="M0 366 Q90 356 200 368 T390 362 L390 565 L0 565Z" fill="url(#qq-cliff)" filter="url(#qq-rock)"/>
  <path d="M0 366 Q90 356 200 368 T390 362 L390 378 Q290 372 200 382 T0 380Z" fill="#7A6E86" opacity=".6"/>
  <g fill="#3E3650"><ellipse cx="40" cy="420" rx="16" ry="8"/><ellipse cx="350" cy="430" rx="18" ry="9"/><ellipse cx="60" cy="176" rx="10" ry="4"/></g>
</svg>`;

const LANTERN = `<svg viewBox="0 0 40 60" class="qq-lamp-art" aria-hidden="true">
  <path d="M20 2 v8" stroke="#3a2a14" stroke-width="2"/><path d="M12 10 h16 l-3 -4 h-10Z" fill="#6B4A1A"/>
  <rect x="9" y="10" width="22" height="30" rx="5" fill="#FFD36A"/><rect x="9" y="10" width="22" height="30" rx="5" fill="none" stroke="#6B4A1A" stroke-width="2.4"/>
  <path class="qq-flame" d="M20 16 q7 8 3 16 q-3 3 -6 0 q-4 -8 3 -16Z" fill="#FF9A2E"/>
  <path d="M10 40 h20 l3 5 h-26Z" fill="#6B4A1A"/>
</svg>`;

export function playBridge(el, ctx, levelId) {
  const level = LEVELS.find((l) => l.id === levelId);
  const best = BEST[level.id];
  const ids = Object.keys(level.people);
  let st = initial(level);
  let deck = []; // ko'prik boshida turganlar
  let busy = false;
  let history = [];
  const k = ids.length <= 4 ? 1.15 : ids.length <= 5 ? 1 : 0.88;

  const ui = shell(el, ctx, {
    city: "Qo'qon",
    index: LEVELS.indexOf(level),
    total: LEVELS.length,
    level,
    best,
    unit: "o'tish",
    goal: `Hammani ${level.limit} daqiqada narigi jarlikka o'tkazish (fonar moyi shuncha)`,
    notes: [`Ko'prikda ${level.cap} kishi, fonar bitta — fonarsiz o'tib bo'lmaydi`, "Birga o'tganlar sekinrog'ining tezligida yuradi"],
    rules: [
      ...(Object.values(level.people).some((p) => p.notAlone) ? [{ text: `${Object.values(level.people).find((p) => p.notAlone).name} ko'prikdan yolg'iz o'tmaydi`, short: `${Object.values(level.people).find((p) => p.notAlone).name} yolg'iz o'tmaydi` }] : []),
      ...(level.rules || []),
    ],
    howto: `Odamni bosing — u ko'prik boshiga chiqadi. Keyin «O'tish»ni bosing: ular fonar bilan narigi tomonga o'tadi. Fonar moyi ${level.limit} daqiqaga yetadi — undan oshsa, fonar o'chadi.`,
    ratio: 565 / 390,
    k,
    sceneClass: 'qq',
    winTitle: "Hamma o'tdi!",
    sceneHtml: `${SCENE}
      <div class="kv-bank far l" data-bank="1"></div><div class="kv-bank far r" data-bank="1r"></div>
      <div class="qq-deck at-0" data-deck><div class="qq-lamp" data-lamp>${LANTERN}</div><div class="qq-riders" data-riders></div></div>
      <div class="kv-bank near" data-bank="0"></div>
      <div class="qq-dark" data-dark></div>
      <div class="qq-oil" data-oil><span class="qq-oil-bar"><i></i></span><b data-oil-text></b></div>`,
    action: { label: "O'tish", run: go },
    record: () => ({ moves: history.map((h) => h.deck) }),
    hint,
    reset,
    solution: () => {
      const s = solve(level);
      let t = 0;
      return s.path.map((g, i) => {
        t += timeOf(level, g);
        return `${g.map((id) => level.people[id].name).join(' + ')} → ${i % 2 === 0 ? 'narigi tomonga' : 'qaytib keladi'} (${timeOf(level, g)} daq, jami ${t})`;
      });
    },
  });
  const { scene } = ui;
  const deckEl = el.querySelector('[data-deck]');
  const riders = el.querySelector('[data-riders]');
  const near = el.querySelector('[data-bank="0"]');
  const farL = el.querySelector('[data-bank="1"]');
  const farR = el.querySelector('[data-bank="1r"]');
  const bankEl = (side) => (side === 0 ? near : farL.children.length <= farR.children.length ? farL : farR);

  const toks = Object.fromEntries(
    ids.map((id, i) => {
      const p = level.people[id];
      const b = document.createElement('button');
      b.className = 'kv-tok tall';
      b.dataset.id = id;
      b.style.setProperty('--dl', `${(i * 0.71) % 4}s`);
      b.setAttribute('aria-label', `${p.name}, ${p.t} daqiqa`);
      b.innerHTML = `${art(p.art)}<span class="qq-time">${p.t}<small>daq</small></span><span class="kv-name">${ctx.esc(p.name)}</span>`;
      b.onclick = () => tap(id);
      return [id, b];
    }),
  );
  ids.forEach((id) => near.append(toks[id]));

  function moveTo(id, parent) {
    const t = toks[id];
    const a = t.getBoundingClientRect();
    parent.append(t);
    const b = t.getBoundingClientRect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    t.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'translate(0,0)' }], { duration: 300, easing: 'ease-out' });
  }

  function tap(id) {
    if (busy || ui.over()) return;
    if (deck.includes(id)) {
      deck = deck.filter((x) => x !== id);
      moveTo(id, bankEl(st.lamp));
    } else if (st.side[id] === st.lamp) {
      if (deck.length >= level.cap) {
        ctx.toast(`Ko'prikda faqat ${level.cap} kishi bo'ladi`);
        return fx.shake(deckEl, ctx);
      }
      deck.push(id);
      moveTo(id, riders);
    } else return ctx.toast("Fonar narigi tomonda");
    ctx.sfx('tap');
    ctx.haptic();
    clearGlow();
    updateTip();
  }

  const clearGlow = () => el.querySelectorAll('.kv-tok.glow').forEach((t) => t.classList.remove('glow'));
  function updateOil() {
    const left = level.limit - st.time;
    el.querySelector('[data-oil]').style.setProperty('--oil', String(Math.max(0, left / level.limit)));
    el.querySelector('[data-oil-text]').textContent = left >= 0 ? `Moy: ${left} daqiqa` : "Moy tugadi";
    el.querySelector('[data-oil]').classList.toggle('low', left >= 0 && left <= level.limit * 0.25);
  }
  function updateTip() {
    if (!deck.length) ui.tip("Odamlarni bosing — ko'prik boshiga chiqadi");
    else ui.tip(`Ko'prikda: ${deck.map((id) => level.people[id].name).join(', ')} — ${timeOf(level, deck)} daqiqa`);
  }
  function lightAt() {
    // Fonar yorug'ligi qayerda: ko'prik boshi qaysi tomonda bo'lsa
    scene.style.setProperty('--ly', st.lamp === 0 ? '72%' : '30%');
  }

  function go() {
    if (busy) return;
    const r = cross(level, st, deck);
    if (!r.ok) {
      ctx.toast(r.error);
      ctx.sfx('bad');
      return fx.shake(deckEl, ctx);
    }
    busy = true;
    history.push({ st, deck: [...deck] });
    ui.step();
    ctx.sfx('page');
    const mins = timeOf(level, deck);
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : Math.min(2600, 700 + mins * 140);
    deckEl.style.setProperty('--dur', `${dur}ms`);
    deckEl.classList.add('walking');
    deckEl.classList.remove(`at-${st.lamp}`);
    deckEl.classList.add(`at-${r.state.lamp}`);
    scene.style.setProperty('--ldur', `${dur}ms`);
    scene.style.setProperty('--ly', r.state.lamp === 0 ? '72%' : '30%');
    setTimeout(() => {
      deckEl.classList.remove('walking');
      const group = deck;
      st = r.state;
      deck = [];
      group.forEach((id) => moveTo(id, bankEl(st.side[id])));
      busy = false;
      updateOil();
      updateTip();
      if (r.dark) {
        scene.classList.add('out');
        return ui.fail({ title: "Fonar o'chdi!", text: `Moy ${level.limit} daqiqaga yetardi, siz esa ${st.time} daqiqa sarfladingiz`, advice: "Eng sekinlarni birga o'tkazib ko'ring — shunda ularning vaqti bir marta hisoblanadi." }, undo, reset);
      }
      if (isGoal(level, st)) return ui.win(`<p>Sarflangan vaqt: <b>${st.time}</b> daqiqa (moy ${level.limit} daqiqaga yetardi).</p>`);
    }, dur);
  }

  function layout() {
    deckEl.className = `qq-deck at-${st.lamp}`;
    ids.forEach((id) => {
      toks[id].getAnimations().forEach((a) => a.cancel());
      (deck.includes(id) ? riders : bankEl(st.side[id])).append(toks[id]);
    });
    scene.classList.remove('out');
    lightAt();
    updateOil();
    updateTip();
  }
  function undo() {
    const h = history.pop();
    if (!h) return reset();
    st = h.st;
    deck = h.deck;
    layout();
  }
  function reset() {
    st = initial(level);
    deck = [];
    history = [];
    ui.restartClock();
    scene.classList.remove('alarm', 'won', 'out');
    layout();
  }
  // Maslahat: 1-bosqich — g'oya, 2-bosqich — keyingi o'tishdagi bitta odam.
  function hint(stage) {
    if (busy) return false;
    const s = solve(level, st);
    if (!s || s.time > level.limit) return void ctx.toast("Bu holatdan vaqtga sig'ib bo'lmaydi — «Qaytadan» bosing");
    clearGlow();
    const g = s.path[0];
    const nm = (id) => level.people[id].name;
    if (stage === 1) {
      const ids = Object.keys(level.people).filter((id) => st.side[id] === st.lamp);
      const slow = [...ids].sort((a, b) => level.people[b].t - level.people[a].t).slice(0, 2);
      const idea =
        st.lamp === 1
          ? 'fonarni kim qaytarishi muhim — u keyin yana kerak bo\'ladi.'
          : g.length === 2 && slow.every((id) => g.includes(id))
            ? "eng sekin ikki kishini birga o'tkazsangiz, ularning vaqti bir marta hisoblanadi."
            : "har o'tishdan keyin fonar qaytib kelishi kerak — kim olib qaytishini oldindan rejalang.";
      ui.tip(`Maslahat: ${idea} Qolgan eng tez vaqt: ${s.time - st.time} daqiqa.`);
    } else {
      if (g.length > 1) {
        const who = [...g].sort((a, b) => level.people[b].t - level.people[a].t)[0]; // sekinrog'i
        toks[who].classList.add('glow');
        ui.tip(`Maslahat: endi ${nm(who)} o'tsin. Kim bilan — o'zingiz toping.`);
      } else ui.tip("Maslahat: endi bitta odam fonarni olib o'tadi. Kim — o'zingiz toping.");
    }
    return true;
  }


  layout();
}

export { LEVELS, FASTEST };
