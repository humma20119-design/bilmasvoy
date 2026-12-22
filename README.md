# Bilmasvoy 🤔

O'quvchi o'rgatadigan Telegram bot. Bilmasvoy misollarni yechadi va ba'zan xato qiladi —
o'quvchi xatoni topib, to'g'ri javobni yozib, **nega** shunday ekanini tushuntiradi.
Boshqani o'rgatish — eng chuqur o'rganish usuli (protege effekti).

Muallif: **SVU**

## Hozirgi holat (0.3.0)

- Mavzu: maxrajlari bir xil kasrlarni qo'shish va ayirish (4-sinf).
- Bilmasvoyning 5 xil xato tasavvuri; o'quvchining o'z xatosi ham avtomatik aniqlanadi.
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
| `src/topics/kasrlar.js` | Mavzu: masalalar, xato tasavvurlar, tushuntirishlar |
| `src/engine.js` | Suhbat mantig'i (Telegram'ga bog'liq emas) |
| `src/worker.js` | Cloudflare Worker: Telegram webhook va D1 bazasi |
| `src/render.js` | Misollarni darslikdagidek PNG rasm qilib chizadi |
| `src/glyphs.js` | Raqamlar atlasi (`tools/build_glyphs.py` yaratadi; shrift: Nunito, SIL OFL 1.1) |
| `test/` | Avtomatik testlar (`npm test`) |
| `tools/simulate.js` | Telegram'siz sinash: `node tools/simulate.js 1 30` |

Yangi mavzu qo'shish uchun `src/topics/kasrlar.js` tuzilishini nusxalang.

## Joylash (deploy)

`main` ga har bir push'da GitHub Actions testlarni o'tkazadi va botni Cloudflare'ga joylaydi.
Kerakli GitHub Secrets:

- `TELEGRAM_BOT_TOKEN` — BotFather bergan token
- `CLOUDFLARE_API_TOKEN` — "Edit Cloudflare Workers" + D1 Edit ruxsatli token
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare akkaunt ID

D1 bazasi, webhook va bot buyruqlari avtomatik sozlanadi.
