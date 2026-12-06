// The land round Baegundae, seen from the top (Yozi 2026-11-28: "the top has
// a lot of empty bits; when I get up there, draw it all in one go, it's
// lighter that way"). The real ground from the mountain's edge out to the
// painted ring (regions/another-seoul/bukhansan-around.json, made by
// scripts/build-bukhansan-around.mjs), in two draws: the ground, coloured by
// what is there (wood, fields, bare rock, water, town), and the towns'
// buildings. Built once when you start up the mountain
// (game/bukhansan-summit.js) and shown only on the mountain.
//
//   const land = buildBukhanAround(data, { lowSpec });
//   land.group     (x, z) from the top, y as the mountain
//   land.mats      the materials (the top fades them in)
//   land.tris
import * as THREE from 'three';
import { addSnowCover } from '../core/snow-cover.js';
import { woodColor } from './bukhansan-park.js';

export const AROUND_LOOK = {
  haze: '#c9d7dc', // far off the land pales towards the painted ring's colour
  hazeFrom: 260, // m from the top: the haze starts
  hazeMax: 0.5, // and at the rim this much of the colour is haze
  hazeNear: 300, // (m: the land by the way's low end hazes as if this far)
  rimDrop: 6, // m: the outermost corners sink so the rim is not a ledge against the ring
  lowSpecBuilds: 0.5, // on a slow phone, this share of the buildings
  coarse: 420, // m from the way: past this the ground's cells are twice as big (from there they are under 4° across)
  season: 0.22, // share of the wood's triangles that take some of the season's colour
};

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const pal = (list) => list.map((h) => new THREE.Color(h));
const COLORS = {
  f: pal(['#4f8045', '#5d8f4a', '#46733f', '#6a9550', '#3c6b3e']), // the wood (the mountain's canopy greens)
  g: pal(['#8fae62', '#9ab76a', '#86a65b']), // fields, parks
  t: pal(['#cbc4b6', '#c2bcaf', '#d3cdc1', '#bdb6a8']), // town: roofs and streets, pale
  r: pal(['#c4bdb0', '#b9b2a6', '#cbc5ba']), // bare granite
  w: pal(['#79a7c6']), // water
};
const BUILD = pal(['#f2efe8', '#e8e3d8', '#dcd6ca', '#f7f5f0', '#d2cbbd']);

