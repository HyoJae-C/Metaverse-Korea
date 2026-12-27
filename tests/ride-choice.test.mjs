import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideChoice } from '../src/game/ride-choice.js';

const store = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('the ride button gets on what was chosen in the bag, and remembers it', () => {
  const garage = { s: { use: 'basic' } }, storage = store(), owned = new Set(['car']);
  const make = () => createRideChoice({ garage, owns: (i) => owned.has(i), storage });
  const c = make();
  assert.equal(c.kind, 1); // (nothing chosen yet: the garage's)
  c.choose(4);
  assert.equal(make().kind, 4);
  owned.delete('car'); // (sold or given away)
  assert.equal(c.kind, 1);
});

test('a bike picked in a ride shop after the car is what the button gets on', () => {
  const garage = { s: { use: 'basic' } };
  const c = createRideChoice({ garage, owns: () => true, storage: store() });
  c.choose(4);
  garage.s.use = 'racer';
  assert.equal(c.kind, 1);
});
