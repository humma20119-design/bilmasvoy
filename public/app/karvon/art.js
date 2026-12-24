// Karvon — qahramonlar va narsalar (qo'lda chizilgan SVG). Yorug'lik hamma joyda chap yuqoridan. (SVU)
//
// Umumiy gradient, naqsh va filtrlar sahifaga bir marta qo'yiladi (DEFS), qahramonlar ularga url(#…) bilan murojaat qiladi.

export const DEFS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
<defs>
  <!-- Soya-yorug'lik qatlamlari: har qanday rang ustiga qo'yiladi -->
  <linearGradient id="kv-shade-h" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".62" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".38"/>
  </linearGradient>
  <linearGradient id="kv-shade-v" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".32"/>
  </linearGradient>
  <radialGradient id="kv-round" cx=".36" cy=".3" r=".75">
    <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/>
    <stop offset=".75" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".4"/>
  </radialGradient>
  <radialGradient id="kv-skin" cx=".38" cy=".32" r=".8">
    <stop offset="0" stop-color="#F7D2B0"/><stop offset=".55" stop-color="#E6AE86"/><stop offset="1" stop-color="#C7865F"/>
  </radialGradient>
  <radialGradient id="kv-skin-old" cx=".38" cy=".32" r=".8">
    <stop offset="0" stop-color="#F0CDB2"/><stop offset=".6" stop-color="#D9A585"/><stop offset="1" stop-color="#B57D5E"/>
  </radialGradient>
  <radialGradient id="kv-cheek" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#E0656A" stop-opacity=".45"/><stop offset="1" stop-color="#E0656A" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="kv-ground-shadow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#1b1408" stop-opacity=".5"/><stop offset="1" stop-color="#1b1408" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="kv-eye" cx=".4" cy=".35" r=".7">
    <stop offset="0" stop-color="#6b4a2f"/><stop offset=".7" stop-color="#2d1d12"/><stop offset="1" stop-color="#140c07"/>
  </radialGradient>
  <radialGradient id="kv-eye-wolf" cx=".4" cy=".35" r=".7">
    <stop offset="0" stop-color="#FFE27A"/><stop offset=".65" stop-color="#D79A1E"/><stop offset="1" stop-color="#7a4f0a"/>
  </radialGradient>
  <linearGradient id="kv-gold" x1="0" x2="1" y1="0" y2="1">
    <stop offset="0" stop-color="#FFF0B3"/><stop offset=".45" stop-color="#E2B24A"/><stop offset="1" stop-color="#8E6216"/>
  </linearGradient>
  <linearGradient id="kv-steel" x1="0" x2="1" y1="0" y2="1">
    <stop offset="0" stop-color="#F4F7FA"/><stop offset=".5" stop-color="#A8B3BD"/><stop offset="1" stop-color="#5C6670"/>
  </linearGradient>
  <linearGradient id="kv-wood" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#B98552"/><stop offset=".5" stop-color="#8E5E33"/><stop offset="1" stop-color="#5E3B1E"/>
  </linearGradient>

  <!-- Chopon yo'llari (uch xil) -->
  <pattern id="kv-stripe-a" width="9" height="20" patternUnits="userSpaceOnUse">
    <rect width="9" height="20" fill="#24507A"/><rect x="0" width="2.2" height="20" fill="#3FA28E"/>
    <rect x="3.4" width="1.1" height="20" fill="#E9E2C9"/><rect x="5.6" width="2.4" height="20" fill="#1A3A5C"/>
  </pattern>
  <pattern id="kv-stripe-b" width="10" height="20" patternUnits="userSpaceOnUse">
    <rect width="10" height="20" fill="#7A1F2B"/><rect x="0" width="2.6" height="20" fill="#C9962E"/>
    <rect x="4" width="1.2" height="20" fill="#2A6E55"/><rect x="6.4" width="2.4" height="20" fill="#5C1520"/>
  </pattern>
  <pattern id="kv-stripe-c" width="9" height="20" patternUnits="userSpaceOnUse">
    <rect width="9" height="20" fill="#3E2C5E"/><rect x="0" width="2.4" height="20" fill="#B5465A"/>
    <rect x="3.6" width="1" height="20" fill="#E8C35A"/><rect x="5.4" width="2.6" height="20" fill="#2B1E44"/>
  </pattern>
  <pattern id="kv-stripe-d" width="8" height="20" patternUnits="userSpaceOnUse">
    <rect width="8" height="20" fill="#2F4A3A"/><rect x="0" width="2" height="20" fill="#6E8F5A"/>
    <rect x="3.4" width="1" height="20" fill="#D9C79A"/><rect x="5.2" width="2.2" height="20" fill="#223629"/>
  </pattern>
  <!-- Xon atlas (abr) naqshi -->
  <pattern id="kv-atlas-a" width="24" height="34" patternUnits="userSpaceOnUse">
    <rect width="24" height="34" fill="#C8283A"/>
    <path d="M0 0 C6 6 6 11 0 17 C6 23 6 28 0 34 L8 34 C14 28 14 23 8 17 C14 11 14 6 8 0Z" fill="#F2C230"/>
    <path d="M10 0 C15 6 15 11 10 17 C15 23 15 28 10 34 L14 34 C19 28 19 23 14 17 C19 11 19 6 14 0Z" fill="#1F7A5C"/>
    <path d="M16 0 C21 6 21 11 16 17 C21 23 21 28 16 34 L20 34 C24 28 24 23 20 17 C24 11 24 6 20 0Z" fill="#F7F0E0"/>
  </pattern>
  <pattern id="kv-atlas-b" width="24" height="34" patternUnits="userSpaceOnUse">
    <rect width="24" height="34" fill="#2B4FA8"/>
    <path d="M0 0 C6 6 6 11 0 17 C6 23 6 28 0 34 L8 34 C14 28 14 23 8 17 C14 11 14 6 8 0Z" fill="#E8508A"/>
    <path d="M10 0 C15 6 15 11 10 17 C15 23 15 28 10 34 L14 34 C19 28 19 23 14 17 C19 11 19 6 14 0Z" fill="#F6E7C8"/>
    <path d="M16 0 C21 6 21 11 16 17 C21 23 21 28 16 34 L20 34 C24 28 24 23 20 17 C24 11 24 6 20 0Z" fill="#33A9B4"/>
  </pattern>
  <pattern id="kv-atlas-c" width="24" height="34" patternUnits="userSpaceOnUse">
    <rect width="24" height="34" fill="#6A2A7E"/>
    <path d="M0 0 C6 6 6 11 0 17 C6 23 6 28 0 34 L8 34 C14 28 14 23 8 17 C14 11 14 6 8 0Z" fill="#F0A630"/>
    <path d="M10 0 C15 6 15 11 10 17 C15 23 15 28 10 34 L14 34 C19 28 19 23 14 17 C19 11 19 6 14 0Z" fill="#F7EEDC"/>
    <path d="M16 0 C21 6 21 11 16 17 C21 23 21 28 16 34 L20 34 C24 28 24 23 20 17 C24 11 24 6 20 0Z" fill="#D2335C"/>
  </pattern>
  <!-- Mo'yna va jun teksturasi -->
  <filter id="kv-fur" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/>
  </filter>
  <filter id="kv-wool" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="turbulence" baseFrequency=".18" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5"/>
  </filter>
  <filter id="kv-grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".02 .9" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .2  0 0 0 0 .12  0 0 0 0 .05  0 0 0 .55 0" result="g"/>
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
    <feBlend in="gi" in2="SourceGraphic" mode="multiply"/>
  </filter>
  <filter id="kv-soft"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs>
