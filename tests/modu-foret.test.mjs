// Modumodu Foret: the home towers stand on the real towers' spots at 1/4.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toGame } from '../src/core/seoul-grid.js';
import { FORET_H, FORET_OUTLINE, FORET_WINGS, FORET_TOWERS, FORET_SITE, FORET_OFFICE, FORET_HALL, FORET_WALK, FORET_EXIT_WALKS, FORET_GATES, FORET_DOORS_AT, foretAt, foretHedges, foretBeds, inPoly, distToLine } from '../src/core/modu-foret-shape.js';
import { FORET_HOME_AT, OLD_HOME_SIGN } from '../scripts/build-seongsu.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const osm = read('../scripts/data/modu-foret-osm.json');
const map = read('../public/regions/another-seoul/map.json');
const home = read('../public/regions/another-seoul/homes.json').homes.find((h) => h.id === 'forest-lane-apt');

test('each tower follows the real outline at 1/4, within 1 m', () => {
  assert.equal(FORET_H, osm.towers[0].height / 4);
  FORET_TOWERS.forEach((t, i) => {
    const real = osm.towers[i].ring.slice(0, -1).map(([lat, lon]) => toGame(lat, lon));
    const ours = FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z));
    assert.equal(ours.length, real.length);
    for (const [x, z] of ours) {
      const d = Math.min(...real.map(([rx, rz]) => Math.hypot(rx - x, rz - z)));
      assert.ok(d < 1, `tower ${i} corner ${x},${z} is ${d.toFixed(2)} m off`);
    }
  });
});

test('the wings fill the outline', () => {
  const xs = FORET_OUTLINE.map((p) => p[0]), zs = FORET_OUTLINE.map((p) => p[1]);
  assert.equal(Math.min(...FORET_WINGS.map((w) => w[0])), Math.min(...xs));
  assert.equal(Math.max(...FORET_WINGS.map((w) => w[2])), Math.max(...xs));
  assert.equal(Math.min(...FORET_WINGS.map((w) => w[1])), Math.min(...zs));
  assert.equal(Math.max(...FORET_WINGS.map((w) => w[3])), Math.max(...zs));
});

test('the map has both towers as walls the landmark draws, and the home is at tower A', () => {
  const towers = map.buildings.filter((b) => b.custom && b.h === FORET_H);
  assert.equal(towers.length, 2);
  assert.ok(map.landmarks.some((l) => l.type === 'moduforet' && l.towers.length === 2));
  assert.deepEqual(home.at, FORET_HOME_AT);
  // Tower B has the same door (in by either tower): on the complex's walk, clear of walls and hedges.
  assert.deepEqual(FORET_DOORS_AT[0], FORET_HOME_AT);
  assert.equal(home.doors.length, 1);
  assert.deepEqual(home.doors[0].at, FORET_DOORS_AT[1]);
  assert.equal(home.doors[0].face, FORET_TOWERS[1].ry);
  const [bx, bz] = home.doors[0].at;
  for (const b of [...map.buildings, ...map.blockers]) assert.ok(!inPoly([bx, bz], b.p), 'tower B\'s door in a wall or a hedge');
  assert.ok(distToLine([bx, bz], FORET_WALK) < 1.5, 'on the walk');
  assert.equal(home.name.ko, '모두모두 포레');
  assert.equal(home.name.en, 'Modumodu Foret');
});

test('a sign stands where the home\'s door used to be, saying it moved', () => {
  const s = map.landmarks.find((l) => l.type === 'sign' && l.x === OLD_HOME_SIGN.x && l.z === OLD_HOME_SIGN.z);
  assert.ok(s, 'the sign');
  for (const k of ['ko', 'en', 'ja', 'zh']) assert.ok(s.title[k] && s.text[k], k);
  assert.match(s.text.ko, /모두모두 포레/);
  assert.ok(Math.hypot(s.x + 218.6, s.z - 32.9) < 3, 'at the old door');
});

// ── The grounds (Yozi 2026-11-30) ──
const game = (ring) => ring.slice(0, -1).map(([lat, lon]) => toGame(lat, lon));
const off = (ours, real) => Math.max(...ours.map(([x, z]) => Math.min(...real.map(([rx, rz]) => Math.hypot(rx - x, rz - z)))));

