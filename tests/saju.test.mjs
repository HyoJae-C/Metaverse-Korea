// The saju shops: the four pillars against another almanac (rows made with the
// lunar_python package, 11:00 there, noon in Korea), and the words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BRANCHES, STEMS, branchOf, fourPillars, readSaju, relation, stemOf, sunLongitude } from '../src/core/saju.js';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
const words = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await import(`../src/i18n/saju/${l}.js`)).default])));
const name = (c) => STEMS[stemOf(c)] + BRANCHES[branchOf(c)];
const ALMANAC = [
  [2023, 2, 5, "癸卯 甲寅 甲午 庚午"],
  [1930, 2, 6, "庚午 戊寅 丁亥 丙午"],
  [2005, 2, 6, "乙酉 戊寅 辛酉 甲午"],
  [1984, 2, 3, "癸亥 乙丑 丁卯 丙午"],
  [1978, 2, 3, "丁巳 癸丑 丙申 甲午"],
  [1964, 2, 6, "甲辰 丙寅 乙酉 壬午"],
  [2005, 5, 24, "乙酉 辛巳 戊申 戊午"],
  [1971, 12, 27, "辛亥 庚子 丙戌 甲午"],
  [2020, 11, 17, "庚子 丁亥 甲子 庚午"],
  [1929, 8, 25, "己巳 壬申 壬寅 丙午"],
  [1957, 11, 2, "丁酉 庚戌 戊寅 戊午"],
  [1946, 2, 12, "丙戌 庚寅 丁巳 丙午"],
  [1986, 4, 13, "丙寅 壬辰 丁亥 丙午"],
  [1995, 2, 19, "乙亥 戊寅 辛巳 甲午"],
  [1957, 1, 24, "丙申 辛丑 丙申 甲午"],
  [1953, 7, 9, "癸巳 己未 辛酉 甲午"],
];

test('the eight letters are the almanac\'s, before and after the year turns at 입춘 too', () => {
  for (const [y, m, d, want] of ALMANAC) { const p = fourPillars({ y, m, d }, 6); assert.equal([p.year, p.month, p.day, p.hour].map(name).join(' '), want, `${y}-${m}-${d}`); }
});

test('the hour: 23:30 is already the next day, and not knowing it leaves the rest as it is', () => {
  const late = fourPillars({ y: 2000, m: 5, d: 20 }, 12), next = fourPillars({ y: 2000, m: 5, d: 21 }, 0), none = fourPillars({ y: 2000, m: 5, d: 21 });
  assert.deepEqual([late.day, late.hour], [next.day, next.hour]);
  assert.deepEqual([none.day, none.month, none.year, none.hour], [next.day, next.month, next.year, null]);
  assert.ok(Math.abs(sunLongitude(Date.UTC(2026, 2, 20, 14, 46)) - 360) < 0.02 || sunLongitude(Date.UTC(2026, 2, 20, 14, 46)) < 0.02); // (the spring equinox)
});

test('a reading has a line for everything', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((e) => relation(0, e)), [0, 1, 2, 3, 4]);
  assert.equal(relation(4, 0), 1); // (water feeds wood)
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const t = new Date(Date.UTC(1950, 0, 1 + i * 67)), hour = i % 14 === 13 ? null : i % 14;
    const r = readSaju(fourPillars({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }, hour), 2027);
    assert.equal(r.count.reduce((a, b) => a + b), hour == null ? 6 : 8);
    assert.ok(words.ko.stems[r.me] && words.ko.most[r.most] && words.ko.least[r.least] && words.ko.years[r.year] && r.most !== r.least);
    assert.ok(r.life.every((v, k) => (k === 3 && hour == null ? v === null : words.ko.life[v])));
    seen.add(JSON.stringify(r));
  }
  assert.ok(seen.size > 380, `${seen.size} different readings of 400`);
});

test('every language has every word, with the same blanks', () => {
  const holes = (v) => [...String(v).matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(words[l]), Object.keys(words.en), l);
    for (const [k, v] of Object.entries(words.en)) {
      const o = words[l][k];
      if (Array.isArray(v)) { assert.equal(o.length, v.length, l + k); assert.ok(o.every((x) => x.trim()), l + k); } else { assert.ok(o.trim(), l + k); assert.equal(holes(o), holes(v), `${l} ${k}`); }
    }
  }
});
