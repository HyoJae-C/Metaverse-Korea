// Singing with a microphone at Star Coin Noraebang (core/noraebang-rules.js,
// data/noraebang-songs.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEARD, Judge, NEAR, offBy, pitchOf } from '../src/core/noraebang-rules.js';
import { SONGS } from '../src/data/noraebang-songs.js';

const RATE = 48000, env = (t) => (t < 0 ? 0 : 0.12 + 0.05 * Math.sin(t * 9)); // a backing, louder and softer
// Someone at the microphone: `rms`/`midi` say what comes in at time t.
function sing(song, voice, bleed = 0) {
  const j = new Judge(song.notes, env, song.quietTo);
  for (let t = 0; t < song.end; t += 1 / 40) {
    const n = song.notes.find((q) => t - 0.1 >= q.t && t - 0.1 < q.t + q.d), v = n && voice ? voice(n, t) : null;
    j.push(t, Math.hypot(v ? v.rms : 0, bleed * env(t - 0.1)), v ? v.midi : bleed ? 60 : 0);
  }
  return j.score();
}

test('noraebang: every song has its words in order, a lead-in and an end', () => {
  assert.ok(SONGS.length >= 3);
  for (const s of SONGS) {
    assert.ok(s.name.en, s.id);
    assert.ok(s.quietTo >= 2, s.id + ': time to hear the speakers before anyone sings');
    for (let i = 1; i < s.notes.length; i++) assert.ok(s.notes[i].t >= s.notes[i - 1].t + s.notes[i - 1].d - 0.02, `${s.id} note ${i} waits for the one before`);
    assert.ok(s.end > s.notes.at(-1).t + s.notes.at(-1).d);
    for (const n of s.notes) assert.ok(n.d > 0.05 && n.m >= 50 && n.m <= 80);
    if (s.chords) assert.ok(s.chords.at(-1)[0] < s.len);
  }
});

test('noraebang: a voice in time earns most of it, roughly in tune the rest', () => {
  for (const s of SONGS) {
    assert.equal(sing(s, (n) => ({ rms: 0.1, midi: n.m })).score, 100);
    assert.equal(sing(s, (n) => ({ rms: 0.1, midi: n.m - 12 })).score, 100, 'an octave down is in tune');
    assert.equal(sing(s, (n) => ({ rms: 0.1, midi: n.m + NEAR - 0.3 }), 0.2).score, 100, 'a bit off, over speakers');
    const off = sing(s, (n) => ({ rms: 0.1, midi: n.m + 6 }));
    assert.ok(Math.abs(off.score - 75) <= 2, 'in time but out of tune: ' + off.score); // (a late frame can match the next note)
    const half = sing(s, (n) => (n.line % 2 ? { rms: 0.1, midi: n.m } : null)).score;
    assert.ok(half > 30 && half < 70, 'half the song: ' + half);
  }
});

test('noraebang: silence scores nothing, nor does the song from the speakers', () => {
  for (const s of SONGS) for (const bleed of [0, 0.1, 0.5, 1]) assert.ok(sing(s, null, bleed).score <= HEARD, `${s.id} speakers at ${bleed}`);
});

test('noraebang: pitch heard from a sound, and its distance in any octave', () => {
  for (const midi of [45, 57, 64, 76]) {
    const f = 440 * 2 ** ((midi - 69) / 12), buf = Float32Array.from({ length: 2048 }, (_, i) => 0.2 * Math.sin(2 * Math.PI * f * i / RATE) + 0.1 * Math.sin(4 * Math.PI * f * i / RATE));
    assert.ok(Math.abs(pitchOf(buf, RATE) - midi) < 0.3, `${midi}: ${pitchOf(buf, RATE)}`);
  }
  assert.equal(pitchOf(new Float32Array(2048), RATE), 0);
  assert.equal(offBy(76, 64), 0); assert.equal(offBy(63, 64), -1);
});
