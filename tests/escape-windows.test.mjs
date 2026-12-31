// Every escape room, every button (tests/lib/escape-windows.mjs): in whatever
// order the steps are taken and whatever is still missing, no button is
// refused without a word, no open step is a dead end, and the hint's glow
// leads to what the step needs next. (The Secret Study has its own test of
// this in escape-study.test.mjs; The Cheshire Cat is a walked story, its
// buttons made by its scene, the Euljiro room is the frame's own, and
// Don't Look Away is a picture of its own with nothing to look into: played
// by tests/e2e/escape-mannequin.mjs.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { pressEverything } from './lib/escape-windows.mjs';
import { ROOMS } from './lib/escape-ways.mjs';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

for (const [id, open] of Object.entries(ROOMS)) {
  test(`${id}: no button is refused in silence, and the hint leads to the next move`, async () => {
    const r = await pressEverything({ ...await open(), rnd: seeded(20261223), games: 8 });
    assert.deepEqual(r.silent, [], 'refused without a word');
    assert.deepEqual(r.astray, [], 'the hint glows elsewhere');
    assert.deepEqual(r.stuck, [], 'an open step nothing moves on');
    assert.ok(r.states >= 60 && r.pressed >= 400, `${r.states} states, ${r.pressed} presses`);
  });
}
