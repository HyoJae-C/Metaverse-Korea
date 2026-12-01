// My pets at home (Yozi 2026-12-01: "left at home" should mean it is there).
// Every pet I own walks about my own home, sits, naps and can be patted,
// like the animals in a pet café (core/pets.js). The one out on a walk with
// me is among them too: a walking pet isn't drawn indoors, so at home it
// simply joins the others. Loaded with import() on coming home
// (game/decor.js). Visitors see them too: the host's game says which pets
// live here and what they're called (game/home-visits.js petsMsg); each
// screen walks them about on its own, so they aren't in the same spot on
// everyone's.
import { Pets } from '../core/pets.js';
import { ITEMS } from '../core/inventory.js';
import { customPetName, cleanPetName } from '../core/pet-names.js';

// The animals to put in the room: [{ kind, name, rom, color, …, mine: item id }].
export function myPets(has, nameOf = customPetName) {
  return Object.keys(ITEMS).filter((id) => ITEMS[id].pet && has(id)).map((id) => {
    const own = nameOf(id);
    return { ...ITEMS[id].pet, ...(own ? { name: own, rom: own } : {}), mine: id };
  });
}

// What visitors are told: [[item id, the name I gave it or 0], …].
export const petsToSend = (pets) => (pets?.list || []).filter((p) => p.mine).map((p) => [p.mine, p.rom === p.name ? p.name : 0]);
// A host's list as it arrived: real pets only, once each, names cleaned.
export function petsFrom(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).slice(0, 20).filter((r) => Array.isArray(r) && ITEMS[r[0]]?.pet && !seen.has(r[0]) && seen.add(r[0])).map(([id, name]) => {
    const own = typeof name === 'string' ? cleanPetName(name) : '';
    return { ...ITEMS[id].pet, ...(own ? { name: own, rom: own } : {}), mine: id };
  });
}

// game: decor.js's game object; built: the home as built. Null with no pets.
// theirs: the host's list, in a home I'm visiting.
export function homePets(game, built, theirs = null) {
  const mine = theirs ? petsFrom(theirs) : myPets((id) => game.inventory.has(id));
  if (!mine.length) return null;
  return new Pets(built.scene, game.interior.room, (x, z, r) => !!game.interior?.collision?.blocked(x, z, r), 'cats', 0, mine);
}
