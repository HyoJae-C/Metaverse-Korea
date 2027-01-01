import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { wheelTurn, rollWheels, MAX_TURN } from '../src/core/bike-wheel.js';
import { makeRide } from '../src/core/rides.js';
import { makeTandem } from '../src/core/bikes.js';

const meshes = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) n++; }); return n; };

test('a bike is few draw calls, wheels apart so that they can turn', () => {
  for (const [tier, most] of [[0, 3], [1, 3], [2, 4]]) { // (2: its tail light)
    const b = makeRide({ type: 'bike', tier, color: '#3fb59a', pattern: null });
    assert.equal(b.userData.wheels.length, 2);
    assert.ok(meshes(b) <= most, `tier ${tier}: ${meshes(b)}`);
  }
  assert.equal(meshes(makeTandem()), 3);
  assert.equal(makeTandem('#e0604d', true).userData.wheels, undefined);
});

test('wheels roll with the way you go, never so fast that they seem to turn back', () => {
  const b = makeRide({ type: 'bike', tier: 0, color: '#3fb59a', pattern: null }), root = new THREE.Group(), w = b.userData.wheels[0];
  root.rotation.y = 0.7;
  const go = (d) => { root.position.x += Math.sin(0.7) * d; root.position.z += Math.cos(0.7) * d; rollWheels(b, root, 1 / 30); return w.rotation.x; };
  go(0);
  const a = go(0.1); assert.ok(a > 0);
  assert.ok(go(-0.05) < a);
  const s = w.rotation.x; go(0); assert.equal(w.rotation.x, s);
  go(50); assert.equal(w.rotation.x, s); // (put down somewhere else)
  const gap = (Math.PI * 2) / 5;
  for (const fps of [20, 30, 60]) assert.ok(wheelTurn(8.33 / fps, 1 / fps) < gap / 2);
  assert.ok(wheelTurn(25 / 3.6, 1) <= MAX_TURN / 30);
  assert.ok(wheelTurn(20 / 3.6 / 60, 1 / 60) < wheelTurn(25 / 3.6 / 60, 1 / 60));
});
