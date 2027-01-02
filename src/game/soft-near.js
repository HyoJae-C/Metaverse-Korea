// The cute buildings' round corners and roof edges (core/cute.js), for the
// squares of the city round you: made when you come, dropped behind you, the
// plain boxes hidden meanwhile. Made for all of Seoul at the start they were
// three times the city's walls to build, send and keep (a 4 s stop in the
// people e2e, 2026-12-30).
import * as THREE from 'three';
import { makeBuildings } from '../core/world.js';
import { doorsIn } from '../core/cute.js';
import { plainColumns, shopWalls } from '../core/wall-columns.js';
import { slimGeometry } from '../core/slim-geometry.js';

const SOFT = 12, HARD = 30; // m from you to a square's box: made, let go
const GROW = 0.6; // s: corners go round and roof edges come out, and back (at once, a whole block flashed as you came up: Yozi 2027-01-02)
const squares = new Set(), moving = new Set();

// far: the plain meshes of these buildings (core/world.js, 'big'). Hand what it returns to dropSoft when they go.
export function addSoft(list, far, parent, mats) {
  const box = new THREE.Box3();
  for (const m of far) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const s = { list, far, parent, mats, box, near: null };
  squares.add(s);
  return s;
}
// Its corners and roof edges from where the plain boxes have them (k 0) to their own places (1).
export function growSoft(geo, k) {
  const at = geo.userData, p = geo.attributes.position;
  if (!at.from) return;
  if (!at.to) { at.to = new Map(); for (const i of at.from.keys()) at.to.set(i, [p.getX(i), p.getY(i), p.getZ(i)]); }
  const e = k * k * (3 - 2 * k);
  for (const [i, f] of at.from) { const t = at.to.get(i); for (let c = 0; c < 3; c++) if (f[c] != null) p.array[i * 3 + c] = f[c] + (t[c] - f[c]) * e; }
  p.needsUpdate = true;
}
// Every frame (game/fine-detail.js updateFine). dt: s
export function moveSoft(dt) {
  for (const s of moving) {
    s.k = Math.max(0, Math.min(1, s.k + (s.going ? -dt : dt) / GROW));
    for (const m of s.near) growSoft(m.geometry, s.k);
    if (s.going ? s.k <= 0 : s.k >= 1) { moving.delete(s); if (s.going) harden(s); }
  }
}
function harden(s) {
  moving.delete(s); s.going = false;
  for (const m of s.near || []) { m.removeFromParent(); m.geometry.dispose(); }
  for (const m of s.far) m.geometry.setDrawRange(0, Infinity);
  if (s.near) for (const b of s.list) b.brimOf = null;
  s.near = null;
}
// The sharp roof edges of these buildings away while their round ones are drawn (game/fine-detail.js), or back.
export function roundBrims(list, on) {
  for (const b of list) { b.round = on; brim(b); }
}
function brim(b) {
  const g = b.brimOf;
  if (!g) return;
  for (const [i, j] of b.brims) if (b.round) g.index.array.fill(0, i, j); else g.index.array.set(g.userData.whole.subarray(i, j), i);
  g.index.needsUpdate = true;
}
export function dropSoft(s) { if (s) { harden(s); squares.delete(s); } }

function soften(s) {
  const { walls, roofs } = makeBuildings(s.list, false, s.mats, 'near');
  if (walls && s.mats.shops) { const [all, tall] = doorsIn(s.box); shopWalls(walls, all); plainColumns(walls, tall); }
  s.near = [walls, roofs].filter(Boolean);
  for (const m of s.near) {
    const f = s.far.find((o) => o.material === m.material);
    slimGeometry(m.geometry);
    if (f) { m.name = f.name; m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.renderOrder = f.renderOrder; }
    m.matrixAutoUpdate = false;
    s.parent.add(m);
  }
  if (roofs) { roofs.geometry.userData.whole = roofs.geometry.index.array.slice(); for (const b of s.list) if (b.brims) { b.brimOf = roofs.geometry; if (b.round) brim(b); } }
  for (const m of s.far) m.geometry.setDrawRange(0, 0);
  s.k = 0; s.going = false; moving.add(s);
  for (const m of s.near) growSoft(m.geometry, 0);
}

// A few times a second (game/fine-detail.js updateFine): at most one square made, the nearest.
export function updateSoft(p) {
  let best = null, least = SOFT;
  for (const s of squares) {
    const { min, max } = s.box, d = Math.hypot(Math.max(min.x - p.x, 0, p.x - max.x), Math.max(min.z - p.z, 0, p.z - max.z));
    if (s.near) { if ((d > HARD) !== s.going) { s.going = !s.going; moving.add(s); } } else if (d < least) { least = d; best = s; }
  }
  if (best) soften(best);
}
export const softSquares = () => [...squares].filter((s) => s.near).length;
