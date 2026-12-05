import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isBlank } from '../src/core/model-pack.js';

// A canvas the browser had no memory for reads back all zeros: that look
// must not be cached as a black body (core/model-pack.js dyedMaterial).
test('a canvas that drew nothing counts as blank', () => {
  assert.equal(isBlank(new Uint8ClampedArray(4 * 16)), true);
  const px = new Uint8ClampedArray(4 * 16);
  px[4 * 5 + 3] = 255;
  assert.equal(isBlank(px), false);
});

// Dyed looks share one canvas; a canvas per look added up past iPhone's
// canvas memory limit in a long session (Yozi 2026-12-04: black body after
// trying clothes on in a shop).
test('dyed looks are painted on one shared canvas, kept as data', () => {
  const src = readFileSync(new URL('../src/core/model-pack.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function dyedMaterial'), src.indexOf('function dyeCanvas'));
  assert.ok(!/createElement\('canvas'\)/.test(body), 'no new canvas per look');
  assert.ok(!/CanvasTexture/.test(body), 'no canvas kept per look');
  assert.ok(/DataTexture/.test(body));
});
