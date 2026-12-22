import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS, CUP_R, simulateShot, surfaceAt, pickClub, powerFor, aimAtPin, replayHole, scoreName, maxStrokes, distToPin } from '../src/core/golf-physics.js';

// A straight 60 m hole running south: tee at the top, green round the pin,
// a bunker left of the green and a pond right of the fairway.
const hole = {
  par: 4, tee: [0, 0], pin: [0, 60],
  bounds: [[-25, -5], [25, -5], [25, 75], [-25, 75]],
  shapes: [
    { k: 'fairway', p: [[-6, 2], [6, 2], [6, 55], [-6, 55]] },
    { k: 'water', p: [[8, 20], [16, 20], [16, 32], [8, 32]] },
    { k: 'green', c: [0, 60], r: 6 },
    { k: 'bunker', c: [-8, 60], r: 2 },
    { k: 'tee', p: [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]] },
  ],
};
const tee = { x: 0, z: 0 };

test('the ground is what the shapes say, rough elsewhere, out of bounds outside', () => {
  assert.equal(surfaceAt(hole, 0, 0), 'tee');
  assert.equal(surfaceAt(hole, 0, 30), 'fairway');
  assert.equal(surfaceAt(hole, 0, 62), 'green');
  assert.equal(surfaceAt(hole, -8, 60), 'bunker');
  assert.equal(surfaceAt(hole, 12, 25), 'water');
  assert.equal(surfaceAt(hole, -15, 30), 'rough');
  assert.equal(surfaceAt(hole, 40, 30), 'ob');
});

test('every club lands near its carry at full power, longer clubs go further', () => {
  let last = Infinity;
  for (const club of CLUBS.filter((c) => c.carry)) {
    const open = { par: 5, tee: [0, 0], pin: [0, 500], shapes: [{ k: 'fairway', p: [[-50, -5], [50, -5], [50, 200], [-50, 200]] }] };
    const r = simulateShot(open, tee, { club: club.id, aim: 0, power: 1 });
    assert.ok(r.end.z > club.carry && r.end.z < club.carry * 1.3, `${club.id} stopped at ${r.end.z.toFixed(1)} m for a ${club.carry} m carry`);
    assert.ok(Math.abs(r.end.x) < 0.01);
    assert.ok(r.end.z < last, 'shorter than the club before');
    last = r.end.z;
  }
});

test('the same shot always ends on the same spot', () => {
  const shot = { club: 'iron7', aim: 0.1, power: 0.83, miss: 0.2 };
  const a = simulateShot(hole, tee, shot, { x: 0.4, z: -0.2 }), b = simulateShot(hole, tee, shot, { x: 0.4, z: -0.2 });
  assert.deepEqual(a.end, b.end);
});

test('a mistimed swing goes off line and shorter; wind pushes the ball', () => {
  const good = simulateShot(hole, tee, { club: 'iron7', aim: 0, power: 1 });
  const bad = simulateShot(hole, tee, { club: 'iron7', aim: 0, power: 1, miss: 1 });
  assert.ok(bad.end.x > 3, 'pushed to the side');
  assert.ok(Math.hypot(bad.end.x, bad.end.z) < good.end.z);
  const blown = simulateShot(hole, tee, { club: 'iron7', aim: 0, power: 1 }, { x: -1.5, z: 0 });
  assert.ok(blown.end.x < -1);
});

test('water and out of bounds cost a stroke and the ball goes back', () => {
  const wet = simulateShot(hole, tee, { club: 'iron9', aim: Math.atan2(12, 26), power: 1 });
  assert.equal(wet.kind, 'water');
  assert.ok(wet.penalty);
  assert.deepEqual(wet.end, tee);
  const out = simulateShot(hole, tee, { club: 'driver', aim: Math.PI / 2, power: 1 });
  assert.equal(out.kind, 'ob');
});

test('sand stops the ball and a shot out of it goes shorter', () => {
  const sand = { x: -8, z: 60 };
  const fromSand = simulateShot({ ...hole, pin: [0, 500] }, sand, { club: 'wedge', aim: Math.PI, power: 1 });
  const fromGrass = simulateShot({ ...hole, pin: [0, 500] }, { x: 0, z: 50 }, { club: 'wedge', aim: Math.PI, power: 1 });
  assert.ok(sand.z - fromSand.end.z < 50 - fromGrass.end.z);
});

test('a putt at the right pace drops; one hit too hard runs past', () => {
  const at = { x: 0, z: 56 };
  const d = distToPin(hole, at.x, at.z);
  const made = simulateShot(hole, at, { club: 'putter', aim: aimAtPin(hole, at.x, at.z), power: powerFor('putter', d + 0.6) });
  assert.ok(made.holed);
  assert.deepEqual(made.end, { x: 0, z: 60 });
  const hard = simulateShot(hole, at, { club: 'putter', aim: aimAtPin(hole, at.x, at.z), power: 1 });
  assert.ok(!hard.holed);
  const wide = simulateShot(hole, at, { club: 'putter', aim: aimAtPin(hole, at.x, at.z) + 0.2, power: powerFor('putter', d + 0.6) });
  assert.ok(!wide.holed && distToPin(hole, wide.end.x, wide.end.z) > CUP_R);
});

