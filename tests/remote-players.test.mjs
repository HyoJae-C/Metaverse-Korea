// Someone whose game is paused (a phone on its lock screen) is in the room
// but sends no position: they must not be drawn at the map's origin.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const el = () => ({ style: {}, className: '', textContent: '', remove() {}, append() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, replaceChildren() {}, querySelector() { return null; } });
globalThis.document ??= { createElement: el };
const { RemotePlayers } = await import('../src/core/players.js');

test('a player is hidden until their first position arrives', () => {
  const scene = new THREE.Scene();
  const others = new RemotePlayers(scene, el());
  others.join({ id: 'a', name: 'jihoon', look: {} });
  const p = others.players.get('a');
  assert.equal(p.ch.root.visible, false);
  assert.equal(p.tag.style.display, 'none');
  assert.deepEqual(others.list(), []);
  assert.equal(others.nearestFree(0, 0, 5), null);
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, 3, 6);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  others.update(0.016, cam, 800, 600);
  assert.equal(p.tag.style.display, 'none');

  others.state('a', { x: 40, z: -12, ry: 1, s: 0 });
  assert.equal(p.ch.root.visible, true);
  assert.equal(p.ch.root.position.x, 40);
  assert.deepEqual(others.list(), [{ x: 40, z: -12, name: 'jihoon' }]);
});

test('a blocked player stays hidden after their first position', () => {
  const others = new RemotePlayers(new THREE.Scene(), el());
  others.join({ id: 'b', name: 'x', look: {} });
  others.hide('b');
  others.state('b', { x: 1, z: 1, ry: 0, s: 0 });
  assert.equal(others.players.get('b').ch.root.visible, false);
});

// A taxi, map or warp jump (st.tp changes) puts them there at once: no slide
// across the map, which also took many frames on a slow device.
test('a jump puts the player at their new spot at once; walking still glides', () => {
  const others = new RemotePlayers(new THREE.Scene(), el());
  others.join({ id: 'c', name: 'mina', look: {} });
  const p = others.players.get('c');
  others.state('c', { x: 0, z: 0, ry: 0, s: 0 });
  others.state('c', { x: 2, z: 0, ry: 0, s: 0.5 }); // a step: drawn by update()
  assert.equal(p.ch.root.position.x, 0);
  others.state('c', { x: 25, z: 3, ry: 1, s: 0, tp: 1 }); // a jump
  assert.equal(p.ch.root.position.x, 25);
  assert.equal(p.ch.root.position.z, 3);
  assert.equal(p.ch.root.rotation.y, 1);
  others.state('c', { x: 26, z: 3, ry: 1, s: 0.5, tp: 1 }); // walking on from there
  assert.equal(p.ch.root.position.x, 25);
});

test('nearbyFree leaves seated people out unless asked (a board game invite reaches a friend on a chair)', () => {
  const at = (x, extra = {}) => ({ hidden: false, name: 'p' + x, target: { x, z: 0, ...extra }, ch: { root: { position: { x, z: 0 } } } });
  const fake = { players: new Map([['a', at(1)], ['b', at(2, { sit: 1 })], ['c', at(3, { bk: 1 })]]) };
  const near = RemotePlayers.prototype.nearbyFree;
  assert.deepEqual(near.call(fake, 0, 0, 12).map((p) => p.id), ['a']);
  assert.deepEqual(near.call(fake, 0, 0, 12, { seated: true }).map((p) => p.id), ['a', 'b']);
});

// Z.z.z: someone whose game went to the background says so once (st.zz);
// when their signal drops they stay asleep where they were, then go after
// SLEEP_KEEP_MS. Someone who just leaves (no zz) goes at once.
test('an asleep player is kept when their signal drops, woken when back, gone after a while', async (t) => {
  const { SLEEP_KEEP_MS } = await import('../src/core/players.js');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const others = new RemotePlayers(new THREE.Scene(), el());
  others.join({ id: 'a', name: 'mina', look: {} });
  others.state('a', { x: 3, z: 4, ry: 0, s: 0 });
  assert.equal(others.keepAsleep('a'), false); // awake: leaves as before
  others.state('a', { x: 3, z: 4, ry: 0, s: 0, zz: 1 });
  const p = others.players.get('a');
  assert.ok(p.zz);
  assert.equal(others.nearestFree(3, 4, 5), null); // no friend request / high five to a sleeper
  assert.equal(others.keepAsleep('a'), true);
  assert.equal(others.connected, 0);
  assert.deepEqual(others.list(), [{ x: 3, z: 4, name: 'mina' }]);
  others.join({ id: 'a', name: 'mina', look: {} }); // signal back, still in the background
  assert.equal(others.isGhost('a'), false);
  assert.equal(others.connected, 1);
  others.state('a', { x: 3, z: 4, ry: 0, s: 0 }); // moving again
  assert.equal(p.zz, null);
  others.state('a', { x: 3, z: 4, ry: 0, s: 0, zz: 1 });
  others.keepAsleep('a');
  t.mock.timers.tick(SLEEP_KEEP_MS - 1);
  assert.ok(others.players.has('a'));
  t.mock.timers.tick(1);
  assert.equal(others.players.has('a'), false);
});

test('a reloaded sleeper (same name, new id) replaces the one left asleep', () => {
  const others = new RemotePlayers(new THREE.Scene(), el());
  others.join({ id: 'old', name: 'jun', look: {} });
  others.state('old', { x: 0, z: 0, ry: 0, s: 0, zz: 1 });
  others.keepAsleep('old');
  others.join({ id: 'new', name: 'jun', look: {} });
  assert.equal(others.players.has('old'), false);
  assert.ok(others.players.has('new'));
});
