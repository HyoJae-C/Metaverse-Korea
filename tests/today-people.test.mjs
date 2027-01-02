import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTFITS, outfitsFor } from '../src/core/today-people.js';
import { AGAIN, PLACES } from '../src/core/first-steps.js';
import { fits, storyPay } from '../src/core/today-people.js';
import { AGES, CLAIMS_PER_DAY, EXPENSE_MAX, FAMOUS, FIRST, FIRST_OPEN, GIVEN, fixedPeople, PEOPLE_PAY, PEOPLE_PAY_MIN, PEOPLE_PER_DAY, STORIES, SURNAMES, TodayPeople, nameFor, payFor, peopleFor, taskNeed } from '../src/core/today-people.js';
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
  // Seoul Outing: no answers to pick, so a person has what they ask (once or twice) and a goodbye.
  const REAL_ZONES = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/zones.json', import.meta.url), 'utf8')).zones.map((z) => z.id);
  const SHOPS = new Set(JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8')).stores.map((x) => x.id));
  assert.ok(new Set(FIRST.map((x) => x.at[0])).size >= 8, 'the story line leads all over Seoul, not only Seongsu');
  for (const s of [...FIRST, ...PLACES]) {
    const asks = [s.tasks[0], ...(s.tasks2 ? [s.tasks2[0][0]] : []), ...(s.more || [])];
    for (const k of ['clue', 'trait', 'q', 'done', ...(s.tasks2 ? ['q2'] : []), ...(s.more || []).map((_, i) => 'q' + (i + 3))]) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(packs[l][`people.${s.id}.${k}`], `${l} ${s.id} ${k}`);
    for (const k of ['a0', 'r0', 'b0', 's0', 'f0', 'e0']) assert.ok(!packs.en[`people.${s.id}.${k}`], `${s.id} ${k}: nothing to pick in the story line`);
    if (!s.in && !s.near && !s.by) assert.match(packs.en[`people.${s.id}.clue`], /\{place\}/); // (in a shop or by a landmark: the clue names it)
    assert.ok(REAL_ZONES.includes(s.at), s.id); // (a meeting zone of the map)
    if (s.at2) assert.ok(REAL_ZONES.includes(s.at2), s.id);
    if (s.in) assert.ok(SHOPS.has(s.in), `${s.id} waits in a real shop`);
    assert.ok(s.plain && s.lv >= 1 && s.lv <= 80, s.id);
    if (s.by) assert.ok(SHOPS.has(s.by), `${s.id} waits by a real place`);
    for (const task of asks) {
      if (task.s) assert.ok(SHOPS.has(task.s), `${s.id} ${task.s}`);
      if (task.to?.store) assert.ok(SHOPS.has(task.to.store), `${s.id} ${task.to.store}`);
      if (task.to?.zone) assert.ok(REAL_ZONES.includes(task.to.zone), `${s.id} ${task.to.zone}`);
      if (task.if?.park) assert.ok(SHOPS.has(task.if.park), `${s.id} ${task.if.park}`);
      const base = task.key ? 'people.task.' + task.key : task.t === 'did' ? 'people.task.did.' + task.e : task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'give' ? 'people.task.give.' + task.g : task.t === 'visit' ? 'people.task.visit.' + (task.s ? 'store' : task.c) : task.t === 'with' ? 'people.task.with.' + task.w : 'people.task.' + task.t;
      const key = !task.key && task.n > 1 && packs.en[base + '.n'] ? base + '.n' : base;
      if (task.n > 1) assert.match(packs.en[key], /\{n\}/, `${key} says how many`);
      for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(packs[l][key], `${l} ${key}`);
    }
  }
  assert.deepEqual(FIRST.map((x) => x.lv), [...FIRST.map((x) => x.lv)].sort((a, b) => a - b), 'in the order of their levels');
  assert.equal(FIRST.filter((x) => x.lv === 1).length, 4, 'four from the start (Lv 1~5 by the story alone)');
  // Every story is written in Korean, English, Japanese and Chinese. The
  // other languages have all the words around a story, and a story either
  // whole or not at all (it then reads in English).
  const FULL = ['en', 'ko', 'ja', 'zh'];
  const storyOfKey = (k) => [...STORIES, ...FIRST, ...AGAIN, ...PLACES].find((s) => k.startsWith(`people.${s.id}.`))?.id;
  for (const l of LANGS) {
    const mine = Object.keys(packs[l]), told = new Set(mine.map(storyOfKey).filter(Boolean));
    for (const k of mine) assert.ok(k in packs.en, `${l} ${k} is not in English`);
    if (FULL.includes(l)) assert.equal(told.size, STORIES.length + FIRST.length + AGAIN.length + PLACES.length, `${l} has every story`);
    for (const k of keys) {
      const id = storyOfKey(k);
      if (id && !told.has(id)) continue;
      assert.ok(packs[l][k], `${l} ${k}`);
      assert.deepEqual((packs[l][k].match(/\{\w+\}/g) || []).sort(), (packs.en[k].match(/\{\w+\}/g) || []).sort(), `${l} ${k}`);
    }
  }
});

// A line that lets these stories in first (no first steps unless asked).
const lineOf = (ids, { first = false, w = wallet(), st = store(), day = () => '2026-12-15', far = null } = {}) => {
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: null, round: 0, q: [...ids, ...STORIES.map((x) => x.id).filter((id) => !ids.includes(id))], f: first ? 0 : FIRST.length, open: [], due: [], on: 1, got: [], fv: 2 }));
  return new TodayPeople(w, ZONES.concat(['A-5', 'A-6']), day, st, far);
};
const doIt = (q, p, task) => {
  if (task.t === 'with') { q.record('visit', 'beauty'); assert.equal(q.ready(p.i), false, 'only going there together counts'); if (task.n) for (let k = 0; k < task.n; k++) q.record(task.w); else assert.ok(q.went(p.i)); return; }
  if (task.t === 'bring') return;
  for (let k = 0; k < taskNeed(task); k++) q.record(task.t === 'job' ? 'delivery' : task.t, task.c || null, task.s || null);
};