</svg>`;

const shadow = (cx, w, y = 206) => `<ellipse cx="${cx}" cy="${y}" rx="${w}" ry="${w * 0.18}" fill="url(#kv-ground-shadow)"/>`;

// ------------------------------------------------------------------ odamlar

/** Bosh kiyimlar */
function hat(kind, o) {
  switch (kind) {
    case 'doppi':
      return `<g>
        <path d="M41 40 Q42 25 60 23 Q78 25 79 40 Q60 35 41 40Z" fill="#1B1B1E"/>
        <path d="M41 40 Q60 35 79 40 L79 43 Q60 38 41 43Z" fill="#2A2A2E"/>
        <g fill="#F3EEE2">
          <path d="M47 37 q2 -9 7 -10 q-1 6 -4 10 q-1 2 -3 0Z"/><path d="M58 34 q1 -8 4 -9 q1 5 -1 9 q-1 2 -3 0Z"/>
          <path d="M67 35 q4 -7 7 -6 q-2 5 -5 8 q-2 1 -2 -2Z"/>
        </g>
        <path d="M41 40 Q42 25 60 23 Q78 25 79 40 Q60 35 41 40Z" fill="url(#kv-round)"/>
        <path d="M41 42 Q60 37 79 42" stroke="#F3EEE2" stroke-width=".8" fill="none" stroke-dasharray="1.5 1.5"/>
      </g>`;
    case 'telpak':
      return `<g filter="url(#kv-fur)">
        <path d="M37 44 Q34 20 60 16 Q86 20 83 44 Q60 36 37 44Z" fill="#3A2A1E"/>
        <path d="M37 44 Q34 20 60 16 Q86 20 83 44 Q60 36 37 44Z" fill="url(#kv-round)"/>
        <path d="M36 46 Q60 36 84 46 L84 40 Q60 31 36 40Z" fill="#5A4430"/>
        ${Array.from({ length: 14 }, (_, i) => `<path d="M${39 + i * 3.2} ${40 - Math.sin(i / 2) * 2} l1 -5" stroke="#6E553D" stroke-width="1"/>`).join('')}
      </g>`;
    case 'salla':
      return `<g>
        <path d="M38 42 Q36 22 60 18 Q84 22 82 42 Q60 34 38 42Z" fill="#F4EFE4"/>
        <path d="M38 40 Q50 30 82 34 M39 35 Q56 24 80 28 M42 30 Q58 20 76 23" stroke="#CFC6B2" stroke-width="1.6" fill="none"/>
        <path d="M38 42 Q36 22 60 18 Q84 22 82 42 Q60 34 38 42Z" fill="url(#kv-round)"/>
        <path d="M74 24 q6 2 6 9 q-3 -4 -7 -5Z" fill="#E4DCCB"/>
      </g>`;
    case 'romol':
      return `<g>
        <path d="M36 58 Q32 22 60 20 Q88 22 84 58 Q84 74 78 86 L74 64 Q74 40 60 38 Q46 40 46 64 L42 86 Q36 74 36 58Z" fill="${o.scarf || '#8A2E4A'}"/>
        <path d="M36 58 Q32 22 60 20 Q88 22 84 58 Q84 74 78 86 L74 64 Q74 40 60 38 Q46 40 46 64 L42 86 Q36 74 36 58Z" fill="url(#kv-shade-h)"/>
        <g fill="${o.scarfDot || '#F0D79A'}" opacity=".9">
          <circle cx="44" cy="36" r="1.4"/><circle cx="52" cy="28" r="1.4"/><circle cx="63" cy="25" r="1.4"/><circle cx="73" cy="30" r="1.4"/>
          <circle cx="79" cy="40" r="1.4"/><circle cx="40" cy="48" r="1.4"/><circle cx="81" cy="54" r="1.4"/><circle cx="39" cy="62" r="1.4"/>
        </g>
        <path d="M44 34 Q60 26 77 34" stroke="#000" stroke-opacity=".18" stroke-width="2" fill="none"/>
      </g>`;
    case 'cap':
      return `<g>
        <path d="M40 38 Q41 22 60 21 Q79 22 80 38Z" fill="#23344D"/>
        <path d="M40 38 Q41 22 60 21 Q79 22 80 38Z" fill="url(#kv-round)"/>
        <path d="M38 38 L82 38 Q84 42 78 43 L42 43 Q36 42 38 38Z" fill="#1A2638"/>
        <path d="M54 30 l6 -4 l6 4 l-6 3Z" fill="url(#kv-gold)"/>
      </g>`;
    case 'headband':
      return `<g>
        <path d="M41 36 Q60 28 79 36 L79 42 Q60 34 41 42Z" fill="#A61E24"/>
        <path d="M41 36 Q60 28 79 36 L79 42 Q60 34 41 42Z" fill="url(#kv-shade-h)"/>
        <path d="M79 38 q8 2 10 10 q-6 -3 -9 -4 M79 40 q5 6 4 13 q-3 -6 -5 -8" fill="#8E181D"/>
      </g>`;
    case 'fedora':
      return `<g>
        <path d="M28 43 Q60 33 92 43 Q95 48 85 48 Q60 41 35 48 Q25 48 28 43Z" fill="#2A241E"/>
        <path d="M28 43 Q60 33 92 43 Q95 48 85 48 Q60 41 35 48 Q25 48 28 43Z" fill="url(#kv-shade-h)"/>
        <path d="M41 43 Q38 24 48 18 Q55 16 60 22 Q65 16 72 18 Q82 24 79 43 Q60 38 41 43Z" fill="#3B342B"/>
        <path d="M54 20 Q60 26 66 20" stroke="#000" stroke-opacity=".35" stroke-width="1.6" fill="none"/>
        <path d="M41 37 Q60 32 79 37 L79 43 Q60 38 41 43Z" fill="#8E2A22"/>
        <path d="M41 37 Q60 32 79 37" stroke="#C9503F" stroke-width=".8" fill="none"/>
        <path d="M41 43 Q38 24 48 18 Q55 16 60 22 Q65 16 72 18 Q82 24 79 43 Q60 38 41 43Z" fill="url(#kv-round)"/>
      </g>`;
    case 'deerstalker':
      return `<g>
        <path d="M39 44 Q37 21 60 18 Q83 21 81 44 Q60 37 39 44Z" fill="#9A825A"/>
        <g stroke="#5E4A2C" stroke-opacity=".55" stroke-width=".9" fill="none">
          <path d="M44 24 L46 42 M52 20 L53 39 M60 18 L60 38 M68 20 L67 39 M76 24 L74 42"/>
          <path d="M40 34 Q60 28 80 34 M41 28 Q60 22 79 28"/>
        </g>
        <g stroke="#A8433A" stroke-opacity=".5" stroke-width=".6" fill="none"><path d="M48 22 L49 41 M64 19 L64 38 M41 31 Q60 25 79 31"/></g>
        <path d="M44 40 Q60 50 76 40 Q75 45 60 47 Q45 45 44 40Z" fill="#7C6844"/>
        <path d="M39 44 Q36 52 40 58 L43 46Z M81 44 Q84 52 80 58 L77 46Z" fill="#8A7350"/>
        <path d="M55 19 q5 -5 10 0 q-5 3 -10 0Z" fill="#6E5A38"/>
        <path d="M39 44 Q37 21 60 18 Q83 21 81 44 Q60 37 39 44Z" fill="url(#kv-round)"/>
      </g>`;
    case 'karvon':
      return `<g>
        <path d="M37 42 Q35 20 60 16 Q85 20 83 42 Q60 33 37 42Z" fill="#E9C46A"/>
        <path d="M37 40 Q50 29 83 33 M38 34 Q56 23 81 27 M42 28 Q58 18 77 21" stroke="#B8872A" stroke-width="1.8" fill="none"/>
        <path d="M37 42 Q35 20 60 16 Q85 20 83 42 Q60 33 37 42Z" fill="url(#kv-round)"/>
        <path d="M60 22 l-3 6 l3 5 l3 -5Z" fill="#B3262E"/><circle cx="60" cy="27.5" r="1.4" fill="#fff" opacity=".7"/>
        <path d="M60 22 q-2 -8 4 -12 q0 6 -2 12Z" fill="#F4EFE4"/>
        <path d="M76 22 q7 2 7 10 q-3 -4 -8 -6Z" fill="#D6AE52"/>
      </g>`;
    case 'hood':
      return `<g>
        <path d="M37 60 Q30 18 60 16 Q90 18 83 60 Q80 46 74 40 Q60 34 46 40 Q40 46 37 60Z" fill="#2A2C33"/>
        <path d="M37 60 Q30 18 60 16 Q90 18 83 60 Q80 46 74 40 Q60 34 46 40 Q40 46 37 60Z" fill="url(#kv-shade-h)"/>
      </g>`;
    default:
      return '';
  }
}

function hair(kind, color) {
  switch (kind) {
    case 'short':
      return `<path d="M42 46 Q40 28 60 26 Q80 28 78 46 Q76 36 60 35 Q44 36 42 46Z" fill="${color}"/>`;
    case 'braids':
      return `<g>
        <path d="M41 52 Q38 26 60 25 Q82 26 79 52 Q77 36 60 34 Q43 36 41 52Z" fill="${color}"/>
        ${[44, 76]
          .map(
            (x) => `<g>${Array.from({ length: 7 }, (_, i) => `<ellipse cx="${x + (i % 2 ? 1.5 : -1.5)}" cy="${62 + i * 9}" rx="4.2" ry="5.4" fill="${color}"/><path d="M${x - 3} ${60 + i * 9} q3 3 6 0" stroke="#000" stroke-opacity=".35" fill="none"/>`).join('')}
            <path d="M${x - 2} ${124} l2 6 l2 -6Z" fill="#C8283A"/></g>`,
          )
          .join('')}
      </g>`;
    case 'bun':
      return `<path d="M42 48 Q40 28 60 27 Q80 28 78 48 Q76 38 60 37 Q44 38 42 48Z" fill="${color}"/>`;
    default:
      return '';
  }
}

function face(o) {
  const brow = o.angry ? 'M48 49 l9 3 M72 49 l-9 3' : o.old ? 'M47 50 q5 -3 10 0 M63 50 q5 -3 10 0' : 'M47 49 q5 -3 10 -1 M63 48 q5 -2 10 1';
  const mouth = o.angry
    ? '<path d="M54 71 q6 -3 12 0" stroke="#6E2F28" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    : o.sad
      ? '<path d="M54 72 q6 -3 12 0" stroke="#7A3A30" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
      : '<path d="M53 68 q7 6 14 0" stroke="#7A3A30" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M55 69 q5 3 10 0" fill="#fff" opacity=".7"/>';
  return `<g class="kv-face">
    <ellipse cx="44" cy="58" rx="3" ry="5" fill="${o.old ? '#D9A585' : '#E6AE86'}"/><ellipse cx="76" cy="58" rx="3" ry="5" fill="${o.old ? '#D9A585' : '#E6AE86'}"/>
    <ellipse cx="60" cy="56" rx="17" ry="20" fill="url(#${o.old ? 'kv-skin-old' : 'kv-skin'})"/>
    <ellipse cx="50" cy="64" rx="5" ry="3.4" fill="url(#kv-cheek)"/><ellipse cx="70" cy="64" rx="5" ry="3.4" fill="url(#kv-cheek)"/>
    <path d="${brow}" stroke="${o.browColor || '#3A2618'}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <g class="kv-eyes">
      <ellipse cx="52.5" cy="56" rx="3.6" ry="3" fill="#FBF8F2"/><ellipse cx="67.5" cy="56" rx="3.6" ry="3" fill="#FBF8F2"/>
      <circle cx="53" cy="56.3" r="2.2" fill="url(#kv-eye)"/><circle cx="68" cy="56.3" r="2.2" fill="url(#kv-eye)"/>
      <circle cx="53.8" cy="55.4" r=".8" fill="#fff"/><circle cx="68.8" cy="55.4" r=".8" fill="#fff"/>
      <path d="M48.6 54.6 q4 -2.6 8 0 M63.6 54.6 q4 -2.6 8 0" stroke="#2A1A10" stroke-width="1" fill="none"/>
    </g>
    <path d="M60 57 q-2 6 -3 8 q2 1.6 5 .4" stroke="#B57352" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${o.old ? '<path d="M46 60 q3 2 6 1 M68 61 q3 1 6 -1 M54 46 q6 -1 12 0" stroke="#A26C50" stroke-width=".8" fill="none" opacity=".7"/>' : ''}
    ${mouth}
  </g>`;
}

function beard(kind, color) {
  switch (kind) {
    case 'full':
      return `<path d="M44 60 Q44 84 60 90 Q76 84 76 60 Q72 70 66 70 Q60 66 54 70 Q48 70 44 60Z" fill="${color}"/>
        <path d="M51 66 q9 -5 18 0 q-3 2 -9 1 q-6 1 -9 -1Z" fill="${color}"/>
        <path d="M44 60 Q44 84 60 90 Q76 84 76 60 Q72 70 66 70 Q60 66 54 70 Q48 70 44 60Z" fill="url(#kv-shade-h)"/>
        <path d="M52 76 l2 7 M58 78 l1 8 M64 77 l-1 7" stroke="#000" stroke-opacity=".2" fill="none"/>`;
    case 'moustache':
      return `<path d="M50 67 q10 -6 20 0 q-4 3 -10 1 q-6 2 -10 -1Z" fill="${color}"/>`;
    case 'stubble':
      return `<path d="M45 62 Q47 80 60 84 Q73 80 75 62 Q72 72 60 76 Q48 72 45 62Z" fill="${color}" opacity=".35"/>
        <path d="M50 67 q10 -6 20 0 q-4 3 -10 1 q-6 2 -10 -1Z" fill="${color}"/>`;
    default:
      return '';
  }
}

/** Bitta odam. Bo'yi 210 birlik; bola — kichraytirilgan. */
export function human(o) {
  const robe = o.robe; // fill
  const long = o.robeLen !== 'short';
  const dress = o.female;
  const bottom = long ? 178 : 150;
  const garment = dress
    ? `M40 84 Q60 78 80 84 L86 120 Q92 160 96 186 Q60 194 24 186 Q28 160 34 120Z`
    : long
      ? `M40 84 Q60 78 80 84 L84 130 Q88 160 90 ${bottom} L30 ${bottom} Q32 160 36 130Z`
      : `M40 84 Q60 78 80 84 L82 120 Q84 140 84 ${bottom} L36 ${bottom} Q36 140 38 120Z`;
  const legs = dress
    ? `<path d="M48 184 L48 198 L56 198 L56 184Z M64 184 L64 198 L72 198 L72 184Z" fill="${o.pants || '#3B2A4E'}"/>`
    : `<path d="M44 ${bottom - 4} L46 196 L57 196 L58 ${bottom - 4}Z M62 ${bottom - 4} L63 196 L74 196 L76 ${bottom - 4}Z" fill="${o.pants || '#2F3A48'}"/>
       <path d="M44 ${bottom - 4} L46 196 L57 196 L58 ${bottom - 4}Z M62 ${bottom - 4} L63 196 L74 196 L76 ${bottom - 4}Z" fill="url(#kv-shade-h)"/>`;
  const boots = `<path d="M43 195 Q42 205 50 206 L60 206 Q60 200 57 195Z M62 195 Q62 205 70 206 L80 206 Q80 200 75 195Z" fill="${o.boots || '#3A2416'}"/>
    <path d="M45 198 q5 -1 10 0 M64 198 q5 -1 10 0" stroke="#fff" stroke-opacity=".25" fill="none"/>`;
  const belt = o.belt
    ? `<path d="M37 ${dress ? 104 : 118} Q60 ${dress ? 110 : 124} 83 ${dress ? 104 : 118} L83 ${dress ? 110 : 125} Q60 ${dress ? 116 : 131} 37 ${dress ? 110 : 125}Z" fill="${o.belt}"/>
       ${dress ? '' : `<path d="M58 125 l-6 22 l6 -3 l3 4 l1 -23Z" fill="${o.belt}"/><path d="M58 125 l-6 22 l6 -3 l3 4 l1 -23Z" fill="url(#kv-shade-h)"/>`}`
    : '';
  const sleeve = o.sleeve || robe;
  const arms = `
    <path d="M40 86 Q28 92 27 118 Q26 136 30 146 L40 146 Q38 130 42 112Z" fill="${sleeve}"/>
    <path d="M80 86 Q92 92 93 118 Q94 136 90 146 L80 146 Q82 130 78 112Z" fill="${sleeve}"/>
    <path d="M40 86 Q28 92 27 118 Q26 136 30 146 L40 146 Q38 130 42 112Z M80 86 Q92 92 93 118 Q94 136 90 146 L80 146 Q82 130 78 112Z" fill="url(#kv-shade-h)"/>
    <ellipse cx="34.5" cy="150" rx="5.4" ry="6" fill="url(#kv-skin)"/><ellipse cx="85.5" cy="150" rx="5.4" ry="6" fill="url(#kv-skin)"/>`;
  const folds = dress
    ? '<path d="M46 120 Q44 150 40 182 M60 112 L60 188 M74 120 Q76 150 80 182" stroke="#000" stroke-opacity=".14" stroke-width="2" fill="none"/>'
    : `<path d="M60 86 L60 ${bottom} M48 96 Q46 130 42 ${bottom - 2} M72 96 Q74 130 78 ${bottom - 2}" stroke="#000" stroke-opacity=".16" stroke-width="1.6" fill="none"/>
       <path d="M60 86 L52 112 L60 ${bottom}" stroke="#F3E9D2" stroke-opacity=".5" stroke-width="1.2" fill="none"/>`;
  const collar = o.collar ? `<path d="M52 82 L60 96 L68 82" fill="${o.collar}" stroke="#000" stroke-opacity=".15"/>` : '';
  const extras = (o.extras || []).map((e) => EXTRAS[e] || '').join('');
  const body = `
    <g class="kv-body">
      ${legs}${boots}
      <path d="${garment}" fill="${robe}"/>
      <path d="${garment}" fill="url(#kv-shade-h)"/>
      ${folds}${collar}${belt}
      ${arms}
      ${o.back || ''}
    </g>`;
  const head = `
    <g class="kv-head">
      <path d="M54 72 L54 84 Q60 88 66 84 L66 72Z" fill="#D39A72"/>
      ${o.hood ? hat('hood', o) : ''}
      ${hair(o.hair, o.hairColor || '#2B1B12')}
      ${face(o)}
      ${beard(o.beard, o.beardColor || '#3A2618')}
      ${GLASSES[o.glasses] || ''}
      ${o.mask ? '<path d="M44 51 Q60 46 76 51 L76 60 Q60 56 44 60Z" fill="#141518"/><ellipse cx="53" cy="55.5" rx="3.4" ry="2.4" fill="#F5EFE4"/><ellipse cx="67" cy="55.5" rx="3.4" ry="2.4" fill="#F5EFE4"/><circle cx="53.4" cy="55.8" r="1.7" fill="#1a120c"/><circle cx="67.4" cy="55.8" r="1.7" fill="#1a120c"/>' : ''}
      ${hat(o.hat, o)}
    </g>`;
  const scale = o.child ? 0.78 : 1;
  return `<svg class="kv-svg" viewBox="0 0 120 212" aria-hidden="true">
    ${shadow(60, 30)}
    <g transform="translate(60 210) scale(${scale}) translate(-60 -210)">
      ${o.behind || ''}
      ${body}
      ${head}
      ${extras}
    </g>
  </svg>`;
}

const GLASSES = {
  round: `<g><circle cx="52.5" cy="56" r="5.2" fill="#CFE6F5" fill-opacity=".22" stroke="#3A2616" stroke-width="1.4"/>
    <circle cx="67.5" cy="56" r="5.2" fill="#CFE6F5" fill-opacity=".22" stroke="#3A2616" stroke-width="1.4"/>
    <path d="M57.6 55.4 q2.4 -2 4.8 0 M47.3 55 L43 53.6 M72.7 55 L77 53.6" stroke="#3A2616" stroke-width="1.2" fill="none"/>
    <path d="M49.5 53.5 q2 -1.5 4 -1 M64.5 53.5 q2 -1.5 4 -1" stroke="#fff" stroke-opacity=".8" stroke-width=".8" fill="none"/></g>`,
  dark: `<g><path d="M45.5 52.5 Q52.5 50.5 58 52.5 Q58.5 60 52 60.5 Q46 60 45.5 52.5Z M62 52.5 Q67.5 50.5 74.5 52.5 Q74 60 68 60.5 Q61.5 60 62 52.5Z" fill="#14161B"/>
    <path d="M58 53.4 q2 -1.4 4 0 M45.6 53 L42.6 52 M74.4 53 L77.4 52" stroke="#14161B" stroke-width="1.4" fill="none"/>
    <path d="M47.5 54 q3 -1.6 6 -1.2 M64 54 q3 -1.6 6 -1.2" stroke="#9FC4E8" stroke-opacity=".75" stroke-width="1" fill="none"/></g>`,
  monocle: `<g><circle cx="67.5" cy="56" r="5.6" fill="#E8F2FA" fill-opacity=".25" stroke="url(#kv-gold)" stroke-width="1.8"/>
    <path d="M70 53.2 q2 .4 2.6 2.4" stroke="#fff" stroke-opacity=".9" stroke-width=".9" fill="none"/>
    <path d="M72.4 59.4 Q78 72 72 86" stroke="#C9A14A" stroke-width=".9" stroke-dasharray="1.6 1" fill="none"/></g>`,
};

const EXTRAS = {
  lupa: `<g><path d="M86 150 L97 126" stroke="#5E3B1E" stroke-width="4.4" stroke-linecap="round"/><path d="M86 150 L97 126" stroke="#fff" stroke-opacity=".18" stroke-width="1.2"/>
    <circle cx="102" cy="116" r="11.5" fill="#D8ECF8" fill-opacity=".38" stroke="#3E2A16" stroke-width="3.4"/>
    <path d="M95 110 q4 -6 11 -5" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="85.5" cy="150" rx="5.4" ry="6" fill="url(#kv-skin)"/></g>`,
  goldlupa: `<g><path d="M86 150 L97 126" stroke="url(#kv-gold)" stroke-width="4.6" stroke-linecap="round"/>
    <circle cx="102" cy="116" r="11.5" fill="#FFF3C4" fill-opacity=".35" stroke="url(#kv-gold)" stroke-width="3.8"/>
    <path d="M95 110 q4 -6 11 -5" stroke="#fff" stroke-opacity=".95" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M112 100 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 l3 -1.2Z M90 104 l.8 2 l2 .8 l-2 .8 l-.8 2 l-.8 -2 l-2 -.8 l2 -.8Z" fill="#FFE9A0"/>
    <ellipse cx="85.5" cy="150" rx="5.4" ry="6" fill="url(#kv-skin)"/></g>`,
  notebook: `<g transform="rotate(-8 30 146)"><rect x="20" y="130" width="19" height="25" rx="2" fill="#7A2E2A"/><rect x="20" y="130" width="19" height="25" rx="2" fill="url(#kv-round)"/>
    <rect x="22.5" y="132" width="15" height="21" rx="1" fill="#F3EAD6"/><path d="M25 137 h10 M25 141 h10 M25 145 h7" stroke="#8A7A62" stroke-width=".8"/>
    <path d="M20 132 v21" stroke="#4A1A18" stroke-width="1.6"/><ellipse cx="34.5" cy="150" rx="5.4" ry="6" fill="url(#kv-skin)"/></g>`,
  staff: `<g><path d="M92 60 L96 206" stroke="url(#kv-wood)" stroke-width="4.5" stroke-linecap="round"/><path d="M90 60 q2 -10 10 -8" stroke="#5E3B1E" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
  cane: `<g><path d="M24 120 L20 206" stroke="url(#kv-wood)" stroke-width="3.6" stroke-linecap="round"/><path d="M24 120 q2 -8 9 -6" stroke="#5E3B1E" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`,
  lantern: `<g transform="translate(86 138)">
    <path d="M0 0 L0 10" stroke="#3a2a14" stroke-width="1.6"/>
    <rect x="-7" y="10" width="14" height="18" rx="3" fill="#FFD36A" opacity=".95"/>
    <rect x="-7" y="10" width="14" height="18" rx="3" fill="none" stroke="#6B4A1A" stroke-width="1.8"/>
    <path d="M-8 10 L8 10 L5 6 L-5 6Z M-8 28 L8 28 L6 31 L-6 31Z" fill="#6B4A1A"/>
    <circle cx="0" cy="19" r="14" fill="#FFD36A" opacity=".18"/></g>`,
  sack: `<g><path d="M72 84 Q102 78 104 112 Q106 140 86 142 Q70 140 72 116Z" fill="#9C7A4C"/>
    <path d="M72 84 Q102 78 104 112 Q106 140 86 142 Q70 140 72 116Z" fill="url(#kv-round)"/>
    <path d="M78 92 q10 4 18 0 M80 118 q8 3 16 0" stroke="#6E5230" stroke-width="1.2" fill="none"/></g>`,
  pouch: `<g><path d="M70 124 q-4 4 -3 12 q1 8 9 8 q8 0 8 -8 q0 -8 -5 -12Z" fill="url(#kv-gold)"/><path d="M70 124 l9 0" stroke="#7a5414" stroke-width="2"/></g>`,
  dagger: `<g transform="rotate(-18 48 128)"><rect x="44" y="118" width="7" height="30" rx="2" fill="url(#kv-steel)"/><rect x="41" y="114" width="13" height="5" rx="2" fill="url(#kv-gold)"/><rect x="45" y="104" width="5" height="11" rx="2" fill="#4A2A14"/></g>`,
  rope: `<path d="M30 146 Q60 156 90 146 M32 150 Q60 160 88 150" stroke="#B8955A" stroke-width="2.4" fill="none"/>`,
  oar: `<g><path d="M18 70 L30 196" stroke="url(#kv-wood)" stroke-width="4" stroke-linecap="round"/><path d="M26 176 q-2 18 6 26 q8 -6 4 -26Z" fill="#8E5E33"/></g>`,
  whistle: `<g><path d="M60 86 Q66 100 72 108" stroke="#C9A14A" stroke-width="1.2" fill="none"/><rect x="70" y="106" width="8" height="4" rx="2" fill="url(#kv-gold)"/></g>`,
  buttons: `<g fill="url(#kv-gold)"><circle cx="64" cy="98" r="1.8"/><circle cx="64" cy="108" r="1.8"/><circle cx="64" cy="118" r="1.8"/><circle cx="64" cy="140" r="1.8"/></g>`,
};

