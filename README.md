# 🕵️ Izquvar — detektivlik agentligi

Hamma yoshdagilar uchun mantiqiy detektiv o'yini — Telegram Mini App. Muallif: **SVU**.

Eski shaharda g'alati ishlar ko'payib ketdi. O'yinchi — agentlikning yangi stajyori. Har bir ishda bir nechta
gumonlanuvchi bor; jumboqlarni yechib dalil to'playdi va oxirida aybdorni ko'rsatadi.

## Qanday ishlaydi

- **Ish** — gumonlanuvchilar va dalillar zanjiri. Gumonlanuvchilarning ko'rinadigan belgilari bor: ko'zoynak,
  bosh kiyim (do'ppi yoki beret), sharf, kiyim rangi. Har bir jumboq bitta dalil ochadi ("Aybdor ko'zoynak
  taqadi"). Dalillar birgalikda aybdorni yagona qilib ko'rsatadi va ularning har biri kerak.
- **12 xil jumboq** (`public/app/js/puzzles/`), qiyinlik 1–5, javoblari avtomatik tekshiriladi:
  - ✉️ shifrlangan xat — siljish g'ildiragi, raqamli yozuv, teskari yozuv, ikki qatlamli shifr;
  - 🗣️ guvohlar — kim rost gapiryapti;
  - ▦ alibi jadvali — kim qayerda edi;
  - ⏱️ voqealar tartibi;
  - 🔍 voqea joyi — rasmga qarab guvohning yolg'onini topish;
  - 🗺️ izdan borish — xaritada qochoqning yo'li;
  - 🔐 seyf kodi — urinishlar va «nechta raqam joyida» belgilaridan kodni topish (yechim yagona);
  - 📹 kuzatuv kamerasi — ikki suratdagi farqlar (qiyinida o'xshash narsalar: 🍎/🍏);
  - 🧠 guvoh xotirasi — stolni bir necha soniya ko'rib, savollarga javob berish;
  - ⚖️ tarozi — muvozanatdagi tarozilardan og'irlikni topish;
  - 🔢 kod qatori — sonlar ketma-ketligining keyingi a'zosi;
  - ◆ Soya naqshi — 3×3 jadvaldagi shakllar qoidasi.
- **Kampaniya — 3 tuman, 30 ta ish**: Eski shahar → Katta bozor → Eski qal'a. Qiyinlik bosqichma-bosqich oshadi:
  bir ishdagi jumboqlar 2 → 6 ta, qiyinlik 1 → 5, gumonlanuvchilar 4 → 8; har tumanda yangi jumboq turlari
  (birinchi uchraganda «YANGI» belgisi). Har tuman boss ishi bilan tugaydi.
- **Kun ishi** (hamma uchun bir xil, ketma-ket kunlarga bonus) va cheksiz **tasodifiy ishlar** — qiyinligi,
  jumboqlar soni va turlari unvonga qarab oshadi.
- **So'roq xonasi** — oxirgi qadam: har bir gumonlanuvchining fe'l-atvori va alibisi bor; o'yinchi begunohni
  uni oqlaydigan dalil bilan oqlaydi, aybdor esa tan oladi (sababini aytadi).
- **Burilishlar** — soxta dalil (aybdor qoldirgan yolg'on dalilni topish kerak) va shoshilinch ishlar (taymer,
  vaqtida yopilsa bonus).
- **Ovoz va harakat** — Web Audio bilan sintez qilingan ovozlar (`js/audio.js`), animatsiyalar; ovozni o'chirish mumkin.
- **Reyting** — umumiy (tajriba) va bugungi kun ishi (yulduz, vaqt); o'yinchi o'z laqabini tanlaydi (standart —
  "Agent Tulki-27", haqiqiy ism emas); natijani do'stlarga ulashish.
- **Aldashga qarshi himoya** — reyting ballini telefon emas, server hisoblaydi (`src/ranked.js`):
  - ish ochilganda server vaqtni o'z soati bo'yicha belgilaydi (`/api/run/start`);
  - ish yopilganda telefon faqat javoblarni yuboradi (`/api/run/finish`): server ishni o'sha urug'dan qayta tuzib,
    har bir jumboq javobini, soxta dalilni va kim qaysi dalil bilan oqlanganini tekshiradi;
  - juda tez yechilgan ish (inson buncha tez yecha olmaydi) rad etiladi; shoshilinch ish vaqti ham server soatidan;
  - yurish ishi bir marta, kun ishi kuniga bir marta (birinchi urinish), tasodifiy ishlar kuniga 15 tagacha
    hisoblanadi; tasodifiy ish qiyinligi serverdagi tasdiqlangan unvondan oshmaydi;
  - bir ishni ikki marta yuborish yoki boshqa o'yinchining ishini yopish mumkin emas.

  Chegarasi: o'yin kodi ochiq, shuning uchun jumboqlarni o'zi yechadigan dastur yozgan odam baribir "odamday tez"
  o'ynay oladi, xato/maslahat sonini ham kamaytirib ko'rsata oladi. Sovg'ali bellashuvda g'oliblar natijasini
  (`runs` jadvalidagi vaqtlar) qo'lda ko'rib chiqish yoki finalni jonli o'tkazish kerak.

  Jadvallar — `schema.sql` (`runs`, `solved`, `scores`, `vdaily`). Eski `players.xp` va `daily` raqamlari
  (telefon o'zi yuborgan) o'chirilmagan, lekin reytingda ko'rsatilmaydi.
- Unvonlar (Stajyor → Afsonaviy izquvar), tajriba, tangalar (maslahat uchun), yulduzlar (xatosiz va
  maslahatsiz — 3 ⭐). Natijalar Telegram bulutida (CloudStorage) saqlanadi.
- Ishlar urug'dan (seed) tuziladi: bir xil urug' — bir xil ish. Bu kun ishini hamma uchun bir xil qiladi va
  keyingi qadam — **guruh bo'lib o'ynash** (har kim ishning o'z qismini ko'radi) uchun asos.

## Tuzilishi

| Joy | Nima |
| --- | --- |
| `public/app/` | Mini App: `index.html`, `style.css`, `js/main.js` (ekranlar), `js/case.js` (ish tuzuvchi), `js/art.js` (portretlar, xona rasmi) |
| `public/app/js/puzzles/` | Jumboq tuzuvchilari va tekshiruvchilari |
| `src/worker.js` | Telegram bot (Cloudflare Worker): o'yinni ochadigan tugma, `/yordam`; reyting API |
| `src/ranked.js` | Natijani serverda tekshirish: ishni qayta tuzish, javoblar, vaqt, ball |
| `test/` | `npm test` — jumboqlar, ishlar va bot testlari |
| `.github/workflows/deploy.yml` | Test → GitHub Pages (Mini App) → Cloudflare (bot), webhook, buyruqlar, menyu tugmasi |

Mini App GitHub Pages'da joylashgan (`https://<owner>.github.io/<repo>/`): Cloudflare workers.dev manzillari
ba'zi mobil tarmoqlarda (QUIC/HTTP3) ochilmaydi, Pages esa ochiladi.

## Ishga tushirish

GitHub Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `TELEGRAM_BOT_TOKEN`. Settings → Pages →
Source: **GitHub Actions**. `main` ga push qilinsa, hammasi avtomatik joylanadi.

Mahalliy sinov: `npm install && npm run build:app && npm test`, keyin `public/app` ni istalgan statik server
bilan oching.

## Egasi uchun: /statistika

Botga birinchi bo'lib **/egasi** yuborgan odam bot egasi bo'ladi (bir marta; keyin boshqalar ololmaydi).
Egasi **/statistika** yuborsa: botga yozganlar soni (jami, bugun, 7 kun), serverga ulangan o'yinchilar,
bugun ochilgan/yopilgan ishlar, rad etilgan natijalar, kun ishi va reyting top-5.
Statistika uchun faqat Telegram ID va vaqt saqlanadi (`bot_users`), ism saqlanmaydi.
Egasini almashtirish: Cloudflare → D1 → `settings` jadvalidagi `owner` qatorini o'chirish.

## Ikkinchi o'yin: «Ipak yo'li karvoni» (`public/app/karvon/`)

Izquvar'ning 30 ta ishi yopilgach ochiladi (bot egasi uchun `/statistika` ostidagi sinov tugmasi — `?karvon=1`).
Bitta qadam emas, butun reja talab qiladigan jumboqlar; har bir daraja kompyuter topgan eng qisqa yechim bilan
solishtiriladi. Besh shahar, har birida 7 daraja (jami 35):

| Shahar | Jumboq | Mantiq | Tekshiruv |
|---|---|---|---|
| Samarqand | Daryodan o'tish (Yapon IQ testi uslubi) | `river.js` | BFS, 7→21 suzish |
| Buxoro | Ko'zalar bilan suv o'lchash, dalalarga taqsimlash | `jugs.js` | BFS, 6→19 quyish |
| Xiva | Aravalarni surish (Sokoban turi) | `carts.js` | BFS + tiqilish aniqlash, 8→60 qadam |
| Qo'qon | Ko'prik va fonar, vaqt chegarasi | `bridge.js` | Dijkstra, 8→50 daqiqa |
| Toshkent | Soxta tangani tarozida topish, raqib eng noqulay javob beradi | `coins.js` | strategiya yechuvchisi, 12 tanga / 3 tortish |

Umumiy qobiq (`common.js`): qoidalar, shart, taymer, maslahat (joriy holatdan eng yaxshi keyingi qadam),
o'qituvchi uchun yechim, g'alaba va xato oynalari, yulduzlar. Grafika — qo'lda chizilgan SVG (`art.js` va har bir
shahar fayli). Testlar: `test/karvon.test.js` — har bir daraja yechiladi va eng qisqa yechim e'lon qilinganiga teng.

**Reyting (v2.2.0).** Ipak yo'li jumboqlari ham Izquvar ishlari kabi serverda tekshiriladi: daraja ochilganda
`/api/run/start` (`kv-<daraja>` kaliti), yechilganda telefon harakatlar ro'yxatini yuboradi, server esa
`src/karvon-verify.js` bilan ularni o'sha qoidalar bo'yicha qaytadan o'ynaydi (Toshkentda tarozi natijasi ham
"eng noqulay javob" qoidasiga mosmi — tekshiriladi). Har bir jumboq reytingga bir marta, birinchi yechilganda yoziladi;
yulduz va tajriba formulasi telefon bilan umumiy (`karvon/score.js`).

**Maslahatlar (v2.3.0).** Butun o'yin (Izquvar + Ipak yo'li) uchun kuniga 3 ta maslahat. Har biri vaqt o'tib ochiladi
va tanga turadi: Izquvar topshirig'ida 2, 3, 4 daqiqa (5/10/15 tanga), Ipak yo'li darajasida ko'pi bilan 2 ta — 3 va
5 daqiqa (10/20 tanga). Ipak yo'lida maslahat javobni bermaydi: 1-si g'oya va qolgan qadamlar soni, 2-si keyingi
harakatning faqat bir qismi. Yechim ro'yxati faqat egasining sinov rejimida (`?karvon=1`). Maslahatsiz yechilganlar
ulushi `/statistika`da (`hint_log` jadvali).

