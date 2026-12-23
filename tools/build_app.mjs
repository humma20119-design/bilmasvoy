// Izquvar Mini App uchun shriftlarni tayyorlaydi (node_modules → public/app/fonts).
// Ishga tushirish: npm run build:app
import { cp, mkdir } from 'node:fs/promises';

const fonts = 'public/app/fonts';
await mkdir(fonts, { recursive: true });
await cp('node_modules/@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', `${fonts}/special-elite-latin-400-normal.woff2`);
for (const f of ['nunito-latin-600-normal.woff2', 'nunito-latin-800-normal.woff2'])
  await cp(`node_modules/@fontsource/nunito/files/${f}`, `${fonts}/${f}`);
console.log('Izquvar tayyor: public/app');
