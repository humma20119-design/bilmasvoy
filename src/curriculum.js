// 4–11-sinf matematika o'quv rejasi (Bilmasvoy xaritasi bo'yicha, rasmiy darsliklar mundarijasidan).
// Har bir modul darslikdagi bob yoki darslar guruhiga mos keladi.
// lessons — shu moduldagi tayyor darslar id'lari (src/lessons/index.js da ro'yxatga olingan).
// Dars faqat 8 bandli standartdan o'tgandan keyin bu yerga qo'shiladi (test/standard.test.js).

const m = (id, short, title, lessons = []) => ({ id, short, title, lessons });

export const GRADES = [
  {
    grade: 4,
    modules: [
      m('4.1', "Ko'p xonali sonlar", "Ko'p xonali sonlar (takrorlash)"),
      m('4.2', "Bo'linish alomatlari", "Bo'linish alomatlari"),
      m('4.3', "Ma'lumotlar bilan ishlash", "Ma'lumotlar bilan ishlash"),
      m('4.4', 'Chiziqlar va koordinatalar', 'Chiziqlar va koordinatalar'),
      m('4.5', 'Diagrammalar', 'Diagrammalar'),
      m('4.6', 'Sonli nur', 'Sonli nur'),
      m('4.7', 'Harakatga doir masalalar', 'Harakatga doir masalalar'),
      m('4.8', 'Taqribiy hisoblash', 'Taqribiy hisoblash'),
      m('4.9', 'Yuzni hisoblash', 'Yuzni hisoblash'),
      m('4.10', 'Kasr tushunchasi', 'Kasr tushunchasi', ['4.10.1', '4.10.2', '4.10.3', '4.10.4']),
      m('4.11', 'Kasrlar bilan amallar', 'Kasrlar bilan amallar', ['4.11.1', '4.11.2', '4.11.3', '4.11.4', '4.11.5']),
      m('4.12', "O'nli kasrlar va foiz", "O'nli kasrlar va foiz"),
      m('4.13', 'Simmetriya va yuza', 'Simmetriya va yuza'),
      m('4.14', 'Fazoviy jismlar', 'Fazoviy jismlar'),
      m('4.15', 'Burchaklar', 'Burchaklar'),
    ],
  },
  {
    grade: 5,
    modules: [
      m('5.1', 'Natural sonlar', 'Natural sonlar'),
      m('5.2', "To'rt amal", "To'rt amal"),
      m('5.3', 'Oddiy kasrlar', 'Oddiy kasrlar'),
      m('5.4', 'Uchburchak yuzi', 'Uchburchak yuzi'),
      m('5.5', 'Hajm', 'Hajm'),
      m('5.6', 'Nisbat', 'Nisbat'),
      m('5.7', "O'nli kasrlar", "O'nli kasrlar"),
      m('5.8', "Me'yor", "Me'yor"),
      m('5.9', 'Foizlar', 'Foizlar'),
      m('5.10', "O'rtacha qiymat", "O'rtacha qiymat"),
      m('5.11', 'Burchaklar', 'Burchaklar'),
      m('5.12', 'Uchburchak xossalari', 'Uchburchak xossalari'),
      m('5.13', "To'rtburchaklar", 'Parallelogramm, romb va trapetsiya'),
    ],
  },
  {
    grade: 6,
    modules: [
      m('6.1', 'Algebraga kirish', 'Algebraga kirish'),
      m('6.2', "Kasrlarni bo'lish", "Kasrlarni bo'lish"),
      m('6.3', 'Nisbatlar', 'Nisbatlar'),
      m('6.4', 'Foizlar', 'Foizlar'),
      m('6.5', 'Shakllardagi burchaklar', 'Shakllardagi burchaklar'),
      m('6.6', 'Aylana va doira', 'Aylana va doira'),
      m('6.7', 'Tezlik', 'Tezlik'),
      m('6.8', 'Hajm', 'Hajm'),
      m('6.9', 'Doiraviy diagrammalar', 'Doiraviy diagrammalar'),
      m('6.10', 'Fazoviy jismlar, yoyilmalar', 'Fazoviy jismlar va yoyilmalari'),
    ],
  },
  {
    grade: 7,
    modules: [
      m('7.A1', 'Ifodalar va darajalar', 'Algebraik ifodalar va darajalar'),
      m('7.A2', "Qisqa ko'paytirish", "Qisqa ko'paytirish formulalari"),
      m('7.A3', 'Algebraik kasrlar', 'Algebraik kasrlar'),
      m('7.A4', 'Chiziqli tenglamalar', 'Chiziqli tenglamalar'),
      m('7.A5', 'Chiziqli funksiya', 'Chiziqli funksiya'),
      m('7.A6', 'Tenglamalar sistemasi', 'Chiziqli tenglamalar sistemasi'),
      m('7.A7', 'Kombinatorika', 'Kombinatorika'),
      m('7.G1', 'Geometriya asoslari', 'Geometriyaning asosiy tushunchalari'),
      m('7.G2', 'Uchburchaklar', 'Uchburchaklar'),
      m('7.G3', "Parallel to'g'ri chiziqlar", "Parallel to'g'ri chiziqlar"),
      m('7.G4', 'Tomon va burchak munosabati', 'Uchburchak tomonlari va burchaklari orasidagi munosabat'),
      m('7.G5', 'Yasashga doir masalalar', 'Yasashga doir masalalar'),
    ],
  },
  {
    grade: 8,
    modules: [
      m('8.A1', 'Algebraik kasrlar, daraja', 'Algebraik kasrlar va ratsional ko\'rsatkichli daraja'),
      m('8.A2', 'Tengsizliklar', 'Tengsizliklar'),
      m('8.A3', 'Kvadrat tenglamalar', 'Kvadrat tenglamalar'),
      m('8.A4', "Ma'lumotlar tahlili", "Ma'lumotlar tahlili"),
      m('8.G1', "To'rtburchaklar", "To'rtburchaklar"),
      m('8.G2', "To'g'ri burchakli uchburchak", "To'g'ri burchakli uchburchak tomon va burchaklari"),
      m('8.G3', 'Koordinatalar va vektorlar', 'Koordinatalar usuli va vektorlar'),
      m('8.G4', 'Yuzlar', 'Ko\'pburchaklar yuzi'),
      m('8.G5', 'Aylana', 'Aylana'),
    ],
  },
  {
    grade: 9,
    modules: [
      m('9.A1', 'Kvadrat funksiya', 'Kvadrat funksiya va kvadrat tengsizliklar'),
      m('9.A2', 'Tenglamalar sistemalari', 'Tenglamalar va tengsizliklar sistemalari'),
      m('9.A3', 'Trigonometriya elementlari', 'Trigonometriya elementlari'),
      m('9.A4', 'Progressiyalar', 'Sonli ketma-ketliklar va progressiyalar'),
      m('9.A5', 'Ehtimollik va statistika', 'Ehtimollik va statistika elementlari'),
      m('9.G1', "O'xshashlik", "O'xshashlik va geometrik almashtirishlar"),
      m('9.G2', 'Uchburchakni yechish', 'Uchburchakni yechish'),
      m('9.G3', 'Aylana uzunligi, doira yuzi', 'Aylana uzunligi va doira yuzi'),
      m('9.G4', 'Metrik munosabatlar', 'Uchburchak va aylanadagi metrik munosabatlar'),
    ],
  },
  {
    grade: 10,
    modules: [
      m('10.A1', 'Elementar funksiyalar', 'Elementar funksiyalar'),
      m('10.A2', 'Ratsional tenglamalar', 'Ratsional va irratsional tenglamalar'),
      m('10.A3', 'Ko\'rsatkichli, logarifmik', "Ko'rsatkichli va logarifmik funksiyalar"),
      m('10.A4', 'Trigonometrik funksiyalar', 'Trigonometrik funksiyalar'),
      m('10.A5', 'Trigonometrik tenglamalar', 'Trigonometrik tenglamalar'),
      m('10.A6', 'Ehtimollar nazariyasi', 'Ehtimollar nazariyasi'),
      m('10.G1', 'Stereometriyaga kirish', 'Stereometriyaga kirish'),
      m('10.G2', 'Fazoda parallellik', 'Fazoda parallellik'),
      m('10.G3', 'Fazoda perpendikularlik', 'Fazoda perpendikularlik'),
    ],
  },
  {
    grade: 11,
    modules: [
      m('11.A1', 'Hosila', 'Hosila va uning tatbiqlari'),
      m('11.A2', 'Integral', 'Integral va uning tatbiqlari'),
      m('11.A3', 'Kombinatorika, statistika', 'Kombinatorika va statistika'),
      m('11.A4', 'Ehtimollik', 'Ehtimollik'),
      m('11.G1', 'Fazoda koordinata, vektor', 'Fazoda koordinatalar va vektorlar'),
      m('11.G2', 'Prizma va silindr', 'Prizma va silindr'),
      m('11.G3', 'Piramida va konus', 'Piramida va konus'),
      m('11.G4', 'Sfera va shar', 'Sfera va shar'),
    ],
  },
];

export function findGrade(grade) {
  return GRADES.find((g) => g.grade === Number(grade)) || null;
}

export function findModule(id) {
  for (const g of GRADES) {
    const mod = g.modules.find((x) => x.id === id);
    if (mod) return { ...mod, grade: g.grade };
  }
  return null;
}

/** Moduldagi tayyor darslar soni bo'yicha sinfdagi tayyor modullar soni. */
export function readyCount(grade) {
  const g = findGrade(grade);
  return g ? g.modules.filter((x) => x.lessons.length).length : 0;
}
