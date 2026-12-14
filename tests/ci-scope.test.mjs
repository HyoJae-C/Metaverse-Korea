// scripts/ci-scope.mjs: which PRs may skip the long e2e step in CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scope, roomOf } from '../scripts/ci-scope.mjs';

test('one room\'s own files skip the long e2e and run that room', () => {
  assert.deepEqual(scope([
    'src/game/escape-jewel-closeup.js', 'src/core/escape-jewel-rules.js', 'src/i18n/escape/jewel/ko.js',
    'tests/escape-jewel.test.mjs', 'supabase/137_escape_jewel_torch.sql', 'src/data/news.js',
  ]), { full: false, rooms: ['escape-jewel'] });
  assert.deepEqual(scope(['src/core/escape-press.js']), { full: false, rooms: ['escape-room'] });
  assert.deepEqual(scope(['src/i18n/escape/gangnam.js', 'src/game/escape-seongsu-ui.js']).full, false);
});

test('a SQL file for every room runs the first room', () => {
  assert.deepEqual(scope(['supabase/132_escape_solo_way.sql']), { full: false, rooms: ['escape-room'] });
});

test('shared escape files and anything else run the whole suite', () => {
  for (const f of ['src/game/escape-room.js', 'src/core/escape-rules.js', 'src/game/escape-book.js', 'src/game/escape-closeup.js']) {
    assert.equal(scope([f]).full, true, f);
    assert.ok(scope([f]).rooms.includes('escape-room'), f);
  }
  assert.deepEqual(scope(['src/game/escape-study-ui.js', 'src/core/interior.js']), { full: true, rooms: ['escape-study'] });
  assert.equal(scope(['src/main.js']).full, true);
  assert.equal(scope(['src/i18n/ko.js']).full, true);
  assert.equal(scope(['package.json']).full, true);
  assert.equal(scope(['.github/workflows/ci.yml']).full, true);
  assert.equal(scope([]).full, true);
});

test('every room file in the repository belongs to a room or is shared', async () => {
  const { readdirSync } = await import('node:fs');
  for (const dir of ['src/core', 'src/game']) {
    for (const f of readdirSync(dir).filter((n) => n.startsWith('escape-'))) {
      const p = `${dir}/${f}`;
      const r = roomOf(p);
      assert.ok(r || ['src/game/escape-room.js', 'src/game/escape-book.js', 'src/game/escape-closeup.js', 'src/core/escape-rules.js'].includes(p), `${p} has no room: add it to SHARED or name it escape-<room>-…`);
    }
  }
  for (const f of readdirSync('tests/e2e').filter((n) => n.startsWith('escape-'))) assert.ok(roomOf(`tests/e2e/${f}`), f);
});
