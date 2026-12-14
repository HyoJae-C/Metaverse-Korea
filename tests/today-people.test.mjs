import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTFITS, outfitsFor } from '../src/core/today-people.js';
import { AGES, FAMOUS, GIVEN, PEOPLE_PAY, PEOPLE_PAY_MIN, PEOPLE_PER_DAY, STORIES, SURNAMES, TodayPeople, nameFor, payFor, peopleFor, taskNeed } from '../src/core/today-people.js';
import { seededRandom } from '../src/core/geom.js';
import { HAIR_STYLES, MODELS, PALETTES, sanitizeLook } from '../src/data/appearance.js';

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

test('the stories take turns: none comes back before the others had their day', () => {
  const span = Math.floor(STORIES.length / PEOPLE_PER_DAY), start = Math.ceil(Date.UTC(2026, 11, 15) / 864e5 / span) * span;
  for (let round = 0; round < 30; round++) {
    const seen = new Set();
    for (let d = 0; d < span; d++) for (const p of peopleFor(new Date((start + round * span + d) * 864e5).toISOString().slice(0, 10), ZONES)) seen.add(p.story);
    assert.equal(seen.size, span * PEOPLE_PER_DAY, 'round ' + round);
  }
  for (let d = 0; d < 400; d++) {
    const day = (k) => peopleFor(new Date((start + k) * 864e5).toISOString().slice(0, 10), ZONES).map((p) => p.story);
    const a = day(d), b = day(d + 1);
    assert.ok(!a.some((s) => b.includes(s)), 'nobody two days running, day ' + d);
  }
  // Nobody comes back sooner than about half a round.
  const lastSeen = new Map(), gap = Math.floor(span / 2);
  for (let d = 0; d < 400; d++) {
    for (const p of peopleFor(new Date((start + d) * 864e5).toISOString().slice(0, 10), ZONES)) {
      if (lastSeen.has(p.story)) assert.ok(d - lastSeen.get(p.story) >= gap, `${p.story} again after ${d - lastSeen.get(p.story)} days (day ${d})`);
      lastSeen.set(p.story, d);
    }
  }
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
      // Dressed for their age: a real outfit, and the old with silver or ash hair.
      assert.ok(MODELS.includes(p.look.model), p.look.model);
      assert.deepEqual(sanitizeLook(p.look).model, p.look.model);
      if (p.age >= 60) assert.equal(p.look.dye, 'silver', p.name);
      assert.notEqual(p.zone, 'K-2');
      assert.ok(ZONES.includes(p.zone));
      if (s.who[1]) assert.equal(p.g, s.who[1]);
    }
  }
  // A famous full name is skipped even when the dice land on it.
  const r = seededRandom('x');
  for (let i = 0; i < 2000; i++) assert.ok(!FAMOUS.has(nameFor(r, 'mid', 'm').ko));
});

test('every story has three favours and all its words (four languages; the rest whole or in English)', async () => {
  const packs = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await import(`../src/i18n/people/${l}.js`)).default])));
  const keys = Object.keys(packs.en);
  for (const s of STORIES) {
    assert.equal(s.tasks.length, 3, s.id);
    for (const k of ['clue', 'trait', 'q', 'a0', 'a1', 'a2', 'r0', 'r1', 'r2', 'done', ...[0, 1, 2].flatMap((a) => ['q2' + a, ...[0, 1, 2].flatMap((b) => [`b${a}${b}`, `s${a}${b}`, `f${a}${b}`, `e${a}${b}`])])]) assert.ok(packs.en[`people.${s.id}.${k}`], `${s.id}.${k}`);
    assert.match(packs.en[`people.${s.id}.clue`], /\{place\}/);
    assert.equal(s.tasks2.length, 3, s.id);
    s.tasks2.forEach((row, a) => { assert.equal(row.length, 3, s.id); for (const t2 of row) assert.notDeepEqual(t2, s.tasks[a], `${s.id}: the second favour is not the first again`); });
    for (const task of [...s.tasks, ...s.tasks2.flat()]) {
      const key = task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'visit' ? 'people.task.visit.' + task.c : task.t === 'with' ? 'people.task.with.' + task.w : 'people.task.' + task.t;
      assert.ok(packs.en[key], key);
    }
  }
  // Every story is written in Korean, English, Japanese and Chinese. The
  // other languages have all the words around a story, and a story either
  // whole or not at all (it then reads in English).
  const FULL = ['en', 'ko', 'ja', 'zh'];
  const storyOfKey = (k) => STORIES.find((s) => k.startsWith(`people.${s.id}.`))?.id;
  for (const l of LANGS) {
    const mine = Object.keys(packs[l]), told = new Set(mine.map(storyOfKey).filter(Boolean));
    for (const k of mine) assert.ok(k in packs.en, `${l} ${k} is not in English`);
    if (FULL.includes(l)) assert.equal(told.size, STORIES.length, `${l} has every story`);
    for (const k of keys) {
      const id = storyOfKey(k);
      if (id && !told.has(id)) continue;
      assert.ok(packs[l][k], `${l} ${k}`);
      assert.deepEqual((packs[l][k].match(/\{\w+\}/g) || []).sort(), (packs.en[k].match(/\{\w+\}/g) || []).sort(), `${l} ${k}`);
    }
  }
});

