// Street NPCs walk the road graph a little to one side of the street; they
// must not walk through a building beside it (Yozi 2026-12-18: "an NPC
// walked through a building in front of Modu Foret").
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CollisionMap } from '../src/core/collision.js';
import { RoadGraph } from '../src/core/route.js';

const el = () => ({ style: {}, className: '', textContent: '', remove() {}, append() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, replaceChildren() {}, querySelector() { return null; }, addEventListener() {} });
globalThis.document ??= { createElement: el };
const { StreetNpcs } = await import('../src/core/npcs.js');

// A square of streets; a house hugs the east street's west side (1 m off its
// middle, inside the 1.8 m they keep to a side), and a path runs into a
// house in the north-west.
const roads = [
  { p: [[0, 0], [40, 0], [40, 40], [0, 40], [0, 0]] },
  { p: [[0, 40], [-10, 50]] },
];
const walls = new CollisionMap([
  { p: [[30, 5], [39, 5], [39, 35], [30, 35]] },
  { p: [[-14, 46], [-6, 46], [-6, 54], [-14, 54]] },
]);
const blocked = (x, z, r) => walls.blocked(x, z, r);

function walk(opts) {
  const npcs = new StreetNpcs(new THREE.Scene(), el(), new RoadGraph(roads), [{ id: 'a', x: 20, z: 20 }], 12, opts);
  const cam = { position: { x: 1e6, z: 1e6 } };
  let inside = 0;
  for (let t = 0; t < 3000; t++) {
    npcs.update(0.1, cam, 800, 600);
    for (const o of npcs.list) if (walls.blocked(o.ch.root.position.x, o.ch.root.position.z, 0.2)) inside++;
  }
  return inside;
}

test('without the walls they walked into the houses', () => {
  assert.ok(walk({}) > 0);
});

test('with the walls they never do', () => {
  assert.equal(walk({ blocked }), 0);
});
