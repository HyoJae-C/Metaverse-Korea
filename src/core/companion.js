// A pet that walks with you (adopted at the pet shop, or by code). It trots
// behind you, sits when you stop, hides while you ride, and now and then
// poops on the street. Poop must be cleaned up within CLEAN_SECONDS or a
// fine notice arrives and FINE coins are taken, so the streets stay clean.
// Other players see it too (sent as `pt` in our state); poop stays local.
import * as THREE from 'three';
import { makeAnimal, swingEars, turn } from './pets.js';
import { matCache } from './three-kit.js';
import { makePetRudolph, makeReins, petHarness } from './xmas-wear.js';
import { streetSize, personK } from './street-size.js';

export const CLEAN_SECONDS = 45;
// Like the real fine in Korea for not picking up after a dog (₩50,000).
export const FINE = 50000;
// Seconds of play with the pet out between poops (random in this range):
// 45–75 real minutes, so about 3 times (2–4) per 3-hour game day. It used to
// be every 150–260 m walked (~30 s of walking), far too often. The clock is
// not saved, so nothing piles up while offline: each visit starts a fresh one.
export const POOP_EVERY = [45 * 60, 75 * 60];
export const nextPoopAt = (rand = Math.random) => POOP_EVERY[0] + rand() * (POOP_EVERY[1] - POOP_EVERY[0]);

// Poop timers, without any 3D (unit-tested). Each poop: { id, left }.
export class PoopTimers {
  constructor() { this.list = []; this.seq = 0; }
  add() { const p = { id: ++this.seq, left: CLEAN_SECONDS }; this.list.push(p); return p; }
  clean(id) { const i = this.list.findIndex((p) => p.id === id); if (i >= 0) this.list.splice(i, 1); return i >= 0; }
  // Advance time; returns the poops whose time ran out (removed).
  step(dt) {
    for (const p of this.list) p.left -= dt;
    const late = this.list.filter((p) => p.left <= 0);
    this.list = this.list.filter((p) => p.left > 0);
    return late;
  }
}

const mat = matCache();
// A cartoon poop swirl.
export function makePoop() {
  const g = new THREE.Group();
  [[0.11, 0.05], [0.08, 0.1], [0.05, 0.145]].forEach(([r, y]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat('#6b4423'));
    m.position.y = y;
    m.scale.y = 0.7;
    g.add(m);
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 8), mat('#6b4423'));
  tip.position.y = 0.19;
  g.add(tip);
  return g;
}

// Push (x, z) out of any keep-out box ({ x, z, hx, hz }: a centre and half
// sizes), to the nearest side. Returns [x, z].
export function keepOut(x, z, fences) {
  for (const f of fences || []) {
    const dx = x - f.x, dz = z - f.z;
    if (Math.abs(dx) >= f.hx || Math.abs(dz) >= f.hz) continue;
    const ox = f.hx - Math.abs(dx), oz = f.hz - Math.abs(dz);
    if (ox < oz) x = f.x + (dx < 0 ? -f.hx : f.hx);
    else z = f.z + (dz < 0 ? -f.hz : f.hz);
  }
  return [x, z];
}

const BEHIND = 1.1, BESIDE = 0.5; // m behind and beside its owner, at the indoor size
const PERCH_ON = [0, 1.02]; // m to the right of the owner's middle and up: on top of a chibi's big head (Yozi 2026-12-02: on the shoulder the head hid it)

export class Companion {
  // def: { kind, name, rom, color, accent, scale } (see ITEMS in inventory.js)
  constructor(id, def) {
    this.id = id;
    this.def = def;
    const a = makeAnimal(def.kind, def.color, def.accent, def.scale || 1, def);
    Object.assign(this, a);
    streetSize(this.root); // (out on the street it shrinks with its owner)
    this.phase = Math.random() * 6;
    this.squat = 0; // seconds left of a poop pose
    this.since = 0; // seconds with the pet out since the last poop
    this.poopAt = nextPoopAt();
    this.fences = null; // keep-out boxes in this room (the bumper car rink): see keepOut
  }