## Detektiv obrazlari (v2.5.0)

Realistik qahramon: AI generatorda yaratilgan rasmlar (o'g'il va qiz bola, 9 tadan obraz; har birida 3 ta noyob).
`tools/detective.py <rasm> <id> [pet]` fonni olib tashlaydi (rembg), bir xil o'lchamga keltiradi va
`public/app/img/det/<id>.webp` hamda `<id>-head.webp` (reyting uchun yuz) yozadi. Katalog —
`public/app/js/wardrobe-data.js` (telefon va server uchun umumiy; `ready: true` — rasmi tayyor). Noyob obrazlar
(Agentlik mundiri, Karvonboshi, Oltin lupa egasi) faqat server tekshirgan yutuq bilan ochiladi: `/api/sync`
ko'rinishni `solved` va `scores` jadvallariga qarab tozalaydi (`looks` jadvali). Reytingda har bir o'yinchining yuzi
ko'rinadi. «Do'stlarga ko'rsatish»: telefon kartani canvas'da chizadi, `/api/share` uni bot orqali yuboradi va
`savePreparedInlineMessage` bilan ulashishga tayyorlaydi (`Telegram.WebApp.shareMessage`).

**Do'stlarga ko'rsatish (v2.7.0).** Telegram inline rejimi orqali: o'yin `@bot detektiv <obraz> <uskuna> <hamroh> r<unvon>`
so'rovini ochadi, o'yinchi suhbatni tanlaydi, bot (`answerInlineQuery`) GitHub Pages'dagi tayyor kartani
(`img/card/<obraz>.jpg`, `tools/cards.py` yaratadi) laqab va unvon bilan qaytaradi. Telefon serverga ulanmaydi.
Inline rejim @BotFather'da `/setinline` bilan yoqilishi kerak. Yangi obraz qo'shilganda `python3 -I tools/cards.py`.
