// Detektiv obrazlari: realistik rasmlar (public/app/img/det/), narxlar va noyob obrazlar shartlari.
// Telefon ham, server ham shu faylni ishlatadi. (SVU)

export const BASES = [
  { id: 'boy', name: "O'g'il bola" },
  { id: 'girl', name: 'Qiz bola' },
];

/**
 * Obrazlar. price: 0 — tekin; rare — faqat yutuq bilan ochiladi (sotilmaydi).
 * ready: rasmi tayyor (public/app/img/det/<id>.webp va <id>-head.webp). Tayyor bo'lmaganlari ko'rsatilmaydi.
 */
export const OUTFITS = [
  { id: 'b-oddiy', base: 'boy', name: "Do'ppi va oq ko'ylak", price: 0, ready: true },
  { id: 'b-plashch', base: 'boy', name: 'Detektiv plashi', price: 250, ready: true },
  { id: 'b-chopon', base: 'boy', name: 'Zarbof chopon', price: 200, ready: true },
  { id: 'b-kurtka', base: 'boy', name: 'Charm kurtka', price: 150, ready: true },
  { id: 'b-agent', base: 'boy', name: 'Maxfiy agent', price: 180, ready: true },
  { id: 'b-sherlok', base: 'boy', name: 'Sherlok kiyimi', price: 300, ready: true },
  { id: 'b-mundir', base: 'boy', name: 'Agentlik mundiri', rare: 'iq', ready: true },
  { id: 'b-karvon', base: 'boy', name: 'Karvonboshi', rare: 'karvon', ready: true },
  { id: 'b-oltin', base: 'boy', name: 'Oltin lupa egasi', rare: 'rank', ready: true },

  { id: 'g-oddiy', base: 'girl', name: "Atlas ko'ylak", price: 0, ready: true },
  { id: 'g-plashch', base: 'girl', name: 'Detektiv plashi', price: 250, ready: true },
  { id: 'g-chopon', base: 'girl', name: 'Zarbof chopon', price: 200, ready: true },
  { id: 'g-kurtka', base: 'girl', name: 'Charm kurtka', price: 150, ready: true },
  { id: 'g-agent', base: 'girl', name: 'Maxfiy agent', price: 180, ready: true },
  { id: 'g-sherlok', base: 'girl', name: 'Sherlok kiyimi', price: 300, ready: true },
  { id: 'g-mundir', base: 'girl', name: 'Agentlik mundiri', rare: 'iq', ready: true },
  { id: 'g-karvon', base: 'girl', name: 'Karvonboshi', rare: 'karvon', ready: true },
  { id: 'g-oltin', base: 'girl', name: 'Oltin lupa egasi', rare: 'rank', ready: true },
];

export const PETS = [
  { id: 'pet-none', name: 'Hamrohsiz', price: 0, ready: true },
  { id: 'qoy', name: "Qo'zichoq", price: 200 },
  { id: 'mushuk', name: 'Mushuk', price: 300 },
  { id: 'it', name: 'Iz bosar it', price: 400 },
];

export const ITEM = Object.fromEntries([...OUTFITS, ...PETS].map((i) => [i.id, i]));

/** Noyob obrazlar shartlari (server ham aynan shuni tekshiradi). */
export const RARE = {
  iq: { text: "Izquvarning 30 ta ishini yoping", need: 30 },
  karvon: { text: "Ipak yo'lining 35 ta jumbog'ini yeching", need: 35 },
  rank: { text: "«Bosh inspektor» unvoniga yeting (5000 tajriba)", need: 5000 },
};

/** Noyob shartlar bajarilganmi: { iq: yopilgan ishlar, karvon: yechilgan jumboqlar, xp } */
export const rareOk = (key, p) => (key === 'iq' ? p.iq >= RARE.iq.need : key === 'karvon' ? p.karvon >= RARE.karvon.need : key === 'rank' ? p.xp >= RARE.rank.need : false);

/** Qahramon uchun boshlang'ich obraz: tekinlardan birinchisi, u hali tayyor bo'lmasa — birinchi tayyor obraz. */
export function starter(base) {
  const list = OUTFITS.filter((o) => o.base === base && o.ready);
  return (list.find((o) => !o.rare && !o.price) || list.find((o) => !o.rare) || list[0] || OUTFITS.find((o) => o.ready))?.id || null;
}

export const DEFAULT_LOOK = { base: 'boy', outfit: starter('boy'), pet: 'pet-none' };

/** Ko'rinishni tozalaydi: noma'lum, tayyor bo'lmagan yoki ruxsatsiz narsa o'rniga — boshlang'ichi. */
export function cleanLook(look, progress) {
  const base = look?.base === 'girl' && starter('girl') && OUTFITS.some((o) => o.base === 'girl' && o.ready) ? 'girl' : 'boy';
  const o = ITEM[look?.outfit];
  const okOutfit = o && o.base === base && o.ready && (!o.rare || (progress && rareOk(o.rare, progress)));
  const p = ITEM[look?.pet];
  const okPet = p && PETS.includes(p) && p.ready;
  return { base, outfit: okOutfit ? o.id : starter(base), pet: okPet ? p.id : 'pet-none' };
}
