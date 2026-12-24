// O'yinchining detektivi: realistik rasmlar (public/app/img/det/), yonida hamrohi. (SVU)
import { cleanLook } from './wardrobe-data.js';

const IMG = 'img/det/';
const show = (look) => cleanLook(look, { iq: 99, karvon: 99, xp: 1e9 }); // ko'rsatishda noyoblar ham chiqadi

/** To'liq detektiv (yonida hamrohi bilan). */
export function avatarHtml(look, cls = 'av') {
  const l = show(look);
  if (!l.outfit) return '';
  const pet = l.pet !== 'pet-none';
  const gad = l.gadget !== 'gad-none';
  return `<span class="${cls}${pet ? ' with-pet' : ''}${gad ? ' with-gad' : ''}">${gad ? `<img class="av-gad" src="${IMG}gad-${l.gadget}.webp" alt="" decoding="async">` : ''}<img class="av-fig" src="${IMG}${l.outfit}.webp" alt="" decoding="async">${
    pet ? `<img class="av-pet" src="${IMG}pet-${l.pet}.webp" alt="" decoding="async">` : ''
  }</span>`;
}

/** Faqat yuz — reyting ro'yxati va bosh sahifa uchun. */
export function headHtml(look, cls = 'av-head') {
  const l = show(look);
  return l.outfit ? `<img class="${cls}" src="${IMG}${l.outfit}-head.webp" alt="" loading="lazy" decoding="async">` : '';
}

/** Obraz yoki hamroh rasmi (do'kon kartochkasi uchun). */
export const outfitImg = (id, cls = 'pv-img') => `<img class="${cls}" src="${IMG}${id}.webp" alt="" loading="lazy" decoding="async">`;
export const petImg = (id, cls = 'pv-img') => (id === 'pet-none' ? '' : `<img class="${cls}" src="${IMG}pet-${id}.webp" alt="" loading="lazy" decoding="async">`);
export const gadImg = (id, cls = 'pv-img') => (id === 'gad-none' ? '' : `<img class="${cls}" src="${IMG}gad-${id}.webp" alt="" loading="lazy" decoding="async">`);

const load = (src) =>
  new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

/** Do'stlarga yuboriladigan karta (800×800 PNG, base64 — "data:" qismisiz). */
export async function cardPng(look, { nick, rank, stars, cases }) {
  const l = show(look);
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 800;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(400, 300, 40, 400, 360, 560);
  bg.addColorStop(0, '#2E4052');
  bg.addColorStop(1, '#10171F');
  g.fillStyle = bg;
  g.fillRect(0, 0, 800, 800);
  const spot = g.createRadialGradient(400, 650, 10, 400, 650, 260);
  spot.addColorStop(0, 'rgba(242,201,107,.35)');
  spot.addColorStop(1, 'rgba(242,201,107,0)');
  g.fillStyle = spot;
  g.fillRect(0, 380, 800, 420);
  g.textAlign = 'center';
  g.fillStyle = '#F2C96B';
  g.font = '700 54px Georgia, serif';
  g.fillText('I Z Q U V A R', 400, 82);
  g.fillStyle = '#9FB0BC';
  g.font = '26px sans-serif';
  g.fillText('detektivlik agentligi', 400, 122);
  const fig = await load(`${IMG}${l.outfit}.webp`);
  const pet = l.pet !== 'pet-none' ? await load(`${IMG}pet-${l.pet}.webp`).catch(() => null) : null;
  const gad = l.gadget !== 'gad-none' ? await load(`${IMG}gad-${l.gadget}.webp`).catch(() => null) : null;
  const fh = 540;
  const fw = (fig.width / fig.height) * fh;
  const cx = pet && !gad ? 320 : gad && !pet ? 480 : 400;
  if (gad) g.drawImage(gad, pet ? 40 : 120, 430, 250, 250);
  g.drawImage(fig, cx - fw / 2, 140, fw, fh);
  if (pet) g.drawImage(pet, 510, 450, 230, 230);
  g.fillStyle = '#F7EEDA';
  g.beginPath();
  g.roundRect(70, 676, 660, 96, 24);
  g.fill();
  g.fillStyle = '#1E2833';
  g.font = '800 36px sans-serif';
  g.fillText(nick || 'Detektiv', 400, 718);
  g.fillStyle = '#6B5A3A';
  g.font = '24px sans-serif';
  g.fillText(`${rank}${cases ? ` · ${cases} ta ish` : ''}${stars ? ` · ${stars} yulduz` : ''}`, 400, 755);
  return c.toDataURL('image/png').split(',')[1];
}
