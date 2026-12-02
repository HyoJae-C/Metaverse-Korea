import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DANCE_IDS, DANCE_MOVES, dancePoseAt } from '../src/core/dance-moves.js';
import { judgeTap, lessonScore, LESSON, LocalDance, DANCE_PRICE, beatState } from '../src/core/dance-lesson.js';
import { danceSlots, setDanceSlot, learnedDances, setLearnedDances } from '../src/core/dance-slots.js';
import { getEmote, danceEmote } from '../src/data/emotes.js';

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
});

test('prices: starter 50,000, intermediate 100,000, advanced 200,000, as the server has them', () => {
  assert.equal(DANCE_PRICE.step, 50000);
  assert.equal(DANCE_PRICE.wave, 100000);
  assert.equal(DANCE_PRICE.freeze, 200000);
  const sql = readFileSync(new URL('../supabase/095_dance.sql', import.meta.url), 'utf8');
  for (const id of DANCE_IDS) assert.match(sql, new RegExp(`\\('${id}', \\d, ${DANCE_PRICE[id]}, \\d\\)`), id);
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

test('signed out: pay once, pass the lesson, then the move is learned and can take a slot', async () => {
  const storage = memory();
  const wallet = fakeWallet(120000);
  const k = new LocalDance(wallet, storage);
  assert.deepEqual((await k.pass('step')).error, 'unpaid');
  assert.deepEqual(await k.buy('step', {}), { move: 'step', price: 50000 });
  assert.equal(wallet.coins, 70000);
  assert.equal((await k.buy('step', {})).error, 'owned', 'paid once');
  assert.equal((await k.buy('spin', {})).error, 'poor');
  assert.deepEqual((await k.mine()).moves, { step: { paid: true, passed: false } });
  assert.deepEqual(learnedDances(storage), []);
  await k.pass('step');
  assert.deepEqual(learnedDances(storage), ['step']);
  setDanceSlot('laugh', 'step', storage);
  assert.deepEqual(danceSlots(storage), { laugh: 'step' });
  setDanceSlot('cry', 'step', storage); // one slot per move
  assert.deepEqual(danceSlots(storage), { cry: 'step' });
  setDanceSlot('cry', null, storage);
  assert.deepEqual(danceSlots(storage), {});
  setDanceSlot('cry', 'step', storage);
  setLearnedDances([], storage); // (the server says otherwise): the slot goes back
  assert.deepEqual(danceSlots(storage), {});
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
