// Seoul Forest's flower gardens at the people's size (?scale=quarter,
// game/quarter-landmarks.js smallerGardens).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PEOPLE_Q } from '../src/core/world-scale.js';
import { smallerGardens } from '../src/game/quarter-landmarks.js';

const read = () => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/map.json', import.meta.url)));
const mid = (p) => [0, 1].map((k) => (Math.min(...p.map((q) => q[k])) + Math.max(...p.map((q) => q[k]))) / 2);

test('a garden shrinks with its benches, their blockers and the walk to it', () => {
  const was = read(), map = read(), k = PEOPLE_Q;
  smallerGardens(map, k);
  const g = map.landmarks.find((l) => l.type === 'rosegarden');
  const on = (m) => m.landmarks.filter((l) => l.type === 'bench' && Math.hypot(l.x - g.x, l.z - g.z) < 12).map((l) => Math.hypot(l.x - g.x, l.z - g.z));
  assert.equal(on(map).length, on(was).length);
  on(map).forEach((d, i) => assert.ok(Math.abs(d - on(was)[i] * k) < 1e-6));
  for (const b of map.landmarks.filter((l) => l.type === 'bench' && Math.hypot(l.x - g.x, l.z - g.z) < 12)) assert.ok(map.blockers.some((q) => { const [x, z] = mid(q.p); return Math.hypot(x - b.x, z - b.z) < 0.3; }), `${b.x},${b.z}`);
  assert.ok(map.roads.slice(was.roads.length).some((r) => Math.hypot(r.p[1][0] - g.x, r.p[1][1] - g.z) < g.r * k + 1), 'a walk reaches the hedge');
  assert.equal(map.blockers.length, was.blockers.length);
});
