// Izquvar — rasmlar (SVG): gumonlanuvchi portreti, voqea joyi xonasi va kichik belgilar.
import { COLORS } from './content.js';

const SKIN = ['#F6D5B5', '#E8B98F', '#C98E62', '#9A6644'];
const HAIR = ['#2B2222', '#5A3A22', '#8A5A2B', '#1E1E2A'];
const INK = '#1D2733';

const colorHex = (id) => COLORS.find((c) => c.id === id)?.hex || '#888';

/**
 * Gumonlanuvchi portreti (polaroid ichidagi rasm). Belgilar aniq ko'rinadigan qilib chiziladi:
 * ko'zoynak — katta yumaloq ramka, bosh kiyim — do'ppi (erkak) yoki beret (ayol), sharf — yo'l-yo'l, kiyim — rang.
 */
export function portrait(s, { size = 120, crossed = false } = {}) {
  const skin = SKIN[s.skin % SKIN.length];
  const hair = HAIR[s.hair % HAIR.length];
  const shirt = colorHex(s.color);
  const hairBack = s.male
    ? ''
    : `<path d="M30 52 Q28 92 36 106 L84 106 Q92 92 90 52 Q60 30 30 52Z" fill="${hair}"/>`;
  const hairFront = s.male
    ? `<path d="M37 47 Q40 26 60 25 Q80 26 83 47 Q76 38 64 39 Q52 35 44 42 Q40 44 37 47Z" fill="${hair}"/>`
    : `<path d="M35 52 Q36 26 60 25 Q84 26 85 52 Q80 38 68 36 Q60 44 46 40 Q40 44 35 52Z" fill="${hair}"/>`;
  const brows = s.face === 1 ? 'M46 45 L55 47 M65 47 L74 45' : s.face === 2 ? 'M46 47 Q50 43 55 46 M65 46 Q70 43 74 47' : 'M46 46 L55 46 M65 46 L74 46';
  const mouth = s.face === 2 ? 'M53 68 Q60 72 67 68' : s.face === 1 ? 'M54 69 L66 68' : 'M53 67 Q60 73 67 67';
  const glasses = s.glasses
    ? `<g fill="rgba(255,255,255,.25)" stroke="${INK}" stroke-width="2.6"><circle cx="50.5" cy="54" r="8"/><circle cx="69.5" cy="54" r="8"/></g><path d="M58.5 54 L61.5 54 M42.5 53 L37 50 M77.5 53 L83 50" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
    : '';
  const hat = !s.hat
    ? ''
    : s.male
      ? // do'ppi: qora asos va oq bodomcha naqshlar
        `<path d="M36 41 Q38 20 60 19 Q82 20 84 41 Z" fill="#1E2230"/><path d="M36 41 L84 41" stroke="#1E2230" stroke-width="4"/>` +
        `<g fill="#F4F1E8"><path d="M46 37 q2 -8 7 -6 q-3 3 -2 6z"/><path d="M58 35 q2 -9 7 -7 q-3 4 -2 7z"/><path d="M70 37 q2 -8 7 -6 q-3 3 -2 6z"/></g>`
      : `<ellipse cx="57" cy="31" rx="29" ry="11" fill="#7A2E5A" transform="rotate(-8 57 31)"/><circle cx="56" cy="20" r="3.2" fill="#7A2E5A"/>`;
  const scarf = s.scarf
    ? `<g><path d="M41 84 Q60 96 79 84 L82 93 Q60 106 38 93 Z" fill="#F2EFE6" stroke="${INK}" stroke-width="1.6"/>` +
      `<path d="M47 89 L49 98 M56 92 L57 101 M65 92 L64 101 M73 89 L71 98" stroke="#C2273A" stroke-width="3"/>` +
      `<path d="M70 95 L76 118 L66 118 Z" fill="#F2EFE6" stroke="${INK}" stroke-width="1.6"/><path d="M70 104 L73 104 M69 110 L74 110" stroke="#C2273A" stroke-width="3"/></g>`
    : '';
  const cross = crossed
    ? `<g stroke="#C2273A" stroke-width="7" stroke-linecap="round" opacity=".88"><path d="M16 16 L104 112"/><path d="M104 16 L16 112"/></g>`
    : '';
  return `<svg viewBox="0 0 120 128" width="${size}" height="${(size * 128) / 120}" role="img" aria-label="${s.name}: ${describe(s)}">
    <rect width="120" height="128" fill="#DCE3E8"/>
    <path d="M0 96 L120 96 L120 128 L0 128Z" fill="#C9D2D8"/>
    ${hairBack}
    <path d="M20 128 Q22 92 60 88 Q98 92 100 128 Z" fill="${shirt}"/>
    <path d="M52 80 L68 80 L67 92 Q60 96 53 92 Z" fill="${skin}"/>
    <path d="M50 90 L60 100 L70 90" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <ellipse cx="60" cy="56" rx="23" ry="27" fill="${skin}"/>
    <ellipse cx="37" cy="58" rx="4" ry="6" fill="${skin}"/><ellipse cx="83" cy="58" rx="4" ry="6" fill="${skin}"/>
    ${hairFront}
    <path d="${brows}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <circle cx="51" cy="54.5" r="2.6" fill="${INK}"/><circle cx="69" cy="54.5" r="2.6" fill="${INK}"/>
    <path d="M60 57 Q62 62 58 63" stroke="rgba(0,0,0,.35)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="${mouth}" stroke="#8A3A3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${glasses}
    ${hat}
    ${scarf}
    ${cross}
  </svg>`;
}

/** Belgilarni so'z bilan (ekran o'qiydigan dasturlar va tasdiqlash oynasi uchun). */
export function describe(s) {
  const col = COLORS.find((c) => c.id === s.color)?.name;
  return [
    s.glasses ? "ko'zoynakli" : "ko'zoynaksiz",
    s.hat ? (s.male ? "do'ppili" : 'beretli') : 'bosh kiyimsiz',
    s.scarf ? 'sharfli' : 'sharfsiz',
    `${col} kiyimda`,
  ].join(', ');
}

/** Voqea joyi: xona. scene — { clock, window, lamp, cups, umbrella, cat, picture, books } */
export function room(sc) {
  const hourAngle = (sc.clock % 12) * 30;
  const books = Array.from({ length: sc.books }, (_, i) => {
    const colors = ['#2F5DA8', '#C2273A', '#2E8B57', '#E0A526', '#6B4C9A'];
    return `<rect x="${238 + i * 13}" y="${96 - (i % 2) * 4}" width="11" height="${30 + (i % 2) * 4}" rx="1.5" fill="${colors[i % colors.length]}" stroke="${INK}" stroke-width="1.2"/>`;
  }).join('');
  const cups = Array.from({ length: sc.cups }, (_, i) => {
    const x = 128 + i * 26;
    return `<g><path d="M${x} 186 L${x + 16} 186 L${x + 13} 199 L${x + 3} 199 Z" fill="#FBFAF6" stroke="${INK}" stroke-width="1.6"/><path d="M${x + 2} 190 L${x + 14} 190" stroke="#2F5DA8" stroke-width="2"/></g>`;
  }).join('');
  const window = sc.window
    ? `<rect x="24" y="40" width="74" height="70" fill="#9FC9E8"/><path d="M24 40 L8 32 L8 118 L24 110 Z" fill="#DDE7EE" stroke="${INK}" stroke-width="2"/><path d="M98 40 L114 32 L114 118 L98 110 Z" fill="#DDE7EE" stroke="${INK}" stroke-width="2"/><rect x="24" y="40" width="74" height="70" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M30 104 Q50 86 70 98 T96 92" stroke="#6FA06A" stroke-width="5" fill="none"/>`
    : `<rect x="24" y="40" width="74" height="70" fill="#B9D6EA" stroke="${INK}" stroke-width="2.5"/><path d="M61 40 L61 110 M24 75 L98 75" stroke="${INK}" stroke-width="3"/><path d="M30 46 L44 60" stroke="#fff" stroke-width="3" opacity=".7"/>`;
  const lampGlow = sc.lamp ? `<ellipse cx="300" cy="182" rx="56" ry="20" fill="#FFE08A" opacity=".55"/><path d="M286 146 L314 146 L330 178 L270 178 Z" fill="#FFE8A3" opacity=".45"/>` : '';
  const lamp = `${lampGlow}<path d="M300 182 L300 150" stroke="${INK}" stroke-width="3"/><ellipse cx="300" cy="184" rx="14" ry="4" fill="${INK}"/><path d="M284 150 L316 150 L306 132 L294 132 Z" fill="${sc.lamp ? '#FFD34D' : '#7D8A94'}" stroke="${INK}" stroke-width="2"/>`;
  const picture = `<g transform="rotate(${sc.picture ? 11 : 0} 176 70)"><rect x="146" y="48" width="60" height="44" fill="#F2E3C0" stroke="#6B4A2B" stroke-width="5"/><path d="M152 86 L170 66 L182 78 L192 70 L202 86 Z" fill="#6FA06A"/><circle cx="190" cy="60" r="5" fill="#E0A526"/></g>`;
  const umbrella = sc.umbrella
    ? `<g><path d="M372 120 Q386 92 400 120 Z" fill="#C2273A" stroke="${INK}" stroke-width="2"/><path d="M386 120 L386 196 Q386 202 380 200" stroke="${INK}" stroke-width="3" fill="none"/></g>`
    : '';
  const cat = sc.cat
    ? `<g><ellipse cx="66" cy="182" rx="22" ry="12" fill="#5B5B66"/><circle cx="84" cy="172" r="9" fill="#5B5B66"/><path d="M78 166 L80 158 L85 165 M86 164 L91 157 L92 166" fill="#5B5B66" stroke="#5B5B66" stroke-width="2"/><path d="M80 173 q2 2 4 0 M86 173 q2 2 4 0" stroke="#EDEDED" stroke-width="1.4" fill="none"/><path d="M45 184 Q34 176 40 166" stroke="#5B5B66" stroke-width="5" fill="none" stroke-linecap="round"/></g>`
    : '';
  return `<svg class="room" viewBox="0 0 420 250" role="img" aria-label="Voqea joyidagi xona rasmi">
    <rect width="420" height="250" fill="#E9E2D3"/>
    <path d="M0 0 H420 V8 H0Z" fill="#D8CFBD"/>
    <rect y="206" width="420" height="44" fill="#B88A5A"/>
    <path d="M0 206 H420" stroke="#8A6238" stroke-width="3"/>
    ${window}
    ${picture}
    <g><circle cx="176" cy="132" r="0" /></g>
    <g transform="translate(130 128)"><circle r="20" fill="#FBFAF6" stroke="${INK}" stroke-width="3"/>
      ${[...Array(12).keys()].map((i) => `<path d="M0 -17 L0 -14" stroke="${INK}" stroke-width="${i % 3 === 0 ? 2.4 : 1.2}" transform="rotate(${i * 30})"/>`).join('')}
      <path d="M0 0 L0 -10" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" transform="rotate(${hourAngle})"/>
      <path d="M0 0 L0 -16" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <circle r="2" fill="${INK}"/></g>
    <rect x="228" y="88" width="80" height="4" fill="#6B4A2B"/><rect x="228" y="130" width="80" height="5" fill="#6B4A2B"/>
    ${books}
    <rect x="100" y="198" width="230" height="8" rx="2" fill="#7A5634"/>
    <rect x="110" y="206" width="8" height="34" fill="#6B4A2B"/><rect x="312" y="206" width="8" height="34" fill="#6B4A2B"/>
    ${cups}
    ${lamp}
    <rect x="40" y="186" width="50" height="8" fill="#6B4A2B"/><rect x="44" y="194" width="6" height="40" fill="#6B4A2B"/><rect x="80" y="194" width="6" height="40" fill="#6B4A2B"/><rect x="40" y="150" width="6" height="40" fill="#6B4A2B"/>
    ${cat}
    <rect x="356" y="70" width="56" height="136" fill="#8A6238" stroke="${INK}" stroke-width="2"/><circle cx="364" cy="142" r="3" fill="#E0A526"/>
    ${umbrella}
  </svg>`;
}

/** Lupa belgisi (logotip). */
export const LENS = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="26" cy="26" r="17" fill="rgba(255,255,255,.08)" stroke="currentColor" stroke-width="5"/><path d="M38.5 38.5 L56 56" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M17 19 Q21 13 28 13" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></svg>`;
