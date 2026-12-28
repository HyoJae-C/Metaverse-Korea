// The places' own people of 「서울 나들이」 (core/first-steps.js PLACES): met
// from their level on whatever you did before, one of each place at a time,
// on ground you can stand on; and the lap of the Olympic Stadium.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIRST, PLACES } from '../src/core/first-steps.js';
import { TodayPeople, storyOf } from '../src/core/today-people.js';
import { TrackLap } from '../src/core/track-lap.js';
import { loadRegionMap } from '../src/core/districts.js';
import { FOUNTAIN, ROSES } from '../src/core/seoul-forest-places.js';
import { CollisionMap } from '../src/core/collision.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { createNanjiWalk } from '../src/game/nanji-walk.js';

const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));
const ZONES = read('zones.json').zones.map((z) => z.id);
const line = (lv, f = FIRST.length, day = () => '2026-12-28') => {
  const m = new Map(), paid = [];
  const q = new TodayPeople({ add: (n, note, o) => paid.push([n, o]) }, ZONES, day, { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
  q._roll(); q.s.open = []; q.s.f = f; q.list = null;
  q.level = () => lv; q.sync();
  return { q, paid, here: () => q.people.filter((p) => storyOf(p.story).place && !q.done(p.i)).map((p) => p.story) };
};

test('someone far past their level meets them too, one of each place at a time', () => {
  const { q, paid, here } = line(51);
  assert.deepEqual(here(), ['p-pond', 'p-climb', 'p-pitch']);
  const all = [];
  for (let k = 0; k < 20 && here().length; k++) {
    const p = q.people.find((x) => x.story === here()[0]);
    assert.ok(q.answer(p.i, 0)); all.push(p.story);
    q.s.open[p.i].n = 9;
    assert.equal(q.finish(p.i, 0), 30000);
  }
  assert.deepEqual([...all].sort(), PLACES.map((p) => p.id).sort());
  assert.ok(paid.every(([, o]) => o.r === 'first'));
  q.sync();
  assert.deepEqual(here(), [], 'each once');
});

test('the line goes on beside them, and a low level meets only the near ones', () => {
  assert.deepEqual(line(1, 0).here(), []);
  assert.deepEqual(line(3, 4).here(), ['p-pond']);
  assert.deepEqual(line(10, 12).here(), ['p-pond', 'p-climb']);
  const { q } = line(10, 12), n = q.people.length;
  q.tick();
  assert.ok(q.people.length > n, 'the line still lets its next two in');
  assert.ok(PLACES.filter((p) => p.lv < 10).every((p) => p.place === 'forest'), 'the far places from Lv 10');
});

test('they go ahead once the favour is done', () => {
  const { q } = line(10), p = q.people.find((x) => x.story === 'p-climb'), s = storyOf('p-climb');
  assert.deepEqual(q.where(p.i).pt, s.pt);
  q.answer(p.i, 0); q.s.open[p.i].n = 1;
  assert.deepEqual(q.where(p.i).pt, s.pt2);
});

test('in Seoul Forest they wait inside, beside what they asked you to see', () => {
  const near = { 'p-pond': FOUNTAIN, 'p-roses': ROSES };
  for (const [id, g] of Object.entries(near)) {
    const { q } = line(10), s = storyOf(id), at = () => q.people.find((x) => x.story === id)?.i;
    if (at() == null) { q.s.open = []; q.list = null; q.level = () => (id === 'p-pond' ? 3 : 6); q.sync(); }
    if (at() == null) { const p = q.people.find((x) => x.story === 'p-pond'); q.answer(p.i, 0); q.s.open[p.i].n = 1; q.finish(p.i, 0); }
    const i = at(), room = s.room.id;
    assert.equal(q.spotIn(i, room), null, 'on the street until they ask');
    q.answer(i, 0);
    assert.deepEqual(q.spotIn(i, room), s.room.at);
    assert.ok(!q.where(i).in, 'the street keeps them until it is done');
    q.s.open[i].n = 1;
    assert.equal(q.where(i).in, room);
    assert.equal(q.spotIn(i, 'ttukseom-hangang'), null);
    const d = Math.hypot(s.room.at[0] - g.x, s.room.at[1] - g.z);
    assert.ok(d > 5 && d < s.tasks[0].r / 2, `${id}: ${d} m from it`);
  }
});

const region = read('region.json'), map = await loadRegionMap(region, async (f) => read(f));
await loadQuarter(map, region, async (f) => read(f));
if (!map.quarterPlaces?.some((p) => p.id === 'jamsil')) await addPlaces(map, async (f) => read(f), EAST);
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
const hill = createNanjiWalk({ landmarks: map.landmarks, collision });

test('they stand on free ground, apart from each other, near what they ask for', () => {
  const at = PLACES.flatMap((p) => [p.pt, p.pt2].filter(Boolean).map((s) => [p.id, s]));
  for (const [id, [x, z]] of at) assert.ok(!collision.blocked(x, z, 0.6), `${id} at ${x},${z}`);
  at.forEach(([a, s], i) => at.slice(i + 1).forEach(([b, r]) => assert.ok(a === b || Math.hypot(s[0] - r[0], s[1] - r[1]) >= 3.5, `${a} and ${b}`)));
  for (const p of PLACES.filter((x) => x.pt2 && x.tasks[0].to.pt)) { const g = p.tasks[0].to.pt; assert.ok(Math.hypot(p.pt2[0] - g[0], p.pt2[1] - g[1]) < p.tasks[0].r, `${p.id} waits where you go`); }
  const H = map.landmarks.find((l) => l.id === 'eungbong');
  for (const [id, [x, z]] of at.filter(([id, s]) => id === 'p-view' || s === PLACES.find((p) => p.id === 'p-climb').pt2)) assert.equal(hill.y(x, z), H.topH, id);
});

const S = read('quarter/places/jamsil.json').stadium_;
const lane = S.track.map(([x, z]) => [S.x + (x - S.x) * 0.95, S.z + (z - S.z) * 0.95]);
// Runs along the lane, a look every half second at 4.5 m/s.
const run = (lap, pts, onFoot = true) => {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.25));
    for (let k = 0; k <= n; k++) { const r = lap.step(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, onFoot); if (r) out.push(r); }
  }
  return out;
};
test('a lap is once round the track on foot, either way, not over the grass', () => {
  const round = [...lane, lane[0], lane[1]];
  assert.deepEqual(run(new TrackLap(S), round), ['half', 'lap']);
  assert.deepEqual(run(new TrackLap(S), [...round].reverse()), ['half', 'lap']);
  assert.deepEqual(run(new TrackLap(S), round, false), [], 'by bike');
  const small = lane.map(([x, z]) => [S.x + (x - S.x) * 0.5, S.z + (z - S.z) * 0.5]);
  assert.deepEqual(run(new TrackLap(S), [...small, small[0], small[1]]), [], 'round the middle of the grass');
  assert.ok(!run(new TrackLap(S), [...lane.slice(0, 12), ...lane.slice(0, 12).reverse()]).includes('lap'), 'there and back');
});