// ------------------------------------------------------------------ hayvonlar va narsalar

/** To'rt oyoqli hayvon (chapga qaragan). c — ranglar, head/tail — shakllar. */
function quad(c, parts) {
  return `<svg class="kv-svg" viewBox="0 0 160 132" aria-hidden="true">
    ${shadow(84, 50, 125)}
    <g ${c.fur ? 'filter="url(#kv-fur)"' : ''}>
      <!-- uzoqdagi oyoqlar (to'qroq) -->
      <path d="M112 84 Q120 98 118 108 L120 122 L113 122 L111 109 Q106 98 104 88Z" fill="${c.far}"/>
      <path d="M50 86 L51 106 L50 122 L44 122 L45 106 L43 88Z" fill="${c.far}"/>
      ${parts.tail || ''}
      <!-- tana -->
      <path d="${parts.body || 'M40 72 Q46 58 66 58 Q92 54 112 58 Q132 60 132 74 Q132 90 122 94 Q96 98 70 94 Q56 94 46 90 Q38 84 40 72Z'}" fill="${c.body}"/>
      ${parts.marks || ''}
      <path d="${parts.body || 'M40 72 Q46 58 66 58 Q92 54 112 58 Q132 60 132 74 Q132 90 122 94 Q96 98 70 94 Q56 94 46 90 Q38 84 40 72Z'}" fill="url(#kv-shade-v)"/>
      <path d="M54 90 Q84 98 120 92 Q100 89 72 88Z" fill="${c.belly}"/>
      <!-- yaqindagi oyoqlar -->
      ${parts.nearLegs ?? `<path d="M108 68 Q130 70 131 88 Q129 100 126 106 L128 122 L120 122 L119 108 Q113 96 106 90Z" fill="${c.leg}"/>
      <path d="M108 68 Q130 70 131 88 Q129 100 126 106 L128 122 L120 122 L119 108 Q113 96 106 90Z" fill="url(#kv-shade-h)"/>
      <path d="M45 78 Q59 80 59 92 L57 106 L57 122 L49 122 L49 106 Q44 92 45 78Z" fill="${c.leg}"/>
      <path d="M45 78 Q59 80 59 92 L57 106 L57 122 L49 122 L49 106 Q44 92 45 78Z" fill="url(#kv-shade-h)"/>
      `}
      <path d="M48 121 h10 M119 121 h10 M43 121 h8 M112 121 h8" stroke="${c.paw}" stroke-width="3.4" stroke-linecap="round"/>
      <!-- bo'yin va bosh -->
      ${parts.neck || ''}
      ${parts.head}
    </g>
    ${parts.face || ''}
    ${parts.fx || ''}
  </svg>`;
}

