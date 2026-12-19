// scripts/ci-scope.mjs: which PRs may skip the long e2e step in CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { scope, roomOf, onlyEscapeStores, SHARED } from '../scripts/ci-scope.mjs';

test('escape rooms\' own files skip the long e2e and walk into the rooms', () => {
  assert.deepEqual(scope([
    'src/game/escape-jewel-closeup.js', 'src/core/escape-jewel-rules.js', 'src/i18n/escape/jewel/ko.js',
    'tests/escape-jewel.test.mjs', 'tests/e2e/escape-jewel.mjs', 'supabase/137_escape_jewel_torch.sql', 'src/data/news.js',
  ]), { full: false, escape: true });
  assert.deepEqual(scope(['src/core/escape-press.js']), { full: false, escape: true });
  assert.deepEqual(scope(['src/i18n/escape/gangnam.js', 'src/game/escape-seongsu-ui.js', 'supabase/132_escape_solo_way.sql']), { full: false, escape: true });
  assert.deepEqual(scope(['tests/e2e/escape-cheshire-two.mjs']), { full: false, escape: true });
  assert.deepEqual(scope(['tests/e2e/escape-smoke.mjs']), { full: false, escape: true });
});

test('the files all rooms share walk into the rooms, without the long e2e', () => {
  for (const f of SHARED) assert.deepEqual(scope([f]), { full: false, escape: true }, f);
});

test('a shop list counts as the escape rooms\' only when no other shop changed', () => {
  const f = 'public/regions/another-seoul/stores.json', list = (...stores) => JSON.stringify({ region: 'x', stores });
  const room = { id: 'a', escapeRoom: 'cheshire' }, shop = { id: 'b', at: [1, 2] };
  assert.ok(onlyEscapeStores(list(room, shop), list({ ...room, at: [3, 4] }, shop)));
  assert.ok(onlyEscapeStores(list(shop), list(room, shop)));
  assert.ok(!onlyEscapeStores(list(room, shop), list(room, { ...shop, at: [1, 3] })));
  assert.ok(!onlyEscapeStores(list(room, shop), list(room)));
  assert.deepEqual(scope([f], new Set(), new Set([f])), { full: false, escape: true });
  assert.equal(scope([f]).full, true);
});

test('anything else runs the whole suite', () => {
  assert.deepEqual(scope(['src/game/escape-study-ui.js', 'src/core/interior.js']), { full: true, escape: true });
  for (const f of ['src/main.js', 'src/i18n/ko.js', 'package.json', '.github/workflows/ci.yml']) assert.deepEqual(scope([f]), { full: true, escape: false }, f);
  assert.equal(scope([]).full, true);
  assert.deepEqual(scope(['src/data/news.js']), { full: false, escape: false });
});

test('files no end-to-end test can see skip it', () => {
  const none = { full: false, escape: false };
  for (const f of ['src/data/news-next/player-level.js', 'docs/WORLD.md', 'src/data/news-next/README.md',
    'supabase/150_player_level.sql', 'tests/player-level.test.mjs']) assert.deepEqual(scope([f]), none, f);
  // UI strings: only new lines are harmless; a changed or removed line may be
  // the text a test waits for.
  const added = new Set(['src/i18n/en.js', 'src/i18n/ko.js', 'src/i18n/people/ja.js']);
  assert.deepEqual(scope(['src/i18n/en.js', 'src/i18n/ko.js', 'src/i18n/people/ja.js'], added), none);
  assert.deepEqual(scope(['src/i18n/en.js', 'src/i18n/fr.js'], added), { full: true, escape: false });
  assert.deepEqual(scope(['src/i18n/languages.js'], new Set(['src/i18n/languages.js'])), { full: true, escape: false });
  assert.deepEqual(scope(['src/i18n/en.js', 'src/game/escape-jewel-ui.js'], added), { full: false, escape: true });
  // e2e scripts and anything that runs still count.
  for (const f of ['tests/e2e/gifts.mjs', 'tests/css-stub.mjs', 'src/style.css']) assert.equal(scope([f]).full, true, f);
});

test('every escape file in src/ belongs to a room or is shared', () => {
  for (const dir of ['src/core', 'src/game']) {
    for (const f of readdirSync(dir).filter((n) => n.startsWith('escape-'))) {
      const p = `${dir}/${f}`;
      assert.ok(roomOf(p) || SHARED.has(p), `${p} has no room: add it to SHARED in scripts/ci-scope.mjs, or to its ROOMS`);
    }
  }
});

test('a PR touching Seoul Outing\'s people or the map they stand on plays the story bot', async () => {
  const { isStory } = await import('../scripts/ci-scope.mjs');
  for (const f of ['src/core/first-steps.js', 'src/game/today-people.js', 'src/i18n/people/ko.js', 'public/regions/another-seoul/stores.json', 'public/regions/another-seoul/zones.json']) assert.ok(isStory(f), f);
  for (const f of ['src/game/escape-press.js', 'src/i18n/ko.js', 'src/data/news.js', 'README.md']) assert.ok(!isStory(f), f);
});
