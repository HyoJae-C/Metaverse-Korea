import test from 'node:test';
import assert from 'node:assert/strict';
import { xmasPhase, pickTrees, dressedAt, dressFor, SLOT_MS } from '../src/core/xmas-trees.js';
import { bareTree, redPine, TIPS, limbPoints } from '../src/core/bare-tree.js';
import { BARE, leafColor, ginkgoColor, MIX } from '../src/core/season.js';
import * as THREE from 'three';

const kst = (m, d, h = 12) => Date.UTC(2026, m - 1, d, h - 9);

test('phases follow the Korean date', () => {
  assert.equal(xmasPhase(kst(11, 30)), 0);
  assert.equal(xmasPhase(kst(12, 3)), 1);
  assert.equal(xmasPhase(kst(12, 7, 23)), 1);
  assert.equal(xmasPhase(kst(12, 8, 0.5)), 2); // (00:30 on the 8th in Korea is still the 7th in UTC)
  assert.equal(xmasPhase(kst(12, 31, 23)), 2);
  assert.equal(xmasPhase(kst(13, 1, 1)), 0);
  assert.equal(xmasPhase(kst(11, 1), 2), 2);
});

test('trees picked in Seongsu and Hongdae, biggest and by the shops first', () => {
  const crowns = [];
  for (let i = 0; i < 300; i++) crowns.push([((i * 37) % 600) - 300, ((i * 53) % 600) - 300, 1, 0.5 + (i % 7) / 10, 0, 'round']);
  crowns.push([-2946, -270, 1, 1, 0, 'round'], [5000, 5000, 1, 3, 0, 'round']);
  const p1 = pickTrees(crowns, [[0, 0]], 1), p2 = pickTrees(crowns, [[0, 0]], 2);
  assert.equal(p1.filter((t) => t.area === 'seongsu').length, 16);
  assert.equal(p2.filter((t) => t.area === 'seongsu').length, 48);
  assert.ok(p1.some((t) => t.area === 'hongdae'));
  assert.ok(!p2.some((t) => t.i === crowns.length - 1), 'far away trees never');
  assert.deepEqual(pickTrees(crowns, [], 0), []);
});

test('phase 1 is rare and short, phase 2 always on', () => {
  let on = 0, n = 0;
  for (let k = 0; k < 24; k++) for (let ms = kst(12, 4, 0); ms < kst(12, 5, 0); ms += 60000) { n++; if (dressedAt(k, ms, 1)) on++; }
  const share = on / n;
  assert.ok(share > 0.05 && share < 0.16, `share ${share}`);
  // A dressed tree stays dressed a few minutes, not a whole slot.
  const k = 3; let longest = 0, run = 0;
  for (let ms = kst(12, 4, 0); ms < kst(12, 6, 0); ms += 60000) { run = dressedAt(k, ms, 1) ? run + 1 : 0; longest = Math.max(longest, run); }
  assert.ok(longest <= SLOT_MS / 60000 / 2, `longest ${longest} min`);
  assert.equal(dressedAt(5, kst(12, 10), 2), true);
  assert.equal(dressedAt(5, kst(12, 10), 0), false);
  for (let k2 = 0; k2 < 50; k2++) {
    const d = dressFor(k2, 1, 0);
    assert.ok(d.baubles <= 2 && !d.star && (d.baubles > 0) !== (d.lights > 0));
  }
  assert.ok(dressFor(1, 2, 0).star && dressFor(1, 2, 0).baubles >= 5 && !dressFor(1, 2, 9).star);
});

test('winter: bare branches, no yellow ginkgos', () => {
  assert.equal(BARE, true);
  for (const kind of ['round', 'ginkgo']) {
    const g = bareTree(kind);
    const tris = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    assert.ok(tris <= 85, `${kind} ${tris} triangles`);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.max.y <= (kind === 'round' ? 3.8 : 5.3));
    assert.ok(TIPS[kind].length >= 4 && limbPoints(kind, 5).length >= 20);
  }
  assert.ok(redPine().attributes.position.count / 3 <= 120);
  const green = new THREE.Color('#8fcf7a');
  const yellowish = (c) => c.r > 0.8 && c.g > 0.6 && c.b < 0.4;
  for (let i = 0; i < 40; i++) {
    assert.ok(!yellowish(ginkgoColor(green, i / 40)));
    assert.ok(!yellowish(leafColor(green, i / 40, MIX.park)));
  }
});
