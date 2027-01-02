// The frame cap and the automatic quality steps (core/graphics-quality.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameRateSetting, savedRate } from '../src/game/frame-rate-setting.js';
import { FramePacer, AutoQuality, createGraphicsQuality, QUALITY, pixelCap } from '../src/core/graphics-quality.js';

const drawn = (hz, fps, seconds = 10) => {
  const p = new FramePacer(fps);
  let n = 0;
  for (let t = 0; t < seconds * 1000; t += 1000 / hz) if (p.ready(t)) n++;
  return n / seconds;
};

test('screens faster than 60 Hz get about 60 frames a second, 60 Hz screens all of theirs', () => {
  for (const hz of [120, 144, 165, 240]) {
    const fps = drawn(hz, 60);
    assert.ok(fps > 55 && fps <= 61, `${hz} Hz → ${fps}`);
  }
  assert.ok(drawn(60, 60) > 59.5);
  assert.ok(drawn(59.94, 60) > 59);
});

test('Battery saver: about 30 frames a second', () => {
  for (const hz of [60, 144]) {
    const fps = drawn(hz, 30);
    assert.ok(fps > 28 && fps <= 31, `${hz} Hz → ${fps}`);
  }
});

test('the quality steps down after the frame rate stays low, not for a short stall', () => {
  const a = new AutoQuality();
  for (let t = 0; t < 30000; t += 1000 / 60) a.frame(1000 / 60, 60);
  assert.equal(a.level, 0); // smooth: stays
  for (let i = 0; i < 20; i++) a.frame(200, 60); // a warp: a few slow frames
  for (let t = 0; t < 5000; t += 1000 / 60) a.frame(1000 / 60, 60);
  assert.equal(a.level, 0);
  let changed = 0;
  for (let t = 0; t < 9000; t += 40) changed += a.frame(40, 60); // 25 fps for 9 s
  assert.equal(a.level, 1);
  assert.equal(changed, 1);
  for (let t = 0; t < 60000; t += 40) a.frame(40, 60);
  assert.equal(a.level, QUALITY.length - 1); // and no further than the last step
});

test('nothing changes in the first seconds while the city loads', () => {
  const a = new AutoQuality();
  for (let t = 0; t < 9000; t += 50) a.frame(50, 60);
  assert.equal(a.level, 0);
});

test('levels and Battery saver set the resolution and shadows', () => {
  let ratio = 2;
  const renderer = { getPixelRatio: () => ratio, setPixelRatio: (r) => { ratio = r; } };
  const sun = { castShadow: true, shadow: { mapSize: { x: 2048, set(a) { this.x = a; } }, map: null } };
  const gfx = createGraphicsQuality({ renderer, sun, dpr: () => 2 });
  assert.deepEqual([ratio, sun.castShadow, sun.shadow.mapSize.x], [2, true, 2048]);
  gfx.setSaver(true);
  assert.deepEqual([ratio, sun.castShadow, gfx.state().fps], [1, false, 30]);
  gfx.setSaver(false);
  assert.deepEqual([ratio, sun.castShadow, gfx.state().fps], [2, true, 60]);
  const phone = createGraphicsQuality({ renderer, sun, capable: false, dpr: () => 3 });
  assert.deepEqual([ratio, sun.castShadow], [1, false]);
  assert.equal(phone.state().level, 0);
});

// Phones (Yozi, 2026-11-21): 30 while standing still, a slow phone stays at 30.
const fakeGfx = (opts = {}) => {
  let ratio = 1;
  const renderer = { getPixelRatio: () => ratio, setPixelRatio: (r) => { ratio = r; } };
  const sun = { castShadow: false, shadow: { mapSize: { x: 2048, set(a) { this.x = a; } }, map: null } };
  return createGraphicsQuality({ renderer, sun, capable: false, dpr: () => 3, rate: 60, ...opts }); // (a phone at 60, unless it says)
};
// Runs a 60 Hz screen from t0 for ms; each frame takes `cost` ms to draw.
const run = (gfx, t0, ms, { cost = 0, onFrame } = {}) => {
  let n = 0, busy = 0;
  for (let t = t0; t < t0 + ms; t += 1000 / 60) {
    if (t < busy) continue; // (still drawing the last frame: this tick is missed)
    onFrame?.(t);
    if (gfx.frame(t)) { n++; busy = t + cost; }
  }
  return (n * 1000) / ms;
};