test('find, answer, a favour, a second answer, a second favour, goodbye; the pay waits at the square guide', () => {
  const w = wallet(), st = store();
  const q = lineOf(['mom', 'gift', 'busker', 'dog'], { w, st });
  assert.deepEqual(q.people.map((p) => p.story), ['mom', 'gift', 'busker']);
  let sum = 0;
  for (const p of q.people) {
    const s = STORIES.find((x) => x.id === p.story);
    const a = p.i % 3, b = (p.i + 1) % 3, task = s.tasks[a], task2 = s.tasks2[a][b];
    assert.equal(q.finish(p.i, 0), 0, 'nothing before the favour');
    assert.equal(q.answer2(p.i, b), null, 'no second question before the first');
    assert.deepEqual(q.answer(p.i, a), task);
    assert.equal(q.answer(p.i, (a + 1) % 3), null, 'one answer only');
    assert.equal(q.ready(p.i), false);
    if (task.t === 'bring') assert.equal(q.ready(p.i, 'book'), false);
    doIt(q, p, task);
    assert.equal(q.ready(p.i, task.k), true, `${s.id} ${task.t}`);
    assert.equal(q.finish(p.i, 1, task.k), 0, 'no pay after one favour');
    assert.deepEqual(q.answer2(p.i, b, task.k), task2);
    assert.equal(q.step(p.i), 2);
    assert.equal(q.ready(p.i, task2.t === 'bring' ? 'book' : null), false, 'the count starts again');
    doIt(q, p, task2);
    const pay = payFor(task, task2);
    assert.ok(q.atGuide(p.i));
    assert.equal(q.finish(p.i, 1, task2.k), pay);
    assert.equal(q.finish(p.i, 1, task2.k), 0, 'once');
    sum += pay;
  }
  assert.equal(w.coins, 0, 'nothing yet: it waits at the guide');
  assert.equal(q.due.length, 3);
  assert.equal(q.dueCoins(), sum);
  // Days later, on another visit: still there.
  const later = new TodayPeople(w, ZONES, () => '2026-12-20', st);
  assert.deepEqual(later.collect(), { n: 3, coins: sum });
  assert.equal(w.coins, sum);
  assert.deepEqual(w.ops[0], { r: 'mission', once: 'people:mom:0' });
  assert.deepEqual(later.collect(), { n: 0, coins: 0 });
});

test('the guide hands over no more a day than the server pays', () => {
  const w = wallet(), st = store(), q = lineOf([], { w, st });
  q.people;
  q.s.due = [...Array(CLAIMS_PER_DAY + 2)].map((_, k) => ({ once: 'people:x' + k + ':0', n: 30000 }));
  assert.equal(q.collect().n, CLAIMS_PER_DAY);
  assert.equal(q.collect().n, 0);
  assert.equal(q.due.length, 2);
  assert.equal(new TodayPeople(w, ZONES, () => '2026-12-16', st).collect().n, 2);
});

test('nobody is lost to the calendar: an unfinished person stays, a finished one makes room, giving up goes to the back', () => {
  const w = wallet(), st = store();
  let day = '2026-12-15';
  const q = lineOf(STORIES.map((s) => s.id), { w, st, day: () => day });
  const first = q.people.map((p) => p.story);
  assert.equal(first.length, PEOPLE_PER_DAY);
  // finish the first, start the second, give up on the third
  const p0 = q.people[0], s0 = STORIES.find((x) => x.id === p0.story);
  q.answer(0, 0); doIt(q, p0, s0.tasks[0]); q.answer2(0, 0, s0.tasks[0].k); doIt(q, p0, s0.tasks2[0][0]); assert.ok(q.finish(0, 0, s0.tasks2[0][0].k) > 0);
  q.answer(1, 1);
  q.answer(2, 0); assert.ok(q.giveUp(2));
  assert.equal(q.people.length, 3, 'the same three all day');
  day = '2026-12-18'; // (two days away)
  const next = q.people.map((p) => p.story);
  assert.equal(next.length, PEOPLE_PER_DAY);
  assert.ok(next.includes(first[1]), 'the one in progress is still here');
  assert.equal(q.state(next.indexOf(first[1])).a, 1, 'with their progress');
  assert.ok(!next.includes(first[0]) && !next.includes(first[2]));
  assert.equal(q.s.q[q.s.q.length - 1], first[2], 'given up: back of the line');
  // Day after day, finishing everyone: every story comes exactly once a round.
  const seen = [first[0]];
  for (let d = 0; d < 60 && seen.length < STORIES.length; d++) {
    for (const p of q.people) {
      const s = STORIES.find((x) => x.id === p.story), stt = q.state(p.i);
      if (stt.st === 2) continue;
      if (stt.st === 0) q.answer(p.i, 0);
      if (q.step(p.i) === 1) { doIt(q, p, s.tasks[q.state(p.i).a]); q.answer2(p.i, 0, s.tasks[q.state(p.i).a].k); }
      const t2 = q.task(p.i); doIt(q, p, t2);
      assert.ok(q.finish(p.i, 0, t2.k) > 0, p.story);
      seen.push(p.story);
    }
    day = new Date(Date.UTC(2026, 11, 19 + d)).toISOString().slice(0, 10);
  }
  assert.equal(new Set(seen.slice(0, STORIES.length)).size, STORIES.length, 'everyone met once before anyone comes again');
  q.people; // (the next day: a new round)
  assert.equal(q.s.round, 1);
  assert.equal(q.people.length, PEOPLE_PER_DAY);
  // Two players: not the same order.
  const other = new TodayPeople(wallet(), ZONES, () => '2026-12-15', store());
  const mine = new TodayPeople(wallet(), ZONES, () => '2026-12-15', store());
  assert.equal(other.people.filter((p) => !p.first).length, PEOPLE_PER_DAY);
  assert.ok([...Array(8)].some(() => new TodayPeople(wallet(), ZONES, () => '2026-12-15', store()).people.map((p) => p.story).join() !== mine.people.map((p) => p.story).join()));
});

