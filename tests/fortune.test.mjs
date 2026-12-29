// The fortune shops: lunar dates, the sums of Tojeong Bigyeol, star signs and
// the words in every language.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { castTojeong, cycleHangul, dayCycle, dayNumber, leapMonthOf, monthNumber, monthsOf, readingYear, toLunar, yearCycle, yearNumber } from '../src/core/tojeong.js';
import { figureOf, matchOf, signOf } from '../src/core/star-match.js';
import { parseStar, starMsg } from '../src/core/star-msg.js';
import { PLACES } from '../src/data/star-places.js';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
const words = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await import(`../src/i18n/fortune/${l}.js`)).default])));

test('solar dates turn into the lunar ones (known New Years, Chuseoks and leap months)', () => {
  for (const [s, l] of [
    [[2024, 2, 10], [2024, 1, 1, false]], [[2025, 1, 29], [2025, 1, 1, false]], [[2026, 2, 17], [2026, 1, 1, false]], [[2027, 2, 7], [2027, 1, 1, false]],
    [[2024, 9, 17], [2024, 8, 15, false]], [[2025, 10, 6], [2025, 8, 15, false]], [[2025, 7, 25], [2025, 6, 1, true]], [[2020, 5, 23], [2020, 4, 1, true]],
  ]) { const r = toLunar(...s); assert.deepEqual([r.y, r.m, r.d, !!r.leap], l, s.join('-')); }
  assert.equal(leapMonthOf(2025), 6);
});

test('Tojeong Bigyeol: the numbers of 甲子 and a whole reading', () => {
  assert.deepEqual([yearNumber(0), monthNumber(0), dayNumber(0)], [20, 18, 18]);
  assert.equal(cycleHangul(yearCycle(2027)), '정미');
  assert.equal(cycleHangul(dayCycle(Date.UTC(2000, 0, 1) / 864e5)), '무오');
  const r = castTojeong({ y: 1995, m: 8, d: 15 }, 2027);
  assert.equal(r.code, '421');
  assert.equal(r.upper.a, 2027 - 1995 + 1); // (Korean age)
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 29; d++) {
    const c = castTojeong({ y: 1960 + m * 4, m, d }, 2027);
    assert.match(c.code, /^[1-8][1-6][1-3]$/);
    const o = monthsOf(c);
    assert.ok(o.levels.length === 12 && o.words.every((w) => words.ko.months[w]) && o.best >= 1 && o.best <= 12);
  }
  assert.equal(readingYear(new Date(2026, 11, 29)), 2027);
  assert.equal(readingYear(new Date(2027, 5, 1)), 2027);
});

test('star signs by their dates, and a match that is the same from both sides', () => {
  assert.deepEqual([signOf(3, 21), signOf(3, 20), signOf(12, 25), signOf(1, 1), signOf(8, 15)], [0, 11, 9, 9, 4]);
  const tiers = [0, 0, 0, 0];
  for (let a = 0; a < 12; a++) for (let b = a; b < 12; b++) {
    const m = matchOf(a, b);
    assert.deepEqual(m, matchOf(b, a));
    assert.ok(m.total > 50 && m.total < 100 && PLACES[m.place]);
    tiers[m.tier]++;
  }
  assert.ok(tiers.every((n) => n >= 10), 'every answer comes up: ' + tiers);
  for (let i = 0; i < 12; i++) { const f = figureOf(i); assert.ok(f.lines.every((l) => l.every((k) => f.stars[k]))); }
});

test('the place to go together is a real one', () => {
  const ids = new Set(JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores.map((s) => s.id));
  for (const id of PLACES) assert.ok(ids.has(id), id);
});

test('a friend is sent the sign and nothing else', () => {
  assert.deepEqual(parseStar(starMsg('ask', 'abc-1', 11)), { verb: 'ask', to: 'abc-1', sign: 11 });
  assert.deepEqual(parseStar(starMsg('no', 'abc-1')), { verb: 'no', to: 'abc-1', sign: null });
  for (const e of ['starm:ask:abc', 'starm:yes:abc:12', 'starm:hi:abc:1', 'tarot:ask:abc:1', null]) assert.equal(parseStar(e), null);
  assert.doesNotMatch(readFileSync(new URL('../src/game/fortune.js', import.meta.url), 'utf8'), /['"`]mk\.\w/); // (what starts "mk." is copied to the account)
});

test('every language has every word, with the same blanks', () => {
  const holes = (v) => [...String(v).matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(words[l]).sort(), Object.keys(words.en).sort(), l);
    for (const [k, v] of Object.entries(words.en)) {
      const o = words[l][k];
      if (Array.isArray(v)) { assert.equal(o.length, v.length, l + k); assert.ok(o.every((x) => x.trim()), l + k); } else { assert.ok(o.trim(), l + k); assert.equal(holes(o), holes(v), `${l} ${k}`); }
    }
  }
});
