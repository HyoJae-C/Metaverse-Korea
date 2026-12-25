import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SHOW_SECONDS, ALERT_SECONDS, DUSK_SECONDS, fireworksAt, nextFireworks, nightAt, program, ACTS, PHOTO_TIME, FINALE_TIME,
  KINDS, XMAS_KINDS, isXmas, COLORS, LIFE, RADIUS, BARGES, nearYeouido, atUV, ORIGIN as FW_ORIGIN, U as FW_U,
} from '../src/core/fireworks-show.js';
import { droneShowAt } from '../src/core/drone-show.js';
import { SHOW_FROM, cycleNumber, cycleStart } from '../src/core/show-clock.js';
import { ORIGIN, U, at } from '../scripts/build-yeouido.mjs';

// A fireworks show's start: 23:10 KST every other day, from 2026-11-13 on.
const N = cycleNumber(Date.UTC(2026, 10, 13, 14)); // 23:00 KST
const FW = (k = 0) => cycleStart(N + 12 * k) + SHOW_FROM;

test('23:10 KST every other day, never with the drone show', () => {
  const start = FW();
  assert.equal(fireworksAt(start - (ALERT_SECONDS + 5) * 1000), null, 'nothing before the notice');
  assert.equal(fireworksAt(start - ALERT_SECONDS * 1000 + 1000).start, start, 'the 10-minute notice');
  const mid = fireworksAt(start + SHOW_SECONDS * 500); // (halfway)
  assert.ok(mid.on && mid.night === 1);
  assert.equal(droneShowAt(start + SHOW_SECONDS * 500), null, 'no drones the same night');
  assert.equal(fireworksAt(start - 60 * 60e3), null, 'no show in the day');
  assert.equal(nextFireworks(start - 60 * 60e3), start);
  assert.equal(new Date(start + 9 * 3600e3).toISOString().slice(0, 16), '2026-11-13T23:10');
  assert.equal(nextFireworks(start + 30 * 60e3), FW(1), 'the next one two days later');
  assert.equal(FW(1) - start, 48 * 3600e3);
  assert.ok(droneShowAt(start + 24 * 3600e3 + 60e3)?.on, 'the drones the day in between');
  let n = 0;
  for (let s = nextFireworks(start - 1); s < start + 7 * 24 * 3600e3; s = nextFireworks(s)) n++;
  assert.equal(n, 4, 'four in a week');
});

test('Yeouido\'s sky darkens before the show and brightens after it, smoothly', () => {
  assert.equal(nightAt(-DUSK_SECONDS - 1), 0);
  assert.equal(nightAt(0), 1);
  assert.equal(nightAt(SHOW_SECONDS + DUSK_SECONDS + 1), 0);
  let prev = 0;
  for (let t = -DUSK_SECONDS; t <= 0; t += 5) { const k = nightAt(t); assert.ok(k >= prev && k - prev < 0.08, `t ${t}`); prev = k; }
});

test('the program: the same for everyone, no long waits, a photo time and a finale', () => {
  const start = FW();
  const a = program(start), b = JSON.parse(JSON.stringify(program(start)));
  assert.deepEqual(a, b, 'one program per show');
  assert.notDeepEqual(program(FW(1)).slice(0, 5), a.slice(0, 5), 'each show is a little different');
  assert.ok(a.length > 1000 && a.length < 5000, `${a.length} bursts`);
  for (let i = 1; i < a.length; i++) {
    assert.ok(a[i].t >= a[i - 1].t, 'in time order');
    assert.ok(a[i].t - a[i - 1].t < 2.5, `no gap over 2.5 s (at ${a[i].t})`);
  }
  assert.equal(SHOW_SECONDS, 525, '70 minutes on the game clock: short enough to stay special');
  for (const k of KINDS) assert.ok(a.some((x) => x.kind === k), `${k} comes up`);
  assert.ok(a[0].t < 1 && a.at(-1).t < SHOW_SECONDS && a.at(-1).t > SHOW_SECONDS - 1);
  for (const x of a) assert.ok(KINDS.includes(x.kind) && LIFE[x.kind] && RADIUS[x.kind] && x.barge >= 0 && x.barge < BARGES.length && (x.kind === 'fan' ? x.h < 10 : x.h > 25), JSON.stringify(x));
  const photo = a.filter((x) => x.t >= PHOTO_TIME[0] && x.t < PHOTO_TIME[1]);
  assert.ok(photo.length > 30 && photo.every((x) => x.kind === 'willow'), 'gold willows at photo time');
  const perMin = (t0) => a.filter((x) => x.t >= t0 && x.t < t0 + 60).length;
  assert.ok(perMin(450) > 4 * perMin(30), `finale ${perMin(450)}/min, opening ${perMin(30)}/min`);
  assert.ok(!a.some((x) => ['heart', 'star', 'smile'].includes(x.kind)), 'no hearts, stars or smiles: those are the drone show\'s');
});

