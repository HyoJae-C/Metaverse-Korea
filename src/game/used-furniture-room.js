// Hwanghak Used Furniture's room (stores.json "usedFurniture"): old pieces
// stand along the walls, so the shop looks like one, not an empty room.
// Display only (the panel sells and buys: game/used-furniture.js). Loaded
// with import() on walking in (main.js).
import { buildFurniture, furnitureCollider } from '../core/furniture.js';
import { CollisionMap } from '../core/collision.js';

// [piece, x, z, ry] in a room w wide and d deep, backs to the walls, clear
// of the corner plants, the counter in the middle and the door.
export function usedPieces(w, d) {
  const L = -w / 2, R = w / 2, B = -d / 2;
  return [
    ['f-najeon', -2.6, B + 0.3, 0], ['f-grand-clock', -1.4, B + 0.22, 0], ['f-bandaji', 1.6, B + 0.28, 0], ['lamp-bulb', 2.6, B + 0.3, 0],
    ['f-retro-sofa', L + 0.45, B + 2.6, Math.PI / 2], ['f-tea-table', L + 1.5, B + 2.6, Math.PI / 2],
    ['f-rocking', R - 0.55, B + 2.2, -Math.PI / 2], ['f-wood-shelf', R - 0.2, B + 3.8, -Math.PI / 2], ['f-radio', R - 0.2, B + 3.8, -Math.PI / 2, 0.82],
  ];
}

// built: the room as built ({ scene, room, colliders, collision }).
export function dressUsedFurniture(built) {
  const { w, d } = built.room;
  const pieces = [];
  for (const [id, x, z, ry, y = 0] of usedPieces(w, d)) {
    const m = buildFurniture(id);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    built.scene.add(m);
    if (!y) pieces.push({ id, x, z, ry });
  }
  if (built.colliders) built.collision = new CollisionMap(built.colliders.concat(pieces.map(furnitureCollider).filter(Boolean)));
}