test('the same person always: a fixed name, age and look for each story, no name twice', () => {
  const all = fixedPeople();
  assert.equal(all.size, STORIES.length + FIRST.length + AGAIN.length + PLACES.length);
  assert.equal(new Set([...all.values()].map((p) => p.name)).size, all.size - 2 - AGAIN.length, 'only the square guide (three times) and those who come back (AGAIN) are there twice');
  for (const [id, p] of all) {
    const s = [...STORIES, ...FIRST, ...AGAIN, ...PLACES].find((x) => x.id === id);
    assert.ok(!FAMOUS.has(p.name), p.name);
    if (!s.name) assert.ok(GIVEN[s.who[0]][p.g][p.name.slice(1)], `${id}: a name of their age`); // (the story line's people have their own names)
    if (!s.age) assert.ok(p.age >= AGES[s.who[0]][0] && p.age <= AGES[s.who[0]][1]);
    assert.deepEqual(sanitizeLook({ ...p.look }).model, p.look.model, id);
  }
  const a = lineOf(['mom']), b = lineOf(['mom'], { day: () => '2027-03-01' });
  assert.equal(a.people[0].name, b.people[0].name);
});

// Do what a story-line person asked (the game's events).
const doAsk = (q, p, task, info = null) => {
  if (task.t === 'bring') return task.k;
  if (task.t === 'with' && !task.n) { assert.ok(q.went(p.i)); return null; }
  for (let k = 0; k < taskNeed(task); k++) q.record(task.t === 'did' ? (task.e === 'at' ? 'at:' + p.story : task.e) : task.t === 'with' ? task.w : task.t, task.c || null, task.s || null, info);
  return null;
};
const walkLine = (q, upTo) => {
  for (let k = 0; k < upTo; k++) {
    const f = FIRST[k], x = q.people.find((p) => p.story === f.id);
    assert.ok(x, f.id + ' is waiting');
    const t1 = q.answer(x.i, 0);
    assert.deepEqual(t1, f.tasks[0]);
    assert.equal(q.finish(x.i, 0), 0, 'nothing before the favour');
    let held = doAsk(q, x, t1);
    if (t1.e === 'meet') q.answer(q.people.find((p) => !p.first).i, 0); // (talking to one of today's people)
    if (f.tasks2) { const t2 = q.answer2(x.i, 0, held); assert.deepEqual(t2, f.tasks2[0][0], f.id); held = doAsk(q, x, t2); }
    assert.ok(q.finish(x.i, 0, held) >= PEOPLE_PAY_MIN, f.id);
  }
};

test('Seoul Outing: the same order for everyone, one after another, nothing to pick, paid by the person', () => {
  const w = wallet(), st = store();
  let day = '2026-12-15';
  const q = new TodayPeople(w, ZONES.concat(['A-5', 'A-6']), () => day, st);
  const firsts = () => q.people.filter((p) => p.first);
  assert.deepEqual(firsts().map((p) => p.story), FIRST.slice(0, FIRST_OPEN).map((s) => s.id));
  assert.equal(q.people.length, FIRST_OPEN + PEOPLE_PER_DAY);
  assert.equal(q.people[0].zone, FIRST[0].at);
  assert.deepEqual(q.firstCount(), [0, FIRST.length]);
  const p = firsts()[0];
  assert.ok(p.plain && q.single(p.i), 'the first four ask one thing');
  walkLine(q, 1);
  assert.equal(w.coins, PEOPLE_PAY_MIN, 'paid at once');
  assert.deepEqual(w.ops[0], { r: 'first', once: 'people:first:' + FIRST[0].id });
  assert.deepEqual(firsts().filter((x) => !q.done(x.i)).map((x) => x.story), [FIRST[1].id, FIRST[2].id], 'the next comes at once');
  // The rest of the line the same day: each pays on the spot under its own
  // rule (a guide to the game, outside the day's six pays, Yozi 2026-12-15).
  const again = FIRST.findIndex((f) => f.tasks[0].e === 'greet');
  for (let k = 1; k < again; k++) { const before = w.ops.length; const f = FIRST[k], x = q.people.find((y) => y.story === f.id); const t1 = q.answer(x.i, 0); let held = doAsk(q, x, t1); if (t1.e === 'meet') q.answer(q.people.find((y) => !y.first && q.state(y.i).st === 0).i, 0); if (f.tasks2) held = doAsk(q, x, q.answer2(x.i, 0, held)); assert.ok(q.finish(x.i, 0, held) > 0, f.id); assert.equal(w.ops.length, before + 1); }
  assert.ok(w.ops.every((o, k) => o.r === 'first' && o.once === 'people:first:' + FIRST[k].id));
  assert.equal(q.due.length, 0);
  assert.equal(q.claimsLeft(), CLAIMS_PER_DAY, "the daily people's six pays are untouched");
  // The last one: say hello again to three you met. They stand where they were, with nothing to ask.
  const last = q.people.find((x) => x.story === FIRST[again].id);
  q.answer(last.i, 0);
  const back = q.people.filter((x) => q.state(x.i).back);
  assert.ok(back.length >= 3, 'earlier people are back on the street');
  assert.ok(back.every((x) => q.done(x.i) && x.name !== last.name));
  assert.equal(q.greet(back[0].story), true);
  assert.equal(q.greet(back[0].story), false, 'each person once');
  q.greet(back[1].story);
  assert.equal(q.ready(last.i), false);
  day = '2026-12-16';
  assert.ok(q.people.some((x) => x.story === back[2].story), 'still there the next day while the ask is open');
  q.greet(back[2].story);
  assert.ok(q.finish(q.people.find((x) => x.story === FIRST[again].id).i, 0) > 0);
  assert.deepEqual(q.firstCount(), [again + 1, FIRST.length]);
  assert.deepEqual(firsts().filter((x) => !q.done(x.i)).map((x) => x.story), [FIRST[again + 1].id, FIRST[again + 2].id], 'the line goes on past Lv 20');
});

