import test from 'node:test';
import assert from 'node:assert/strict';
import { splitLanguages, PACKED } from '../scripts/lang-split.mjs';
import { $T, fillLanguage } from '../src/core/lang-fill.js';

const run = (code) => {
  const r = splitLanguages(code, new Map(), 'lf');
  if (!r) return null;
  const body = r.code.replace(/^import .*\n/, '');
  return { r, X: new Function('__lt', body + '\nreturn X;')($T) };
};

test('lang packs: a top-level table keeps en/ko/ja/zh, the other seven go to the packs', () => {
  const { r, X } = run(`const X = { hi: { en: 'Hi', ko: '안녕', ja: 'やあ', zh: '你好', es: 'Hola', fr: 'Salut', pt: \`Oi\`, ar: 'مرحبا' }, n: 3 };`);
  assert.deepEqual(Object.keys(X.hi).sort(), ['en', 'ja', 'ko', 'zh']);
  const id = Object.keys(r.packs.es)[0];
  assert.equal(r.packs.es[id], 'Hola');
  assert.equal(r.packs.pt[id], 'Oi');
  assert.equal(r.packs.th, undefined);
  for (const l of PACKED) fillLanguage(l, null);
  // The language in use comes back on the table; another one moves it.
  fillLanguage('es', r.packs.es);
  assert.equal(X.hi.es, 'Hola');
  fillLanguage('fr', r.packs.fr);
  assert.equal(X.hi.es, undefined);
  assert.equal(X.hi.fr, 'Salut');
  fillLanguage('ko', null);
  assert.equal(X.hi.fr, undefined);
  assert.equal(X.n, 3);
});

test('lang packs: tables inside functions, with ${} or with spreads stay whole', () => {
  assert.equal(splitLanguages(`function f() { return { en: 'a', es: 'b', fr: 'c' }; }`), null);
  assert.equal(splitLanguages('const X = { en: `a ${1}`, es: \'b\', fr: \'c\' };'), null);
  assert.equal(splitLanguages(`const X = { ...Y, en: 'a', es: 'b', fr: 'c' };`), null);
  assert.equal(splitLanguages(`const X = { en: 'a', es: 'b' };`), null); // (one language: not worth it)
  const r = splitLanguages('const X = { en: \'a\', es: `b ${1}`, fr: \'c\', id: \'d\' };');
  assert.match(r.code, /es: `b \$\{1\}`/); // (a template with ${} stays in the code)
});

test('lang packs: two different tables never share an id', () => {
  const ids = new Map();
  const a = splitLanguages(`const A = { en: 'x', es: 'y', fr: 'z' };`, ids);
  const b = splitLanguages(`const B = { en: 'x', es: 'y2', fr: 'z' };`, ids);
  assert.notEqual(Object.keys(a.packs.es)[0], Object.keys(b.packs.es)[0]);
});
