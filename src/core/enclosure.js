// Walled places you enter (Gyeongbokgung): from outside you see the wall and
// the gates; what stands inside is only drawn while you are in. That keeps
// the open city light: the palace halls are not drawn from the street, and
// hanok inside an enclosure are not even built until you first walk in.
//
//   const e = new Enclosure({ box: [x0, z0, x1, z1], onFirstEnter: () => [...objects] });
//   e.collect([landmarks, scene], skip);   // objects that sit wholly inside
//   e.update(player.position);             // each frame: 'enter' | 'leave' | null
import * as THREE from 'three';
import { inPoly } from './geom.js';

// An object is drawn unless an enclosure hides it (you are outside its wall)
// or it is past the fog (FarCull below).
const show = (o) => { o.visible = !o.userData.encHidden && !o.userData.farHidden; };

// Puts a mesh's triangles wholly under `top` (in the world) last, and returns
// how many corners come before them; null when it isn't worth it.
const FEW = 200;
export function lowLast(geometry, matrixWorld, top, keep = () => false) {
  const { position } = geometry.attributes, n = (geometry.index?.count ?? position.count) / 3;
  if (n < FEW) return null;
  const at = (i) => (geometry.index ? geometry.index.getX(i) : i), v = new THREE.Vector3(), seen = [], low = [];
  for (let t = 0; t < n; t++) {
    const c = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)];
    const hid = c.every((i) => { v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld); return v.y < top && !keep(v.x, v.z); });
    (hid ? low : seen).push(...c);
  }
  if (low.length < FEW * 3) return null;
  const shown = seen.length;
  geometry.setIndex(seen.concat(low));
  return shown;
}

export class Enclosure {
  // poly: the wall's own line ([[x, z], ...]) when the place is not a
  // rectangle (Changdeokgung): inside means inside the box and the line.
  constructor({ id, box, poly = null, inset = 1, onFirstEnter = null }) {
    this.id = id;
    const [ax, az, bx, bz] = box;
    this.box = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
    this.poly = poly;
    this.inset = inset;
    this.onFirstEnter = onFirstEnter;
    this.objects = new Set();
    this.tucked = []; // meshes drawn in part from outside (tuck)
    this.inside = null; // unknown until the first update
    this.loaded = false;
  }
  // m: a margin in from the box's edge (under 0: out from it, and then the
  // wall's line is not asked: a landmark may stand on it, like a gate).
  contains(x, z, m = 0) {
    const b = this.box;
    if (!(x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m)) return false;
    return !this.poly || m < 0 || inPoly(x, z, this.poly);
  }
  adopt(list) {
    for (const o of list) if (o) { this.objects.add(o); o.userData.encHidden = !this.inside; show(o); }
  }
  // Children of the roots whose bounds lie wholly inside the wall (minus the
  // inset, so the wall and the gates on its line stay).
  collect(roots, skip = new Set()) {
    const found = [];
    for (const r of roots) for (const o of r.children) {
      if (skip.has(o) || this.objects.has(o) || !o.visible) continue;
      const bb = this.boundsInside(o);
      if (!bb || bb.isEmpty()) continue;
      if (this.contains(bb.min.x, bb.min.z, this.inset) && this.contains(bb.max.x, bb.max.z, this.inset) && (!this.poly || (this.contains(bb.min.x, bb.max.z) && this.contains(bb.max.x, bb.min.z)))) found.push(o);
    }
    this.adopt(found);
    return found.length;
  }
  // An object's bounds, or null as soon as a part of it is out of the box:
  // nearly everything in Seoul is, and measuring all of it took a second.
  boundsInside(o) {
    const { x0, x1, z0, z1 } = this.box, all = new THREE.Box3(), one = new THREE.Box3(), at = new THREE.Vector3();
    o.updateWorldMatrix(true, true);
    const walk = (c) => {
      if (c.isSkinnedMesh) { // (a person is measured bone by bone: only one who stands near)
        at.setFromMatrixPosition(c.matrixWorld);
        if (at.x < x0 - 20 || at.x > x1 + 20 || at.z < z0 - 20 || at.z > z1 + 20) return false;
      }
      if (c.geometry) {
        if (c.boundingBox !== undefined) { if (!c.boundingBox) c.computeBoundingBox(); one.copy(c.boundingBox); } else { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); one.copy(c.geometry.boundingBox); }
        one.applyMatrix4(c.matrixWorld);
        all.union(one);
        if (all.min.x < x0 || all.max.x > x1 || all.min.z < z0 || all.max.z > z1) return false;
      }
      return c.children.every(walk);
    };
    return walk(o) ? all : null;
  }
  // What stands across the inset is not hidden (Gyeongbokgung's halls and
  // corridors are one mesh a colour, and a few reach its wall). Its parts under
  // the wall's top can't be seen from the street all the same: they go last in
  // each mesh, and are left out while you and the camera are out there and low.
  // top: a little under the wall's top; keep(x, z): seen through an open gate.
  tuck(roots, top, keep) {
    this.top = top;
    for (const r of roots) r.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material)) return;
      o.updateWorldMatrix(true, false);
      const shown = lowLast(o.geometry, o.matrixWorld, top, keep);
      if (shown !== null) this.tucked.push({ geometry: o.geometry, shown });
    });
    this.low = null;
  }
  // cameraY: how high the camera is (over the wall you see down into the yards).
  update(p, cameraY = Infinity) {
    const now = this.contains(p.x, p.z);
    if (this.tucked.length) {
      const low = !now && cameraY < this.top;
      if (low !== this.low) { this.low = low; for (const t of this.tucked) t.geometry.setDrawRange(0, low ? t.shown : Infinity); }
    }
    if (now === this.inside) return null;
    const first = this.inside !== null;
    this.inside = now;
    if (now && !this.loaded) {
      this.loaded = true;
      if (this.onFirstEnter) this.adopt(this.onFirstEnter() || []);
    }
    for (const o of this.objects) { o.userData.encHidden = !now; show(o); }
    return first ? (now ? 'enter' : 'leave') : null;
  }
}

