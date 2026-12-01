import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBukhanAmbience, AMBIENCE } from '../src/game/bukhansan-ambience.js';

// Bukhansan's wood by ear and in the air (Yozi 2026-11-29): leaves now and then,
// a rustle underfoot on the earth paths, birds by day, an owl at night.

// A stand-in for Web Audio that counts what is played.
function fakeAudio() {
  const played = { osc: 0, noise: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (extra = {}) => ({ connect(n) { return n; }, gain: param(), frequency: param(), Q: param(), pan: param(), ...extra });
  const c = {
    currentTime: 0, sampleRate: 8000, destination: node(),
    createGain: () => node(), createStereoPanner: () => node(), createBiquadFilter: () => node(),
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createOscillator: () => node({ start() { played.osc++; }, stop() {} }),
    createBufferSource: () => node({ start() { played.noise++; } }),
  };
  return { sfx: () => ({ on: true, _ctx: () => c }), played };
}

const run = (amb, seconds, p, opts, move = 0) => { for (let t = 0; t < seconds; t += 0.1) { p.x += move * 0.1; amb.update(p, 0.1, opts); } };

test('leaves come down now and then round you in the wood, and lie, and go', () => {
  const group = new THREE.Group(), amb = createBukhanAmbience({ group, ground: () => 10 });
  const p = { x: 0, y: 10, z: 0 };
  let most = 0;
  for (let t = 0; t < 60; t += 0.1) { amb.update(p, 0.1, { wood: 1 }); most = Math.max(most, amb.falling); }
  assert.ok(most >= AMBIENCE.perGust[0] && most <= AMBIENCE.leaves, `${most} leaves at most`);
  assert.equal(amb.mesh.count, amb.falling);
  for (let i = 0; i < amb.mesh.count; i++) { const m = new THREE.Matrix4(); amb.mesh.getMatrixAt(i, m); const v = new THREE.Vector3().setFromMatrixPosition(m); assert.ok(Math.hypot(v.x, v.z) < AMBIENCE.around + 15 && v.y >= 10, 'near you, not under the ground'); }
  // out of the wood (at the top, or off the mountain): no new ones, and the last ones go
  run(amb, 30, p, { wood: 0 });
  assert.equal(amb.falling, 0);
});

test('no leaves fall in the snow', () => {
  const amb = createBukhanAmbience({ group: new THREE.Group(), snow: () => 1 });
  let most = 0;
  for (let t = 0; t < 60; t += 0.1) { amb.update({ x: 0, y: 0, z: 0 }, 0.1, { wood: 1 }); most = Math.max(most, amb.falling); }
  assert.equal(most, 0);
});

test('birds by day, an owl at night, a rustle only walking an earth path; silent off the mountain or with sound off', () => {
  const day = fakeAudio(), a = createBukhanAmbience({ group: new THREE.Group(), sfx: day.sfx, daylight: () => 1 });
  run(a, 30, { x: 0, y: 0, z: 0 }, { wood: 1 });
  assert.ok(day.played.osc >= 3, `birds sang (${day.played.osc} notes)`);
  assert.equal(day.played.noise, 0, 'standing still: no rustle');
  run(a, 5, { x: 0, y: 0, z: 0 }, { wood: 1, onPath: true }, 1.4);
  assert.ok(day.played.noise > 10, `walking the path it rustles (${day.played.noise} crackles)`);
  const night = fakeAudio(), b = createBukhanAmbience({ group: new THREE.Group(), sfx: night.sfx, daylight: () => 0.1 });
  run(b, 60, { x: 0, y: 0, z: 0 }, { wood: 1 });
  assert.ok(night.played.osc >= 4 && night.played.osc % 4 === 0, `an owl hooted (${night.played.osc} oscillators: two hoots a call, each with its vibrato)`);
  const off = fakeAudio(), c = createBukhanAmbience({ group: new THREE.Group(), sfx: off.sfx });
  run(c, 30, { x: 0, y: 0, z: 0 }, { wood: 0, onPath: true }, 1.4);
  assert.deepEqual(off.played, { osc: 0, noise: 0 }, 'off the mountain: nothing');
  const mute = createBukhanAmbience({ group: new THREE.Group(), sfx: () => ({ on: false, _ctx: () => { throw new Error('no'); } }) });
  run(mute, 30, { x: 0, y: 0, z: 0 }, { wood: 1, onPath: true }, 1.4);
});
