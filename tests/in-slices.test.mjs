import test from 'node:test';
import assert from 'node:assert/strict';
import { inSlices } from '../src/core/in-slices.js';

test('a long piece of work lets others run in between, and gives what it made', async () => {
  let ran = 0;
  const other = setInterval(() => { ran++; }, 1);
  const made = await inSlices((function* () {
    for (let i = 0; i < 10; i++) { const end = performance.now() + 2; while (performance.now() < end); yield; }
    return 'done';
  })(), 4);
  clearInterval(other);
  assert.equal(made, 'done');
  assert.ok(ran >= 2);
});