test('the office tower and the hall stand on their real outlines at 1/4, within 1 m', () => {
  assert.ok(off(FORET_OFFICE.p, game(osm.office.ring)) < 1);
  assert.ok(off(FORET_HALL.p, game(osm.hall.ring)) < 1);
  assert.ok(Math.abs(FORET_OFFICE.h - osm.office.height / 4) < 0.5);
  for (const b of [FORET_OFFICE, FORET_HALL]) assert.ok(map.buildings.some((m) => m.custom && m.h === b.h && m.p[0][0] === b.p[0][0]), 'in the map as walls');
});

test('the site follows the real one at 1/4, only its street side set back from the road', () => {
  const real = game(osm.site.ring);
  assert.equal(FORET_SITE.length, real.length);
  FORET_SITE.forEach(([x, z], i) => {
    const d = Math.min(...real.map(([rx, rz]) => Math.hypot(rx - x, rz - z)));
    assert.ok(d < 1 || (x < real[i][0] && d < 4), `corner ${i} is ${d.toFixed(1)} m off`);
  });
  for (const b of [...FORET_TOWERS.map((t) => FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z))), FORET_OFFICE.p, FORET_HALL.p]) for (const p of b) assert.ok(inPoly(p, FORET_SITE) || distToLine(p, FORET_SITE, true) < 1.5, `a wall corner ${p} is off the site`);
  assert.deepEqual(map.landmarks.find((l) => l.type === 'moduforet').site, FORET_SITE);
});

test('the hedge leaves the gates open, and the walk goes through two of them', () => {
  const hedges = foretHedges();
  assert.ok(hedges.length >= 8);
  for (const [a, b] of hedges) for (const g of FORET_GATES) assert.ok(distToLine(g, [a, b]) >= g[2] - 0.6, `a hedge across the gate at ${g}`);
  assert.ok(FORET_GATES.filter((g) => distToLine(g, FORET_WALK) < 0.6).length >= 2);
  for (const [a, b] of hedges) for (let k = 0; k <= 10; k++) assert.ok(distToLine([a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10], FORET_WALK) > 1.5, 'a hedge on the walk');
  for (const w of FORET_EXIT_WALKS) for (const [a, b] of hedges) for (let k = 0; k <= 10; k++) assert.ok(distToLine([a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10], w) > 1.2, 'a hedge on the walk from the station');
  // (Seoul Forest Station's exit 1 comes up inside the wide gate, and a walk leads on from its mouth to the home walk.)
  assert.ok(Math.hypot(FORET_EXIT_WALKS[0][0][0] + 247.4, FORET_EXIT_WALKS[0][0][1] - 8.1) < 4, 'the walk starts at the mouth');
  assert.ok(distToLine(FORET_EXIT_WALKS[0].at(-1), FORET_WALK) < 0.5, 'and joins the home walk');
  for (const b of [FORET_OFFICE.p, ...FORET_TOWERS.map((t) => FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z)))]) for (const c of b) assert.ok(distToLine(c, FORET_EXIT_WALKS[0]) > 1.2, 'the walk clears the walls');
  const exit = read('../public/regions/another-seoul/region.json').subway.stations.flatMap((s) => s.exits || []).find((e) => Math.hypot(e.at[0] + 247.4, e.at[1] - 12.7) < 1);
  assert.ok(exit && FORET_GATES.some((g) => Math.hypot(g[0] - exit.at[0], g[1] - exit.at[1]) < g[2]), 'the exit is in a gate');
});

test('the lawn beds keep off the buildings, the walk and the home\'s door', () => {
  const beds = foretBeds();
  assert.ok(beds.length > 30);
  for (const p of beds) {
    assert.ok(inPoly(p, FORET_SITE));
    assert.ok(distToLine(p, FORET_WALK) > 2.5);
    assert.ok(Math.hypot(p[0] - home.at[0], p[1] - home.at[1]) > 3);
  }
});

test('the home\'s door is the tower\'s own (no shop sign or awning), facing out of tower A', () => {
  assert.equal(home.front, 'landmark');
  assert.ok(Math.abs(home.face - FORET_TOWERS[0].ry) < 0.01);
  const l = map.landmarks.find((m) => m.type === 'moduforet');
  // (The park's big trees keep off the ways in.)
  assert.equal(l.keepClear.length, FORET_GATES.length);
  for (const [x, z, r] of l.keepClear) assert.ok(r >= 5 && FORET_GATES.some((g) => g[0] === x && g[1] === z));
});
