// O'yin oldidan vijdon va'dasi matnlari: har bir o'yin uchun alohida. (SVU)
export const gameOf = (level) => (level.startsWith('mk-') ? 'men' : level.startsWith('rs-') ? 'rasad' : level ? 'karvon' : 'izquvar');
export const VOWS = {
  izquvar: {
    game: 'Izquvar',
    title: "Eng qiyin ish — o'zingni aldamaslik",
    text: [
      "Bu yerda aybdorni siz topasiz. Agar javobni sun'iy intellekt topsa, izquvar siz emas, u bo'ladi. Reytingda esa sizning ismingiz turadi. Bu esa yolg'on guvohlik.",
      "Buni o'qituvchingiz bilmasligi mumkin. Do'stlaringiz ham bilmasligi mumkin. Lekin bitta guvoh hammasini ko'rib turadi: o'zingiz.",
    ],
  },
  karvon: {
    game: "Ipak yo'li karvoni",
    title: 'Birovning moli bilan boy bo\'linmaydi',
    text: [
      "Karvonda ishonch oltindan qimmat bo'lgan. Tarozidan urgan savdogar bir kun foyda ko'rgan, nomini esa umrga yo'qotgan.",
      "Sun'iy intellektdan olingan javob ham begona mol. U bilan yulduz olasiz, lekin aqlingizga hech narsa qo'shilmaydi. Halol yechgan do'stingizning o'rnini esa tortib olasiz.",
    ],
  },
  rasad: {
    game: "Ulug'bek rasadxonasi",
    title: "Ulug'bek yulduzlarni o'zi sanagan",
    text: [
      "U mingdan ortiq yulduzning o'rnini yillar davomida kuzatib yozgan. Oson yo'l bo'lmagan, shuning uchun nomi asrlardan o'tib keldi.",
      "Siz sun'iy intellektdan so'rasangiz, nur yonadi, lekin sizning boshingizda emas. Imtihonda, ishda, hayotda yoningizda u bo'lmaydi. O'shanda o'zingiz bilan nima qoladi?",
    ],
  },
  men: {
    game: 'Men kimman?',
    title: 'Hech kim ko\'rmayotganda siz kimsiz?',
    text: [
      "Bu o'yin sizdan «Men kimman?» deb so'raydi. Javobni sun'iy intellektdan olsangiz, o'yin tugaydi, lekin savol qoladi. Va javobi yoqimsiz bo'ladi.",
      "Odamni yutuqlari emas, hech kim ko'rmayotgandagi ishi ko'rsatadi. Hozir sizni hech kim ko'rmayapti.",
    ],
  },
};

/** «Va'da bera olmayman» bosilganda: buning haqiqiy oqibatlari. */
export const REFUSE = {
  title: "Va'da bera olmaslikning narxi",
  now: ["Bu o'yin hozir ochilmaydi.", "Undan tajriba ham, tanga ham olmaysiz. Reytingda esa halol o'ynaganlar sizdan o'tib ketaveradi."],
  later: [
    "O'ylamagan aql kuchsizlanadi. Bugun jumboqni birovga yechtirgan odam ertaga oddiy masala oldida ham o'ziga ishonmaydi.",
    "Tayyor javob odat bo'ladi. Imtihon xonasida esa yoningizda na telefon, na sun'iy intellekt bo'ladi.",
    "Ishonch bir kunda yo'qoladi, yillab qaytmaydi. Bir marta aldagan odamning haqiqiy yutug'iga ham shubha bilan qarashadi.",
    "Eng yomoni: maqtov eshitasiz-u, ichingizda bir ovoz «bu meniki emas» deb turadi.",
  ],
  end: "Xato qilish uyat emas. Yecholmaslik ham uyat emas. Uyati — birovning aqlini o'ziniki deb ko'rsatish.",
};
