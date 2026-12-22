// Jonli Bilmasvoy — maktab formasidagi qahramon (SVG). Kayfiyat: -2 (xafa) … 3 (juda xursand).
// Harakatlar CSS'da (app.css, ".bv"): ko'z qisish, nafas olish, o'ylaganda qalam chertish,
// xursand bo'lganda yulduzchalar, xafa bo'lganda ko'z yoshi. "Harakatni kamaytirish" sozlamasi hurmat qilinadi.


const MOUTHS = {
  '-2': `<path d="M50 73 Q60 64 70 73" class="bv-line"/>`,
  '-1': `<path d="M51 71 Q60 66 69 71" class="bv-line"/>`,
  0: `<path d="M52 70 Q56 67.5 60 70 T68 70" class="bv-line"/>`,
  1: `<path d="M50 66 Q60 76 70 66" class="bv-line"/>`,
  2: `<path d="M48 65 Q60 81 72 65 Z" fill="#8E2A3B" class="bv-line"/><path d="M54 73 Q60 78 66 73 Q60 70 54 73Z" fill="#F27C8A"/>`,
  3: `<path d="M46 63 Q60 85 74 63 Z" fill="#8E2A3B" class="bv-line"/><path d="M53 74 Q60 80 67 74 Q60 70 53 74Z" fill="#F27C8A"/>`,
};

const BROWS = {
  sad: `<path d="M41 42 L54 37" class="bv-line"/><path d="M66 37 L79 42" class="bv-line"/>`,
  think: `<path d="M41 39 Q47 35 54 38" class="bv-line"/><path d="M66 35 Q72 30 79 34" class="bv-line"/>`,
  happy: `<path d="M41 38 Q47 33 54 37" class="bv-line"/><path d="M66 37 Q72 33 79 38" class="bv-line"/>`,
};

function eyes(m) {
  if (m >= 3) {
    // Ko'zlari kulgidan qisilgan: ^ ^
    return `<g class="bv-eyes"><path d="M40 54 Q48 45 56 54" class="bv-line" stroke-width="3"/><path d="M64 54 Q72 45 80 54" class="bv-line" stroke-width="3"/></g>`;
  }
  const eye = (cx) =>
    `<ellipse cx="${cx}" cy="52" rx="8.5" ry="${m <= -2 ? 8 : 9.5}" fill="#fff" class="bv-line" stroke-width="2"/>` +
    `<g class="bv-pupil"><circle cx="${cx}" cy="53" r="4.6" fill="#1B2350"/><circle cx="${cx + 1.6}" cy="51.2" r="1.5" fill="#fff"/></g>`;
  return `<g class="bv-eyes">${eye(48)}${eye(72)}</g>`;
}

function extras(m) {
  if (m === 0) {
    // O'ylayapti: fikr pufakchalari
    return `<g class="bv-think"><circle cx="98" cy="22" r="3" /><circle cx="105" cy="12" r="4.2" /><circle cx="113" cy="2" r="5.4" /></g>`;
  }
  if (m === -1) return `<path class="bv-sweat" d="M88 34 q4 7 0 10 q-4 -3 0 -10Z" fill="#7FB3FF"/>`;
  if (m <= -2) return `<path class="bv-tear" d="M77 62 q3.5 6 0 9 q-3.5 -3 0 -9Z" fill="#7FB3FF"/>`;
  if (m >= 2) {
    const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"/>`;
    return `<g class="bv-spark">${star(16, 22, 1)}${star(104, 18, 1.3)}${star(108, 46, 0.8)}</g>`;
  }
  return '';
}

/**
 * Bilmasvoy rasmi (SVG matni).
 * opts: { mood = 0, head = false (faqat bosh — sarlavha uchun), label = 'Bilmasvoy' }
 */
