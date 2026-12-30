// People at 25% of real (?people=25, to compare with the 40% they are):
// Modu Land's island and Cheonggyecheon hold for them too, by the same tests.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { hostname: 'localhost', search: '?scale=now&people=25' };
const { PEOPLE_Q, BUILT } = await import('../src/core/world-scale.js');

test('this file is at 25%', () => { assert.ok(Math.abs(PEOPLE_Q * 0.7 - 0.25) < 1e-9); assert.equal(BUILT, '-25'); });

await import('./quarter-lake.test.mjs');
await import('./quarter-stream.test.mjs');
