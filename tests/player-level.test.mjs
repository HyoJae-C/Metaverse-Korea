import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVEL_TITLES, LEVEL_XP, TOP_LEVEL, bandOf, levelOf, nextTitle, readLevel, titleOf, xpNeed } from '../src/core/player-level.js';

test('the curve matches the server (supabase/150_player_level.sql, checked in Postgres)', () => {
  // Totals the SQL gave for these levels.
  const want = { 2: 20, 5: 150, 8: 420, 10: 700, 17: 2550, 36: 17160, 57: 56340, 60: 64360, 61: 67180, 100: 212260, 200: 897010 };
  for (const [lv, xp] of Object.entries(want)) assert.equal(LEVEL_XP[lv], xp, 'Lv ' + lv);
  assert.equal(xpNeed(60), 2820);
  assert.equal(xpNeed(61), 2865);
  assert.equal(TOP_LEVEL, 200);
  const sql = readFileSync(new URL('../supabase/150_player_level.sql', import.meta.url), 'utf8');
  assert.match(sql, /20 \+ 4 \* power\(l::numeric, 1\.6\)/);
  assert.match(sql, /\+ 45 \* \(l - 60\)/);
  assert.match(sql, /generate_series\(1, 200\)/);
});

test('levels from XP', () => {
  assert.deepEqual(levelOf(0), { lv: 1, xp: 0, into: 0, need: 20 });
  assert.deepEqual(levelOf(423), { lv: 8, xp: 423, into: 3, need: 130 }); // what my_level() answered
  assert.equal(levelOf(1e9).lv, TOP_LEVEL);
  assert.equal(levelOf(1e9).need, 0);
  assert.equal(levelOf(-5).lv, 1);
});

test('the server answer is checked', () => {
  assert.equal(readLevel(null), null);
  assert.equal(readLevel({ lv: 'x' }), null);
  assert.deepEqual(readLevel({ lv: 8, xp: 423, into: 3, need: 130, top: 200 }), { lv: 8, xp: 423, into: 3, need: 130 });
});

test('bands and titles', () => {
  assert.equal(bandOf(9).lv, 1);
  assert.equal(bandOf(10).lv, 10);
  assert.equal(bandOf(200).lv, 200);
  assert.equal(LEVEL_TITLES.length, 21);
  assert.equal(titleOf(1).id, 'wanderer');
  assert.equal(titleOf(19).id, 'scholar');
  assert.equal(titleOf(20).id, 'chambong');
  assert.equal(titleOf(57).id, 'jeojak');
  assert.equal(titleOf(200).id, 'yeonguijeong');
  assert.equal(nextTitle(1).id, 'scholar');
  assert.equal(nextTitle(199).id, 'yeonguijeong');
  assert.equal(nextTitle(200), null);
  // every title has its words in every language
  for (const lang of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'th', 'vi', 'ar']) {
    const src = readFileSync(new URL(`../src/i18n/${lang}.js`, import.meta.url), 'utf8');
    for (const { id } of LEVEL_TITLES) assert.match(src, new RegExp(`"level\\.rank\\.${id}": "`), lang + ' ' + id);
  }
});

test('every game round that asks for XP names a kind the server knows (xp_play_kinds)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const sql = readFileSync(new URL('../supabase/150_player_level.sql', import.meta.url), 'utf8');
  const table = sql.slice(sql.indexOf('insert into public.xp_play_kinds'), sql.indexOf('create table if not exists public.xp_play_last'));
  const kinds = new Set([...table.matchAll(/^\s*\('([a-z_]+)',\s*(\d+),\s*(\d+),/gm)].map((m) => m[1]));
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
  const used = new Set();
  for (const f of walk(new URL('../src', import.meta.url).pathname)) for (const m of readFileSync(f, 'utf8').matchAll(/xpPlay\('([a-z_]+)'\)/g)) used.add(m[1]);
  assert.ok(used.size >= 20, 'found the games: ' + used.size);
  for (const k of used) assert.ok(kinds.has(k), k);
  // board games pass their game id (p.game)
  const { GAMES } = await import('../src/core/board-games.js');
  for (const g of Object.keys(GAMES)) assert.ok(kinds.has(g), g);
});

test('the hopae on the profile card follows the post and fits any name', async () => {
  const { hopaeOf, hopaeFont } = await import('../src/core/player-level.js');
  assert.deepEqual([1, 9, 10, 19, 20, 79, 80, 149, 150, 159, 160, 199, 200].map(hopaeOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  assert.equal(hopaeFont('종'), 22);
  assert.equal(hopaeFont('모두서울'), 20);
  for (const n of ['모두서울여행자입니다', '가나다라마바사아자차카타파하가나', 'SeoulLover2026ab']) {
    const f = hopaeFont(n);
    assert.ok(f >= 8 && f * 1.1 * 2 <= 56, n);
    if (!/[a-z]/.test(n)) assert.ok(f * (Math.ceil([...n].length / 2) + 1) * 1.05 <= 84 + f, n);
  }
  assert.equal(hopaeFont(''), 22);
});