function wolf() {
  return quad(
    { fur: true, far: '#5F5A55', body: '#8F8A84', belly: '#DCD6CC', leg: '#8A857F', paw: '#3A3632' },
    {
      tail: `<path d="M127 64 Q148 72 148 96 Q147 114 138 120 Q133 106 131 94 Q128 80 120 72Z" fill="#78736D"/><path d="M146 104 Q146 116 138 120 Q137 112 140 104Z" fill="#2F2C29"/>`,
      marks: `<path d="M58 60 Q90 52 120 60 Q98 68 64 67Z" fill="#55504B" opacity=".75"/><path d="M70 64 q10 8 8 22 M92 62 q8 10 6 24 M110 66 q6 8 4 18" stroke="#6E6964" stroke-width="1.4" fill="none" opacity=".8"/>`,
      neck: `<path d="M30 50 Q42 42 56 54 Q60 70 52 82 Q40 84 33 75 Q27 64 30 50Z" fill="#99948D"/><path d="M30 58 Q33 76 47 82 Q38 72 36 60Z" fill="#E4DED4"/>`,
      head: `<path d="M17 46 Q21 31 36 31 Q49 33 49 48 Q47 58 36 60 Q27 60 21 58Z" fill="#9A958E"/>
        <path d="M17 46 Q21 31 36 31 Q49 33 49 48 Q47 58 36 60 Q27 60 21 58Z" fill="url(#kv-round)"/>
        <path d="M22 45 Q10 47 3 53 Q5 60 14 61 Q25 62 33 57Z" fill="#A9A49C"/>
        <path d="M5 58 Q16 64 31 59 Q20 60 10 57Z" fill="#ECE6DC"/>
        <path d="M29 34 L26 15 L40 29Z M38 33 L43 17 L49 33Z" fill="#6A655F"/><path d="M30 31 L28 20 L36 29Z M40 31 L43 22 L46 31Z" fill="#C7A698"/>
        <path d="M33 38 Q36 34 42 36" stroke="#4E4A45" stroke-width="1.6" fill="none"/>`,
      face: `<ellipse cx="4.6" cy="53" rx="3.4" ry="2.6" fill="#161412"/><circle cx="3.6" cy="52.2" r=".8" fill="#fff" opacity=".6"/>
        <path d="M6 58 Q14 61 22 60" stroke="#3A3632" stroke-width="1.2" fill="none"/>
        <g class="kv-eyes"><path d="M26 42 Q31 38 36 42 Q31 45 26 42Z" fill="url(#kv-eye-wolf)"/><ellipse cx="31" cy="42" rx="1" ry="1.9" fill="#120d08"/><circle cx="32" cy="41.2" r=".6" fill="#fff"/></g>`,
    },
  );
}