  // Put the pet next to the owner at once (on adopting, entering a room…).
  place(x, z, ry, y = 0) {
    const k = personK(this.root), b = BEHIND * k, s = BESIDE * k;
    this.root.position.set(x - Math.sin(ry) * b + Math.cos(ry) * s, y, z - Math.cos(ry) * b - Math.sin(ry) * s);
    this.root.rotation.y = ry;
  }

  // Pulling its owner's Christmas sleigh (core/bike-garage.js BODY_SKINS):
  // out in front of the sleigh on reins, in a Rudolph costume (antlers and a
  // red nose) put on by itself, galloping while the sleigh moves. A parrot
  // flies at the front instead.
  pull(dt, owner) {
    const r = this.root.position;
    const bird = this.def.kind === 'bird';
    const len = (this.def.scale || 1) * 0.3; // (the pet's body, nose to tail, about)
    const k = personK(this.root), ahead = (1.15 + len) * k;
    const tx = owner.x + Math.sin(owner.ry) * ahead, tz = owner.z + Math.cos(owner.ry) * ahead;
    const moved = Math.hypot(tx - r.x, tz - r.z);
    this.speed = (this.speed || 0) + ((dt > 0 ? moved / dt : 0) - (this.speed || 0)) * Math.min(1, dt * 6);
    r.set(tx, (owner.y || 0) + (bird ? (0.75 + Math.sin(this.phase * 6) * 0.04) * k : 0), tz);
    this.root.rotation.y = owner.ry;
    if (!this.rudolph) { this.rudolph = makePetRudolph(this.head); this.head.add(this.rudolph); }
    if (!this.reins) { this.reins = makeReins(ahead - 0.62, 0.62 - (bird ? 0.75 : 0), petHarness(this.body, this.def.kind)); this.root.add(this.reins); }
    this.rudolph.visible = this.reins.visible = true;
    const run = this.speed > 0.5;
    const step = run ? Math.sin(this.phase * 18) * 0.7 : 0;
    this.legs?.forEach((l, i) => { l.rotation.x = i % 2 === (i < 2 ? 0 : 1) ? step : -step; });
    if (this.wings) for (const [i, w] of this.wings.entries()) w.rotation.z = (i ? -1 : 1) * Math.sin(this.phase * 20) * 0.6;
    this.body.position.y = run && !bird ? Math.abs(Math.sin(this.phase * 9)) * 0.05 : 0;
    this.body.rotation.x = run ? 0.08 : 0;
    this.tail.rotation.y = Math.sin(this.phase * (run ? 14 : 4)) * 0.5;
    swingEars(this.ears, this.phase * 8, run ? 0.25 : 0);
  }
  // Out of the costume (off the sleigh).
  unharness() {
    if (this.rudolph && !this.def.rudolph) this.rudolph.visible = false; // (Santa's reindeer keeps its own)
    if (this.reins) this.reins.visible = false;
  }