test('Seoul Outing: some ask three or four in a row (each paid), some come back at a higher level, some send you somewhere', async () => {
  const st = store(), w = wallet();
  const at = (id) => FIRST.findIndex((f) => f.id === id);
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: null, round: 0, q: STORIES.map((x) => x.id), f: at('n-angler'), open: [], due: [], on: 1, got: [], fv: 2 }));
  let day = '2026-12-17';
  const q = new TodayPeople(w, ZONES.concat(['A-5', 'A-6']), () => day, st, null);
  let lv = 30;
  q.level = () => lv;
  q.sync();
  const man = () => q.people.find((x) => x.story === 'n-angler');
  assert.equal(q.steps(man().i), 3);
  // 1: ten at Ttukseom (elsewhere doesn't count)
  assert.equal(q.answer(man().i, 0).if.park, 'ttukseom-hangang');
  for (let k = 0; k < 10; k++) q.record('catch', null, 'carp', { park: 'banpo-hangang', star: 1, night: false });
  assert.equal(q.ready(man().i), false);
  for (let k = 0; k < 10; k++) q.record('catch', null, 'carp', { park: 'ttukseom-hangang', star: 1, night: false });
  assert.ok(q.ready(man().i));
  // 2: a two-star one
  assert.equal(q.answer2(man().i, 0).if.star, 2);
  q.record('catch', null, 'carp', { park: null, star: 1, night: false });
  assert.equal(q.ready(man().i), false);
  q.record('catch', null, 'eel', { park: null, star: 3, night: true });
  assert.ok(q.ready(man().i));
  // 3: the chain's third is asked on the spot, and the second is paid there
  assert.ok(q.more(man().i));
  assert.equal(q.finish(man().i, 0), 0, 'not finished while there is more to ask');
  const r = q.next(man().i);
  assert.equal(r.task.e, 'sell');
  assert.ok(r.coins > 0);
  assert.deepEqual(w.ops.at(-1), { r: 'first', once: 'people:first:n-angler' });
  assert.equal(q.step(man().i), 3);
  assert.equal(q.ready(man().i), false);
  q.record('sell');
  assert.ok(q.finish(man().i, 0) > 0);
  assert.deepEqual(w.ops.at(-1), { r: 'first', once: 'people:first:n-angler:3' });
  // Back at Lv 45 with one more ask, paid under their own id.
  assert.ok(!q.people.some((x) => x.story === 'n-angler-2'), 'not before their level');
  lv = 45;
  q.sync();
  assert.ok(!q.people.some((x) => x.story === 'n-angler-2'), 'not while they still stand there, thanked');
  day = '2026-12-18';
  q.sync();
  const back = q.people.find((x) => x.story === 'n-angler-2');
  assert.ok(back, 'back at Lv 45');
  assert.equal(back.name, fixedPeople().get('n-angler').name);
  assert.equal(q.answer(back.i, 0).if.star, 3);
  q.record('catch', null, 'eel', { park: null, star: 3, night: false });
  assert.ok(q.finish(back.i, 0) > 0);
  assert.deepEqual(w.ops.at(-1), { r: 'first', once: 'people:first:n-angler-2' });
  day = '2026-12-19';
  q.sync();
  assert.ok(!q.people.some((x) => x.story === 'n-angler-2'), 'once only');
  // More pay the higher the person's level (the server's rule 'first' allows up to twice PEOPLE_PAY, 146).
  assert.equal(storyPay(FIRST[0]), 1);
  assert.equal(storyPay(FIRST.find((f) => f.id === 'n-angler')), 1.5);
  assert.equal(storyPay(FIRST.find((f) => f.id === 'n-finale')), 2);
  assert.equal(storyPay(STORIES[0]), 1, "today's people are paid as before");
  assert.equal(w.ops.length, 3);
  // "Come here at night": only their own arrival counts.
  const moon = FIRST.find((f) => f.id === 'n-moon');
  assert.deepEqual(moon.tasks[0].if, { night: true });
  // Every chain step and every return has its words.
  const packs = Object.fromEntries(await Promise.all(['en', 'ko', 'ja', 'zh'].map(async (l) => [l, (await import(`../src/i18n/people/${l}.js`)).default])));
  for (const a of AGAIN) {
    assert.ok(FIRST.some((f) => f.id === a.base && (a.ch ? f.lv <= a.lv : f.lv < a.lv)), a.id); // (a chapter may come at the level of the one it brings back)
    for (const l of ['en', 'ko', 'ja', 'zh']) for (const k of ['q', ...(a.tasks2 ? ['q2'] : []), ...(a.more || []).map((_, j) => 'q' + (j + 3)), 'done']) assert.ok(packs[l][`people.${a.id}.${k}`], `${l} ${a.id} ${k}`);
  }
  const counts = FIRST.filter((f) => f.lv > 20).map((f) => 1 + (f.tasks2 ? 1 : 0) + (f.more?.length || 0));
  for (const n of [1, 2, 3, 4]) assert.ok(counts.filter((c) => c === n).length >= 5, `people who ask ${n} (Yozi: mix them)`);
});

test('Seoul Outing: from Lv 5 a person asks only at their level; with no level server nobody is held back', () => {
  const q = lineOf([], { first: true });
  let lv = 1;
  q.level = () => lv;
  walkLine(q, 4);
  const next = q.people.find((p) => p.story === FIRST[4].id);
  assert.equal(next.lv, 5);
  assert.equal(q.locked(next.i), true);
  assert.equal(q.answer(next.i, 0), null, 'not yet');
  lv = 5;
  assert.equal(q.locked(next.i), false);
  assert.ok(q.answer(next.i, 0));
  lv = 1;
  assert.equal(q.locked(next.i), false, 'asked already: never taken back');
  q.level = () => null;
  assert.ok(q.people.filter((p) => p.first).every((p) => !q.locked(p.i)));
});

