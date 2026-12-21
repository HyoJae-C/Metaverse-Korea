import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAIN, METAL, GLASS, MIRROR, FACADE_TINTS, FACADE_ROOFS, facadeOf } from '../src/core/facades.js';

const map = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/map.json', import.meta.url)));
const seongsu = map.buildings.map((b) => ({ ...b, d: 'seongsu' }));

test('only Seongsu has the new walls; a landmark in its own stone keeps it', () => {
  const b = { h: 12, p: [[0, 0], [10, 0], [10, 10], [0, 10]] };
  assert.equal(facadeOf({ ...b, d: 'hongdae' }).kind, PLAIN);
  assert.equal(facadeOf({ ...b, d: 'seongsu', wall: '#ccc' }).kind, PLAIN);
  assert.notEqual(facadeOf({ ...b, d: 'seongsu' }).kind, PLAIN);
});

test('a building has the same wall every time, and every kind has its colours', () => {
  for (const b of seongsu.filter((q) => !q.custom)) {
    const a = facadeOf(b);
    assert.deepEqual(facadeOf(b), a);
    assert.ok(FACADE_TINTS[a.kind]?.length && FACADE_ROOFS[a.kind]?.length, `kind ${a.kind}`);
  }
});

test('Seongsu is a mix: no kind is more than a third, sheet metal is low, the towers are mostly glass', () => {
  const kinds = seongsu.filter((b) => !b.custom).map((b) => [facadeOf(b).kind, b]);
  const count = {};
  for (const [k] of kinds) count[k] = (count[k] || 0) + 1;
  assert.ok(Object.keys(count).length >= 9, JSON.stringify(count));
  for (const n of Object.values(count)) assert.ok(n < kinds.length / 3, JSON.stringify(count));
  for (const [k, b] of kinds) if (k === METAL) assert.ok(b.h <= 10, `metal at ${b.h} m`);
  const towers = kinds.filter(([, b]) => !b.f && b.h >= 28);
  assert.ok(towers.filter(([k]) => k === GLASS || k === MIRROR).length >= towers.length * 0.4, `${towers.length} towers`);
});

test('Seongsu\'s made-up buildings are whole storeys high', () => {
  for (const b of map.buildings.filter((q) => q.f)) assert.ok(Math.abs(b.h / 3.2 - Math.round(b.h / 3.2)) < 0.02, `shop lot ${b.h} m`);
});
