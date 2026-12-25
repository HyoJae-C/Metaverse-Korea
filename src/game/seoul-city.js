// The whole of Seoul at the game's scale (1/4 around Seongsu Station, the
// same toGame() as core/seoul-grid.js): ground with hills and the river,
// every road, and a plain box for every building in the public footprint
// data, loaded in 1 km tiles around a point and dropped again behind it.
// Tiles come from tools/seoul-city/build_tiles.py. So far only the
// Seoul-wide test page (tools/seoul-city/) uses this.
import * as THREE from 'three';
import { makeFacadeTextures, useFacades } from '../core/facades.js';

// coarse: the ground on every n-th height point (1, 5: 8 m or 40 m apart).
// detail: cells whose middle is farther than this are drawn as plain boxes.
// cellView: cells farther than this are not drawn. near / far: load / drop tiles.
export const PHONE_CITY = { coarse: 5, near: 420, far: 750, cellView: 480, detail: 230 };
export function createSeoulCity({ scene, base, lowSpec = false, coarse = 1, near = 800, far = 1500, cellView = 750, detail = Infinity }) {
  let index = null;
  const tiles = new Map(); // "tx_tz" -> { state, group, hgt, deck, x0, z0 }
  const queue = [];
  let jobs = [], at = [0, 0]; // cells waiting to be made; where the rider is
  let quarter = false;
  const stats = { loaded: 0, bytes: 0, buildings: 0, roads: 0, buildMs: [] };
  const worker = () => new Worker(new URL('./seoul-city-worker.js', import.meta.url), { type: 'module' });
  const idle = [worker(), worker()]; // (one tile at a time each, so an answer is always for the tile asked)
  const facadeTex = makeFacadeTextures(lowSpec ? 128 : 256);
  const wallMat = useFacades(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 }), facadeTex);
  const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  const ready = fetch(base + 'index.json').then((r) => r.json()).then((j) => { index = j; index.have = new Map(j.tiles.map((t) => [t[0] + '_' + t[1], t])); return j; });

  // Every roof and road looks straight up; walls bring their own normals (worker).
  const upward = (n) => { const a = new Int8Array(n * 3); for (let i = 1; i < a.length; i += 3) a[i] = 127; return new THREE.BufferAttribute(a, 3, true); };
  function geo(pos, idx, extra = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (const [k, v] of Object.entries(extra)) g.setAttribute(k, v);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // Which of a cell's versions shows from where the rider is.
  function show(c) {
    const u = c.userData, d = Math.hypot(u.x - at[0], u.z - at[1]);
    c.visible = d < cellView;
    if (u.box) { u.full.visible = d < detail; u.box.visible = !u.full.visible; }
  }

  // A cell's buildings: walls and roofs.
  function blocks(c) {
    const g = new THREE.Group();
    if (!c.wIdx.length) return g;
    g.add(new THREE.Mesh(geo(c.wPos, c.wIdx, { uv: new THREE.BufferAttribute(c.wUv, 2), color: new THREE.BufferAttribute(c.wCol, 3), facade: new THREE.BufferAttribute(c.wKind, 1), normal: new THREE.BufferAttribute(c.wNor, 3, true) }), wallMat));
    g.add(new THREE.Mesh(geo(c.rPos, c.rIdx, { normal: upward(c.rPos.length / 3), color: new THREE.BufferAttribute(c.rCol, 3) }), roofMat));
    return g;
  }

  function build(t, m) {
    const { tile: T, lc: LC } = index, G = m.grid;
    const group = new THREE.Group();
    // ground
    const pg = new THREE.PlaneGeometry(T, T, G - 1, G - 1).rotateX(-Math.PI / 2);
    const pa = pg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, m.hgt[i]);
    pg.translate(t.x0 + T / 2, 0, t.z0 + T / 2);
    pg.computeVertexNormals();
    const tex = new THREE.DataTexture(m.img, LC, LC);
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    // (PlaneGeometry's v runs bottom-up, the image top-down)
    tex.flipY = false;
    const ground = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: tex }));
    ground.name = 'ground';
    group.add(ground);
    // roads
    if (m.roads.idx.length) {
      const r = new THREE.Mesh(geo(m.roads.pos, m.roads.idx, { normal: upward(m.roads.pos.length / 3), color: new THREE.BufferAttribute(m.roads.col, 3) }), roadMat);
      r.name = 'roads';
      group.add(r);
    }
    // buildings, 250 m cells
    t.cells = [];
    // (one at a time over the next frames, nearest to the rider first: a whole tile at once held a frame for 100 ms)
    const make = (c) => {
      if (!c.full.wIdx.length && !c.roads.idx.length) return;
      const cell = new THREE.Group(), full = blocks(c.full), box = detail < Infinity ? blocks(c.far) : null;
      cell.add(full);
      if (box) { box.visible = false; cell.add(box); }
      if (c.roads.idx.length) cell.add(new THREE.Mesh(geo(c.roads.pos, c.roads.idx, { normal: upward(c.roads.pos.length / 3), color: new THREE.BufferAttribute(c.roads.col, 3) }), roadMat));
      const i = m.cells.indexOf(c), S = T / 4;
      cell.userData = { x: t.x0 + (i % 4 + 0.5) * S, z: t.z0 + ((i / 4 | 0) + 0.5) * S, full, box };
      show(cell);
      group.add(cell);
      t.cells.push(cell);
    };
    m.cells.forEach((c, i) => jobs.push({ t, x: t.x0 + (i % 4 + 0.5) * T / 4, z: t.z0 + ((i / 4 | 0) + 0.5) * T / 4, run: () => make(c) }));
    t.group = group;
    t.hgt = m.hgt; t.grid = m.grid; t.deck = m.deck; t.roofs = m.roofs;
    scene.add(group);
  }

  function pump() {
    while (idle.length && queue.length) {
      const t = queue.shift();
      if (t.state !== 'queued') continue;
      t.state = 'loading';
      const wk = idle.pop();
      const started = performance.now();
      const { tile: T, grid, lc, q } = index;
      const url = new URL(base + 't/' + t.key + '.bin', location.href).href;
      const done = (e) => {
        wk.removeEventListener('message', done);
        idle.push(wk);
        if (t.state === 'loading') {
          const b0 = performance.now();
          build(t, e.data);
          t.state = 'ready';
          stats.loaded++; stats.bytes += t.size; stats.buildings += e.data.nb; stats.roads += e.data.nr;
          stats.buildMs.push([Math.round(b0 - started), Math.round(performance.now() - b0)]);
        }
        pump();
      };
      wk.addEventListener('message', done);
      wk.postMessage({ url, tile: T, grid, lc, q, x0: t.x0, z0: t.z0, quarter, coarse });
    }
  }

  function drop(t) {
    if (t.group) {
      scene.remove(t.group);
      t.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.name === 'ground') { o.material.map.dispose(); o.material.dispose(); } } });
    }
    tiles.delete(t.key);
  }

  // Load what is near (x, z), nearest first; drop what is far.
  function update(x, z) {
    if (!index) return;
    at = [x, z];
    if (jobs.length) {
      jobs = jobs.filter((j) => tiles.get(j.t.key) === j.t).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      const t0 = performance.now();
      while (jobs.length && performance.now() - t0 < 4) jobs.shift().run();
    }
    const T = index.tile;
    const r = Math.ceil(near / T);
    const cx = Math.floor(x / T), cz = Math.floor(z / T);
    const want = [];
    for (let tx = cx - r; tx <= cx + r; tx++) for (let tz = cz - r; tz <= cz + r; tz++) {
      const key = tx + '_' + tz, info = index.have.get(key);
      if (!info) continue;
      const d = Math.hypot(Math.max(0, Math.abs(x - (tx + 0.5) * T) - T / 2), Math.max(0, Math.abs(z - (tz + 0.5) * T) - T / 2));
      if (d < near && !tiles.has(key)) want.push([d, key, tx, tz, info[4]]);
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, key, tx, tz, size] of want) {
      const t = { key, state: 'queued', x0: tx * T, z0: tz * T, size };
      tiles.set(key, t); queue.push(t);
    }
    queue.sort((a, b) => Math.hypot(a.x0 + T / 2 - x, a.z0 + T / 2 - z) - Math.hypot(b.x0 + T / 2 - x, b.z0 + T / 2 - z));
    for (const t of [...tiles.values()]) {
      const d = Math.hypot(Math.max(0, Math.abs(x - t.x0 - T / 2) - T / 2), Math.max(0, Math.abs(z - t.z0 - T / 2) - T / 2));
      if (d > far) { if (t.state === 'loading') t.state = 'dropped'; drop(t); }
      else if (t.cells) t.cells.forEach(show);
    }
    pump();
  }

  // Ground (or bridge deck) height at (x, z); null where no tile is loaded yet.
  function heightAt(x, z) {
    if (!index) return null;
    const T = index.tile;
    const t = tiles.get(Math.floor(x / T) + '_' + Math.floor(z / T));
    if (!t || !t.hgt) return null;
    const G = t.grid, step = T / (G - 1);
    const gx = Math.min(G - 1.001, (x - t.x0) / step), gz = Math.min(G - 1.001, (z - t.z0) / step);
    const ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, h = t.hgt;
    const a = h[iz * G + ix], b = h[iz * G + ix + 1], c = h[(iz + 1) * G + ix], d = h[(iz + 1) * G + ix + 1];
    let y = fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz); // (as the ground is drawn)
    const D = 250, di = Math.floor((z - t.z0) / (T / D)) * D + Math.floor((x - t.x0) / (T / D));
    if (t.deck[di] > -1e8 && t.deck[di] > y - 1) y = Math.max(y, t.deck[di]);
    return y;
  }

  // Top of the building at (x, z) (0 where there is none), on a 1 m grid.
  function roofAt(x, z) {
    if (!index) return 0;
    const T = index.tile;
    const t = tiles.get(Math.floor(x / T) + '_' + Math.floor(z / T));
    if (!t || !t.roofs) return 0;
    const D = Math.sqrt(t.roofs.length);
    const v = t.roofs[Math.floor((z - t.z0) / (T / D)) * D + Math.floor((x - t.x0) / (T / D))];
    return v ? v / 100 - 50 : 0;
  }

  // Buildings at exactly 1/4 of their real height (or the game's heights): rebuilds every tile.
  function setQuarter(on) {
    quarter = !!on;
    for (const t of [...tiles.values()]) { if (t.state === 'loading') t.state = 'dropped'; drop(t); }
    queue.length = 0;
  }

  const pending = () => [...tiles.values()].filter((t) => t.state !== 'ready').length + (jobs.length ? 1 : 0);
  return { ready, update, heightAt, roofAt, setQuarter, stats, pending, tiles, get index() { return index; } };
}
