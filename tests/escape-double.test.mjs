import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleTrack, ghostPose } from '../src/game/escape-double-ghost.js';

const KEYS = [{ t: 0, x: 0, z: 0, ry: 0 }, { t: 2, x: 0, z: 4 }, { t: 3, x: 0, z: 4, pose: 'reach', hand: 'left' }, { t: 5, x: 0, z: 4, load: 1 }, { t: 9, x: 4, z: 4 }];

test('a ghost is where the recording had it, at any time asked, in any order', () => {
  assert.equal(sampleTrack(KEYS, 1).z, 2);
  assert.equal(sampleTrack(KEYS, 99).x, 4);
  assert.equal(sampleTrack(KEYS, 1).z, 2, 'going back gives the same');
  assert.equal(sampleTrack(KEYS, -1).z, 0);
});

test('it walks between places, facing the way it goes, and acts where it stops', () => {
  assert.equal(sampleTrack(KEYS, 1).walk, 2);
  assert.ok(Math.abs(sampleTrack(KEYS, 7).ry - Math.PI / 2) < 1e-9);
  const r = sampleTrack(KEYS, 4);
  assert.deepEqual([r.pose, r.hand, r.walk], ['reach', 'left', 0]);
});

test('the hand used and a heavy bag show in the body', () => {
  assert.ok(ghostPose({ pose: 'reach', hand: 'left' }, 0).armL && !ghostPose({ pose: 'reach', hand: 'left' }, 0).armR);
  assert.ok(ghostPose({ pose: 'reach', hand: 'right' }, 0).armR);
  assert.ok(ghostPose({ load: 1, walk: 1 }, 0).spine[2] > 0 && ghostPose({ load: -1, walk: 1 }, 0).spine[2] < 0);
  assert.deepEqual(ghostPose({ walk: 1 }, 0), {});
});

const R = await import('../src/core/escape-double-rules.js');
const { DOUBLE_LAYOUT, PLACES, VIEWS, GUEST_AT, HIDE_PROPS } = await import('../src/core/escape-double.js');
const { twoTracks, towelsAt, tripsTrack, guestAt, TOWEL_END } = await import('../src/game/escape-double-tracks.js');
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('every game has one answer to each step, and what is played back shows it', () => {
  const rnd = seeded(20270101), spots = new Set(), hides = new Set(), thieves = new Set();
  for (let n = 0; n < 300; n++) {
    const p = R.makePuzzle(rnd);
    spots.add(p.spot); hides.add(p.hide); thieves.add(p.thief);
    for (const k of R.PIECES) assert.ok(p.was[k] > 0 && p.was[k] < R.SLOTS[k] && PLACES[k][p.was[k]], k);
    // the towel the card ends in, as the recording leaves it
    const end = towelsAt({ card: p.card, swaps: p.swaps }, TOWEL_END);
    assert.equal(end.towels[end.card].at, p.ans[2]);
    // the two of me part at one act only, and it is a hand
    const [a, b] = twoTracks(p.acts, p.slip), differ = [];
    for (let i = 0; i < R.ACT_KINDS.length; i++) if ([1, 2, 3].some((d) => sampleTrack(a, i * R.ACT_S + d).hand !== sampleTrack(b, i * R.ACT_S + d).hand)) differ.push(i);
    assert.deepEqual(differ, [p.slip]);
    assert.ok(tripsTrack(p.tour, p.hide).length > 8);
    // the eight guests: one of them has both habits
    assert.deepEqual(p.guests.flatMap((g, i) => (g.left && g.neck ? [i] : [])), [p.thief]);
    assert.equal(p.guests.filter((g) => g.left).length, 3);
    assert.equal(p.guests.filter((g) => g.neck).length, 3);
  }
  assert.deepEqual([spots.size, hides.size, thieves.size], [3, 4, 8]);
});

test('each guest shows within twelve seconds what they do', () => {
  for (const g of [{ left: true, neck: true }, { left: false, neck: true }, { left: true, neck: false }, { left: false, neck: false }]) for (let i = 0; i < 8; i++) {
    const seen = new Set();
    for (let t = 0; t < 12; t += 0.1) { const q = guestAt(g, i, t); if (q.pose) seen.add(q.pose === 'drink' ? 'drink ' + q.hand : q.pose); }
    assert.ok(seen.has(g.left ? 'drink left' : 'drink right') && !seen.has(g.left ? 'drink right' : 'drink left'), `guest ${i}`);
    assert.equal(seen.has('crack'), g.neck, `guest ${i}`);
  }
});

test('the clues do not tell a step before it is open', () => {
  const p = R.makePuzzle(seeded(7)), c = (done, extra = {}) => R.cluesFor(p, done, 0, 1, { extra });
  for (const k of ['spot', 'was', 'towels', 'view', 'acts', 'hide', 'guests']) assert.equal(c(0)[k], undefined, k);
  assert.equal(c(0, { curtain: true, light: false }).spot, p.spot);
  for (let d = 0; d < 256; d++) assert.equal(c(d).thief, undefined);
});

test('the guard believes me only in his light, in the dark, from next door', () => {
  const p = R.makePuzzle(seeded(3)), at = (x, z) => Array.from({ length: R.REC.n }, () => [x, z]), hide = (extra, room = 'other') => R.act(p, { done: 63, extra }, 'hide', { room });
  assert.equal(hide({}).seen, 'nobody');
  assert.equal(hide({ rec: at(-6, 3), curtain: true, light: false }).seen, 'empty');
  assert.equal(hide({ rec: at(-2.5, 1) }).seen, 'bright');
  assert.equal(hide({ rec: at(-2.5, 1), curtain: true, light: false }).set_done, 64);
  assert.equal(hide({ rec: at(-2.5, 1), curtain: true, light: false }, 'mine').status, 'stage');
});

test('everything of the room is in its layout', () => {
  const ids = DOUBLE_LAYOUT.props.map((q) => q.id);
  for (const id of [...R.SPOTS, ...R.PIECES, ...HIDE_PROPS, 'curtain', 'switch', 'towels', 'waydoor', 'waydoor2', 'photos', 'mydoor']) assert.ok(ids.includes(id), id);
  assert.equal(GUEST_AT.length, R.GUESTS); assert.equal(VIEWS.length, R.VIEWS);
});