function dog() {
  return quad(
    { fur: true, far: '#B8A886', body: '#E9DEC6', belly: '#F6F0E2', leg: '#E2D5BA', paw: '#5A4632' },
    {
      tail: `<path d="M127 64 Q146 56 144 40 Q138 32 132 40 Q138 46 134 54 Q128 60 122 62Z" fill="#E2D5BA"/>`,
      marks: `<path d="M74 58 Q96 52 116 60 Q104 74 82 72Z" fill="#9A7650" opacity=".9"/>`,
      neck: `<path d="M28 50 Q42 40 58 54 Q62 70 54 82 Q40 86 32 76 Q26 64 28 50Z" fill="#E6DAC0"/>`,
      head: `<path d="M16 44 Q20 30 36 30 Q52 32 52 48 Q50 60 38 62 Q26 62 20 58Z" fill="#EADFC6"/>
        <path d="M16 44 Q20 30 36 30 Q52 32 52 48 Q50 60 38 62 Q26 62 20 58Z" fill="url(#kv-round)"/>
        <path d="M22 44 Q10 45 6 52 Q8 60 16 62 Q26 63 32 58Z" fill="#DCCDB0"/>
        <path d="M30 32 Q24 22 32 18 L38 30Z M42 32 Q46 22 52 26 L48 36Z" fill="#9A7650"/>
        <path d="M34 34 Q44 30 50 40 Q46 50 38 48Z" fill="#9A7650" opacity=".55"/>`,
      face: `<ellipse cx="7" cy="51" rx="3.6" ry="2.8" fill="#1d1510"/>
        <path d="M8 58 q8 4 18 1" stroke="#5A4330" stroke-width="1.3" fill="none"/>
        <g class="kv-eyes"><ellipse cx="30" cy="42" rx="2.8" ry="2.5" fill="url(#kv-eye)"/><circle cx="30.8" cy="41.2" r=".8" fill="#fff"/></g>`,
    },
  );
}

