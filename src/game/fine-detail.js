// The small things on the buildings (signs, outside stairs, balconies, parked
// cars, water tanks): as many triangles as the walls and roofs, and a pixel or
// two from afar. So they are made only for
// the blocks round you and dropped again behind you: two draws a block, and no
// memory for the rest of the city.
import { makeBuildings } from '../core/world.js';
import { CUTE, softenNear } from '../core/cute.js';
import { slimGeometry } from '../core/slim-geometry.js';

const BLOCK = CUTE ? 10 : 32, NEAR = CUTE ? 11 : 34, LEAVE = NEAR + 12, NEAR_LOW = CUTE ? 8 : 22; // m; from you to a block's box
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

// Every frame at most one block is made, the nearest first. The blocks (all of
// the city's) are looked through a few times a second, not every frame.
let soon = [], looked = -Infinity;
const away = (c, p) => Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.z0 - p.z, 0, p.z - c.z1));
export function updateFine(p, now = performance.now()) {
  if (now - looked > 250) {
    looked = now;
    if (CUTE) softenNear(p);
    soon = [];
    for (const c of blocks) {
      const d = away(c, p);
      if (c.meshes) { if (d > c.near + LEAVE - NEAR) clear(c); } else if (d < c.near) soon.push([d, c]);
    }
    soon.sort((a, b) => b[0] - a[0]);
  }
  const best = soon.pop()?.[1];
  if (!best || best.meshes || !blocks.has(best)) return;
  const { walls, roofs } = makeBuildings(best.list, false, best.mats, 'fine');
  best.meshes = [walls, roofs].filter(Boolean);
  for (const m of best.meshes) { slimGeometry(m.geometry); m.name = CUTE ? 'fine-' + m.name : 'fine'; m.matrixAutoUpdate = false; best.parent.add(m); }
}
export const fineBlocks = () => [...blocks].filter((c) => c.meshes).length;
