// Hwanghak Used Furniture's room (stores.json "usedFurniture", a large
// shop): the pieces players sold stand on its floor in rows, low ones
// stacked (Yozi 2026-12-03: "a big furniture shop with them piled up").
// A few old pieces of the shop's own fill the rest, so it never looks empty.
// Display only (the panel sells and buys: game/used-furniture.js). Loaded
// with import() on walking in (main.js), drawn again each time you come in
// and after a sale or a purchase.
import * as THREE from 'three';
import { buildFurniture, furnitureById, furnitureCollider } from '../core/furniture.js';
import { CollisionMap } from '../core/collision.js';
import { UsedRack } from '../core/resale.js';
import { canHaveMany } from '../core/inventory.js';
import { furniturePrices, furnitureRackRows } from '../core/used-furniture.js';

// The shop's own pieces, after the stock ([piece, copies piled]).
export const SHOP_PIECES = [['f-najeon', 1], ['f-steel-stool', 3], ['f-grand-clock', 1], ['f-retro-sofa', 1], ['f-tea-table', 2], ['f-bandaji', 2], ['f-rocking', 1], ['f-wood-shelf', 1],
  ['f-crt-tv', 2], ['f-wood-bench', 2], ['f-record', 1], ['f-byeongpung', 1], ['f-beanbag', 2], ['f-mirror', 1], ['f-gyeongdae', 1], ['lamp-bulb', 1]];
const STACK = 3; // at most this many copies on top of each other
const LOW = 0.9; // m: a piece this low can carry another on top

// Floor spots [x, z, ry] in a room w wide and d deep: along the back wall
// facing in, then two rows across the middle, clear of the counter and the
// door at the front. Each spot holds a piece up to 2.2 x 1.9 m.
export function stockSpots(w, d) {
  const out = [], n = Math.max(2, Math.floor((w - 3) / 2.4)), x0 = -((n - 1) * 2.4) / 2;
  for (const [z, ry] of [[-d / 2 + 1.25, 0], [-d / 2 + 4.9, 0], [-d / 2 + 8.4, Math.PI]]) {
    if (z > d / 2 - 4.5) break; // (the front: counter and door)
    for (let i = 0; i < n; i++) out.push([x0 + i * 2.4, z, ry]);
  }
  return out;
}

// What stands where: [{ id, x, z, ry, n }] (n: copies shown stacked).
// stock: [{ item, n }] from the second-hand stock (pieces that build).
// fill: how many spots the shop's own pieces fill up to when the stock is short.
export function shopLayout(w, d, stock = [], fill = stockSpots(w, d).length) {
  const spots = stockSpots(w, d);
  const ids = [...stock].sort((a, b) => b.n - a.n).filter((r) => furnitureById(r.item)).map((r) => ({ id: r.item, n: r.n }));
  for (const [id, n] of SHOP_PIECES) if (ids.length < fill && !ids.some((x) => x.id === id)) ids.push({ id, n });
  return ids.slice(0, spots.length).map((p, i) => ({ ...p, x: spots[i][0], z: spots[i][1], ry: spots[i][2] }));
}

const box = new THREE.Box3();
// built: the room as built ({ scene, room, colliders, collision }).
export function dressUsedFurniture(built, stock = []) {
  const { w, d } = built.room;
  if (built.usedGroup) built.scene.remove(built.usedGroup);
  const g = built.usedGroup = new THREE.Group();
  const pieces = [];
  for (const p of shopLayout(w, d, stock)) {
    let y = 0;
    for (let k = 0; k < Math.min(p.n, STACK); k++) {
      const m = buildFurniture(p.id);
      m.position.set(p.x, y, p.z);
      m.rotation.y = p.ry + (k % 2 ? 0.08 : 0); // (a little askew, as piled up)
      g.add(m);
      const h = box.setFromObject(m).max.y - y;
      if (!(h > 0 && h < LOW)) break;
      y += h + 0.01;
    }
    pieces.push({ id: p.id, x: p.x, z: p.z, ry: p.ry });
  }
  built.scene.add(g);
  if (built.colliders) built.collision = new CollisionMap(built.colliders.concat(pieces.map(furnitureCollider).filter(Boolean)));
}

// Draw the floor now with the stock last seen, then fetch the stock and draw
// it again. opts: { wallet, items, stores, done() (the room's collision changed) }.
let last = null, seen = [];
export function dressShop(built, opts) {
  last = { built, opts };
  dressUsedFurniture(built, seen);
  opts.done?.();
  return restock();
}
// The stock again (after a sale or a purchase at the counter).
export async function restock() {
  if (!last?.opts.wallet?.server) return;
  const { built, opts } = last;
  const rows = await new UsedRack(opts.wallet).browse().catch(() => null);
  if (!rows || last?.built !== built) return;
  seen = furnitureRackRows(rows, opts.items, furniturePrices(opts.stores), canHaveMany);
  dressUsedFurniture(built, seen);
  opts.done?.();
}
