import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost', search: '' };
const { castTypes } = await import('../src/core/building-types.js');
const { facadesFor, useFacades } = await import('../src/core/facades.js');
const { makeBuildings, signedArea } = await import('../src/core/world.js');
const { flatTop } = await import('../src/core/building-moods.js');
const { drawShape, facing, shapeOf } = await import('../src/core/building-shapes.js');
const { BRICK } = await import('../src/core/wall-kinds.js');
const { CUTE } = await import('../src/core/cute.js');
const { addSoft, dropSoft, moveSoft, roundBrims, softSquares, updateSoft } = await import('../src/game/soft-near.js');
const { Scene } = await import('three');

// The cute buildings (core/cute.js): the round corners are made near you only,
// and thick letters never on a building far away (they once were, all over the city).
test('from afar a cute building is a plain box: few triangles', () => {
  assert.ok(CUTE);
  const j = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/quarter/euljiro.json', import.meta.url)));
  const buildings = j.buildings.slice(0, 300).map((f) => {
    let x = f[1], z = f[2]; const p = [[x * j.unit, z * j.unit]];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([x * j.unit, z * j.unit]); }
    return { h: f[0] * j.storey, h0: f[0] * 3.2, p, d: 'euljiro' };
  });
  castTypes(buildings, { roads: j.roads });
  const mats = { walls: {}, roofs: {}, shops: true };
  const { walls, roofs } = makeBuildings(buildings, false, mats, 'big'), tris = (m) => m.geometry.index.count / 3;
  const far = (tris(walls) + tris(roofs)) / buildings.length;
  assert.ok(far < 24, `${far} triangles a building from afar`);

  // The round ones: made when you come, the plain ones hidden meanwhile; put back behind you.
  const scene = new Scene(); scene.add(walls, roofs);
  const s = addSoft(buildings, [walls, roofs], scene, mats), { min, max } = s.box, at = (d) => updateSoft({ x: max.x + d, z: (min.z + max.z) / 2 });
  at(40); assert.equal(softSquares(), 0);
  at(5); assert.equal(softSquares(), 1);
  assert.deepEqual([scene.children.length, walls.geometry.drawRange.count, roofs.geometry.drawRange.count], [4, 0, 0]);
  assert.ok(tris(s.near[0]) > tris(walls), 'corners between the walls');
  // (the same buildings in the same colours: the walls' lowest corners' paint)
  const paints = (m) => new Set(Array.from({ length: m.geometry.attributes.color.count }, (_, i) => [0, 1, 2].map((k) => m.geometry.attributes.color.getComponent(i, k).toFixed(3)).join()));
  const plain = paints(walls); let same = 0; const round = paints(s.near[0]); for (const c of round) if (plain.has(c)) same++;
  assert.ok(same > round.size * 0.9, `${same} of ${round.size} colours`);
  // One roof edge a building: its sharp one goes while its round one is drawn, and comes back.
  const drawn = () => { const { array: a } = s.near[1].geometry.index; let n = 0; for (let i = 0; i < a.length; i += 3) if (a[i] !== a[i + 1]) n++; return n; }, all = drawn();
  const one = buildings.filter((b) => b.brims?.length).slice(0, 10), edges = one.reduce((n, b) => n + b.brims.reduce((m, [i, j]) => m + (j - i) / 3, 0), 0);
  roundBrims(one, true); assert.ok(edges >= 80); assert.equal(drawn(), all - edges);
  roundBrims(one, false); assert.equal(drawn(), all);
  at(20); assert.equal(softSquares(), 1);
  moveSoft(1); at(35); moveSoft(0.1); assert.equal(softSquares(), 1, 'its corners go back first'); moveSoft(1); assert.deepEqual([softSquares(), scene.children.length, walls.geometry.drawRange.count], [0, 2, Infinity]);
  dropSoft(s);
});

test('no tiled gable where there is something to do; the housing streets keep theirs', () => {
  const p = facing([[0, 0], [0, 3], [4, 3], [4, 0]], null), shapes = (at) => Array.from({ length: 200 }, (_, i) => { const b = { h: 1.65, h0: 6.4, p: p.map(([x, z]) => [x + i * 7, z]), ...at }; return shapeOf(b, b.p, { kind: BRICK, pick: 3 }, 2); });
  for (const at of [{ d: 'hongdae' }, { d: 'songpa' }, { mood: 'tourist' }]) { assert.ok(flatTop(at)); assert.ok(!shapes(at).some((s) => s?.gable), JSON.stringify(at)); }
  for (const at of [{ mood: 'villa' }, { d: 'gyeongbokgung' }]) assert.ok(shapes(at).some((s) => s?.gable), JSON.stringify(at));
});

