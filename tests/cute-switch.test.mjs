import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location ??= { hostname: 'localhost', search: '' };
// The cute buildings' switch (core/cute-switch.js): on for everyone; an operator can compare on one device.
const { cuteCode, cuteOn, toggleCute } = await import('../src/core/cute-switch.js');
const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const client = (data, error = null) => ({ rpc: async (name) => (name === 'am_operator' ? { data, error } : { error: 'no' }) });

test('chat code: /귀여운건물, /cute, nothing longer', () => {
  for (const c of ['귀여운건물', '귀여운 건물', ' Cute ']) assert.ok(cuteCode(c), c);
  for (const c of ['귀여운', 'cuter', '', null]) assert.ok(!cuteCode(c), String(c));
});
test('on for everyone, also where the device keeps nothing', () => {
  assert.equal(cuteOn(store()), true);
  assert.equal(cuteOn(null), true);
  assert.equal(cuteOn({ getItem() { throw new Error('blocked'); } }), true);
});
test('an operator turns it off and on again; the trial\'s "on" still holds', async () => {
  const s = store();
  s.setItem('mk.cute', '1');
  assert.equal(await toggleCute(client(true), s), false);
  assert.equal(cuteOn(s), false);
  assert.equal(await toggleCute(client(true), s), true);
  assert.equal(cuteOn(s), true);
});
test('nobody else can: a player, a guest, a failed check, no storage', async () => {
  const s = store();
  for (const c of [client(false), client(null), client(true, 'down'), null]) { assert.equal(await toggleCute(c, s), null); assert.equal(cuteOn(s), true); }
  assert.equal(await toggleCute(client(true), null), null);
});
