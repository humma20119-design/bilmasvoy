// Izquvar ovozlari — brauzerning o'zida (Web Audio) sintez qilinadi. Faqat «Men kimman?» jonivorlari
// haqiqiy yozuv (snd/men/, mualliflari MANBA.md da); yuklanmasa, sintez ishlaydi.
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
  // «Men kimman?» jonivorlari (sintez)
  bark: () =>
    [0, 0.34].forEach((t) => {
      tone(340, t, 0.17, { type: 'sawtooth', vol: 0.3, to: 130, attack: 0.012 });
      tone(170, t, 0.19, { type: 'square', vol: 0.12, to: 85, attack: 0.01 });
      noise(t, 0.15, { vol: 0.5, freq: 850, q: 1.1 });
    }),
  baa: () => {
    for (let i = 0; i < 9; i++) tone(i % 2 ? 330 : 296, i * 0.075, 0.1, { type: 'sawtooth', vol: 0.11, attack: 0.02 });
    noise(0, 0.6, { vol: 0.09, freq: 1300, q: 2 });
  },
  squeak: () => [0, 0.1, 0.24].forEach((t) => tone(3100, t, 0.07, { vol: 0.09, to: 4300 })),
  cluck: () =>
    [0, 0.16, 0.32, 0.5].forEach((t, i) => {
      tone(i === 3 ? 760 : 520, t, i === 3 ? 0.24 : 0.08, { type: 'sawtooth', vol: 0.13, to: i === 3 ? 980 : 400, attack: 0.01 });
      noise(t, 0.05, { vol: 0.14, freq: 1700, q: 2 });
    }),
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

// Jonivor yozuvlari: har biri ikki xil, navbat bilan almashadi
const FILES = { bark: 'it', baa: 'qoy', squeak: 'sichqon', cluck: 'tovuq' };
const raw = {}; // yuklangan mp3 baytlari
const bufs = {}; // ochilgan ovozlar
const turn = {};

export function loadVoices() {
  for (const f of Object.values(FILES))
    for (const i of [0, 1])
      raw[f + i] ??= fetch(`snd/men/${f}${i}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
        .catch(() => {
          delete raw[f + i]; // keyingi kirishda yana urinadi
          return null;
        });
}

function voice(name) {
  const f = FILES[name];
  const key = f + ((turn[f] = (turn[f] ?? 1) ^ 1));
  bufs[key] ??= (raw[key] ?? Promise.resolve(null))
    .then((b) => b && new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no)))
    .catch(() => null);
  const asked = performance.now();
  bufs[key].then((b) => {
    if (!b) delete bufs[key];
    if (!enabled || performance.now() - asked > 700) return; // kechikkan ovoz sahnaga mos kelmaydi
    if (!b) return SOUNDS[name]();
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    src.connect(master);
    src.start();
  });
}

export function sfx(name) {
  if (!enabled || !SOUNDS[name]) return;
  try {
    if (!ac()) return;
    if (FILES[name]) return voice(name);
    SOUNDS[name]();
  } catch {
    /* ovoz bo'lmasa ham o'yin davom etadi */
  }
}
