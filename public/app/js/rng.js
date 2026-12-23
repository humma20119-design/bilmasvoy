// Izquvar — urug'li tasodifiy sonlar. Bir xil urug' (seed) har doim bir xil ishni tuzadi:
// kunlik ish hamma uchun bir xil bo'ladi, guruh a'zolari esa bitta ishning turli qismlarini oladi.

/** Matndan 32-bitli urug' (FNV-1a). */
export function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — kichik, tez va bir xil natija beradigan generator. */
export function makeRng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : seedOf(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng = () => next();
  rng.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  rng.pick = (arr) => arr[Math.floor(next() * arr.length)];
  rng.chance = (p) => next() < p;
  rng.shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  rng.sample = (arr, k) => rng.shuffle(arr).slice(0, k);
  rng.fork = (label) => makeRng(seedOf(`${a}:${label}`));
  return rng;
}

/** Barcha o'rin almashtirishlar (n ≤ 7 uchun). */
export function permutations(n) {
  const out = [];
  const rec = (cur, used) => {
    if (cur.length === n) return out.push([...cur]);
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      rec(cur, used);
      cur.pop();
      used[i] = false;
    }
  };
  rec([], []);
  return out;
}
