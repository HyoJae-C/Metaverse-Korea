import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { isBlank, atlasReadOk, paintAtlas } from '../src/core/model-pack.js';

const A = { cols: 8, rows: 4, hair: [1, 0], skin: [0, 0], eyes: [2, 0] };
const W = 64, H = 32; // 8 x 8 px cells
// (painted as the game always has: THREE.Color's working values)
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b].map((v) => Math.round(Math.min(255, v * 255))).concat(255); };
const at = (px, cx, cy) => { const i = ((cy * 8 + 4) * W + cx * 8 + 4) * 4; return [...px.slice(i, i + 4)]; };

// A canvas the browser had no memory for reads back all zeros: that look
// must not be cached as a black body (core/model-pack.js dyedMaterial).
test('a canvas that drew nothing counts as blank', () => {
  assert.equal(isBlank(new Uint8ClampedArray(4 * 16)), true);
  const px = new Uint8ClampedArray(4 * 16);
  px[4 * 5 + 3] = 255;
  assert.equal(isBlank(px), false);
});

// The atlas read is kept only when the skin cell came out as skin: a read
// that came back empty or black is tried again later.
test('an empty or black atlas read is not kept', () => {
  assert.equal(atlasReadOk(new Uint8ClampedArray(W * H * 4), W, H, A), false);
  const black = new Uint8ClampedArray(W * H * 4);
  for (let i = 3; i < black.length; i += 4) black[i] = 255;
  assert.equal(atlasReadOk(black, W, H, A), false);
  const ok = black.slice();
  for (let i = 0; i < ok.length; i += 4) ok[i] = ok[i + 1] = ok[i + 2] = 200;
  assert.equal(atlasReadOk(ok, W, H, A), true);
});

// Painting a look is plain memory work: whatever the atlas copy holds (even
// all black), the skin, hair and clothes cells come out in their colours,
// opaque (Yozi 2026-12-12: face, hands and hair black on iPhone, again).
test('a look paints skin, hair and clothes even over a black atlas', () => {
  const px = new Uint8ClampedArray(W * H * 4);
  paintAtlas(px, W, H, A, { paint: [['skin', 0xf1c7a5], ['hair', 0x3a2a1e], [[0, 3], 0xef5b66]], bareLegs: true });
  assert.deepEqual(at(px, 0, 0), rgb(0xf1c7a5));
  assert.deepEqual(at(px, 1, 0), rgb(0x3a2a1e));
  assert.deepEqual(at(px, 0, 3), rgb(0xef5b66));
  assert.deepEqual(at(px, 1, 3), rgb(0xf1c7a5), 'bare legs take the skin');
});

// No canvas per look at all: a canvas made or drawn late in a long iPhone
// session can read back black. The atlas is read once per texture.
test('dyed looks are painted in memory, kept as data', () => {
  const src = readFileSync(new URL('../src/core/model-pack.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function dyedMaterial'), src.indexOf('const atlasCache'));
  assert.ok(!/canvas|getImageData|putImageData|drawImage/i.test(body.replace(/\/\/.*$/gm, '')), 'no canvas per look');
  assert.ok(/DataTexture/.test(body));
  const paint = src.slice(src.indexOf('export function paintAtlas'));
  assert.ok(!/getImageData|putImageData|drawImage/.test(paint.slice(0, paint.indexOf('\n}\n'))));
});