test('barges in the river between the island and Hongdae; the night only around Yeouido', () => {
  assert.deepEqual(FW_ORIGIN, ORIGIN, 'the same frame as the island map');
  assert.deepEqual(FW_U, U);
  const region = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/region.json', import.meta.url)));
  const map = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/districts/yeouido.json', import.meta.url)));
  const inPoly = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r; } return r; };
  for (const [u, v] of BARGES) {
    const [x, z] = atUV(u, v);
    assert.ok(inPoly(x, z, region.water[0].p), `barge at ${u},${v} floats on the Han`);
    assert.ok(map.landmarks.some((l) => l.type === 'fwbarge' && Math.hypot(l.x + ORIGIN[0] - x, l.z + ORIGIN[1] - z) < 0.5), 'its model is on the map');
  }
  const lawn = at(13, 20);
  assert.equal(nearYeouido(lawn[0] + ORIGIN[0], lawn[1] + ORIGIN[1]), 1, 'night on the lawn');
  assert.equal(nearYeouido(-2776.7, -16.7), 1, 'night at the bridge\'s Hongdae end');
  assert.equal(nearYeouido(-2977, -216), 0, 'day in the middle of Hongdae');
  assert.equal(nearYeouido(0, 0), 0, 'day in Seongsu');
  assert.equal(nearYeouido(...atUV(-300, 400)), 1, 'night on the south side of the island too');
});

test('volleys: now and then several shells burst at the same moment, across the barges', () => {
  const a = program(FW());
  const at = new Map();
  for (const x of a) if (x.kind !== 'fan') at.set(x.t, [...(at.get(x.t) || []), x]);
  const volleys = [...at.values()].filter((v) => v.length >= 3 && new Set(v.map((x) => x.barge)).size >= 2); // (a cluster is one barge)
  assert.ok(volleys.length > 100, `${volleys.length} volleys`);
  // (a sweep's later shells can land on the same moment as the next shot,
  // so now and then two kinds share one)
  assert.ok(volleys.filter((v) => v.every((x) => x.kind === v[0].kind)).length > volleys.length * 0.95, 'one kind per volley');
  const salvo = volleys.filter((v) => v[0].t >= 235 && v[0].t < 270);
  assert.ok(salvo.length > 15 && salvo.every((v) => v.length >= 5), 'the salvo is all volleys of 5 to 7');
  assert.ok(volleys.some((v) => v[0].t >= FINALE_TIME && v.length >= 7), 'big volleys in the finale');
});

test('rings are rare, no saturns; the basic peony leads the mix', () => {
  const c = {}; let n = 0;
  for (let d = 0; d < 12; d++) for (const b of program(1.8e12 + d * 6 * 3600e3)) { c[b.kind] = (c[b.kind] || 0) + 1; n++; }
  assert.ok((c.ring || 0) / n < 0.04 && !c.saturn, JSON.stringify(c));
  assert.ok(Object.entries(c).every(([k, v]) => k === 'peony' || k === 'fan' || v < c.peony), JSON.stringify(c));
});

