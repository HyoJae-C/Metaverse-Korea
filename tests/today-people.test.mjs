import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGES, FAMOUS, GIVEN, PEOPLE_PAY, PEOPLE_PER_DAY, STORIES, SURNAMES, TodayPeople, nameFor, peopleFor, taskNeed } from '../src/core/today-people.js';
import { seededRandom } from '../src/core/geom.js';
import { HAIR_STYLES, PALETTES } from '../src/data/appearance.js';

const ZONES = ['A-1', 'A-2', 'A-3', 'A-4', 'A-7', 'B-1', 'B-2', 'B-3', 'E-1', 'E-2', 'F-2', 'G-1', 'G-3', 'K-1', 'K-2'];
const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar'];
const store = () => { const s = {}; return { getItem: (k) => s[k] ?? null, setItem: (k, v) => { s[k] = String(v); } }; };
const wallet = () => ({ coins: 0, ops: [], add(n, _note, opt) { this.coins += n; this.ops.push(opt); } });

test('each day has three people, the same for everyone, different the next day', () => {
  const a = peopleFor('2026-12-15', ZONES), b = peopleFor('2026-12-15', ZONES);
  assert.deepEqual(a, b);
  assert.equal(a.length, PEOPLE_PER_DAY);
  assert.equal(new Set(a.map((p) => p.story)).size, PEOPLE_PER_DAY, 'five different stories');
  assert.equal(new Set(a.map((p) => p.name)).size, PEOPLE_PER_DAY, 'five different names');
  for (let d = 1; d <= 200; d++) { const day = peopleFor('n' + d, ZONES); assert.equal(new Set(day.map((p) => p.name.slice(1))).size, PEOPLE_PER_DAY, 'no given name twice a day'); assert.equal(new Set(day.map((p) => p.name[0])).size, PEOPLE_PER_DAY, 'no surname twice a day'); }
  assert.equal(new Set(a.map((p) => p.zone)).size, PEOPLE_PER_DAY, 'five different places');
  assert.notDeepEqual(peopleFor('2026-12-16', ZONES).map((p) => p.name), a.map((p) => p.name));
});

test('names: a common surname and a given name of their age, never a famous one, nobody on the balloon', () => {
  const surnames = new Set(SURNAMES.map((s) => s[0]));
  for (let d = 1; d <= 400; d++) {
    for (const p of peopleFor('day-' + d, ZONES)) {
      const s = STORIES.find((x) => x.id === p.story);
      assert.ok(surnames.has(p.name[0]), p.name);
      assert.ok(Object.hasOwn(GIVEN[s.who[0]][p.g], p.name.slice(1)), `${p.name} fits ${s.who[0]} ${p.g}`);
      assert.ok(!FAMOUS.has(p.name), p.name);
      assert.match(p.roman, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
      assert.ok(p.age >= AGES[s.who[0]][0] && p.age <= AGES[s.who[0]][1]);
      assert.ok(HAIR_STYLES.includes(p.hairStyle) && Object.hasOwn(PALETTES.hair, p.hair), `${p.hairStyle} ${p.hair}`);
      assert.notEqual(p.zone, 'K-2');
      assert.ok(ZONES.includes(p.zone));
      if (s.who[1]) assert.equal(p.g, s.who[1]);
    }
  }
  // A famous full name is skipped even when the dice land on it.
  const r = seededRandom('x');
  for (let i = 0; i < 2000; i++) assert.ok(!FAMOUS.has(nameFor(r, 'mid', 'm').ko));
});

test('every story has three favours and all its words in every language', async () => {
  const packs = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await import(`../src/i18n/people/${l}.js`)).default])));
  const keys = Object.keys(packs.en);
  for (const s of STORIES) {
    assert.equal(s.tasks.length, 3, s.id);
    for (const k of ['clue', 'q', 'a0', 'a1', 'a2', 'r0', 'r1', 'r2', 'done', 'f0', 'f1', 'f2', 'e0', 'e1', 'e2']) assert.ok(packs.en[`people.${s.id}.${k}`], `${s.id}.${k}`);
    assert.match(packs.en[`people.${s.id}.clue`], /\{place\}/);
    for (const task of s.tasks) {
      const key = task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'visit' ? 'people.task.visit.' + task.c : 'people.task.' + task.t;
      assert.ok(packs.en[key], key);
    }
  }
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(packs[l]).sort(), keys.slice().sort(), l);
    for (const k of keys) {
      assert.ok(packs[l][k], `${l} ${k}`);
      assert.deepEqual((packs[l][k].match(/\{\w+\}/g) || []).sort(), (packs.en[k].match(/\{\w+\}/g) || []).sort(), `${l} ${k}`);
    }
  }
});

test('find, answer, do the favour, say goodbye: paid once, on the mission reward', () => {
  const w = wallet(), st = store();
  const q = new TodayPeople(w, ZONES, () => '2026-12-15', st);
  for (const p of q.people) {
    const s = STORIES.find((x) => x.id === p.story);
    const a = p.i % 3, task = s.tasks[a];
    assert.equal(q.finish(p.i, 0), 0, 'nothing before the favour');
    assert.deepEqual(q.answer(p.i, a), task);
    assert.equal(q.answer(p.i, (a + 1) % 3), null, 'one answer only');
    assert.equal(q.ready(p.i), false);
    if (task.t === 'bring') {
      assert.equal(q.ready(p.i, 'book'), false);
      assert.equal(q.finish(p.i, 1, task.k), PEOPLE_PAY);
    } else {
      for (let k = 0; k < taskNeed(task); k++) q.record(task.t, task.c || null);
      assert.equal(q.ready(p.i), true, `${s.id} ${task.t}`);
      assert.equal(q.finish(p.i, 1), PEOPLE_PAY);
    }
    assert.equal(q.finish(p.i, 1, task.k), 0, 'once');
  }
  assert.equal(w.coins, PEOPLE_PAY * PEOPLE_PER_DAY);
  assert.ok(q.allDone());
  assert.deepEqual(w.ops[0], { r: 'mission', once: 'people:2026-12-15:0' });
  // The same browser later that day: still done. The next day: five new people.
  const again = new TodayPeople(w, ZONES, () => '2026-12-15', st);
  assert.ok(again.allDone());
  const next = new TodayPeople(w, ZONES, () => '2026-12-16', st);
  assert.equal(next.doneCount(), 0);
});

test('a visit counts only in the right kind of shop, a delivery is a shift', () => {
  const day = (() => { for (let d = 1; d < 200; d++) if (peopleFor('d' + d, ZONES).some((p) => p.story === 'rider') && peopleFor('d' + d, ZONES).some((p) => p.story === 'gift')) return 'd' + d; })();
  const q = new TodayPeople(wallet(), ZONES, () => day, store());
  const rider = q.people.find((p) => p.story === 'rider'), gift = q.people.find((p) => p.story === 'gift');
  q.answer(rider.i, 0); // a shift
  q.answer(gift.i, 0); // a clothes shop
  q.record('visit', 'cafe');
  assert.equal(q.ready(gift.i), false);
  q.record('visit', 'fashion');
  assert.equal(q.ready(gift.i), true);
  q.record('delivery');
  assert.equal(q.ready(rider.i), true);
});
