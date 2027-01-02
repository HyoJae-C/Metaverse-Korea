// The small things on the buildings (signs, outside stairs, balconies, parked
// cars, water tanks): as many triangles as the walls and roofs, and a pixel or
// two from afar. So they are made only for
// the blocks round you and dropped again behind you: two draws a block, and no
// memory for the rest of the city.
import { makeBuildings } from '../core/world.js';
import { CUTE } from '../core/cute.js';
import { moveSoft, roundBrims, updateSoft } from './soft-near.js';
import { slimGeometry } from '../core/slim-geometry.js';
import { FRAME_U } from '../core/facades.js';

const BLOCK = CUTE ? 10 : 32, NEAR = CUTE ? 11 : 34, LEAVE = NEAR + 12, NEAR_LOW = CUTE ? 8 : 22; // m; from you to a block's box
const MOST = CUTE ? 24000 : Infinity, MOST_LOW = CUTE ? 13000 : Infinity; // triangles of them at once: in a packed street the nearest only
const GROW = 0.8; // s: the window frames come out of the wall, and go back in (at once, every wall you came up to flashed: Yozi 2027-01-02)
const blocks = new Set(), moving = new Set();

// The buildings of a list, in blocks; mats as makeBuildings takes them. Hand
// what it returns to dropFine when the walls go.
export function addFine(buildings, parent, mats, lowSpec = false) {
  const by = new Map();
  for (const b of buildings) {
    const [x, z] = b.p[0], k = Math.floor(x / BLOCK) + ',' + Math.floor(z / BLOCK);
    if (!by.has(k)) by.set(k, { list: [], x0: x, x1: x, z0: z, z1: z, parent, mats, near: lowSpec ? NEAR_LOW : NEAR, most: lowSpec ? MOST_LOW : MOST, tris: 0, meshes: null });
    const c = by.get(k);
    c.list.push(b);
    c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.z0 = Math.min(c.z0, z); c.z1 = Math.max(c.z1, z);
  }
  const made = [...by.values()];
  for (const c of made) blocks.add(c);
  return made;
}
// A block's window frames from nothing (k 0: each a line along the outside of the
// painted frame it covers) to their full width and depth (1). False: it has none.
export function growFrames(geo, k) {
  const { position: { array: a }, uv } = geo.attributes, at = geo.userData;
  if (!at.frames) { // (core/world.js frames: four corners a piece, two outside on the wall, then the two inside them)
    at.frames = [];
    for (let i = 0; i < uv.count; i += 4) if (uv.getX(i) < FRAME_U / 2) at.frames.push(i * 3);
    at.full = a.slice();
  }
  const e = k * k * (3 - 2 * k), { full } = at;
  for (const s of at.frames) for (let c = 0; c < 3; c++) {
    a[s + 6 + c] = full[s + 3 + c] + (full[s + 6 + c] - full[s + 3 + c]) * e;
    a[s + 9 + c] = full[s + c] + (full[s + 9 + c] - full[s + c]) * e;
  }
  geo.attributes.position.needsUpdate = true;
  return at.frames.length > 0;
}
function grow(dt) {
  for (const c of moving) {
    c.k = Math.max(0, Math.min(1, c.k + (c.going ? -dt : dt) / GROW));
    const any = growFrames(c.meshes[0].geometry, c.k);
    if (c.going && (c.k <= 0 || !any)) clear(c); else if (!c.going && (c.k >= 1 || !any)) { moving.delete(c); }
  }
}
// Away: its frames go back in first.
function leave(c) {
  if (!CUTE || !c.meshes?.[0]?.geometry.attributes.uv) { clear(c); return; } // (meshes: [] for a block with nothing small on it)
  c.going = true; moving.add(c);
}
function clear(c) {
  moving.delete(c); c.going = false;
  if (CUTE && c.meshes) roundBrims(c.list, false);
  for (const m of c.meshes || []) { m.removeFromParent(); m.geometry.dispose(); }
  c.meshes = null;
}
export function dropFine(made = []) { for (const c of made) { clear(c); blocks.delete(c); } }

// Every frame at most one block is made, the nearest first. The blocks (all of
// the city's) are looked through a few times a second, not every frame.
let perHouse = 250, soon = [], looked = -Infinity, last = 0;
const away = (c, p) => { const x = Math.max(c.x0 - p.x, 0, p.x - c.x1), z = Math.max(c.z0 - p.z, 0, p.z - c.z1); return Math.sqrt(x * x + z * z); };
export function updateFine(p, now = performance.now()) {
  const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
  last = now;
  if (CUTE) { if (moving.size) grow(dt); moveSoft(dt); }
  if (now - looked > 250) {
    looked = now;
    if (CUTE) updateSoft(p);
    soon = [];
    const round = [];
    for (const c of blocks) {
      const d = away(c, p);
      if (c.meshes && d > c.near + LEAVE - NEAR) { if (!c.going) leave(c); } else if (c.meshes || d < c.near) round.push([d, c]);
    }
    round.sort((a, b) => a[0] - b[0]);
    let sum = 0;
    for (const [d, c] of round) { // (tris: known once it has been made, a guess before. What is there may go well over, or it would come and go as you walk: an orange house in Hongdae did every 0.7 m)
      const tris = c.tris || perHouse * c.list.length, over = sum > 0 && sum + tris > c.most * (c.meshes ? (c.most > MOST_LOW ? 1.6 : 1.35) : 1);
      if (over) { if (c.meshes && !c.going) leave(c); continue; }
      sum += tris;
      if (c.going) c.going = false; // (back before they were in)
      if (!c.meshes) soon.unshift([d, c]);
    }
  }
  const best = soon.pop()?.[1];
  if (!best || best.meshes || !blocks.has(best)) return;
  const { walls, roofs } = makeBuildings(best.list, false, best.mats, 'fine');
  best.meshes = [walls, roofs].filter(Boolean);
  best.tris = best.meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  perHouse += (best.tris / best.list.length - perHouse) * 0.1;
  for (const m of best.meshes) { slimGeometry(m.geometry); m.name = CUTE ? 'fine-' + m.name : 'fine'; m.matrixAutoUpdate = false; best.parent.add(m); }
  if (CUTE) roundBrims(best.list, true);
  if (CUTE && walls) { best.k = 0; growFrames(walls.geometry, 0); moving.add(best); }
}
export const fineBlocks = () => [...blocks].filter((c) => c.meshes).length;
