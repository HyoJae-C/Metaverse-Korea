// Seoul Forest's deer stay in their paddock, off its fence, its rack and each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { APART, OFF_FENCE, createHerd } from '../src/core/forest-deer.js';
import { DEER, ITEMS } from '../src/core/seoul-forest-places.js';
import { edgeDist, inPoly } from '../src/core/seoul-forest-lid.js';
import { PEOPLE_K } from '../src/core/world-scale.js';

test('ten minutes in the paddock', () => {
  const l = ITEMS.find((q) => q.type === 'deerpen'), pen = l.p.map(([x, z]) => [x - DEER.x, z - DEER.z]), k = PEOPLE_K;
  for (const seed of [7, 99, 12345]) {
    const { herd, step } = createHerd(pen, l.deer, k, seed), walked = herd.map(() => 0);
    assert.equal(herd.length, l.deer, 'room for all of them');
    for (let t = 0; t < 600; t += 0.05) {
      const was = herd.map((d) => [d.x, d.z]);
      step(0.05);
      herd.forEach((d, i) => {
        walked[i] += Math.hypot(d.x - was[i][0], d.z - was[i][1]) / k;
        assert.ok(inPoly(d.x, d.z, pen) && edgeDist(d.x, d.z, pen) > (OFF_FENCE - 0.01) * k, `inside the fence at ${t.toFixed(1)} s`);
        assert.ok(Math.hypot(d.x, d.z) > 1.6 * k, 'not in the hay rack');
        for (const o of herd.slice(i + 1)) assert.ok(Math.hypot(d.x - o.x, d.z - o.z) > (APART - 0.05) * k, `two apart at ${t.toFixed(1)} s`);
      });
    }
    assert.ok(walked.every((m) => m > 15), `all wander (${walked.map(Math.round)} m)`);
  }
});
