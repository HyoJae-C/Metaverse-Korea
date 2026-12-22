import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { santaOn, santaPlace, santaPath, santaAt, pathLength, SANTA_PLACES, SANTA_END, STAY_MS, SPEED, SANTA_PET, SANTA_ONCE } from '../src/core/santa-hunt.js';
import { ITEMS } from '../src/core/inventory.js';
import { onceId } from '../src/core/wallet.js';
import { UMBRELLAS } from '../src/data/umbrellas.js';

const region = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/region.json', import.meta.url)));
const dist = Object.fromEntries(region.districts.map((d) => [d.id, d]));
// The roads of the four places in game metres (each district file is local to its offset).
function roadsOf(file, off = [0, 0]) {
  const m = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + file, import.meta.url)));
  return m.roads.map((r) => ({ ...r, p: r.p.map(([x, z]) => [x + off[0], z + off[1]]) }));
}
const offOf = (id) => { const d = dist[id]; return d.offset || d.origin || d.at; };
const roads = [...roadsOf('map.json'), ...['hongdae', 'itaewon', 'gyeongbokgung'].flatMap((id) => roadsOf(`districts/${id}.json`, offOf(id)))];

test('Santa is out until the end of 27 December, Korean time', () => {
  assert.equal(new Date(SANTA_END).toISOString(), '2026-12-27T15:00:00.000Z');
  assert.ok(santaOn(Date.UTC(2026, 11, 27, 14, 59)));
  assert.ok(!santaOn(Date.UTC(2026, 11, 27, 15, 0)));
  assert.ok(santaOn(Date.UTC(2027, 0, 1), true));
});

test('he takes turns in the four Christmas places, 20 minutes each', () => {
  const ids = [0, 1, 2, 3, 4].map((k) => santaPlace(k * STAY_MS + 1).place.id);
  assert.deepEqual(ids, ['seongsu', 'hongdae', 'itaewon', 'gwanghwamun', 'seongsu']);
  assert.equal(SANTA_PLACES.length, 4);
});

test('each place has a way to walk, on the real street', () => {
  for (const pl of SANTA_PLACES) {
    const line = santaPath(roads, pl.road, pl.within);
    assert.ok(line, pl.id);
    assert.ok(pathLength(line) > 25, pl.id + ' ' + pathLength(line));
  }
  // Gwanghwamun: only between the two statues (z -796.7 and -762.5).
  const g = santaPath(roads, 'Gwanghwamun Square', SANTA_PLACES[3].within);
  for (const [, z] of g) assert.ok(z > -796 && z < -763, z);
});

test('he walks at one steady pace, back and forth', () => {
  const line = [[0, 0], [10, 0], [10, 10]];
  const a = santaAt(line, 1000, 0), b = santaAt(line, 2000, 0);
  assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - SPEED) < 1e-9);
  const L = pathLength(line), far = santaAt(line, (L / SPEED) * 1000 + 1000, 0); // (turned round at the end)
  assert.ok(Math.abs(far.z - (10 - SPEED)) < 1e-6 && far.x === 10, JSON.stringify(far));
  assert.ok(Math.abs(far.ry - Math.PI) < 1e-9 || Math.abs(far.ry + Math.PI) < 1e-9);
  const back = santaAt(line, ((2 * L) / SPEED) * 1000, 0);
  assert.ok(Math.hypot(back.x, back.z) < 1e-6);
});

test("his present: a 7-day reindeer, the umbrella, and the coins' fixed op id", () => {
  assert.equal(ITEMS[SANTA_PET].secs, 7 * 24 * 3600);
  assert.ok(ITEMS[SANTA_PET].pet.rudolph);
  assert.ok(!ITEMS[SANTA_PET].price, 'not for sale');
  const sql = readFileSync(new URL('../supabase/211_santa_hunt.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`('santa', '2026', '${onceId(SANTA_ONCE)}')`));
  assert.ok(sql.includes(`('${SANTA_PET}', 604800)`));
  assert.ok(sql.includes("timestamptz '2026-12-28 00:00:00+09'"));
  if (UMBRELLAS.xmas) assert.ok(!UMBRELLAS.xmas.price);
});

test('now and then he pops into the nearest shop, and walks on from there', async () => {
  const { santaWhen, nearestDoor, WALK_MS, CYCLE_MS, SHOP_NEAR } = await import('../src/core/santa-hunt.js');
  assert.deepEqual(santaWhen(WALK_MS - 1, 0), { walked: WALK_MS - 1, inShop: false, visit: 0 });
  const inside = santaWhen(WALK_MS + 1000, 0);
  assert.ok(inside.inShop && inside.walked === WALK_MS);
  assert.deepEqual(santaWhen(CYCLE_MS + 500, 0), { walked: WALK_MS + 500, inShop: false, visit: 1 });
  const doors = [{ id: 'b', x: 5, z: 0 }, { id: 'a', x: -5, z: 0 }, { id: 'c', x: SHOP_NEAR + 1, z: 0 }];
  assert.equal(nearestDoor(doors, 0, 0).id, 'a'); // (a tie: the lower id, the same for everyone)
  assert.equal(nearestDoor(doors, 4, 0).id, 'b');
  assert.equal(nearestDoor([{ id: 'c', x: SHOP_NEAR + 1, z: 0 }], 0, 0), null);
});