export function bilmasvoy({ mood = 0, head = false, label = 'Bilmasvoy' } = {}) {
  const m = Math.max(-2, Math.min(3, Math.round(mood)));
  const brows = m < 0 ? BROWS.sad : m === 0 ? BROWS.think : BROWS.happy;
  const view = head ? '14 6 92 92' : '0 -8 120 160';
  const body = head
    ? ''
    : `<g class="bv-body">
        <path d="M28 152 Q28 106 60 101 Q92 106 92 152 Z" fill="#FFFFFF" class="bv-line"/>
        <path d="M33 152 Q35 112 51 105 L60 124 L69 105 Q85 112 87 152 Z" fill="#2F55C8" class="bv-line"/>
        <path d="M56.5 104 L63.5 104 L62 110 L65 129 L60 135 L55 129 L58 110 Z" fill="#D7263D" class="bv-line" stroke-width="1.6"/>
        <path d="M47 100 L58 109 L55 98" fill="#fff" class="bv-line" stroke-width="1.8"/>
        <path d="M73 100 L62 109 L65 98" fill="#fff" class="bv-line" stroke-width="1.8"/>
        <g class="bv-book">
          <rect x="6" y="110" width="28" height="34" rx="3" fill="#FFFFFF" class="bv-line" transform="rotate(-10 20 127)"/>
          <path d="M11 119 L29 116 M11 125 L29 122 M11 131 L25 129" stroke="#9FB4E8" stroke-width="1.6" transform="rotate(-10 20 127)"/>
          <path d="M9 116 L9 140" stroke="#F08A8A" stroke-width="1.6" transform="rotate(-10 20 127)"/>
          <circle cx="30" cy="132" r="6" fill="#FFE0B5" class="bv-line"/>
        </g>
        <g class="bv-hand">
          <path d="M96 128 L112 92" stroke="#F2A33A" stroke-width="6" stroke-linecap="round"/>
          <path d="M112 92 L115 85" stroke="var(--bv-ink,#22306E)" stroke-width="3" stroke-linecap="round"/>
          <path d="M97 126 L100 120" stroke="#F6C9A0" stroke-width="6" stroke-linecap="butt"/>
          <circle cx="95" cy="129" r="6.5" fill="#FFE0B5" class="bv-line"/>
        </g>
      </g>`;
  return `<svg class="bv mood-${m < 0 ? `n${-m}` : m}${head ? ' bv-head-only' : ''}" viewBox="${view}" role="img" aria-label="${label}">
    <style>.bv-line{stroke:var(--bv-ink,#22306E);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;fill:none}</style>
    ${body}
    <g class="bv-head">
      <circle cx="24" cy="56" r="6.5" fill="#FFE0B5" class="bv-line"/>
      <circle cx="96" cy="56" r="6.5" fill="#FFE0B5" class="bv-line"/>
      <circle cx="60" cy="54" r="36" fill="#FFE0B5" class="bv-line" stroke-width="2.6"/>
      <path d="M26 46 Q30 16 60 16 Q90 16 94 46 Q84 30 70 32 Q64 22 54 30 Q40 26 26 46 Z" fill="var(--bv-hair,#2A2F57)"/>
      <path d="M58 18 Q62 4 74 8 Q66 9 66 17" fill="none" stroke="var(--bv-hair,#2A2F57)" stroke-width="4" stroke-linecap="round"/>
      ${brows}
      ${eyes(m)}
      <circle cx="38" cy="64" r="5" fill="#F7A1A1" opacity=".55"/>
      <circle cx="82" cy="64" r="5" fill="#F7A1A1" opacity=".55"/>
      <path d="M59 58 Q61 61 58 62" class="bv-line" stroke-width="1.8"/>
      ${MOUTHS[m]}
    </g>
    <g fill="#9AA6C8">${head && m >= 2 ? '' : extras(m)}</g>
  </svg>`;
}

/** Bilmasvoyning shu darsdagi unvoni bo'yicha o'qituvchi muhri (nishon). */
export function stamp(text, sub) {
  return `<svg class="stamp" viewBox="0 0 100 100" role="img" aria-label="${text}">
    <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="4"/>
    <circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/>
    <path transform="translate(50 42) scale(.72) translate(-50 -44)" d="M50 22 L56 38 L73 38 L59 48 L64 65 L50 55 L36 65 L41 48 L27 38 L44 38 Z" fill="currentColor"/>
    <text x="50" y="73" text-anchor="middle" font-size="12.5" font-weight="800" fill="currentColor" font-family="Nunito, sans-serif">${sub || ''}</text>
  </svg>`;
}
