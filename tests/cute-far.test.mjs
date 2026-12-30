import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost', search: '' };
const { castTypes } = await import('../src/core/building-types.js');
const { makeBuildings } = await import('../src/core/world.js');
const { CUTE, nearAndFar } = await import('../src/core/cute.js');

// The cute buildings (core/cute.js): the round corners are drawn near you only,
// and thick letters never on a building far away (they once were, all over the city).
test('from afar a cute building is a plain box: few triangles', () => {
  assert.ok(CUTE);
  const j = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/quarter/euljiro.json', import.meta.url)));
  const buildings = j.buildings.slice(0, 300).map((f) => {
    let x = f[1], z = f[2]; const p = [[x * j.unit, z * j.unit]];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([x * j.unit, z * j.unit]); }
    return { h: f[0] * j.storey, h0: f[0] * 3.2, p, d: 'euljiro' };
  });
  castTypes(buildings, { roads: j.roads });
  const { walls, roofs } = makeBuildings(buildings, false, { walls: {}, roofs: {}, shops: true }, 'big');
  let far = 0, all = 0;
  for (const m of [walls, roofs]) { nearAndFar(m); far += m.geometry.drawRange.count / 3; all += m.geometry.index.count / 3; }
  assert.ok(far < all, 'something is for near you alone');
  assert.ok(far / buildings.length < 32, `${far / buildings.length} triangles a building from afar`);
});
