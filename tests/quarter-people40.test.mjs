// People at 40% of real (?people=40, to compare with the 25% they are):
// Modu Land's island and Cheonggyecheon hold for them too, by the same tests.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { hostname: 'localhost', search: '?scale=now&people=40' };
const { PEOPLE_Q, BUILT } = await import('../src/core/world-scale.js');

test('this file is at 40%', () => { assert.equal(PEOPLE_Q, 0.57); assert.equal(BUILT, ''); });

await import('./quarter-lake.test.mjs');
await import('./quarter-stream.test.mjs');
