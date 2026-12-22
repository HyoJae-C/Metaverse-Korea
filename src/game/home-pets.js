// My pets at home (Yozi 2026-12-01: "left at home" should mean it is there).
// Every pet I own walks about my own home, sits, naps and can be patted,
// like the animals in a pet café (core/pets.js). The one out on a walk with
// me is among them too: a walking pet isn't drawn indoors, so at home it
// simply joins the others. Loaded with import() on coming home
// (game/decor.js). Visitors see them too: the host's game says which pets
// live here and what they're called (game/home-visits.js petsMsg), and once
// a second where each one is and what it is doing (petStateMsg), so a
// visitor sees the same dog asleep in the same place (Yozi 2026-12-01:
// "friends should see it too"). Only the host's game decides what they do.
// With a dog house or a cat tower in the room (core/furniture-pets.js), a dog
// now and then goes into its house and a cat up onto its tower (Yozi
// 2026-12-01), rests there a while and comes back out.
import { Pets, turn } from '../core/pets.js';
import { speechBubble } from '../core/parrot.js';
import { PET_SPOTS } from '../core/furniture-pets.js';
import { isTrick } from '../core/pet-bond.js';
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

// What a pet is doing, as visitors are told: one letter each.
const CODE = { idle: 'i', walk: 'w', sit: 's', nap: 'n', play: 'p', happy: 'h', flap: 'f' };
const STATE = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
const r2 = (v) => Math.round(v * 100) / 100;
// A host's pet states as they arrived: [[item id, x, z, y, ry, what, target x, target z], …], real numbers only.
export function petStatesFrom(list) {
  return (Array.isArray(list) ? list : []).slice(0, 20).filter((r) => Array.isArray(r) && r.length === 8 && typeof r[0] === 'string' && r[0].length < 40
    && [r[1], r[2], r[3], r[4], r[6], r[7]].every((v) => Number.isFinite(v) && Math.abs(v) < 200) && r[3] >= 0 && r[3] < 5 && STATE[r[5]]);
}
const SNAP = 2.5; // m: farther off than this, a visitor's copy jumps to where the host's is

const DEN_CHANCE = 0.15; // of each new thing a pet thinks of doing ("now and then")
const BIRD_PERCH_CHANCE = 0.75; // a parrot is mostly on its perch or in its cage, and flies down for a walk now and then
const ROAM = 0.5; // of the rest: a walk across the room (then the café animal's own mix: walk, sit, nap, play)
const HOP = 0.6;
const TRICK_SECONDS = { sit: 3, paw: 3.5, spin: 2, stand: 3.2, come: 5, roll: 2.4, jump: 2.2, shoulder: 9, dance: 4.5, hello: 3, name: 3.2, bow: 4.6, wave: 3.6 }; // seconds to hop in or out

// The pets of a home: café animals that also use the room's dog house and cat tower.
export class HomePets extends Pets {
  constructor(scene, room, blocked, extra, items) {
    super(scene, room, blocked, 'cats', 0, extra);
    this.items = items;
  }

  // Where each pet is and what it is doing, for visitors (once a second).
  snapshot() {
    return this.list.filter((p) => p.mine).map((p) => {
      const r = p.root, t = p.state === 'walk' && p.target ? p.target : [r.position.x, r.position.z];
      return [p.mine, r2(r.position.x), r2(r.position.z), r2(r.position.y), r2(r.rotation.y), CODE[p.state] || 'i', r2(t[0]), r2(t[1])];
    });
  }
  // In a home I'm visiting: the host's game says where they are (petStatesFrom).
  // From the first of these on, the animals here only follow.
  follow(list) {
    this.puppet = true;
    for (const [id, x, z, y, ry, code, tx, tz] of petStatesFrom(list)) {
      const p = this.list.find((q) => q.mine === id);
      if (!p) continue;
      const r = p.root, first = !p.net;
      p.net = { x, z, y, ry, state: STATE[code], tx, tz };
      p.den = null;
      if (p.trick) continue; // (a trick plays out on its own: 'hv:trk')
      if (first || Math.hypot(x - r.position.x, z - r.position.z) > SNAP) { r.position.set(x, y, z); r.rotation.y = ry; }
    }
  }
  // A visitor's copy does what the host's does: walks where it walks, rests where it rests.
  _follow(p, dt) {
    const n = p.net, r = p.root;
    p.t = 999;
    if (p.trick) return;
    p.state = n.state; p.face = n.ry;
    const k = Math.min(1, dt * 4);
    r.position.y += (n.y - r.position.y) * k;
    if (n.state === 'walk') { p.target = [n.tx, n.tz]; return; } // (core/pets.js walks it there, at the same speed)
    p.target = null;
    r.position.x += (n.x - r.position.x) * k; r.position.z += (n.z - r.position.z) * k;
    if (n.state !== 'play') turn(r, n.ry, dt);
  }

