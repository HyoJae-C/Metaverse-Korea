import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAIN, METAL, STUCCO, GLASS, MIRROR, FACADE_TINTS, FACADE_ROOFS, facadeOf, facadesFor } from '../src/core/facades.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json');
// Every district's buildings where they stand on the joined map.
const all = region.districts.flatMap((d) => (read(d.map).buildings || []).filter((b) => !b.hanok).map((b) => ({ ...b, d: d.id, p: b.p.map(([x, z]) => [x + d.offset[0], z + d.offset[1]]) })));
const of = (id) => all.filter((b) => b.d === id && !b.custom && !b.wall && b.h >= 4);

test('a landmark in its own stone, a kiosk and a map with no districts keep the plain wall', () => {
  const b = { h: 12, p: [[0, 0], [10, 0], [10, 10], [0, 10]] };
  assert.equal(facadeOf(b).kind, PLAIN);
  assert.equal(facadeOf({ ...b, d: 'seongsu', wall: '#ccc' }).kind, PLAIN);
  assert.equal(facadeOf({ ...b, d: 'nanji', h: 3.4 }).kind, PLAIN);
  assert.notEqual(facadeOf({ ...b, d: 'seongsu' }).kind, PLAIN);
  assert.notEqual(facadeOf({ ...b, d: 'somewhere-new' }).kind, PLAIN);
});

test('a building has the same wall every time, and every kind has its colours', () => {
  for (const b of all.filter((q) => !q.custom)) {
    const a = facadeOf(b);
    assert.deepEqual(facadeOf(b), a);
    if (a.kind === PLAIN) continue;
    assert.ok(FACADE_TINTS[a.kind].includes(a.tint) && FACADE_ROOFS[a.kind]?.length, `kind ${a.kind}`);
  }
});

test('Seongsu is a mix: no kind is more than a third, sheet metal is low, the towers are mostly glass', () => {
  const kinds = of('seongsu').map((b) => [facadeOf(b).kind, b]);
  const count = {};
  for (const [k] of kinds) count[k] = (count[k] || 0) + 1;
  assert.ok(Object.keys(count).length >= 9, JSON.stringify(count));
  for (const n of Object.values(count)) assert.ok(n < kinds.length / 3, JSON.stringify(count));
  for (const [k, b] of kinds) if (k === METAL) assert.ok(b.h <= 10, `metal at ${b.h} m`);
  const towers = kinds.filter(([, b]) => !b.f && b.h >= 28);
  assert.ok(towers.filter(([k]) => k === GLASS || k === MIRROR).length >= towers.length * 0.4, `${towers.length} towers`);
});

test('strong plain colours are few, never two within 30 m, and none by the palaces', () => {
  const f = facadesFor(all);
  const loud = all.filter((b, i) => f[i].loud);
  const walls = f.filter((x) => x.kind !== PLAIN).length;
  assert.ok(loud.length > 20 && loud.length < walls * 0.12, `${loud.length} of ${walls}`);
  for (const a of loud) for (const b of loud) if (a !== b) assert.ok(Math.hypot(a.p[0][0] - b.p[0][0], a.p[0][1] - b.p[0][1]) >= 30, `${a.d} and ${b.d}`);
  for (const b of loud) assert.ok(!['gyeongbokgung', 'bukchon', 'jongmyo', 'changdeokgung'].includes(b.d), b.d);
  for (const b of all.filter((q, i) => !f[i].loud && [4, 5, 6, 9].includes(f[i].kind))) assert.ok(FACADE_TINTS[facadeOf(b).kind].indexOf(f[all.indexOf(b)].tint) < 3);
});

test('Yeouido and Gangnam are glass and stone above; Euljiro is tile and concrete', () => {
  const share = (id, kinds) => { const l = of(id); return l.filter((b) => kinds.includes(facadeOf(b).kind)).length / l.length; };
  assert.ok(share('yeouido', [GLASS, MIRROR, 7]) > 0.6);
  assert.ok(share('euljiro', [4, 2, 5]) > 0.55);
  assert.ok(share('hongdae', [9, 1]) > 0.4);
});

test('Seongsu\'s made-up buildings are whole storeys high', () => {
  for (const b of read('map.json').buildings.filter((q) => q.f)) assert.ok(Math.abs(b.h / 3.2 - Math.round(b.h / 3.2)) < 0.02, `shop lot ${b.h} m`);
});

// Yozi 2026-12-21: a shop lot's shutter and flyers under a villa's balconies
// looked like flyers stuck on someone's home.
test('no shop lot gets the balcony wall', () => {
  const lots = of('seongsu').filter((b) => b.f);
  assert.ok(lots.length > 50);
  for (const b of lots) assert.notEqual(facadeOf(b).kind, STUCCO);
});
