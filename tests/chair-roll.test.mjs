// Gaming chairs on wheels (game/chair-roll.js): sat in one at home, the stick
// rolls the chair with you in it, turning it to face where it goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createChairRoll, kickPose, turnToward, ROLL_SPEED, spotOf, parseSpot } from '../src/game/chair-roll.js';
import { furnitureSeats, furnitureCollider } from '../src/core/furniture.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('a gaming chair seat rolls; other chairs do not', () => {
  const [s] = furnitureSeats({ id: 'f-gaming-chair', x: 1, z: 2, ry: 0.5 });
  assert.ok(s.roll?.piece);
  assert.equal(furnitureSeats({ id: 'f-rocking', x: 0, z: 0, ry: 0 }).some((q) => q.roll), false);
});

test('turnToward goes the short way round', () => {
  near(turnToward(0, 1, 1), 1);
  near(turnToward(3, -3, 1), 3 + (2 * Math.PI - 6));
  near(turnToward(0, 1, 0.5), 0.5);
});

test('the feet push in turn: one forward while the other is back', () => {
  const p = kickPose(Math.PI / 2, 1);
  assert.ok(p.kneeL[0] > 0 && p.kneeR[0] < 0);
  for (const v of Object.values(kickPose(1, 0))) assert.ok(v.every((x) => x === 0));
});

function room({ guest = false, wall = null } = {}) {
  const mesh = new THREE.Group();
  const chair = { id: 'f-gaming-chair', x: 0, z: 0, ry: 0, mesh };
  const items = [chair];
  if (wall) items.push(wall);
  const [seat] = furnitureSeats(chair);
  const root = new THREE.Group();
  root.position.set(seat.x, 0.45, seat.z);
  let moves = null, rebuilt = 0;
  const me = { root, setMoves: (f) => { moves = f; } };
  const game = {
    home: { guest, items, built: { colliders: [] } }, interior: { room: { w: 8, d: 8 } }, seated: seat, me,
    moveRef: { yaw: 0 }, rebuild: () => { rebuilt++; },
  };
  for (const it of items) it.mesh ||= new THREE.Group();
  return { roll: createChairRoll(game), game, chair, seat, root, moves: () => moves, rebuilt: () => rebuilt };
}

test('the stick rolls the chair with me in it, and it turns to face the way', () => {
  const r = room();
  const sat = Math.hypot(r.seat.x, r.seat.z); // (me from the chair's middle, before rolling)
  assert.equal(r.roll.can(), true);
  // Stick right (camera yaw 0): +x.
  for (let i = 0; i < 60; i++) r.roll.tick(1 / 60, 1, 0);
  assert.ok(r.chair.x > ROLL_SPEED * 0.8, `rolled ${r.chair.x}`);
  near(r.chair.mesh.position.x, r.chair.x);
  near(r.chair.ry, Math.PI / 2, 0.05);
  near(r.root.rotation.y, r.chair.ry);
  // I stay on the seat: the same spot in the chair's frame as at the start.
  const dx = r.root.position.x - r.chair.x, dz = r.root.position.z - r.chair.z;
  near(Math.hypot(dx, dz), sat);
  assert.ok(r.moves(), 'kicking feet');
  const st = {}; r.roll.state(st); assert.equal(st.wc, spotOf(r.chair));
  assert.deepEqual(parseSpot(st.wc), { x: Math.round(r.chair.x * 100) / 100, z: Math.round(r.chair.z * 100) / 100, ry: Math.round(r.chair.ry * 100) / 100, up: false });
  r.roll.stop();
  assert.equal(r.rebuilt(), 1);
  assert.equal(r.moves(), null);
  r.game.seated = null;
  const up = {}; r.roll.state(up); assert.equal(up.wc, spotOf(r.chair) + ',up'); // (where it was left, for a moment)
});

test('walls and other furniture stop it; the room edge too', () => {
  const desk = { id: 'f-gaming-desk', x: 1.6, z: 0, ry: 0 };
  const r = room({ wall: desk });
  for (let i = 0; i < 240; i++) r.roll.tick(1 / 60, 1, 0);
  const box = furnitureCollider(desk).p.map(([x]) => x);
  assert.ok(r.chair.x < Math.min(...box), `stopped at ${r.chair.x}`);
  const far = room();
  for (let i = 0; i < 600; i++) far.roll.tick(1 / 60, 1, 0);
  assert.ok(far.chair.x <= 4 - 0.45 + 1e-9, `inside at ${far.chair.x}`);
});

test("a friend's home I'm visiting: it rolls too", () => {
  const r = room({ guest: true });
  assert.equal(r.roll.can(), true);
  for (let i = 0; i < 30; i++) r.roll.tick(1 / 60, 1, 0);
  assert.ok(r.chair.x > 0.5);
  r.roll.stop();
  assert.equal(r.rebuilt(), 1); // (decor.js doesn't save a guest's layout: the host's game does)
});

test("someone else rolling it: the chair goes exactly where they say, wherever they stand on my screen", () => {
  const r = room();
  r.game.seated = null;
  const root = new THREE.Group();
  root.position.set(r.chair.x + 0.9, 0, r.chair.z); // (still easing over from where they stood: Yozi 2026-12-01, drawn beside it)
  let moves = null;
  const q = { ch: { root, setMoves: (f) => { moves = f; } }, target: { sit: 1 } };
  for (let i = 0; i <= 60; i++) { q.target.wc = `${(i * ROLL_SPEED / 60).toFixed(2)},0,1.57`; r.roll.peer(q, 1 / 60); }
  assert.ok(r.chair.x > 1.5, `carried to ${r.chair.x}`);
  assert.ok(moves, 'their feet push');
  q.target = { sit: 0, wc: '2.5,0.3,1.2,up' }; // got up: the last place
  r.roll.peer(q, 1 / 60);
  assert.equal(moves, null);
  assert.deepEqual([r.chair.x, r.chair.z, r.chair.ry], [2.5, 0.3, 1.2]);
  assert.deepEqual([r.chair.mesh.position.x, r.chair.mesh.rotation.y], [2.5, 1.2]);
  assert.equal(r.rebuilt(), 1);
  assert.equal(parseSpot('1,2'), null); assert.equal(parseSpot(1), null); assert.equal(parseSpot('1e9,0,0'), null);
});
