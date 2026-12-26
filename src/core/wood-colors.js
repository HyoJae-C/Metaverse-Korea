// A wooded hill from afar, at the all-1/4 size (Yozi 2026-12-26: the hills'
// trees were dots strewn on a lawn; show the wood by its colour instead). The
// ground itself wears the wood's colours, with treetops as light and shade on
// it; trees stand only by the walls and trails you walk.
import * as THREE from 'three';
import { BARE, TURNED, leafHash } from './season.js';

const C = (l) => l.map((h) => new THREE.Color(h));
const PINES = C(['#5e8a4c', '#6b9656', '#557f45', '#749c5c']);
const LEAVES = BARE ? C(['#94875f', '#a08f68', '#8a7f58', '#8b8a5a']) : TURNED ? C(['#c79a45', '#b9783f', '#a8623c', '#8f9a50']) : C(['#6aa852', '#78b060', '#5c9648', '#82b765']);
const CROWNS = 18; // m the pattern of treetops takes to repeat
const STAND = 34; // m a stand of one kind of tree is across

const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j);
  const a = leafHash(i, j), b = leafHash(i + 1, j), c = leafHash(i, j + 1), d = leafHash(i + 1, j + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

// The wood's colour round (x, z), world metres: pines and leafy trees in stands
// that run into each other. out: a Color to fill.
export function woodPatch(x, z, out = new THREE.Color()) {
  const pick = (l, at) => l[Math.floor(noise(x / 13 + at, z / 13 - at) * 0.999 * l.length)];
  const k = smooth(Math.min(1, Math.max(0, (noise(x / STAND, z / STAND) - 0.38) / 0.24)));
  return out.copy(pick(PINES, 7)).lerp(pick(LEAVES, 31), k * 0.75).multiplyScalar(1.2 + noise(x / 9, z / 9) * 0.12); // (lighter: the treetops' shade darkens it)
}

// Treetops seen from above, as light and shade the ground's colour shows
// through: the wood's grain, with no tree drawn.
let crowns = null;
function crownsMap() {
  if (crowns || typeof document === 'undefined') return crowns;
  const N = 256, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = cv.height = N;
  g.fillStyle = '#c9ccc4'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) {
    const x = leafHash(i, 1) * N, y = leafHash(i, 2) * N, r = 9 + leafHash(i, 3) * 9, l = 205 + Math.floor(leafHash(i, 4) * 40);
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      if (x + dx < -r * 2 || x + dx > N + r * 2 || y + dy < -r * 2 || y + dy > N + r * 2) continue;
      const f = g.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.35, r * 0.1, x + dx, y + dy, r);
      f.addColorStop(0, `rgb(${l + 10},${l + 10},${l})`); f.addColorStop(0.7, `rgb(${l - 22},${l - 18},${l - 26})`); f.addColorStop(1, 'rgba(140,150,138,0.75)');
      g.fillStyle = f; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill();
    }
  }
  crowns = new THREE.CanvasTexture(cv);
  crowns.wrapS = crowns.wrapT = THREE.RepeatWrapping;
  crowns.colorSpace = THREE.SRGBColorSpace;
  crowns.anisotropy = 4;
  return crowns;
}
// What a hill painted by paintWood wears.
export const woodMaterial = () => new THREE.MeshLambertMaterial({ vertexColors: true, map: crownsMap() });

// Paints a hill's ground, corner by corner. open(x, z): 1 where it stays `lawn` (by a wall, a trail), 0 in the wood.
export function paintWood(geo, lawn, open = () => 0) {
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), c = new THREE.Color(), grass = new THREE.Color(lawn);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i);
    woodPatch(x, z, c).lerp(grass, open(x, z)).toArray(col, i * 3);
  }
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = p.getX(i) / CROWNS; uv[i * 2 + 1] = p.getZ(i) / CROWNS; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
