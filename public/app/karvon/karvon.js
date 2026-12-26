// «Ipak yo'li karvoni» — Izquvar'dan keyingi ikkinchi o'yin. Xarita, shaharlar, darajalar. (SVU)
//
// Har bir shaharda boshqa turdagi rejalashtirish jumbog'i. Darajalar ketma-ket ochiladi,
// keyingi shahar oldingisining hamma darajasi yechilgach ochiladi. Natija S.karvon'da saqlanadi.

import { DEFS } from './art.js';
import { stars3 } from './common.js';
import { rewardOf } from './score.js';
import { playRiver, LEVELS as RIVER } from './samarqand.js';
import { playJugs, LEVELS as JUGS } from './buxoro.js';
import { playCarts, LEVELS as CARTS } from './xiva.js';
import { playBridge, LEVELS as BRIDGE } from './qoqon.js';
import { playScale, LEVELS as SCALE } from './toshkent.js';
import { BEST as B_RIVER } from './river.js';
import { BEST as B_JUGS } from './jugs.js';
import { BEST as B_CARTS } from './carts.js';
import { BEST as B_BRIDGE } from './bridge.js';
import { SECTIONS as RASAD, playOptics } from './rasadxona.js';
import { SECTIONS as MEN, playMen } from './menkimman.js';

export const CITIES = [
  {
    id: 'samarqand',
    name: 'Samarqand',
    puzzle: "Daryodan o'tish",
    intro: "Karvon Zarafshon bo'yiga yetdi. Ko'prik yo'q — bitta sal bor. Kim kim bilan qolishi mumkinligini o'ylab, hammani narigi qirg'oqqa o'tkazing.",
    levels: RIVER,
    play: playRiver,
    unit: 'suzish',
    best: (l) => B_RIVER[l.id],
    at: [205, 212],
  },
  { id: 'buxoro', name: 'Buxoro', puzzle: "Ariq va ko'zalar", intro: "Buxoroda suv qadrli. O'lchov chizig'i yo'q ko'zalar bilan aniq miqdorda suv o'lchang, bo'ling va dalalarga taqsimlang.", levels: JUGS, play: playJugs, unit: 'quyish', best: (l) => B_JUGS[l.id], at: [150, 192] },
  { id: 'xiva', name: 'Xiva', puzzle: "Ichan qal'a ko'chalari", intro: "Ichan qal'aning tor ko'chalari aravalar bilan to'lib ketgan. Aravalarni belgilangan joylarga surib, karvonga yo'l oching. Aravani faqat itarish mumkin — tortib bo'lmaydi.", levels: CARTS, play: playCarts, unit: 'qadam', best: (l) => B_CARTS[l.id], at: [66, 150] },
  { id: 'qoqon', name: "Qo'qon", puzzle: "Ko'prik va fonar", intro: "Tun. Daradan o'tadigan osma ko'prikdan faqat fonar bilan o'tish mumkin, fonar esa bitta. Har kim o'z tezligida yuradi, fonar moyi esa oz.", levels: BRIDGE, play: playBridge, unit: "o'tish", best: (l) => B_BRIDGE[l.id], at: [322, 148] },
  { id: 'toshkent', name: 'Toshkent', puzzle: 'Zargarning tarozisi', intro: "Karvonning so'nggi manzili. Zargar tangalar orasidan soxtasini topishni so'radi — tarozidan bir necha marta foydalanish mumkin, xolos. Taxmin o'tmaydi: zargar har safar siz uchun eng noqulay natijani ko'rsatadi.", levels: SCALE, play: playScale, unit: 'tortish', best: (l) => l.k, at: [252, 112] },
  // Uchinchi bob: Ulug'bek rasadxonasi (Ipak yo'li tugagach ochiladi)
  ...RASAD.map((sec, i) => ({
    id: sec.id,
    name: sec.name,
    puzzle: sec.puzzle,
    intro: sec.intro,
    levels: sec.levels,
    play: playOptics,
    unit: 'yoqish',
    best: () => 1,
    chapter: 'rasad',
    sub: (l) => `${l.sol.length} ta narsa · nur ${3} marta yoqiladi`,
    lead:
      i === 0
        ? "Inspektor SVU: «Karvon manzilga yetdi. Endi Samarqanddagi Ulug'bek rasadxonasiga bor. U yerda nur ko'rinmaydi — oynalarni xayolda hisoblab qo'yasan, nurni esa faqat uch marta yoqish mumkin.»"
        : null,
  })),
  // To'rtinchi bob: «Men kimman?» — rasadxona tugagach ochiladi
  ...MEN.map((sec, i) => ({ id: sec.id, name: sec.name, puzzle: sec.puzzle, intro: sec.intro, levels: sec.levels, play: playMen, unit: 'qadam', best: (l) => l.best, chapter: 'men', lead: i === 0 ? "Inspektor SVU: «Endi eng g'alati ish: aybdorni emas, o'zingni topasan. Kimligingni hech kim aytmaydi, uni boshqalarning munosabatidan bilib olasan.»" : null, sub: (l) => `${l.cand?.length || l.n} nomzod · ${l.seers?.length || l.m} jonivor · ${l.k} qadam` })),
];

