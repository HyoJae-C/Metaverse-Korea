// Jongmyo's code comes only on the way there (game/jongmyo-door.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJongmyoDoor } from '../src/game/jongmyo-door.js';

const tick = () => new Promise((r) => setTimeout(r, 0));
const setup = (fail = 0) => {
  const calls = [];
  const door = createJongmyoDoor({ at: [1000, 1000] }, async () => {
    calls.push('load');
    if (fail-- > 0) throw new Error('offline');
    return { createJongmyo: (_, far) => { calls.push('far:' + far); return { act: () => ({ key: 'jm' }), update: () => calls.push('update'), hideLabels() {} }; } };
  });
  return { calls, door };
};

test('nothing is downloaded far away, once near it is, and only once', async () => {
  const { calls, door } = setup();
  door.update({ x: 0, z: 0 }, 0.016); door.hideLabels();
  await tick();
  assert.deepEqual(calls, []);
  assert.equal(door.act({ x: 0, z: 0 }), null);
  for (let i = 0; i < 3; i++) door.update({ x: 1000, z: 1000 }, 0.016);
  await tick();
  assert.deepEqual(calls, ['load', 'far:true']); // (dropped inside by a taxi: still a visit)
  door.update({ x: 1000, z: 1000 }, 0.016);
  assert.equal(calls.at(-1), 'update');
  assert.equal(door.act({ x: 1000, z: 1000 }).key, 'jm');
});

test('starting beside it is not walking in, and a failed download is tried again', async () => {
  const { calls, door } = setup(1);
  door.update({ x: 1000, z: 1000 }, 0.016); await tick();
  door.update({ x: 1000, z: 1000 }, 0.016); await tick();
  assert.deepEqual(calls, ['load', 'load', 'far:false']);
});

test('no Jongmyo on this map: nothing happens', () => {
  const door = createJongmyoDoor({ at: null }, () => assert.fail('no download'));
  door.update({ x: 0, z: 0 }, 0.016);
});