// Yozi 2026-12-30: the rail of a roof terrace ran on along the top floor's walls, in the same plane, and the two flickered.
test('nothing is drawn in the plane of a wall of its own building', () => {
  const j = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/quarter/seongsu.json', import.meta.url)));
  const list = j.buildings.slice(0, 1500).map((f) => { let x = f[1], z = f[2]; const p = [[x * j.unit, z * j.unit]]; for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([x * j.unit, z * j.unit]); } return { h: f[0] * j.storey, h0: f[0] * 3.2, p, d: 'seongsu' }; });
  castTypes(list, { roads: j.roads });
  const looks = facadesFor(list); let faces = 0, terraces = 0;
  list.forEach((b, i) => {
    if (signedArea(b.p) < 0) b.p = [...b.p].reverse();
    const walls = [], flats = [], no = () => {};
    if (shapeOf(b, facing(b.p, b.fm), looks[i], Math.round(b.h / j.storey))?.terrace) terraces++;
    drawShape({ wall: (ring, y0, y1) => ring.forEach((a, k) => walls.push([a, ring[(k + 1) % ring.length], y0, y1])), face: (pts) => { if (Math.abs(pts[0][1] - pts[1][1]) < 1e-6 && pts[2][1] > pts[0][1] + 0.05 && Math.hypot(pts[3]?.[0] - pts[0][0], pts[3]?.[2] - pts[0][2]) < 1e-6) flats.push(pts); }, flat: no, quad: no, band: no, fine: no, small: () => false, count: () => 0, bend: new Map(), at: b.p[0] }, b, b.p, looks[i], 0, b.h, 0xffffff, 0xffffff, false);
    for (const [q, r, s] of flats) {
      const mx = (q[0] + r[0]) / 2, mz = (q[2] + r[2]) / 2, my = (q[1] + s[1]) / 2, l = Math.hypot(r[0] - q[0], r[2] - q[2]);
      if (l < 0.05) continue;
      faces++;
      for (const [a, c, y0, y1] of walls) {
        const w = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / w, uz = (c[1] - a[1]) / w, off = Math.abs((mx - a[0]) * uz - (mz - a[1]) * ux), t = (mx - a[0]) * ux + (mz - a[1]) * uz;
        const along = Math.abs(((r[0] - q[0]) * ux + (r[2] - q[2]) * uz) / l) > 0.999;
        assert.ok(!(along && off < 0.003 && t > 0 && t < w && my > y0 && my < y1), `${b.ty} at ${b.p[0]}`);
      }
    }
  });
  assert.ok(terraces > 10 && faces > 500, `${terraces} ${faces}`);
});

// Seoul Square had no west front (Yozi 2027-01-01): a wall's u counts its bays,
// and past 50 the shader took the wall for a window's frame and hid it from the side.
test('no wall is taken for a window frame, however long; a frame always is', () => {
  const shader = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '' };
  const mat = useFacades({}, {}); mat.onBeforeCompile(shader);
  const [, sign, n] = shader.vertexShader.match(/if \(uv\.x ([<>]) (-?[\d.]+)\)/), hidden = (u) => (sign === '<' ? u < +n : u > +n);
  const R = new URL('../public/regions/another-seoul/', import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, R)));
  const us = (list, part) => { const a = makeBuildings(list, false, { walls: {}, roofs: {} }, part).walls.geometry.attributes.uv; return Array.from({ length: a.count }, (_, i) => a.getX(i)); };
  let longest = 0;
  for (const d of read('region.json').districts) {
    const list = (read(d.map).buildings || []).filter((b) => !b.hanok && !b.custom).map((b) => ({ ...b, d: d.id }));
    if (!list.length) continue;
    const u = us(list, 'big');
    assert.equal(u.filter(hidden).length, 0, `${d.id}: a wall is hidden from behind`);
    longest = u.reduce((a, b) => Math.max(a, b), longest);
  }
  assert.ok(longest > 50, 'there are walls that long');
  const house = [{ h: 3, h0: 12, p: [[0, 0], [6, 0], [6, 6], [0, 6]], d: 'seongsu' }];
  assert.ok(us(house, 'fine').some(hidden), 'the frames of a near building');
});

