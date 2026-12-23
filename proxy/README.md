# Izquvar API ko'prigi (Vercel)

Cloudflare `workers.dev` manzillari ECH (Encrypted Client Hello) bilan ishlaydi; O'zbekistondagi ba'zi tarmoqlar
ECH'li ulanishlarni uzib qo'yadi. Vercel'da ECH yo'q, shuning uchun telefon so'rovni shu yerga yuboradi, Vercel esa
uni o'z serveridan `workers.dev`ga uzatadi (`vercel.json` — rewrites). Kod yo'q, faqat yo'naltirish.

Vercel'da loyiha: shu repo, **Root Directory: `proxy`**, Framework: Other.
