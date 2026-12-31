import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleTrack, ghostPose } from '../src/game/escape-double-ghost.js';

const KEYS = [{ t: 0, x: 0, z: 0, ry: 0 }, { t: 2, x: 0, z: 4 }, { t: 3, x: 0, z: 4, pose: 'reach', hand: 'left' }, { t: 5, x: 0, z: 4, load: 1 }, { t: 9, x: 4, z: 4 }];

test('a ghost is where the recording had it, at any time asked, in any order', () => {
  assert.equal(sampleTrack(KEYS, 1).z, 2);
  assert.equal(sampleTrack(KEYS, 99).x, 4);
  assert.equal(sampleTrack(KEYS, 1).z, 2, 'going back gives the same');
  assert.equal(sampleTrack(KEYS, -1).z, 0);
});

test('it walks between places, facing the way it goes, and acts where it stops', () => {
  assert.equal(sampleTrack(KEYS, 1).walk, 2);
  assert.ok(Math.abs(sampleTrack(KEYS, 7).ry - Math.PI / 2) < 1e-9);
  const r = sampleTrack(KEYS, 4);
  assert.deepEqual([r.pose, r.hand, r.walk], ['reach', 'left', 0]);
});

test('the hand used and a heavy bag show in the body', () => {
  assert.ok(ghostPose({ pose: 'reach', hand: 'left' }, 0).armL && !ghostPose({ pose: 'reach', hand: 'left' }, 0).armR);
  assert.ok(ghostPose({ pose: 'reach', hand: 'right' }, 0).armR);
  assert.ok(ghostPose({ load: 1, walk: 1 }, 0).spine[2] > 0 && ghostPose({ load: -1, walk: 1 }, 0).spine[2] < 0);
  assert.deepEqual(ghostPose({ walk: 1 }, 0), {});
});
