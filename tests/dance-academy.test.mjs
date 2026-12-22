import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DANCE_IDS, DANCE_MOVES, dancePoseAt, danceDays, learnedBeats } from '../src/core/dance-moves.js';
import { judgeTap, lessonScore, LESSON, LocalDance, DANCE_PRICE, DANCE_OPEN, DANCE_LEVEL, beatState } from '../src/core/dance-lesson.js';
import { learnedDances, danceProgress } from '../src/core/dance-slots.js';
import { getEmote, danceEmote, partDanceId } from '../src/data/emotes.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const fakeWallet = (coins) => ({
  coins,
  justDeclined: false,
  spend(n) { if (n > this.coins) return false; this.coins -= n; return true; },
});

test('eight moves, each a pose with numbers in every beat', () => {
  assert.equal(DANCE_IDS.length, 8);
  for (const id of DANCE_IDS) {
    assert.ok(DANCE_MOVES[id], id);
    for (let t = 0; t < 4; t += 0.13) {
      const p = dancePoseAt(id, t);
      for (const v of Object.values(p)) for (const x of [].concat(v)) assert.ok(Number.isFinite(x), `${id} at ${t}`);
    }
  }
});

test('a dance emote goes over the network by its own id and plays its move', () => {
  assert.equal(getEmote('dn-wave').dance, 'wave');
  assert.equal(danceEmote('spin').id, 'dn-spin');
  assert.equal(getEmote('wave').dance, undefined); // (the basic wave stays a wave)
  // Part learned: the id says how many beats.
  assert.equal(partDanceId('spin', 3), 'dn-spin.3');
  assert.equal(partDanceId('spin', 8), 'dn-spin');
  assert.equal(getEmote('dn-spin.3').dance, 'spin');
  assert.equal(getEmote('dn-spin.3').beats, 3);
  assert.equal(getEmote('dn-spin.9'), null);
});

test('days: starter 2, intermediate 3, advanced 5; each day learns more of the 8 beats', () => {
  assert.equal(danceDays('step'), 2);
  assert.equal(danceDays('wave'), 3);
  assert.equal(danceDays('freeze'), 5);
  assert.equal(learnedBeats('step', 0), 0);
  assert.equal(learnedBeats('step', 1), 4);
  assert.equal(learnedBeats('step', 2), 8);
  assert.equal(learnedBeats('wave', 1), 3);
  assert.equal(learnedBeats('freeze', 1), 2);
  assert.equal(learnedBeats('freeze', 9), 8);
});

test('prices: starter 50,000, intermediate 100,000, advanced 200,000, as the server has them', () => {
  assert.equal(DANCE_PRICE.step, 50000);
  assert.equal(DANCE_PRICE.wave, 100000);
  assert.equal(DANCE_PRICE.freeze, 200000);
  const sql = readFileSync(new URL('../supabase/095_dance.sql', import.meta.url), 'utf8');
  for (const id of DANCE_IDS) assert.match(sql, new RegExp(`\\('${id}', \\d, ${DANCE_PRICE[id]}, \\d, ${danceDays(id)}\\)`), id);
  // Three taught for now, one per level; the server opens the same three.
  assert.deepEqual(DANCE_OPEN, ['step', 'wave', 'spin']);
  assert.deepEqual(DANCE_OPEN.map((m) => DANCE_LEVEL[m]), [1, 2, 3]);
  assert.match(sql, /on_sale = move in \('step', 'wave', 'spin'\)/);
  // Operators only for now; operators can master a move at once.
  assert.match(sql, /ops_only boolean not null default true/);
  assert.match(sql, /function public\.dance_master/);
});

test('a tap counts on the beat, within a quarter beat, only in your turn', () => {
  assert.equal(judgeTap(20.1, 20), 0);
  assert.equal(judgeTap(22.8, 20), 3);
  assert.equal(judgeTap(21.5, 20), -1, 'between beats');
  assert.equal(judgeTap(19, 20), -1, 'before the turn');
  assert.equal(judgeTap(20 + LESSON.TURN, 20), -1, 'after it');
  assert.equal(beatState(0, new Set([0]), 20.2, 20), 'hit');
  assert.equal(beatState(1, new Set(), 21.5, 20), 'miss');
  assert.equal(beatState(2, new Set(), 21.5, 20), null);
});

test('tapping non-stop does not pass: each tap off the beat takes one away', () => {
  assert.ok(lessonScore(8, 0) >= LESSON.PASS);
  assert.ok(lessonScore(6, 0) >= LESSON.PASS);
  assert.ok(lessonScore(8, 20) < LESSON.PASS);
  assert.equal(lessonScore(2, 9), 0);
});

test('signed out: pay once, a lesson a day; on the wheel from day one (the wheel\'s 💃 opens it)', async () => {
  const storage = memory();
  const wallet = fakeWallet(120000);
  let now = Date.UTC(2026, 11, 2, 3); // noon in Korea
  const k = new LocalDance(wallet, storage, () => now);
  assert.deepEqual((await k.pass('step')).error, 'unpaid');
  assert.deepEqual(await k.buy('step', {}), { move: 'step', price: 50000 });
  assert.equal(wallet.coins, 70000);
  assert.equal((await k.buy('step', {})).error, 'owned', 'paid once');
  assert.equal((await k.buy('spin', {})).error, 'poor');
  assert.equal((await k.buy('heart', {})).error, 'move', 'not taught yet');
  assert.deepEqual(Object.keys((await k.mine()).prices), ['step', 'wave', 'spin']);
  assert.deepEqual((await k.mine()).moves, { step: { paid: true, days: 0, need: 2, today: false } });
  assert.deepEqual(learnedDances(storage), []);
  assert.deepEqual(await k.pass('step'), { move: 'step', days: 1, need: 2 });
  assert.deepEqual(learnedDances(storage), ['step'], 'on the wheel from day one');
  assert.equal((await k.pass('step')).error, 'today', 'one lesson a day');
  assert.deepEqual((await k.mine()).moves.step, { paid: true, days: 1, need: 2, today: true });
  now += 24 * 3600e3;
  assert.deepEqual(await k.pass('step'), { move: 'step', days: 2, need: 2 });
  assert.deepEqual(danceProgress(storage), { step: 2 });
  now += 24 * 3600e3;
  assert.deepEqual(await k.pass('step'), { move: 'step', days: 2, need: 2 }, 'learned stays learned');
});

test('the academy stands in Hongdae on the climbing gym\'s old lot, with the K-POP playlist', () => {
  const { stores } = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8'));
  const s = stores.find((x) => x.id === 'modu-dance-academy');
  assert.equal(s.workshop, 'dance');
  assert.equal(s.genre, 'kpop');
  assert.deepEqual(s.at, [-2933.7, -116.2]);
  const script = readFileSync(new URL('../scripts/build-hongdae.mjs', import.meta.url), 'utf8');
  assert.match(script, /'onsaem-jjimjil', 'modu-dance-academy', 'muscle-gym'/);
});
