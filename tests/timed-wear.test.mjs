import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { startTimed, dueTimed, daysLeft, loadTimed, saveTimed } from '../src/core/timed-wear.js';
import { ITEMS } from '../src/core/inventory.js';
import { TIMED_SECS } from '../src/data/wearables.js';
import { WINTER_TIMED } from '../src/core/furniture-winter.js';
import { sellable } from '../src/core/resale.js';
import { listable } from '../src/core/market.js';

const DAY = 24 * 3600 * 1000;
const ONESIES = ['outfit-onesie-bear', 'outfit-onesie-bunny', 'outfit-onesie-dino'];
const XMAS = { 'acc-santa-hat': 20000, 'acc-santa-beard': 15000, 'acc-rudolph-nose': 10000, 'acc-antlers': 20000, 'acc-santa-gloves': 15000, 'acc-rudolph-gloves': 15000, 'outfit-santa-suit': 50000, 'outfit-dress-santa': 50000, 'outfit-onesie-rudolph': 50000, 'outfit-onesie-snowman-red': 50000, 'outfit-onesie-snowman-green': 50000 };

test('animal onesies are limited-time (one number for all), cheaper than other clothes', () => {
  for (const id of ONESIES) {
    assert.equal(ITEMS[id].secs, TIMED_SECS, id);
    assert.equal(ITEMS[id].price, 50000, id);
  }
  for (const [id, price] of Object.entries(XMAS)) {
    assert.equal(ITEMS[id].secs, TIMED_SECS, id);
    assert.equal(ITEMS[id].price, price, id);
  }
  assert.ok(Object.entries(ITEMS).filter(([, it]) => it.secs).every(([id, it]) => ONESIES.includes(id) || XMAS[id] || /^(acc-(newsboy|flatcap)|outfit-trench|lp-carol)-/.test(id) || (it.xmas && (it.furniture || it.treeDeco)) || WINTER_TIMED.includes(id) || id === 'pet-rudolph' || id.startsWith('acc-hiband-')), 'only the ㅎㅇ headband (tests/level-rewards.test.mjs), the onesies, the autumn pop-up (tests/popup-a.test.mjs), the Christmas line, the Christmas home pop-up (tests/xmas-home.test.mjs), the carol records (tests/carols.test.mjs) and Santa\'s reindeer (tests/santa-hunt.test.mjs)');
});

test('a limited item is gone 7 days after buying; days left count down', () => {
  const t0 = Date.UTC(2026, 10, 20);
  let map = startTimed({}, 'outfit-onesie-bear', 7 * 24 * 3600, t0);
  assert.equal(daysLeft(map, 'outfit-onesie-bear', t0), 7);
  assert.equal(daysLeft(map, 'outfit-onesie-bear', t0 + 6.5 * DAY), 1);
  let r = dueTimed(map, ['outfit-onesie-bear', 'pants-denim'], ITEMS, t0 + 7 * DAY - 1);
  assert.deepEqual(r.gone, []);
  r = dueTimed(map, ['outfit-onesie-bear', 'pants-denim'], ITEMS, t0 + 7 * DAY);
  assert.deepEqual(r.gone, ['outfit-onesie-bear']);
  assert.deepEqual(r.map, {});
  // one owned with no record (lost save) gets its time from now, not forever
  r = dueTimed({}, ['outfit-onesie-dino'], ITEMS, t0);
  assert.deepEqual(r.gone, []);
  assert.equal(r.map['outfit-onesie-dino'], t0 + TIMED_SECS * 1000);
  // a record for one no longer owned is dropped
  assert.deepEqual(dueTimed(map, [], ITEMS, t0).map, {});
});

test('saved on the device; junk is ignored', () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  saveTimed({ a: 5 }, storage);
  assert.deepEqual(loadTimed(storage), { a: 5 });
  box.set('mk.timed', '{"a":"x","b":3}');
  assert.deepEqual(loadTimed(storage), { b: 3 });
  box.set('mk.timed', 'nope');
  assert.deepEqual(loadTimed(storage), {});
});

test('limited items can\'t be sold back or put on a Potato Market mat', () => {
  const receipts = { paid: () => 50000, get: () => ({}) };
  const owned = ['outfit-onesie-bear', 'outfit-knit-grey'];
  assert.deepEqual(sellable(owned, ITEMS, receipts).map((r) => r.id), ['outfit-knit-grey']);
  assert.deepEqual(listable(owned, ITEMS, receipts).map((r) => r.id), ['outfit-knit-grey']);
});

test('the server knows every limited item and its time (supabase/058, 059, 070, 102, 105)', () => {
  const rowsOf = (f) => {
    const sql = readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8');
    return Object.fromEntries([...sql.matchAll(/\('([a-z0-9-]+)', (\d+)\)/g)].map((m) => [m[1], Number(m[2])]));
  };
  const timed = Object.fromEntries(Object.entries(ITEMS).filter(([, it]) => it.secs).map(([id, it]) => [id, it.secs]));
  const rows = { ...rowsOf('058_timed_clothes.sql'), ...rowsOf('059_christmas_timed.sql'), ...rowsOf('070_autumn_popup_timed.sql'), ...rowsOf('102_christmas_clothes_timed.sql'), ...rowsOf('105_xmas_home_timed.sql'), ...rowsOf('106_carol_records_timed.sql'), ...rowsOf('151_snowman_onesie_timed.sql'), ...rowsOf('211_santa_hunt.sql'), ...rowsOf('167_level_prizes_1_60.sql'), ...rowsOf('260_winter_home_timed.sql') };
  assert.deepEqual(rows, timed);
});

test('a bag worn but not in the closet is found; owned ones and free looks are not', async () => {
  const { unownedWorn } = await import('../src/core/inventory.js');
  const look = { model: 'basic', back: 'tote-forest', head: 'towel' };
  assert.deepEqual(unownedWorn(look, ITEMS, () => false), ['acc-tote-forest']);
  assert.deepEqual(unownedWorn(look, ITEMS, (id) => id === 'acc-tote-forest'), []);
  assert.deepEqual(unownedWorn({ model: 'basic' }, ITEMS, () => false), []);
});
