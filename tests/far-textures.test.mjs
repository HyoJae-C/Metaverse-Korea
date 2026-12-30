import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { farFree, PER_FRAME, updateFarTextures } from '../src/core/far-textures.js';

test('a sweep is spread over frames, looks at every object once and then rests', () => {
  const scene = new THREE.Scene(), tex = farFree(new THREE.Texture());
  const N = PER_FRAME * 3;
  let looked = 0;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ map: tex }));
    m.getWorldPosition = (v) => { looked++; return v.set(0, 0, 0); };
    scene.add(m);
  }
  const each = [];
  for (let f = 0; f < 10; f++) { const was = looked; updateFarTextures(scene, 0, 0, 5000 + f * 16); each.push(looked - was); }
  assert.equal(looked, N);
  assert.ok(Math.max(...each) <= PER_FRAME);
  updateFarTextures(scene, 0, 0, 6001); // a second later: the next one starts
  assert.ok(looked > N);
});