test('Seoul Outing: someone who asks you to come along waits at the other end once the first ask is done', () => {
  const q = lineOf([], { first: true });
  const k = FIRST.findIndex((f) => f.at2 && f.at2 !== f.at);
  walkLine(q, k);
  const f = FIRST[k], p = q.people.find((x) => x.story === f.id);
  assert.equal(q.where(p.i).zone, f.at);
  doAsk(q, p, q.answer(p.i, 0));
  assert.equal(q.where(p.i).zone, f.at2, 'no walking back to where you met');
});

test("Seoul Outing: a save from Seoul's First Steps starts the new line, today's people stay", () => {
  const st = store();
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: '2026-12-15', round: 0, q: STORIES.map((x) => x.id), f: 12, open: [{ id: 'f-bank', r: 0, z: 'A-6', off: [1, 1], st: 1, a: 0, n: 0 }, { id: 'mom', r: 0, z: 'A-1', off: [1, 1], st: 1, a: 1, n: 0 }], due: [] }));
  const q = new TodayPeople(wallet(), ZONES.concat(['A-5', 'A-6']), () => '2026-12-15', st);
  assert.deepEqual(q.people.filter((p) => p.first).map((p) => p.story), FIRST.slice(0, FIRST_OPEN).map((s) => s.id));
  const mom = q.people.find((p) => p.story === 'mom');
  assert.ok(mom && q.state(mom.i).a === 1, 'a daily person keeps their place and progress');
  assert.deepEqual(q.firstCount(), [0, FIRST.length]);
});

test('a save from before the line: today\'s three keep their place and progress', () => {
  const st = store(), w = wallet(), old = peopleFor('2026-12-15', ZONES);
  st.setItem('mk.people', JSON.stringify({ day: '2026-12-15', p: [{ st: 1, a: 2, n: 0 }, null, { st: 2, a: 0, b: 1, n: 1, f: 0 }] }));
  const q = new TodayPeople(w, ZONES, () => '2026-12-15', st);
  const mine = q.people.filter((p) => !p.first);
  assert.deepEqual(mine.map((p) => p.story), old.map((p) => p.story));
  assert.deepEqual(mine.map((p) => p.zone), old.map((p) => p.zone));
  assert.equal(q.state(mine[0].i).a, 2);
  assert.ok(q.done(mine[2].i));
  assert.equal(q.atGuide(mine[0].i), false, 'met before the line: they pay themselves, as that day');
});

test('pay goes by how hard the two favours are, never over the server\'s most', () => {
  assert.equal(payFor({ t: 'sit' }, { t: 'pet' }), PEOPLE_PAY_MIN);
  assert.equal(payFor({ t: 'emote', n: 5 }, { t: 'sit' }), PEOPLE_PAY_MIN + 5000);
  assert.equal(payFor({ t: 'fish', n: 20 }, { t: 'cook' }), PEOPLE_PAY);
  for (const s of [...STORIES, ...FIRST.filter((f) => f.tasks2)]) for (const [a, t1] of s.tasks.entries()) for (const t2 of s.tasks2[a]) {
    const n = payFor(t1, t2);
    assert.ok(n >= PEOPLE_PAY_MIN && n <= PEOPLE_PAY, s.id);
  }
  assert.ok(PEOPLE_PAY <= 45000 && FIRST_OPEN + PEOPLE_PER_DAY <= CLAIMS_PER_DAY && CLAIMS_PER_DAY <= 6, "the server's rule 'mission': 45,000 at most, 6 a day (supabase/069)");
});

test('a visit counts only in the right kind of shop or the very shop, a delivery is a shift', () => {
  const q = lineOf(['chef', 'rider']);
  const chef = q.people.find((p) => p.story === 'chef'), rider = q.people.find((p) => p.story === 'rider');
  q.answer(chef.i, 2); // a market shop
  q.record('visit', 'cafe');
  assert.equal(q.ready(chef.i), false);
  q.record('visit', 'market');
  assert.equal(q.ready(chef.i), true);
  q.answer(rider.i, 0); // a shift
  q.record('delivery');
  assert.equal(q.ready(rider.i), true);
  const f = lineOf([], { first: true }), cat = FIRST.findIndex((s) => s.tasks[0].s);
  f.s.open[0] = { id: FIRST[cat].id, r: 0, z: 'A-2', off: [0, 0], st: 0, n: 0 }; f.list = null;
  f.answer(0, 0);
  f.record('visit', 'cafe', 'some-other-cafe');
  assert.equal(f.ready(0), false);
  f.record('visit', 'cafe', FIRST[cat].tasks[0].s);
  assert.equal(f.ready(0), true);
});

test('together favours: every story has at least two, the outfit you pick is kept, shop outfits exist', () => {
  for (const s of STORIES) assert.ok([...s.tasks, ...s.tasks2.flat()].filter((t) => t.t === 'with').length >= 2, s.id);
  for (const band of Object.values(OUTFITS)) for (const list of Object.values(band)) { assert.equal(list.length, 3); for (const m of list) assert.ok(MODELS.includes(m), m); }
  const q = lineOf(['gift']);
  const gift = q.people.find((p) => p.story === 'gift');
  assert.equal(q.answer(gift.i, 0).w, 'shop');
  assert.ok(q.going(gift.i));
  const pick = outfitsFor(gift)[1];
  assert.ok(q.went(gift.i, { o: pick }));
  assert.equal(q.ready(gift.i), true);
  q.answer2(gift.i, 0);
  assert.equal(q.state(gift.i).o, pick, 'still worn after the next favour starts');
});