export function buildBukhanAround(data, { lowSpec = false } = {}) {
  const L = AROUND_LOOK, { cell, x0, z0, nx, nz, reach } = data, side = nx, haze = new THREE.Color(L.haze);
  // How far a corner is from the way it is seen from (data.path), and from the top.
  const pathD = (x, z) => { let d = Infinity; for (const [a, b] of data.path) d = Math.min(d, Math.hypot(x - a, z - b)); return d; };
  const dP = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) dP[j * nx + i] = pathD(x0 + i * cell, z0 + j * cell);
  const hazeAt = (x, z, d) => { const t = Math.min(1, Math.max(0, (Math.min(Math.hypot(x, z), d + L.hazeNear) - L.hazeFrom) / (reach - L.hazeFrom))); return L.hazeMax * t * t * (3 - 2 * t); }; // (far from the top and from the way: from the way's low end the land by it is near)
  const group = new THREE.Group();
  group.name = 'bukhansan-around';
  const mats = [];

  // The ground: a triangle a colour (as the mountain's own ground), flat-lit.
  const [kx, kz, kr] = data.keep || [0, 0, 0];
  const raw = (i, j) => {
    const k = j * side + i, x = x0 + i * cell, z = z0 + j * cell, y = data.y[k] / 2 - data.sink;
    const lifted = data.floor != null && Math.hypot(x - kx, z - kz) > kr ? Math.max(y, data.floor) : y; // (over the city's flat ground, where the towns lie lower than the station)
    return lifted - (dP[k] > reach - cell * 1.5 ? L.rimDrop : 0);
  };
  // Past `coarse` m the cells are twice as big (a quarter of the triangles): there every corner off the big grid
  // takes the height the big cell's own triangle has there, so the small cells next to the big ones meet them with no crack.
  const far = (i, j) => dP[j * side + i] > L.coarse - cell;
  const hy = (i, j) => {
    if (!far(i, j) || (i % 2 === 0 && j % 2 === 0) || i === 0 || j === 0 || i === side - 1 || j === nz - 1) return raw(i, j);
    if (j % 2 === 0) return (raw(i - 1, j) + raw(i + 1, j)) / 2;
    if (i % 2 === 0) return (raw(i, j - 1) + raw(i, j + 1)) / 2;
    return (raw(i - 1, j - 1) + raw(i + 1, j + 1)) / 2; // (on the big cell's diagonal)
  };
  const at = (k) => {
    const i = k % side, j = Math.floor(k / side), x = x0 + i * cell, z = z0 + j * cell;
    return [x, hy(i, j), z, dP[k]];
  };
  const isCell = new Uint8Array(side * nz); for (const k of data.cells) isCell[k] = 1;
  const big = [], small = [];
  const inBig = new Uint8Array(side * nz);
  for (let j = 0; j < nz - 2; j += 2) for (let i = 0; i < side - 2; i += 2) {
    const k = j * side + i, ks = [k, k + 1, k + side, k + side + 1];
    if (!ks.every((q) => isCell[q])) continue;
    let all = true; for (let b = 0; b <= 2 && all; b++) for (let a = 0; a <= 2; a++) if (!far(i + a, j + b)) { all = false; break; }
    if (!all) continue;
    big.push(k); for (const q of ks) inBig[q] = 1;
  }
  for (const k of data.cells) if (!inBig[k]) small.push(k);
  const nTri = (big.length + small.length) * 2;
  const pos = new Float32Array(nTri * 9), col = new Float32Array(nTri * 9);
  let p = 0;
  const c = new THREE.Color();
  const tri = (a, b, d, salt) => {
    const ks = [data.k[a], data.k[b], data.k[d]], kind = ks[1] === ks[2] ? ks[1] : ks[0];
    if (kind === 'f') { // (green, a few patches half in the season's colour: whole autumn triangles this big read as confetti)
      c.copy(COLORS.f[Math.floor(hash(a, salt + 5) * COLORS.f.length) % COLORS.f.length]).multiplyScalar(0.94 + hash(salt, a) * 0.12);
      if (hash(a, salt + 9) < L.season) c.lerp(woodColor(a * 7 + salt, 0.5), 0.45);
    }
    else { const list = COLORS[kind] || COLORS.t; c.copy(list[Math.floor(hash(a, salt + 3) * list.length) % list.length]); }
    const pa = at(a), pb = at(b), pd = at(d);
    c.lerp(haze, hazeAt((pa[0] + pb[0] + pd[0]) / 3, (pa[2] + pb[2] + pd[2]) / 3, (pa[3] + pb[3] + pd[3]) / 3));
    for (const q of [pa, pb, pd]) { pos.set([q[0], q[1], q[2]], p); col.set([c.r, c.g, c.b], p); p += 3; }
  };
  for (const k of small) tri(k, k + side, k + side + 1, 1), tri(k, k + side + 1, k + 1, 2);
  for (const k of big) tri(k, k + 2 * side, k + 2 * side + 2, 1), tri(k, k + 2 * side + 2, k + 2, 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  for (const a of Object.values(geo.attributes)) a.onUpload(function free() { this.array = null; }); // (once it is on the graphics card the copy here is not needed: about 1.2 MB less)
  const groundMat = addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
  mats.push(groundMat);
  const ground = new THREE.Mesh(geo, groundMat);
  ground.name = 'bukhansan-around-ground';
  ground.raycast = () => {}; // (its copy of the corners is let go once on the graphics card: a tap's ray reading them threw, sitting on a bench at Harujae: Yozi 2026-11-29. Taps land on the mountain's own ground anyway)
  group.add(ground);

  // The towns: a box each, no floor.
  const list = lowSpec ? data.builds.filter((_, i) => hash(i, 41) < L.lowSpecBuilds) : data.builds;
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  box.setIndex(Array.from(box.index.array).filter((_, i) => i < 18 || i >= 24)); // (its floor: the 4th face, -y)
  const buildMat = addSnowCover(new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }));
  mats.push(buildMat);
  const builds = new THREE.InstancedMesh(box, buildMat, Math.max(1, list.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach(([x, z, y, w, d, h, ry], i) => {
    builds.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry), s.set(w, h, d)));
    builds.setColorAt(i, c.copy(BUILD[Math.floor(hash(i, 5) * BUILD.length) % BUILD.length]).lerp(haze, hazeAt(x, z, pathD(x, z))));
  });
  builds.count = list.length;
  builds.instanceMatrix.needsUpdate = true;
  if (builds.instanceColor) builds.instanceColor.needsUpdate = true;
  builds.computeBoundingSphere();
  builds.name = 'bukhansan-around-towns';
  group.add(builds);

  return { group, mats, tris: nTri + list.length * 10 };
}