test('find, answer, a favour, a second answer, a second favour, goodbye: paid once, by how hard', () => {
  const w = wallet(), st = store();
  const q = new TodayPeople(w, ZONES, () => '2026-12-15', st);
  const doIt = (p, task) => { if (task.t === 'with') { q.record('visit', 'beauty'); assert.equal(q.ready(p.i), false, 'only going there together counts'); if (task.n) { for (let k = 0; k < task.n; k++) q.record(task.w); assert.equal(q.ready(p.i), true, 'counted with them at your side'); } else assert.ok(q.went(p.i, { h: 'bob' })); } else if (task.t !== 'bring') for (let k = 0; k < taskNeed(task); k++) q.record(task.t, task.c || null); };
  let sum = 0;
  for (const p of q.people) {
    const s = STORIES.find((x) => x.id === p.story);
    const a = p.i % 3, b = (p.i + 1) % 3, task = s.tasks[a], task2 = s.tasks2[a][b];
    assert.equal(q.finish(p.i, 0), 0, 'nothing before the favour');
    assert.equal(q.answer2(p.i, b), null, 'no second question before the first');
    assert.deepEqual(q.answer(p.i, a), task);
    assert.equal(q.answer(p.i, (a + 1) % 3), null, 'one answer only');
    assert.equal(q.ready(p.i), false);
    assert.equal(q.answer2(p.i, b), null, 'the first favour first');
    if (task.t === 'bring') assert.equal(q.ready(p.i, 'book'), false);
    doIt(p, task);
    assert.equal(q.ready(p.i, task.k), true, `${s.id} ${task.t}`);
    assert.equal(q.finish(p.i, 1, task.k), 0, 'no pay after one favour');
    assert.equal(q.step(p.i), 1);
    assert.deepEqual(q.answer2(p.i, b, task.k), task2);
    assert.equal(q.step(p.i), 2);
    assert.equal(q.answer2(p.i, (b + 1) % 3, task.k), null, 'one second answer only');
    assert.equal(q.ready(p.i, task2.t === 'bring' ? 'book' : null), false, 'the count starts again');
    doIt(p, task2);
    const pay = payFor(task, task2);
    assert.equal(q.pay(p.i), pay);
    assert.equal(q.finish(p.i, 1, task2.k), pay);
    assert.equal(q.finish(p.i, 1, task2.k), 0, 'once');
    sum += pay;
  }
  assert.equal(w.coins, sum);
  assert.ok(q.allDone());
  assert.deepEqual(w.ops[0], { r: 'mission', once: 'people:2026-12-15:0' });
  // The same browser later that day: still done. The next day: new people.
  const again = new TodayPeople(w, ZONES, () => '2026-12-15', st);
  assert.ok(again.allDone());
  const next = new TodayPeople(w, ZONES, () => '2026-12-16', st);
  assert.equal(next.doneCount(), 0);
});

test('pay goes by how hard the two favours are, never over the server\'s most', () => {
  assert.equal(payFor({ t: 'sit' }, { t: 'pet' }), PEOPLE_PAY_MIN);
  assert.equal(payFor({ t: 'emote', n: 5 }, { t: 'sit' }), PEOPLE_PAY_MIN + 5000);
  assert.equal(payFor({ t: 'fish', n: 20 }, { t: 'cook' }), PEOPLE_PAY);
  for (const s of STORIES) for (const [a, t1] of s.tasks.entries()) for (const t2 of s.tasks2[a]) {
    const n = payFor(t1, t2);
    assert.ok(n >= PEOPLE_PAY_MIN && n <= PEOPLE_PAY, s.id);
  }
  assert.ok(PEOPLE_PAY <= 45000 && PEOPLE_PAY * PEOPLE_PER_DAY <= 200000, "the server's rule 'mission' (supabase/069)");
});

test('a visit counts only in the right kind of shop, a delivery is a shift', () => {
  // (A day with the rider, a day with the chef: with this many stories they rarely share one.)
  const dayWith = (story) => { for (let d = 1; d < 2000; d++) if (peopleFor('d' + d, ZONES).some((p) => p.story === story)) return 'd' + d; };
  const q = new TodayPeople(wallet(), ZONES, () => dayWith('chef'), store());
  const gift = q.people.find((p) => p.story === 'chef');
  q.answer(gift.i, 2); // a market shop
  q.record('visit', 'cafe');
  assert.equal(q.ready(gift.i), false);
  q.record('visit', 'market');
  assert.equal(q.ready(gift.i), true);
  const q2 = new TodayPeople(wallet(), ZONES, () => dayWith('rider'), store());
  const rider = q2.people.find((p) => p.story === 'rider');
  q2.answer(rider.i, 0); // a shift
  assert.equal(q2.ready(rider.i), false);
  q2.record('delivery');
  assert.equal(q2.ready(rider.i), true);
});

test('together favours: every story has at least two, the outfit you pick is kept, shop outfits exist', () => {
  for (const s of STORIES) assert.ok([...s.tasks, ...s.tasks2.flat()].filter((t) => t.t === 'with').length >= 2, s.id);
  for (const band of Object.values(OUTFITS)) for (const list of Object.values(band)) { assert.equal(list.length, 3); for (const m of list) assert.ok(MODELS.includes(m), m); }
  const day = (() => { for (let d = 1; d < 400; d++) if (peopleFor('d' + d, ZONES).some((p) => p.story === 'gift')) return 'd' + d; })();
  const q = new TodayPeople(wallet(), ZONES, () => day, store());
  const gift = q.people.find((p) => p.story === 'gift');
  assert.equal(q.answer(gift.i, 0).w, 'shop');
  assert.ok(q.going(gift.i));
  const pick = outfitsFor(gift)[1];
  assert.ok(q.went(gift.i, { o: pick }));
  assert.equal(q.ready(gift.i), true);
  q.answer2(gift.i, 0);
  assert.equal(q.state(gift.i).o, pick, 'still worn after the next favour starts');
});
