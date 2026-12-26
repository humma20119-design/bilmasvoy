// «Men kimman?» 4–10: har daraja uchun tekshirilgan 40 ta tuzilma. node tools/gen_men2.mjs (SVU)
import { writeFile } from 'node:fs/promises';
import * as M from '../public/app/karvon/men2.js';
const WANT = 40;
const pool = {};
for (const l of M.LEVELS2) {
  const got = [];
  const t0 = Date.now();
  let tried = 0;
  let easy = 0;
  let hard = 0;
  const cap = l.souls === 3 || l.wit ? 90e3 : 45e3;
  for (let s = 1; got.length < WANT * 3 && Date.now() - t0 < cap; s++) {
    tried++;
    const w = M.build(l, [s, 1]);
    // bitta jonivor hammaga bir xil munosabat qilmasin
    if (w.f.some((p) => p.some((row) => new Set(row).size < 2)) || w.g?.some((x) => new Set(x).size < 2)) continue;
    if (l.wit && l.m > 2 && !w.g.some((x) => new Set(x).size === 2)) continue;
    if (l.mir) {
      const p = M.guide(w, w.H, 0, l.best);
      if (!p.length || p[0].length !== l.best) { p.length ? easy++ : hard++; continue; }
      got.push([p.length, s]);
      continue;
    }
    const S = M.solver(w);
    if (!S.ok(w.H, 0, l.best)) { hard++; continue; }
    if (S.ok(w.H, 0, l.best - 1)) { easy++; continue; }
    got.push([S.best(w.H, 0, l.best).length, s]);
  }
  got.sort((a, b) => a[0] - b[0]);
  pool[l.id] = got.slice(0, WANT).map((x) => x[1]);
  console.log(l.id, 'topildi', got.length, 'sinaldi', tried, 'oson', easy, 'qiyin', hard, "yaxshi 1-qadam", got[0]?.[0], '-', got[Math.min(WANT, got.length) - 1]?.[0], '/', M.actions(l).length, `${Date.now() - t0}ms`);
}
await writeFile(new URL('../public/app/karvon/men2-pool.js', import.meta.url), `// tools/gen_men2.mjs yaratgan\nexport const POOL = ${JSON.stringify(pool)};\n`);
