// Inside Seoul Botanic Park's greenhouse (stores.json "seoul-botanic-greenhouse",
// workshop "greenhouse"): a room of its own, so all of this is drawn only for
// whoever is in it. The walks, beds and pot stands are core/botanic-layout.js
// (the main door at +z); a waterfall in the middle of the lily pond, the
// tropical half by the door, the Mediterranean half behind. The planting is
// made up, not a copy of the real halls. Comes with the room builder.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { GREENHOUSE, greenhouseLayout } from './botanic-layout.js';
import { buildFurniture, furnitureById } from './furniture.js';
import { mergeStatic } from './merge-static.js';
import { createPlanting, skyDome, butterflies, paving, grass, rnd } from './garden-kit.js';

export const GREENHOUSE_R = 22.8;
export const ROOM_GREENHOUSE = { w: GREENHOUSE_R * 2, d: GREENHOUSE_R * 2, h: 14 };
export const GREENHOUSE_DOORS = [{ a: Math.PI / 2, w: 4.4, main: true }, { a: 0.06, w: 3.2 }];
// Where its two doors are, whichever way you came in: on into the garden, and out to the street.
const doorAt = (d) => ({ x: Math.cos(d.a) * (GREENHOUSE_R - 1.2), z: Math.sin(d.a) * (GREENHOUSE_R - 1.2), ry: Math.atan2(-Math.cos(d.a), -Math.sin(d.a)) });
export const GARDEN_DOOR = doorAt(GREENHOUSE_DOORS[0]), STREET_DOOR = doorAt(GREENHOUSE_DOORS[1]);
const POND = 3.6;
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';