function goat() {
  return quad(
    { fur: false, far: '#BDB4A4', body: '#F1EBDF', belly: '#FBF8F2', leg: '#E9E2D4', paw: '#2C241C' },
    {
      body: 'M42 72 Q48 60 68 60 Q92 57 112 60 Q130 62 130 74 Q130 88 120 92 Q96 96 72 93 Q56 93 48 89 Q40 84 42 72Z',
      tail: `<path d="M126 64 Q136 54 138 46 Q132 50 128 56 Q124 60 122 62Z" fill="#E6DFD1"/>`,
      marks: `<path d="M70 62 Q92 56 116 64 Q102 76 78 74Z" fill="#B98B57" opacity=".9"/><path d="M48 84 Q56 76 62 86Z" fill="#B98B57" opacity=".7"/>`,
      neck: `<path d="M34 48 Q44 42 56 56 Q58 70 50 80 Q42 82 36 74 Q30 62 34 48Z" fill="#EFE8DB"/>`,
      head: `<path d="M20 42 Q24 30 36 30 Q46 32 46 44 Q44 54 34 56 Q26 56 22 52Z" fill="#F1EBDF"/>
        <path d="M20 42 Q24 30 36 30 Q46 32 46 44 Q44 54 34 56 Q26 56 22 52Z" fill="url(#kv-round)"/>
        <path d="M23 42 Q12 44 8 52 Q10 58 18 58 Q26 58 30 54Z" fill="#E8E0D2"/>
        <path d="M14 58 Q12 70 18 76 Q22 68 21 58Z" fill="#D6CCBA"/>
        <path d="M34 32 Q40 14 58 12 Q48 20 42 34Z" fill="#8E7D63"/><path d="M34 32 Q40 14 58 12 Q48 20 42 34Z" fill="url(#kv-shade-h)"/>
        <path d="M38 24 l4 2 M41 20 l4 2 M45 17 l3 3" stroke="#6E5E46" stroke-width="1"/>
        <path d="M40 38 Q52 36 56 44 Q48 46 42 42Z" fill="#DDD3C2"/>`,
      face: `<ellipse cx="9.4" cy="51" rx="1.8" ry="1.3" fill="#3a2c20"/>
        <path d="M10 56 q4 2 9 1" stroke="#6E5B48" stroke-width="1.1" fill="none"/>
        <g class="kv-eyes"><ellipse cx="30" cy="41" rx="3" ry="2.5" fill="#D9A43A"/><rect x="28" y="40.4" width="4" height="1.3" rx=".6" fill="#1b130a"/></g>`,
    },
  );
}

