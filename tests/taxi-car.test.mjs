import test from 'node:test';
import assert from 'node:assert/strict';
import { santaDriver } from '../src/game/taxi-car.js';

// The taxi driver wears a Santa hat from 1 to 30 December, Seoul days.
test('Santa hat days follow the Seoul calendar', () => {
  const kst = (s) => Date.parse(s + '+09:00');
  assert.equal(santaDriver(kst('2026-11-30T23:59:00')), false);
  assert.equal(santaDriver(kst('2026-12-01T00:00:00')), true);
  assert.equal(santaDriver(kst('2026-12-25T12:00:00')), true);
  assert.equal(santaDriver(kst('2026-12-30T23:59:00')), true);
  assert.equal(santaDriver(kst('2026-12-31T00:00:00')), false);
});

// A long frame (the drop-off loading, a hidden tab) must still let the
// person out of the taxi, or they stay invisible.
test('a long frame still lets the person out', async () => {
  const { driveTaxi } = await import('../src/game/taxi-car.js');
  let t = 0, queued = null;
  const realPerf = globalThis.performance, realRaf = globalThis.requestAnimationFrame, realCaf = globalThis.cancelAnimationFrame;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => t }, configurable: true, writable: true });
  globalThis.requestAnimationFrame = (f) => { queued = f; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ width: 10 })), set: (o, k, v) => { o[k] = v; return true; } });
  const hadDoc = 'document' in globalThis;
  if (!hadDoc) globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  try {
    for (const dropOff of [true, false]) {
      let shown = 0, hidden = 0, done = 0;
      t = 0;
      const scene = { add() {}, remove() {} };
      driveTaxi({ scene, at: { sx: 0, sz: 0, ux: 0, uz: 1 }, dropOff, show: () => shown++, hide: () => hidden++, done: () => done++ });
      t = 20000; // 20 s later, one frame
      const f = queued; queued = null; f();
      assert.equal(dropOff ? shown : hidden, 1);
      assert.equal(done, 1);
    }
  } finally {
    Object.defineProperty(globalThis, 'performance', { value: realPerf, configurable: true, writable: true });
    globalThis.requestAnimationFrame = realRaf; globalThis.cancelAnimationFrame = realCaf;
    if (!hadDoc) delete globalThis.document;
  }
});