test('people stand mostly where their favours are near; a far favour pays a little more', () => {
  // (fishing is far from everywhere but K-1; shops are far from F-2 and K-1)
  const far = (zone, task) => (task.t === 'fish' || task.w === 'fish' ? (zone === 'K-1' ? 100 : zone[0] === 'A' ? 500 : 2000) : ['emote', 'talk', 'sit', 'bike', 'pet'].includes(task.t) || ['emote', 'walk'].includes(task.w) ? 0 : zone === 'F-2' || zone === 'K-1' ? 1500 : 100);
  let near = 0, all = 0, f2 = 0;
  const random = Math.random;
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // (each line's own seed: the same lines every run)
  for (let k = 0; k < 150; k++) {
    for (const p of new TodayPeople(wallet(), ZONES, () => '2026-12-15', store(), far).people.filter((x) => !x.first)) {
      const s = STORIES.find((x) => x.id === p.story);
      all++;
      if ([...s.tasks, ...s.tasks2.flat()].every((task) => far(p.zone, task) <= (task.t === 'fish' || task.w === 'fish' ? 700 : 400))) near++;
      if (p.zone === 'F-2') f2++;
    }
  }
  Math.random = random;
  assert.ok(near / all > 0.6, `near ${near}/${all}`);
  assert.ok(f2 > 0 && f2 / all < 0.07, `the far corner now and then: ${f2}/${all}`);
  // The pay: 5,000 more for a favour over twice as far as near, never over the most.
  const q = lineOf(['mom', 'gift', 'busker'], { far: (zone, task) => (task.t === 'emote' ? 0 : 5000) });
  for (const p of q.people) {
    const s = STORIES.find((x) => x.id === p.story);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const t1 = s.tasks[a], t2 = s.tasks2[a][b], extra = [t1, t2].filter((x) => x.t !== 'emote').length * 5000;
      q.s.open[p.i] = { ...q.s.open[p.i], st: 1, a, b, n: 0 };
      assert.equal(q.pay(p.i), Math.min(PEOPLE_PAY, payFor(t1, t2) + extra));
      assert.equal(q.isFar(p.i), t2.t !== 'emote');
    }
  }
});

test('what a favour cost comes back as a refund of that payment, capped', () => {
  const w = { ...wallet(), refunds: [], refund(n, ref) { this.refunds.push([n, ref]); } };
  const q = lineOf(['mom'], { w });
  const p = q.people[0], s = STORIES.find((x) => x.id === 'mom'), a = s.tasks.findIndex((k) => k.t === 'bring');
  assert.equal(q.spent(p.i, 'op1', 4500), false, 'no favour asked yet');
  q.answer(p.i, a);
  assert.ok(q.spent(p.i, 'op1', 4500));
  assert.ok(q.answer2(p.i, 0, s.tasks[a].k));
  assert.deepEqual(w.refunds, [[4500, 'op1']]);
  assert.equal(q.back, 4500);
  assert.equal(q.state(p.i).x, undefined, 'not twice');
  assert.ok(q.spent(p.i, 'op2', 99000));
  q.s.open[p.i].n = 99;
  const t2 = s.tasks2[a][0];
  assert.ok(q.finish(p.i, 0, t2.t === 'bring' ? t2.k : null) > 0);
  assert.deepEqual(w.refunds[1], [EXPENSE_MAX, 'op2']);
});

test('giving up ends that person for the day: no pay, not done, nobody follows', () => {
  const w = wallet(), q = lineOf(['mom'], { w });
  assert.equal(q.giveUp(0), false, 'nothing asked yet');
  q.answer(0, 1);
  assert.ok(q.giveUp(0));
  assert.ok(q.gaveUp(0));
  assert.equal(q.done(0), false);
  assert.equal(q.going(0), null);
  assert.equal(q.answer(0, 1), null, 'no second try today');
  assert.equal(q.finish(0, 0, 'food'), 0);
  assert.equal(w.coins, 0);
  assert.equal(q.due.length, 0);
});

test('a subway favour counts only at the stop the game named', () => {
  const q = lineOf(['lost']);
  const p = q.people[0], a = STORIES.find((x) => x.id === 'lost').tasks.findIndex((k) => k.t === 'subway');
  q.answer(p.i, a);
  q.accept = (who, task, target) => task.t !== 'subway' || target === 'anguk-station';
  assert.equal(q.record('subway', null, 'itaewon-station').length, 0);
  assert.equal(q.state(p.i).n, 0);
  assert.equal(q.record('subway', null, 'anguk-station').length, 1);
});

test('a favour with a condition counts only what fits: the park, the stars, the night', async () => {
  const { fits } = await import('../src/core/today-people.js');
  assert.equal(fits({ park: 'ttukseom-hangang' }, { park: 'ttukseom-hangang', star: 1, night: false }), true);
  assert.equal(fits({ park: 'ttukseom-hangang' }, { park: 'banpo-hangang', star: 5 }), false);
  assert.equal(fits({ star: 2 }, { star: 3 }), true, 'at least');
  assert.equal(fits({ star: 2 }, { star: 1 }), false);
  assert.equal(fits({ night: true, park: 'banpo-hangang' }, { night: false, park: 'banpo-hangang' }), false);
  assert.equal(fits({ star: 2 }, null), false, 'an event that says nothing does not count');
});

test('Seoul Outing: two waiting "at night" in the day hold no place: the next come in (JH 2026-12-19)', () => {
  const st = store(), day = '2026-12-19';
  st.setItem('mk.people', JSON.stringify({ v: 2, fv: 2, seed: 'night', day, round: 0, q: [], on: 1, f: 37, open: [
    { id: 'n-fountain', r: 0, z: 'J-1', off: [0, 0], st: 1, a: 0, b: 0, n: 0 }, // (the second favour: Banpo at night)
    { id: 'n-moon', r: 0, z: 'A-7', off: [0, 0], st: 1, a: 0, n: 0 }, // (Oksu at night)
  ], due: [], paid: { day, n: 0 } }));
  const q = new TodayPeople(wallet(), ZONES.concat(['A-5', 'A-6']), () => day, st);
  let night = true;
  q.night = () => night;
  const firsts = () => q.people.filter((p) => p.first).map((p) => p.story);
  q.tick();
  assert.deepEqual(firsts(), ['n-fountain', 'n-moon'], 'at night they are what there is to do');
  night = false;
  q.tick();
  assert.deepEqual(firsts(), ['n-fountain', 'n-moon', 'n-lawn', 'n-captain'], 'in the day the next two come in');
  q.tick();
  assert.equal(firsts().length, FIRST_OPEN + 2, 'and no more than two extra');
  q.night = null;
  assert.ok(!q.tick(), 'with no clock nothing changes');
  // Coming there at night counts (the game passes what it saw; JH came at night and nothing happened).
  const moon = q.people.find((p) => p.story === 'n-moon');
  assert.equal(q.record('at:n-moon', null, null, { night: false, by: 0, wet: false }).length, 0, 'in the day: no');
  assert.deepEqual(q.record('at:n-moon', null, null, { night: true, by: 0, wet: false }).map((p) => p.story), ['n-moon'], 'at night: done');
  assert.ok(q.ready(moon.i));
});

