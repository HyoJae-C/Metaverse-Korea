import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STREET_SONGS } from '../src/data/street-songs.js';
import { moodWeights, pickMood, streetPicker, timeOf } from '../src/game/street-music.js';
import { Music } from '../src/core/music.js';

test('twelve street songs, four per mood, each filling its bars exactly', () => {
  assert.equal(STREET_SONGS.length, 12);
  assert.equal(new Set(STREET_SONGS.map((s) => s.id)).size, 12);
  for (const mood of ['calm', 'bouncy', 'dreamy']) assert.equal(STREET_SONGS.filter((s) => s.mood === mood).length, 4, mood);
  for (const s of STREET_SONGS) {
    const bl = s.barLen || 8;
    assert.ok(s.id.startsWith('st-'), s.id + ': street ids start st- (core/music.js setTrack)');
    assert.equal(s.steps % (s.chords.length * bl), 0, s.id + ' chords');
    assert.equal(s.bass.length, s.chords.length, s.id + ' bass');
    for (const key of ['tune', 'tune2']) {
      if (!s[key]) continue;
      let at = 0;
      for (const [m, len] of s[key]) {
        assert.ok(m === 0 || (m >= 60 && m <= 96), `${s.id} ${key}: note ${m}`);
        assert.equal(Math.floor(at / bl), Math.floor((at + len - 1) / bl), `${s.id} ${key}: a note crosses the bar line at bar ${Math.floor(at / bl) + 1}`);
        at += len;
      }
      assert.equal(at, s.steps, `${s.id} ${key} length`);
    }
    assert.ok(s.name.en && s.name.ko, s.id + ' name');
  }
});

test('mood leans on the hour, the weather and the place', () => {
  assert.equal(timeOf(6), 'morning');
  assert.equal(timeOf(12), 'day');
  assert.equal(timeOf(17), 'sunset');
  assert.equal(timeOf(22), 'night');
  assert.equal(timeOf(3), 'night');
  const top = (w) => Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
  assert.equal(top(moodWeights({ hour: 6 })), 'bouncy');
  assert.equal(top(moodWeights({ hour: 22 })), 'dreamy');
  assert.equal(top(moodWeights({ hour: 12, wet: true })), 'calm');
  assert.equal(top(moodWeights({ hour: 12, place: 'hongdae' })), 'bouncy');
  assert.equal(top(moodWeights({ hour: 12, place: 'bukchon' })), 'calm');
  assert.equal(pickMood({ calm: 1, bouncy: 0, dreamy: 0 }, 0.99), 'calm');
});

test('the picker never plays the same song twice in a row and goes round a mood', () => {
  let r = 0;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const next = streetPicker(STREET_SONGS, () => ({ hour: 22, place: 'mangwon' }), rand);
  let last = null;
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = next();
    assert.notEqual(s, last);
    last = s;
    seen.add(s.id);
  }
  assert.ok(seen.size >= 6);
});

test('the street songs play where the lo-fi would, not over a room or a season', () => {
  const m = new Music();
  const song = STREET_SONGS[0];
  m.useStreet(() => song);
  assert.equal(m.track, song); // (it was on the lo-fi)
  m.setTrack('jazz');
  assert.equal(m.track.id, 'jazz');
  m.setTrack('lofi');
  assert.equal(m.track, song);
  m.setTrack('droneshow');
  m.setTrack(song.id); // (put back after the show)
  assert.equal(m.track, song);
  m.useSeason(null);
  assert.equal(m.track, song);
});

test('carols join the shuffle while the season is on, and leave it after', () => {
  const carols = ['a', 'b', 'c', 'd'].map((id) => ({ id: 'carol-' + id, chords: [[60]], bass: [48] }));
  let season = carols;
  let r = 0;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const next = streetPicker(STREET_SONGS, () => ({ hour: 12 }), rand, () => season);
  const picks = Array.from({ length: 400 }, () => next());
  const share = picks.filter((s) => carols.includes(s)).length / picks.length;
  assert.ok(share > 0.15 && share < 0.35, 'about 4 in 16: ' + share);
  assert.ok(picks.some((s) => s.mood), 'the everyday songs too');
  season = null;
  assert.ok(Array.from({ length: 100 }, () => next()).every((s) => s.mood), 'after the season: no carols');
  // In the engine: a carol plays once, then the picker chooses again.
  const m = new Music();
  m.season = carols;
  m.useStreet(() => carols[0]);
  assert.equal(m.track, carols[0]);
  for (let i = 0; i < 64; i++) m._advance(); // (a carol of 64 eighths)
  assert.equal(m.loops, 0);
});