test('a phone draws 30 a second standing still, 60 as soon as it is touched or the view moves', () => {
  const gfx = fakeGfx({ phone: true });
  gfx.active(0);
  assert.ok(run(gfx, 0, 1500) > 58, 'touched just now: 60');
  const still = run(gfx, 3000, 5000);
  assert.ok(still > 28 && still < 31, 'hands off for 2 s: ' + still);
  gfx.active(8000);
  assert.ok(run(gfx, 8000, 1500) > 58, 'touched again: 60');
  const m = new Array(16).fill(0);
  const walking = run(gfx, 12000, 5000, { onFrame: (t) => { m[12] = t / 1000; gfx.watch(m, t); } });
  assert.ok(walking > 58, 'the camera moving: 60 (' + walking + ')');
});

test('a show in the sky keeps 60 while standing still', () => {
  const gfx = fakeGfx({ phone: true });
  gfx.setStill(false);
  assert.ok(run(gfx, 5000, 5000) > 58);
});

test('computers never drop to 30 for standing still', () => {
  const gfx = fakeGfx({ phone: false });
  assert.ok(run(gfx, 5000, 5000) > 58);
});

test('a phone that cannot keep up settles at a steady 30; a quick one does not', () => {
  const slow = fakeGfx({ phone: true });
  const keepBusy = { onFrame: (t) => slow.active(t), cost: 22 }; // (~40 fps while walking)
  run(slow, 0, 19000, keepBusy);
  assert.equal(slow.state().slow, false, 'not in the first 20 s');
  run(slow, 19000, 12000, keepBusy);
  assert.equal(slow.state().slow, true);
  assert.equal(slow.state().fps, 30);
  const fast = fakeGfx({ phone: true });
  run(fast, 0, 30000, { onFrame: (t) => fast.active(t), cost: 8 });
  assert.equal(fast.state().slow, false);
});

test('standing-still stretches at 30 do not count as a slow phone', () => {
  const gfx = fakeGfx({ phone: true });
  run(gfx, 0, 60000); // never touched: 30 the whole minute
  assert.equal(gfx.state().slow, false);
});

// Board games (Yozi 2026-11-27, hot phones): 30 even while cards are tapped.
test('a phone at a board game stays at 30 while tapping; 60 again once it is closed; computers keep 60', () => {
  const gfx = fakeGfx({ phone: true });
  gfx.setCalm(true);
  const tapping = run(gfx, 0, 5000, { onFrame: (t) => gfx.active(t) });
  assert.ok(tapping > 28 && tapping < 31, 'tapping at the table: ' + tapping);
  gfx.setCalm(false);
  assert.ok(run(gfx, 6000, 1500, { onFrame: (t) => gfx.active(t) }) > 58, 'panel closed, touched: 60');
  const pc = fakeGfx({ phone: false });
  pc.setCalm(true);
  assert.ok(run(pc, 0, 3000) > 58);
});

// A traveller on a top MacBook, 2026-12-21: "a lot of lag".
test('big sharp screens draw at most about 4.2 million pixels; small ones keep resolution 2', () => {
  const box = (area) => {
    let ratio = 0;
    const renderer = { getPixelRatio: () => ratio, setPixelRatio: (r) => { ratio = r; } };
    const sun = { castShadow: true, shadow: { mapSize: { x: 2048, set(a) { this.x = a; } }, map: null } };
    const gfx = createGraphicsQuality({ renderer, sun, dpr: () => 2, area: () => area.v });
    return { gfx, ratio: () => ratio };
  };
  const mac16 = { v: 1728 * 1117 }, b = box(mac16);
  assert.ok(b.ratio() > 1.4 && b.ratio() < 1.5, `16-inch → ${b.ratio()}`);
  assert.ok(1728 * 1117 * b.ratio() ** 2 <= 4.2e6 + 1);
  mac16.v = 1000 * 700; b.gfx.fit(); // a smaller window
  assert.equal(b.ratio(), 2);
  assert.equal(pixelCap(1920 * 1080 * 3), 1); // never under 1
});

