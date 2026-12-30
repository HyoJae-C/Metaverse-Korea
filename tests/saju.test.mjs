// The saju shops: the four pillars against another almanac (rows made with the
// lunar_python package, 11:00 there, noon in Korea), and the words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BRANCHES, STEMS, branchBond, branchOf, fourPillars, monthLuck, readSaju, relation, specialStars, stemOf, sunLongitude } from '../src/core/saju.js';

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
  const seen = new Set(), kinds = [0, 0, 0];
  let lone = 0;
  for (let i = 0; i < 400; i++) {
    const t = new Date(Date.UTC(1950, 0, 1 + i * 67)), hour = i % 14 === 13 ? null : i % 14;
    const r = readSaju(fourPillars({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }, hour), 2027);
    assert.equal(r.count.reduce((a, b) => a + b), hour == null ? 6 : 8);
    assert.ok(words.ko.stems[r.me] && words.ko.most[r.most] && words.ko.least[r.least] && words.ko.years[r.year] && r.most !== r.least);
    assert.ok(r.life.every((v, k) => (k === 3 && hour == null ? v === null : words.ko.life[k * 5 + v])));
    assert.ok(words.ko.animals[r.animal] && words.ko.strength[r.strength] && words.ko.love[r.love] && words.ko.harmony[r.harmony] && r.stars.every((x) => words.ko.stars[x]));
    assert.ok(r.areas.length === 5 && r.areas.every((v, k) => words.ko.areas[k * 3 + v]));
    assert.ok(r.months.length === 12 && r.months.every((m) => words.ko.tips[m.rel] && m.luck >= 1 && m.luck <= 5) && new Set(r.months.map((m) => m.luck)).size > 1);
    kinds[r.strength]++; lone += r.stars.length ? 0 : 1;
    seen.add(JSON.stringify(r));
  }
  assert.ok(seen.size > 380, `${seen.size} different readings of 400`);
  assert.ok(kinds.every((n) => n > 60), `gentle, balanced, strong: ${kinds}`);
  assert.ok(lone > 5 && lone < 200, `${lone} of 400 with no special star`);
});

const pillar = (t) => { for (let c = 0; c < 60; c++) if (name(c) === t) return c; throw new Error(t); };
test('clashes, friends and special stars are the traditional ones', () => {
  const b = (t) => BRANCHES.indexOf(t);
  for (const t of ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']) assert.equal(branchBond(b(t[0]), b(t[1])), 0, t);
  for (const t of ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未', '申子', '子辰', '寅午', '午戌', '巳酉', '亥卯', '卯未']) { assert.equal(branchBond(b(t[0]), b(t[1])), 2, t); assert.equal(branchBond(b(t[1]), b(t[0])), 2, t); }
  assert.equal(branchBond(0, 0), 1); assert.equal(branchBond(b('子'), b('寅')), 1);
  const stars = (year, month, day, hour) => specialStars({ year: pillar(year), month: pillar(month), day: pillar(day), hour: hour ? pillar(hour) : null });
  assert.deepEqual(stars('甲子', '癸酉', '甲子'), [0]); // 申子辰: 도화 at 酉
  assert.deepEqual(stars('甲子', '丙寅', '甲子'), [1]); // … 역마 at 寅
  assert.deepEqual(stars('甲子', '丁丑', '甲子'), [2]); // a 甲 day: 귀인 at 丑 and 未
  assert.deepEqual(stars('甲子', '戊辰', '甲子'), [3]); // … 화개 at 辰
  assert.deepEqual(stars('甲寅', '丁卯', '丙寅', '戊戌'), [0, 3]); // 寅午戌: 卯 and 戌
});

test('the months: 2027 (丁未) begins with 壬寅 in February', () => {
  const m = monthLuck(pillar('甲子'), 1, 2027); // 甲 is wood; 壬 is water, which feeds it
  assert.equal(m[0].rel, 4);
  assert.equal(m[2].rel, 0); // April: 甲辰
  assert.equal(m[4].luck, 2 + 1 + 1 - 1); // June: 丙午, fire twice, but 午 clashes with 子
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
