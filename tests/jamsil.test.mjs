import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inPoly } from '../src/core/geom.js';

// Jamsil (scripts/build-jamsil.mjs): the big places by the station stand on
// their real outlines at 1/4 (OpenStreetMap), off the game's wider streets.
const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));
const map = read('districts/songpa.json');
const osm = JSON.parse(readFileSync(new URL('../scripts/data/jamsil-osm.json', import.meta.url), 'utf8'));
const [ox, oz] = read('region.json').districts.find((d) => d.id === 'songpa').offset;
const stores = read('stores.json').stores;
const segDist = ([x, z], a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
const toRing = (q, p) => Math.min(...p.map((a, i) => segDist(q, a, p[(i + 1) % p.length])));
const named = (en) => map.buildings.find((b) => b.n?.en === en);
const real = (id) => osm.buildings.find((b) => b.id === id).p;

test('the HANEUL complex and mall follow the real outlines within 10 m', () => {
  for (const [en, id] of [['HANEUL Department Store', 26281660], ['HANEUL MALL', 357630219]]) {
    const b = named(en);
    assert.ok(b?.custom, en);
    const rings = id === 26281660 ? [real(id), real(606461832), real(606461831)] : [real(id)]; // (the complex: its hall, store and hotel)
    const far = Math.max(...b.p.map((q) => Math.min(...rings.map((r) => toRing(q, r)))));
    assert.ok(far < 10, `${en}: ${far.toFixed(1)} m from the real outline`);
  }
  // The mall is at the tower's foot, not across the east lake.
  const mall = named('HANEUL MALL'), tower = map.landmarks.find((l) => l.type === 'haneultower');
  assert.ok(toRing([tower.x, tower.z], mall.p) < 40, 'mall by the tower');
});

test('every Jamsil building is off the streets, the lake and the others', () => {
  const ours = map.buildings.filter((b) => b.src === 'jamsil');
  assert.ok(ours.length >= 10 && ours.length < 30, `${ours.length} buildings: a backdrop, not rows of apartments`);
  const water = map.areas.filter((a) => a.k === 'water');
  for (const b of ours) {
    for (const [x, z] of b.p) {
      assert.ok(!water.some((a) => inPoly(x, z, a.p)), `dry at ${x},${z}`);
      for (const r of map.roads) if (r.k !== 'walk') assert.ok(Math.min(...r.p.slice(1).map((q, i) => segDist([x, z], r.p[i], q))) >= r.w / 2, `off ${r.n?.en} at ${x},${z}`);
      for (const o of map.buildings) if (o !== b) assert.ok(!inPoly(x, z, o.p), `apart at ${x},${z}`);
    }
    if (b.approx) assert.ok(b.why, 'a made-up outline says why');
  }
});

test('the doors are on their buildings, and World Park is a clear lawn', () => {
  const doors = { 'haneul-dept': 'HANEUL Department Store', 'info-songpa': 'HANEUL Department Store', 'haneul-mall': 'HANEUL MALL', 'modu-sky': 'Modu Tower' };
  for (const [id, en] of Object.entries(doors)) {
    const s = stores.find((x) => x.id === id), q = [s.at[0] - ox, s.at[1] - oz];
    const own = toRing(q, named(en).p);
    assert.ok(own < 3, `${id} is ${own.toFixed(1)} m from ${en}`);
    for (const b of map.buildings) if (b !== named(en)) assert.ok(toRing(q, b.p) > own, `${id}: ${en} is the nearest wall`);
  }
  const lawn = map.areas.find((a) => a.id === 'world-park');
  assert.ok(lawn && lawn.k === 'park');
  for (const b of map.buildings) for (const [x, z] of b.p) assert.ok(!inPoly(x, z, lawn.p), `no building on the lawn at ${x},${z}`);
  const bridge = map.roads.find((r) => r.n?.en === 'Modu Land Bridge'), complex = named('HANEUL Department Store');
  for (const q of bridge.p) assert.ok(!inPoly(...q, complex.p), 'Modu Land Bridge does not run through the complex');
});
