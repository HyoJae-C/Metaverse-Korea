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

// (or a graphics chip rewrites each mesh the first time it is drawn: a stop as you turned round, 2027-01-02)
test('small numbers go four to a corner, and a wall keeps its own', () => {
  const g = new THREE.BoxGeometry(), n = g.attributes.position.count, at = (k) => Array.from({ length: n }, (_, i) => (i * k) % 256);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0.5), 3));
  g.setAttribute('facade', new THREE.Uint8BufferAttribute(at(7), 1)); g.setAttribute('light', new THREE.Uint8BufferAttribute(at(11), 1)); g.setAttribute('bays', new THREE.BufferAttribute(new Uint8Array(at(3)), 1));
  slimGeometry(g); slimGeometry(g);
  const { normal, color, facade, light, bays } = g.attributes;
  for (const a of [normal, color]) assert.equal(a.itemSize, 4);
  for (let i = 0; i < n; i++) { assert.equal(color.getW(i), 1); assert.deepEqual([facade, light, bays].map((a) => a.getX(i)), [7, 11, 3].map((k) => (i * k) % 256)); }
  assert.ok(facade.data === light.data && light.data === bays.data); assert.equal(facade.data.stride, 4);
});