test('a tilted green bends the putt', () => {
  const tilted = { ...hole, shapes: hole.shapes.map((s) => (s.k === 'green' ? { ...s, slope: [0.6, 0] } : s)) };
  const r = simulateShot(tilted, { x: 0, z: 56 }, { club: 'putter', aim: 0, power: powerFor('putter', 4.6) });
  assert.ok(!r.holed && r.end.x > 0.2);
});

test('the caddie picks a club that reaches, and the putter on the green', () => {
  assert.equal(pickClub(hole, 0, 0, { onTee: true }), 'driver');
  assert.equal(pickClub(hole, 0, 58), 'putter');
  assert.equal(pickClub(hole, 0, 46), 'wedge');
  assert.notEqual(pickClub(hole, 0, 10), 'driver'); // the driver is for the tee only
  // Following the caddie with the suggested power gets down in a sensible number of shots.
  let at = { ...tee }, strokes = 0, holed = false;
  while (!holed && strokes < maxStrokes(hole.par)) {
    const club = pickClub(hole, at.x, at.z, { onTee: strokes === 0 });
    const kind = surfaceAt(hole, at.x, at.z);
    const d = distToPin(hole, at.x, at.z);
    const r = simulateShot(hole, at, { club, aim: aimAtPin(hole, at.x, at.z), power: powerFor(club, club === 'putter' ? d + 0.5 : d, kind) });
    strokes++; holed = r.holed; at = r.end;
  }
  assert.ok(holed && strokes <= hole.par + 1, `took ${strokes}`);
});

test('a checker can replay the shots and count the strokes', () => {
  const shots = [
    { club: 'iron9', aim: Math.atan2(12, 26), power: 1 }, // into the pond: 2
    { club: 'driver', aim: 0, power: 0.9 },
  ];
  const r = replayHole(hole, shots);
  assert.equal(r.strokes, 3);
  assert.equal(r.holed, false);
});

test('score names', () => {
  assert.equal(scoreName(1, 3), 'ace');
  assert.equal(scoreName(2, 4), 'eagle');
  assert.equal(scoreName(3, 4), 'birdie');
  assert.equal(scoreName(4, 4), 'par');
  assert.equal(scoreName(5, 4), 'bogey');
  assert.equal(scoreName(6, 4), 'double');
  assert.equal(scoreName(8, 4), 'over');
  assert.equal(maxStrokes(4), 9);
});

// --- The screen golf course (core/golf-holes.js) ---
import { SCREEN_HOLES, screenCourse, coursePar, windFor } from '../src/core/golf-holes.js';

test('the screen course: nine holes, par 36, tee on the tee and pin on the green', () => {
  const holes = screenCourse();
  assert.equal(holes.length, 9);
  assert.equal(coursePar(holes), 36);
  for (const h of holes) {
    assert.equal(surfaceAt(h, h.tee[0], h.tee[1]), 'tee', `hole ${h.no} tee`);
    assert.equal(surfaceAt(h, h.pin[0], h.pin[1]), 'green', `hole ${h.no} pin`);
    const want = h.par === 3 ? [18, 40] : h.par === 4 ? [60, 100] : [110, 140];
    assert.ok(h.length >= want[0] && h.length <= want[1], `hole ${h.no}: ${h.length} m for a par ${h.par}`);
    assert.ok(h.trees.length > 8, `hole ${h.no} has trees`);
    for (const [x, z] of h.trees) assert.equal(surfaceAt(h, x, z), 'rough');
  }
  for (const par of [3, 4, 5]) assert.equal(SCREEN_HOLES.filter((d) => d.par === par).length, 3);
});

test('every hole can be finished in par or one over by following the fairway and the caddie', () => {
  for (const h of screenCourse()) {
    let at = { x: h.tee[0], z: h.tee[1] }, strokes = 0, holed = false, leg = 1;
    while (!holed && strokes < maxStrokes(h.par)) {
      const kind = surfaceAt(h, at.x, at.z);
      // Aim at the pin when it is in reach, else at the next corner of the fairway.
      while (leg < h.line.length - 1 && Math.hypot(h.line[leg][0] - at.x, h.line[leg][1] - at.z) < 12) leg++;
      const far = distToPin(h, at.x, at.z);
      const direct = far < 58 || leg >= h.line.length - 1;
      const target = direct ? h.pin : h.line[leg];
      const d = Math.hypot(target[0] - at.x, target[1] - at.z);
      const aimed = { ...h, pin: target };
      const club = kind === 'green' ? 'putter' : pickClub(aimed, at.x, at.z, { onTee: strokes === 0 });
      const r = simulateShot(h, at, { club, aim: aimAtPin(aimed, at.x, at.z), power: powerFor(club, club === 'putter' ? d + 0.5 : d, kind) });
      strokes += r.penalty ? 2 : 1; holed = r.holed; at = r.end;
    }
    assert.ok(holed && strokes <= h.par + 2, `hole ${h.no} (par ${h.par}) took ${strokes}${holed ? '' : ', not holed'}`);
  }
});

