import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAP, HALF, THINGS, FLOOR, EVERY, GET_READY, CRUISE, Sled, trailAt, trailDist, nextGo, laneOf } from '../src/core/husky-trail.js';
import { ROOM_ARCTIC, ARCTIC_LAYOUT } from '../src/core/arctic-site.js';

// A driver who looks a little ahead, steers for the clear side, and may drift the bends and howl.
function drive({ drift = true, howl = true, dodge = true, fps = 30, look = 9 } = {}) {
  const S = new Sled(0.9);
  let holding = 0;
  while (S.done == null && S.t < 300) {
    let off = 0;
    if (dodge) for (const o of THINGS) { const d = o.s - S.s; if (d > 0 && d < 16) { off = o.kind === 'bone' ? o.off : o.off > 0 ? o.off - 2.6 : o.off + 2.6; break; } }
    const p = trailAt(S.s + look * Math.max(0.5, S.v / CRUISE), off), want = Math.atan2(p.x - S.x, p.z - S.z), d = Math.atan2(Math.sin(want - S.ry), Math.cos(want - S.ry));
    const bend = Math.abs(trailAt(S.s + 8).bend);
    if (drift) holding = bend > 0.035 ? 1 : 0;
    S.tick(1 / fps, { steer: d * 3, drift: !!holding && (S.drift ? d * S.drift.side > -0.25 : Math.abs(d) > 0.12), howl });
  }
  return S;
}

test('one lap round the village, clear of where people walk', () => {
  assert.ok(LAP > 600 && LAP < 850, `${LAP}`);
  const { w, d } = ROOM_ARCTIC;
  for (let s = 0; s < LAP; s += 2) {
    const p = trailAt(s);
    assert.ok(Math.abs(p.x) > w / 2 + HALF + 1 || Math.abs(p.z) > d / 2 + HALF + 1, `${s}: ${p.x}, ${p.z}`);
    assert.ok(Math.abs(p.bend) < 0.14, `no hairpin at ${s}`);
  }
  assert.ok(trailDist(ARCTIC_LAYOUT.plane.x, ARCTIC_LAYOUT.plane.z) > 12);
});

test('drifting and howling win time; careless driving loses it; nobody beats the floor', () => {
  const ace = drive(), plain = drive({ drift: false, howl: false }), bad = drive({ drift: false, howl: false, dodge: false });
  console.log(LAP, FLOOR, ace.done, ace.hits, plain.done, plain.hits, bad.done, bad.hits);
  assert.ok(ace.done < plain.done - 2, `${ace.done} ${plain.done}`);
  assert.ok(plain.done < bad.done, `${plain.done} ${bad.done}`);
  assert.ok(ace.done > FLOOR && bad.done < 130);
  assert.ok(Math.abs(drive({ fps: 60 }).done - ace.done) < 4, 'much the same race at any frame rate');
});

test('no short cut and no wrong way: steering hard to one side only slows you', () => {
  for (const steer of [-1, 1]) { const S = new Sled(0); for (let i = 0; i < 900; i++) { S.tick(1 / 30, { steer }); assert.ok(trailDist(S.x, S.z) < HALF + 2.6); } assert.ok(S.s < 30 * CRUISE); }
});

test('humps and logs always leave a way past', () => {
  for (const o of THINGS) assert.ok(Math.abs(o.off) < HALF - 1 && o.s > 40 && o.s < LAP - 10);
});

test('friends who get on in time start together, each in a lane', () => {
  const t = 1e12 + 3000;
  assert.equal(nextGo(t), nextGo(t + 4000)); assert.ok(nextGo(t) - t >= GET_READY && nextGo(t) - t <= EVERY + GET_READY);
  const ids = ['a', 'b', 'c', 'd'];
  assert.equal(new Set(ids.map((i) => laneOf(i, ids))).size, 4);
});

test('every player gets a whole team of dogs, whatever their id hashes to', async () => {
  const src = await (await import('node:fs/promises')).readFile(new URL('../src/game/arctic-husky.js', import.meta.url), 'utf8');
  assert.ok(!/coat: \(h >> /.test(src), 'a signed shift gives a coat below zero, and the race stops (12-24)');
});
