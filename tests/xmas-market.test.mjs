// The Christmas markets (core/xmas-market.js): out only in their weeks of
// December, open from the game's sunset to ten at night, and on Gwanghwamun
// Square clear of the statues, the subway exits and the lion dance; every
// booth sells something you can eat or drink (core/xmas-market-model.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKET_SITES, marketSeason, marketOpenHour, OPEN_FROM, OPEN_UNTIL, BOOTH, BOOTH_BUY_Z } from '../src/core/xmas-market.js';
import { XMAS_STORE } from '../src/core/xmas-market-model.js';
import { gameHour } from '../src/core/show-clock.js';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { footprintOf } from '../src/core/subway.js';
import { inPolygon } from '../src/core/seoul-grid.js';
import { goodsKind, usable } from '../src/ui/shop-ui.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json');
const gw = MARKET_SITES.find((s) => s.id === 'gwanghwamun');
const kst = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h - 9);

test('Gwanghwamun: out from Dec 12 to Dec 31 in Seoul, as the real one', () => {
  assert.equal(marketSeason(gw, kst(2026, 12, 11, 23)), false);
  assert.equal(marketSeason(gw, kst(2026, 12, 12, 0)), true);
  assert.equal(marketSeason(gw, kst(2026, 12, 25)), true);
  assert.equal(marketSeason(gw, kst(2026, 12, 31, 23)), true);
  assert.equal(marketSeason(gw, kst(2027, 1, 1, 0)), false);
  assert.equal(marketSeason(gw, kst(2026, 7, 20)), false);
  // A market over New Year (Jamsil's runs into January).
  const ny = { from: [11, 20], until: [1, 4] };
  assert.equal(marketSeason(ny, kst(2026, 12, 31)), true);
  assert.equal(marketSeason(ny, kst(2027, 1, 4)), true);
  assert.equal(marketSeason(ny, kst(2027, 1, 5)), false);
  assert.equal(marketSeason(ny, kst(2026, 11, 19)), false);
});

test('open from sunset to ten at night on the game clock: under a quarter of its day', () => {
  let open = 0, n = 0;
  for (let ms = Date.UTC(2026, 11, 20); ms < Date.UTC(2026, 11, 20, 3); ms += 30e3, n++) {
    const h = gameHour(ms);
    assert.equal(marketOpenHour(ms), h >= OPEN_FROM && h < OPEN_UNTIL);
    if (marketOpenHour(ms)) open++;
  }
  assert.ok(open / n > 0.15 && open / n < 0.3, `open ${(100 * open / n).toFixed(0)}% of the time`);
});

test('on the square, clear of the statues, the subway exits, the lion dance and each other', async () => {
  const [ox, oz] = region.districts.find((d) => d.id === 'gyeongbokgung').offset;
  const local = ([x, z]) => [x - ox, z - oz];
  const map = await loadRegionMap(region, async (f) => read(f));
  const exits = region.subway.stations.flatMap((s) => s.exits);
  const col = new CollisionMap([...map.buildings, ...(map.blockers || []), ...exits.map((e) => footprintOf(e))]);
  const onSquare = ([x, z]) => Math.abs(x) <= 33 && z >= 27 && z <= 125;
  // The lion dance ring and the tightrope (main.js makePalaceShow), in the district's metres.
  const shows = [[8, 42, 9], [-18, 46, 9]];
  const clear = (p, r, what) => {
    assert.ok(onSquare(local(p)), `${what} at ${local(p).map((v) => v.toFixed(1))} is on the square`);
    assert.ok(!col.blocked(p[0], p[1], r), `${what}: something stands there`);
    for (const [sx, sz, sr] of shows) assert.ok(Math.hypot(local(p)[0] - sx, local(p)[1] - sz) > sr + r, `${what} is in a show`);
  };
  for (const [x, z, ry] of gw.booths) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    for (let a = -BOOTH.w / 2; a <= BOOTH.w / 2; a += 0.5) for (let b = -BOOTH.d / 2; b <= BOOTH_BUY_Z + 0.6; b += 0.5) clear(at(a, b), 0.3, `booth at ${local([x, z])}`);
    // facing the lane down the middle
    assert.ok(Math.sign(Math.sin(ry)) === -Math.sign(local([x, z])[0]));
  }
  const C = gw.carousel;
  for (let a = 0; a < 16; a++) clear([C.at[0] + Math.sin(a) * C.r * 0.95, C.at[1] + Math.cos(a) * C.r * 0.95], 0.4, 'the carousel');
  clear(C.at, C.r, 'the carousel');
  clear(gw.tree.at, gw.tree.h * 0.3, 'the tree');
  for (const [x, z] of gw.arches) for (const s of [-5, 5]) clear([x + s, z], 0.3, 'an arch post');
  // Room to walk round them all: nothing within 3 m of another.
  const things = [...gw.booths.map(([x, z]) => [x, z, BOOTH.w / 2 + 0.4]), [...C.at, C.r], [...gw.tree.at, gw.tree.h * 0.3]];
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const [a, b] = [things[i], things[j]];
    if (i < gw.booths.length && j < gw.booths.length) continue; // (booths stand in rows, side by side)
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > a[2] + b[2] + 3, `${i} and ${j} are too close`);
  }
});

