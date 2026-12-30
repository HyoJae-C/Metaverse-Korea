import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost', search: '' };
const { castTypes } = await import('../src/core/building-types.js');
const { makeBuildings } = await import('../src/core/world.js');
const { CUTE } = await import('../src/core/cute.js');
const { addSoft, dropSoft, softSquares, updateSoft } = await import('../src/game/soft-near.js');
const { Scene } = await import('three');

// The cute buildings (core/cute.js): the round corners are made near you only,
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
  const mats = { walls: {}, roofs: {}, shops: true };
  const { walls, roofs } = makeBuildings(buildings, false, mats, 'big'), tris = (m) => m.geometry.index.count / 3;
  const far = (tris(walls) + tris(roofs)) / buildings.length;
  assert.ok(far < 24, `${far} triangles a building from afar`);

  // The round ones: made when you come, the plain ones hidden meanwhile; put back behind you.
  const scene = new Scene(); scene.add(walls, roofs);
  const s = addSoft(buildings, [walls, roofs], scene, mats), { min, max } = s.box, at = (d) => updateSoft({ x: max.x + d, z: (min.z + max.z) / 2 });
  at(40); assert.equal(softSquares(), 0);
  at(5); assert.equal(softSquares(), 1);
  assert.deepEqual([scene.children.length, walls.geometry.drawRange.count, roofs.geometry.drawRange.count], [4, 0, 0]);
  assert.ok(tris(s.near[0]) > tris(walls), 'corners between the walls');
  // (the same buildings in the same colours: the walls' lowest corners' paint)
  const paints = (m) => new Set(Array.from({ length: m.geometry.attributes.color.count }, (_, i) => [0, 1, 2].map((k) => m.geometry.attributes.color.getComponent(i, k).toFixed(3)).join()));
  const plain = paints(walls); let same = 0; const round = paints(s.near[0]); for (const c of round) if (plain.has(c)) same++;
  assert.ok(same > round.size * 0.9, `${same} of ${round.size} colours`);
  at(20); assert.equal(softSquares(), 1);
  at(35); assert.deepEqual([softSquares(), scene.children.length, walls.geometry.drawRange.count], [0, 2, Infinity]);
  dropSoft(s);
});
