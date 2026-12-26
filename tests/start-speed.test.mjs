// What was made quicker for the start must still find the same things
// (core/buildings-near.js, collision decks, Enclosure.collect).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildingsNear } from '../src/core/buildings-near.js';
import { boxAway } from '../src/core/geom.js';
import { CollisionMap } from '../src/core/collision.js';
import { Enclosure } from '../src/core/enclosure.js';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const box = (x, z, w, d) => ({ p: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]] });
const city = Array.from({ length: 1500 }, () => box(rnd() * 1000 - 500, rnd() * 1000 - 500, 2 + rnd() * 60, 2 + rnd() * 30));

test('buildingsNear finds what looking through all of them finds, in the same order', () => {
  for (let i = 0; i < 200; i++) {
    const x = rnd() * 1100 - 550, z = rnd() * 1100 - 550;
    assert.deepEqual(buildingsNear(city, x, z, 40), city.filter((b) => boxAway(x, z, b.p) <= 40));
  }
  const more = city.slice(); buildingsNear(more, 0, 0, 40); more.push(box(0, 0, 3, 3));
  assert.ok(buildingsNear(more, 1, 1, 40).includes(more.at(-1)), 'one added later is found too');
});

test('a deck lets you over what was under it, not over what came later', () => {
  const c = new CollisionMap([box(-50, -50, 100, 100)]);
  assert.ok(c.blocked(0, 0, 0.3));
  c.addDeck(box(-2, -60, 4, 120).p);
  assert.equal(c.blocked(0, 0, 0.3), false);
  assert.ok(c.blocked(10, 0, 0.3), 'off the deck the river still blocks');
  c.add([box(-1, 10, 2, 1)]);
  assert.ok(c.blocked(0, 10.5, 0.3), 'its railing counts');
  assert.equal(c.blocked(0, 0, 0.3), false);
});

test('Enclosure.collect takes what stands wholly inside the wall', () => {
  const root = new THREE.Group(), put = (x, z, w = 2) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w)); m.position.set(x, 0, z); g.add(m); root.add(g); return g; };
  const inside = put(5, 5), across = put(20, 5, 4), away = put(300, 5), half = put(3, 3);
  half.add(put(200, 200).children[0]); // (a part of it is far off)
  const e = new Enclosure({ id: 'x', box: [-20, -20, 20, 20] });
  e.collect([root]);
  assert.deepEqual([inside, across, away, half].map((o) => e.objects.has(o)), [true, false, false, false]);
});
