// The concert in Gocheok Sky Dome on the clock (core/gocheok-show.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as S from '../src/core/gocheok-show.js';
import { GOCHEOK_TEXT } from '../src/data/gocheok-text.js';
import { LYRICS, lineAt } from '../src/data/gocheok-lyrics.js';

const each = (opt, fn, step = 0.5) => { for (let t = 0; t < S.CYCLE * S.SETS.length; t += step) fn(S.showAt(S.CYCLE * 1000 + t, opt), t); };

test('a show of about eleven minutes every hour, a hall that is never empty', () => {
  S.SETS.forEach((_, k) => assert.ok(S.showS(k) > 600 && S.showS(k) < 720, String(S.showS(k))));
  assert.equal(S.showAt(3600 * 7).part, 'open');
  const parts = new Set();
  each({}, (st) => {
    parts.add(st.part);
    assert.ok(st.pt >= -1e-6 && st.pt <= st.len + 1e-6, st.part);
    const c = S.crowdAt(st); assert.ok(c >= 0.2 && c <= 1);
    assert.equal(st.live, st.t < S.showS(st.k));
  });
  assert.deepEqual([...parts].sort(), ['call', 'doors', 'end', 'guest', 'idle', 'leave', 'open', 'practice', 'song', 'talk']);
});

test('no encore: goodbye right after the call', () => {
  const call = S.programme(0).find((p) => p.part === 'call');
  assert.equal(S.showAt(call.from + call.len + 1, { encore: false }).part, 'end');
  assert.equal(S.showAt(call.from + call.len + 1).part, 'talk');
  each({ encore: false }, (st) => assert.ok(st.song !== 2 || !st.live));
});

test('the songs: each has its file, and its parts fill it', () => {
  for (const s of S.SONGS) {
    assert.ok(existsSync(new URL('../public/' + s.file, import.meta.url)), s.file);
    const bars = (s.seconds - s.first) / (240 / s.bpm);
    assert.ok(bars - S.barsOf(s) >= 0 && bars - S.barsOf(s) < 2, `${s.id}: ${S.barsOf(s)} bars of ${bars}`);
    const p = S.partsOf(s); assert.ok(Math.abs(p.at(-1).from + p.at(-1).len - s.seconds) < 1e-6);
  }
  // The dome goes dark and comes on with the opening's hit, on a bar.
  const fire = S.SONGS[0], bar = 240 / fire.bpm;
  assert.ok(S.darkAt(fire, 2) && !S.darkAt(fire, 5));
  assert.ok(Math.abs(fire.first + 2 * bar - fire.dark[0][1]) < 0.03);
});

test('the lyrics: in order, inside their song, gone while the band plays alone', () => {
  for (const [id, lines] of Object.entries(LYRICS)) {
    const song = S.SONGS.find((s) => s.id === id);
    lines.forEach(([at, text], i) => assert.ok(text && at < song.seconds && at > (lines[i - 1]?.[0] ?? 0), `${id} ${i}`));
  }
  assert.equal(lineAt('fire', 3), null);
  assert.equal(lineAt('fire', 7), 'Three, two, one — 불을 켜!');
  assert.equal(lineAt('fire', 125), null);
});

test('all three songs in every show, the next one introduced', () => {
  assert.deepEqual(S.programme().map((p) => p.part), ['open', 'song', 'talk', 'song', 'guest', 'call', 'talk', 'song', 'end']);
  assert.deepEqual(S.programme().filter((p) => p.part === 'song').map((p) => p.song), [0, 1, 2]);
  const said = new Set();
  each({}, (st) => { const w = S.wordsAt(st); if (w) { said.add(w.key); assert.ok(S.groupAt(st), 'someone is there to say it'); assert.equal(Object.keys(GOCHEOK_TEXT[w.key]).length, 11); } });
  assert.deepEqual([...said], ['mcThanks', 'mcWalk', 'mcEncore', 'mcAgain', 'mcBye', 'mcBow']);
  each({ sets: [[0, 2], [1, 2]] }, (st) => S.groupAt(st)); // (a shorter show, by turns)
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
