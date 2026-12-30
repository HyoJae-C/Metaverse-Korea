import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGULAR_ICON } from '../src/game/regular-errands.js';
import { REGULAR_LV } from '../src/game/daily.js';
import { STRINGS } from '../src/i18n/strings.js';

const sql = readFileSync(new URL('../supabase/166_regular_errands.sql', import.meta.url), 'utf8');
const codes = [...sql.matchAll(/^\s+\('(\w+)',\s+'(\w+)',\s+(null|'[^']*'),\s*(\d+),\s*(\d+),\s*(\d+),/gm)].map((m) => ({ code: m[1], kind: m[2], ref: m[3], n: [+m[4], +m[5], +m[6]] }));

test('every errand the server can put up has an icon and words in every language', () => {
  assert.ok(codes.length >= 6, 'kinds read from SQL 166');
  assert.deepEqual(codes.map((c) => c.code).sort(), Object.keys(REGULAR_ICON).sort());
  for (const [lang, s] of Object.entries(STRINGS)) {
    for (const k of ['title', 'hint', 'claim', 'swap', 'swapWait', 'got', 'fail']) assert.ok(s['regular.' + k], lang + ' regular.' + k);
    for (const c of codes) assert.match(s['regular.k.' + c.code] || '', /\{n\}/, lang + ' ' + c.code);
  }
});

test('errands count only repeat play: no walking, pet bond, escape rooms, golf or plain fish', () => {
  for (const c of codes) {
    assert.ok(!['walk', 'pet', 'escape', 'fish', 'first_step', 'regular'].includes(c.kind), c.code);
    assert.ok(!/golf/.test(c.ref), c.code);
    assert.ok(c.n[0] <= c.n[1] && c.n[1] <= c.n[2], c.code + ' grows with level');
  }
});

test('the game and the server open it at the same level, and pay 60 · 90 · 120', () => {
  assert.equal(REGULAR_LV, 45);
  assert.match(sql, /v_lv < 45/);
  assert.match(sql, /array\[60, 90, 120\]/);
  assert.match(sql, /p_lv >= 80 then 3 when p_lv >= 60 then 2/);
});

test('169: every cooking round counts, and a word counts when it moves up a step', () => {
  const fix = readFileSync(new URL('../supabase/169_regular_errands_count.sql', import.meta.url), 'utf8');
  const refs = fix.match(/ref_like = '([^']+)'/)[1].split('|').map((r) => r.replace(':%', ''));
  const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  for (const f of ['ui/kimchi-ui.js', 'ui/japchae-ui.js', 'ui/kimbap-ui.js', 'ui/cook-class-ui.js', 'ui/pocha-ui.js', 'ui/ramen-ui.js', 'game/grill-table.js']) {
    const kind = src(f).match(/xpPlay\('(\w+)'\)/)?.[1];
    assert.ok(refs.includes(kind), f + ' counts: ' + kind);
  }
  assert.match(fix, /xp_kind = 'word_step'/);
});
