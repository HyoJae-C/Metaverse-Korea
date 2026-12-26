// The Han River parks at the people's size (?scale=quarter): src/game/quarter-parks.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { PEOPLE_Q as K } from '../src/core/world-scale.js';
import { quarterPark, quarterParks } from '../src/game/quarter-parks.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const load = () => loadRegionMap(read('region.json'), async (f) => read(f));
const parks = (m) => m.landmarks.filter((l) => l.type === 'hanpark');
const was = parks(await load()), now = parks(quarterParks(await load(), K));
const close = (a, b, why, by = 0.01) => assert.ok(Math.abs(a - b) < by, `${why}: ${a} is not ${b}`);

test('each park keeps its length on the bank, and what stands alone its place', () => {
  assert.equal(now.length, 5);
  now.forEach((l, i) => {
    const o = was[i], L = l.layout, O = o.layout;
    assert.equal(l.k, K);
    l.bounds.forEach((v, j) => close(v * K, o.bounds[j], `${l.store} bounds`));
    L.rail.forEach((v, j) => close(v * K, O.rail[j], `${l.store} rail`));
    if (O.kiosk) close(L.kiosk[0] * K, O.kiosk[0], `${l.store} kiosk`);
    if (O.dock != null) close(L.dock * K, O.dock, `${l.store} dock`);
    close(L.pier.x * K, O.pier.x, `${l.store} pier`);
    L.lamps.forEach((q, j) => close(q[0] * K, O.lamps[j][0], `${l.store} lamp`));
  });
});

test('what belongs together stays as close as it is drawn', () => {
  now.forEach((l, i) => {
    const L = l.layout, O = was[i].layout;
    (L.tables || []).forEach((q, j) => { close(q[0] - L.kiosk[0], O.tables[j][0] - O.kiosk[0], 'a table by the kiosk'); });
    const end = (P) => (P.fishing || []).filter((f) => f[1] < -1).map((f) => f[0] - P.pier.x);
    end(L).forEach((v, j) => close(v, end(O)[j], `${l.store}: fishing at the end of the pier`));
    // stalls side by side keep their gap; two rows far apart stay on their own spots
    const s = L.market?.spots || [], w = O.market?.spots || [];
    for (let j = 1; j < s.length; j++) {
      const gap = Math.abs(w[j][0] - w[j - 1][0]);
      if (gap < 5) close(Math.abs(s[j][0] - s[j - 1][0]), gap, `${l.store}: stalls`);
      else assert.ok(Math.abs(s[j][0] - s[j - 1][0]) * K > gap - 3, `${l.store}: two rows`);
    }
  });
});

test('once only, and never at today\'s size', () => {
  const again = JSON.stringify(now[0]);
  quarterPark(now[0], K);
  assert.equal(JSON.stringify(now[0]), again);
  assert.equal(quarterPark({ type: 'hanpark', layout: { rail: [0, 1] } }, 1).k, undefined);
});

test('the camera looks over the river and the ponds, not through walls', async () => {
  const { seeOverWater } = await import('../src/game/quarter-parks.js');
  const map = seeOverWater(await load()), wall = map.blockers.filter((b) => !b.low);
  const at = (x, z) => map.blockers.filter((b) => Math.min(...b.p.map((q) => q[0])) < x && Math.max(...b.p.map((q) => q[0])) > x && Math.min(...b.p.map((q) => q[1])) < z && Math.max(...b.p.map((q) => q[1])) > z && b.p.length > 30);
  assert.ok(at(377, 460).length && at(377, 460).every((b) => b.low), 'the river at Ttukseom');
  assert.ok(wall.length > 1000, 'halls and gates still stop it');
});
