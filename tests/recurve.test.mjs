// Olympic-style archery at Modu Archery Field (core/recurve.js): the flight,
// the scores, the wind, the field's archers and the set system; and the
// messages every screen flies the same arrow from (game/recurve-field.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fly, aimAt, sightPitch, score, label, sway, drawAfter, releaseKick, winds, drift, npcAim, shoot, rng,
  newMatch, matchShot, whoShoots, RANGE, RING, X_R, FACE_R, HOLD_EASY } from '../src/core/recurve.js';
import { laneX, LANES, TARGET_Z, BALE, FIELD } from '../src/core/recurve-site.js';

test('a full draw with the pin on the gold and no wind lands in the gold', () => {
  const r = fly(aimAt(0, 0));
  assert.ok(r.at, 'reaches the face');
  assert.ok(Math.hypot(r.at.x, r.at.y) < 0.002, `off by ${JSON.stringify(r.at)}`);
  assert.ok(r.t > 1.1 && r.t < 1.4, `a real arrow is in the air about 1.2 s at 70 m (${r.t})`);
  const peak = Math.max(...r.path.map((p) => p[1]));
  assert.ok(peak > 2.5 && peak < 4, `a real arc: up about 1.8 m over the eye (${peak})`);
  assert.ok(sightPitch() > 0.08 && sightPitch() < 0.12);
});

test('the pin held off the gold moves the arrow by about as much', () => {
  for (const [ax, ay] of [[0.2, 0], [0, -0.3], [-0.1, 0.15]]) {
    const r = fly(aimAt(ax, ay));
    assert.ok(Math.abs(r.at.x - ax) < 0.01 && Math.abs(r.at.y - ay) < 0.02, `${ax},${ay} → ${r.at.x},${r.at.y}`);
  }
});

test('wind pushes the arrow across, a few centimetres for every m/s', () => {
  const d1 = drift(1), d3 = drift(3), dm = drift(-2);
  assert.ok(d1 > 0.06 && d1 < 0.15, `1 m/s: ${d1}`);
  assert.ok(Math.abs(d3 - 3 * d1) < 0.03, 'about in proportion');
  assert.ok(dm < 0 && Math.abs(dm + 2 * d1) < 0.03, 'the other way too');
});

test('a draw that has crept forward drops the arrow low', () => {
  assert.equal(drawAfter(2), 1);
  assert.ok(drawAfter(14) < 1);
  const low = fly({ ...aimAt(0, 0), draw: drawAfter(14) });
  assert.ok(low.at.y < -0.12, `dropped ${low.at.y}`);
});

test('scores: ten rings 6.1 cm wide, X inside, a line touched scores the higher ring', () => {
  assert.deepEqual([score({ x: 0, y: 0 }).s, score({ x: 0, y: 0 }).x], [10, true]);
  assert.equal(score({ x: X_R + 0.005, y: 0 }).x, false);
  assert.equal(score({ x: X_R + 0.005, y: 0 }).s, 10);
  assert.equal(score({ x: RING + 0.001, y: 0 }).s, 10, 'touching the 10 line');
  assert.equal(score({ x: RING + 0.004, y: 0 }).s, 9);
  assert.equal(score({ x: 0, y: -(RING * 5 + 0.01) }).s, 5);
  assert.equal(score({ x: FACE_R - 0.01, y: 0 }).s, 1);
  assert.equal(score({ x: FACE_R + 0.01, y: 0 }).s, 0);
  assert.equal(score(null).s, 0);
  assert.deepEqual([label(score({ x: 0, y: 0 })), label(score({ x: 0.1, y: 0 })), label(score(null))], ['X', '9', 'M']);
});

test('the pin never stands still, and shakes more with a racing heart and tired arms', () => {
  const size = (held, bpm) => { let m = 0; for (let t = 0; t < 3; t += 0.02) { const s = sway(held + t, bpm); m = Math.max(m, Math.hypot(s.yaw, s.pitch) * RANGE); } return m; };
  const calm = size(0, 72);
  assert.ok(calm > 0.03 && calm < 0.12, `about one or two rings (${calm})`);
  assert.ok(size(0, 110) > calm * 1.3, 'a racing heart');
  assert.ok(size(HOLD_EASY + 4, 72) > calm * 2, 'tired arms');
  const k0 = Math.abs(releaseKick(0, () => 1).yaw), k1 = Math.abs(releaseKick(1, () => 1).yaw);
  assert.ok(k1 > k0 * 5, 'a jerky release kicks much more');
});

test('winds are the same for everyone with the seed, and within reason', () => {
  assert.deepEqual(winds(42, 20), winds(42, 20));
  assert.notDeepEqual(winds(42, 20), winds(43, 20));
  for (const w of winds(7, 200)) assert.ok(Math.abs(w) <= 4.3);
});

