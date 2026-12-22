// Weekly titles (core/titles.js, supabase/103_weekly_titles.sql).
import test from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, weekEnd, TitleCheck, TITLE_IDS, nameKey } from '../src/core/titles.js';
import { sanitizeLook } from '../src/data/appearance.js';
import { EN } from '../src/i18n/en.js';
import { STRINGS } from '../src/i18n/strings.js';

const kst = (s) => Date.parse(s + '+09:00');

test('a week runs from Wednesday 06:00 Korean time to the next', () => {
  assert.equal(weekStart(kst('2026-12-09T06:00:00')), kst('2026-12-09T06:00:00'));
  assert.equal(weekStart(kst('2026-12-09T05:59:59')), kst('2026-12-02T06:00:00'));
  assert.equal(weekStart(kst('2026-12-07T03:00:00')), kst('2026-12-02T06:00:00'));
  assert.equal(weekStart(kst('2026-12-15T23:00:00')), kst('2026-12-09T06:00:00'));
  assert.equal(weekEnd(kst('2026-12-07T03:00:00')), kst('2026-12-09T06:00:00'));
});

test('a name tag shows a title only once the server lists that name', async () => {
  let asked = 0;
  let now = kst('2026-12-07T03:00:00');
  const check = new TitleCheck(async () => { asked++; return { status: 'ok', until: kst('2026-12-09T06:00:00'), job: ['Yo Zi'], student: ['a', 'b'] }; }, () => now);
  assert.equal(await check.has('yozi', 'job'), true); // (as the server compares names)
  assert.equal(await check.has('yozi', 'delivery'), false);
  assert.equal(await check.has('yozi', 'king'), false);
  assert.deepEqual(await check.of('A'), ['student']);
  assert.equal(asked, 1);
  now += 11 * 60e3; // asked again after 10 minutes
  await check.has('a', 'student');
  assert.equal(asked, 2);
  const down = new TitleCheck(async () => { throw new Error('offline'); });
  assert.equal(await down.has('a', 'job'), false);
  assert.equal(nameKey(' Ab C '), 'abc');
});

test('the look keeps a title id, and nothing else, for the server to check', () => {
  assert.equal(sanitizeLook({ ttl: 'student' }).ttl, 'student');
  assert.equal(sanitizeLook({ ttl: 'king of all' }).ttl, undefined);
});

test('every title has its words in every language', () => {
  for (const id of TITLE_IDS) assert.ok(EN['title.' + id], id);
  for (const [lang, s] of Object.entries(STRINGS)) for (const k of [...TITLE_IDS.map((id) => 'title.' + id), 'title.tab', 'rank.board']) assert.ok(s[k], lang + ' ' + k);
});

test('the location report says how we moved once the server takes it, and goes on without it before', async () => {
  const { CloudSave } = await import('../src/core/cloud-save.js');
  const sent = [];
  const make = (has) => {
    const c = new CloudSave(null);
    c.user = { id: 'u' };
    c.client = { rpc: async (fn, args) => { sent.push(args); return 'p_move' in args && !has ? { error: { code: 'PGRST202' } } : {}; } };
    return c;
  };
  const spot = { name: 'a', place: 'street', x: 1, z: 2, away: false, move: 'bike' };
  const ready = make(true);
  assert.equal(await ready.reportWhere(spot), true);
  assert.equal(sent.pop().p_move, 'bike');
  const old = make(false);
  assert.equal(await old.reportWhere(spot), true); // (104 not run: sent again without it)
  assert.equal('p_move' in sent.pop(), false);
  await old.reportWhere(spot);
  assert.equal(sent.length, 2); // (and not asked with it again)
});

test('a kept fish goes to the server once it counts them, and stops asking before', async () => {
  const { createWeeklyTitles } = await import('../src/game/weekly-titles.js');
  const sent = [];
  const make = (has) => createWeeklyTitles({ cloud: { client: { rpc: async (fn, args) => { sent.push([fn, args]); return has ? { data: { status: 'ok' } } : { error: { code: 'PGRST202' } }; } } } });
  make(true).landed(4);
  assert.deepEqual(sent.pop(), ['title_fish_landed', { p_rarity: 4, p_auto: false }]);
  const old = make(false);
  old.landed(1, true);
  await new Promise((r) => setTimeout(r, 0));
  old.landed(1, true);
  assert.equal(sent.length, 1); // (104 not run: asked once, then not again)
});

test('the top three of a king wear its medal, on a gold, silver or bronze ribbon', async () => {
  const { titleLine, titleIcon } = await import('../src/core/titles.js');
  const check = new TitleCheck(async () => ({ status: 'ok', until: Date.now() + 1e6, job: ['Ann', 'Bo'], student: ['Ann'], place: { job: { Ann: 1, Bo: 3 } } }));
  assert.equal(await check.rank('bo', 'job'), 3);
  assert.equal(await check.rank('Ann', 'student'), 1);
  assert.equal(await check.rank('Cy', 'job'), 0);
  assert.deepEqual(titleLine('job', 2, 'Part-time King'), { text: '🥈 Part-time King', place: 2 });
  assert.equal(titleIcon('student', 3), '📚'); // (a goal keeps its own icon)
  const old = new TitleCheck(async () => ({ status: 'ok', until: Date.now() + 1e6, job: ['Ann'] }));
  assert.equal(await old.rank('Ann', 'job'), 1); // (before 108: the one holder is number one)
});