function sheep() {
  return quad(
    { fur: false, far: '#2E241D', body: '#EFE6D6', belly: '#E4D8C2', leg: '#3A2E26', paw: '#1E1712' },
    {
      body: 'M38 74 Q38 54 64 54 Q92 48 116 56 Q136 64 134 82 Q132 98 114 98 Q90 102 66 98 Q44 98 38 74Z',
      tail: `<g filter="url(#kv-wool)"><path d="M124 70 Q146 72 146 92 Q144 106 128 104 Q120 92 122 80Z" fill="#E6DAC4"/></g>`,
      marks: `<g filter="url(#kv-wool)"><path d="M38 74 Q38 54 64 54 Q92 48 116 56 Q136 64 134 82 Q132 98 114 98 Q90 102 66 98 Q44 98 38 74Z" fill="#EFE6D6"/></g>
        ${Array.from({ length: 15 }, (_, i) => `<path d="M${48 + (i % 5) * 17} ${64 + Math.floor(i / 5) * 11} q4 -5 8 0 q4 -5 8 0" stroke="#D1C3A9" stroke-width="1.3" fill="none"/>`).join('')}`,
      neck: '',
      nearLegs: `<path d="M48 96 L49 122 L56 122 L56 96Z M114 96 L119 122 L126 122 L122 96Z" fill="#3A2E26"/><path d="M48 96 L49 122 L56 122 L56 96Z M114 96 L119 122 L126 122 L122 96Z" fill="url(#kv-shade-h)"/>`,
      head: `<path d="M20 46 Q22 32 36 32 Q48 34 48 48 Q46 60 34 62 Q24 62 20 56Z" fill="#3A2E26"/>
        <path d="M20 46 Q22 32 36 32 Q48 34 48 48 Q46 60 34 62 Q24 62 20 56Z" fill="url(#kv-round)"/>
        <path d="M22 48 Q12 50 10 56 Q14 62 24 62Z" fill="#33281F"/>
        <path d="M40 40 Q52 42 54 56 Q46 54 42 48Z" fill="#2A211B"/>
        <g filter="url(#kv-wool)"><path d="M32 34 Q40 26 50 34 Q46 40 36 40Z" fill="#EFE6D6"/></g>`,
      face: `<ellipse cx="12" cy="56" rx="1.6" ry="1.1" fill="#120b06"/>
        <g class="kv-eyes"><ellipse cx="29" cy="45" rx="2.6" ry="2.2" fill="#C99A4A"/><rect x="27.5" y="44.4" width="3.2" height="1.2" rx=".6" fill="#120b06"/></g>`,
    },
  );
}

function cabbage() {
  const leaf = (d, c) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#kv-round)"/>`;
  return `<svg class="kv-svg" viewBox="0 0 120 120" aria-hidden="true">
    ${shadow(60, 40, 112)}
    ${leaf('M10 96 Q4 60 28 44 Q40 70 44 108 Q22 110 10 96Z', '#5E9A3C')}
    ${leaf('M110 96 Q116 60 92 44 Q80 70 76 108 Q98 110 110 96Z', '#5E9A3C')}
    ${leaf('M60 22 Q96 22 100 64 Q102 98 60 108 Q18 98 20 64 Q24 22 60 22Z', '#9CCB62')}
    ${leaf('M60 32 Q86 34 88 64 Q88 92 60 98 Q32 92 32 64 Q34 34 60 32Z', '#B9DD7E')}
    ${leaf('M38 60 Q42 36 62 34 Q78 38 80 56 Q66 48 54 52 Q44 56 38 60Z', '#D3EA9A')}
    <path d="M60 36 Q58 70 60 100 M60 60 Q46 56 36 64 M60 72 Q76 66 86 72 M60 84 Q46 80 38 86 M60 50 Q72 46 80 50" stroke="#EEF7D8" stroke-width="1.6" fill="none" opacity=".8"/>
    <path d="M18 74 Q30 80 40 100 M102 74 Q90 80 80 100" stroke="#3E7426" stroke-width="1.4" fill="none" opacity=".6"/>
  </svg>`;
}