const STAR_ICON = '<svg viewBox="0 0 24 24" class="kv-star on inline"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';
const BACK_ICON = '<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19"/></svg>';
/** Karvon yuqori paneli: Izquvar tangalari o'rniga — yig'ilgan yulduzlar. */
export function kvTop(esc, small, title, right = '') {
  return `<div class="topbar kv-top"><button class="back" data-act="back" aria-label="Orqaga">${BACK_ICON}</button>
    <div class="where"><small>${esc(small)}</small><b>${esc(title)}</b></div>${right}</div>`;
}

const allLevels = () => CITIES.filter((c) => !c.chapter).flatMap((c) => c.levels.map((l) => ({ city: c, level: l })));

export function karvon(ctx) {
  const K = () => {
    const S = ctx.S;
    if (!S.karvon) S.karvon = { levels: {} };
    return S.karvon;
  };
  const progress = (id) => K().levels[id] || null;
  const saveProgress = (id, v) => {
    K().levels[id] = v;
    ctx.save();
  };
  const cityDone = (c) => c.levels.length > 0 && c.levels.every((l) => progress(l.id)?.done);
  // Egasining sinov rejimida (/statistika tugmasi) hamma bo'lim va darajalar ochiq
  const cityOpen = (i) => i === 0 || Boolean(ctx.teacher?.()) || (!CITIES[i].draft && cityDone(CITIES[i - 1]));
  const levelOpen = (city, j) => j === 0 || Boolean(ctx.teacher?.()) || Boolean(progress(city.levels[j - 1].id)?.done);
  const cityOf = (levelId) => CITIES.find((c) => c.levels.some((l) => l.id === levelId));
  const nextLevel = (levelId) => {
    const c0 = cityOf(levelId);
    const list = CITIES.filter((c) => Boolean(c.draft) === Boolean(c0.draft)).flatMap((c) => c.levels);
    return list[list.findIndex((l) => l.id === levelId) + 1]?.id || null;
  };
  const openLevel = (levelId) => ctx.go({ screen: 'kv-play', level: levelId });
  // Birinchi marta yechilganda — Izquvar'dagidek tajriba va tanga (unvon o'sishda davom etadi)
  function reward(levelId, starsN, first) {
    if (!first) return '';
    const ci = CITIES.findIndex((c) => c.levels.some((l) => l.id === levelId));
    const li = CITIES[ci].levels.findIndex((l) => l.id === levelId);
    const { xp, coins } = rewardOf(ci, li, starsN);
    ctx.award(xp, coins);
    return `<p class="kv-reward">+${xp} tajriba · +${coins} tanga</p>`;
  }
  const sub = {
    ...ctx,
    reward,
    done: (id, log) => ctx.kvDone?.(id, log),
    progress,
    saveProgress,
    nextLevel,
    openLevel,
    back: () => ctx.back(),
  };

  function ensureDefs() {
    if (!document.getElementById('kv-defs')) {
      const d = document.createElement('div');
      d.id = 'kv-defs';
      d.innerHTML = DEFS;
      document.body.prepend(d);
    }
  }

  function totals() {
    const list = allLevels();
    const done = list.filter((x) => progress(x.level.id)?.done).length;
    const starsN = list.reduce((t, x) => t + (progress(x.level.id)?.stars || 0), 0);
    return { done, total: list.length, stars: starsN };
  }

  // ---------------------------------------------------------------- xarita
  function mapSvg() {
    const cur = CITIES.findIndex((c, i) => cityOpen(i) && !cityDone(c));
    const here = CITIES[cur >= 0 ? cur : 0].at;
    const route = 'M205 212 Q178 210 150 192 Q110 168 66 150 Q120 96 210 92 Q280 96 322 148 Q300 120 252 112';
    return `<svg class="kv-map" viewBox="0 0 360 260" role="img" aria-label="Ipak yo'li xaritasi">
      <defs>
        <radialGradient id="mp-parch" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#F7E8C6"/><stop offset=".7" stop-color="#EBD39F"/><stop offset="1" stop-color="#C9A465"/></radialGradient>
        <filter id="mp-tex" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="11" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .14  0 0 0 .5 -.12" result="g"/>
          <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
        </filter>
        <pattern id="mp-dunes" width="14" height="8" patternUnits="userSpaceOnUse"><path d="M0 6 q3.5 -4 7 0 t7 0" stroke="#B48A4A" stroke-width=".7" fill="none" opacity=".55"/></pattern>
      </defs>
      <rect x="4" y="4" width="352" height="252" rx="10" fill="url(#mp-parch)" filter="url(#mp-tex)"/>
      <rect x="10" y="10" width="340" height="240" rx="7" fill="none" stroke="#8A5E2A" stroke-width="1.2" opacity=".6"/>
      <rect x="14" y="14" width="332" height="232" rx="5" fill="none" stroke="#8A5E2A" stroke-width=".5" opacity=".5" stroke-dasharray="2 3"/>
      <!-- Orol dengizi va daryolar -->
      <path d="M30 40 Q50 26 72 34 Q86 46 80 66 Q66 82 46 76 Q28 66 30 40Z" fill="#9CC3C9" stroke="#5E8C93" stroke-width="1"/>
      <path d="M38 50 q12 -8 26 -2 M40 62 q14 -6 28 0" stroke="#fff" stroke-opacity=".5" fill="none"/>
      <path d="M72 72 Q90 110 96 140 Q112 172 140 196 Q170 222 220 232 Q260 240 300 236" stroke="#5E8C93" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M78 52 Q120 60 170 64 Q220 66 262 92 Q296 112 336 128" stroke="#5E8C93" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M190 218 Q170 214 150 196" stroke="#5E8C93" stroke-width="1.4" fill="none" opacity=".8"/>
      <!-- Qizilqum -->
      <rect x="96" y="96" width="120" height="70" fill="url(#mp-dunes)" opacity=".9"/>
      <text x="150" y="132" text-anchor="middle" class="mp-label">Qizilqum</text>
      <!-- Tog'lar -->
      ${[
        [290, 196],
        [306, 186],
        [322, 196],
        [338, 184],
        [276, 170],
        [300, 70],
        [318, 62],
        [336, 72],
        [236, 238],
        [258, 230],
      ]
        .map(([x, y]) => `<path d="M${x - 9} ${y + 8} L${x} ${y - 6} L${x + 9} ${y + 8}" fill="#D9BE8A" stroke="#8A5E2A" stroke-width="1"/><path d="M${x} ${y - 6} L${x + 9} ${y + 8} L${x + 2} ${y + 8}Z" fill="#8A5E2A" opacity=".35"/>`)
        .join('')}
      <!-- Karvon yo'li -->
      <path d="${route}" stroke="#7A2A1E" stroke-width="2.2" fill="none" stroke-dasharray="5 4" stroke-linecap="round" opacity=".85"/>
      ${CITIES.map((c, i) => {
        if (!c.at) return '';
        const [x, y] = c.at;
        const open = cityOpen(i);
        const done = cityDone(c);
        return `<g class="mp-city${open ? '' : ' locked'}" data-city="${c.id}" transform="translate(${x} ${y})">
          <circle r="13" fill="#F7E8C6" stroke="#7A2A1E" stroke-width="1.6"/>
          <path d="M-7 5 h14 v-5 h-14Z" fill="${open ? '#C9A77A' : '#B8A98A'}"/><path d="M-5 0 q5 -9 10 0Z" fill="${open ? '#2E8FA0' : '#8E8E86'}"/>
          <rect x="-9.5" y="-6" width="2.4" height="11" fill="${open ? '#C9A77A' : '#B8A98A'}"/><rect x="7.1" y="-6" width="2.4" height="11" fill="${open ? '#C9A77A' : '#B8A98A'}"/>
          ${done ? '<circle cx="10" cy="-10" r="5.5" fill="#1F7A5C"/><path d="M7.6 -10 l1.8 1.8 l3.2 -3.6" stroke="#fff" stroke-width="1.6" fill="none"/>' : ''}
          ${open ? '' : '<rect x="6" y="-14" width="9" height="8" rx="1.5" fill="#7A6A52"/><path d="M8 -14 v-2.5 a2.5 2.5 0 0 1 5 0 v2.5" stroke="#7A6A52" stroke-width="1.4" fill="none"/>'}
          <text y="26" text-anchor="middle" class="mp-name">${c.name}</text>
        </g>`;
      }).join('')}
      <!-- Tuya (karvon turgan joy) -->
      <g transform="translate(${here[0] - 14} ${here[1] - 40}) scale(.36)"><g class="mp-camel">
        <path d="M8 40 Q4 22 16 18 Q22 16 24 24 L26 40 Q34 26 44 26 Q52 18 58 26 Q66 22 70 30 Q80 30 82 42 Q84 54 74 58 L74 76 L68 76 L68 60 L36 60 L36 76 L30 76 L30 58 Q22 54 22 46 L14 44 Q10 46 8 40Z" fill="#B4844A" stroke="#6E4A22" stroke-width="2"/>
        <path d="M44 28 q8 -10 14 -2 M58 26 q8 -6 12 4" stroke="#6E4A22" stroke-width="2" fill="none"/>
        <rect x="40" y="30" width="22" height="10" rx="3" fill="#C8283A"/>
      </g></g>
      <!-- Kompas -->
      <g transform="translate(36 214)"><circle r="16" fill="none" stroke="#8A5E2A" stroke-width="1"/><path d="M0 -15 L4 0 L0 15 L-4 0Z" fill="#8A5E2A"/><path d="M-15 0 L0 4 L15 0 L0 -4Z" fill="#B48A4A"/><text y="-19" text-anchor="middle" class="mp-label">Sh</text></g>
      <text x="180" y="30" text-anchor="middle" class="mp-title">Ipak yo'li</text>
    </svg>`;
  }

  function mapScreen(el) {
    ensureDefs();
    const t = totals();
    el.classList.add('kv', 'kv-home');
    el.innerHTML = `
      ${kvTop(ctx.esc, "Ikkinchi o'yin", "Ipak yo'li karvoni", `<div class="kv-chip"><span>${STAR_ICON} <b>${t.stars}</b></span></div>`)}
      <div class="kv-intro">
        ${t.done === t.total ? `<p class="kv-final"><b>Karvon Toshkentga yetib keldi!</b> Siz Buyuk Ipak yo'lining besh shahridagi barcha ${t.total} ta jumboqni yechdingiz. Yulduzlarni ko'paytirish uchun darajalarni qayta o'ynashingiz mumkin.</p>` : ''}
        <p>Karvon Samarqanddan yo'lga chiqdi. Har bir shaharda yangi turdagi jumboq kutadi — bu yerda bir qadam emas, <b>butun reja</b> kerak bo'ladi. Har bir daraja kompyuter topgan eng qisqa yechim bilan solishtiriladi.</p>
        <div class="kv-total">${t.done}/${t.total} daraja yechildi</div>
      </div>
      <div class="kv-mapwrap">${mapSvg()}</div>
      <div class="kv-cities">
        ${CITIES.map((c, i) => {
          const open = cityOpen(i);
          const n = c.levels.filter((l) => progress(l.id)?.done).length;
          const st = c.levels.reduce((s, l) => s + (progress(l.id)?.stars || 0), 0);
          const soon = !c.levels.length;
          return `<button class="kv-city${open && !soon ? '' : ' locked'}" data-open-city="${c.id}">
            <span class="kv-no">${i + 1}</span>
            <span class="kv-ct"><b>${c.name}</b><small>${c.puzzle}${soon ? ' · tez orada' : open ? ` · ${n}/${c.levels.length} · ★ ${st}/${c.levels.length * 3}` : ` · oldingi shaharni tugating`}</small></span>
          </button>`;
        }).join('')}
      </div>`;
    const openCity = (id) => {
      const i = CITIES.findIndex((c) => c.id === id);
      const c = CITIES[i];
      if (!c.levels.length) return ctx.toast(`${c.name} — tez orada qo'shiladi`);
      if (!cityOpen(i)) return ctx.toast(`Avval «${CITIES[i - 1].name}»dagi barcha darajalarni yeching`);
      ctx.haptic();
      ctx.go({ screen: 'kv-city', city: id });
    };
    el.querySelectorAll('[data-open-city]').forEach((b) => (b.onclick = () => openCity(b.dataset.openCity)));
    el.querySelectorAll('.mp-city').forEach((g) => (g.onclick = () => openCity(g.dataset.city)));
  }

  // ---------------------------------------------------------------- shahar
  function cityScreen(el, ui) {
    ensureDefs();
    const c = CITIES.find((x) => x.id === ui.city);
    el.classList.add('kv');
    el.innerHTML = `
      ${kvTop(ctx.esc, "Ipak yo'li karvoni", c.name, `<div class="kv-chip"><span>${STAR_ICON} <b>${c.levels.reduce((s, l) => s + (progress(l.id)?.stars || 0), 0)}</b><small>/${c.levels.length * 3}</small></span></div>`)}
      <div class="kv-intro"><p><b>${c.puzzle}.</b> ${ctx.esc(c.intro)}</p></div>
      <ol class="kv-levels">
        ${c.levels
          .map((l, j) => {
            const p = progress(l.id);
            const open = levelOpen(c, j);
            return `<li><button class="kv-level${p?.done ? ' done' : open ? '' : ' locked'}${l.boss ? ' boss' : ''}" ${open ? `data-level="${l.id}"` : 'disabled'}>
              <span class="kv-no">${j + 1}</span>
              <span class="kv-ct"><b>${open ? ctx.esc(l.title) : 'Yopiq daraja'}</b><small>${open ? ctx.esc(l.story) : 'Oldingi darajani yeching'}</small></span>
              ${p?.done ? `<span class="kv-lstars">${stars3(p.stars)}</span>` : ''}
            </button></li>`;
          })
          .join('')}
      </ol>`;
    el.querySelectorAll('[data-level]').forEach((b) => (b.onclick = () => (ctx.haptic(), openLevel(b.dataset.level))));
  }

  function playScreen(el, ui) {
    ensureDefs();
    const c = cityOf(ui.level);
    ctx.kvStart?.(ui.level, Boolean(progress(ui.level)?.done));
    c.play(el, sub, ui.level);
  }

  return {
    screens: { karvon: mapScreen, 'kv-city': cityScreen, 'kv-play': playScreen },
    backOf(ui) {
      if (ui.screen === 'kv-play') return { screen: 'home', scrollTo: cityOf(ui.level).id };
      if (ui.screen === 'kv-city') return { screen: 'karvon' };
      if (ui.screen === 'karvon') return { screen: 'home' };
      return null;
    },
    totals,
    /** Tayyor boblar; sinovdagi (draft) bobni faqat egasi ko'radi. */
    get cities() {
      return ctx.teacher?.() ? CITIES : CITIES.filter((c) => !c.draft);
    },
    progress,
    cityOpen,
    levelOpen,
    openLevel,
    /** Birinchi yechilmagan (ochiq) daraja — bosh sahifadagi "Yangi ish" uchun. */
    nextOpen() {
      for (let i = 0; i < CITIES.length; i++) {
        const c = CITIES[i];
        if (!cityOpen(i)) return null;
        const j = c.levels.findIndex((l) => !progress(l.id)?.done);
        if (j >= 0) return { city: c, level: c.levels[j], index: i, j };
      }
      return null;
    },
  };
}
