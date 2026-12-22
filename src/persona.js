// Bilmasvoyning xarakteri: kayfiyat, turli-tuman iboralar, salomlashish, ismi bilan murojaat.
// Ism (Telegram first_name) faqat shu xabar uchun ishlatiladi va saqlanmaydi.

const TZ_OFFSET_MS = 5 * 3600 * 1000; // Toshkent vaqti (UTC+5)

/** Kayfiyat −2..3 → yuz ifodasi. */
export function face(mood) {
  if (mood >= 3) return '🤩';
  if (mood >= 2) return '😄';
  if (mood >= 1) return '🙂';
  if (mood <= -2) return '🥺';
  if (mood <= -1) return '😕';
  return '🤔';
}

export function changeMood(s, delta) {
  s.mood = Math.max(-2, Math.min(3, (s.mood || 0) + delta));
}

/** Har raund boshida kayfiyat asta-sekin o'rtacha holatga qaytadi. */
export function settleMood(s) {
  if (s.mood > 1) s.mood -= 1;
  else if (s.mood < 0) s.mood += 1;
}

const BANK = {
  present: [
    'Mana, bir misolni yechdim 👆',
    'Yana bittasini yechdim 👆',
    "Bunisini o'zim yechdim, qarang 👆",
    "Endi bunisini yechib ko'rdim 👆",
    'Uyda shuni yechdim 👆',
    "Darsdan keyin shuni o'ylab topdim 👆",
  ],
  sure: ['💯 Bunga aniq ishonaman!', "Bu juda oson-ku, aniq to'g'ri! 😎", 'Bu safar hech shubham yo\'q! 💪'],
  unsure: ['Lekin unchalik ishonmayapman... 😕', 'Biroz chalkashib ketdim shekilli 🤔', 'Bilmadim, to\'g\'rimikin... 🙈'],
  spotted: ['Voy! 😳 Qayerda adashdim?', 'Ha-a?! 😮 Unda qayerda xato qildim?', 'Eh, yana adashibmanmi? 🙈 Qayerda?'],
  learned: ['Aha, javob shunday ekan-da! 💡', 'Voy, endi tushundim! 💡', 'Ana endi tushunarli! 💡', 'Shunaqa ekan-da! Miyamda chiroq yondi 💡'],
  thanks: ['Rahmat, ustoz!', 'Katta rahmat, ustoz!', 'Siz zo\'r ustozsiz!', "Ko'p narsa o'rgandim, rahmat!"],
  confirmed: ["Yashasin, to'g'ri yechibman! 🥳", "Ura! Men ham bir narsani bilar ekanman! 🥳", "Hurraa, to'g'ri ekan! 🎉"],
};

/** Iboralar bankidan tanlaydi; oxirgi ishlatilganini qaytarmaslikka harakat qiladi. */
export function phrase(s, key, rng = Math.random) {
  const bank = BANK[key];
  s.recent = s.recent || {};
  const last = s.recent[key];
  let i = Math.floor(rng() * bank.length);
  if (bank.length > 1 && i === last) i = (i + 1) % bank.length;
  s.recent[key] = i;
  return bank[i];
}

/** Ism bilan murojaat (taxminan har uchinchi marta). */
export function call(name, rng = Math.random) {
  if (name && rng() < 0.35) return `ustoz ${name}`;
  return 'ustoz';
}

export function tashkentHour(now) {
  return new Date(now + TZ_OFFSET_MS).getUTCHours();
}

export function tashkentDay(now) {
  return new Date(now + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

/** /start uchun qisqa salom: vaqtga qarab, ism bilan. */
export function hello(now, name) {
  const h = tashkentHour(now);
  const who = name ? `, ${name}` : '';
  if (h >= 5 && h < 11) return `Xayrli tong${who}! ☀️`;
  if (h >= 18 && h < 23) return `Xayrli kech${who}! 🌆`;
  if (h >= 23 || h < 5) return `Assalomu alaykum${who}! 🌙`;
  return `Assalomu alaykum${who}! 👋`;
}

export function timeGreeting(now) {
  const h = tashkentHour(now);
  if (h >= 5 && h < 11) return 'Xayrli tong! ☀️';
  if (h >= 11 && h < 18) return 'Assalomu alaykum! 👋';
  if (h >= 18 && h < 23) return 'Xayrli kech! 🌆';
  return 'Hali uxlamadingizmi? 🌙 Tez-tez dam olishni ham unutmang.';
}

/**
 * Qaytib kelgan o'quvchini kutib olish va kunlik seriyani hisoblash.
 * Qaytaradi: kutib olish matni yoki null.
 */
export function welcomeBack(s, now, name) {
  const prev = s.lastSeen || 0;
  const day = tashkentDay(now);
  let text = null;
  if (s.lastDay !== day) {
    const yesterday = tashkentDay(now - 24 * 3600 * 1000);
    s.days = s.lastDay === yesterday ? (s.days || 1) + 1 : 1;
    s.lastDay = day;
  }
  const gapH = prev ? (now - prev) / 3600000 : 0;
  if (prev && gapH >= 8 && s.role === 'student') {
    const who = name ? `ustoz ${name}` : 'ustoz';
    const gapDays = Math.floor(gapH / 24);
    const miss = gapDays >= 2 ? `${gapDays} kun ko'rinmadingiz, sizni sog'indim! 🥺` : 'Yana kelganingizdan xursandman! 😊';
    text = `${timeGreeting(now)} ${capitalize(who)}, ${miss}`;
    if (s.days >= 2) text += `\n🔥 ${s.days} kun ketma-ket birga o'qiyapmiz!`;
  }
  s.lastSeen = now;
  return text;
}

/** Ketma-ket yutuq yoki qiyinchilikka hissiy munosabat (bo'lmasa null). */
export function streakReaction(s, success, rng = Math.random) {
  if (success) {
    s.streak = (s.streak || 0) + 1;
    s.struggles = 0;
    if (s.streak === 3) return "🤩 Uchta misolni ketma-ket o'rgandim! Bugun men juda xursandman!";
    if (s.streak === 5) return '🚀 Beshta ketma-ket! Siz bilan men tez o\'sib boryapman!';
    if (s.streak > 0 && s.streak % 10 === 0) return `🏆 ${s.streak} ta ketma-ket! Bu rekord! Do'stlarimga sizni maqtab yuraman!`;
    return null;
  }
  s.streak = 0;
  s.struggles = (s.struggles || 0) + 1;
  if (s.struggles === 2) {
    return [
      "😵‍💫 Bugun boshim biroz qotib qoldi... Lekin taslim bo'lmayman! Xato qilish — o'rganishning bir qismi.",
      "🥺 Bu mavzu ikkalamizga ham qiyin bo'lyapti. Xavotir olmang, birga albatta tushunib olamiz!",
    ][Math.floor(rng() * 2)];
  }
  return null;
}

export function capitalize(t) {
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}
