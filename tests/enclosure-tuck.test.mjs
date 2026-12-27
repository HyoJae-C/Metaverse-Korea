// What reaches a walled place's edge can't be hidden whole; its parts under
// the wall's top are left out from the street (core/enclosure.js tuck).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Enclosure } from '../src/core/enclosure.js';

const boxAt = (x, y, z) => new THREE.BoxGeometry(1, 1, 1).translate(x, y, z).toNonIndexed(); // (12 triangles)
const setup = () => {
  // 30 low boxes and 5 high ones in the yard, 10 low ones just inside the gate.
  const parts = [...Array.from({ length: 30 }, (_, i) => boxAt(20 + i * 2, 0.5, -50)), ...Array.from({ length: 5 }, (_, i) => boxAt(20 + i * 2, 3, -50)), ...Array.from({ length: 10 }, (_, i) => boxAt(20 + i * 2, 0.5, -5))];
  const hall = new THREE.Mesh(mergeGeometries(parts));
  const e = new Enclosure({ box: [0, 0, 100, -100] });
  e.tuck([hall], 1.6, (x, z) => z > -30);
  return { hall, e };
};
const drawn = (o) => Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3;

test('from the street only what shows over the wall or through the gate is drawn', () => {
  const { hall, e } = setup();
  assert.equal(drawn(hall), 45 * 12); // nothing left out before the first look
  e.update({ x: 50, z: 10 }, 0.7);
  assert.equal(drawn(hall), 15 * 12);
  // Every corner left out is under the wall's top and past the front court.
  const { index, attributes: { position: p } } = hall.geometry;
  for (let i = 15 * 36; i < index.count; i++) assert.ok(p.getY(index.getX(i)) < 1.6 && p.getZ(index.getX(i)) < -30);
});

test('all of it is drawn inside, and from a camera over the wall', () => {
  const { hall, e } = setup();
  e.update({ x: 50, z: 10 }, 0.7);
  e.update({ x: 50, z: 10 }, 4);
  assert.equal(drawn(hall), 45 * 12);
  e.update({ x: 50, z: 10 }, 0.7);
  assert.equal(drawn(hall), 15 * 12);
  assert.equal(e.update({ x: 50, z: -50 }, 0.7), 'enter');
  assert.equal(drawn(hall), 45 * 12);
});
