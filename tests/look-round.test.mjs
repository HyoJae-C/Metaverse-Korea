import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { createLookRound } from '../src/game/look-round.js';

test('looking round: every direction twice, two pixels wide, and the picture is left as it was', () => {
  const view = [], yaws = [];
  let cut = false, t = 0;
  const renderer = {
    shadowMap: { autoUpdate: true }, domElement: { width: 1001, height: 563 }, getPixelRatio: () => 1.25,
    setViewport: (...a) => { view.splice(0, 4, ...a); }, setScissor() {}, setScissorTest: (on) => { cut = on; },
    render: (_, eye) => { assert.ok(cut); assert.equal(Math.round(view[2] * 1.25), 2); assert.equal(renderer.shadowMap.autoUpdate, false); yaws.push(eye.rotation.y); },
  };
  const look = createLookRound({ renderer, scene: {}, now: () => t });
  for (; t < 60000; t += 16) look(new PerspectiveCamera());
  assert.equal(yaws.length, 24); assert.equal(new Set(yaws).size, 12);
  assert.deepEqual(view.map((v) => Math.round(v * 1.25)), [0, 0, 1001, 563]);
  assert.equal(cut, false); assert.equal(renderer.shadowMap.autoUpdate, true);
});
