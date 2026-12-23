# Bilmasvoy 🤔

O'quvchi o'rgatadigan Telegram bot. Bilmasvoy misollarni yechadi va ba'zan xato qiladi —
o'quvchi xatoni topib, to'g'ri javobni yozib, **nega** shunday ekanini tushuntiradi.
Boshqani o'rgatish — eng chuqur o'rganish usuli (protege effekti).

Muallif: **SVU**

## Mini App (0.8.1) — "Jonli daftar"

Telegram ichida ochiladigan ilova — `public/app/`. Bot bilan bir xil darslar va bir xil rasmlar (`render.js`),
lekin hammasi telefonning o'zida ishlaydi: serverga murojaat yo'q, natijalar Telegram bulutida (CloudStorage)
saqlanadi. Ilova GitHub Pages'da joylashadi — workers.dev QUIC/HTTP3 e'lon qiladi va ba'zi mobil tarmoqlarda
(masalan, Beeline) ochilmaydi, GitHub Pages esa yo'q.

Yoqish (bir marta): repo **public** bo'lishi kerak, keyin Settings → Pages → Source: **GitHub Actions**.
Shundan keyin har bir push'da ilova yangilanadi va botning menyu tugmasi ("📓 Daftar") avtomatik ilovani ochadi.
Pages yoqilmagan bo'lsa, bot oddiy buyruqlar menyusi bilan ishlayveradi.

Ilovadagi natijalar chatdagi natijalardan alohida saqlanadi.

Dizayn:
- **Mundarija** — bosh sahifa: sinflar (4–11), bo'limlar va darslar, har bir dars uchun yulduzlar (daraja),
  "Davom etamiz" stikeri va **Muhrlarim** — har bir darsda erishilgan daraja uchun o'qituvchi muhri.
- **Jonli Bilmasvoy** (`public/app/character.js`) — ko'z qisadi, nafas oladi, o'ylaganda qalamini chertadi,
  xursand bo'lsa sakraydi, xafa bo'lsa boshini egadi; yozuviga va o'quvchi belgisiga qaraydi.
