// The parrot shop's birds (Cheonggye Parrot Shop, Dongmyo): three grey
// parrots that live there and the one waiting for a family, each on a perch
// along the walls. Loaded with import() on
// walking in (main.js, a store with birds: 'parrots').
import { Pets, BREEDS } from '../core/pets.js';
import { buildFurniture, furnitureCollider } from '../core/furniture.js';
import { PET_SPOTS } from '../core/furniture-pets.js';
import { CollisionMap } from '../core/collision.js';

// Where the stands go in a room w wide and d deep: [x, z, ry] (the bird looks into the room).
export function perchPlaces(w, d) {
  const L = -w / 2 + 0.75, R = w / 2 - 0.75, B = -d / 2 + 0.8;
  return [[L, B + 1.9, Math.PI / 2], [L, B + 3.7, Math.PI / 2], [R, B + 2.1, -Math.PI / 2], [R, B + 3.9, -Math.PI / 2]]; // (clear of the pot plants in the corners)
}

// built: the room as built ({ scene, room, colliders, collision }); extra: the birds waiting for a family.
export function birdShopPets(built, extra) {
  const { w, d } = built.room, y = PET_SPOTS['f-bird-perch'].spots[0].at[1];
  const birds = [...BREEDS.parrots, ...extra], places = perchPlaces(w, d);
  const pieces = [];
  const stand = (id, x, z, ry) => { const m = buildFurniture(id); m.position.set(x, 0, z); m.rotation.y = ry; built.scene.add(m); pieces.push({ id, x, z, ry }); };
  birds.slice(0, places.length).forEach((b, i) => { const [x, z, ry] = places[i]; stand('f-bird-perch', x, z, ry); birds[i] = { ...b, perch: [x, y, z, ry] }; });
  if (built.colliders) built.collision = new CollisionMap(built.colliders.concat(pieces.map(furnitureCollider).filter(Boolean)));
  return new Pets(built.scene, built.room, (x, z, r) => built.collision.blocked(x, z, r), 'parrots', 0, birds.slice(0, places.length));
}
