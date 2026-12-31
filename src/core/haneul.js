// HANEUL (하늘), a fictional department store and mall by Jamsil Station
// (Songpa), where a big shopping complex stands in real life, and Modu Tower
// beside the station, where the real 555 m tower stands. The outlines are the
// real ones at 1/4 (scripts/build-jamsil.mjs); the names and the designs are
// our own.
//   haneulstore: one place made of blocks (an outline raised to a height,
//                with a glass band round each floor), a glass dome or a long
//                curved roof on top, and a name board on the roof.
//   haneultower: Modu Tower, a smooth tapering glass tower whose top splits
//                in two, the landmark you spot from across the river.
// Their footprints are buildings in the map with "custom": true (collision and
// the shop door), drawn here instead of the usual windowed block.
import * as THREE from 'three';
import { farFree } from './far-textures.js';
import { addTowerEntrance } from './tower-entrance.js';

const SKY = '#4f8fd8';

// The roof board: the brand in big letters, the kind of store under it.
function boardTexture(title, sub, accent) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 256);
  x.fillStyle = accent; x.fillRect(0, 226, 1024, 30);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = accent;
  x.font = '900 120px "Helvetica Neue", Arial, system-ui, sans-serif';
  x.fillText(title, 512, 96);
  x.fillStyle = '#3a4a5c';
  x.font = '700 48px "Helvetica Neue", Arial, system-ui, sans-serif';
  x.fillText(sub, 512, 186);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return farFree(tex);
}

// Flat pieces gathered by colour, so a whole place is a handful of meshes.
const pieces = () => ({});
const quad = (out, c, a, b, y0, y1) => (out[c] ||= []).push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
// The walls of an outline between two heights, `off` m outside it.
function strip(out, c, p, y0, y1, off = 0) {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) continue;
    const nx = (-(b[1] - a[1]) / L) * off, nz = ((b[0] - a[0]) / L) * off;
    quad(out, c, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz], y0, y1);
  }
}
function lid(out, c, p, y) {
  const list = (out[c] ||= []);
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, -z)), [])) list.push(p[i][0], y, p[i][1], p[j][0], y, p[j][1], p[k][0], y, p[k][1]);
}
const signed = (p) => p.reduce((s, [x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; return s + x * z2 - x2 * z; }, 0);
function addPieces(g, out, mats = {}) {
  for (const c in out) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(out[c], 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mats[c] || new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })));
  }
}

// l.blocks: [{ p (outline, the landmark's metres), h, wall, step (m between
// glass bands) }]; l.dome: { at, rx, rz, h, ry } a glass dome on the first
// block; l.vault: { at, len, r, ry } a long curved roof on it; l.board:
// { at, y, ry, title, sub } the name on the roof, read from both sides.
export function haneulStore(g, l) {
  const accent = l.accent || SKY, glass = l.glass || '#7fa9cc', trim = '#d9d2c4';
  const out = pieces();
  l.blocks.forEach((b, n) => {
    const p = signed(b.p) < 0 ? b.p : b.p.toReversed(); // (walls face out)
    const wall = b.wall || l.wall || '#efe9de';
    strip(out, wall, p, 0, b.h);
    for (let y = 5.6; y < b.h - 2.6; y += b.step || 4.4) strip(out, glass, p, y, y + 2.2, 0.12);
    strip(out, trim, p, b.h, b.h + 0.8, 0.25); // the roof's edge
    lid(out, trim, p, b.h);
    if (!n) strip(out, accent, p, 4.1, 4.7, 0.3); // a band over the ground floor, in the brand's colour
  });
  addPieces(g, out);
  const top = l.blocks[0].h;
  if (l.dome) {
    const D = l.dome, m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#a9cfe6', flatShading: true }));
    m.scale.set(D.rx, D.h, D.rz);
    m.rotation.y = D.ry || 0;
    m.position.set(D.at[0], top, D.at[1]);
    g.add(m);
  }
  if (l.vault) {
    const V = l.vault, m = new THREE.Mesh(new THREE.CylinderGeometry(V.r, V.r, V.len, 14, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#f6f4ef', flatShading: true }));
    m.geometry.rotateZ(Math.PI / 2); // lying along x, its round side up
    m.scale.y = 0.45;
    m.rotation.y = V.ry || 0;
    m.position.set(V.at[0], top, V.at[1]);
    g.add(m);
  }
  if (l.board) {
    const B = l.board, bw = 30, bh = bw / 4, sign = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.8, bh + 0.8, 0.6), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
    sign.add(frame);
    const face = new THREE.MeshBasicMaterial({ map: boardTexture(B.title, B.sub || '', accent) });
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), face);
      m.position.z = s * 0.32;
      if (s < 0) m.rotation.y = Math.PI;
      sign.add(m);
    }
    sign.position.set(B.at[0], B.y + 1.4 + bh / 2, B.at[1]);
    sign.rotation.y = B.ry || 0;
    g.add(sign);
  }
}

