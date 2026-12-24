// Detektiv kiyimlari: katalog, narxlar va noyob narsalar shartlari. Telefon ham, server ham shu faylni ishlatadi. (SVU)

export const SLOTS = [
  { id: 'base', name: 'Qahramon' },
  { id: 'hat', name: 'Bosh kiyim' },
  { id: 'coat', name: 'Kiyim' },
  { id: 'glasses', name: "Ko'zoynak" },
  { id: 'tool', name: 'Asbob' },
  { id: 'pet', name: 'Hamroh' },
];

/** price: 0 — tekin; rare — faqat yutuq bilan ochiladi (sotilmaydi). */
export const ITEMS = [
  { id: 'boy', slot: 'base', name: "O'g'il bola", price: 0 },
  { id: 'girl', slot: 'base', name: 'Qiz bola', price: 0 },

  { id: 'doppi', slot: 'hat', name: "Do'ppi", price: 0 },
  { id: 'hat-none', slot: 'hat', name: 'Boshyalang', price: 0 },
  { id: 'cap', slot: 'hat', name: 'Agent kepkasi', price: 60 },
  { id: 'telpak', slot: 'hat', name: 'Telpak', price: 120 },
  { id: 'fedora', slot: 'hat', name: 'Detektiv shlyapasi', price: 160 },
  { id: 'deerstalker', slot: 'hat', name: "Izquvar qalpog'i", price: 250 },
  { id: 'karvon', slot: 'hat', name: 'Karvonboshi sallasi', rare: 'karvon' },

  { id: 'koylak', slot: 'coat', name: "Oq ko'ylak", price: 0 },
  { id: 'kurtka', slot: 'coat', name: 'Charm kurtka', price: 120 },
  { id: 'atlas', slot: 'coat', name: "Atlas to'n", price: 150 },
  { id: 'chopon', slot: 'coat', name: 'Zarbof chopon', price: 200 },
  { id: 'plashch', slot: 'coat', name: 'Detektiv plashi', price: 250 },
  { id: 'mundir', slot: 'coat', name: 'Agentlik mundiri', rare: 'iq' },

  { id: 'glasses-none', slot: 'glasses', name: "Ko'zoynaksiz", price: 0 },
  { id: 'round', slot: 'glasses', name: "Dumaloq ko'zoynak", price: 60 },
  { id: 'dark', slot: 'glasses', name: "Qora ko'zoynak", price: 100 },
  { id: 'monocle', slot: 'glasses', name: 'Monokl', price: 180 },

  { id: 'tool-none', slot: 'tool', name: "Qo'li bo'sh", price: 0 },
  { id: 'notebook', slot: 'tool', name: 'Bloknot', price: 50 },
  { id: 'lupa', slot: 'tool', name: 'Lupa', price: 80 },
  { id: 'lantern', slot: 'tool', name: 'Fonar', price: 120 },
  { id: 'goldlupa', slot: 'tool', name: 'Oltin lupa', rare: 'rank' },

  { id: 'pet-none', slot: 'pet', name: "Hamrohsiz", price: 0 },
  { id: 'qoy', slot: 'pet', name: "Qo'zichoq", price: 200 },
  { id: 'mushuk', slot: 'pet', name: 'Mushuk', price: 300 },
  { id: 'it', slot: 'pet', name: 'Iz bosar it', price: 400 },
];

export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Noyob narsalar shartlari (server ham aynan shuni tekshiradi). */
export const RARE = {
  iq: { text: "Izquvarning 30 ta ishini yoping", need: 30 },
  karvon: { text: "Ipak yo'lining 35 ta jumbog'ini yeching", need: 35 },
  rank: { text: "«Bosh inspektor» unvoniga yeting (5000 tajriba)", need: 5000 },
};

export const DEFAULT_LOOK = { base: 'boy', hat: 'doppi', coat: 'koylak', glasses: 'glasses-none', tool: 'tool-none', pet: 'pet-none' };

/** Noyob shartlar bajarilganmi: { iq: yopilgan ishlar, karvon: yechilgan jumboqlar, xp } */
export const rareOk = (key, p) => (key === 'iq' ? p.iq >= RARE.iq.need : key === 'karvon' ? p.karvon >= RARE.karvon.need : key === 'rank' ? p.xp >= RARE.rank.need : false);

/** Ko'rinishni tozalaydi: noma'lum yoki ruxsatsiz narsa o'rniga — standart. */
export function cleanLook(look, progress) {
  const out = { ...DEFAULT_LOOK };
  if (!look || typeof look !== 'object') return out;
  for (const slot of SLOTS) {
    const it = ITEM[look[slot.id]];
    if (!it || it.slot !== slot.id) continue;
    if (it.rare && !(progress && rareOk(it.rare, progress))) continue;
    out[slot.id] = it.id;
  }
  return out;
}
