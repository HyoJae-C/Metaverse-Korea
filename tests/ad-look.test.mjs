import test from 'node:test';
import assert from 'node:assert/strict';
import { adLookSpots, adLook, createAdLookHint } from '../src/game/ad-look.js';
import { createTowerLook, TOWER_LOOK } from '../src/game/tower-look.js';

test('ads up high get a look-up spot sized by their height; low ones none', () => {
  const s = adLookSpots([{ x: 1, z: 2, top: 30 }, { x: 0, z: 0, top: 5 }, { x: 0, z: 0, top: 8.7 }, null, { x: NaN, z: 0, top: 20 }]);
  assert.equal(s.length, 2);
  assert.equal(s[0].gain, 30 / 6.5);
  assert.equal(s[0].range, 70);
  assert.ok(s[1].range >= 16 && s[1].gain >= 1.2);
  assert.ok(s.every((q) => q.back));
  assert.ok(adLook(15).gain > adLook(9).gain);
});

test('by an ad, walking on puts the view back level; standing keeps it; towers keep it', () => {
  const ad = adLookSpots([{ x: 0, z: 0, top: 14 }]);
  const look = createTowerLook(() => null, () => null, () => ad);
  const cam = { pitch: TOWER_LOOK.minPitch };
  const p = { x: 2, z: 0 };
  for (let i = 0; i < 30; i++) look.tick(cam, p, 1 / 60);
  assert.equal(cam.pitch, TOWER_LOOK.minPitch); // standing: still looking up
  assert.equal(look.back, true);
  for (let i = 0; i < 60; i++) { p.x += 0.05; look.tick(cam, p, 1 / 60); }
  assert.equal(cam.pitch, 0.42); // walked ~3 m: back to the usual view
  const tower = createTowerLook(() => ({ x: 0, z: 0 }));
  const c2 = { pitch: TOWER_LOOK.minPitch }, q = { x: 5, z: 0 };
  for (let i = 0; i < 40; i++) { q.x += 0.05; tower.tick(c2, q, 1 / 60); }
  assert.equal(c2.pitch, TOWER_LOOK.minPitch); // the towers: unchanged
});

test('the hint shows once, after standing by an ad a moment', () => {
  const mem = {}, store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const said = [];
  const h = createAdLookHint({ toast: (m) => said.push(m), text: () => 'hi', store });
  assert.equal(h.tick(true, 1), false);
  assert.equal(h.tick(false, 1), false); // walked past
  h.tick(true, 1); h.tick(true, 1);
  assert.deepEqual(said, ['hi']);
  const again = createAdLookHint({ toast: (m) => said.push(m), text: () => 'hi', store });
  again.tick(true, 5);
  assert.equal(said.length, 1);
});
