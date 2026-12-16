import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LocalBoard, SupabaseBoard, reportContent } from '../src/core/board.js';
import { LocalSquareTree, SupabaseSquareTree, WISHES } from '../src/core/square-tree.js';
import { STRINGS } from '../src/i18n/strings.js';
import { placeLabel } from '../src/admin/chat-panel.js';

const mem = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); } }; };
const sql = readFileSync(new URL('../supabase/142_report_posts.sql', import.meta.url), 'utf8');
const fakeClient = (reply) => {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push([name, args]); return reply; } };
};

test('the server knows the tree\'s wishes in the same order', () => {
  const list = sql.match(/wishes text\[\] := array\[([\s\S]*?)\];/)[1].match(/'([^']*)'/g).map((s) => s.slice(1, -1));
  assert.deepEqual(list, WISHES.map((w) => w.ko));
});

test('the SQL: report_content for posts and ornaments, the operator\'s hide, the reports list', () => {
  assert.match(sql, /function public\.report_content\(p_kind text, p_ref bigint\)/);
  assert.match(sql, /grant execute on function public\.report_content\(text, bigint\) to authenticated/);
  assert.match(sql, /p\.board = 'free' and not p\.deleted/, 'only free-board posts, not inquiries');
  assert.match(sql, /who = me then return 'invalid'/, 'not your own');
  assert.match(sql, />= 20 then\s+return 'rate'/, 'the same 20 a day as 111');
  assert.match(sql, /function public\.ops_set_reported_hidden\(report_id bigint, on_off boolean\)/);
  assert.match(sql, /perform public\.ops_check\(\);\s+select \* into r/);
  assert.match(sql, /function public\.ops_reports\(before_at timestamptz default null, lim int default 200\)/);
});

test('the game sends a board report and reads the answer', async () => {
  const c = fakeClient({ data: 'ok', error: null });
  assert.equal(await new SupabaseBoard(c, 'me').report('12'), 'ok');
  assert.deepEqual(c.calls, [['report_content', { p_kind: 'board', p_ref: 12 }]]);
  assert.equal(await reportContent(fakeClient({ data: 'rate', error: null }), 'board', 1), 'rate');
  assert.equal(await reportContent(fakeClient({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }), 'board', 1), 'missing');
  assert.equal(await reportContent(fakeClient({ data: null, error: { code: '08000', message: 'fetch failed' } }), 'board', 1), 'network');
});

test('ornaments: someone else\'s goes to the server, mine is refused here', async () => {
  const c = fakeClient({ data: 'ok', error: null });
  const st = new SupabaseSquareTree({ client: c });
  st.mine.add(5);
  assert.equal(await st.report(5), 'invalid');
  assert.equal(await st.report(6), 'ok');
  assert.deepEqual(c.calls, [['report_content', { p_kind: 'tree', p_ref: 6 }]]);
});

test('local play: your own post or ornament can\'t be reported', async () => {
  const b = new LocalBoard(mem(), 'u1');
  const { post } = await b.post('free', 'A', 'hello');
  assert.equal(await b.report(post.id), 'invalid');
  const tr = new LocalSquareTree(mem());
  const { ornament } = await tr.hang({ requestId: 'r1', shape: 0, color: 0, wish: 0, name: 'A' });
  assert.equal(await tr.report(ornament.id), 'invalid');
});

test('the operator page says what was reported', () => {
  assert.equal(placeLabel({ kind: 'report', toName: 'B', place: 'board' }), '🚩 reported by B · 📋 Free board post');
  assert.equal(placeLabel({ kind: 'report', toName: 'B', place: 'tree' }), '🚩 reported by B · 🎄 Tree ornament');
  assert.equal(placeLabel({ kind: 'report', toName: 'B', place: 'friend' }), '🚩 reported by B');
});

test('every new string is in every language', () => {
  const keys = ['report.btn', 'report.postAsk', 'report.treeAsk', 'report.done', 'report.rate', 'report.missing', 'report.network', 'report.back', 'sqtree.report', 'sqtree.reportWho', 'sqtree.noOthers'];
  for (const [lang, d] of Object.entries(STRINGS)) {
    for (const k of keys) assert.ok(d[k], `${lang} ${k}`);
    assert.ok(d['report.treeAsk'].includes('{name}'), lang);
  }
});