test('Seoul Outing: two waiting "in the rain" while it is dry hold no place either (Lv 41)', () => {
  const st = store(), day = '2026-12-19';
  const k = FIRST.findIndex((f) => f.id === 'n-rainwalk');
  assert.ok(FIRST[k].tasks[0].if.wet && FIRST[k + 1].tasks[0].if.wet, 'two in a row ask for rain or snow');
  st.setItem('mk.people', JSON.stringify({ v: 2, fv: 2, seed: 'wet', day, round: 0, q: [], on: 1, f: k + 2, open: [
    { id: FIRST[k].id, r: 0, z: 'B-1', off: [0, 0], st: 1, a: 0, n: 0 },
    { id: FIRST[k + 1].id, r: 0, z: 'K-1', off: [0, 0], st: 1, a: 0, n: 0 },
  ], due: [], paid: { day, n: 0 } }));
  const q = new TodayPeople(wallet(), ZONES.concat(['A-5', 'A-6', 'B-1', 'K-1']), () => day, st);
  let wet = true;
  q.night = () => false;
  q.wet = () => wet;
  const firsts = () => q.people.filter((p) => p.first).length;
  q.tick();
  assert.equal(firsts(), 2, 'in the rain they are what there is to do');
  wet = false;
  q.tick();
  assert.equal(firsts(), FIRST_OPEN + 2, 'dry: the next two come in');
});

test('Seoul Outing: a market errand counts the produce in your bag and takes it when you hand it over (Lv 73)', () => {
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8')).stores;
  // Every errand's stall sells that very produce, and it goes in the bag (an ingredient).
  for (const f of FIRST) {
    for (const task of [f.tasks[0], ...(f.tasks2 ? [f.tasks2[0][0]] : []), ...(f.more || [])].filter((x) => x.t === 'give')) {
      const shop = stores.find((s) => s.id === task.s);
      assert.ok(shop?.products.some((p) => p.ingredient === task.g), `${f.id}: ${task.s} sells ${task.g}`);
    }
  }
  const st = store(), day = '2026-12-20';
  const k = FIRST.findIndex((f) => f.id === 'n-carrot');
  st.setItem('mk.people', JSON.stringify({ v: 2, fv: 2, seed: 'give', day, round: 0, q: [], on: 1, f: k + 1, open: [
    { id: 'n-carrot', r: 0, z: 'C-1', off: [0, 0], st: 1, a: 0, n: 0 },
  ], due: [], paid: { day, n: 0 } }));
  const q = new TodayPeople(wallet(), ZONES.concat(['C-1']), () => day, st);
  const bag = { carrot: 0, greenonion: 0 };
  q.bag = (g) => bag[g] || 0;
  q.night = () => false;
  const p = q.people.find((x) => x.story === 'n-carrot');
  assert.equal(q.task(p.i).t, 'give');
  q.record('visit', 'market', 'saebit-fruit');
  assert.ok(!q.ready(p.i), 'going to the stall is not enough');
  bag.carrot = 4;
  assert.ok(!q.ready(p.i));
  assert.equal(q.got(p.i), 4);
  bag.carrot = 7;
  assert.ok(q.ready(p.i), 'five carrots in the bag (more is fine)');
  assert.equal(q.got(p.i), 5);
  const next = q.answer2(p.i, 0);
  assert.deepEqual([next.t, next.g, next.n], ['give', 'greenonion', 3]);
  assert.ok(!q.ready(p.i), 'the carrots do not count for the green onions');
  bag.greenonion = 3;
  assert.ok(q.finish(p.i, 0) > 0, 'paid');
});

test('Seoul Outing: someone asking a chain favour the game took out ends as done (JH 2026-12-22)', () => {
  // 어영수 asked a fourth (Yeouido) until #1238 cut it: saves still at k 1 waited for ever.
  const st = store(), w = wallet();
  const f = FIRST.findIndex((x) => x.id === 'n-five') + 1;
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: '2026-12-22', round: 0, q: STORIES.map((x) => x.id), f, open: [{ id: 'n-five', r: 0, z: 'A-7', off: [0, 0], st: 1, a: 0, b: 0, k: 1, n: 0 }], due: [], on: 1, got: [], fv: 2 }));
  const q = new TodayPeople(w, ZONES.concat(['A-5', 'A-6', 'A-7']), () => '2026-12-22', st, null);
  const man = q.people.find((x) => x.story === 'n-five');
  assert.ok(!man || q.done(man.i), 'done, not stuck');
  assert.equal(JSON.parse(st.getItem('mk.people')).open.find((e) => e.id === 'n-five')?.st ?? 2, 2);
  assert.equal(w.ops.length, 0, 'nothing paid twice');
});

