import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LocalSquareTree, TREE, SHAPES, COLORS, WISHES, treeSeason, seasonStart, slotOf, treeSlots } from '../src/core/square-tree.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const KST = (y, mo, d, h = 12) => Date.UTC(y, mo - 1, d, h - 9);
const ask = (o = {}) => ({ requestId: 'r' + Math.random(), shape: 1, color: 2, wish: 0, name: 'Yozi', ...o });

test('the server\'s numbers match the game\'s', () => {
  const sql = readFileSync(new URL('../supabase/107_square_tree.sql', import.meta.url), 'utf8');
  assert.match(sql, new RegExp(`daily_limit int not null default ${TREE.dailyLimit} `));
  assert.match(sql, new RegExp(`shape smallint not null check \\(shape between 0 and ${SHAPES.length - 1}\\)`));
  assert.match(sql, new RegExp(`color smallint not null check \\(color between 0 and ${COLORS.length - 1}\\)`));
  assert.match(sql, new RegExp(`wish smallint not null check \\(wish between 0 and ${WISHES.length - 1}\\)`));
  assert.doesNotMatch(sql, /coin_ledger|wallets/, 'free: no money moves');
});

test('every message is in every language', () => {
  for (const w of WISHES) for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'id', 'ar', 'vi', 'fr', 'pt', 'th']) assert.ok(w[l], `${w.en}: ${l}`);
});

test('the tree stands 1 to 31 December, Korean time', () => {
  assert.equal(treeSeason(KST(2026, 11, 30, 23)), false);
  assert.equal(treeSeason(KST(2026, 12, 1, 0)), true);
  assert.equal(treeSeason(KST(2026, 12, 31, 23)), true);
  assert.equal(treeSeason(KST(2027, 1, 1, 0)), false);
  assert.equal(seasonStart(KST(2026, 12, 20)), KST(2026, 12, 1, 0));
});

test('one a day (Korean day), the same request hangs once', async () => {
  const s = new LocalSquareTree(memory());
  const a = await s.hang(ask({ requestId: 'a' }), KST(2026, 12, 8, 10));
  assert.equal(a.ornament.name, 'Yozi');
  assert.equal(a.ornament.mine, true);
  assert.deepEqual(await s.hang(ask({ requestId: 'a' }), KST(2026, 12, 8, 11)), { ornament: a.ornament });
  assert.deepEqual(await s.hang(ask(), KST(2026, 12, 8, 23)), { error: 'limit' });
  assert.equal(await s.hungToday(KST(2026, 12, 8, 23)), true);
  assert.equal(await s.hungToday(KST(2026, 12, 9, 0)), false, 'a new day at midnight in Korea');
  const b = await s.hang(ask(), KST(2026, 12, 9, 0, 30));
  assert.equal(b.ornament.id, 2);
  assert.equal((await s.list(KST(2026, 12, 9))).rows.length, 2);
  assert.equal((await s.list(KST(2027, 12, 2))).rows.length, 0, 'last year\'s are not shown');
});

test('bad picks are refused', async () => {
  const s = new LocalSquareTree(memory());
  assert.deepEqual(await s.hang(ask({ shape: 6 })), { error: 'shape' });
  assert.deepEqual(await s.hang(ask({ color: -1 })), { error: 'color' });
  assert.deepEqual(await s.hang(ask({ wish: 1.5 })), { error: 'wish' });
});

test('spots: round the tree, the newest take the oldest places when full', () => {
  assert.equal(slotOf(1), 0);
  assert.equal(slotOf(TREE.slots), TREE.slots - 1);
  assert.equal(slotOf(TREE.slots + 1), 0);
  const spots = treeSlots(() => 1);
  assert.equal(spots.length, TREE.slots);
  // The first 12 already reach all round the tree, not one side.
  const sides = new Set(spots.slice(0, 12).map(([x, , z]) => Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 4)));
  assert.equal(sides.size, 4);
  const ys = spots.slice(0, 12).map((p) => p[1]);
  assert.ok(Math.max(...ys) - Math.min(...ys) > TREE.h * 0.4, 'and up and down it');
});
