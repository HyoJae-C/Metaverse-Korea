// The real places at the all-1/4 size (game/quarter-places.js): each opens its
// land, has its file, and is drawn when you come near.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { PLACES, addPlaces, createPlaces } from '../src/game/quarter-places.js';
import { WEST } from '../src/game/quarter-places-west.js';
import { EAST } from '../src/game/quarter-places-east.js';

const D = new URL('../public/regions/another-seoul/quarter/places/', import.meta.url);

test('every place has its file and stands on its own side of the city', () => {
  assert.equal(new Set(PLACES.map((s) => s.id)).size, PLACES.length);
  assert.deepEqual(existsSync(D) ? readdirSync(D).sort() : [], PLACES.map((s) => s.id + '.json').sort());
  for (const [list, side] of [[WEST, -1], [EAST, 1]]) for (const s of list) {
    const d = JSON.parse(readFileSync(new URL(s.id + '.json', D)));
    assert.ok(((d.box[0] + d.box[2]) / 2 + 1300) * side >= 0, s.id);
    for (const k of ['ground', 'open', 'areas', 'houses']) assert.ok(Array.isArray(d[k]), `${s.id} ${k}`);
  }
});

test('a place opens its land, lays its ground and is drawn once you are near', async () => {
  const data = { box: [0, 0, 30, 10], ground: [], open: [[10, 0, 20, 10]], areas: [{ k: 'water', p: [[1, 1], [2, 1], [2, 2]], n: 'pond' }], houses: [{ h: 1, p: [[5, 5], [6, 5], [6, 6]] }] };
  const rect = [[0, 0], [30, 0], [30, 10], [0, 10]], map = { closed: [rect], blockers: [{ p: rect, d: 'closed' }], areas: [], buildings: [] };
  let made = 0;
  await addPlaces(map, async (f) => (assert.equal(f, 'quarter/places/x.json'), data), [{ id: 'x', names: { pond: { ko: '못', en: 'Pond' } }, draw: async () => ({ build: () => (made++, { update() {} }) }) }]);
  assert.equal(map.closed.length, 2);
  assert.equal(map.blockers.length, 3);
  assert.equal(map.areas[0].n.en, 'Pond');
  const places = createPlaces({ places: map.quarterPlaces });
  places.update({ x: 900, z: 0 });
  await null; assert.equal(made, 0);
  places.update({ x: 400, z: 0 }); places.update({ x: 300, z: 0 });
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(made, 1);
});