test('built like a festival: stacked clusters, fans on the water, a beat every minute, a gold curtain to end', () => {
  const a = program(FW());
  const together = (x) => a.filter((y) => y.barge === x.barge && Math.abs(y.t - x.t) < 0.3 && y.kind !== 'fan').length;
  assert.ok(a.filter((x) => x.kind !== 'fan' && together(x) >= 2).length > a.length / 3, 'most shots come several at once from one barge');
  assert.ok(a.some((x) => x.kind === 'fan') && a.filter((x) => x.kind === 'fan').every((x) => x.h < 10), 'low fans on the barges');
  for (let t0 = 12; t0 < PHOTO_TIME[0] - 60; t0 += 60) assert.ok(a.some((x) => x.t >= t0 && x.t < t0 + 60 && x.kind === 'fan'), `a highlight with fans in the minute from ${t0} s`);
  const last = a.filter((x) => x.t >= 513 && x.kind !== 'fan');
  assert.ok(last.length >= 14 && last.every((x) => x.kind === 'kamuro'), 'the gold curtain at the end');
  const high = a.filter((x) => x.h > 80).length;
  assert.ok(high > 40 && high < a.length / 5, `${high} high shells: now and then, not always`);
  const swept = a.filter((x, i) => x.kind !== 'fan' && i > 0 && a[i - 1].kind === x.kind && Math.abs(x.t - a[i - 1].t - 0.14) < 0.011).length;
  assert.ok(swept > 100, `${swept} shells in sweeps along the river`);
  assert.ok(a.slice(0, 3).every((x) => x.kind === 'willow') && new Set(a.slice(0, 3).map((x) => x.barge)).size === 3, 'curtain up: a willow from each barge');
});

test('the three acts differ: act 1 warm and low, act 2 cool and higher, act 3 every colour over the widest range', () => {
  const warm = ['#ff4d5e', '#ff9a3c', '#ffd34d', '#ff7ae0', '#ff7a5c', '#ffffff'];
  const of = (t0, t1) => { const h = [], c = {}; for (let d = 0; d < 8; d++) for (const b of program(1.8e12 + d * 6 * 3600e3)) if (b.t >= t0 && b.t < t1 && !['fan', 'small', 'willow', 'kamuro'].includes(b.kind)) { h.push(b.h); c[b.color] = (c[b.color] || 0) + 1; } h.sort((a, b) => a - b); return { h, c, med: h[h.length >> 1], n: h.length }; };
  const a1 = of(70, 150), a2 = of(168, 235), a3 = of(270, 330);
  const share = (a, list) => list.reduce((s, k) => s + (a.c[k] || 0), 0) / a.n;
  assert.ok(share(a1, warm) > 0.9, `act 1 is warm (${share(a1, warm).toFixed(2)})`);
  assert.ok(share(a2, warm.slice(0, 5)) < 0.1, `act 2 is cool (${share(a2, warm.slice(0, 5)).toFixed(2)})`);
  assert.equal(Object.keys(a3.c).length, COLORS.length, 'act 3 uses every colour');
  assert.ok(a2.med > a1.med + 10, `act 2 opens higher than act 1 (${a1.med.toFixed(0)} → ${a2.med.toFixed(0)} m)`);
  const range = (a) => a.h[Math.floor(a.n * 0.9)] - a.h[Math.floor(a.n * 0.1)];
  assert.ok(range(a3) > range(a1) + 10, `act 3 spans more height than act 1 (${range(a1).toFixed(0)} → ${range(a3).toFixed(0)} m)`);
  assert.ok(a3.h.at(-1) < 110, 'nothing so high it leaves the view');
});

