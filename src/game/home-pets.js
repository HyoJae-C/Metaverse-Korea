// My pets at home (Yozi 2026-12-01: "left at home" should mean it is there).
// Every pet I own walks about my own home, sits, naps and can be patted,
// like the animals in a pet café (core/pets.js). The one out on a walk with
// me is among them too: a walking pet isn't drawn indoors, so at home it
// simply joins the others. Loaded with import() on coming home
// (game/decor.js). Visitors don't see them yet.
import { Pets } from '../core/pets.js';
import { ITEMS } from '../core/inventory.js';
import { customPetName } from '../core/pet-names.js';

// The animals to put in the room: [{ kind, name, rom, color, …, mine: item id }].
export function myPets(has, nameOf = customPetName) {
  return Object.keys(ITEMS).filter((id) => ITEMS[id].pet && has(id)).map((id) => {
    const own = nameOf(id);
    return { ...ITEMS[id].pet, ...(own ? { name: own, rom: own } : {}), mine: id };
  });
}

// game: decor.js's game object; built: the home as built. Null with no pets.
export function homePets(game, built) {
  const mine = myPets((id) => game.inventory.has(id));
  if (!mine.length) return null;
  return new Pets(built.scene, game.interior.room, (x, z, r) => !!game.interior?.collision?.blocked(x, z, r), 'cats', 0, mine);
}
