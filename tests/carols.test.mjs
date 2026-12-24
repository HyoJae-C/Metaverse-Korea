import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAROLS } from '../src/data/carols.js';
import { CAROL_RECORDS, CAROL_UNTIL, carolsOnStreet, inCarolSeason, recordSong, RECORD_PRICE, RECORD_SECS } from '../src/data/carol-records.js';
import { ITEMS } from '../src/core/inventory.js';

test('each carol fills its bars exactly: tune, chords and bass', () => {
  assert.equal(CAROLS.length, 4);
  for (const c of CAROLS) {
    const bl = c.barLen || 8;
    assert.equal(c.tune.reduce((a, [, len]) => a + len, 0), c.steps, c.id + ' tune');
    assert.equal(c.chords.length * bl, c.steps, c.id + ' chords');
    assert.equal(c.bass.length, c.chords.length, c.id + ' bass');
    assert.ok(c.tune.every(([m, len]) => (m === 0 || (m >= 55 && m <= 84)) && len > 0), c.id + ' notes');
    assert.ok(c.hidden, c.id + ' stays out of the music café list');
  }
});

test('the carol season ends with 30 December in Seoul', () => {
  assert.equal(CAROL_UNTIL, Date.parse('2026-12-30T15:00:00Z'));
  assert.ok(inCarolSeason(Date.parse('2026-12-30T23:59:00+09:00')));
  assert.ok(!inCarolSeason(Date.parse('2026-12-31T00:00:00+09:00')));
  // On the street they join the shuffle only until the end of 26 December.
  assert.ok(carolsOnStreet(Date.parse('2026-12-26T23:59:00+09:00')));
  assert.ok(!carolsOnStreet(Date.parse('2026-12-27T00:00:00+09:00')));
});

test('carol records: one per carol, ₩10,000, limited-time 7 days, never resold', () => {
  const ids = CAROLS.map((c) => c.id);
  assert.deepEqual(CAROL_RECORDS.map(([, song]) => song), ids);
  for (const [id, song] of CAROL_RECORDS) {
    assert.equal(recordSong(id), song);
    assert.equal(ITEMS[id].price, RECORD_PRICE);
    assert.equal(ITEMS[id].secs, RECORD_SECS);
    assert.equal(RECORD_SECS, 7 * 24 * 3600);
    assert.ok(!ITEMS[id].wear && !ITEMS[id].furniture, id + ': not clothes, not a home piece');
  }
  // Pan Records sells them, with the sale dates.
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8'));
  const pan = (stores.stores || stores).find((s) => s.id === 'pan-records');
  for (const [id] of CAROL_RECORDS) {
    const p = pan.products.find((q) => q.record === id);
    assert.ok(p, id + ' on sale');
    assert.equal(p.price, RECORD_PRICE);
    assert.deepEqual(p.limited, { from: '2026-12-07', to: '2026-12-30' });
  }
  assert.ok(pan.products.length <= 6, 'a small shop shows six things');
});

test('music that fell behind (a background tab, a busy page) skips the missed notes instead of playing them all at once', async () => {
  const { Music } = await import('../src/core/music.js');
  const m = new Music();
  const played = [];
  m.ctx = { currentTime: 0 };
  m._playStep = (s, t) => played.push(t);
  m.nextTime = 0.1;
  m._schedule();
  const first = played.length;
  assert.ok(first > 0 && played.every((t) => t >= 0));
  // The timer comes back 60 s later (Chrome runs a hidden tab's timers once a minute).
  played.length = 0;
  m.ctx.currentTime = 60;
  m._schedule();
  assert.ok(played.every((t) => t >= 60 - 0.1), 'nothing scheduled in the past');
  assert.ok(played.length <= first + 2, 'about one look-ahead of notes, not a minute of them: ' + played.length);
});