test('a step down is remembered for a week, then forgotten', () => {
  let saved = null, now = 0;
  const store = { get: () => saved, set: (v) => { saved = v; } };
  const make = () => {
    let ratio = 0;
    const renderer = { getPixelRatio: () => ratio, setPixelRatio: (r) => { ratio = r; } };
    const sun = { castShadow: true, shadow: { mapSize: { x: 2048, set(a) { this.x = a; } }, map: null } };
    return createGraphicsQuality({ renderer, sun, dpr: () => 2, store, clock: () => now });
  };
  const g = make();
  for (let t = 0; t < 40000; t += 40) g.frame(t); // 25 fps
  assert.ok(g.state().level >= 1);
  const lvl = g.state().level;
  assert.equal(make().state().level, lvl); // reloaded: starts where it was
  now = 8 * 86400000;
  assert.equal(make().state().level, 0);
});

// Yozi 2026-12-27: phones start at 30; 30, 60 or, on a computer, no limit is a choice.
test('a phone at 30 draws 30 and stays sharp; 60 when chosen', () => {
  const gfx = fakeGfx({ phone: true, rate: 30 }), busy = { onFrame: (t) => gfx.active(t) };
  const n = run(gfx, 0, 40000, busy);
  assert.ok(n > 28 && n < 31, `${n}`);
  assert.equal(gfx.state().level, 0);
  gfx.setRate(60);
  assert.ok(run(gfx, 40000, 3000, busy) > 58);
});

test('a computer: 30, 60 or as many as its screen shows', () => {
  const count = (rate) => { const gfx = fakeGfx({ rate }); let n = 0; for (let i = 0; i < 1440; i++) if (gfx.frame(i * (1000 / 144))) n++; return n / 10; };
  assert.ok(Math.abs(count(30) - 30) < 1.5); assert.ok(Math.abs(count(60) - 72) < 2, 'every second frame, never two and then three'); assert.equal(count(Infinity), 144);
});

test('the rate to start at: 60, or what was chosen', () => {
  const at = (phone, kept = {}) => savedRate(phone, (k) => kept[k] ?? null);
  assert.equal(at(true), 60); assert.equal(at(false), 60);
  assert.equal(at(true, { 'mk.frameRate': '30', 'mk.batterySaver': '0' }), 30);
  assert.equal(at(false, { 'mk.frameRate': 'max' }), Infinity); assert.equal(at(true, { 'mk.frameRate': 'max' }), 60);
});

test('a phone that steps down keeps the small people readable, never back to blocks', () => {
  let ratio = 0;
  const renderer = { getPixelRatio: () => ratio, setPixelRatio: (r) => { ratio = r; } };
  const sun = { castShadow: true, shadow: { mapSize: { x: 2048, set(a) { this.x = a; } }, map: null } };
  const gfx = createGraphicsQuality({ renderer, sun, dpr: () => 3, capable: false, sharp: 1.75, phone: true });
  assert.equal(ratio, 1.75);
  for (let t = 0; t < 60000; t += 60) gfx.frame(t); // 16 fps for a minute
  assert.equal(gfx.state().level, 2);
  assert.ok(ratio > 1.2 && ratio < 1.75, `${ratio}`);
  gfx.setSaver(true);
  assert.equal(ratio, 1, 'Battery saver is asked for: the lightest');
});

// Yozi 2027-01-03: the game itself breaks up, also standing still.
test('a computer screen of any speed gets an even pace, the nearest to 60', () => {
  for (const [hz, fps, want] of [[60, 60, 60], [75, 60, 75], [100, 60, 50], [120, 60, 60], [144, 60, 72], [165, 60, 55], [240, 60, 60], [144, 30, 144 / 5], [144, Infinity, 144], [50, 60, 50]]) {
    const p = new FramePacer(fps, { even: true, over: true }), gaps = new Set();
    let last = null, n = 0;
    for (let i = 0; i < hz * 10; i++) {
      if (!p.ready(i * 1000 / hz + (i * 7919 % 10) / 20 - 0.25)) continue;
      if (i > hz * 2) { gaps.add(i - last); n++; }
      last = i;
    }
    assert.equal(gaps.size, 1, `${fps} at ${hz} Hz: ${[...gaps]}`);
    assert.ok(Math.abs(n / 8 - want) < 1, `${fps} at ${hz} Hz → ${n / 8}`);
  }
});

