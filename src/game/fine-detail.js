// The small things on the buildings (signs, outside stairs, balconies, parked
// cars, water tanks, what stands before a shop): four times the triangles of
// the walls and roofs, and a pixel or two from afar. So they are made only for
// the blocks round you and dropped again behind you: two draws a block, and no
// memory for the rest of the city.
import { makeBuildings } from '../core/world.js';
import { slimGeometry } from '../core/slim-geometry.js';

const BLOCK = 50, NEAR = 42, LEAVE = 56, NEAR_LOW = 26; // m; from you to a block's box
const blocks = new Set();

// The buildings of a list, in blocks; mats as makeBuildings takes them. Hand
// what it returns to dropFine when the walls go.
export function addFine(buildings, parent, mats, lowSpec = false) {
  const by = new Map();
  for (const b of buildings) {
    const [x, z] = b.p[0], k = Math.floor(x / BLOCK) + ',' + Math.floor(z / BLOCK);
    if (!by.has(k)) by.set(k, { list: [], x0: x, x1: x, z0: z, z1: z, parent, mats, near: lowSpec ? NEAR_LOW : NEAR, meshes: null });
    const c = by.get(k);
    c.list.push(b);
    c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.z0 = Math.min(c.z0, z); c.z1 = Math.max(c.z1, z);
  }
  const made = [...by.values()];
  for (const c of made) blocks.add(c);
  return made;
}
function clear(c) {
  for (const m of c.meshes || []) { m.removeFromParent(); m.geometry.dispose(); }
  c.meshes = null;
}
export function dropFine(made = []) { for (const c of made) { clear(c); blocks.delete(c); } }

// Every frame: at most one block is made, the nearest first.
export function updateFine(p) {
  let best = null, least = Infinity;
  for (const c of blocks) {
    const d = Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.z0 - p.z, 0, p.z - c.z1));
    if (c.meshes) { if (d > c.near + LEAVE - NEAR) clear(c); } else if (d < c.near && d < least) { least = d; best = c; }
  }
  if (!best) return;
  const { walls, roofs } = makeBuildings(best.list, false, best.mats, 'fine');
  best.meshes = [walls, roofs].filter(Boolean);
  for (const m of best.meshes) { slimGeometry(m.geometry); m.name = 'fine'; m.matrixAutoUpdate = false; best.parent.add(m); }
}
export const fineBlocks = () => [...blocks].filter((c) => c.meshes).length;
