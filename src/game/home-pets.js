// My pets at home (Yozi 2026-12-01: "left at home" should mean it is there).
// Every pet I own walks about my own home, sits, naps and can be patted,
// like the animals in a pet café (core/pets.js). The one out on a walk with
// me is among them too: a walking pet isn't drawn indoors, so at home it
// simply joins the others. Loaded with import() on coming home
// (game/decor.js). Visitors see them too: the host's game says which pets
// live here and what they're called (game/home-visits.js petsMsg); each
// screen walks them about on its own, so they aren't in the same spot on
// everyone's.
// With a dog house or a cat tower in the room (core/furniture-pets.js), a dog
// now and then goes into its house and a cat up onto its tower (Yozi
// 2026-12-01), rests there a while and comes back out.
import { Pets } from '../core/pets.js';
import { PET_SPOTS } from '../core/furniture-pets.js';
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

// The resting places the room's furniture offers: [{ key, kind, nap, at: [x, y, z],
// door: [x, z], ry }], in the room's own coordinates. items: the home's layout.
export function petSpots(items) {
  const out = [];
  for (const it of items || []) {
    const def = PET_SPOTS[it?.id];
    if (!def) continue;
    const c = Math.cos(it.ry), s = Math.sin(it.ry);
    const at = (lx, lz) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; // (as furnitureSeats does)
    def.spots.forEach((sp, n) => {
      const [x, z] = at(sp.at[0], sp.at[2]);
      out.push({ key: [it.id, it.x, it.z, it.ry, n].join('|'), kind: def.kind, nap: !!sp.nap, at: [x, sp.at[1], z], door: at(...def.door), ry: it.ry });
    });
  }
  return out;
}

const DEN_CHANCE = 0.15; // of each new thing a pet thinks of doing ("now and then")
const ROAM = 0.5; // of the rest: a walk across the room (then the café animal's own mix: walk, sit, nap, play)
const HOP = 0.6; // seconds to hop in or out

// The pets of a home: café animals that also use the room's dog house and cat tower.
export class HomePets extends Pets {
  constructor(scene, room, blocked, extra, items) {
    super(scene, room, blocked, 'cats', 0, extra);
    this.items = items;
  }

  _free(p) {
    const taken = new Set(this.list.map((q) => q.den?.spot.key));
    return petSpots(this.items()).filter((sp) => sp.kind === p.kind && !taken.has(sp.key) && !this.blocked(sp.door[0], sp.door[1], this.radius * 0.85));
  }

  _pick(p, player) {
    const den = p.den;
    if (den?.phase === 'stay') { p.state = den.pose; p.t = 999; return; } // (patted there: it settles again)
    if (den?.phase === 'go') { // at the door?
      if (Math.hypot(den.spot.door[0] - p.root.position.x, den.spot.door[1] - p.root.position.z) < 0.6) {
        den.phase = 'in'; den.t = 0; den.from = [p.root.position.x, 0, p.root.position.z];
        p.state = 'idle'; p.t = 999;
        return;
      }
      p.den = null; // (something was in the way)
    }
    const free = !p.den && Math.random() < DEN_CHANCE ? this._free(p) : [];
    if (free.length) {
      const spot = free[Math.floor(Math.random() * free.length)];
      p.den = { spot, phase: 'go', pose: spot.nap || Math.random() < 0.6 ? 'nap' : 'sit' };
      p.state = 'walk'; p.target = spot.door.slice(); p.t = 12;
      return;
    }
    // At home a pet roams more than a café animal does (Yozi 2026-12-01: "the dog
    // stays in almost one place"): it walks more often, and to a far spot it can
    // reach in a straight line, so furniture in the way doesn't stop it after a step.
    const far = Math.random() < ROAM && this._reach(p);
    if (far) { p.state = 'walk'; p.target = far; p.t = 12; return; }
    super._pick(p, player);
  }

  // A free spot this pet can walk straight to: the farthest of a few tries (null: boxed in).
  _reach(p) {
    const x0 = p.root.position.x, z0 = p.root.position.z, r = this.radius * 0.85;
    let best = null, bd = 1.5; // (nearer than this isn't worth the walk)
    for (let i = 0; i < 10; i++) {
      const [x, z] = this._freeSpot(), d = Math.hypot(x - x0, z - z0);
      if (d <= bd) continue;
      let clear = true;
      for (let k = 0.3; k < d && clear; k += 0.3) clear = !this.blocked(x0 + (x - x0) * k / d, z0 + (z - z0) * k / d, r);
      if (clear) { best = [x, z]; bd = d; }
    }
    return best;
  }

  // For tests and pictures: every pet with a free place hops into it now. Returns how many did.
  toDens() {
    let n = 0;
    for (const p of this.list) {
      const spot = !p.den && this._free(p)[0];
      if (!spot) continue;
      p.den = { spot, phase: 'in', t: 0, from: [p.root.position.x, 0, p.root.position.z], pose: spot.nap ? 'nap' : 'sit' };
      p.state = 'idle'; p.t = 999; n++;
    }
    return n;
  }

  update(dt, player) {
    let live = null;
    for (const p of this.list) {
      const den = p.den;
      if (!den || den.phase === 'go') continue;
      const r = p.root;
      if (den.phase !== 'out' && !(live ||= new Set(petSpots(this.items()).map((sp) => sp.key))).has(den.spot.key)) { // its house was moved or put away
        r.position.y = 0;
        if (this.blocked(r.position.x, r.position.z, this.radius * 0.85)) { const [x, z] = this._freeSpot(); r.position.x = x; r.position.z = z; }
        p.den = null; p.state = 'idle'; p.t = 0.5;
        continue;
      }
      den.t += dt;
      if (den.phase === 'stay') {
        r.rotation.y = den.spot.ry;
        if (den.t >= den.stay && p.state !== 'happy') { den.phase = 'out'; den.t = 0; p.state = 'idle'; p.t = 999; }
        continue;
      }
      // Hopping in (door to spot) or out (spot to door): an arc, through the wall.
      const k = Math.min(1, den.t / HOP), [ax, ay, az] = den.phase === 'in' ? den.from : den.spot.at, [bx, by, bz] = den.phase === 'in' ? den.spot.at : [den.spot.door[0], 0, den.spot.door[1]];
      r.position.set(ax + (bx - ax) * k, ay + (by - ay) * k + Math.sin(k * Math.PI) * 0.18, az + (bz - az) * k);
      r.rotation.y = den.phase === 'in' ? Math.atan2(bx - ax, bz - az) : den.spot.ry;
      if (k < 1) continue;
      if (den.phase === 'in') { den.phase = 'stay'; den.t = 0; den.stay = 10 + Math.random() * 14; p.state = den.pose; p.t = 999; }
      else { p.den = null; p.state = 'idle'; p.t = 0.6; }
    }
    super.update(dt, player);
  }
}

// game: decor.js's game object; built: the home as built. Null with no pets.
// theirs: the host's list, in a home I'm visiting. items(): the home's layout now.
export function homePets(game, built, theirs = null, items = () => []) {
  const mine = theirs ? petsFrom(theirs) : myPets((id) => game.inventory.has(id));
  if (!mine.length) return null;
  return new HomePets(built.scene, game.interior.room, (x, z, r) => !!game.interior?.collision?.blocked(x, z, r), mine, items);
}
