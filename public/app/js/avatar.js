// O'yinchining detektivi: kiyimlar katalogi asosida qo'lda chizilgan SVG (Ipak yo'li qahramonlari bilan bir uslubda). (SVU)
import { human, art, DEFS } from '../karvon/art.js';
import { DEFAULT_LOOK } from './wardrobe-data.js';

const COATS = {
  koylak: { robe: '#EDE8DC', sleeve: '#E4DED0', belt: '#2A6E55', robeLen: 'short', pants: '#34495E' },
  kurtka: { robe: '#5A3A24', sleeve: '#553621', collar: '#3E2716', robeLen: 'short', extras: ['buttons'], pants: '#2F3A48' },
  atlas: { robe: 'url(#kv-atlas-a)', sleeve: 'url(#kv-atlas-a)', belt: '#C9962E', pants: '#7A1F2B' },
  chopon: { robe: 'url(#kv-stripe-d)', sleeve: 'url(#kv-stripe-d)', belt: '#C9962E', pants: '#3A3026' },
  plashch: { robe: '#B8955E', sleeve: '#A8854E', belt: '#6E5030', collar: '#8E6E40', extras: ['buttons'], pants: '#2F3A48' },
  mundir: { robe: '#26385A', sleeve: '#26385A', belt: '#C9962E', collar: '#1A2638', extras: ['buttons', 'whistle'], pants: '#1E2A40' },
};
const HATS = new Set(['doppi', 'cap', 'telpak', 'fedora', 'deerstalker', 'karvon']);
const TOOLS = new Set(['notebook', 'lupa', 'lantern', 'goldlupa']);

function figure(look) {
  const l = { ...DEFAULT_LOOK, ...look };
  const girl = l.base === 'girl';
  const coat = COATS[l.coat] || COATS.koylak;
  return human({
    ...coat,
    female: girl,
    hair: girl ? 'braids' : 'short',
    hairColor: '#2B1B12',
    hat: HATS.has(l.hat) ? l.hat : undefined,
    glasses: l.glasses,
    boots: '#3A2416',
    extras: [...(coat.extras || []), ...(TOOLS.has(l.tool) ? [l.tool] : [])],
  });
}

const inner = (svg) => svg.replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const viewBox = (svg) => (svg.match(/viewBox="([^"]+)"/) || [])[1];

/** To'liq detektiv (yonida hamrohi bilan). */
export function avatarSvg(look, cls = 'av-svg') {
  const fig = figure(look);
  const petName = look?.pet && look.pet !== 'pet-none' ? look.pet : null;
  const pet = petName ? art(petName) : '';
  const fx = pet ? 6 : 40;
  const petW = petName === 'mushuk' ? 70 : 96;
  const petVb = viewBox(pet) || '0 0 160 132';
  const [, , vw, vh] = petVb.split(' ').map(Number);
  const petH = (petW * vh) / vw;
  return `<svg class="${cls}" viewBox="0 0 200 216" aria-hidden="true">
    <svg x="${fx}" y="2" width="120" height="212" viewBox="0 0 120 212">${inner(fig)}</svg>
    ${pet ? `<svg x="${200 - petW - 2}" y="${214 - petH}" width="${petW}" height="${petH}" viewBox="${petVb}">${inner(pet)}</svg>` : ''}
  </svg>`;
}

/** Faqat bosh qismi — reyting ro'yxati uchun. */
export function headSvg(look, cls = 'av-head') {
  return `<svg class="${cls}" viewBox="22 8 76 76" aria-hidden="true">${inner(figure(look))}</svg>`;
}

/** Faqat odamning o'zi (hamrohsiz): crop — 'body' (to'liq) yoki 'bust' (qo'llari bilan yuqori qismi). */
export function figureSvg(look, crop = 'body', cls = 'av-fig') {
  const vb = crop === 'bust' ? '6 12 116 164' : '0 4 120 210';
  return `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner(figure(look))}</svg>`;
}

/** Gradient va naqshlar sahifada bir marta bo'lishi kerak. */
export function ensureDefs() {
  if (document.getElementById('kv-defs')) return;
  const d = document.createElement('div');
  d.id = 'kv-defs';
  d.innerHTML = DEFS;
  document.body.prepend(d);
}

const xml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Do'stlarga yuboriladigan karta (mustaqil SVG — rasmga aylantirish uchun). */
export function cardSvg(look, { nick, rank, stars, cases }) {
  const defs = (DEFS.match(/<defs>[\s\S]*<\/defs>/) || [''])[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    ${defs}
    <defs>
      <radialGradient id="card-bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#2B3B4C"/><stop offset="1" stop-color="#121A23"/></radialGradient>
      <radialGradient id="card-spot" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F2C96B" stop-opacity=".32"/><stop offset="1" stop-color="#F2C96B" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#card-bg)"/>
    <ellipse cx="400" cy="420" rx="330" ry="300" fill="url(#card-spot)"/>
    <text x="400" y="86" text-anchor="middle" font-family="Georgia, serif" font-size="58" font-weight="700" letter-spacing="6" fill="#F2C96B">IZQUVAR</text>
    <text x="400" y="128" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#9FB0BC">detektivlik agentligi</text>
    <svg x="150" y="150" width="500" height="540" viewBox="0 0 200 216">${inner(avatarSvg(look, 'c'))}</svg>
    <rect x="70" y="676" width="660" height="96" rx="24" fill="#F7EEDA"/>
    <text x="400" y="718" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="800" fill="#1E2833">${xml(nick || 'Detektiv')}</text>
    <text x="400" y="755" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#6B5A3A">${xml(rank)}${cases ? ` · ${cases} ta ish` : ''}${stars ? ` · ${stars} yulduz` : ''}</text>
  </svg>`;
}

/** SVG kartani PNG'ga aylantiradi (base64, "data:" qismisiz). */
export function cardPng(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 800;
      c.getContext('2d').drawImage(img, 0, 0);
      resolve(c.toDataURL('image/png').split(',')[1]);
    };
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}
