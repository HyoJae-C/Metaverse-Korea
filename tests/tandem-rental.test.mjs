import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BASE_MIN, PER_MIN, leftOwed, loadRent, owed, rentCost, saveRent, RENT_KEY } from '../src/core/tandem-rental.js';

test('the meter: base fare covers the first minutes, then per started minute', () => {
  assert.equal(rentCost(0), BASE);
  assert.equal(rentCost(BASE_MIN * 60000), BASE);
  assert.equal(rentCost(BASE_MIN * 60000 + 1), BASE + PER_MIN);
  assert.equal(rentCost((BASE_MIN + 20) * 60000), BASE + 20 * PER_MIN);
  assert.equal(owed(5 * 60000), 0);
  assert.equal(owed((BASE_MIN + 2) * 60000), 2 * PER_MIN);
  assert.equal(BASE_MIN, 30); // generous on purpose (Yozi)
});

test('a rental left behind is settled up to when it was last seen riding', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  assert.equal(loadRent(storage), null);
  saveRent({ start: 1000, seen: 1000 + (BASE_MIN + 5) * 60000 }, storage);
  const r = loadRent(storage);
  assert.equal(leftOwed(r), 5 * PER_MIN);
  saveRent(null, storage);
  assert.equal(loadRent(storage), null);
  store.set(RENT_KEY, '{"start":5,"seen":1}'); // seen before start: broken, ignored
  assert.equal(loadRent(storage), null);
  assert.ok(!RENT_KEY.startsWith('mk.'), 'stays out of the cloud save');
});
