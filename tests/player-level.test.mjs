import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVEL_TITLES, LEVEL_XP, OPERATOR_TITLE, markOf, TOP_LEVEL, bandOf, levelOf, nextTitle, readLevel, titleOf, xpNeed } from '../src/core/player-level.js';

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
  assert.equal(titleOf(1).id, 'bronze1');
  assert.equal(titleOf(19).id, 'bronze2');
  assert.equal(titleOf(20).id, 'bronze3');
  assert.equal(titleOf(57).id, 'silver3');
  assert.equal(titleOf(200).id, 'reddiamond3');
  assert.equal(nextTitle(1).id, 'bronze2');
  assert.equal(nextTitle(199).id, 'reddiamond3');
  // the mark: one material for every three titles
  assert.deepEqual([1, 29, 30, 89, 90, 149, 150, 199, 200].map(markOf), [0, 0, 1, 2, 3, 4, 5, 6, 6]);
  assert.equal(nextTitle(200), null);
  // every title has its words in every language
  for (const lang of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'th', 'vi', 'ar']) {
    const src = readFileSync(new URL(`../src/i18n/${lang}.js`, import.meta.url), 'utf8');
    for (const { id } of [...LEVEL_TITLES, { id: OPERATOR_TITLE }]) assert.match(src, new RegExp(`"level\\.rank\\.${id}": "`), lang + ' ' + id);
  }
});

test('every game round that asks for XP names a kind the server knows (xp_play_kinds)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  // (150 made the table; a later file can add a kind: 155 archery)
  const kinds = new Set();
  for (const f of readdirSync(new URL('../supabase/', import.meta.url)).filter((f) => /^\d+.*\.sql$/.test(f) && +f.slice(0, 3) >= 150)) {
    const sql = readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8');
    for (const part of sql.split('insert into public.xp_play_kinds').slice(1)) {
      const table = part.slice(0, part.indexOf(';'));
      for (const m of table.matchAll(/^\s*\('([a-z_]+)',\s*(\d+),\s*(\d+),/gm)) kinds.add(m[1]);
    }
  }
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
  const used = new Set();
  for (const f of walk(new URL('../src', import.meta.url).pathname)) for (const m of readFileSync(f, 'utf8').matchAll(/xpPlay\('([a-z_]+)'\)/g)) used.add(m[1]);
  assert.ok(used.size >= 20, 'found the games: ' + used.size);
  for (const k of used) assert.ok(kinds.has(k), k);
  // board games pass their game id (p.game)
  const { GAMES } = await import('../src/core/board-games.js');
  for (const g of Object.keys(GAMES)) assert.ok(kinds.has(g), g);
});

test('the hopae on the profile card: one plate per post, and any name fits', async () => {
  const { hopaeOf, hopaeFont, HOPAE_STEPS } = await import('../src/core/player-level.js');
  const { existsSync } = await import('node:fs');
  assert.equal(HOPAE_STEPS, LEVEL_TITLES.length);
  LEVEL_TITLES.forEach((x, i) => {
    const h = hopaeOf(x.lv);
    assert.equal(h.step, i + 1, 'Lv ' + x.lv);
    assert.ok(existsSync(new URL('../public' + h.src, import.meta.url)), h.src);
  });
  assert.deepEqual([1, 9, 19, 29, 199, 200, 999].map((l) => hopaeOf(l).step), [1, 1, 2, 3, 20, 21, 21]);
  assert.deepEqual([1, 4, 7, 10, 13, 16, 19].map((s) => hopaeOf(s === 1 ? 1 : (s - 1) * 10).dark), [false, true, false, true, true, true, false]);
  assert.equal(hopaeFont('종'), 7);
  for (const n of ['모두서울여행자입니다', '가나다라마바사아자차카타파하가나', 'SeoulLover2026ab']) {
    assert.ok(hopaeFont(n) >= 3.2 && hopaeFont(n) <= 7, n);
  }
});

test('the level ranking: its own server function, asked from the ranking board', () => {
  const sql = readFileSync(new URL('../supabase/154_level_board.sql', import.meta.url), 'utf8');
  assert.match(sql, /create or replace function public\.level_board\(\) returns jsonb/);
  assert.match(sql, /revoke all on function public\.level_board\(\) from public, anon;/);
  assert.match(sql, /public\.operators/); // operators stay off the board
  assert.doesNotMatch(sql, /'xp',/); // XP numbers never leave the server
  assert.match(readFileSync(new URL('../src/game/weekly-titles.js', import.meta.url), 'utf8'), /call\('level_board'\)/);
});

test('the operator title shows only on their own level window', () => {
  const own = readFileSync(new URL('../src/game/player-level.js', import.meta.url), 'utf8');
  assert.match(own, /OPERATOR_TITLE/);
  assert.doesNotMatch(readFileSync(new URL('../src/game/person-card.js', import.meta.url), 'utf8'), /OPERATOR_TITLE|rank\.eosa/);
  assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /createPlayerLevel\(\{[^}]*isOp: \(\) => onlineOp/);
});

test('name tags: the level mark from the server, the old emblems neither sold nor shown, and paid back', async () => {
  const sql = readFileSync(new URL('../supabase/232_level_marks.sql', import.meta.url), 'utf8');
  assert.match(sql, /create or replace function public\.name_levels\(p_names text\[\]\) returns jsonb/);
  assert.match(sql, /revoke all on function public\.name_levels\(text\[\]\) from public, anon;/);
  assert.match(sql, /'ledger\.emblems'/);
  // the refund's prices and emblems are the game's own
  const { TIERS, EMBLEMS } = await import('../src/core/emblems.js');
  for (const [tier, { price }] of Object.entries(TIERS)) {
    const ids = EMBLEMS.filter((e) => e.tier === tier && !e.retired).map((e) => '"' + e.id + '"').join(',');
    assert.match(sql, new RegExp(`"${tier}":\\s*\\{"price": ${price},\\s*"ids": \\[${ids}\\]`), tier);
  }
  assert.doesNotMatch(readFileSync(new URL('../src/core/players.js', import.meta.url), 'utf8'), /look\.mark|clean\.mark/);
  const ui = readFileSync(new URL('../src/ui/emblem-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /EMBLEMS/);
});
