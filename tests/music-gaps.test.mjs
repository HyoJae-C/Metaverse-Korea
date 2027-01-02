import { test } from 'node:test';
import assert from 'node:assert/strict';

// No holes in the music (Yozi 2026-12-31: the street's music and the songs in
// Gocheok dome stopped for a moment now and then).
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
class FakeAC {
  constructor(opt) { this.opt = opt; this.currentTime = 0; this.sampleRate = 100; this.destination = {}; }
  createGain() { return { gain: param(), connect: (x) => x, disconnect() { this.cut = true; } }; }
  createBiquadFilter() { return { frequency: param(), connect: (x) => x }; }
  createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
}
globalThis.window = { AudioContext: FakeAC };
globalThis.addEventListener = () => {};
globalThis.document = { hidden: false, addEventListener() {} };
const { Music, MUSIC_BUFFER } = await import('../src/core/music.js');
const { GocheokSound } = await import('../src/core/gocheok-sound.js');

test('the page stops for a second: not a note is missed', () => {
  const m = new Music(), at = [];
  m._init(); m._playStep = (s, t) => at.push([t, m.ctx.currentTime]);
  m._schedule();
  m.ctx.currentTime = 1; // (nothing ran for a second)
  m._schedule();
  assert.ok(at.length > 3 && at.every(([t, now]) => t >= now), 'every note was booked before its time');
});

test('another song: the notes booked ahead go, and it starts at once', () => {
  const m = new Music();
  m._init(); m._playStep = () => {};
  m._schedule();
  const old = m.out;
  assert.ok(m.nextTime > 1);
  m.setTrack({ id: 'x', bpm: 60, swing: 1 });
  assert.notEqual(m.out, old);
  assert.ok(m.nextTime < 0.1);
});

test('the dome\'s song: small drifts never jump it, and its speed keeps steady', () => {
  const g = new GocheokSound(() => null);
  let jumps = 0, rates = 0, at = 50, rate = 1;
  g.ctx = { currentTime: 100, outputLatency: 0.02 }; g.off = 0; g.jumped = 0;
  g.el = { paused: false, seeking: false, readyState: 4, get currentTime() { return at; }, set currentTime(v) { jumps++; at = v; }, get playbackRate() { return rate; }, set playbackRate(v) { rates++; rate = v; } };
  let clock = 50;
  const run = (s, late) => { for (let n = 0; n < s * 25; n++) { g.ctx.currentTime += 0.04; clock += 0.04; at += 0.04 * rate; g.ctx.outputLatency = late(n); g._follow({ pt: clock + 0.1, len: 200 }); } };
  run(20, (n) => 0.02 + (n % 2) * 0.05); // (a jittery latency figure)
  assert.deepEqual([jumps, rates], [0, 0]);
  run(10, (n) => (n % 100 < 50 ? 0.02 : 0.42)); // (one that hops)
  assert.equal(jumps, 0);
  at -= 0.5; run(60, () => 0.02); // half a second behind: caught up by speed
  assert.equal(jumps, 0);
  assert.ok(Math.abs(at - clock) < 0.1, `off by ${at - clock}`);
  at -= 5; run(5, () => 0.02); // the computer slept
  assert.equal(jumps, 1);
});

test('music to listen to asks for a big sound buffer, a game played to the beat does not', () => {
  const street = new Music(MUSIC_BUFFER), karaoke = new Music();
  street._init(); karaoke._init();
  assert.ok(street.ctx.opt.latencyHint >= 0.1);
  assert.equal(karaoke.ctx.opt, undefined);
});
