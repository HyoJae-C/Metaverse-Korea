// People and animals shrink on the street and nowhere else (core/street-size.js),
// and Changdeokgung's own 1/4 file (QUARTER=1 scripts/build-changdeokgung.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { setStreetScene, streetSize, personK } from '../src/core/street-size.js';
import { withPalace } from '../src/game/quarter-map.js';

test('an animal is small in the street scene and its own size in a room', () => {
  const street = new THREE.Scene(), room = new THREE.Scene(), pet = streetSize(new THREE.Group(), undefined, 0.47);
  setStreetScene(street);
  try {
    street.add(pet); street.updateMatrixWorld();
    assert.equal(personK(pet), 0.47);
    assert.ok(Math.abs(pet.matrixWorld.elements[0] - 0.47) < 1e-6, 'drawn small at once');
    room.add(pet); room.updateMatrixWorld();
    assert.equal(personK(pet), 1);
    assert.equal(pet.scale.x, 1);
  } finally { setStreetScene(null); }
});

test("Changdeokgung's 1/4 file is the whole district, each garden on its real spot", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../public/regions/another-seoul/${f}`, import.meta.url)));
  const now = read('districts/changdeokgung.json'), q = read('quarter/palaces/changdeokgung.json');
  assert.equal(withPalace(now, q), q);
  assert.deepEqual(Object.keys(q), Object.keys(now));
  for (const g of q.meta.gardens) assert.equal(g.moved, 0, g.id);
  const of = (m, t) => m.landmarks.find((l) => l.type === t);
  assert.deepEqual(of(q, 'palacehalls').sc, [0.5, 0.5]); // (the 50% models at half: 25% of real)
  assert.ok(of(q, 'palacehalls').halls.length > of(now, 'palacehalls').halls.length, 'more halls have room');
});