test('Jamsil: on the World Park lawn east of the tower, clear of Modu Sky\'s door, out over New Year', async () => {
  const jm = MARKET_SITES.find((s) => s.id === 'jamsil');
  assert.equal(marketSeason(jm, kst(2026, 11, 19)), false);
  assert.equal(marketSeason(jm, kst(2026, 11, 20)), true);
  assert.equal(marketSeason(jm, kst(2027, 1, 4)), true);
  assert.equal(marketSeason(jm, kst(2027, 1, 5)), false);
  const d = region.districts.find((q) => q.id === 'songpa');
  const lawn = read(d.map).areas.find((a) => a.id === 'world-park').p.map(([x, z]) => [x + d.offset[0], z + d.offset[1]]);
  const map = await loadRegionMap(region, async (f) => read(f));
  const exits = region.subway.stations.flatMap((s) => s.exits);
  const col = new CollisionMap([...map.buildings, ...(map.blockers || []), ...exits.map((e) => footprintOf(e))]);
  const door = read('stores.json').stores.find((s) => s.id === 'modu-sky')?.at;
  assert.ok(door, 'Modu Sky\'s door');
  const clear = (p, r, what) => {
    assert.ok(inPolygon(p[0], p[1], lawn), `${what} at ${p.map((v) => v.toFixed(1))} is on the lawn`);
    assert.ok(!col.blocked(p[0], p[1], r), `${what}: something stands there`);
    assert.ok(Math.hypot(p[0] - door[0], p[1] - door[1]) > 8, `${what} is in front of Modu Sky's door`);
  };
  const mid = jm.at;
  for (const [x, z, ry] of jm.booths) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    for (let a = -BOOTH.w / 2; a <= BOOTH.w / 2; a += 0.5) for (let b = -BOOTH.d / 2; b <= BOOTH_BUY_Z + 0.4; b += 0.5) clear(at(a, b), 0.2, 'a booth');
  }
  const C = jm.carousel;
  for (let a = 0; a < 16; a++) clear([C.at[0] + Math.sin(a) * (C.r + 0.6), C.at[1] + Math.cos(a) * (C.r + 0.6)], 0.2, 'round the carousel');
  for (let a = 0; a < 12; a++) clear([jm.tree.at[0] + Math.sin(a) * jm.tree.h * 0.3, jm.tree.at[1] + Math.cos(a) * jm.tree.h * 0.3], 0.2, 'the tree');
  assert.ok(Math.hypot(mid[0] - C.at[0], mid[1] - C.at[1]) < 10);
  assert.equal(jm.booths.length, 8);
});

test('every booth sells one thing to eat or drink, named in four languages', () => {
  const stalls = XMAS_STORE.market.stalls;
  assert.ok(stalls.length >= Math.max(...MARKET_SITES.map((m) => m.booths.length)));
  for (const st of stalls) {
    const ps = XMAS_STORE.products.filter((p) => p.stall === st.id);
    assert.equal(ps.length, 1, st.id);
    const p = ps[0];
    assert.ok(['food', 'coffee'].includes(goodsKind(p)), `${p.id}: ${goodsKind(p)}`);
    assert.ok(usable(p), p.id);
    assert.ok(p.noGift, p.id);
    assert.ok(p.price >= 2000 && p.price <= 6000, p.id);
    for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(p.name[l] && p.desc[l] && st.name[l], `${p.id} ${l}`);
  }
  assert.equal(new Set(XMAS_STORE.products.map((p) => p.id)).size, XMAS_STORE.products.length);
  assert.ok(!XMAS_STORE.products.some((p) => /wine|beer|soju|맥주|와인/i.test(p.name.en + p.name.ko) && !/alcohol-free|무알콜/i.test(p.name.en + p.name.ko)), 'no alcohol');
});
