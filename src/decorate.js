// Chat uchun bezak: engine xabarlarini Telegram'da chiroyliroq ko'rinadigan qiladi.
//  - 🟦🟧🟩 kvadratchalar o'rniga pitsalar rasmning ichida chiziladi;
//  - misol rasmiga "3-misol" sarlavhasi va Bilmasvoyning kayfiyatdagi yuzi qo'shiladi;
//  - "ovoz chiqarib o'ylash" iqtibos blokida ko'rsatiladi;
//  - ketma-ket kelgan oddiy matnlar bitta xabarga birlashtiriladi;
//  - tugmalarga rang, muhim lahzalarga Telegram effektlari qo'shiladi.
// Engine o'zgarmaydi — Mini App ham xuddi shu xabarlardan foydalanadi.

const BAR_LINE = /^[🟦🟧🟩⬜].*$/gmu;

// Telegram xabar effektlari (faqat shaxsiy chatlarda).
export const EFFECTS = {
  party: '5046509860389126442', // 🎉
  fire: '5104841245755180586', // 🔥
};

export function decorate(messages, state) {
  const out = [];
  for (const original of messages) {
    const m = { ...original };
    const bars = (m.text.match(BAR_LINE) || []).length;
    let spec = m.image ? { eq: m.image } : null;
    if (bars && state.round) {
      // Rasm tepada turadi — matndagi ":" o'rniga yuqoriga ishora.
      m.fallbackText = m.text;
      m.text = m.text
        .replace(/:\s*\n\n((?:[🟦🟧🟩⬜].*(?:\n|$))+)/gu, ' 👆\n\n')
        .replace(BAR_LINE, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const r = state.round;
      spec = { ...(spec || {}), pies: { a: r.a, b: r.b, n: r.n, op: r.op, result: bars >= 3 } };
    }
    if (spec) {
      spec.mood = Math.round(state.mood || 0);
      const values = (m.buttons || []).flat().map((b) => b.data.split(':').slice(1).join(':'));
      if (values.includes('judge:yes') && m.image) spec.label = `${(state.stats?.rounds || 0) + 1}-misol`;
      m.image = spec;
    }
    m.text = m.text.replace(/💭 <i>([\s\S]*?)<\/i>/g, '<blockquote>💭 $1</blockquote>');
    if (/Yangi daraja/.test(m.text)) m.effect = EFFECTS.party;
    else if (/Uchta misolni ketma-ket|Beshta ketma-ket|Bu rekord|kun ketma-ket/.test(m.text)) m.effect = EFFECTS.fire;
    if (m.buttons) m.buttons = m.buttons.map((row) => row.map((b) => ({ ...b, style: styleFor(b) })));

    // Ketma-ket oddiy matnlarni (rasm va tugmasiz) birlashtiramiz.
    const prev = out[out.length - 1];
    if (prev && !prev.image && !prev.buttons && !prev.effect && !m.image && !m.effect && (prev.text + m.text).length < 3500) {
      prev.text = `${prev.text}\n\n${m.text}`;
      if (m.buttons) prev.buttons = m.buttons;
      if (m.think) prev.think = Math.max(prev.think || 0, m.think);
      continue;
    }
    out.push(m);
  }
  return out;
}

/** Tugma rangi: To'g'ri — yashil, Xato — qizil, asosiy harakat — ko'k. Javob variantlari rangsiz. */
function styleFor(b) {
  const v = b.data.split(':')[2];
  if (v === 'yes') return 'success';
  if (v === 'no') return 'danger';
  if (['next', 'go', 'student'].includes(v)) return 'primary';
  return undefined;
}

/**
 * O'quvchi yozgan xabarga Bilmasvoyning munosabati (reaksiya):
 * to'g'ri javob — 👏, o'z so'zi bilan zo'r tushuntirish — 🤓, qolganida — 🤔.
 */
export function reactionFor(prev, state, event) {
  if (event.type !== 'text' || !prev) return null;
  const fixedBefore = (prev.stats?.fixedFirst || 0) + (prev.stats?.fixedLater || 0);
  const fixedNow = (state.stats?.fixedFirst || 0) + (state.stats?.fixedLater || 0);
  if (prev.step === 'fix') return fixedNow > fixedBefore ? '👏' : '🤔';
  if (prev.step === 'why' || prev.step === 'explain') {
    return (state.stats?.explained || 0) > (prev.stats?.explained || 0) ? '🤓' : '🤔';
  }
  return null;
}
