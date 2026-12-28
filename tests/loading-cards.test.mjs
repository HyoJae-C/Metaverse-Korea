import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { isPlace, steady, TIP_COUNT } from '../src/game/tips.js';
import { HOW, PICTURES, SAY, CARD_TEXT, howAt, pictureOf } from '../src/game/loading-cards.js';

const { stores } = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url)));

test('the big rooms get cards, small shops and open parks do not', () => {
  const big = stores.filter(isPlace).map((s) => s.id);
  for (const id of ['seoul-botanic-garden', 'seoul-botanic-greenhouse', 'gocheok-sky-dome', 'cgp-zoo', 'national-museum', 'another-land']) assert.ok(big.includes(id), id);
  for (const id of ['monoroom', 'another-land-island', 'ttukseom-hangang']) assert.ok(!big.includes(id), id);
  for (const s of stores.filter(isPlace)) assert.ok(s.name.en && s.tagline?.en, `${s.id} has words for its card`);
});

test('every picture is there and small', () => {
  for (const name of [...Object.entries(PICTURES).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => pictureOf(id, i))), ...HOW.map((h) => h.pic)]) {
    const f = new URL(`../public/loading/${name}.webp`, import.meta.url);
    assert.ok(existsSync(f), name);
    assert.ok(readFileSync(f).length < 80_000, `${name} is under 80 KB`);
  }
  for (const id of Object.keys(PICTURES)) assert.ok(isPlace(stores.find((s) => s.id === id)), `${id} is a big room`);
  for (const h of HOW) assert.ok(h.say ? Object.keys(h.say).length === 11 : h.tip <= TIP_COUNT, h.pic);
  for (const id of Object.keys(SAY)) assert.ok(PICTURES[id], id);
  for (const words of [...Object.values(CARD_TEXT), ...Object.values(SAY)]) assert.equal(Object.keys(words).length, 11);
});

test('the cover waits for three steady frames, and never past its limit', async () => {
  const run = async (gaps) => { let t = 0, n = 0; await steady({ now: () => t, frame: (f) => { t += gaps[Math.min(n++, gaps.length - 1)]; queueMicrotask(f); } }); return { t, n }; };
  assert.equal((await run([16])).n, 3);
  assert.equal((await run([16, 900, 16])).n, 5);
  assert.ok((await run([400])).t <= 2900);
});

test('every how card comes round before any comes again', () => {
  assert.equal(new Set(HOW.map((_, i) => howAt(i))).size, HOW.length);
});
