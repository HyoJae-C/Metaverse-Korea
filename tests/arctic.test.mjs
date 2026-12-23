import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FARE } from '../src/core/subway.js';
import {
  TICKET, ARCTIC_KINDS, SELL_FISH, ARCTIC_END, arcticOpen, rollBite, isBookKind, sellPrice, ArcticBook, ArcticBucket, BUCKET_MAX, tapsFor,
} from '../src/core/arctic.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('the ticket is the subway fare both ways, paid once', () => {
  assert.equal(TICKET, FARE * 2);
  assert.ok(TICKET > 3000 && TICKET < 3500, `${TICKET}: "3000원 조금 넘겠네"`);
});

test('open until the end of 31 December, Korea time', () => {
  assert.equal(new Date(ARCTIC_END).toISOString(), '2026-12-31T15:00:00.000Z');
  assert.ok(arcticOpen(ARCTIC_END - 1));
  assert.ok(!arcticOpen(ARCTIC_END));
});

test('the book: five kinds, one of each rarity, ★5 the rarest', () => {
  assert.deepEqual(ARCTIC_KINDS.map((k) => k.rarity), [1, 2, 3, 4, 5]);
  assert.deepEqual(ARCTIC_KINDS.map((k) => k.ko), ['북극대구', '물범', '바다코끼리', '북극곰', '그린란드상어']);
  for (let i = 1; i < 5; i++) assert.ok(ARCTIC_KINDS[i].w < ARCTIC_KINDS[i - 1].w);
  for (const k of ARCTIC_KINDS) { assert.ok(isBookKind(k)); assert.ok(k.fact.en && k.fact.ko && k.how.en && k.how.ko); assert.ok(!('price' in k) && !('base' in k), 'no price: the book only'); }
  for (let i = 2; i <= 5; i++) assert.ok(tapsFor(ARCTIC_KINDS[i - 1]) > tapsFor(ARCTIC_KINDS[i - 2]));
});

test('fish to sell: 1.25x a Seoul fish of the same stars, never in the book', () => {
  for (const f of SELL_FISH) { assert.ok(!isBookKind(f)); assert.equal(sellPrice(f), Math.round(f.base * 1.25)); }
  assert.equal(sellPrice(SELL_FISH.find((f) => f.id === 'capelin')), 125);
});

test('rolls: every kind can come, bait makes ★3+ book kinds twice as likely', () => {
  const count = (bait) => {
    const c = {};
    let s = 1;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 200000; i++) { const k = rollBite(rand, bait); c[k.id] = (c[k.id] || 0) + 1; }
    return c;
  };
  const plain = count(false), bait = count(true);
  for (const k of [...ARCTIC_KINDS, ...SELL_FISH]) assert.ok(plain[k.id] > 0, k.id);
  const ratio = bait['polar-bear'] / plain['polar-bear'];
  assert.ok(ratio > 1.6 && ratio < 2.2, `bait ratio ${ratio}`);
});

test('the book keeps counts on the device; the bucket holds 30 and empties when sold', () => {
  const st = mem();
  const b = new ArcticBook(st);
  assert.equal(b.add('walrus', 1000), true);
  assert.equal(b.add('walrus', 2000), false);
  assert.equal(b.add('capelin'), false, 'a fish to sell is not a book kind');
  const b2 = new ArcticBook(st);
  assert.equal(b2.count('walrus'), 2);
  assert.equal(b2.c.walrus.first, 1000);
  assert.equal(b2.found, 1);
  const k = new ArcticBucket(st);
  assert.equal(k.add('walrus'), false, 'book kinds never go in the bucket');
  for (let i = 0; i < BUCKET_MAX; i++) assert.ok(k.add('capelin'));
  assert.ok(k.full && !k.add('capelin'));
  assert.equal(new ArcticBucket(st).value, 125 * BUCKET_MAX);
  assert.deepEqual(k.takeAll(), { n: BUCKET_MAX, won: 125 * BUCKET_MAX });
  assert.equal(new ArcticBucket(st).items.length, 0);
});
