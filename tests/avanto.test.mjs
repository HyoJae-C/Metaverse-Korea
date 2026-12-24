import test from 'node:test';
import assert from 'node:assert/strict';
import { Dip, heatUp, heatDown, wave, BREATH } from '../src/core/avanto.js';

const run = (heat, tap) => { const d = new Dip(heat); while (!d.over && d.t < 500) { d.tick(0.05); tap(d); } return d; };

test('the sauna: hot in about 20 seconds with ladles, the upper bench is quicker, it fades outside', () => {
  let up = 0, low = 0, t = 0;
  while (up < 100) { up = heatUp(up, 0.1, true); low = heatUp(low, 0.1, false); t += 0.1; if (Math.round(t * 10) % 80 === 0) up = wave(up); }
  assert.ok(t > 12 && t < 25, String(t));
  assert.ok(low < 75);
  assert.equal(heatDown(1, 60), 0);
  assert.equal(wave(95), 100);
});

test('the ice hole: heat buys time, calm breaths more, and everyone comes out in the end', () => {
  const cold = run(0, () => {}), hot = run(100, () => {});
  assert.ok(cold.t < 7 && hot.t > 19 && hot.t < 21);
  assert.ok(!cold.proper && hot.proper);
  const calm = run(100, (d) => { if (d.lungs > 0.985) d.breathe(); });
  assert.ok(calm.t > 32 && calm.t < 60 && calm.good >= 7, `${calm.t} ${calm.good}`);
  const wild = run(100, (d) => { d.breathe(); });
  assert.ok(wild.t < hot.t, 'tapping all the time only makes you gasp');
});

test('one try a breath', () => {
  const d = new Dip(100);
  d.tick(BREATH / 2);
  assert.equal(d.breathe(), 'good');
  assert.equal(d.breathe(), null);
  d.tick(BREATH / 2 + 0.1);
  assert.equal(d.breathe(), 'gasp');
});