test('five patterns, one per show in turn; each keeps the length, the photo time, the finale and the gold curtain', async () => {
  const { PATTERNS, patternOf, programOf } = await import('../src/core/fireworks-patterns.js');
  assert.equal(PATTERNS.length, 5);
  assert.equal(PATTERNS[0].acts, ACTS, 'the first is the festival');
  const first = Date.UTC(2026, 10, 21, 14, 10), two = 48 * 3600e3; // 2026-11-21 23:10 KST
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((k) => patternOf(first + k * two)), [0, 1, 2, 3, 4, 0, 1], 'the next pattern every show');
  assert.equal(patternOf(first - 9 * 3600e3), 0, 'an extra show earlier that day repeats the day\'s pattern');
  assert.equal(patternOf(first + 20 * 3600e3), 0, 'and one the day after too');
  assert.deepEqual(programOf(first + two), program(first + two, PATTERNS[1].acts));
  const sig = new Set();
  for (const [i, { name, acts }] of PATTERNS.entries()) {
    assert.deepEqual([acts[0].from, acts.at(-1).to], [0, SHOW_SECONDS], name);
    for (let k = 1; k < acts.length; k++) assert.equal(acts[k].from, acts[k - 1].to, `${name}: no hole before ${acts[k].from} s`);
    for (let d = 0; d < 4; d++) {
      const a = program(first + (i + 5 * d) * two, acts);
      assert.ok(a.length > 1000 && a.length < 5000, `${name}: ${a.length} bursts`);
      for (let k = 1; k < a.length; k++) assert.ok(a[k].t >= a[k - 1].t && a[k].t - a[k - 1].t < 2.5, `${name}: no gap over 2.5 s (at ${a[k].t})`);
      assert.ok(a[0].t < 1 && a.at(-1).t < SHOW_SECONDS && a.at(-1).t > SHOW_SECONDS - 1, name);
      const kinds = isXmas(first + (i + 5 * d) * two) ? [...KINDS, ...XMAS_KINDS] : KINDS; // (snowflakes and trees at Christmas only)
      assert.ok(a.every((x) => kinds.includes(x.kind) && (x.kind === 'fan' ? x.h < 10 : x.h > 25 && x.h < 115)), name);
      const photo = a.filter((x) => x.t >= PHOTO_TIME[0] && x.t < PHOTO_TIME[1]);
      assert.ok(photo.length > 30 && photo.every((x) => x.kind === 'willow'), `${name}: gold willows at photo time`);
      const last = a.filter((x) => x.t >= 513 && x.kind !== 'fan');
      assert.ok(last.length >= 14 && last.every((x) => x.kind === 'kamuro'), `${name}: the gold curtain at the end`);
      const perMin = (t0) => a.filter((x) => x.t >= t0 && x.t < t0 + 60).length;
      assert.ok(perMin(450) > 2 * perMin(20), `${name}: the finale is the fullest (${perMin(450)} a minute, opening ${perMin(20)})`);
      assert.ok(!a.some((x) => x.kind === 'saturn'), 'no saturns');
    }
    sig.add(JSON.stringify(acts.slice(1, 6).map((x) => [x.from, x.kinds, x.palette])));
  }
  assert.equal(sig.size, 5, 'five different middles');
  // what each is about
  const mid = (i) => program(first + i * two, PATTERNS[i].acts).filter((x) => x.t >= 12 && x.t < PHOTO_TIME[0] && x.kind !== 'fan');
  const gold = mid(1), golds = ['#ffc861', '#ffffff', '#ffd34d', '#ff9a3c'];
  assert.ok(gold.every((x) => golds.includes(x.color) && golds.includes(x.color2)), 'gold night: gold and white only');
  const red = mid(2).filter((x) => x.t >= 13 && x.t < 48);
  assert.ok(red.every((x) => ['#ff4d5e', '#ff7a5c'].includes(x.color)), 'rainbow: the sky starts all red');
  const waves = mid(3), early = waves.filter((x) => x.t < 75), late = waves.filter((x) => x.t >= 260);
  const mean = (l) => l.reduce((s, x) => s + x.h, 0) / l.length;
  assert.ok(mean(late) > mean(early) + 15, `waves: rising (${mean(early).toFixed(0)} → ${mean(late).toFixed(0)} m)`);
  const rhythm = mid(4), per = (t0, t1) => rhythm.filter((x) => x.t >= t0 && x.t < t1).length / (t1 - t0);
  assert.ok(per(50, 60) > 6 * per(61, 74), `rhythm: a rush, then quiet (${per(50, 60).toFixed(1)} → ${per(61, 74).toFixed(1)} a second)`);
});

test('at Christmas: red, green, gold, white, snowflakes and trees; back to normal after', async () => {
  const { XMAS_COLORS, TREE_TIMES, STAR_TIMES } = await import('../src/core/fireworks-show.js');
  const { programOf } = await import('../src/core/fireworks-patterns.js');
  const xmas = Date.UTC(2026, 11, 25, 14, 10), after = Date.UTC(2026, 11, 27, 14, 10);
  assert.ok(isXmas(xmas) && !isXmas(after));
  const a = programOf(xmas), ok = [...XMAS_COLORS, '#ffc861', '#a8e4ff'];
  for (const b of a) assert.ok(ok.includes(b.color) && ok.includes(b.color2) && LIFE[b.kind] && RADIUS[b.kind] && b.kind !== 'rainbow', JSON.stringify(b));
  assert.equal(a.filter((b) => b.kind === 'tree').length, TREE_TIMES.length);
  assert.equal(a.filter((b) => b.kind === 'star').length, STAR_TIMES.length);
  assert.ok(a.filter((b) => b.kind === 'snow').length > 40);
  assert.ok(a.every((b, i) => !i || a[i - 1].t <= b.t));
  assert.ok(programOf(after).every((b) => !XMAS_KINDS.includes(b.kind)));
});
