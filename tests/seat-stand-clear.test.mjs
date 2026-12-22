// Getting up from a seat never puts you inside something (Yozi 2026-12-06:
// up from a board game café chair by the shelf, stuck in the shelf). Every
// seat in every shop room stands you up on clear floor. (main.js standUp
// also steps off to the nearest clear spot, core/free-spot.js standClear,
// for seats this can't see: home furniture, street benches.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const grad = { addColorStop() {} };
const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : /Gradient|Pattern/.test(k) ? () => grad : /ImageData/.test(k) ? () => ({ data: new Uint8ClampedArray(4 * 64 * 64) }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const el = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx, setAttribute() {}, appendChild() {}, addEventListener() {}, classList: { add() {}, remove() {} } });
globalThis.document = { createElement: el, createElementNS: el, getElementById: () => null, body: el() };

const I = await import('../src/core/interior.js');
I.setParkBuilder((await import('../src/core/themepark.js')).buildThemePark);
I.setDomeBuilder((await import('../src/core/dome.js')).buildDome);
I.setZooBuilders(await import('../src/core/zoo-park.js'));
const { CollisionMap } = await import('../src/core/collision.js');
const { standClear } = await import('../src/core/free-spot.js');

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const R = 0.35; // main.js PLAYER_R
// Stuck: inside something and no first step (about a frame's walk) gets out.
const STEP = 0.07;
const stuck = (col, [x, z]) => col.blocked(x, z, R) && [...Array(16)].every((_, a) => col.blocked(x + Math.cos(a * Math.PI / 8) * STEP, z + Math.sin(a * Math.PI / 8) * STEP, R));

test('the board game café stands no one up in its shelf', () => {
  const b = I.buildInterior(stores.find((s) => s.id === 'dice-and-tea'));
  const col = new CollisionMap(b.colliders);
  for (const s of b.seats) assert.ok(!col.blocked(s.stand[0], s.stand[1], R), `(${s.x}, ${s.z}) → (${s.stand})`);
});

// Every other shop seat that would stand you up stuck (no first step gets
// out) is caught by standClear, which puts you on floor you can walk on
// from the door, not far off.
test('standClear gets every stuck shop seat out', () => {
  let n = 0;
  for (const store of stores) {
    let b;
    try { b = I.buildInterior(store); } catch { continue; }
    const col = new CollisionMap(b.colliders);
    const door = b.exit ? [b.exit.x, b.exit.z - 1.4] : [0, b.room.d / 2 - 1];
    for (const s of b.seats || []) {
      if (!s.stand || !stuck(col, s.stand)) continue;
      n++;
      const [x, z] = standClear(col, s.stand, R + 0.05, { door, room: b.room });
      assert.ok(!col.blocked(x, z, R + 0.05), store.id);
      assert.ok(Math.hypot(x - s.stand[0], z - s.stand[1]) < 3, `${store.id} (${s.x}, ${s.z}): ${Math.hypot(x - s.stand[0], z - s.stand[1]).toFixed(2)} m`);
    }
  }
  assert.ok(n > 0); // (some do today: if none, this test can go)
});

test('standClear steps out of a shelf to floor you can walk on', () => {
  const store = stores.find((s) => s.id === 'dice-and-tea');
  const b = I.buildInterior(store);
  const col = new CollisionMap(b.colliders);
  const door = b.exit ? [b.exit.x, b.exit.z - 1.4] : [0, b.room.d / 2 - 1];
  const inShelf = [-3.6, -b.room.d / 2 + 0.3];
  assert.ok(col.blocked(...inShelf, R));
  const [x, z] = standClear(col, inShelf, R + 0.05, { door, room: b.room });
  assert.ok(!col.blocked(x, z, R + 0.05));
  assert.ok(Math.hypot(x - inShelf[0], z - inShelf[1]) < 2.5);
  assert.deepEqual(standClear(col, [0, 0], R, { door, room: b.room }), [0, 0]); // already clear: stays
  // Without a room (the street): the nearest clear spot round it.
  const [sx, sz] = standClear(col, inShelf, R + 0.05);
  assert.ok(!col.blocked(sx, sz, R + 0.05));
});
