// "Nega butunni bo'laklarga maydalaymiz?" — butundan ayirish va birlikdan o'tib ayirish darslari uchun umumiy
// "nega?" bosqichi va o'z so'zi bilan tushuntirish tahlilchisi.

import { makeAnalyzer } from '../../explain.js';
import { whyOptions } from './base.js';

const analyze = makeAnalyzer({
  wrong: /chiroyli|tezroq|oson|mumkin emas|umuman (ayirib|olib) bolmaydi|katta son/,
  marks: {
    whole: /butun|\bbir\b|\bbirni\b|\bbitta\b|\b1\b/,
    piece: /bolak|bolag|qism|kasr|ulush|tilim/,
    split: /maydal|bolamiz|bolib|bolinadi|ajrat|kesamiz|aylantir|sindir|\d+ ?\/ ?\d+|ga teng/,
    lack: /yoq|y?etmaydi|y?etishmaydi|kam|olib bolmaydi|ayirib bolmaydi/,
    analogy: /pitsa|pizza|olma|non|tort|shokolad|qovun|tarvuz|piroq/,
  },
  deep: (h) => h.split && (h.whole || h.piece || h.analogy),
  partial: ['whole', 'piece', 'analogy', 'lack'],
  rule: /qoida|shunday|shunaqa|doim|yodla|kitobda|aytgan/,
});

/** n — maxraj, verb — "olamiz" kabi fe'l. */
export function borrowWhy({ question, deep }) {
  return {
    ask: `Yana bir savolim bor 🤔 <b>${question}</b>\n\nTugmani tanlang yoki o'z so'zlaringiz bilan yozib yuboring ✍️`,
    askShort: "O'z so'zlaringiz bilan yozib yuboring: nega bitta butunni bo'laklarga maydalaymiz? ✍️",
    explainPrompt:
      "Zo'r! Eshitaman 👂 Nega bitta butunni bo'laklarga maydalash kerakligini o'z so'zlaringiz bilan yozib yuboring ✍️\n\n<i>Maslahat: butun pitsadan bo'lak olish haqida o'ylab ko'ring 🍕</i>",
    options: whyOptions([
      { id: 'deep', text: "Butunni bo'laklarga maydalaymiz" },
      { id: 'rule', text: 'Qoida shunaqa, 1 ni olamiz' },
      { id: 'bad1', text: 'Shunda javob chiroyli chiqadi' },
      { id: 'bad2', text: 'Butundan kasr ayirib bo\'lmaydi' },
    ]),
    deep,
    rule: "Qoidani men ham yodlab oldim 😅 Lekin <b>nega</b> shunday? Qoidani unutib qo'ysam, qanday eslayman?\n\nButun pitsadan bo'lak olishni o'ylab ko'ring 🍕",
    bad: "Hmm, bunga ishonmayman 🤨 Rasmga qarang — butun pitsadan bo'lak olib bo'lmaydimi?",
    analyze,
    echo: () =>
      "💡 Demak, siz aytyapsizki: bo'laklar yetmasa, <b>bitta butunni bo'laklarga maydalaymiz</b> — keyin bo'laklarni ayirsa bo'ladi!",
    partial: "To'g'ri yo'ldasiz! 👍 Lekin bitta narsani tushunmadim...",
    ruleText: "Qoidani bilasiz, bu yaxshi 😊 Lekin <b>nega</b> shunday? Butun pitsadan bo'lak olish haqida o'ylab, yana yozib ko'ring 🍕",
    unknown: "Kechirasiz, tushunolmadim 😅 Boshqacharoq yozib ko'rasizmi? Masalan: butun pitsadan qanday qilib bo'lak olamiz?",
    probe: () => "Butun pitsani ham bo'laklardan iborat deb hisoblasa bo'ladimi?",
    probeOptions: [
      { id: 'yes', text: "Ha, bo'ladi" },
      { id: 'no', text: "Yo'q, bo'lmaydi" },
    ],
    probeRight: 'yes',
    probeOk:
      "💡 Aha! Bitta butun pitsa — bu uning hamma bo'laklari birga. Bo'laklar yetmasa, bitta butunni maydalab olamiz, keyin ayiramiz! Rahmat 🤗",
    probeBad: "Hmm, rasmga qarang 🤔\n\n{picture}\n\nHar bir butun pitsa ham xuddi shunday bo'laklarga bo'lingan-ku!",
    samples: {
      deep: ["Bitta butunni bo'laklarga maydalaymiz", '1 ni 5/5 deb yozamiz', 'бутунни бўлакларга бўламиз'],
      partial: ['butun pitsadan olamiz', 'бўлаклар етмайди'],
      rule: ['qoida shunaqa', 'қоида шунақа'],
      wrong: ['shunda javob chiroyli chiqadi', 'бутундан каср айириш мумкин эмас'],
      unknown: ['bilmadim', 'ok'],
    },
  };
}