  // owner: { x, z, ry, y }; riding: hide and wait ('sleigh': pull it, see
  // pull). Returns true when it poops.
  // y is the owner's height (down by a stream, on the stairs, up a hill), so
  // the pet walks on the same ground and not in the air above it.
  update(dt, owner, riding, canPoop) {
    this.phase += dt;
    if (this.playing) return false; // fetching a frisbee (game/frisbee.js moves it)
    if (riding === 'sleigh') { this.root.visible = true; this.pull(dt, owner); return false; }
    this.unharness();
    this.root.visible = !riding;
    if (riding) { this.place(owner.x, owner.z, owner.ry, owner.y || 0); return false; }
    const r = this.root.position, k = personK(this.root);
    if (this.def.kind === 'bird') { // a parrot rides on top of its owner's head (Yozi 2026-12-02)
      const c = Math.cos(owner.ry), s = Math.sin(owner.ry);
      r.set(owner.x + PERCH_ON[0] * k * c, (owner.y || 0) + (PERCH_ON[1] + Math.abs(Math.sin(this.phase * 2)) * 0.008) * k, owner.z - PERCH_ON[0] * k * s);
      turn(this.root, owner.ry + Math.sin(this.phase * 0.7) * 0.5, dt); // (it looks about)
      this.head.rotation.x = Math.sin(this.phase * 1.3) * 0.1;
      return false; // (and never makes a mess on the street)
    }
    this.since += dt;
    // Aim for a spot behind and a little to the side of the owner.
    // (owner in a bumper car: wait by the rail nearest them, not on the floor)
    const [tx, tz] = keepOut(owner.x - (Math.sin(owner.ry) * BEHIND - Math.cos(owner.ry) * BESIDE) * k, owner.z - (Math.cos(owner.ry) * BEHIND + Math.sin(owner.ry) * BESIDE) * k, this.fences);
    const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz);
    let moving = false;
    if (d > 12) this.place(owner.x, owner.z, owner.ry, owner.y || 0); // left behind: catch up
    else if (this.squat > 0) this.squat -= dt;
    else if (d > 0.35 * k) {
      const sp = Math.min(d, Math.max(1.6 * k, d * 2.2) * dt); // trot faster when further behind
      r.x += (dx / d) * sp;
      r.z += (dz / d) * sp;
      turn(this.root, Math.atan2(dx, dz), dt);
      moving = true;
    } else turn(this.root, owner.ry, dt);
    if (this.fences) [r.x, r.z] = keepOut(r.x, r.z, this.fences);
    r.y += ((owner.y || 0) - r.y) * Math.min(1, dt * 8); // follow the owner up and down the stairs
    // Pose: trotting legs, wagging tail, sit when still, squat to poop.
    const step = moving ? Math.sin(this.phase * 16) * 0.5 : 0;
    this.legs.forEach((l, i) => { l.rotation.x = i % 2 === (i < 2 ? 0 : 1) ? step : -step; });
    const low = this.squat > 0 ? 0.08 : moving ? 0 : 0.04;
    this.body.position.y += (-low - this.body.position.y) * Math.min(1, dt * 10);
    this.body.rotation.x = this.squat > 0 ? -0.35 : moving ? 0 : -0.2;
    this.tail.rotation.y = Math.sin(this.phase * (moving ? 12 : 4)) * 0.5;
    swingEars(this.ears, this.phase * 8, moving ? 0.22 : 0);
    if (canPoop && moving && this.since >= this.poopAt) {
      this.since = 0;
      this.poopAt = nextPoopAt();
      this.squat = 1.6;
      return true;
    }
    return false;
  }

  // Run towards (x, z) at `speed` m/s (playing fetch). Returns the distance
  // still to go. hop: how high the body is lifted (a leap for the frisbee).
  run(dt, x, z, speed, hop = 0) {
    this.phase += dt;
    const r = this.root.position, dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
    const moving = d > 0.05;
    if (moving) {
      const sp = Math.min(d, speed * dt);
      r.x += (dx / d) * sp;
      r.z += (dz / d) * sp;
      turn(this.root, Math.atan2(dx, dz), dt * 2);
    }
    const step = moving ? Math.sin(this.phase * 22) * 0.6 : 0;
    this.legs.forEach((l, i) => { l.rotation.x = i % 2 === (i < 2 ? 0 : 1) ? step : -step; });
    this.body.position.y += (hop - this.body.position.y) * Math.min(1, dt * 14);
    this.body.rotation.x = hop > 0.05 ? -0.5 : moving ? 0 : -0.2;
    this.tail.rotation.y = Math.sin(this.phase * 16) * 0.6;
    return Math.max(0, d - (moving ? Math.min(d, speed * dt) : 0));
  }

  // Face (x, z) and sit, wagging (waiting for the frisbee, or watching it).
  watch(dt, x, z, wag = 6) {
    this.phase += dt;
    const r = this.root.position;
    turn(this.root, Math.atan2(x - r.x, z - r.z), dt);
    this.legs.forEach((l) => { l.rotation.x = 0; });
    this.body.position.y += (-0.04 - this.body.position.y) * Math.min(1, dt * 10);
    this.body.rotation.x = -0.2;
    this.tail.rotation.y = Math.sin(this.phase * wag) * 0.5;
  }

  dispose() { this.root.removeFromParent(); }
}
