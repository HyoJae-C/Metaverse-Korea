import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildBukhanAround } from '../src/game/bukhansan-around.js';

// The land round Bukhansan lets go of its corners once they are on the graphics card;
// a tap's ray through it must not read them (it threw "reading '0'" sitting on a bench: Yozi 2026-11-29).
test('a ray through the land round the mountain after it is uploaded does not throw', () => {
  const data = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/bukhansan-around.json', import.meta.url), 'utf8'));
  const land = buildBukhanAround(data, { lowSpec: true });
  const ground = land.group.getObjectByName('bukhansan-around-ground');
  for (const a of Object.values(ground.geometry.attributes)) { a.onUploadCallback(); assert.equal(a.array, null); }
  land.group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(data.path[0][0], 300, data.path[0][1]), new THREE.Vector3(0, -1, 0));
  assert.doesNotThrow(() => ray.intersectObject(land.group, true));
});
