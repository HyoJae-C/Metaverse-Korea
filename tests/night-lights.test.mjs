// The city's windows go out little by little through the night (core/night-lights.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { homesLit, shopsLit, lightSeed, nightShare, setNightHour } from '../src/core/night-lights.js';

test('fewer and fewer lights from evening to the small hours, never a jump', () => {
  for (const lit of [homesLit, shopsLit]) {
    let before = lit(18.7);
    for (let h = 18.7; h <= 28; h += 0.05) {
      const now = lit(h % 24);
      assert.ok(now <= before + 1e-9, `no more lights than before at ${h}`);
      assert.ok(before - now < 0.02, `little by little at ${h}`);
      before = now;
    }
  }
  assert.ok(homesLit(21) > 0.5 && homesLit(3) <= 0.05 && homesLit(3) > 0, 'a few left at three');
  assert.ok(shopsLit(20) === 1 && shopsLit(3) < 0.15 && shopsLit(3) > 0);
});

test("a show's own night in the daytime has the early evening's windows", () => {
  for (const h of [9, 12, 15]) assert.equal(homesLit(h), homesLit(18.7));
});

test('the shared numbers follow the hour; a wall keeps its own', () => {
  setNightHour(2);
  assert.equal(nightShare.value.x, homesLit(2));
  assert.equal(nightShare.value.y, shopsLit(2));
  assert.equal(lightSeed(12.3, -45.6, 1), lightSeed(12.3, -45.6, 1));
  const seen = new Set();
  for (let i = 0; i < 400; i++) { const s = lightSeed(i * 3.1, i * 1.7, i % 4); assert.ok(Number.isInteger(s) && s >= 0 && s < 256); seen.add(s); }
  assert.ok(seen.size > 150);
});
