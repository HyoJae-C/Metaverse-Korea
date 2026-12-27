// Every favour the people ask for must be possible in the game: a fishing
// park that has no fishing, a shop or stamp that does not exist, would make
// a mission nobody can finish (Yeouido Han River Park is no-fishing; the
// 「서울 나들이」 once asked for "ten fish at Yeouido").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIRST, AGAIN, PLACES } from '../src/core/first-steps.js';
import { STORIES } from '../src/core/today-people.js';
import { PARK_FISH } from '../src/core/fishing.js';
import { TRIP, BUKCHON_TRIP, TO_BUKCHON_TRIP } from '../src/core/quests.js';
import { STAMPS } from '../src/data/stamps.js';

const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));
const stores = new Map(read('stores.json').stores.map((s) => [s.id, s]));
const zones = new Set(read('zones.json').zones.map((z) => z.id));
const stampIds = new Set(STAMPS.map((s) => s.id));

// every task object (a, b and the chain's more) of every person, with who asked
function* tasks() {
  for (const p of [...FIRST, ...AGAIN, ...PLACES, ...STORIES]) {
    const seen = new Set();
    const walk = (t) => {
      if (!t || typeof t !== 'object' || seen.has(t)) return;
      seen.add(t);
      if (Array.isArray(t)) return t.forEach(walk);
      if (t.t) yield_(t);
      else Object.values(t).forEach(walk);
    };
    const out = [];
    const yield_ = (t) => out.push(t);
    for (const k of ['tasks', 'tasks2', 'more', 'do']) walk(p[k]);
    for (const t of out) yield { p, t };
  }
}

test('fishing missions name a park where fishing is allowed', () => {
  let n = 0;
  for (const { p, t } of tasks()) {
    const park = t.if?.park;
    if (!park) continue;
    n++;
    assert.ok(PARK_FISH[park], `${p.id}: "${park}" has no fishing (not in PARK_FISH)`);
  }
  assert.ok(n > 0);
});

test('missions point at shops, zones and stamps that exist', () => {
  for (const { p, t } of tasks()) {
    const shops = [t.s, t.to?.store, t.if?.store].filter(Boolean);
    for (const s of shops) assert.ok(stores.has(s), `${p.id}: shop "${s}" does not exist`);
    if (t.to?.zone) assert.ok(zones.has(t.to.zone), `${p.id}: zone "${t.to.zone}" does not exist`);
    if (t.e === 'stamp' && t.id) assert.ok(stampIds.has(t.id), `${p.id}: stamp "${t.id}" does not exist`);
  }
  for (const p of [...FIRST, ...AGAIN, ...PLACES]) {
    for (const s of [p.by, p.in].filter(Boolean)) assert.ok(stores.has(s), `${p.id}: stands at missing shop "${s}"`);
    if (p.at) assert.ok(zones.has(p.at), `${p.id}: zone "${p.at}" does not exist`);
  }
});

test('nobody who asks for fishing waits at a park with no fishing', () => {
  for (const p of [...FIRST, ...AGAIN, ...PLACES]) {
    const asks = JSON.stringify([p.tasks, p.tasks2, p.more]).includes('"catch"') || JSON.stringify([p.tasks, p.more]).includes('"fish"');
    const park = stores.get(p.by);
    if (asks && park?.category === 'park') assert.ok(PARK_FISH[p.by], `${p.id}: asks for fish but waits at ${p.by}, which has no fishing`);
  }
});

test('the first trips point at zones and subway stations that exist', () => {
  const region = readFileSync(new URL('../public/regions/another-seoul/region.json', import.meta.url), 'utf8');
  for (const step of [...TRIP, ...BUKCHON_TRIP, ...TO_BUKCHON_TRIP]) {
    const t = step.target;
    if (!t) continue;
    if (/^[A-Z]-\d+$/.test(t)) assert.ok(zones.has(t), `trip step ${step.step}: zone "${t}" does not exist`);
    if (step.on === 'subway') assert.ok(region.includes(`"${t}"`), `trip step ${step.step}: station "${t}" is not in region.json`);
  }
});