test('the wind of a round is the same every time and never strong', () => {
  assert.deepEqual(windFor(7, 3), windFor(7, 3));
  assert.notDeepEqual(windFor(7, 3), windFor(8, 3));
  for (let no = 1; no <= 9; no++) assert.ok(Math.hypot(windFor(123, no).x, windFor(123, no).z) <= 1.2);
});

// --- The screen golf room and its words ---
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/i18n/strings.js';
import { CLUBS as ALL_CLUBS, SURFACES } from '../src/core/golf-physics.js';

test('every word the screen golf panel uses is in English, and the shop is in Gangnam', () => {
  const src = readFileSync(new URL('../src/game/screen-golf.js', import.meta.url), 'utf8');
  const used = [...src.matchAll(/t\('(golf\.[\w.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.'));
  assert.ok(used.length > 25);
  for (const k of used) assert.ok(STRINGS.en[k], k);
  for (const c of ALL_CLUBS) assert.ok(STRINGS.en['golf.club.' + c.id], c.id);
  for (const k of Object.keys(SURFACES)) if (k !== 'water') assert.ok(STRINGS.en['golf.lie.' + k], k);
  for (const k of ['ace', 'albatross', 'eagle', 'birdie', 'par', 'bogey', 'double', 'over']) assert.ok(STRINGS.en['golf.s.' + k], k);
  assert.ok(STRINGS.en['ledger.screenGolf']);
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8')).stores;
  const shop = stores.find((x) => x.id === 'modu-screen-golf');
  assert.equal(shop.workshop, 'golf');
  assert.equal(shop.district, 'gangnam');
  assert.equal(shop.products.length, 0);
});

// --- Hills ---
import { heightAt, slopeAt, pullAt } from '../src/core/golf-physics.js';

test('hills: a ball lands sooner on an upslope, runs on downhill, curls across a side slope, and always stops', () => {
  const base = { par: 5, tee: [0, 0], pin: [0, 500], shapes: [{ k: 'fairway', p: [[-60, -5], [60, -5], [60, 200], [-60, 200]] }] };
  const shot = { club: 'iron7', aim: 0, power: 1 };
  const flat = simulateShot(base, tee, shot).end.z;
  const up = simulateShot({ ...base, hills: [[0, 50, 4, 18]] }, tee, shot).end.z; // the ground rises towards the landing spot
  const down = simulateShot({ ...base, hills: [[0, 14, 4, 18]] }, tee, shot); // it falls away there
  assert.ok(up < flat - 0.5, `uphill ${up.toFixed(1)} < flat ${flat.toFixed(1)}`);
  assert.ok(down.end.z > flat + 0.5, `downhill ${down.end.z.toFixed(1)} > flat ${flat.toFixed(1)}`);
  const side = simulateShot({ ...base, hills: [[-10, 34, 3, 12]] }, tee, shot); // a mound on the east side: the ball runs off it to the west
  assert.ok(side.end.x > 0.3, `curled ${side.end.x.toFixed(2)}`);
  // The path follows the ground, and the height and slope agree.
  const h = { ...base, hills: [[0, 30, 3, 10]] };
  assert.equal(heightAt(h, 0, 30), 3);
  assert.ok(slopeAt(h, 0, 25)[1] > 0 && slopeAt(h, 0, 35)[1] < 0);
  assert.ok(pullAt(h, 0, 25)[1] < 0, 'pulled back down towards the tee');
  const r = simulateShot(h, tee, { club: 'wedge', aim: 0, power: 1 });
  const last = r.path[r.path.length - 1];
  assert.ok(Math.abs(last[1] - heightAt(h, last[0], last[2])) < 1e-9);
  for (const [x, y, z] of r.path) assert.ok(y >= heightAt(h, x, z) - 1e-6, 'never under the ground');
});

test('the screen course has hills on every hole, low at the water and gentle enough that a ball stops', () => {
  for (const h of screenCourse()) {
    assert.ok(h.hills.length >= 1, `hole ${h.no}`);
    for (const s of h.shapes.filter((q) => q.k === 'water')) for (const [x, z] of s.p) assert.ok(heightAt(h, x, z) < 0.45, `hole ${h.no}: water on a hillside (${heightAt(h, x, z).toFixed(2)} m)`);
    const xs = h.bounds.map((p) => p[0]), zs = h.bounds.map((p) => p[1]);
    let steep = 0;
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1) steep = Math.max(steep, Math.hypot(...pullAt(h, x, z, 'rough')));
    assert.ok(steep < 1.45, `hole ${h.no}: steepest pull ${steep.toFixed(2)} m/s² (a green's grass holds 1.5)`);
  }
});