// Yozi 2027-01-02: walking up to a building its whole row of windows jumped sideways, and its frames, roof edge and signs were there at once.
test('coming up to a building changes nothing at once: windows in the same places, frames and corners from nothing', async () => {
  const { growFrames } = await import('../src/game/fine-detail.js'), { growSoft } = await import('../src/game/soft-near.js');
  const b = [{ h: 3, h0: 12, p: [[0, 0], [0, 5], [9, 5], [9, 0]], d: 'seongsu' }], mats = { walls: {}, roofs: {} };
  const big = makeBuildings(b, false, mats, 'big').walls.geometry, near = makeBuildings(b, false, mats, 'near'), ng = near.walls.geometry;
  // Where window `u` of each long wall starts, far and near: along the wall, from its u at both ends.
  const starts = (g) => { const { position: p, uv, normal: n } = g.attributes, out = {}; for (let q = 0; q < p.count; q += 4) { const u0 = uv.getX(q), u1 = uv.getX(q + 1); if (u1 - u0 < 0.9) continue; const f = (1 - u0) / (u1 - u0), at = (k) => p.getComponent(q, k) + (p.getComponent(q + 1, k) - p.getComponent(q, k)) * f; out[[n.getX(q).toFixed(0), n.getZ(q).toFixed(0), p.getY(q).toFixed(2)]] = [at(0), at(2)]; } return out; };
  const far = starts(big), close = starts(ng); assert.ok(Object.keys(close).length >= 4);
  for (const [k, [x, z]] of Object.entries(close)) assert.ok(Math.hypot(x - far[k][0], z - far[k][1]) < 0.002, `${k}: ${[x, z]} far ${far[k]}`);
  assert.ok(big.attributes.bays.array.some((n) => n > 0));
  // The corners start on the plain box (its walls are at 0 … 9 and 0 … 5) and end round.
  const mids = [...ng.userData.from.keys()], off = () => Math.max(...mids.map((i) => { const x = ng.attributes.position.getX(i), z = ng.attributes.position.getZ(i); return Math.min(Math.abs(x), Math.abs(x - 9), Math.abs(z), Math.abs(z - 5)); }));
  const round = off(); growSoft(ng, 0); assert.ok(off() < 1e-5); growSoft(ng, 1); assert.ok(Math.abs(off() - round) < 1e-5 && round > 0.05);
  // The frames start as lines on the painted ones and end whole.
  const fine = makeBuildings(b, false, mats, 'fine').walls.geometry, a = fine.attributes.position.array, whole = a.slice();
  assert.ok(growFrames(fine, 0)); const s = fine.userData.frames[0];
  for (let c = 0; c < 3; c++) assert.equal(a[s + 9 + c], a[s + c]);
  growFrames(fine, 1); assert.ok(whole.every((v, i) => Math.abs(v - a[i]) < 1e-5));
});

// 2027-01-02: a block with nothing small on it threw as you left it, a few frames a second, on the live site.
test('walking through a neighbourhood: details come and go, and nothing is left behind', async (t) => {
  const { addFine, dropFine, fineBlocks, updateFine } = await import('../src/game/fine-detail.js');
  const j = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/quarter/euljiro.json', import.meta.url)));
  const buildings = j.buildings.slice(0, 300).map((f) => {
    let x = f[1], z = f[2]; const p = [[x * j.unit, z * j.unit]];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([x * j.unit, z * j.unit]); }
    return { h: f[0] * j.storey, h0: f[0] * 3.2, p, d: 'euljiro' };
  });
  castTypes(buildings, { roads: j.roads });
  buildings.push({ h: 1, p: [[buildings[0].p[0][0] + 1, buildings[0].p[0][1]]] }); // (too few corners to draw)
  buildings.push({ h: 2, custom: true, p: [[9000, 9000], [9000, 9004], [9004, 9004], [9004, 9000]] }); // (drawn by its landmark: nothing of its own)
  const mats = { walls: {}, roofs: {}, shops: true }, scene = new Scene();
  makeBuildings(buildings, false, mats, 'big'); // (gives each its look)
  // (the thick letters are traced from a canvas: a blank one here)
  const blank = () => new Proxy({ font: '10px x', measureText: () => ({ width: 10 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: blank }) }; t.after(() => { delete globalThis.document; });
  const made = addFine(buildings, scene, mats);
  let now = 1000, most = 0;
  const walk = (x, z) => { for (let k = 0; k < 8; k++) updateFine({ x, z }, (now += 100)); most = Math.max(most, fineBlocks()); };
  for (const b of buildings.filter((_, i) => i % 12 === 0)) walk(...b.p[0]);
  walk(9002, 9002); walk(9030, 9030); walk(20000, 20000); walk(20000, 20000);
  assert.ok(most > 3, `${most} blocks at once`); assert.equal(fineBlocks(), 0); assert.equal(scene.children.length, 0);
  dropFine(made);
});
