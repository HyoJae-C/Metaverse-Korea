import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Storefronts } from '../src/core/storefronts.js';

// A sign face let go far away (or while you're in a shop) must not stay in
// memory through the renderer's cached uniforms: the material is disposed
// with its map (Yozi 2026-12-04, long sessions on iPhone).
test('letting a sign face go disposes its texture and material', () => {
  const tex = new THREE.Texture();
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  let texGone = false, matGone = false;
  tex.addEventListener('dispose', () => { texGone = true; });
  mat.addEventListener('dispose', () => { matGone = true; });
  const it = { signMat: mat, store: { colors: { sign: '#336699' } } };
  Storefronts.prototype.showSign.call(Object.create(Storefronts.prototype), it, false);
  assert.equal(mat.map, null);
  assert.ok(texGone, 'texture disposed');
  assert.ok(matGone, 'material disposed');
  assert.equal('#' + mat.color.getHexString(), '#336699');
});
