// The bungeoppang truck (core/bungeo-truck.js): out only in the snow and
// only some of it, by a different subway station each day, parked clear of
// buildings, the stair exits and shop doors; the seller's face shows over
// the counter (core/counter-face.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRUCK_SPOTS, TRUCK_CHANCE, WINTER_CHANCE, truckWinter, TRUCK, BUY_Z, WAITING, truckSpot, truckOut, truckRoll, truckPoint, truckFootprint, truckClear, seoulDay, BUNGEO_STORE, BUNGEO_BITES } from '../src/core/bungeo-truck.js';
import { WEATHER_SLOT_MS } from '../src/core/weather-roll.js';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { footprintOf } from '../src/core/subway.js';
import { goodsKind } from '../src/ui/shop-ui.js';
import { SNACKS } from '../src/core/held.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json');

test('never in the rain; in winter in all the snow and a third of the rest; else in half the snow', () => {
  const winter = Date.UTC(2026, 11, 10), summer = Date.UTC(2026, 6, 10);
  const N = 4000, n = { winterDry: 0, summerSnow: 0 };
  for (let i = 0; i < N; i++) {
    const w = winter + i * WEATHER_SLOT_MS % (60 * 86400e3), s = summer + i * WEATHER_SLOT_MS % (40 * 86400e3);
    for (const ms of [w, s]) for (const kind of ['rain', 'storm']) assert.equal(truckOut(ms, kind), false);
    assert.equal(truckOut(w, 'snow'), true);
    for (const kind of ['clear', 'cloudy', 'fog']) assert.equal(truckOut(s, kind), false);
    if (truckOut(w, 'clear')) n.winterDry++;
    if (truckOut(s, 'snow')) n.summerSnow++;
    assert.equal(truckOut(w, 'cloudy'), truckOut(w, 'clear'), 'one roll for the half hour, whatever the dry weather');
    assert.equal(truckRoll(w), truckRoll(w - (w % WEATHER_SLOT_MS) + WEATHER_SLOT_MS - 1), 'one roll for the whole half hour');
  }
  assert.ok(Math.abs(n.winterDry / N - WINTER_CHANCE) < 0.04, `out in ${n.winterDry} of ${N} dry winter half hours`);
  assert.ok(Math.abs(n.summerSnow / N - TRUCK_CHANCE) < 0.04, `out in ${n.summerSnow} of ${N} snowy half hours outside winter`);
  // The operators' season wins over the calendar; "auto" and "default" follow it.
  assert.equal(truckWinter(summer, 'winter'), true);
  assert.equal(truckWinter(winter, 'spring'), false);
  assert.equal(truckWinter(winter, 'auto'), true);
  assert.equal(truckWinter(winter, 'default'), true);
  assert.equal(truckWinter(winter), true);
  assert.equal(truckWinter(summer, 'auto'), false);
  assert.equal(truckOut(winter, 'snow', 'spring'), truckRoll(winter) < TRUCK_CHANCE);
});

test('a different station every day, the same all day in Seoul', () => {
  const noon = Date.UTC(2026, 11, 1, 3); // 12:00 in Seoul
  for (let d = 0; d < 30; d++) {
    const a = truckSpot(noon + d * 86400e3), b = truckSpot(noon + (d + 1) * 86400e3);
    assert.notEqual(a.station, b.station);
    assert.equal(truckSpot(noon + d * 86400e3 - 11.9 * 3600e3), a, 'just after midnight in Seoul');
    assert.equal(truckSpot(noon + d * 86400e3 + 11.9 * 3600e3), a, 'just before the next');
  }
  assert.equal(seoulDay(Date.UTC(2026, 11, 1, 14, 59)), seoulDay(Date.UTC(2026, 11, 1, 3)));
  assert.equal(seoulDay(Date.UTC(2026, 11, 1, 15, 1)), seoulDay(Date.UTC(2026, 11, 1, 3)) + 1);
});

test('each parking place is by its station, clear of buildings, exits and doors', async () => {
  const map = await loadRegionMap(region, async (f) => read(f));
  const stations = region.subway.stations;
  const exits = stations.flatMap((s) => s.exits);
  const col = new CollisionMap([...map.buildings, ...(map.blockers || []), ...exits.map((e) => footprintOf(e))]);
  const doors = read('stores.json').stores.filter((s) => s.at);
  assert.equal(new Set(TRUCK_SPOTS.map((s) => s.station)).size, TRUCK_SPOTS.length);
  for (const spot of TRUCK_SPOTS) {
    const st = stations.find((s) => s.id === spot.station);
    assert.ok(st, spot.station);
    const near = Math.min(...st.exits.map((e) => Math.hypot(e.at[0] - spot.x, e.at[1] - spot.z)));
    assert.ok(near < 14, `${spot.station}: ${near.toFixed(1)} m from its nearest exit`);
    // The truck, and the pavement in front where people stand to buy.
    for (let x = TRUCK.x0; x <= TRUCK.x1; x += 0.35) for (let z = -TRUCK.hz; z <= BUY_Z + 1.2; z += 0.35) {
      const q = truckPoint(spot, x, z);
      assert.ok(!col.blocked(q.x, q.z, 0.3), `${spot.station}: something stands at (${x.toFixed(1)}, ${z.toFixed(1)}) of the truck`);
    }
    for (const d of doors) assert.ok(Math.hypot(d.at[0] - spot.x, d.at[1] - spot.z) > 5, `${spot.station}: in front of ${d.id}`);
    assert.equal(truckFootprint(spot).length, 4);
  }
  for (const w of WAITING) assert.ok(w.z > TRUCK.hz + 0.5 && w.x < TRUCK.x1);
  // No tree grows on the truck or on the people at its counter (core/world.js).
  for (const spot of TRUCK_SPOTS) {
    const [cx, cz, r] = truckClear(spot);
    for (const [x, z] of [[TRUCK.x0, -TRUCK.hz], [TRUCK.x1, -TRUCK.hz], [TRUCK.x0, BUY_Z + 1], [TRUCK.x1, BUY_Z + 1]]) {
      const q = truckPoint(spot, x, z);
      assert.ok(Math.hypot(q.x - cx, q.z - cz) <= r, `${spot.station}: (${x}, ${z}) is outside the circle kept clear of trees`);
    }
  }
  assert.ok(TRUCK_SPOTS.some((s) => s.station === 'seoul-forest-station'));
});

test('a bag of three, eaten from the hand', () => {
  assert.equal(BUNGEO_STORE.products.length, 2);
  for (const p of BUNGEO_STORE.products) {
    assert.equal(goodsKind(p), 'food');
    assert.ok(SNACKS.includes(p.snack));
    assert.equal(p.bites, BUNGEO_BITES);
    assert.equal(p.price, 2000);
    for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(p.name[l] && p.desc[l], `${p.id} ${l}`);
  }
});