test('Seoul Outing: the Seoul Dal stamp can be asked of someone who has it already (JH 2027-01-02)', () => {
  const save = (more) => JSON.stringify({ v: 2, seed: 't', day: '2027-01-02', round: 0, q: STORIES.map((x) => x.id), f: FIRST.length, open: [{ id: 'n-stamper', r: 0, z: 'G-3', off: [0, 0], st: 1, a: 0, b: 0, k: 1, n: 0 }], due: [], on: 1, got: [], fv: 2, ...more });
  const open = (more, stamps) => { const st = store(), w = wallet(); st.setItem('mk.people', save(more)); st.setItem('mk.stamps', JSON.stringify(stamps)); const q = new TodayPeople(w, ZONES.concat(['A-5', 'G-3']), () => '2027-01-02', st, null); return { q, w, p: q.people.find((x) => x.story === 'n-stamper') }; };
  // Stuck before the fix, with the stamp in the book: done, and it pays as usual.
  const stuck = open({}, { 'seoul-dal': '2026-11-11' });
  assert.ok(stuck.q.ready(stuck.p.i));
  assert.ok(stuck.q.finish(stuck.p.i, 0) > 0);
  // Nobody else gets it for nothing: no stamp yet, or asked after the fix.
  for (const [more, stamps] of [[{}, {}], [{ df: 1 }, { 'seoul-dal': '2026-11-11' }]]) {
    const { q, p } = open(more, stamps);
    assert.ok(!q.ready(p.i));
    assert.ok(q.asksStamp('seoul-dal'), 'the button shows at the top');
    q.record('stamp', null, 'seoul-dal');
    assert.ok(q.ready(p.i));
    assert.ok(!q.asksStamp('seoul-dal'));
  }
});

test('a fish short only of stars is told apart from one caught by day (예헤 2027-01-01)', () => {
  const st = store();
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: '2027-01-01', round: 0, q: STORIES.map((x) => x.id), f: FIRST.length, open: [{ id: 'n-night-2', r: 1, z: 'J-1', off: [0, 0], st: 1, a: 0, n: 0 }], due: [], on: 1, got: [], fv: 2 }));
  const q = new TodayPeople(wallet(), ZONES.concat(['A-5', 'J-1']), () => '2027-01-01', st, null);
  assert.equal(q.tooFewStars({ star: 2, night: true })?.story, 'n-night-2');
  assert.equal(q.tooFewStars({ star: 2, night: false }), null);
  assert.equal(q.tooFewStars({ star: 3, night: true }), null);
  const p = q.people.find((x) => x.story === 'n-night-2');
  q.record('catch', null, 'x', { star: 3, night: true });
  assert.ok(q.ready(p.i), 'a ★3 at night counts');
});

test('farm: sowing several beds at once counts each bed for "plant five"', () => {
  const src = readFileSync(new URL('../src/game/farm.js', import.meta.url), 'utf8');
  assert.match(src, /for \(let k = 0; k < done; k\+\+\) did\('plant'\)/);
});

test('Seoul Outing Chapter 1: back one after another at Lv 60, each once the one before is done', () => {
  const st = store(), w = wallet();
  const ch = AGAIN.filter((a) => a.ch === 1), others = AGAIN.filter((a) => !a.ch).map((a) => a.id);
  assert.deepEqual(ch.map((a) => a.id), ['n-ramen-c1', 'n-63-c1', 'n-lawn-c1', 'n-finale-c1']);
  st.setItem('mk.people', JSON.stringify({ v: 2, seed: 't', day: null, round: 0, q: STORIES.map((x) => x.id), f: FIRST.length, open: [], due: [], on: 1, got: [], fv: 2, ag: others }));
  const q = new TodayPeople(w, ZONES.concat(['A-5', 'A-6']), () => '2026-12-27', st, null);
  let lv = 59;
  q.level = () => lv;
  q.sync();
  assert.ok(!q.people.some((p) => p.story.endsWith('-c1')), 'not before Lv 60');
  lv = 60;
  q.sync();
  for (const a of ch) {
    assert.deepEqual(q.people.filter((p) => p.story.endsWith('-c1')).filter((p) => q.state(p.i).st !== 2).map((p) => p.story), [a.id], 'one at a time, in order');
    const p = q.people.find((x) => x.story === a.id);
    assert.equal(p.name, fixedPeople().get(a.base).name, 'the same person as before');
    let task = q.answer(p.i, 0), held = doAsk(q, p, task, { night: true });
    if (a.tasks2) { task = q.answer2(p.i, 0, held); held = doAsk(q, p, task, { night: true }); }
    while (q.more(p.i)) { task = q.next(p.i, held).task; held = doAsk(q, p, task, { night: true }); }
    assert.ok(q.finish(p.i, 0, held) > 0, a.id);
    assert.equal(w.ops.at(-1).once.split(':').slice(0, 3).join(':'), 'people:first:' + a.id);
  }
});

test('Seoul Outing Lv 77~80: a score favour counts only a go that scores enough', () => {
  const strike = FIRST.find((f) => f.id === 'n-strike'), bat = FIRST.find((f) => f.id === 'n-slugger');
  assert.ok(!fits(strike.tasks2[0][0].if, { score: 149 }));
  assert.ok(fits(strike.tasks2[0][0].if, { score: 150 }) && fits(strike.tasks2[0][0].if, { score: 300 }));
  assert.ok(!fits(strike.tasks[0].if, null), 'a game with no score (an old signal) does not count');
  assert.ok(fits(bat.tasks[0].if, { hr: true }) && !fits(bat.tasks[0].if, { hr: false }));
  for (const f of FIRST.filter((x) => x.lv >= 77)) assert.ok(f.lv <= 80);
});

test('a fireworks mat keeps its colour and receipt in the bag, and stacks apart from a bought one', async () => {
  const { giftEntry, stackKey } = await import('../src/core/bag.js');
  const e = giftEntry({ kind: 'gift', name: 'Fireworks mat', icon: '🎆', g: 'mat', c: 4, op: 'b068f123-40df-4b93-8aa2-e438becd4289' });
  assert.equal(e.c, 4);
  assert.equal(e.op, 'b068f123-40df-4b93-8aa2-e438becd4289');
  assert.equal(giftEntry({ kind: 'gift', name: 'Mat', g: 'mat', c: 2 }).c, undefined, 'a bought mat has no colour of its own');
  assert.notEqual(stackKey(e), stackKey(giftEntry({ kind: 'gift', name: 'Fireworks mat', icon: '🎆', g: 'mat', c: 5 })));
});
