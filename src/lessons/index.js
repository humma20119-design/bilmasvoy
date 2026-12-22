// Tayyor darslar ro'yxati. Dars faqat test/standard.test.js dagi 8 bandli standartdan o'tsa, shu yerga
// va src/curriculum.js dagi moduliga qo'shiladi.
//
// Dars moduli nimalarni beradi (namuna: ./kasrlar.js):
//   id, grade, module, title, short          — nomi va o'quv rejasidagi o'rni
//   goals[]                                  — 2–4 ta aniq natija (maqsad)
//   titles[6]                                — Bilmasvoyning shu darsdagi o'sish bosqichlari
//   kinds { mashq, matnli, nostandart }      — 3 daraja masala
//   levels {1,2,3}                           — qiyinlik parametrlari va masala turlari ulushi
//   generate(rng, opts) / correct(p)         — masala yaratish va to'g'ri javob
//   misconceptions[] / findMisconception / diagnose — xatolar bazasi
//   answer { parse, equal, format, prompt, invalid, example } — javob turi
//   statement(p) / tokens(p, value, color) / picture / pictureHint / visual — ko'rgazma
//   onCorrect(p, ans)                        — to'g'ri javobga qo'shimcha izoh
//   reasoning / whereOptions / whereRetry / genericHint — Bilmasvoyning fikrlashi
//   why { ... analyze, samples }             — "nega?" bosqichi va o'z so'zi bilan tushuntirish

import * as kasrlar from './kasrlar.js';
import * as aralash from './aralash.js';
import * as butundan from './butundan.js';
import * as otib from './otib.js';
import * as kopaytirish from './kopaytirish.js';
import * as qism from './qism.js';
import * as aylantirish from './aylantirish.js';
import * as taqqoslash from './taqqoslash.js';
import * as sonliNur from './sonli_nur.js';

export const LESSONS = {
  [kasrlar.id]: kasrlar,
  [aralash.id]: aralash,
  [butundan.id]: butundan,
  [otib.id]: otib,
  [kopaytirish.id]: kopaytirish,
  [qism.id]: qism,
  [aylantirish.id]: aylantirish,
  [taqqoslash.id]: taqqoslash,
  [sonliNur.id]: sonliNur,
};

export const DEFAULT_LESSON = kasrlar.id;

export function getLesson(id) {
  return LESSONS[id] || null;
}
