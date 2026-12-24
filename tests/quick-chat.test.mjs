import test from 'node:test';
import assert from 'node:assert/strict';
import { QUICK_LINES, quickMsg, parseQuick } from '../src/data/quick-chat.js';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar'];

test('quick chat: every line has its words in every language, and nothing else', async () => {
  const keys = ['qc.open', ...QUICK_LINES.map((l) => 'qc.' + l.id)].sort();
  for (const l of LANGS) {
    const words = (await import(`../src/i18n/quick-chat/${l}.js`)).default;
    assert.deepEqual(Object.keys(words).sort(), keys, l);
    for (const k of keys) assert.ok(words[k].trim().length > 0 && words[k].length <= 24, `${l} ${k}`);
  }
});

test('quick chat: only the id goes over the network, unknown ids are ignored', () => {
  assert.equal(new Set(QUICK_LINES.map((l) => l.id)).size, QUICK_LINES.length);
  for (const l of QUICK_LINES) assert.equal(parseQuick(quickMsg(l.id)), l);
  assert.equal(parseQuick('qc:nope'), null);
  assert.equal(parseQuick('wave'), null);
});
