import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CollisionMap, distSqToSeg, pointInPoly } from '../src/core/collision.js';
import { RoadGraph } from '../src/core/route.js';
import { joinRoads } from '../src/core/street-web.js';
import { createStreetGuide } from '../src/game/street-guide.js';

const box = (x0, z0, x1, z1) => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
const R = 0.2, bounds = { minX: -300, minZ: -300, maxX: 300, maxZ: 300 }, hills = { tops: [], ways: [] };
const guideOf = (walls, roads = []) => {
  const collision = new CollisionMap(walls), web = new RoadGraph();
  for (const _ of joinRoads(web, roads, (x, z) => !collision.blocked(x, z, R))) { /* all at once */ }
  return { collision, web, guide: createStreetGuide({ map: { roads }, collision, hills, bounds, roadGraph: web, r: R, web }) };
};
// Auto-walk from a to b: where it ends, and for how many frames it stood still.
const walk = ({ guide }, [ax, az], [bx, bz], frames = 3000) => {
  const p = { x: ax, z: az };
  let poly = guide.plan(ax, az, bx, bz), still = 0;
  for (let n = 0; n < frames && Math.hypot(p.x - bx, p.z - bz) > 1; n++) {
    const at = guide.step(poly, p, 0.2, 0.05);
    if (Math.hypot(at.x - p.x, at.z - p.z) < 0.02) still++;
    p.x = at.x; p.z = at.z;
    if (at.replan) poly = guide.plan(p.x, p.z, bx, bz);
  }
  return { left: Math.hypot(p.x - bx, p.z - bz), still };
};

test('the way goes down an alley under a metre wide', () => {
  // (two long rows of houses, 0.8 m between them, off the middle of a cell)
  const g = guideOf([box(-250, -20, 10.1, 20), box(10.9, -20, 250, 20)]);
  const { left, still } = walk(g, [0, -30], [0, 30]);
  assert.ok(left <= 1 && still < 5, `${left} m left, still ${still} frames`);
});

test('no line through a wall thinner than a cell', () => {
  const g = guideOf([box(-40, 0.45, 40, 0.55)]);
  const poly = g.guide.plan(0, -5, 0, 5);
  assert.ok(poly.some(([x]) => Math.abs(x) > 40), JSON.stringify(poly));
  const { left, still } = walk(g, [0, -5], [0, 5]);
  assert.ok(left <= 1 && still < 5, `${left} m left, still ${still} frames`);
});

test('walls that come later are gone round', () => {
  const g = guideOf([box(-100, -100, -90, -90)]);
  g.guide.plan(0, -10, 0, 10);
  g.collision.add([box(-20, -1, 20, 1)]);
  assert.ok(g.guide.stale(0, -10));
  assert.ok(walk(g, [0, -10], [0, 10]).left <= 1);
});

test('streets drawn apart are joined where they pass, but not through a wall', () => {
  const roads = [{ p: [[0, 0], [100, 0]], w: 4 }, { p: [[108, 3], [200, 3]], w: 4 }, { p: [[0, 30], [100, 30]], w: 4 }];
  const open = guideOf([], roads.slice(0, 2)).web;
  assert.ok(open.route(0, 0, 200, 3).length > 2);
  assert.equal(open.apart, false);
  const shut = guideOf([box(-10, 14, 110, 16)], [roads[0], roads[2]]).web;
  assert.equal(shut.sizes.length, 2);
});

test('land no street leads to is told apart', () => {
  const roads = [{ p: [[0, 0], [1000, 0]], w: 4 }, { p: [[0, 200], [1000, 200]], w: 4 }], { web } = guideOf([], roads);
  web.route(0, 0, 500, 200);
  assert.ok(web.apart);
  web.route(0, 0, 500, 0);
  assert.ok(!web.apart);
});

test('a circle hits an outline just as it did point by point', () => {
  let seed = 5;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let n = 0; n < 200; n++) {
    const k = 3 + Math.floor(rnd() * 12), p = Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2, d = 2 + rnd() * 8; return [Math.cos(a) * d, Math.sin(a) * d]; }), c = new CollisionMap([{ p }]);
    for (let m = 0; m < 50; m++) {
      const x = rnd() * 24 - 12, z = rnd() * 24 - 12, r = 0.1 + rnd();
      assert.equal(c.blocked(x, z, r), pointInPoly(x, z, p) || p.some((q, i) => distSqToSeg(x, z, p[(i + k - 1) % k], q) < r * r));
    }
  }
});

test('a deck is ground over the river, and only there', () => {
  const c = new CollisionMap([box(-100, -10, 100, 10)]);
  c.addDeck([[-2, -60], [2, -60], [2, 60], [-2, 60]]);
  assert.ok(!c.blocked(0, 0, R) && !c.blocked(0, 9, R) && c.blocked(30, 0, R));
});
