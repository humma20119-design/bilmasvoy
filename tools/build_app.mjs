// Mini App uchun fayllarni tayyorlaydi: engine modullari va shriftlar public/app ichiga ko'chiriladi.
// Ishga tushirish: npm run build:app
import { cp, mkdir, rm } from 'node:fs/promises';

const lib = 'public/app/lib';
await rm(lib, { recursive: true, force: true });
await mkdir(`${lib}/lessons`, { recursive: true });
for (const f of ['engine.js', 'persona.js', 'adaptive.js', 'explain.js', 'fraction.js', 'curriculum.js', 'decorate.js', 'render.js', 'glyphs.js']) await cp(`src/${f}`, `${lib}/${f}`);
await cp('src/lessons', `${lib}/lessons`, { recursive: true });

const fonts = 'public/app/fonts';
await mkdir(fonts, { recursive: true });
for (const f of ['kalam-latin-400-normal.woff2', 'kalam-latin-700-normal.woff2'])
  await cp(`node_modules/@fontsource/kalam/files/${f}`, `${fonts}/${f}`);
for (const f of ['nunito-latin-700-normal.woff2', 'nunito-latin-800-normal.woff2'])
  await cp(`node_modules/@fontsource/nunito/files/${f}`, `${fonts}/${f}`);
// Izquvar o'yini uchun shriftlar
const iqFonts = 'public/app/izquvar/fonts';
await mkdir(iqFonts, { recursive: true });
await cp('node_modules/@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', `${iqFonts}/special-elite-latin-400-normal.woff2`);
for (const f of ['nunito-latin-600-normal.woff2', 'nunito-latin-800-normal.woff2'])
  await cp(`node_modules/@fontsource/nunito/files/${f}`, `${iqFonts}/${f}`);
console.log('Mini App tayyor: public/app (Bilmasvoy va Izquvar)');
