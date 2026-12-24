// The clubs' carol remixes (src/core/club-carols.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { REMIXES, inFour, tuneBar, xmasGenre } from '../src/core/club-carols.js';
import { CLUB_TRACKS, CLUB_GENRES, songBars, songSeconds, sectionAt, playlistAt } from '../src/data/club-tracks.js';
import { ClubMusic } from '../src/core/club-music.js';

const LISTS = ['edm', 'hiphop', 'kpop'].map(xmasGenre);

test('every tune fills its bars, one chord line to a bar, note by note on the beat', () => {
  for (const r of REMIXES) {
    const long = r.tune.reduce((s, [, d]) => s + d, 0), bars = r.chords.split('|').length;
    assert.equal(long, bars * 8, r.id);
    for (const [from, n] of [r.verse, r.drop]) assert.ok(from + n <= bars, r.id);
    assert.ok(r.name.every(Boolean) && r.name.length === 4, r.id);
    // The strong beat of nearly every bar is a note of its chord: a wrong note
    // in the tune or a chord out of step shows here.
    const tr = CLUB_TRACKS[LISTS[0]].find((t) => t.song === r);
    let fit = 0;
    for (let b = 0; b < bars; b++) { const n = tr.notes.get(b * 16); if (n && tr.chords[b][0].triad.some((c) => (n[0] - c) % 12 === 0)) fit++; }
    assert.ok(fit / bars >= 0.8, `${r.id}: ${fit} of ${bars}`);
  }
});

test('a tune in three gets a fourth beat', () => {
  assert.deepEqual(inFour([[60, 2], [62, 4], [64, 6]]), [[60, 4], [62, 4], [64, 8]]);
});

test('each club has all the carols, its own order, 2 to 3 minutes each', () => {
  const orders = LISTS.map((g) => CLUB_TRACKS[g].map((t) => t.song.id));
  for (const [i, g] of LISTS.entries()) {
    assert.ok(CLUB_GENRES[g].name.ko && CLUB_GENRES[g].desc.ko);
    assert.equal(new Set(orders[i]).size, REMIXES.length);
    for (const tr of CLUB_TRACKS[g]) { const s = songSeconds(g, tr); assert.ok(s >= 120 && s <= 180, `${tr.id}: ${s}`); }
  }
  assert.equal(new Set(orders.map(String)).size, 3);
  assert.equal(playlistAt(LISTS[0], songSeconds(LISTS[0], CLUB_TRACKS[LISTS[0]][0]) + 1).index, 1);
});

test('the tune is there in every section, and nothing plays outside it', () => {
  for (const g of LISTS) for (const tr of CLUB_TRACKS[g]) {
    let tuned = 0;
    const m = new Proxy({ genre: g, track: tr, stepDur: 0.1, part: 'tune' }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && k[0] === '_' ? () => { tuned++; } : undefined) });
    for (let b = 0; b < songBars(g, tr); b++) {
      const sec = sectionAt(g, b, tr), at = tuneBar(tr, sec);
      assert.ok(at >= 0 && at < tr.bars, `${tr.id} ${sec.name} ${sec.bar}`);
      const before = tuned;
      for (let e = 0; e < 16; e++) tr.play(m, b * 16 + e, b);
      if (tr.notes.has(at * 16)) assert.ok(tuned > before, `${tr.id}: ${sec.name} bar ${sec.bar} has no tune`);
    }
  }
  assert.equal(typeof ClubMusic.prototype._sleigh, 'function');
});
