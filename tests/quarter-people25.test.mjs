// People at 25% of real (?people=25, Yozi 2026-12-26: to compare with 40%):
// Modu Land's island and Cheonggyecheon hold for them too, by the same tests.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '?people=25' };
globalThis.sessionStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { PEOPLE_Q, BUILT } = await import('../src/core/world-scale.js');

test('this file is at 25%', () => { assert.ok(Math.abs(PEOPLE_Q * 0.7 - 0.25) < 1e-9); assert.equal(BUILT, '-25'); });

await import('./quarter-lake.test.mjs');
await import('./quarter-stream.test.mjs');
