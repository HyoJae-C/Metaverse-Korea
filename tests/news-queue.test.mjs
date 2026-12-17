// The MODU NEWS queue (src/data/news-next/) and scripts/news-gather.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatNews, gather, headOf, readQueue, MAX_NEWS } from '../scripts/news-gather.mjs';
import { NEWS } from '../src/data/news.js';
import { LANGUAGES } from '../src/i18n/languages.js';

test('queued news lines are complete, like the ones on the TVs', async () => {
  for (const { file, news: n } of await readQueue()) {
    assert.match(n?.d ?? '', /^\d{4}-\d\d-\d\d$/, file);
    assert.ok(n.e, file);
    for (const { code } of LANGUAGES) if (code !== 'zht') assert.ok(n.t[code]?.length > 5 && n.t[code].length <= 110, `${file} ${code}`);
  }
});

test('gathering rewrites news.js exactly as it is kept', () => {
  const text = readFileSync(new URL('../src/data/news.js', import.meta.url), 'utf8');
  assert.equal(formatNews(headOf(text), NEWS), text);
});

test('gathering puts queued lines on top, newest first, and keeps 12', () => {
  const old = Array.from({ length: 12 }, (_, i) => ({ d: `2026-12-${String(12 - i).padStart(2, '0')}`, e: '·', t: { en: `old ${i}` } }));
  const list = gather(old, [{ d: '2026-12-14', e: 'a', t: { en: 'a' } }, { d: '2026-12-16', e: 'b', t: { en: 'b' } }, { d: '2026-12-12', e: 'c', t: { en: 'c' } }]);
  assert.equal(list.length, MAX_NEWS);
  assert.deepEqual(list.slice(0, 4).map((n) => n.t.en), ['b', 'a', 'c', 'old 0']);
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].d >= list[i].d);
});