  _free(p) {
    const taken = new Set(this.list.map((q) => q.den?.spot.key));
    return petSpots(this.items()).filter((sp) => sp.kind === p.kind && !taken.has(sp.key) && !this.blocked(sp.door[0], sp.door[1], this.radius * 0.85));
  }

  _pick(p, player) {
    if (this.puppet && p.net) { p.state = p.net.state === 'walk' ? 'idle' : p.net.state; p.t = 999; return; } // (the host's game picks)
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
    const free = !p.den && Math.random() < (p.kind === 'bird' ? BIRD_PERCH_CHANCE : DEN_CHANCE) ? this._free(p) : [];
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

  // A few words over a pet for `sec` seconds (a parrot's greeting, a dog's welcome). Text only.
  say(p, text, sec = 3) {
    p.says?.sprite.userData.dispose();
    p.says = null;
    if (!text || typeof document === 'undefined') return;
    const sprite = speechBubble(String(text).slice(0, 40));
    sprite.position.y = p.kind === 'bird' ? 0.6 : 0.95;
    p.root.add(sprite);
    p.says = { sprite, t: sec };
  }
  // Its owner just came home (to: where they stand): it turns to them, pleased, and says its words.
  // A dog stands and bows like a gentleman and a cat waves a paw (Yozi 2026-12-03); anything else hops about, pleased.
  welcome(p, text, to, ry = null) {
    if (p.trick) return;
    if (!p.den && to) p.face = p.root.rotation.y = Math.atan2(to.x - p.root.position.x, to.z - p.root.position.z);
    const hi = !p.den && (p.kind === 'dog' ? 'bow' : p.kind === 'cat' ? 'wave' : '');
    if (hi) { // (it first trots over to its owner, then greets them with its words: so it is seen, not missed while the room fades in)
      p.trick = { name: hi, t: 0, who: () => to || null, len: TRICK_SECONDS[hi], from: [p.root.position.x, p.root.position.z], y0: 0, come: to ? -0.6 : null, says: text,
        spot: to && ry != null ? this._greetSpot(p, to, ry) : null };
      p.state = 'idle'; p.t = 999; p.target = null;
      if (!to) this.say(p, text, TRICK_SECONDS[hi] + 1);
      return;
    }
    if (!p.den) { p.state = 'happy'; p.t = 2.5; p.target = null; }
    this.say(p, text, 4.5);
  }

  // Where a pet greets its owner: in front of them and a little to one side (the dog left, the cat right), where
  // the camera behind them sees it; nearer, or the other side, if furniture is there. Null: none free.
  _greetSpot(p, to, ry) {
    const side = p.kind === 'dog' ? -1 : 1;
    for (const [f, sd] of [[1.6, 0.95], [1.2, 0.8], [1.6, -0.95], [1.2, -0.8], [0.9, 1.1], [0.9, -1.1]]) {
      const x = to.x + Math.sin(ry) * f + Math.cos(ry) * sd * side, z = to.z + Math.cos(ry) * f - Math.sin(ry) * sd * side;
      if (!this.blocked(x, z, this.radius * 0.85) && !this.list.some((q) => q !== p && q.trick?.spot && Math.hypot(q.trick.spot[0] - x, q.trick.spot[1] - z) < 0.6)) return [x, z];
    }
    return null;
  }

  // A trick its owner asked for (core/pet-bond.js TRICKS). who(): where the
  // owner stands now ({ x, y, z }), for the tricks that go to them. False if
  // this animal can't (in its house, mid-trick, not its kind of trick).
  // says: what a parrot says with it (a greeting or a player's name), shown over it.
  trick(p, name, who, says = '') {
    const bird = p?.kind === 'bird';
    if (!p || p.trick || !isTrick(p.kind, name) || (p.den && !(bird && p.den.phase === 'stay'))) return false; // (a parrot does them on its perch too)
    p.trick = { name, t: 0, who, len: TRICK_SECONDS[name], from: [p.root.position.x, p.root.position.z], y0: bird ? p.root.position.y : 0 };
    p.state = 'idle'; p.t = 999; p.target = null;
    if (bird && says) this.say(p, says, p.trick.len);
    return true;
  }

  _trick(p, dt) {
    const k = p.trick, r = p.root, o = k.who?.() || null;
    k.t += dt;
    const u = Math.min(1, k.t / k.len), wave = Math.sin(k.t * 9);
    const face = () => { if (o) turn(r, Math.atan2(o.x - r.position.x, o.z - r.position.z), dt * 2); };
    const [fl, fr] = p.legs; // (the front pair)
    if (k.come != null) { // a greeting: a moment's wait, then over to its owner, stopping a little way off
      k.come += dt; k.t = 0;
      if (k.come < 0) return;
      const [gx, gz, stop] = k.spot && !this.blocked(k.spot[0], k.spot[1], this.radius * 0.85) ? [k.spot[0], k.spot[1], 0.1] : o ? [o.x, o.z, 1.1] : [r.position.x, r.position.z, 1];
      const d = Math.hypot(gx - r.position.x, gz - r.position.z);
      if (d > stop && k.come < 3.5) {
        const step = Math.min(d - stop, 1.8 * dt), nx = r.position.x + (gx - r.position.x) / d * step, nz = r.position.z + (gz - r.position.z) / d * step;
        turn(r, Math.atan2(gx - r.position.x, gz - r.position.z), dt * 2);
        if (!this.blocked(nx, nz, this.radius * 0.85)) { r.position.x = nx; r.position.z = nz; } else k.come = 3.5; // (something in the way: greet from here)
        p.legs.forEach((l, i) => { l.rotation.x = (i % 2 ? 1 : -1) * Math.sin(k.come * 14) * 0.5; });
        p.tail.rotation.y = Math.sin(k.come * 12) * 0.8;
        return;
      }
      k.come = null; k.from = [r.position.x, r.position.z];
      this.say(p, k.says, k.len + 1);
    }
    let y = 0;
    if (p.kind === 'bird') { // a parrot's: on the floor or up on its perch, where it stands
      const [wl, wr] = p.wings, on = Math.sin(Math.min(1, u * 5, (1 - u) * 5) * Math.PI / 2); // (eases in and out)
      if (!p.den) face();
      if (k.name === 'dance') { // bobs and sways to a beat, wings half out, head going the other way
        const beat = k.t * 7;
        y = Math.abs(Math.sin(beat)) * 0.035 * on; p.body.rotation.z = Math.sin(beat) * 0.3 * on; p.head.rotation.z = -Math.sin(beat) * 0.35 * on;
        p.head.rotation.x = Math.sin(beat * 2) * 0.2 * on; p.tail.rotation.y = Math.sin(beat) * 0.6 * on;
        wl.rotation.z = -(0.35 + Math.max(0, Math.sin(beat)) * 0.5) * on; wr.rotation.z = (0.35 + Math.max(0, -Math.sin(beat)) * 0.5) * on;
      } else if (k.name === 'hello') { // one wing up, waving; head tipped to the side
        wr.rotation.z = (0.9 + wave * 0.3) * on; wl.rotation.z = 0; p.head.rotation.z = 0.3 * on; p.body.rotation.z = -0.08 * on;
      } else { // 'name': stretches up and calls, head bobbing with each word
        p.head.rotation.x = (-0.3 + Math.max(0, wave) * 0.25) * on; y = Math.max(0, wave) * 0.012 * on;
        wl.rotation.z = -0.25 * on; wr.rotation.z = 0.25 * on;
      }
    } else
    if (k.name === 'sit' || k.name === 'paw') { // down on its haunches, looking at its owner
      face();
      p.body.rotation.x = -0.42; p.body.position.y = -0.05; p.head.rotation.x = -0.25; p.tail.rotation.y = wave * 0.7;
      if (k.name === 'paw') fr.rotation.x = -1.25 - Math.max(0, wave) * 0.25; // one paw held out, bobbing
    } else if (k.name === 'bow') { // greets its owner at the door like a gentleman: up on its hind legs, a paw on its chest, a deep bow
      face();
      const up = Math.sin(Math.min(1, u * 6, (1 - u) * 7) * Math.PI / 2); // (stands up, and back down at the end)
      const dip = u > 0.35 && u < 0.72 ? Math.sin((u - 0.35) / 0.37 * Math.PI) : 0; // (a moment upright with its paw on its chest, the bow, then upright again)
      p.body.rotation.x = (-1.1 + dip * 0.35) * up; p.body.position.y = 0.17 * up;
      p.head.rotation.x = -0.15 * up + dip * 0.45; fl.rotation.x = -0.35 * up; fr.rotation.x = -1.55 * up; // (the right paw across its chest)
      p.tail.rotation.y = wave * 0.4;
    } else if (k.name === 'wave') { // greets its owner at the door: sits and waves one front paw
      face();
      const up = Math.sin(Math.min(1, u * 5, (1 - u) * 5) * Math.PI / 2);
      p.body.rotation.x = -0.7 * up; p.body.position.y = 0.06 * up; p.head.rotation.z = Math.sin(k.t * 6) * 0.15 * up; p.head.rotation.x = -0.15 * up;
      fr.rotation.x = -2.2 * up; fr.rotation.z = Math.sin(k.t * 9) * 0.6 * up; fl.rotation.x = -0.3 * up; p.tail.rotation.y = wave * 0.3; // (sitting up tall, the paw high)
    } else if (k.name === 'spin') { // twice round on the spot, with a little hop
      r.rotation.y += dt * (Math.PI * 4 / k.len);
      y = Math.abs(Math.sin(k.t * 7)) * 0.1; p.tail.rotation.y = wave * 0.9;
    } else if (k.name === 'stand') { // up on its hind legs, front paws paddling
      face();
      const up = Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (u > 0.85 ? (1 - u) / 0.15 : 1);
      p.body.rotation.x = -1.05 * up; p.body.position.y = 0.16 * up;
      fl.rotation.x = -0.6 + wave * 0.4; fr.rotation.x = -0.6 - wave * 0.4;
    } else if (k.name === 'come') { // trots over to its owner and rubs against them
      const to = o ? [o.x + 0.45, o.z + 0.2] : k.from, d = Math.hypot(to[0] - r.position.x, to[1] - r.position.z);
      if (d > 0.3 && u < 0.7) {
        const step = Math.min(d, 1.6 * dt), nx = r.position.x + (to[0] - r.position.x) / d * step, nz = r.position.z + (to[1] - r.position.z) / d * step;
        turn(r, Math.atan2(to[0] - r.position.x, to[1] - r.position.z), dt * 2);
        if (!this.blocked(nx, nz, this.radius * 0.85)) { r.position.x = nx; r.position.z = nz; }
        p.legs.forEach((l, i) => { l.rotation.x = (i % 2 ? 1 : -1) * Math.sin(k.t * 14) * 0.5; });
      } else { p.body.rotation.z = wave * 0.18; p.head.rotation.x = -0.2; p.tail.rotation.y = wave * 0.5; } // the rub
    } else if (k.name === 'roll') { // over onto its back and round, twice
      // Turned about the middle of its tummy, not its feet (the body group's origin), and lifted a
      // little when upside down so its head and ears clear the floor.
      const a = u * Math.PI * 4, s = p.body.scale.y, h = 0.26 * s, mid = (0.26 + 0.08 * Math.abs(Math.sin(a)) + 0.16 * Math.max(0, -Math.cos(a))) * s;
      p.body.rotation.z = a; p.body.position.x = h * Math.sin(a); p.body.position.y = mid - h * Math.cos(a);
    } else if (k.name === 'jump') { // two high leaps, paws up to catch
      face();
      const hop = Math.abs(Math.sin(u * Math.PI * 2));
      y = hop * 0.7; p.body.rotation.x = -0.5 * hop; fl.rotation.x = fr.rotation.x = -1.2 * hop;
    } else if (k.name === 'shoulder') { // leaps up, rides on its owner's shoulder, hops back down
      const at = o ? [o.x + 0.22 * Math.cos(o.ry || 0), (o.y || 0) + 0.98, o.z - 0.22 * Math.sin(o.ry || 0)] : [k.from[0], 0, k.from[1]];
      const a = Math.min(1, k.t / 0.6), b = Math.max(0, (k.t - (k.len - 0.6)) / 0.6), m = b > 0 ? 1 - b : a; // 0 on the floor … 1 on the shoulder
      r.position.x = k.from[0] + (at[0] - k.from[0]) * m; r.position.z = k.from[1] + (at[2] - k.from[1]) * m;
      y = at[1] * m + Math.sin(m * Math.PI) * 0.25;
      if (o && m === 1) r.rotation.y = o.ry || 0;
      p.body.rotation.x = m === 1 ? -0.25 : 0; p.tail.rotation.y = wave * 0.4;
    }
    r.position.y = k.y0 + y;
    if (u < 1) return;
    r.position.y = k.y0; p.body.rotation.x = 0; p.body.rotation.z = 0; p.body.position.x = 0;
    if (k.name === 'roll') p.body.position.y = 0; p.head.rotation.z = 0; fr.rotation.z = 0;
    if (k.name === 'shoulder') { r.position.x = k.from[0]; r.position.z = k.from[1]; }
    p.trick = null; p.state = 'happy'; p.t = 1.2; p.face = r.rotation.y; // (pleased with itself)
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
    if (this.puppet) for (const p of this.list) if (p.net) this._follow(p, dt);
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
        if (den.t >= den.stay && p.state !== 'happy' && !p.trick) { den.phase = 'out'; den.t = 0; p.state = 'idle'; p.t = 999; }
        continue;
      }
      // Hopping in (door to spot) or out (spot to door): an arc, through the wall.
      const k = Math.min(1, den.t / HOP), [ax, ay, az] = den.phase === 'in' ? den.from : den.spot.at, [bx, by, bz] = den.phase === 'in' ? den.spot.at : [den.spot.door[0], 0, den.spot.door[1]];
      r.position.set(ax + (bx - ax) * k, ay + (by - ay) * k + Math.sin(k * Math.PI) * 0.18, az + (bz - az) * k);
      r.rotation.y = den.phase === 'in' ? Math.atan2(bx - ax, bz - az) : den.spot.ry;
      if (k < 1) continue;
      if (den.phase === 'in') { den.phase = 'stay'; den.t = 0; den.stay = p.kind === 'bird' ? 40 + Math.random() * 50 : 10 + Math.random() * 14; p.state = den.pose; p.t = 999; }
      else { p.den = null; p.state = 'idle'; p.t = 0.6; }
    }
    super.update(dt, player);
    for (const p of this.list) if (p.says && (p.says.t -= dt) <= 0) this.say(p, '');
    for (const p of this.list) if (p.trick) this._trick(p, dt); // (after the everyday pose, so the trick's pose wins)
  }
}

// game: decor.js's game object; built: the home as built. Null with no pets.
// theirs: the host's list, in a home I'm visiting. items(): the home's layout now.
export function homePets(game, built, theirs = null, items = () => []) {
  const mine = theirs ? petsFrom(theirs) : myPets((id) => game.inventory.has(id));
  if (!mine.length) return null;
  return new HomePets(built.scene, game.interior.room, (x, z, r) => !!game.interior?.collision?.blocked(x, z, r), mine, items);
}
