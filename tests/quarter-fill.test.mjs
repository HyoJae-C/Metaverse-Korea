// The real buildings between the districts (?scale=quarter, game/quarter-fill.js,
// tools/seoul-city/build_fill.py): the files, and what is built round a player.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { CollisionMap } from '../src/core/collision.js';
import { cellsOf, createQuarterFill, CELL } from '../src/game/quarter-fill.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url), F = new URL('quarter/fill/', R);
const read = (f, base = F) => JSON.parse(readFileSync(new URL(f, base)));
const index = read('index.json');

test('every tile of the list is there, and none is heavy', () => {
  assert.deepEqual(readdirSync(F).filter((f) => f !== 'index.json' && f !== index.map.file).sort(), index.tiles.map((t) => t.join('_') + '.json').sort());
  for (const t of index.tiles) assert.ok(readFileSync(new URL(t.join('_') + '.json', F)).length < 500e3, t.join('_')); // (500 KB is 150 KB on the wire)
});

test('no building stands on a shop door or a subway exit', () => {
  const solid = new CollisionMap([]);
  for (const t of index.tiles) for (const c of cellsOf(read(t.join('_') + '.json'), t, index).values()) solid.add(c.list);
  for (const s of read('stores.json', R).stores) if (s.at) assert.ok(!solid.blocked(...s.at, 0.3), s.id);
  for (const s of read('region.json', R).subway.stations) for (const e of s.exits) assert.ok(!solid.blocked(...e.at, 1), `${s.id} ${e.at}`);
});

test('no tree stands in a wall, and lawns and trees come with the cells', () => {
  let trees = 0, lawns = 0;
  for (const t of index.tiles.filter((_, i) => i % 6 === 0)) {
    const cells = [...cellsOf(read(t.join('_') + '.json'), t, index).values()], walls = new CollisionMap([]);
    for (const c of cells) walls.add(c.list);
    for (const c of cells) {
      lawns += c.lawns.flat().length; trees += c.trees.length;
      for (const [x, z] of c.trees) assert.ok(!walls.blocked(x, z, 0.3), `${t} ${x},${z}`);
    }
  }
  assert.ok(trees > 5000 && lawns > 200, `${trees} trees, ${lawns} lawns`);
});

test('only what is near is built, one cell at a time, and dropped behind you', async () => {
  const scene = new THREE.Scene(), asked = [];
  const fill = createQuarterFill({ scene, base: '', mats: { walls: new THREE.MeshBasicMaterial(), roofs: new THREE.MeshBasicMaterial() }, lowSpec: true, collision: new CollisionMap([]), groundY: () => 0, fetchJson: async (u) => { asked.push(u); return read(u); } });
  const settle = () => new Promise((ok) => setTimeout(ok, 5));
  await settle();
  const walk = async (p, from) => { for (let i = 0; i < 80; i++) { fill.update(p, from + i * 60); if (i < 3) await settle(); } };
  await walk({ x: -2300, z: -300 }, 1000);
  const n = fill.stats.cells;
  assert.ok(n > 3 && n <= Math.PI * (200 / CELL + 1) ** 2, `${n} cells`);
  assert.ok(asked.length <= 10, `${asked.length} files`);
  const walls = scene.children.filter((o) => o.name === 'fill-walls').length;
  assert.ok(walls > 3 && walls <= n, `${walls} of ${n}`); // (a cell can be lanes alone)
  assert.ok(scene.children.some((o) => o.name === 'fill-trees'));
  await walk({ x: 40000, z: 0 }, 9000);
  assert.deepEqual([fill.stats.cells, fill.stats.buildings, scene.children.length], [0, 0, 0]);
});

test('nothing is filled in on a real place made since', async () => {
  const count = async (places) => {
    const solid = [], fill = createQuarterFill({ scene: new THREE.Scene(), base: '', places, mats: { walls: new THREE.MeshBasicMaterial(), roofs: new THREE.MeshBasicMaterial() }, collision: { add: (l) => solid.push(...l) }, groundY: () => 0, fetchJson: async (f) => read(f) });
    await new Promise((ok) => setTimeout(ok, 5));
    fill.update({ x: -2300, z: -300 }, 1000);
    await new Promise((ok) => setTimeout(ok, 50));
    return solid;
  };
  const box = [-2400, -400, -2200, -200], ground = [[[-2400, -400], [-2200, -400], [-2200, -200], [-2400, -200]]];
  const on = (l) => l.filter((b) => b.p.some(([x, z]) => x > box[0] && x < box[2] && z > box[1] && z < box[3])).length;
  assert.ok(on(await count([])) > 20);
  assert.equal(on(await count([{ id: 'x', data: { box, ground }, draw: async () => ({ build: () => ({ update() {} }) }) }])), 0);
});