// Past the fog nothing can be seen, yet it would still be drawn: shops,
// landmarks and lanterns further away than the fog's far edge are skipped.
// far(): the distance (the fog's far edge, which the weather changes).
// A low thing made of very many triangles (a bed of 800 flowers, 0.3 m tall) is
// a line a pixel or two high long before the fog hides it, and ten beds of
// Seoul Forest seen from Seongsu Square were most of what was drawn there: such
// a one goes at 60 m and 200 times its height.
const LOW = 1.2, MANY = 3000;
export function lowMax(o, height) {
  if (!(height < LOW)) return undefined;
  let n = 0;
  o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index?.count ?? c.geometry.attributes.position?.count ?? 0) / 3) * (c.isInstancedMesh ? c.count : 1); });
  return n > MANY ? 60 + height * 200 : undefined;
}
const JUMP = 40; // m between two checks: a jump, not a walk or a ride
export class FarCull {
  // objects: what to hide past the fog. A big one (over 150 m across) is
  // split into its parts, and is also hidden as a whole when its whole box
  // is past the fog: things added inside it later (a wish lantern floating
  // down Cheonggyecheon) go with it. watch: containers (landmarks) whose
  // children added later are picked up too. later: getters for groups built
  // after start (a hill loaded with import() when you come near), each
  // checked until it returns its group; then its parts are hidden like the rest.
  constructor(objects, far, watch = [], later = []) {
    this.items = [];
    this.boxes = [];
    this.seen = new Set();
    this.empty = []; // [object, depth] with nothing in it yet: its model is still on its way
    for (const o of objects) this.add(o);
    this.watch = watch.filter(Boolean).map((c) => ({ c, n: c.children.length }));
    this.later = later;
    this.far = far;
    this.wait = 0;
    this.at = null; // where the last check was made
  }
  add(o, depth = 0) {
    if (!o || this.seen.has(o) || o.userData.farKeep) return; // (farKeep: a landmark meant to be seen over the fog, e.g. Modu Tower)
    this.seen.add(o);
    // Its parents' places first: a group loaded later (the Namsan summit) is
    // picked up before its first frame, and measured with stale matrices its
    // parts sat at the origin, hidden for good where they really stand.
    o.updateWorldMatrix(true, false);
    const bb = new THREE.Box3().setFromObject(o);
    if (bb.isEmpty()) { // still empty: a model loading (an ice cream sculpture) can say its size
      if (o.userData.farR) { const c = o.getWorldPosition(new THREE.Vector3()); this.items.push({ o, x: c.x, z: c.z, r: o.userData.farR, max: o.userData.farMax }); } else this.empty.push([o, depth]);
      return;
    }
    const c = bb.getCenter(new THREE.Vector3());
    const r = bb.getSize(new THREE.Vector3()).length() / 2;
    if (r < 150) { this.items.push({ o, x: c.x, z: c.z, r, max: o.userData.farMax ?? lowMax(o, bb.max.y - bb.min.y) }); return; } // (farMax: small things hidden sooner, e.g. the stream's lanterns)
    this.boxes.push({ o, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z });
    if (depth < 3) for (const k of o.children) this.add(k, depth + 1); // too big: its parts one by one
  }
  // Taken away for good (a block of houses let go: game/later-cells.js).
  remove(o) {
    this.seen.delete(o);
    this.empty = this.empty.filter(([e]) => e !== o);
    this.items = this.items.filter((it) => it.o !== o);
    this.boxes = this.boxes.filter((b) => b.o !== o);
  }
  // Checks every 0.4 s of real time (not of game time: on a slow phone a
  // frame's dt is capped, so 0.4 s of game time could be many seconds), and
  // at once after a jump (a taxi, the map, the subway): until then the
  // whole city round the old spot would still be drawn.
  update(dt, p, now = performance.now()) {
    const jumped = !this.at || Math.hypot(p.x - this.at[0], p.z - this.at[1]) > JUMP;
    if (!jumped && now < this.wait) return;
    this.wait = now + 400;
    this.at = [p.x, p.z];
    for (const w of this.watch) if (w.c.children.length !== w.n) { w.n = w.c.children.length; for (const k of w.c.children) this.add(k); }
    if (this.later.length) this.later = this.later.filter((get) => { const g = get(); if (!g) return true; for (const k of g.children) this.add(k); return false; }); // (its parts, not the group: its own update shows and hides the whole)
    if (this.empty.length) {
      const come = this.empty.filter(([o]) => { let has = false; o.traverse((c) => { has ||= !!c.geometry; }); return has; });
      if (come.length) { this.empty = this.empty.filter((e) => !come.includes(e)); for (const [o, depth] of come) { this.seen.delete(o); this.add(o, depth); } }
    }
    const far = this.far();
    for (const it of this.items) {
      const hide = Math.hypot(it.x - p.x, it.z - p.z) - it.r > (it.max ? Math.min(far, it.max) : far);
      if (hide !== !!it.o.userData.farHidden) { it.o.userData.farHidden = hide; show(it.o); }
    }
    for (const b of this.boxes) {
      const dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dz = Math.max(b.z0 - p.z, 0, p.z - b.z1);
      const hide = Math.hypot(dx, dz) > far;
      if (hide !== !!b.o.userData.farHidden) { b.o.userData.farHidden = hide; show(b.o); }
    }
  }
}
