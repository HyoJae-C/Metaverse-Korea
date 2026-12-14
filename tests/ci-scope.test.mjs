// scripts/ci-scope.mjs: which PRs may skip the long e2e step in CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { scope, roomOf, SHARED } from '../scripts/ci-scope.mjs';

test('escape rooms\' own files skip the long e2e and walk into the rooms', () => {
  assert.deepEqual(scope([
    'src/game/escape-jewel-closeup.js', 'src/core/escape-jewel-rules.js', 'src/i18n/escape/jewel/ko.js',
    'tests/escape-jewel.test.mjs', 'tests/e2e/escape-jewel.mjs', 'supabase/137_escape_jewel_torch.sql', 'src/data/news.js',
  ]), { full: false, escape: true });
  assert.deepEqual(scope(['src/core/escape-press.js']), { full: false, escape: true });
  assert.deepEqual(scope(['src/i18n/escape/gangnam.js', 'src/game/escape-seongsu-ui.js', 'supabase/132_escape_solo_way.sql']), { full: false, escape: true });
  assert.deepEqual(scope(['tests/e2e/escape-smoke.mjs']), { full: false, escape: true });
});

test('shared escape files and anything else run the whole suite', () => {
  for (const f of SHARED) assert.deepEqual(scope([f]), { full: true, escape: true }, f);
  assert.deepEqual(scope(['src/game/escape-study-ui.js', 'src/core/interior.js']), { full: true, escape: true });
  for (const f of ['src/main.js', 'src/i18n/ko.js', 'package.json', '.github/workflows/ci.yml', 'scripts/ci-scope.mjs']) assert.deepEqual(scope([f]), { full: true, escape: false }, f);
  assert.equal(scope([]).full, true);
  assert.deepEqual(scope(['src/data/news.js']), { full: false, escape: false });
});

test('every escape file in src/ belongs to a room or is shared', () => {
  for (const dir of ['src/core', 'src/game']) {
    for (const f of readdirSync(dir).filter((n) => n.startsWith('escape-'))) {
      const p = `${dir}/${f}`;
      assert.ok(roomOf(p) || SHARED.has(p), `${p} has no room: add it to SHARED in scripts/ci-scope.mjs, or to its ROOMS`);
    }
  }
});
