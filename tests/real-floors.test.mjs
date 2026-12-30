import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost', search: '' }; // (the 1/4 size: core/world-scale.js)
const { unpackBuilding } = await import('../src/game/quarter-map.js');
const { makeBuildings } = await import('../src/core/world.js');
const { STOREY_M } = await import('../src/core/world-scale.js');

const q = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/quarter/seongsu.json', import.meta.url)));
const all = q.buildings.map((f) => unpackBuilding(f, q, 'seongsu'));
const known = all.filter((b) => b.fl);

test('every building with its real floors on record is there', () => {
  assert.equal(known.length, Object.keys(q.floors).length);
  assert.ok(known.some((b) => b.fl === 12) && known.some((b) => b.fl === 17)); // (the blue and the brown one on Seongsu Square)
});

test('it shows that many rows of windows at its own height, the ground floor as high as any', () => {
  const mats = { walls: {}, roofs: {}, shops: true };
  for (const b of known) {
    const g = makeBuildings([b], false, mats, 'big').walls.geometry, pos = g.attributes.position, uv = g.attributes.uv;
    let rows = 0, top = 0, ground = 0;
    for (let i = 0; i < pos.count; i++) {
      if (uv.getY(i) % 1) continue; // (a sign)
      rows = Math.max(rows, uv.getY(i)); top = Math.max(top, pos.getY(i));
      if (uv.getY(i) === 1 && pos.getY(i) < 1) ground = pos.getY(i);
    }
    assert.equal(rows, b.fl); assert.ok(Math.abs(top - b.h) < 1e-4); assert.ok(Math.abs(ground - STOREY_M) < 1e-4);
  }
});
