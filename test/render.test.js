import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { renderPng, draw } from '../src/render.js';

const eq = [{ frac: [3, 12] }, { op: '+' }, { frac: [7, 12] }, { op: '=' }, { frac: [10, 12], color: 'right' }];

test("to'g'ri PNG fayl chiqadi", async () => {
  const png = await renderPng(eq);
  assert.deepEqual([...png.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const dv = new DataView(png.buffer, png.byteOffset);
  const width = dv.getUint32(16);
  const height = dv.getUint32(20);
  assert.ok(width > 300 && width < 1200 && height > 150 && height < 400, `${width}x${height}`);
  // IDAT ni ochib, piksellar soni to'g'riligini tekshiramiz.
  const idatLen = dv.getUint32(33);
  const raw = inflateSync(png.slice(41, 41 + idatLen));
  assert.equal(raw.length, (width * 3 + 1) * height);
});

test("rasmda raqamlar haqiqatan chizilgan (bo'sh emas)", () => {
  const { width, height, stride, px } = draw(eq);
  let dark = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) if (px[y * stride + 1 + x * 3] < 120) dark++;
  assert.ok(dark > 2000, `qorong'i piksellar: ${dark}`);
});

test("so'roq, butun son va maxraji 0 bo'lgan kasr ham chiziladi", async () => {
  for (const t of [
    [{ frac: [4, 5] }, { op: '−' }, { frac: [3, 5] }, { op: '=' }, { q: true }],
    [{ frac: [4, 4] }, { op: '=' }, { frac: [1, 1] }],
    [{ frac: [2, 3] }, { op: '−' }, { frac: [1, 3] }, { op: '=' }, { frac: [1, 0], color: 'bilmasvoy' }],
  ]) {
    const png = await renderPng(t);
    assert.ok(png.length > 1000);
  }
});
