import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { slimGeometry } from '../src/core/slim-geometry.js';

test('colours and normals take a third of the room and stay what they were', () => {
  const g = new THREE.BoxGeometry(1, 2, 3), n = g.attributes.position.count, c = new THREE.Color('#2c2f33');
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3));
  const normals = Array.from({ length: n }, (_, i) => [0, 1, 2].map((k) => g.attributes.normal.getComponent(i, k)));
  slimGeometry(g);
  const { normal, color } = g.attributes;
  assert.equal(normal.data.array.byteLength + color.data.array.byteLength, n * 12);
  for (let i = 0; i < n; i++) {
    assert.deepEqual([normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => v + 0), normals[i].map((v) => v + 0));
    assert.ok(Math.abs(color.getX(i) - c.r) < 1e-4 && Math.abs(color.getZ(i) - c.b) < 1e-4);
  }
});
