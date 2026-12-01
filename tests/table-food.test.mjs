// Food set out on a table at home for visiting friends (core/table-food.js,
// game/home-visits.js 'hv:eat').
import test from 'node:test';
import assert from 'node:assert/strict';
import { Bag } from '../src/core/bag.js';
import { TableFood, TABLE_MAX } from '../src/core/table-food.js';
import { tableEatMsg, parseVisitMsg } from '../src/game/home-visits.js';
import { STRINGS } from '../src/i18n/strings.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('setting the table only moves things: out of the bag or hand, and back; nothing is made', () => {
  const storage = mem(), bag = new Bag(storage);
  bag.add({ kind: 'coffee', sips: 3, name: 'Latte' }); bag.add({ kind: 'umbrella' });
  const table = new TableFood(storage);
  assert.equal(table.putFromBag('table#0', bag, 1), 'kind', 'an umbrella stays in the bag');
  assert.equal(table.putFromBag('table#0', bag, 0), null);
  assert.equal(bag.list().length, 1);
  assert.deepEqual(table.on('table#0'), [{ kind: 'coffee', sips: 3, name: 'Latte' }]);
  let held = { kind: 'food', sips: 2, name: 'Tteokbokki' };
  const hand = { get held() { return held; }, setHeld: (h) => { held = h; } };
  assert.equal(table.putFromHand('table#0', hand), null);
  assert.equal(held, null);
  assert.deepEqual(new TableFood(storage).on('table#0').map((e) => e.name), ['Latte', 'Tteokbokki'], 'kept in the save');
  assert.equal(table.take('table#0', bag, 0), null);
  assert.deepEqual(bag.list().map((e) => e.kind).sort(), ['coffee', 'umbrella']);
  assert.equal(table.take('table#0', bag, 5), 'none');
});

test('a table holds four things, and a full one says so', () => {
  const storage = mem(), bag = new Bag(storage), table = new TableFood(storage);
  for (let i = 0; i < TABLE_MAX + 1; i++) bag.add({ kind: 'coffee', sips: 1, name: 'A' + i });
  for (let i = 0; i < TABLE_MAX; i++) assert.equal(table.putFromBag('desk#0', bag, 0), null);
  assert.equal(table.putFromBag('desk#0', bag, 0), 'full');
  assert.equal(bag.list().length, 1, 'the fifth stays in the bag');
  assert.equal(table.putFromBag('table#0', bag, 0), null, 'another table has room');
});

test('a visitor\'s bite comes off the host\'s food, and nothing is handed over', () => {
  const storage = mem(), bag = new Bag(storage), table = new TableFood(storage);
  bag.add({ kind: 'food', sips: 2, name: 'Gimbap' });
  table.putFromBag('table#0', bag, 0);
  assert.deepEqual(table.bite('table#0', 0), { kind: 'food', sips: 2, name: 'Gimbap' });
  assert.equal(table.on('table#0')[0].sips, 1);
  assert.ok(table.bite('table#0', 0));
  assert.deepEqual(table.on('table#0'), [], 'the last bite clears the plate');
  assert.equal(table.bite('table#0', 0), null, 'nothing there: nothing eaten');
  assert.equal(bag.list().length, 0);
});

test('a table put away: its food moves to another table, or waits for one', () => {
  const storage = mem(), bag = new Bag(storage), table = new TableFood(storage);
  bag.add({ kind: 'glass', sips: 1, name: 'Ade' });
  table.putFromBag('table#1', bag, 0);
  assert.equal(table.settle([]), false);
  assert.equal(table.empty, false, 'still mine with no table in the room');
  assert.equal(table.settle(['desk#0']), true);
  assert.deepEqual(table.on('desk#0').map((e) => e.name), ['Ade']);
});

test('a broken or stuffed save is cleaned', () => {
  const storage = mem();
  storage.setItem('mk.table', JSON.stringify([{ t: 'table#0', e: { kind: 'umbrella' } }, { t: 5, e: { kind: 'coffee', sips: 1, name: 'x' } }, ...Array.from({ length: 9 }, () => ({ t: 'table#0', e: { kind: 'coffee', sips: 1, name: 'x' } }))]));
  assert.equal(new TableFood(storage).on('table#0').length, TABLE_MAX);
  storage.setItem('mk.table', '{oops');
  assert.equal(new TableFood(storage).empty, true);
});

test('the message a visitor sends to eat: which table, which thing; junk is dropped', () => {
  assert.deepEqual(parseVisitMsg(tableEatMsg({ id: 'table', x: 1.234, z: -2 }, 1, 'Gimbap')), { eat: ['table', 1.23, -2, 1, 'Gimbap'] });
  for (const bad of ['hv:eat:["table",1,2,9,"x"]', 'hv:eat:["table","a",2,0,"x"]', 'hv:eat:[1,1,2,0,"x"]', 'hv:eat:["table",1,2,0]', 'hv:eat:{}', 'hv:eat:["table",1,2,-1,"x"]']) assert.equal(parseVisitMsg(bad), null, bad);
});

test('the table\'s words are in every language', () => {
  for (const [lang, s] of Object.entries(STRINGS)) for (const k of ['use', 'eatHere', 'title', 'count', 'on', 'put', 'empty', 'emptyGuest', 'guestHint', 'eat', 'full', 'cant', 'ate', 'guestAte']) assert.ok(s['table.' + k], `${lang} table.${k}`);
});
