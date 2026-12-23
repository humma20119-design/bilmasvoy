// Izquvar ovozlari — fayl yo'q, hammasi brauzerning o'zida (Web Audio) sintez qilinadi.
// Ovoz faqat o'yinchi biror narsani bosgandan keyin yoqiladi (brauzer qoidasi).

let ctx = null;
let master = null;
let enabled = true;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSound(on) {
  enabled = Boolean(on);
}

function tone(freq, start, dur, { type = 'sine', vol = 0.25, to = null, attack = 0.005 } = {}) {
  const c = ctx;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start, dur, { vol = 0.2, freq = 1200, q = 0.8 } = {}) {
  const c = ctx;
  const t = c.currentTime + start;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const N = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI → Hz

const SOUNDS = {
  tap: () => tone(1400, 0, 0.03, { type: 'square', vol: 0.04 }),
  page: () => noise(0, 0.14, { vol: 0.12, freq: 2500, q: 0.6 }),
  good: () => {
    tone(N(84), 0, 0.14, { vol: 0.18 });
    tone(N(88), 0.09, 0.22, { vol: 0.18 });
  },
  bad: () => {
    tone(150, 0, 0.22, { type: 'sawtooth', vol: 0.08, to: 105 });
    tone(155, 0.02, 0.2, { type: 'square', vol: 0.04, to: 110 });
  },
  clue: () => [72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.07, 0.35, { type: 'triangle', vol: 0.14 })),
  unlock: () => {
    [0, 0.07, 0.14].forEach((t) => noise(t, 0.04, { vol: 0.3, freq: 3500, q: 2 }));
    tone(90, 0.22, 0.25, { vol: 0.35, to: 55 });
    noise(0.22, 0.2, { vol: 0.25, freq: 500, q: 0.7 });
  },
  stamp: () => {
    tone(110, 0, 0.18, { vol: 0.45, to: 45 });
    noise(0, 0.12, { vol: 0.3, freq: 800, q: 0.5 });
  },
  confess: () => {
    [57, 60, 64].forEach((n) => tone(N(n), 0, 1.1, { type: 'sawtooth', vol: 0.05, attack: 0.08 }));
    tone(N(45), 0, 1.2, { vol: 0.2, attack: 0.05 });
  },
  clear: () => {
    tone(N(79), 0, 0.12, { type: 'triangle', vol: 0.14 });
    tone(N(86), 0.08, 0.2, { type: 'triangle', vol: 0.12 });
  },
  rankup: () => [67, 72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.1, i === 4 ? 0.6 : 0.16, { type: 'triangle', vol: 0.18 })),
  star: () => tone(N(91), 0, 0.18, { type: 'sine', vol: 0.12 }),
  tick: () => tone(2000, 0, 0.02, { type: 'square', vol: 0.03 }),
};

export function sfx(name) {
  if (!enabled || !SOUNDS[name]) return;
  try {
    if (!ac()) return;
    SOUNDS[name]();
  } catch {
    /* ovoz bo'lmasa ham o'yin davom etadi */
  }
}