test("the field's archers: a club archer, a pro, an ace, each better than the last", () => {
  const avg = (lv) => { const r = rng(11), ws = winds(5, 40); let s = 0; for (let i = 0; i < 1500; i++) s += shoot(npcAim(lv, ws[i % 40], r)).sc.s; return s / 1500; };
  const club = avg('club'), pro = avg('pro'), ace = avg('ace');
  assert.ok(club > 6.3 && club < 8.2, `club ${club}`);
  assert.ok(pro > 8 && pro < 9.3, `pro ${pro}`);
  assert.ok(ace > 9 && ace < 9.8, `ace ${ace}`);
});

test('the set system: 2 points a set won, 1 each for a draw, first to 6, a shoot-off at 5-5', () => {
  const sc = (s) => ({ s, x: s === 10, r: (10 - s) * 0.05 });
  const m = newMatch();
  assert.equal(whoShoots(m), 0);
  const set = (a, b) => { for (let i = 0; i < 3; i++) { matchShot(m, m.turn, sc(m.turn === 0 ? a[i] : b[i])); matchShot(m, m.turn, sc(m.turn === 0 ? a[i] : b[i])); } };
  set([10, 9, 9], [9, 9, 9]); // 28 : 27
  assert.deepEqual(m.pts, [2, 0]);
  assert.equal(m.turn, 1, 'the one behind starts the next set');
  set([9, 9, 9], [9, 9, 9]);
  assert.deepEqual(m.pts, [3, 1]);
  set([8, 8, 8], [10, 10, 10]);
  assert.deepEqual(m.pts, [3, 3]);
  set([10, 10, 9], [9, 9, 9]);
  assert.deepEqual(m.pts, [5, 3]);
  set([7, 7, 7], [10, 10, 10]);
  assert.deepEqual(m.pts, [5, 5]);
  assert.ok(m.shootOff, 'a shoot-off');
  const first = m.turn;
  matchShot(m, first, { s: 9, x: false, r: 0.08 });
  matchShot(m, 1 - first, { s: 9, x: false, r: 0.07 });
  assert.equal(m.winner, 1 - first, 'nearer the middle wins');
  assert.equal(whoShoots(m), null);
  // A plain win: 6 points.
  const n = newMatch();
  for (let k = 0; k < 18; k++) matchShot(n, n.turn, sc(n.turn === 0 ? 10 : 8));
  assert.equal(n.winner, 0);
  assert.deepEqual(n.pts, [6, 0]);
});

test('the field: four lanes, the targets 17.5 m (70 m at 1/4) off, the gold at 1.3 m', () => {
  assert.equal(LANES, 4);
  assert.equal(TARGET_Z, -17.5);
  assert.ok(Math.abs(BALE.foot + (BALE.h / 2) * Math.cos(BALE.lean) - 1.3) < 1e-9);
  assert.ok(laneX(0) > FIELD.x0 && laneX(LANES - 1) < FIELD.x1);
});

test('messages: a shot is sent as the pin on the face, and flies the same everywhere', async () => {
  globalThis.document ??= undefined;
  const { rcvMsg, parseRcv, partner } = await import('../src/game/recurve-field.js');
  const a = { ax: 0.0123, ay: -0.2456, draw: 0.987, wind: -1.34 };
  const m = parseRcv(rcvMsg.shot(2, a));
  assert.equal(m.k, 's'); assert.equal(m.lane, 2);
  assert.equal(m.ax, 0.012); assert.equal(m.ay, -0.246); assert.equal(m.draw, 0.987); assert.equal(m.wind, -1.3);
  assert.deepEqual(shoot(m).at, shoot(parseRcv(rcvMsg.shot(2, a))).at);
  assert.deepEqual(parseRcv(rcvMsg.begin(1, 'npro', 99)), { k: 'b', lane: 1, mode: 'npro', seed: 99 });
  assert.equal(parseRcv('rcv:b:1:nboss:9'), null, 'unknown levels are not taken');
  assert.deepEqual(parseRcv(rcvMsg.invite('abc-1', 3)), { k: 'i', to: 'abc-1', lane: 3 });
  assert.deepEqual(parseRcv(rcvMsg.yes('abc-1', 5)), { k: 'y', to: 'abc-1', seed: 5 });
  assert.equal(parseRcv('rcv:s:9:1:2:3:4').lane, 3, 'lanes clamped');
  assert.equal(parseRcv('rcv:s:1:99999:0:1000:0').ax, 3, 'aims clamped');
  assert.equal(parseRcv('arch:b:1'), null);
  assert.deepEqual([partner(0), partner(1), partner(2), partner(3)], [1, 0, 3, 2]);
});