- Matn so'zma-so'z "yoziladi", misol rasmi varaqqa skotch bilan yopishtiriladi, o'quvchi javobi ostidan qizil ruchka bilan chiziladi.
- **Yangi daraja** — misol tugagach bayram: Bilmasvoy sakraydi, muhr bosiladi, konfetti.
- **Tungi rejim** — Telegram tungi rejimida ilova maktab doskasiga aylanadi (bo'r ranglari); rasmlar ham
  doskaga moslab chiziladi (`draw({ theme: 'chalk' })`). Menyu yoki ☾ tugmasi bilan qo'lda almashtirsa ham bo'ladi.
- **Kasrlar hamma joyda ustma-ust**: Bilmasvoy matnida, tugmalarda, natijalarda (`stackFractions` — "3/4", "2 3/4", "³⁄₄", "½", "?/8"). Chatda Telegram ustma-ust yozolmaydi — u yerda eng yaqin ko'rinish ³⁄₄ (`prettyText`).
- Matnlar 4-sinf o'quvchisi tushunadigan tilda: maqsadlar "…ni o'rganasiz" shaklida, qisqartirish, foiz va boshqa hali o'tilmagan atamalarsiz.
- Ochilganda Mundarija; darsni to'g'ridan-to'g'ri ochish uchun engine buyrug'i `{ type: 'command', name: 'dars', lesson }`.

## Hozirgi holat (0.6.0)

- **O'quv rejasi** (`src/curriculum.js`): 4–11-sinf matematikasi, 85 ta modul — rasmiy darsliklar mundarijasi bo'yicha.
  O'quvchi /mavzu orqali sinf → modul → darsni tanlaydi; ✅ — tayyor, ⏳ — tayyorlanmoqda.
- **Dars shabloni** (`src/lessons/`): har bir dars alohida fayl; engine mavzudan mustaqil.
  Har bir darsdagi yutuqlar (ball, daraja, xatolar, takrorlash) alohida saqlanadi.
- **8 bandli standart** (`test/standard.test.js`): maqsad, "nega?" bosqichi, xatolar bazasi, 3 daraja masala,
  o'z so'zi bilan tushuntirish, ko'rgazma, takrorlash va avtomatik testlar. Standartdan o'tmagan dars botga qo'shilmaydi.
- Tayyor modul: 4-sinf, 10-modul "Kasr tushunchasi" — 4 ta dars (darslik 72–87-darslar):
  1. ulush va sonning qismini topish (kattaliklarning qismlari, qismi bo'yicha sonni topish);
  2. noto'g'ri kasr va aralash son (javobning yozilish shakli ham tekshiriladi);
  3. kasrlarni taqqoslash (bir xil maxraj, bir xil surat, 1 bilan, ½ orqali);
  4. kasrlarning sonli nurda tasvirlanishi (1 belgilanmagan nur — topishmoq).
- Tayyor modul: 4-sinf, 11-modul "Kasrlar bilan amallar" — 5 ta dars (darslik 88–100-darslar):
  1. maxraji bir xil kasrlarni qo'shish va ayirish;
  2. aralash kasrlarni qo'shish va ayirish;
  3. birdan va butun sondan kasrni ayirish;
  4. kasrlarni birlikdan o'tib ayirish;
  5. kasrni natural songa ko'paytirish.

  Har bir darsda oddiy misol, matnli masala va noma'lum hadni topish bor; o'quvchining o'z xatosi avtomatik aniqlanadi.
  Bir masalada ikki xato bir xil javob bersa, bunday xato shu masalada ishlatilmaydi (`src/lessons/lib/base.js`).
- Rasm turlari: kasrlar, aralash sonlar, pitsalar, bo'laklarga bo'lingan chiziq (son va uning qismi), sonli nur,
  taqqoslash belgilari.
- Misollar "Bilmasvoyning daftari" rasmi bo'lib chiqadi: katakli varaq, qo'lyozma kasrlar, pitsalar, "N-misol" va kayfiyatdagi yuz (`src/render.js`, `src/decorate.js`).
- Chat bezaklari: rangli tugmalar, 🎉/🔥 effektlar, o'quvchi javobiga 👏/🤓/🤔 reaksiya, o'ylash iqtibos blokida.
- **Hissiyot va xarakter** (`src/persona.js`): kayfiyat, turli iboralar, vaqtga qarab salom, qaytganda kutib olish, kunlik seriya, qiyinchilikda dalda.
- **Aqlli moslashish** (`src/adaptive.js`): 3 qiyinlik darajasi; o'quvchi tushgan xato 3 raunddan keyin va 1/3/7/14 kundan so'ng qayta sinaladi.
- **O'ylayotgandek ko'rinish**: "yozmoqda...", ovoz chiqarib o'ylash, "100% ishonaman" deb xato qilish (ishonch ≠ to'g'rilik).
- **O'z so'zi bilan tushuntirish** (`src/explain.js`): lotin va kirill matnni kalit so'zlar orqali tahlil qiladi.
- Daraja va ballar, natijalar (/natija).
- O'qituvchilar bo'limi (pedagogik simulyator) — keyingi bosqichda.
- AI ishlatilmaydi: hammasi kod orqali, bepul va 100% aniq.

## Maxfiylik

Faqat Telegram chat ID va o'yin holati saqlanadi. Ism, telefon raqami va boshqa
shaxsiy ma'lumotlar saqlanmaydi. Bot faqat shaxsiy chatlarda ishlaydi.

## Tuzilishi

| Fayl | Vazifasi |
|---|---|
| `src/curriculum.js` | 4–11-sinf o'quv rejasi: sinflar, modullar, tayyor darslar |
| `src/lessons/` | Darslar: masalalar, xato tasavvurlar, rasmlar, "nega?" savoli (namuna: `kasrlar.js`) |
| `src/engine.js` | Suhbat mantig'i (Telegram'ga bog'liq emas) |
| `src/worker.js` | Cloudflare Worker: Telegram webhook va D1 bazasi |
| `src/render.js` | Misollarni darslikdagidek PNG rasm qilib chizadi |
| `src/glyphs.js` | Raqamlar atlasi (`tools/build_glyphs.py` yaratadi; shrift: Nunito, SIL OFL 1.1) |
| `test/` | Avtomatik testlar (`npm test`) |
| `tools/simulate.js` | Telegram'siz sinash: `node tools/simulate.js 1 30` |

Yangi dars qo'shish: `src/lessons/kasrlar.js` tuzilishini nusxalang, `src/lessons/index.js` va
`src/curriculum.js` dagi moduliga qo'shing — `npm test` standartni avtomatik tekshiradi.

## Joylash (deploy)

`main` ga har bir push'da GitHub Actions testlarni o'tkazadi va botni Cloudflare'ga joylaydi.
Kerakli GitHub Secrets:

- `TELEGRAM_BOT_TOKEN` — BotFather bergan token
- `CLOUDFLARE_API_TOKEN` — "Edit Cloudflare Workers" + D1 Edit ruxsatli token
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare akkaunt ID

D1 bazasi, webhook va bot buyruqlari avtomatik sozlanadi.

## 🕵️ Izquvar — detektivlik o'yini (0.9.0)

Hamma yoshdagilar uchun mantiqiy detektiv o'yini. Manzil: `https://<owner>.github.io/bilmasvoy/izquvar/`,
botda — `/izquvar` buyrug'i. Kod: `public/app/izquvar/` (server kerak emas, hammasi telefonda).

- **Ish** — gumonlanuvchilar (ko'zoynak, bosh kiyim, sharf, kiyim rangi) va dalillar zanjiri. Har bir jumboq bitta
  dalil ochadi ("Aybdor ko'zoynak taqadi"); dalillar birgalikda aybdorni yagona qilib ko'rsatadi va har biri kerak
  (`js/case.js`, testlar `test/izquvar.test.js`).
- **6 xil jumboq** (`js/puzzles/`): shifrlangan xat (siljish g'ildiragi, raqamli, teskari, ikki qatlamli), guvohlar
  (kim rost gapiryapti), alibi jadvali, voqealar tartibi, voqea joyi (rasmdagi yolg'on), izdan borish (xarita).
  Har birining yechimi yagonaligi to'liq tekshiriladi; qiyinlik 1–5.
- **1-tuman "Eski shahar"** — 10 ta ish (oxirgisi — "Soya" boss ishi), **kun ishi** (hamma uchun bir xil, ketma-ket
  kunlarga bonus) va cheksiz **tasodifiy ishlar**.
- Unvonlar (Stajyor → Afsonaviy izquvar), tajriba, tangalar (maslahat uchun), yulduzlar (xato va maslahatsiz — 3 ⭐).
- Ishlar urug'dan (seed) tuziladi — keyingi qadam: guruh bo'lib o'ynash (har kim o'z dalillarini ko'radi).