// Yozi 2026-12-30: phones at 60 while moving.
test('phone screens of any speed get an even pace', () => {
  for (const [hz, fps, want] of [[60, 60, 60], [90, 60, 45], [120, 60, 60], [144, 60, 48], [60, 30, 30], [90, 30, 30], [120, 30, 30], [30, 60, 30]]) {
    const p = new FramePacer(fps, { even: true }), gaps = new Set();
    let last = null, n = 0;
    for (let i = 0; i < hz * 10; i++) {
      const jitter = (i * 7919 % 10) / 10 - 0.5; // up to half a ms, as phones round it
      if (!p.ready(i * 1000 / hz + jitter)) continue;
      if (i > hz * 2) { gaps.add(i - last); n++; }
      last = i;
    }
    assert.equal(gaps.size, 1, `${fps} at ${hz} Hz: ${[...gaps]}`);
    assert.ok(Math.abs(n / 8 - want) < 1, `${fps} at ${hz} Hz → ${n / 8}`);
  }
});

const onScreen = (gfx, hz, ms, cost) => { // walking on a screen of hz
  let busy = 0;
  for (let i = 0; i * 1000 / hz < ms; i++) {
    const t = i * 1000 / hz;
    if (t < busy) continue;
    gfx.active(t);
    if (gfx.frame(t)) busy = t + cost;
  }
};

test('a quick 90 Hz phone is not taken for a slow one', () => {
  const gfx = fakeGfx({ phone: true, sharp: 1.75 });
  onScreen(gfx, 90, 60000, 8);
  assert.deepEqual([gfx.state().slow, gfx.state().level], [false, 0]);
});

test('a phone goes to 30 before it loses sharpness, and is remembered; choosing 60 tries again', () => {
  let saved = null;
  const store = { get: () => saved, set: (v) => { saved = v; } }, make = () => fakeGfx({ phone: true, sharp: 1.75, store, clock: () => now });
  let now = 0;
  const gfx = make();
  onScreen(gfx, 60, 60000, 25); // 30 a second is all it can do at 60, and it holds 30
  assert.deepEqual([gfx.state().slow, gfx.state().level, gfx.state().ratio], [true, 0, 1.75]);
  const again = make();
  assert.equal(again.state().slow, true);
  now = 86400000;
  assert.equal(make().state().slow, false, 'a day later it tries again');
  now = 0;
  again.setRate(60);
  assert.deepEqual([again.state().slow, make().state().slow], [false, false]);
});

// Yozi 2026-12-31: the frame rate and Battery saver seemed to get in each other's way.
test('the frame rate row says what is drawn, and picking 60 turns Battery saver off', () => {
  for (const phone of [false, true]) {
    const gfx = fakeGfx({ phone, rate: 60 }), val = { textContent: '' };
    const row = { querySelector: () => val }, saverRow = { setAttribute(k, v) { this.on = v === 'true'; } };
    createFrameRateSetting({ row, saverRow, gfx, phone, t: () => 'max', onLanguageChange() {} });
    const state = () => [val.textContent, saverRow.on];
    let at = 0;
    const draws = (want) => { const n = run(gfx, at, 3000, { onFrame: (t) => gfx.active(t) }); at += 3000; assert.ok(Math.abs(n - want) < 2, `${n}, not ${want}`); };
    assert.deepEqual(state(), ['60', false]); draws(60);
    saverRow.onclick();
    assert.deepEqual(state(), ['30', true]); draws(30);
    saverRow.onclick();
    assert.deepEqual(state(), ['60', false], 'off again: the rate from before'); draws(60);
    saverRow.onclick(); row.onclick();
    assert.deepEqual(state(), ['60', false]); draws(60);
  }
});