// The tower: a rounded square that narrows in one smooth curve, a dark seam
// up the two faces towards the river and the lake, and a top that splits in
// two along the seam, the halves highest beside the gap (its lit crown).
// 278 m to the tip, half the real 555 m tower, and 35 m across at the base,
// the real tower's own shape at that height (Yozi: a map exception).
// Seen from afar: its foot fades into the haze with the city, but the fog
// thins with height, so the upper tower stands out over the skyline from
// across the river (about 1.5 km; the street's fog ends at 420 m). FarCull
// leaves it alone (userData.farKeep). Each colour is one merged mesh: five
// draw calls for the whole tower.
export const TOWER = { a: 15.6, body: 226, tip: 278, gap: 0.8, taper: 0.6, belts: [6, 226] }; // a: half its width at the foot (corners reach the map's octagon, r 17.5)
export const TOWER_HAZE = { from: 10, to: 80, thin: 0.15 }; // m up where the fog starts thinning, where it's thinnest, and how thin (× the distance)
function hazeAbove(material) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    const H = TOWER_HAZE;
    shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth *= mix(1.0, ${H.thin.toFixed(3)}, smoothstep(${H.from.toFixed(1)}, ${H.to.toFixed(1)}, (modelMatrix * vec4(transformed, 1.0)).y));
      #endif`);
  };
  material.customProgramCacheKey = () => 'tower-haze';
  return material;
}
const half = (y) => TOWER.a * (1 - TOWER.taper * (y / TOWER.body) ** 1.5);
// A point of the tower's outline, angle t round it at height y: square with
// round corners at the foot, rounder higher up. (Also game/newyear-tower.js.)
export function towerOutline(t, y, grow = 0) {
  const T = TOWER, e = 2 / (4 - 1.2 * Math.min(1, y / T.body)), a = half(Math.min(y, T.body)) * (y > T.body ? 1 - 0.45 * ((y - T.body) / (T.tip - T.body)) : 1) + grow;
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** e, a * Math.sign(s) * Math.abs(s) ** e];
}
export function haneulTower(g) {
  const T = TOWER, K = 40, J = 20;
  const at = (k, y, grow = 0) => towerOutline((k / K) * Math.PI * 2, y, grow);
  // The body: smooth, one skin.
  const pos = [], idx = [];
  for (let j = 0; j <= J; j++) for (let k = 0; k < K; k++) { const y = (j / J) * T.body, [x, z] = at(k, y); pos.push(x, y, z); }
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const a = j * K + k, b = j * K + ((k + 1) % K); idx.push(a, a + K, b, b, a + K, b + K); }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setIndex(idx);
  body.computeVertexNormals();
  const out = pieces();
  const ringAt = (y, grow) => Array.from({ length: K }, (_, k) => at(k, y, grow));
  for (const y of T.belts) strip(out, 'white', ringAt(y, 0.3).toReversed(), y - 0.7, y + 0.7); // thin belts at the plant floors
  // Thin white ribs up the glass, so it reads as one tall curve from afar.
  for (let k = 0; k < K; k += 2) {
    if (k % (K / 4) === 0) continue; // (not on the seam, nor the middle of the side faces)
    for (let j = 0; j < J; j++) {
      const y0 = (j / J) * T.body, y1 = ((j + 1) / J) * T.body;
      const a0 = at(k - 0.1, y0, 0.3), b0 = at(k + 0.1, y0, 0.3), a1 = at(k - 0.1, y1, 0.3), b1 = at(k + 0.1, y1, 0.3);
      out.white.push(a0[0], y0, a0[1], b0[0], y0, b0[1], b1[0], y1, b1[1], a0[0], y0, a0[1], b1[0], y1, b1[1], a1[0], y1, a1[1]);
    }
  }
  // The seam: a dark strip up the middle of the north and south faces.
  for (let j = 0; j < J; j++) {
    const y0 = (j / J) * T.body, y1 = ((j + 1) / J) * T.body;
    for (const s of [1, -1]) {
      const z0 = (half(y0) + 0.15) * s, z1 = (half(y1) + 0.15) * s, w = T.gap * s;
      (out.seam ||= []).push(-w, y0, z0, w, y0, z0, w, y1, z1, -w, y0, z0, w, y1, z1, -w, y1, z1);
    }
  }
  // The crown: the two halves, apart by the gap, their tops sloping down from it.
  const topOf = (x) => T.tip - (T.tip - T.body) * 0.55 * Math.min(1, (Math.abs(x) - T.gap) / (half(T.body) - T.gap));
  for (const s of [1, -1]) {
    const lo = [], hi = [];
    for (let k = -K / 4; k <= K / 4; k++) {
      const [x0, z0] = at(k, T.body), [x1, z1] = at(k, T.tip);
      lo.push([s * Math.max(T.gap, x0), z0]);
      hi.push([s * Math.max(T.gap, x1), z1]);
    }
    for (let i = 0; i <= lo.length - 1; i++) {
      const a = lo[i], b = lo[(i + 1) % lo.length], c = hi[(i + 1) % hi.length], d = hi[i];
      (out.crown ||= []).push(a[0], T.body, a[1], b[0], T.body, b[1], c[0], topOf(c[0]), c[1], a[0], T.body, a[1], c[0], topOf(c[0]), c[1], d[0], topOf(d[0]), d[1]);
    }
    (out.light ||= []).push(...new THREE.SphereGeometry(1.1, 8, 6).translate(s * T.gap, T.tip + 0.5, 0).toNonIndexed().getAttribute('position').array);
  }
  const mats = {
    glass: new THREE.MeshLambertMaterial({ color: '#a8cbe4' }),
    white: new THREE.MeshLambertMaterial({ color: '#f4f1ea', side: THREE.DoubleSide }),
    seam: new THREE.MeshLambertMaterial({ color: '#5f86a8', side: THREE.DoubleSide }),
    crown: new THREE.MeshLambertMaterial({ color: '#dff0ff', emissive: '#3b6fa8', emissiveIntensity: 0.35, side: THREE.DoubleSide, flatShading: true }),
    light: new THREE.MeshBasicMaterial({ color: '#ff4a4a' }),
  };
  for (const k in mats) hazeAbove(mats[k]);
  g.add(new THREE.Mesh(body, mats.glass));
  addPieces(g, out, mats);
  addTowerEntrance(g); // Modu Sky's doors on the east face (core/tower-entrance.js)
  g.name = 'another-tower';
  g.userData.farKeep = true;
}
