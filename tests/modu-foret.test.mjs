// Modumodu Foret: the home towers stand on the real towers' spots at 1/4.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toGame } from '../src/core/seoul-grid.js';
import { FORET_H, FORET_OUTLINE, FORET_WINGS, FORET_TOWERS, foretAt } from '../src/core/modu-foret-shape.js';
import { FORET_HOME_AT, OLD_HOME_SIGN } from '../scripts/build-seongsu.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const osm = read('../scripts/data/modu-foret-osm.json');
const map = read('../public/regions/another-seoul/map.json');
const home = read('../public/regions/another-seoul/homes.json').homes.find((h) => h.id === 'forest-lane-apt');

test('each tower follows the real outline at 1/4, within 1 m', () => {
  assert.equal(FORET_H, osm.towers[0].height / 4);
  FORET_TOWERS.forEach((t, i) => {
    const real = osm.towers[i].ring.slice(0, -1).map(([lat, lon]) => toGame(lat, lon));
    const ours = FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z));
    assert.equal(ours.length, real.length);
    for (const [x, z] of ours) {
      const d = Math.min(...real.map(([rx, rz]) => Math.hypot(rx - x, rz - z)));
      assert.ok(d < 1, `tower ${i} corner ${x},${z} is ${d.toFixed(2)} m off`);
    }
  });
});

test('the wings fill the outline', () => {
  const xs = FORET_OUTLINE.map((p) => p[0]), zs = FORET_OUTLINE.map((p) => p[1]);
  assert.equal(Math.min(...FORET_WINGS.map((w) => w[0])), Math.min(...xs));
  assert.equal(Math.max(...FORET_WINGS.map((w) => w[2])), Math.max(...xs));
  assert.equal(Math.min(...FORET_WINGS.map((w) => w[1])), Math.min(...zs));
  assert.equal(Math.max(...FORET_WINGS.map((w) => w[3])), Math.max(...zs));
});

test('the map has both towers as walls the landmark draws, and the home is at tower A', () => {
  const towers = map.buildings.filter((b) => b.custom && b.h === FORET_H);
  assert.equal(towers.length, 2);
  assert.ok(map.landmarks.some((l) => l.type === 'moduforet' && l.towers.length === 2));
  assert.deepEqual(home.at, FORET_HOME_AT);
  assert.equal(home.name.ko, '모두모두 포레');
  assert.equal(home.name.en, 'Modumodu Foret');
});

test('a sign stands where the home\'s door used to be, saying it moved', () => {
  const s = map.landmarks.find((l) => l.type === 'sign' && l.x === OLD_HOME_SIGN.x && l.z === OLD_HOME_SIGN.z);
  assert.ok(s, 'the sign');
  for (const k of ['ko', 'en', 'ja', 'zh']) assert.ok(s.title[k] && s.text[k], k);
  assert.match(s.text.ko, /모두모두 포레/);
  assert.ok(Math.hypot(s.x + 218.6, s.z - 32.9) < 3, 'at the old door');
});
