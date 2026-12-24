// The clubs' Christmas (src/game/xmas-clubs.js): every club has its own, and
// nothing that stands in it is in anyone's way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clubParts, themeOf, ledPicture } from '../src/game/xmas-clubs.js';

const clubs = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8'));
const all = (Array.isArray(clubs) ? clubs : clubs.stores).filter((s) => s.category === 'club');
const ROOM = { w: 22, d: 16, h: 4.6 };

test('each club has a Christmas of its own', () => {
  assert.ok(all.length >= 3);
  assert.equal(new Set(all.map(themeOf)).size, all.length);
});

test('what stands in a club leaves the door, the floor, the stage and the bar free', () => {
  const free = [[-2, 4, 2, 8], [-4.8, -1.4, 4.8, 5], [-5.5, -8, 5.5, -4.3], [7.4, -2.4, 11, 4.6]]; // x0, z0, x1, z1
  for (const store of all) {
    const { list, blocks } = clubParts(themeOf(store), ROOM);
    for (const [x, z, sx, sz] of blocks) for (const [x0, z0, x1, z1] of free) {
      assert.ok(x + sx / 2 <= x0 || x - sx / 2 >= x1 || z + sz / 2 <= z0 || z - sz / 2 >= z1, `${store.id}: ${x}, ${z}`);
    }
    let tris = 0;
    for (const g of list) {
      g.computeBoundingBox();
      const b = g.boundingBox;
      tris += g.attributes.position.count / 3;
      assert.ok(g.attributes.color && !g.index && !g.attributes.uv, store.id); // (or they can't be merged)
      assert.ok(b.max.y < ROOM.h + 0.05, `${store.id}: through the ceiling`);
      // Over the open floor things hang above everyone's head.
      if (b.min.x > -4.8 && b.max.x < 4.8 && b.min.z > -1.4) assert.ok(b.min.y > 2.6, `${store.id}: hangs at ${b.min.y}`);
    }
    assert.ok(tris < 25000, `${store.id}: ${tris} triangles`);
  }
});

test('the LED wall draws with and without music', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  for (const store of all) for (const e of [0, 1]) ledPicture(themeOf(store).led)(g, 3, e, e);
});

test('the clubs and Finland end together, 31 December 20:00 in Korea', async () => {
  const { clubXmas } = await import('../src/core/club-season.js');
  const { arcticOpen, ARCTIC_UNTIL, ARCTIC_END } = await import('../src/core/arctic.js');
  const { XMAS_END } = await import('../src/game/gimpo-forecourt.js');
  const end = Date.parse('2026-12-31T20:00:00+09:00');
  for (const e of [ARCTIC_END, Date.parse(ARCTIC_UNTIL), XMAS_END]) assert.equal(e, end);
  for (const open of [clubXmas, arcticOpen]) { assert.ok(open(end - 1)); assert.ok(!open(end)); }
  assert.ok(!clubXmas(Date.parse('2026-12-07T12:00:00+09:00')));
  const desk = (Array.isArray(clubs) ? clubs : clubs.stores).find((s) => s.id === 'modu-air-north');
  assert.equal(Date.parse(desk.until), end);
});
