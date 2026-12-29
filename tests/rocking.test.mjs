// Rocking chairs (game/rocking.js): the chair rolls on its rockers, and the
// person in it goes with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { rollOffset, swingOffset, createRocking } from '../src/game/rocking.js';
import { buildFurniture, furnitureSeats } from '../src/core/furniture.js';
import '../src/core/furniture-shop.js'; // (how the shops' pieces are drawn)

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('a rocking chair seat says it rocks; other chairs do not', () => {
  const [s] = furnitureSeats({ id: 'f-rocking', x: 1, z: 2, ry: 0.5 });
  assert.ok(s.rock && s.rock.r > 0 && s.rock.y > 0);
  assert.equal(furnitureSeats({ id: 'f-wood-bench', x: 0, z: 0, ry: 0 }).some((q) => q.rock), false);
});

test('rolling, not sliding: the rockers stay on the floor at every angle', () => {
  const r = 1.2, y = 1.22;
  for (const a of [-0.13, -0.05, 0, 0.07, 0.13]) {
    const [ty, tz] = rollOffset(a, r, y);
    // The rockers' centre, tipped about the floor point and moved: right
    // above the floor at its own height, moved along by the arc rolled.
    near(y * Math.cos(a) + ty, y);
    near(y * Math.sin(a) + tz, r * a);
  }
});

test('sitting in one: Rock tips the chair and the person together, standing up puts both back', () => {
  const mesh = new THREE.Group();
  new THREE.Scene().add(mesh);
  const piece = { id: 'f-rocking', x: 0, z: 0, ry: 0, mesh };
  const [seat] = furnitureSeats(piece);
  const root = new THREE.Group();
  root.position.set(seat.x, 0.45, seat.z);
  let rig = [0, 0, 0];
  const me = { root, setRock: (rx, y, z) => { rig = [rx, y, z]; } };
  let seated = seat, sent = 0;
  const rock = createRocking({ interior: { seats: [seat] }, get seated() { return seated; }, me, others: { players: new Map() }, t: (k) => k, resend: () => { sent++; } });
  assert.equal(rock.action().key, 'rock-on');
  rock.action().run();
  assert.equal(rock.action().key, 'rock-off');
  const st = {}; rock.state(st); assert.equal(st.rk, 1);
  let most = 0;
  for (let i = 0; i < 300; i++) { rock.tick(1 / 60); most = Math.max(most, Math.abs(mesh.rotation.x)); near(rig[0], mesh.rotation.x); }
  assert.ok(most > 0.08 && most < 0.2, `tips ${most}`);
  seated = null;
  rock.stop();
  assert.equal(mesh.rotation.x, 0); assert.equal(rig[0], 0); assert.equal(rig[1], 0);
  assert.ok(sent >= 2);
});

// Hammocks (Yozi 2026-12-02): lying in one, Swing rolls the cloth side to
// side from its hooks with you in it; the stand stays put.
test('a hammock seat swings; a bed does not', () => {
  const [s] = furnitureSeats({ id: 'f-hammock', x: 0, z: 0, ry: 0 });
  assert.ok(s.lie && s.swing && s.rock.swing > 0.5);
  assert.equal(furnitureSeats({ id: 'bed', x: 0, z: 0, ry: 0 }).some((q) => q.rock), false);
});

test('the hammock is built with its cloth in a group hung from the hooks', () => {
  const g = buildFurniture('f-hammock');
  const sw = g.userData.swing;
  assert.ok(sw && sw.parent === g && sw.children.length >= 9, 'cloth, ropes and pillow swing');
  assert.ok(g.children.length > 1, 'the stand stays');
  // The pillow is still where it was (0.68 m up) before it swings.
  g.updateMatrixWorld(true);
  const ys = sw.children.map((m) => m.getWorldPosition(new THREE.Vector3()).y);
  assert.ok(ys.some((y) => Math.abs(y - 0.68) < 1e-6));
});

test('swinging carries a point round the hooks: same distance at every angle', () => {
  for (const a of [-0.2, 0.1, 0.2]) {
    const [tx, ty] = swingOffset(a, 0.1, -0.4);
    near(Math.hypot(0.1 + tx, -0.4 + ty), Math.hypot(0.1, -0.4));
  }
});

test('lying in one: Swing swings the cloth and the person together; a friend sees it; getting up stops it', () => {
  const mesh = buildFurniture('f-hammock');
  new THREE.Scene().add(mesh);
  const piece = { id: 'f-hammock', x: 2, z: 1, ry: 0.4, mesh };
  mesh.position.set(2, 0, 1); mesh.rotation.y = 0.4;
  const [seat] = furnitureSeats(piece);
  const root = new THREE.Group();
  root.position.set(seat.x, 0.45, seat.z);
  let rig = [0, 0, 0, 0, 0];
  const me = { root, setRock: (...a) => { rig = a; } };
  let seated = seat;
  const rock = createRocking({ interior: { seats: [seat] }, get seated() { return seated; }, me, others: { players: new Map() }, t: (k) => k, resend: () => {} });
  assert.match(rock.action().label, /swing\.on/);
  rock.action().run();
  assert.match(rock.action().label, /swing\.off/);
  const st = {}; rock.state(st); assert.equal(st.rk, 1);
  let most = 0;
  for (let i = 0; i < 300; i++) { rock.tick(1 / 60); most = Math.max(most, Math.abs(mesh.userData.swing.rotation.z)); near(rig[3], mesh.userData.swing.rotation.z); }
  assert.ok(most > 0.12 && most < 0.25, `swings ${most}`);
  assert.equal(mesh.rotation.x, 0, 'the stand does not tip');
  seated = null;
  rock.stop();
  assert.equal(mesh.userData.swing.rotation.z, 0); assert.equal(rig[3], 0);

  // A friend in the same room sees someone else swing in it.
  const qroot = new THREE.Group(); qroot.position.set(seat.x, 0.45, seat.z);
  let qrig = [0, 0, 0, 0, 0];
  const q = { ch: { root: qroot, setRock: (...a) => { qrig = a; } }, target: { sit: 1, rk: 1 } };
  const players = new Map([['p', q]]);
  const view = createRocking({ interior: { seats: [seat] }, seated: null, me, others: { players }, t: (k) => k, resend: () => {} });
  let seen = 0;
  for (let i = 0; i < 200; i++) { view.peer(q, 1 / 60); view.tick(1 / 60); seen = Math.max(seen, Math.abs(mesh.userData.swing.rotation.z)); }
  assert.ok(seen > 0.12, `friend sees ${seen}`);
  near(qrig[3], mesh.userData.swing.rotation.z);
  q.target = { sit: 0 };
  view.peer(q, 1 / 60);
  assert.equal(mesh.userData.swing.rotation.z, 0);
});
