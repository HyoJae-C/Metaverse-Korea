// Modumodu Foret's two towers (core/modu-foret-shape.js: where they stand and
// their wings), drawn after a photo of the real towers there (Yozi
// 2026-11-29): a white grid of window bays over dark glass, a dark band part
// of the way up each wing, the third wing shorter and blue below its band, a
// glass lobby at the foot under a white canopy. Our own design and name; no
// sign of the real brand. Loaded when the city is built (core/landmarks.js);
// four draw calls for both towers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FORET_H, FORET_WINGS } from './modu-foret-shape.js';

const BAY = 1.05, FLOOR = 1; // a window bay and a floor, at 1/4 (real: about 4.2 m and 4 m)
const TILE = [4, 8]; // bays and floors in the texture
const LOBBY = 3.6;
const GLASS = ['#2f3f5c', '#3a4d6e', '#4a5f80', '#27344d', '#33466a', '#8d9bb0'];

function gridTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 128, 256);
  let a = 7;
  const rnd = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < TILE[0]; i++) for (let k = 0; k < TILE[1]; k++) {
    g.fillStyle = GLASS[Math.floor(rnd() * rnd() * GLASS.length)]; // (mostly the dark ones)
    g.fillRect(i * 32 + 4, k * 32 + 5, 24, 23);
    g.fillStyle = '#f3f1ec'; g.fillRect(i * 32 + 15, k * 32 + 5, 2, 23); // the mullion
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// A box whose side faces repeat the grid a whole number of bays and floors.
function gridBox(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const v = Math.round(h / FLOOR) / TILE[1];
  const us = [d, d, 0, 0, w, w].map((s) => Math.max(1, Math.round(s / BAY)) / TILE[0]); // faces: +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * us[f], uv.getY(i) * (us[f] ? v : 0));
  return geo;
}

export function buildModuForet(g, l) {
  const parts = { grid: [], blue: [], navy: [], white: [] };
  const o = l.towers[0];
  for (const t of l.towers) {
    const M = new THREE.Matrix4().makeRotationY(t.ry).setPosition(t.x - o.x, 0, t.z - o.z);
    const put = (k, geo, x, y, z) => { geo.translate(x, y, z); geo.applyMatrix4(M); parts[k].push(geo); };
    const box = (k, w, h, d, x, y, z) => put(k, new THREE.BoxGeometry(w, h, d), x, y, z);
    for (const [x0, z0, x1, z1, hf, bandAt] of FORET_WINGS) {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = FORET_H * hf;
      const band = Math.round(top * bandAt), low = hf < 1; // (the short wing: blue below its band)
      put(low ? 'blue' : 'grid', gridBox(w, band - LOBBY, d), cx, (LOBBY + band) / 2, cz);
      put('grid', gridBox(w, top - band - 2, d), cx, (band + 2 + top) / 2, cz);
      box('navy', w + 0.1, 2, d + 0.1, cx, band + 1, cz); // the dark band (two floors)
      for (const y of [band, band + 2]) box('white', w + 0.7, 0.22, d + 0.7, cx, y, cz); // its white lips
      box('navy', w - 0.3, LOBBY, d - 0.3, cx, LOBBY / 2, cz); // the glass lobby
      box('white', w + 1, 0.28, d + 1, cx, LOBBY, cz); // the canopy over it
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('white', 0.45, LOBBY, 0.45, cx + sx * (w / 2 - 0.22), LOBBY / 2, cz + sz * (d / 2 - 0.22)); // corner columns
      box('white', w + 0.3, 0.5, d + 0.3, cx, top + 0.25, cz); // the roof's rim
      box('navy', w - 0.8, 0.9, d - 0.8, cx, top + 0.6, cz); // the plant room
    }
    // The dark slot between the two wings of the bar.
    const [, z0, x1, z1] = FORET_WINGS[0];
    box('navy', 0.4, FORET_H - LOBBY - 0.3, z1 - z0 + 0.12, x1, (FORET_H + LOBBY) / 2, (z0 + z1) / 2);
  }
  const map = gridTexture();
  const mats = {
    grid: new THREE.MeshLambertMaterial({ map }),
    blue: new THREE.MeshLambertMaterial({ map, color: '#8fa6d6' }),
    navy: new THREE.MeshLambertMaterial({ color: '#22304d' }),
    white: new THREE.MeshLambertMaterial({ color: '#f3f1ec' }),
  };
  for (const k in parts) {
    const m = new THREE.Mesh(mergeGeometries(parts[k]), mats[k]);
    for (const p of parts[k]) p.dispose();
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  g.name = 'modu-foret';
}
