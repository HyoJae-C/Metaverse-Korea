// The concert in Gocheok Sky Dome on the clock (core/gocheok-show.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/core/gocheok-show.js';

const each = (opt, fn, step = 0.5) => { for (let t = 0; t < S.CYCLE; t += step) fn(S.showAt(1800 * 1000 + t, opt), t); };

test('a show of five to six minutes at :00 and :30, a hall that is never empty', () => {
  assert.ok(S.showS() > 300 && S.showS() < 400, String(S.showS()));
  assert.equal(S.showAt(1800 * 7).part, 'open');
  each({}, (st) => {
    assert.ok(st.pt >= -1e-6 && st.pt <= st.len + 1e-6, st.part);
    const c = S.crowdAt(st); assert.ok(c >= 0.2 && c <= 1);
    assert.equal(st.live, st.t < S.showS());
  });
  const parts = new Set(); each({}, (st) => parts.add(st.part));
  assert.deepEqual([...parts], ['open', 'song', 'talk', 'guest', 'call', 'end', 'leave', 'idle', 'practice', 'doors']);
});

test('no encore: goodbye right after the call', () => {
  const call = S.programme().find((p) => p.part === 'call');
  assert.equal(S.showAt(call.from + call.len + 1, { encore: false }).part, 'end');
  assert.equal(S.showAt(call.from + call.len + 1).song, 2);
  each({ encore: false }, (st) => assert.ok(st.song !== 2 || !st.live));
});

test('a song file of another length and tempo: the show and the dance follow', () => {
  const songs = S.SONGS.map((s, i) => (i ? s : { ...s, seconds: 111.3, bpm: 131, first: 0.42 }));
  assert.ok(Math.abs(S.showS(songs) - S.showS() - (111.3 - S.songS(S.SONGS[0]))) < 1e-6);
  const parts = S.partsOf(songs[0]);
  assert.ok(Math.abs(parts.at(-1).from + parts.at(-1).len - 111.3) < 1e-6);
  for (const p of parts) assert.ok(p.len > 2, p.name);
  const st = S.showAt(12 + 0.42 + 8 * 60 / 131 + 0.001, { songs }), b = S.beatAt(st, songs);
  assert.equal(b.beat, 8); assert.ok(b.phase < 0.01);
  each({ songs }, (st2) => S.groupAt(st2, songs));
});

test('the seven stay on the stages, never jump, and never stand in one another', () => {
  let was = null, wasPart = '';
  each({}, (st, t) => {
    const g = S.groupAt(st);
    if (g) {
      g.forEach((m, i) => {
        assert.equal(S.groundAt(m.x, m.z), S.STAGE_Y, `${st.part} ${t} member ${i} off the stage at ${m.x},${m.z}`);
        if (was && !(st.part !== wasPart && !st.live)) assert.ok(Math.hypot(m.x - was[i].x, m.z - was[i].z) < 0.95, `${st.part} ${t}: ${i} jumps`);
        if (!m.walk) for (let j = 0; j < i; j++) if (!g[j].walk) assert.ok(Math.hypot(m.x - g[j].x, m.z - g[j].z) > 0.75, `${st.part} ${t}: ${i} on ${j}`);
      });
    }
    was = g; wasPart = st.part;
  }, 0.2);
  // Everyone is where they should be well before the next part of the song.
  for (const s of S.SONGS) { const p = S.partsOf(s); for (let i = 1; i < p.length; i++) assert.ok(S.walkS(p[i - 1].form, p[i].form) < p[i].len * 0.8, `${s.id} ${p[i].name}`); }
});

test('the ground: floor, the way down, stands and upper stand', () => {
  assert.equal(S.groundAt(10, 20), S.FLOOR_Y);
  assert.equal(S.groundAt(0, S.HALF.b + 15), 0);
  let y = S.groundAt(0, S.HALF.b - 1); // down from the door: no step to trip on
  for (let z = S.HALF.b - 1; z < S.HALF.b + 14; z += 0.1) { const n = S.groundAt(0, z); assert.ok(n >= y - 1e-6 && n - y < 0.15, `${z}`); y = n; }
  assert.ok(S.groundAt(0, S.HALF.b + 30) > 12);
});

test('the encore can be filled alone; the guest is one of those there, another each time', () => {
  assert.ok(S.encoreNeed(1) <= 15); assert.ok(S.encoreNeed(30) <= 48);
  const ids = ['a1', 'b2', 'c3', 'd4', 'e5'];
  assert.deepEqual(S.guestOrder(5, ids), S.guestOrder(5, [...ids].reverse()));
  const first = new Set(); for (let k = 0; k < 60; k++) first.add(S.guestOrder(k, ids)[0]);
  assert.equal(first.size, 5);
});
