import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storeLot } from '../src/core/ad-posters.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const map = JSON.parse(readFileSync(new URL('map.json', R)));
const stores = JSON.parse(readFileSync(new URL('stores.json', R))).stores;
const zones = JSON.parse(readFileSync(new URL('zones.json', R))).zones;
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

// Yozi 2026-12-25: more shops round Seongsu Square, where new players now
// start. Three small lots on the square's south edge (scripts/build-seongsu.mjs)
// took three shops from far out in Seongsu, each with a second door on the
// street behind it.
test('three shops stand on the square\'s south edge, facing it, with a door on the street behind too', () => {
  const sq = zones.find((z) => z.id === 'A-1');
  for (const id of ['costume-atelier', 'laundry-parfum', 'kiwami-sushi']) {
    const s = stores.find((it) => it.id === id);
    const lot = storeLot(map.buildings, s.at);
    assert.ok(lot, id + ' in front of a shop lot');
    assert.ok(Math.hypot(s.at[0] - sq.at[0], s.at[1] - sq.at[1]) < sq.radius, id + ' on the square');
    assert.equal(s.doors?.length, 1, id + ' has a second door');
    const [bx, bz] = s.doors[0].at;
    assert.ok(!map.buildings.some((b) => inPoly(bx, bz, b.p)), id + ' back door outside the walls');
    const back = (bx - lot.front.x) * lot.front.nx + (bz - lot.front.z) * lot.front.nz;
    assert.ok(back < -6, `${id}: the second door is behind the shop (${back.toFixed(1)} m)`);
  }
  for (const k of ['tree', 'billboard']) assert.ok(!map.buildings.some((b) => inPoly(sq[k][0], sq[k][1], b.p)), k + ' not inside a building');
});
