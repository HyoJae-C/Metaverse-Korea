// The home pieces you do something with (core/furniture-fun.js, game/home-fun.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const { furnitureSeats, furnitureById, buildFurniture } = await import('../src/core/furniture.js');
await import('../src/core/furniture-shop.js');
const { FUN_TEXT } = await import('../src/data/home-fun-text.js');
const { KEYS, SONGS, LOW, HIGH, packNotes, readNotes } = await import('../src/core/piano.js');
const { packMine, packState, readMine, readState } = await import('../src/core/foos-net.js');
const { newGame } = await import('../src/core/foos.js');

const IDS = { 'f-kiln': ['kiln', 2], 'f-ramen': ['ramen', 2], 'f-massage': ['massage', 1], 'f-piano': ['piano', 1], 'f-trampoline': ['tramp', 1], 'f-foosball': ['foos', 2] };

test('each piece has its places, knows its mesh, and you get up clear of it', () => {
  for (const [id, [fun, n]] of Object.entries(IDS)) {
    const it = { id, x: 3, z: -2, ry: Math.PI / 2 }, seats = furnitureSeats(it), [w, d] = furnitureById(id).size;
    assert.equal(seats.length, n, id);
    for (const s of seats) {
      assert.equal(s.fun, fun); assert.equal(s.piece, it);
      const lx = -(s.stand[1] - it.z), lz = s.stand[0] - it.x; // (turned a quarter)
      assert.ok(Math.abs(lx) >= w / 2 || Math.abs(lz) >= d / 2, `${id}: up at ${lx}, ${lz}`);
    }
  }
  const [a, b] = furnitureSeats({ id: 'f-foosball', x: 0, z: 0, ry: 0 });
  assert.deepEqual([a.side, b.side], [0, 1]);
});

test('a piece is a few meshes, and the trampoline keeps its mat apart', () => {
  for (const id of Object.keys(IDS)) {
    let n = 0;
    buildFurniture(id).traverse((o) => { if (o.isMesh) n++; });
    assert.ok(n >= 1 && n <= 6, `${id}: ${n}`);
  }
  assert.ok(buildFurniture('f-trampoline').getObjectByName('mat'));
});

test('every line is in all eleven languages', () => {
  for (const [k, v] of Object.entries(FUN_TEXT)) for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'th', 'vi', 'ar']) assert.ok(v[l], `${k} ${l}`);
});

test('the songs stay on the keys, and notes survive the trip', () => {
  assert.equal(KEYS.filter((k) => !k.black).length, 10);
  for (const [k, list] of Object.entries(SONGS)) { assert.ok(list.length > 20, k); assert.ok(list.every((n) => n >= LOW && n <= HIGH), k); }
  assert.deepEqual(readNotes(packNotes([[60, 0], [64, 120.4]])), [[60, 0], [64, 120]]);
  for (const bad of ['fun:p:', 'fun:p:60', 'fun:p:60.0,<b>', 'hello']) assert.equal(readNotes(bad), null, bad);
  assert.deepEqual(readNotes('fun:p:20.0,61.9999,62.5'), [[62, 5]], 'off the keys, or far too late');
});

test('a foosball match by message: what comes back is what was sent, nonsense is dropped', () => {
  const g = newGame(() => 0.3); g.ball = { x: 0.213, z: -0.1, vx: 1.25, vz: -0.4 }; g.slide[0] = -0.5; g.score = [2, 4];
  assert.deepEqual(readState(packState(g, 17)), { x: 0.213, z: -0.1, vx: 1.25, vz: -0.4, slide: -0.5, kicks: 17, score: [2, 4] });
  assert.deepEqual(readMine(packMine(0.37, 3)), { want: 0.37, kicks: 3 });
  for (const bad of ['s1,2', 's0,0,0,0,0,0,9,0', 's9000,0,0,0,0,0,0,0', 's0,0,0,0,0,0,0,x']) assert.equal(readState(bad), null, bad);
  assert.equal(readMine('g500,1'), null);
});
