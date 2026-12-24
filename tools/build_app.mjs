// Izquvar Mini App uchun shriftlarni tayyorlaydi (node_modules → public/app/fonts).
// Ishga tushirish: npm run build:app
import { cp, mkdir } from 'node:fs/promises';

const fonts = 'public/app/fonts';
await mkdir(fonts, { recursive: true });
await cp('node_modules/@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', `${fonts}/special-elite-latin-400-normal.woff2`);
for (const f of ['nunito-latin-600-normal.woff2', 'nunito-latin-800-normal.woff2'])
  await cp(`node_modules/@fontsource/nunito/files/${f}`, `${fonts}/${f}`);
console.log('Izquvar tayyor: public/app');

// Keshni chetlab o'tish: CI'da (BUILD_ID) kod va uslublar v/<id>/ papkasiga ko'chiriladi va index.html shularga
// ishora qiladi. Telegram eski fayllarni keshda saqlab qolsa ham, yangi versiya bir butun holda yuklanadi
// (yangi main.js eski avatar.js bilan aralashib qolmaydi).
import { readFile, writeFile } from 'node:fs/promises';
const id = process.env.BUILD_ID;
if (id) {
  const dir = `public/app/v/${id}`;
  await mkdir(dir, { recursive: true });
  await cp('public/app/js', `${dir}/js`, { recursive: true });
  await cp('public/app/karvon', `${dir}/karvon`, { recursive: true });
  const css = await readFile('public/app/style.css', 'utf8');
  await writeFile(`${dir}/style.css`, css.replaceAll("url('fonts/", "url('../../fonts/"));
  let html = await readFile('public/app/index.html', 'utf8');
  html = html
    .replace('href="style.css"', `href="v/${id}/style.css"`)
    .replace('href="karvon/karvon.css"', `href="v/${id}/karvon/karvon.css"`)
    .replace('src="js/main.js"', `src="v/${id}/js/main.js"`);
  if (!html.includes(`v/${id}/js/main.js`)) throw new Error('index.html: main.js topilmadi');
  await writeFile('public/app/index.html', html);
  console.log(`Versiya: v/${id}`);
}