function cat() {
  return `<svg class="kv-svg" viewBox="0 0 120 140" aria-hidden="true">
    ${shadow(60, 34, 134)}
    <g filter="url(#kv-fur)">
      <path d="M86 126 Q112 122 110 96 Q104 110 88 114Z" fill="#C7823E"/>
      <path d="M34 128 Q26 96 40 78 Q60 66 78 78 Q92 96 86 128Z" fill="#DA9550"/>
      <path d="M34 128 Q26 96 40 78 Q60 66 78 78 Q92 96 86 128Z" fill="url(#kv-shade-h)"/>
      <path d="M48 128 Q48 100 60 94 Q72 100 72 128Z" fill="#F4E4CC"/>
      <path d="M40 92 q8 -4 12 2 M74 88 q6 2 8 10 M42 108 q6 -2 8 4" stroke="#A9632A" stroke-width="3" fill="none" opacity=".8"/>
      <path d="M36 54 Q34 28 40 22 L52 36 Q60 32 68 36 L80 22 Q86 28 84 54 Q82 74 60 76 Q38 74 36 54Z" fill="#DE9A56"/>
      <path d="M36 54 Q34 28 40 22 L52 36 Q60 32 68 36 L80 22 Q86 28 84 54 Q82 74 60 76 Q38 74 36 54Z" fill="url(#kv-round)"/>
      <path d="M41 28 l6 9 l-6 2Z M79 28 l-6 9 l6 2Z" fill="#F0B9A0"/>
      <path d="M52 40 l-2 -8 M60 38 v-8 M68 40 l2 -8" stroke="#A9632A" stroke-width="2.2"/>
      <path d="M48 64 Q60 74 72 64 Q68 72 60 72 Q52 72 48 64Z" fill="#F4E4CC"/>
    </g>
    <g class="kv-eyes">
      <ellipse cx="50" cy="52" rx="4.4" ry="3.8" fill="#9CC63A"/><ellipse cx="70" cy="52" rx="4.4" ry="3.8" fill="#9CC63A"/>
      <ellipse cx="50" cy="52" rx="1.2" ry="3.4" fill="#120d08"/><ellipse cx="70" cy="52" rx="1.2" ry="3.4" fill="#120d08"/>
      <circle cx="51.4" cy="50.6" r="1" fill="#fff"/><circle cx="71.4" cy="50.6" r="1" fill="#fff"/>
    </g>
    <path d="M57 60 l3 3 l3 -3Z" fill="#D9707A"/><path d="M60 63 q-3 4 -6 3 M60 63 q3 4 6 3" stroke="#6E3A20" stroke-width="1" fill="none"/>
    <path d="M44 62 l-14 -2 M44 65 l-14 2 M76 62 l14 -2 M76 65 l14 2" stroke="#F8EFE4" stroke-width=".8"/>
  </svg>`;
}

// ------------------------------------------------------------------ qahramonlar ro'yxati

const ART = {
  chopon: () => human({ robe: 'url(#kv-stripe-d)', sleeve: 'url(#kv-stripe-d)', belt: '#C9962E', hat: 'telpak', beard: 'full', beardColor: '#4A3324', extras: ['staff'], pants: '#3A3026' }),
  ota: () => human({ robe: 'url(#kv-stripe-c)', belt: '#E2C25A', hat: 'doppi', beard: 'full', beardColor: '#2E1E14', hair: 'short' }),
  ona: () => human({ female: true, robe: 'url(#kv-atlas-b)', hat: 'romol', scarf: '#8A2E4A', hair: 'bun', pants: '#2B3E7A' }),
  ogil: () => human({ child: true, robeLen: 'short', robe: '#F2EEE6', belt: '#2A6E55', hat: 'doppi', hair: 'short', pants: '#34495E', boots: '#4A2E1C' }),
  ogil2: () => human({ child: true, robeLen: 'short', robe: '#DCE8F0', belt: '#B5465A', hat: 'doppi', hair: 'short', pants: '#3D3428', boots: '#4A2E1C' }),
  qiz: () => human({ child: true, female: true, robe: 'url(#kv-atlas-a)', hat: 'doppi', hair: 'braids', pants: '#7A1F2B' }),
  qiz2: () => human({ child: true, female: true, robe: 'url(#kv-atlas-c)', hat: 'doppi', hair: 'braids', hairColor: '#3B2414', pants: '#2B4FA8' }),
  qorovul: () => human({ robe: '#26385A', sleeve: '#26385A', belt: '#8E6216', hat: 'cap', beard: 'moustache', hair: 'short', extras: ['buttons', 'whistle', 'lantern'], pants: '#1E2A40', collar: '#1A2638' }),
  ogri: () => human({ robe: '#2E3138', sleeve: '#2E3138', hat: 'hood', beard: 'stubble', beardColor: '#2B2118', angry: true, mask: true, extras: ['rope'], pants: '#1E2026', back: EXTRAS.sack }),
  buvi: () => human({ female: true, old: true, robe: '#4A3A5A', hat: 'romol', scarf: '#F2EDE2', scarfDot: '#B8A98A', hair: 'bun', hairColor: '#CFCAC2', browColor: '#9A9088', extras: ['cane'], pants: '#3A2E44' }),
  savdogar: () => human({ robe: 'url(#kv-stripe-b)', belt: '#2A6E55', hat: 'salla', beard: 'full', beardColor: '#2A1B12', extras: ['pouch'] }),
  savdogar2: () => human({ robe: 'url(#kv-stripe-a)', belt: '#C9962E', hat: 'salla', beard: 'moustache', hair: 'short', extras: ['pouch'] }),
  savdogar3: () => human({ robe: 'url(#kv-stripe-c)', belt: '#2A6E55', hat: 'doppi', beard: 'full', beardColor: '#7A6A5E', old: true, extras: ['pouch'] }),
  qaroqchi: () => human({ robe: '#4A3A2A', sleeve: '#4A3A2A', belt: '#A61E24', hat: 'headband', beard: 'stubble', beardColor: '#1E140E', angry: true, extras: ['dagger'], pants: '#2A221A' }),
  qaroqchi2: () => human({ robe: '#3A3F2E', sleeve: '#3A3F2E', belt: '#A61E24', hat: 'headband', beard: 'full', beardColor: '#1E140E', angry: true, extras: ['dagger'], pants: '#23261C' }),
  qaroqchi3: () => human({ robe: '#4E2C2C', sleeve: '#4E2C2C', belt: '#1E140E', hat: 'headband', beard: 'moustache', hair: 'short', angry: true, extras: ['dagger'], pants: '#2A1A1A' }),
  bori: wolf,
  echki: goat,
  karam: cabbage,
  qoy: sheep,
  it: dog,
  mushuk: cat,
};

/** Qahramon rasmi (SVG matni) va o'lchami: odamlar baland, hayvonlar keng. */
export function art(name) {
  const f = ART[name];
  return f ? f() : '';
}
export const WIDE = new Set(['bori', 'echki', 'qoy', 'it']);
export const SMALL = new Set(['karam', 'mushuk']);