export function buildGreenhouseRoom(store, ROOM = ROOM_GREENHOUSE, EXIT = { ...GARDEN_DOOR }) {
  const R = GREENHOUSE_R, K = GREENHOUSE, lay = greenhouseLayout({ r: R, doors: GREENHOUSE_DOORS });
  const scene = new THREE.Scene();
  const dome = skyDome(scene), hemi = new THREE.HemisphereLight('#f4fbff', '#8fae6a', 1.75), ambient = new THREE.AmbientLight('#ffffff', 0.2);
  scene.add(hemi, ambient);
  const sun = new THREE.DirectionalLight('#ffe9c0', 1.7);
  sun.position.set(-14, 24, 10);
  scene.add(sun);
  const mesh = (geo, mat, parent = scene) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const plants = createPlanting(), P = plants, { add, bar, r } = plants;

  mesh(new THREE.CircleGeometry(121, 40).rotateX(-Math.PI / 2).translate(0, -0.06, 0), new THREE.MeshLambertMaterial({ color: '#a4cf8c' }));

  // --- The floor and the beds ---------------------------------------------------
  const shape = (p) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
  const pave = paving(); pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(16, 16);
  mesh(new THREE.CircleGeometry(R + 0.2, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pave }));
  const lawn = grass('#6fb352'); lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping; lawn.repeat.set(0.3, 0.3);
  const sandy = grass('#b5bf78'); sandy.wrapS = sandy.wrapT = THREE.RepeatWrapping; sandy.repeat.set(0.3, 0.3);
  const top = { tropical: [], med: [] }, edges = [];
  for (const b of lay.beds) {
    const g = new THREE.ExtrudeGeometry(shape(b.p), { depth: 0.3, bevelEnabled: false }).rotateX(-Math.PI / 2); edges.push(g);
    const c = b.p.reduce((s, q) => [s[0] + q[0] / b.p.length, s[1] + q[1] / b.p.length], [0, 0]);
    top[b.zone].push(new THREE.ShapeGeometry(shape(b.p.map(([x, z]) => [c[0] + (x - c[0]) * 0.955, c[1] + (z - c[1]) * 0.955]))).rotateX(-Math.PI / 2).translate(0, 0.31, 0));
  }
  mesh(mergeGeometries(edges), new THREE.MeshLambertMaterial({ color: '#c9bda6' }));
  mesh(mergeGeometries(top.tropical), new THREE.MeshLambertMaterial({ map: lawn }));
  mesh(mergeGeometries(top.med), new THREE.MeshLambertMaterial({ map: sandy }));

  // --- The pond and its waterfall ------------------------------------------------
  mesh(new THREE.TorusGeometry(POND, 0.2, 6, 40).rotateX(Math.PI / 2).translate(0, 0.3, 0), new THREE.MeshLambertMaterial({ color: '#c9bda6' }));
  mesh(new THREE.CylinderGeometry(POND + 0.16, POND + 0.16, 0.3, 40, 1, true).translate(0, 0.15, 0), new THREE.MeshLambertMaterial({ color: '#b9ac94' }));
  const water = canvasTex(256, 256, (g) => { const s = g.createRadialGradient(128, 128, 20, 128, 128, 128); s.addColorStop(0, '#bff0ea'); s.addColorStop(0.45, '#4fb7bd'); s.addColorStop(1, '#2f8d9f'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 40; i++) { g.lineWidth = 1 + rnd(i, 1) * 1.5; g.beginPath(); g.ellipse(rnd(i, 2) * 256, rnd(i, 3) * 256, 6 + rnd(i, 4) * 16, 2 + rnd(i, 5) * 4, 0, 0, 7); g.stroke(); } });
  const pool = mesh(new THREE.CircleGeometry(POND - 0.1, 40).rotateX(-Math.PI / 2).translate(0, 0.27, 0), new THREE.MeshLambertMaterial({ map: water }));
  const ROCK = ['#8d8a80', '#a09c8f', '#7a786f'];
  for (let i = 0; i < 26; i++) { const a = i * 2.4, lv = i / 26, q = 1.45 * (1 - lv) + 0.25; add('rock', ROCK[i % 3], Math.cos(a) * q, 0.3 + lv * 3.6, Math.sin(a) * q - 0.45, 0.8 - lv * 0.25, 0.62, 0.75 - lv * 0.2, r(), a, r(), r()); }
  add('rock', ROCK[0], 0, 1.4, -0.7, 1.3, 1.8, 1.0, 0, 0.4); add('rock', ROCK[1], 0, 3.1, -0.6, 0.8, 1.2, 0.7, 0, 1);
  const fall = canvasTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${0.25 + rnd(i, 1) * 0.6})`; g.lineWidth = 1 + rnd(i, 2) * 4; const x = rnd(i, 3) * w, y = rnd(i, 4) * h, l = 40 + rnd(i, 5) * 110; for (const o of [-h, 0]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + 2, y + o + l); g.stroke(); } } });
  fall.wrapT = THREE.RepeatWrapping;
  const fallMat = new THREE.MeshBasicMaterial({ map: fall, color: '#e9fbff', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, w, h, z] of [[0, 0.95, 3.9, 0.42], [-0.85, 0.42, 2.5, 0.72], [0.85, 0.5, 2.9, 0.66]]) mesh(new THREE.CylinderGeometry(w * 0.7, w * 0.8, h, 8, 1, true, -1.1, 2.2).translate(x, 0.27 + h / 2, z - w * 0.5 + 0.35), fallMat);
  const foam = canvasTex(64, 64, (g) => { const s = g.createRadialGradient(32, 32, 2, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,0.95)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
  const mist = mesh(new THREE.PlaneGeometry(3.6, 1.9).rotateX(-Math.PI / 2).translate(0, 0.33, 1.05), new THREE.MeshBasicMaterial({ map: foam, transparent: true, depthWrite: false }));
  for (let i = 0; i < 12; i++) { const a = i * 0.524 + 0.3, q = 0.9 + (i % 3) * 0.25; P.fern(Math.cos(a) * q, Math.sin(a) * q - 0.6, 0.01); add('fern', P.G.fern[i % 3], Math.cos(a) * q, 0.9 + (i % 4) * 0.75, Math.sin(a) * q - 0.55, 0.5, 0.95, 0.95, 0.1, Math.PI / 2 - a, 0, r()); }
  for (let i = 0; i < 14; i++) { const a = i * 0.45 - 0.1, q = 1.35 - (i % 4) * 0.2; if (Math.abs(a - Math.PI / 2) < 0.5) continue; add('blossoms', ['#ff6fae', '#ffffff', '#c98bff', '#ffd05a'][i % 4], Math.cos(a) * q, 1 + (i % 4) * 0.8, Math.sin(a) * q - 0.4, 0.75, 0.75, 1, -0.4, Math.PI / 2 - a, i, 0.8); }
  P.monstera(-0.5, -0.9, 0.9); P.crown('clump', P.G.jungle, 0, 4.3, -0.7, 0.9, 0.5, 0.8, 22, 0.8, -0.2); ring3(P);
  function ring3(p) { p.ring('frond', p.G.palm, 0, 4.3, -0.7, 9, 1.9, 0.75, -0.25); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, q = 2.15 + (i % 4) * 0.34, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 0 && Math.abs(x) < 1.3 && z < 2.3) continue; const s = 0.55 + r() * 0.4; add('pad', '#68b45a', x, 0.3 + (i % 3) * 0.004, z, s, 1, s, 0, r() * 6, 0, r()); if (i % 3 === 0) { for (let k = 0; k < 8; k++) add('strap', k % 2 ? '#ff9ec8' : '#ffd3e6', x, 0.33, z, 0.13, 0.27, 0.27, -0.75, k * 0.785, 0, 0.9); add('ball', '#ffd84a', x, 0.42, z, 0.05, 0.05, 0.05); } }

  // --- What grows in the beds ----------------------------------------------------
  const stands = lay.stands, main = (x, z, pad = 0) => lay.inBed(x, z, pad), taken = [];
  const free = (x, z, d) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > d + q) && stands.every((s) => Math.hypot(s.x - x, s.z - z) > 1.15);
  const plant = (x, z, d, make) => { if (!free(x, z, d)) return false; taken.push([x, z, d]); make(); return true; };
  // The big ones, spaced out against the glass; each rare stand has its own kind grown up behind it.
  for (const s of stands.filter((q) => q.rare)) { const x = Math.cos(s.a) * (K.outer + 3.8), z = Math.sin(s.a) * (K.outer + 3.8); if (s.id === 'plant-baobab') plant(x, z, 1.2, () => { bar('#b09a82', [x, 0.2, z], [x, 5.6, z], 1.05, 'trunk'); for (let i = 0; i < 8; i++) { const a = i * 0.785, q = [x + Math.cos(a) * 1.7, 7 + (i % 2) * 0.4, z + Math.sin(a) * 1.7]; bar('#a28c74', [x, 5.3, z], q, 0.17, 'trunk'); P.crown('clump', P.G.dark, q[0], q[1], q[2], 0.8, 0.35, 0.8, 9, 0.9, -0.2); } }); else plant(x, z, 0.9, () => (s.id === 'plant-dragon' ? P.tree(x, z, 3, 1.1, P.G.agave) : s.id === 'plant-bottle' ? P.palm(x, z, 3.4, 0.8) : P.treefern(x, z, 1.1))); }
  let i = 0;
  for (const [q, step, tall] of [[R - 2.1, 2.7, 1], [K.outer + 4.1, 2.9, 0.8], [K.outer + 2.1, 2.1, 0.55]]) {
    const n = Math.floor((Math.PI * 2 * q) / step);
    for (let k = 0; k < n; k++) {
      i++;
      const a = (k / n) * 6.283 + rnd(i, 1) * 0.06, x = Math.cos(a) * q, z = Math.sin(a) * q, zone = lay.zoneAt(x, z), pick = Math.floor(rnd(i, 2) * 6);
      if (main(x, z, 0.6) !== 'outer') continue;
      plant(x, z, tall * 0.75, () => {
        if (zone === 'tropical') { if (tall === 1) [() => P.palm(x, z, 6 + r() * 1.8, 1), () => P.tree(x, z, 4.6, 1.35, P.G.jungle), () => P.banana(x, z, 1.35), () => P.palm(x, z, 7 + r(), 1.1), () => P.treefern(x, z, 1.5), () => P.banana(x, z, 1.5)][pick](); else if (tall > 0.7) [() => P.banana(x, z, 1.15), () => P.treefern(x, z, 1.2), () => P.monstera(x, z, 1.7), () => P.paradise(x, z, 1.5), () => P.treefern(x, z, 1), () => P.palm(x, z, 3.4, 0.75)][pick](); else [() => P.monstera(x, z, 1.2), () => P.bush(x, z, 0.95, ['#ff5f9e', '#ff86b8', '#ffa9cd'], 'blossoms', 0.2), () => P.paradise(x, z, 1), () => P.fern(x, z, 1.5), () => P.monstera(x, z, 1), () => P.bush(x, z, 0.9, ['#ff8a3c', '#ffb14a'], 'blossoms', 0.2)][pick](); }
        else if (tall === 1) [() => P.cypress(x, z, 6), () => P.tree(x, z, 2.7, 1.25, P.G.olive), () => P.cactus(x, z, 4.2), () => P.cypress(x, z, 5.2), () => P.tree(x, z, 2.5, 1.2, ['#f06fb4', '#e650a0', '#ff93c8'], 'blossoms'), () => P.tree(x, z, 3, 1.3, P.G.olive)][pick]();
        else if (tall > 0.7) [() => P.citrus(x, z, 1.15), () => P.cactus(x, z, 2.8), () => P.tree(x, z, 1.8, 0.9, P.G.olive), () => P.citrus(x, z, 1), () => P.cactus(x, z, 2.2), () => P.agave(x, z, 1.7)][pick]();
        else [() => P.agave(x, z, 1.15), () => P.barrel(x, z, 1.1), () => P.bush(x, z, 0.8, ['#fff6e0', '#ffe27a'], 'blossoms', 0.2), () => P.agave(x, z, 1), () => P.barrel(x, z, 0.9), () => P.bush(x, z, 0.9, ['#e95fae', '#ff8fc6'], 'blossoms', 0.2)][pick]();
      });
    }
  }
  // Low flowers in bands along every bed's edge, by hall.
  const BAND = { tropical: [['daisies', '#ff7fb0'], ['fern'], ['daisies', '#ffb347'], ['daisies', '#ffffff'], ['blossoms', '#ff5f8a']], med: [['spikes', '#9a7be0'], ['spikes', '#b79af0'], ['daisies', '#fff1c0'], ['spikes', '#7f8ff0'], ['daisies', '#ff9a7a']] };
  for (const q of [K.inner[0] + 0.45, K.inner[0] + 1.15, K.inner[0] + 1.9, K.inner[1] - 1.9, K.inner[1] - 1.15, K.inner[1] - 0.45, K.outer + 0.45, K.outer + 1.1]) {
    const n = Math.floor((Math.PI * 2 * q) / 0.62);
    for (let k = 0; k < n; k++) {
      i++;
      const a = (k / n) * 6.283, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (!main(x, z, 0.32) || !free(x, z, 0.12)) continue;
      const zone = lay.zoneAt(x, z), band = BAND[zone][Math.floor(a * 2.6 + q * 0.7) % 5];
      if (band[0] === 'fern') { if (k % 2) P.fern(x, z, 0.8); } else if (band[0] === 'blossoms') P.crown('blossoms', [band[1], '#ff9ab8'], x, 0.42, z, 0.3, 0.2, 0.3, 4, 0.55, 0.1); else P.tuft(band[0], band[1], x, z, 0.8, 0.28);
    }
  }
  for (let k = 0; k < 4; k++) { const w = lay.walks[k], a = w.a + 0.78, q = 7.8, x = Math.cos(a) * q, z = Math.sin(a) * q; if (main(x, z, 0.8)) (lay.zoneAt(x, z) === 'tropical' ? P.treefern(x, z, 1.05) : P.citrus(x, z, 1.05)); }

  // --- Arches of flowers over the main walk, hanging baskets round the pond --------
  const arch = (z, hw, colors) => { let p = null; for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12), q = [Math.cos(a) * hw, 2.4 + Math.sin(a) * 1.9, z]; if (k === 0 || k === 12) bar('#f4f7f2', [q[0], 0, z], [q[0], 2.4, z], 0.1); if (p) bar('#f4f7f2', p, q, 0.1); p = q; P.crown(k % 3 === 1 ? 'clump' : 'blossoms', k % 3 === 1 ? P.G.jungle : colors, q[0], q[1], z, 0.3, 0.26, 0.34, 9, 0.52, -0.9); } for (const s of [-1, 1]) for (const y of [0.5, 1.2, 1.9]) P.crown(y === 1.2 ? 'clump' : 'blossoms', y === 1.2 ? P.G.jungle : colors, s * hw, y, z, 0.22, 0.36, 0.26, 6, 0.48, -0.9); };
  arch(17.2, 2.5, ['#ff5fa8', '#ff86c0', '#ffb3d6']); arch(11.4, 2.6, ['#ff8fc4', '#ffffff', '#ffc2de']); arch(-14.6, 2.1, ['#a884f0', '#c7a9ff', '#8d6fe0']);
  for (let k = 0; k < 10; k++) { const a = k * 0.628 + 0.31, q = 11.8, x = Math.cos(a) * q, z = Math.sin(a) * q, y = 4.6 + (k % 2) * 0.5; bar('#eef4ee', [x, lay.roofAt(q), z], [x, y, z], 0.03); add('ball', '#8a6846', x, y - 0.15, z, 0.42, 0.3, 0.42); P.crown('blossoms', [['#ff6f9f', '#ffa2c0'], ['#ffc53d', '#ffe08a'], ['#b38af5', '#d7bfff']][k % 3], x, y + 0.1, z, 0.55, 0.4, 0.55, 13, 0.6, -0.5); for (let j = 0; j < 6; j++) add('fern', P.G.fern[j % 3], x, y, z, 0.35, 1.05, 1.05, 0.75, j * 1.047, 0, r()); }

  // --- The glass house: a lattice of white bars, a sky of glass ----------------------
  const wallAt = (k, t) => { const a = (k / 32) * 6.283, q = R + (R * K.lean - R) * t; return [Math.cos(a) * q, K.rim * t, Math.sin(a) * q]; };
  for (let k = 0; k < 32; k++) for (let t = 0; t < 4; t++) { bar('#ffffff', wallAt(k + (t % 2), t / 4), wallAt(k + ((t + 1) % 2), (t + 1) / 4), 0.1); bar('#ffffff', wallAt(k + 1 - (t % 2), t / 4), wallAt(k + 1 - ((t + 1) % 2), (t + 1) / 4), 0.1); }
  const roofPt = (k, j) => { const q = 4 + (R * K.lean - 4) * (j / 6), a = ((k + j / 2) / 32) * 6.283; return [Math.cos(a) * q, K.dip + (K.rim - K.dip) * (q / (R * K.lean)) ** 1.6, Math.sin(a) * q]; };
  for (let k = 0; k < 32; k++) for (let j = 0; j < 6; j++) { bar('#ffffff', roofPt(k, j), roofPt(k, j + 1), 0.09); bar('#ffffff', roofPt(k + 1, j), roofPt(k, j + 1), 0.09); if (j % 3 === 0) bar('#ffffff', roofPt(k, j), roofPt(k + 1, j), 0.12); }
  for (const [q, y] of [[R, 0.12], [R * K.lean, K.rim], [4, roofPt(0, 0)[1]]]) mesh(new THREE.TorusGeometry(q, 0.16, 5, 48).rotateX(Math.PI / 2).translate(0, y, 0), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  const glass = new THREE.MeshBasicMaterial({ color: '#e4fbff', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
  mesh(new THREE.CylinderGeometry(R * K.lean, R, K.rim, 32, 1, true).translate(0, K.rim / 2, 0), glass);
  // Sunbeams through the roof.
  const beam = canvasTex(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(255,244,205,0)'); s.addColorStop(0.5, 'rgba(255,244,205,0.55)'); s.addColorStop(1, 'rgba(255,244,205,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0.9)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  const beams = []; for (const [x, z, w] of [[-6, -3, 2.6], [-1.5, -7, 2], [4, -4, 3], [8, 2, 2.2], [-9, 5, 2.4], [1, 6, 1.7]]) beams.push(new THREE.PlaneGeometry(w, 11).rotateZ(-0.42).translate(x, 5.2, z));
  mesh(mergeGeometries(beams), new THREE.MeshBasicMaterial({ map: beam, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })).renderOrder = 4;

  // --- The shop's pot stands, benches and boards ------------------------------------
  const products = [], still = new THREE.Group();
  for (const s of stands) {
    for (const [y, h, w, c] of [[0.52, 0.5, K.stand + 0.25, '#b88a5a'], [0.79, 0.06, K.stand + 0.38, s.rare ? '#e0b545' : '#fbf6ec']]) add('box', c, s.x, y, s.z, w, h, w, 0, s.ry, 0, 0.55);
    const piece = buildFurniture(s.id), def = furnitureById(s.id); piece.position.set(s.x, 0.82, s.z); piece.rotation.y = s.ry; still.add(piece);
    const product = store?.products?.find((p) => p.furniture === s.id) || { id: 'buy-' + s.id, model: 'furniture', furniture: s.id, name: def.name, price: 0 };
    products.push({ product, mesh: piece, pos: new THREE.Vector3(s.stand[0], 0, s.stand[1]) });
  }
  scene.add(still); still.updateMatrixWorld(true); mergeStatic(still);
  for (const b of lay.benches) { const c = Math.cos(b.ry), s = Math.sin(b.ry); add('box', '#c48d57', b.x, 0.42, b.z, 1.7, 0.09, 0.5, 0, b.ry, 0, 0.6); add('box', '#c48d57', b.x - s * 0.24, 0.74, b.z - c * 0.24, 1.7, 0.34, 0.07, 0, b.ry, 0, 0.6); for (const u of [-0.7, 0.7]) add('box', '#f4f7f2', b.x + c * u, 0.21, b.z - s * u, 0.09, 0.42, 0.44, 0, b.ry); }
  const board = (ko, en, a, color) => { const t = canvasTex(512, 160, (g) => { g.fillStyle = color; g.beginPath(); g.roundRect(0, 0, 512, 160, 26); g.fill(); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 66px ${FONT}`; g.fillText(ko, 256, 60); g.font = '700 34px system-ui, sans-serif'; g.fillText(en, 256, 122); }); const q = K.outer + 1.4, m = mesh(new THREE.PlaneGeometry(2.6, 0.82), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(Math.cos(a) * q, 2.5, Math.sin(a) * q); m.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); for (const sd of [-1.15, 1.15]) bar('#b88a5a', [m.position.x + Math.cos(m.rotation.y) * sd, 0.2, m.position.z - Math.sin(m.rotation.y) * sd - 0.03], [m.position.x + Math.cos(m.rotation.y) * sd, 2.6, m.position.z - Math.sin(m.rotation.y) * sd - 0.03], 0.07); };
  const deg = Math.PI / 180, A = Math.PI / 2;
  board('화분 가게', 'POT PLANTS', A - 22 * deg, '#2f8a4f'); board('화분 가게', 'POT PLANTS', A + 27 * deg, '#2f8a4f'); board('희귀 식물', 'RARE PLANTS', -A - 20 * deg, '#b8862a'); board('희귀 식물', 'RARE PLANTS', -A + 25 * deg, '#b8862a');

  // --- The two doors: a white frame, what is beyond it, and its name over it ---------
  const beyond = (garden, name) => canvasTex(512, 560, (g) => {
    const sky = g.createLinearGradient(0, 130, 0, 400); sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#eefaff'); g.fillStyle = sky; g.fillRect(0, 130, 512, 430);
    if (garden) {
      g.fillStyle = '#7cc46a'; g.beginPath(); g.ellipse(120, 420, 260, 110, 0, 0, 7); g.ellipse(430, 430, 240, 130, 0, 0, 7); g.fill();
      g.fillStyle = '#94d47c'; g.fillRect(0, 420, 512, 140);
      for (let i = 0; i < 150; i++) { const y = 410 + (i / 150) * 140, x = (i * 97) % 512; if (Math.abs(x - 256) < 40 + (y - 410) * 0.7) continue; g.fillStyle = ['#ff6fae', '#ffffff', '#ffc53d', '#b38af5'][i % 4]; g.beginPath(); g.arc(x, y, 5 + (y - 410) / 18, 0, 7); g.fill(); }
    } else { g.fillStyle = '#c9d3dc'; for (let i = 0; i < 6; i++) g.fillRect(i * 90 - 10, 300 - (i * 53) % 90, 70, 200); g.fillStyle = '#8b939b'; g.fillRect(0, 430, 512, 130); }
    g.fillStyle = '#f3ead6'; g.beginPath(); g.moveTo(226, 420); g.lineTo(286, 420); g.lineTo(400, 560); g.lineTo(112, 560); g.fill();
    g.fillStyle = garden ? '#e0568f' : '#3a6ea8'; g.fillRect(0, 0, 512, 130); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 66px ${FONT}`; g.fillText(name[0], 256, 48); g.font = '700 34px system-ui, sans-serif'; g.fillText(name[1], 256, 102);
  });
  for (const [d, garden, name] of [[GARDEN_DOOR, true, ['정원으로', 'TO THE GARDEN']], [STREET_DOOR, false, ['거리로', 'TO THE STREET']]]) {
    const c = Math.cos(d.ry), s = Math.sin(d.ry), at = (u, y, v) => [d.x + u * c + v * s, y, d.z - u * s + v * c];
    const m = mesh(new THREE.PlaneGeometry(3.2, 3.5), new THREE.MeshBasicMaterial({ map: beyond(garden, name) })); m.position.set(...at(0, 1.8, -0.8)); m.rotation.y = d.ry;
    for (const u of [-1.7, 1.7]) bar('#ffffff', at(u, 0, -0.75), at(u, 3.65, -0.75), 0.2);
    bar('#ffffff', at(-1.8, 3.65, -0.75), at(1.8, 3.65, -0.75), 0.2);
  }
  // By the street door: the garden is round to the left.
  { const t = canvasTex(512, 160, (g) => { g.fillStyle = '#e0568f'; g.beginPath(); g.roundRect(0, 0, 512, 160, 26); g.fill(); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 66px ${FONT}`; g.fillText('← 정원', 256, 60); g.font = '700 34px system-ui, sans-serif'; g.fillText('GARDEN', 256, 122); });
    const x = K.inner[1] - 0.5, z = 2.9, m = mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, 1.7, z); m.rotation.y = Math.PI / 2;
    for (const u of [-0.9, 0.9]) bar('#ffffff', [x - 0.06, 0, z + u], [x - 0.06, 2.05, z + u], 0.08); }

  const stats = plants.build(scene), fly = butterflies(scene, 14, [4.5, 15]);
  const animate = (dt) => { fly(dt); fall.offset.y = (fall.offset.y + dt * 0.75) % 1; pool.rotation.y += dt * 0.02; mist.material.opacity = 0.75 + Math.sin(performance.now() / 260) * 0.15; };

  // --- What you can't walk through ------------------------------------------------
  const circle = (q, n) => Array.from({ length: n }, (_, k) => [Math.cos((k / n) * 6.283) * q, Math.sin((k / n) * 6.283) * q]);
  const colliders = lay.beds.map((b) => ({ p: b.p })); colliders.push({ p: circle(POND + 0.15, 18) });
  const rim = circle(R - 0.1, 48); rim.forEach((p, k) => { const q = rim[(k + 1) % 48]; colliders.push({ p: [p, q, [q[0] * 1.03, q[1] * 1.03], [p[0] * 1.03, p[1] * 1.03]] }); });
  const seats = [];
  for (const b of lay.benches) { const c = Math.cos(b.ry), s = Math.sin(b.ry); colliders.push({ p: [[-0.85, -0.25], [0.85, -0.25], [0.85, 0.25], [-0.85, 0.25]].map(([u, v]) => [b.x + u * c + v * s, b.z - u * s + v * c]) }); for (const u of [-0.42, 0.42]) seats.push({ x: b.x + c * u, z: b.z - s * u, ry: b.ry, stand: [b.x + c * u + s * 0.8, b.z - s * u + c * 0.8] }); }
  const [c0, c1] = lay.clerks;
  return {
    scene, products, colliders, seats, clerk: { x: c0.x, z: c0.z, ry: c0.ry }, trainer: null, barkeep: null, turntable: null, tv: null, room: ROOM, exit: EXIT, noExit: false,
    stations: { gardenDoor: GARDEN_DOOR, streetDoor: STREET_DOOR, visitors: [c1, { x: 2.2, z: 11, ry: 2.4 }, { x: -6.5, z: 5.6, ry: -0.9 }, { x: 6.2, z: -5.4, ry: 2 }] }, openSky: { hemi, sun, ambient, dome, glass: true }, animate, camBlocked: (x, z) => Math.hypot(x, z) > R - 0.4, plantStats: stats,
  };
}
