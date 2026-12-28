// The town map draws Seoul Forest's own walks and water (ui/map-room-parks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRoomParks } from '../src/ui/map-room-parks.js';
import { WALKS } from '../src/data/seoul-forest-plan.js';

const g = () => ({ fills: 0, strokes: 0, closePath() {}, fill() { this.fills++; }, stroke() { this.strokes++; } });

test('the plan comes once the park is on the map, and is drawn then', async () => {
  const points = [], away = g(), view = { scale: 2, poly: (p) => points.push(...p) };
  drawRoomParks(away, { ...view, box: [0, 0, 100, 100], again: () => assert.fail('not asked for elsewhere') });
  const first = g();
  await new Promise((again) => drawRoomParks(first, { ...view, box: [-400, 0, -300, 100], again }));
  assert.equal(first.strokes, 0);
  const then = g();
  drawRoomParks(then, { ...view, box: [-400, 0, -300, 100], again: () => {} });
  assert.deepEqual([then.fills, then.strokes], [3, WALKS.length]);
  // (what is drawn lies inside the box that brings it up)
  assert.ok(points.every(([x, z]) => x > -560 && x < -270 && z > -190 && z < 160));
});
