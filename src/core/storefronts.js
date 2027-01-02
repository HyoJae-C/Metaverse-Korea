// Storefronts on the street: sign, awning, door and an entrance marker,
// attached to the building facade nearest each store's anchor point.
import * as THREE from 'three';
import { placeOf } from './districts.js';
import { pointInPoly } from './collision.js';
import { buildingsNear } from './buildings-near.js';
import { localName } from './i18n.js';
import { DOOR_TOP, FRONT_K as FK, PEOPLE_K as K, QUARTER, SIGN_BAND, SIGN_UP } from './world-scale.js';
import { FACADE_DOOR, FACADE_WIN, facadeOf, baysOf, fitBays, storeysOf, STOREY } from './facades.js';
import { plainColumns, shopWalls } from './wall-columns.js';
import { SIGN_SHAPES, signShape, signGeometry, signLetters, signTexture } from './sign-shapes.js';
import { hanokSignStyle, hanokSignTexture, addHanokSign } from './hanok-signs.js';
import { hanokFrontParts } from './hanok-front.js';
import { storeIcon } from './store-icons.js';
import { bankFrontParts, addAtmPlate } from './bank-front.js';
import { CUTE, cornerCuts, cuteDoor, doorsAre, letterMesh } from './cute.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SIGN_W = 6.4;
const UPRIGHT = new Set(['circle', 'triangle', 'arch']); // (signs as tall as they are wide: hung on a bay without windows)
const DOOR_LOW = (1.02 * 1.2 * K) / FK; // (a door is never lower than this: over a person's head)
const BLADE_K = 1.3; // a sign that sticks out, against the rest of its front
// With the size switch the whole front is drawn FK times as big (group.scale;
// everything below is in its own, unscaled metres), while what is for people
// goes by their size K: the ring, how far off the wall it lies, how near is near.
const RING_OUT = 1.7 * K, REACH = 2.2 * K, RING_K = K / FK;

export function latLonToLocal(center, lat, lon) {
  const R = 6378137;
  const mLat = (Math.PI / 180) * R;
  const mLon = mLat * Math.cos((center.lat * Math.PI) / 180);
  return [(lon - center.lon) * mLon, -(lat - center.lat) * mLat];
}

// Nearest building edge (≥ 5 m long) to (x, z) that faces open ground:
// facade point and outward normal. `isBlocked(x, z)` tells whether a point
// is inside a building; it rules out walls that face a neighbouring building
// (the door would be unreachable).
const WALL_MIN = 5 * FK; // (a wall wide enough for a front)
export function nearestFacade(buildings, x, z, isBlocked) {
  const cands = [];
  for (const b of buildingsNear(buildings, x, z, 40)) {
    // A raised building (a station deck over the street) has no shop floor.
    if (b.m) continue;
    const p = b.p;
    for (let i = 0; i < p.length; i++) {
      const [x1, z1] = p[i];
      const [x2, z2] = p[(i + 1) % p.length];
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < WALL_MIN) continue;
      // Keep the sign inside the edge.
      const margin = Math.min(len / 2, (SIGN_W / 2 + 0.4) * FK);
      let t = ((x - x1) * dx + (z - z1) * dz) / (len * len);
      t = Math.max(margin / len, Math.min(1 - margin / len, t));
      const px = x1 + dx * t, pz = z1 + dz * t;
      const d = Math.hypot(px - x, pz - z);
      if (d <= 40) cands.push({ d, px, pz, dx: dx / len, dz: dz / len, poly: p, y: b.y || 0, b, x1, z1, len });
    }
  }
  cands.sort((a, b) => a.d - b.d);
  for (const c of cands) {
    // Prefer the normal pointing towards the anchor (the street side).
    let nx = -c.dz, nz = c.dx;
    if ((x - c.px) * nx + (z - c.pz) * nz < 0) { nx = -nx; nz = -nz; }
    for (const s of [1, -1]) {
      const fx = c.px + nx * s * 3 * K, fz = c.pz + nz * s * 3 * K;
      // Never face into the building itself (some buildings, e.g. ones with
      // a raised ground floor, are not in the collision map).
      if (pointInPoly(c.px + nx * s * 0.5, c.pz + nz * s * 0.5, c.poly)) continue;
      if (!isBlocked || (!isBlocked(fx, fz) && !isBlocked(c.px + nx * s * RING_OUT, c.pz + nz * s * RING_OUT))) {
        return { x: c.px, z: c.pz, y: c.y, nx: nx * s, nz: nz * s, b: c.b, edge: { x1: c.x1, z1: c.z1, dx: c.dx, dz: c.dz, len: c.len } }; // y: the floor, up a hill; b: the building; edge: the wall
      }
    }
  }
  return null;
}


// Floating label above a shop: an icon and the name, always facing the
// camera so the shop is easy to spot from any angle or distance.
function badgeTexture(icon, text, bg) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  const font = (s) => `800 ${s}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
  let size = 52;
  g.font = font(size);
  while (g.measureText(text).width > 360 && size > 24) g.font = font((size -= 4));
  const w = Math.min(500, g.measureText(text).width + 130);
  const x0 = (512 - w) / 2;
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath(); g.roundRect(x0 + 4, 14, w - 4, 104, 52); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.roundRect(x0, 8, w - 4, 104, 52); g.fill();
  g.fillStyle = bg;
  g.beginPath(); g.arc(x0 + 54, 60, 40, 0, Math.PI * 2); g.fill();
  g.font = '44px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(icon, x0 + 54, 62);
  g.font = font(size);
  g.textAlign = 'left';
  g.fillStyle = '#4a3f35';
  g.fillText(text, x0 + 104, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function awningTexture(color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 16;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#fffaf0' : color;
    g.fillRect(i * 16, 0, 16, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SIGN_NEAR = 170, SIGN_FAR = 200; // m
const RING_FAR = 60; // m

export class Storefronts {
  constructor(scene, stores, map, center, collision = null) {
    this.items = [];
    const walls = scene.getObjectByName?.('walls'), onWalls = []; // (onWalls: every door on a made wall: show windows either side of it)
    const plain = []; // (doors under a tall sign: their bay of the wall is cleared of windows)
    this.translated = false;
    const isBlocked = collision ? (x, z) => collision.blocked(x, z, 0.6 * K) : null;
    for (const store of stores) {
      const [ax, az] = placeOf(store, center, latLonToLocal);
      // An open-air place (a Han River park laid out on the bank, store.open):
      // no shop front and no door to walk up to; you walk straight in. The
      // item stays for the map, a taxi or a guide: "at" is where they drop you.
      // (store.hanpark: one laid straight on the street, game/han-parks.js:
      // the same, but never a room.)
      // (store.below: a room under an open park, e.g. Modu Land's rides
      // under its island, reached by its stairs: no front either.)
      // (store.carts: night food carts on the street, game/night-carts.js.)
      // (store.inside: a door inside another place's room, e.g. Seoul Forest's
      // galleries: "at" is for the map, "go" the way in to walk to.)
      if (store.open || store.hanpark || store.below || store.carts || store.inside) {
        const group = new THREE.Group();
        group.position.set(ax, 0, az);
        group.rotation.y = store.face ?? (store.open?.ry || 0) + Math.PI; // (facing away from the river, like a door onto the street; store.face: the way you face coming out)
        group.visible = false;
        scene.add(group);
        this.items.push({ store, group, open: !!store.open, outdoor: true, door: new THREE.Vector3(ax, 0, az), ...(store.inside && { go: new THREE.Vector3(store.go[0], 0, store.go[1]) }) });
        continue;
      }
      // A landmark's own door (store.front 'landmark', e.g. Myeongdong
      // Cathedral's: the building is drawn with its door): no sign, awning or
      // glass, only the glowing ring in front of it. "at" is the ring and
      // "face" the way you face coming out. "go" (optional, world metres):
      // where the map, a taxi or a guide takes you instead of the ring, when
      // the ring is deep inside a place you should walk into from its gate
      // (a temple's main hall: you arrive at the temple's gate, not inside
      // the hall). Guides use it.go || it.door.
      if (store.front === 'landmark') {
        const group = new THREE.Group();
        group.position.set(ax, store.y || 0, az); // (y: a door up on a hill, e.g. the cathedral's yard)
        group.rotation.y = store.face || 0;
        scene.add(group);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }),
        );
        ring.position.y = 0.09;
        group.add(ring);
        const go = Array.isArray(store.go) ? new THREE.Vector3(store.go[0], 0, store.go[1]) : null;
        this.items.push({ store, group, ring, bare: true, door: new THREE.Vector3(ax, store.y || 0, az), ...(go && { go }) });
        // More doors into the same place (store.doors: [{ at, face }], e.g. the
        // home's door in each of its two towers): a ring each. `alt` keeps
        // the place from being listed twice (the map, the places list).
        for (const d of store.doors || []) {
          const g2 = new THREE.Group();
          g2.position.set(d.at[0], store.y || 0, d.at[1]);
          g2.rotation.y = d.face || 0;
          scene.add(g2);
          const r2 = new THREE.Mesh(ring.geometry, ring.material);
          r2.position.y = 0.09;
          g2.add(r2);
          this.items.push({ store, group: g2, ring: r2, bare: true, alt: true, door: new THREE.Vector3(d.at[0], store.y || 0, d.at[1]) });
        }
        continue;
      }
      // A shop with a second door (store.doors: [{ at }], e.g. one through to
      // the street behind it, Yozi 2026-12-25): a whole front at each, both
      // into the same room. You come out of the door you went in by (the
      // room keeps its front item); `alt` keeps it off the lists.
      const fronts = [[ax, az, false], ...(store.doors || []).map((d) => [...placeOf({ ...store, at: d.at }, center, latLonToLocal), true])];
      for (const [ax, az, alt] of fronts) {
        const f = nearestFacade(map.buildings, ax, az, isBlocked);
        if (!f) {
          console.warn('No facade found for', store.id);
          continue;
        }
        // A shop's door stands where one of the wall's windows would be, in the
        // middle of a bay, and is as wide as that window, so no window is half
        // hidden behind it; its top and the sign go by the wall's storey height.
        const shop = store.category !== 'home' && store.front !== 'hanok' && store.front !== 'bank';
        const fitted = shop || (QUARTER && store.category !== 'home');
        const wall = fitted && f.b ? facadeOf(f.b) : null, wallKind = wall ? wall.kind : 0;
        // How high its wall is: from its foot (y0, down a slope) to the roof (core/world.js).
        const foot = f.b?.y0 ?? (f.b?.y || 0), tall = f.b ? f.b.h + (f.b.y || 0) - foot : 0;
        const floors = storeysOf(tall);
        let doorW = 2.0, storeyH = STOREY / FK, clearW = 0; // (clearW: the bay and the wall each side of it, to the next windows)
        let bays = 0, bayF = 0; // (bays: how many the front takes, whole ones; bayF: a bay in the front's own metres)
        if (wallKind) {
          const e = f.edge, [cut, long] = CUTE ? wallBetween(f.b.p, e) : [0, e.len], n = CUTE ? fitBays(e.len, e.len - long) : baysOf(long), bay = long / (n || 1); // (cute: the bays share the wall between its round corners)
          bayF = bay / FK;
          storeyH = tall / floors / FK;
          if (n) {
            // A bank's front is three bays of the wall and a hanok front two,
            // so neither ends halfway over a window; a shop's is one.
            const want = store.front === 'bank' ? 3 : store.front === 'hanok' ? 2 : 1;
            bays = Math.min(want, n);
            const at = (f.x - e.x1) * e.dx + (f.z - e.z1) * e.dz - cut;
            const first = Math.min(n - bays, Math.max(0, Math.round(at / bay - bays / 2)));
            // (that bay can have something close in front of it: then the next one along that is free)
            const tries = QUARTER ? [0, 1, -1, 2, -2, 3, -3].map((d) => first + d).filter((b) => b >= 0 && b <= n - bays) : [first];
            const free = tries.map((b) => (b + bays / 2) * bay).map((mid) => [e.x1 + e.dx * (mid + cut), e.z1 + e.dz * (mid + cut)])
              .find(([sx, sz]) => !isBlocked || (!isBlocked(sx + f.nx * 3 * K, sz + f.nz * 3 * K) && !isBlocked(sx + f.nx * RING_OUT, sz + f.nz * RING_OUT)));
            if (free) [f.x, f.z] = free; else bays = 0;
            const win = FACADE_WIN[wall.layer];
            if (win) { doorW = Math.max(2.0, (win / 64) * bayF + 0.16); clearW = bayF * (2 - win / 64); }
            if (QUARTER) { doorW = bays ? bayF : doorW; onWalls.push({ x: f.x, z: f.z }); } // (the whole bay: the show windows either side come up to it)
          }
        }
        // On a slope the door stands on the street before it, not at the
        // building's own floor (its highest corner), which left it in the air.
        if (QUARTER && fitted && f.b?.y && map.quarterSlope) {
          const w = (doorW / 2) * FK, e = f.edge;
          f.y = Math.max(...[-1, 0, 1].map((s) => map.quarterSlope(f.x + s * e.dx * w, f.z + s * e.dz * w))) || f.y;
        }
        if (QUARTER && shop && f.b?.custom) doorW = 4.4; // (a mall's or a hall's own building: a grander way in)
        const rise = QUARTER && fitted ? (f.y - foot) / FK : 0; // (how far up its ground floor the door starts)
        const doorH = QUARTER ? Math.max(storeyH * SIGN_BAND[0] - rise, DOOR_LOW) : storeyH * DOOR_TOP;
        const signBottom = doorH + (QUARTER ? 0 : 0.04); // (the windows end at 0.78 of a storey and start again at 1.22)
        const group = new THREE.Group();
        group.position.set(f.x, f.y, f.z);
        group.rotation.y = Math.atan2(f.nx, f.nz); // +z faces the street
        group.scale.setScalar(FK);
        scene.add(group);

        const home = store.category === 'home';
        // Hanok shops (Bukchon, store.front 'hanok'): the eaves are where a big
        // board would go, so they get a hanok sign under them (core/hanok-signs.js)
        // and no awning (the eaves are the awning).
        const hanok = store.front === 'hanok';
        const bank = store.front === 'bank'; // (core/bank-front.js: pillars and a stone canopy, no awning)
        let sign = null, signMat, shape, signTop, hanokStyle = null;
        if (hanok) {
          hanokStyle = hanokSignStyle(store);
          const made = addHanokSign(group, hanokStyle, null); // (the face is drawn when you come near: showSign)
          signMat = made.faceMat;
          signTop = made.top;
        } else {
          shape = signShape(store);
          // A sign as high as a storey would stand up over a one-storey roof.
          if (QUARTER && floors < 2 && !f.b?.custom && (UPRIGHT.has(shape) || SIGN_SHAPES[shape].blade)) shape = 'board';
          const dim = SIGN_SHAPES[shape];
          signMat = new THREE.MeshBasicMaterial(); // (the face is drawn when you come near: showSign)
          sign = new THREE.Mesh(signGeometry(shape), [signMat, mat(store.colors.sign)]);
          if (dim.blade) { // sticks out from the wall beside the door, seen from along the street
            sign.position.set(2.95, 3.4 + dim.h / 2, 0.8);
            sign.rotation.y = Math.PI / 2;
          } else sign.position.set(0, (home || bank ? 3.3 : signBottom) + dim.h / 2, 0.2);
          // A sign taller than the wall between two floors: the bay over the
          // door is plain wall to the roof (core/wall-columns.js).
          let fit = 1;
          if (clearW && !dim.blade && dim.h > storeyH * 0.5) {
            plain.push({ x: f.x, z: f.z });
            fit = Math.max(0.75, Math.min(1, (clearW - 0.2) / dim.w)); // (a little smaller on a narrow bay, to stay off the next windows)
            sign.scale.set(fit, fit, 1);
            sign.position.y = signBottom + (dim.h * fit) / 2;
          }
          if (QUARTER && !home && !bank && !f.b?.custom) {
            // At the 1/4 size: a sign fills the band of wall between the
            // shop's glass and the next floor's windows and ends with its wall.
            const e = f.edge, at = (f.x - e.x1) * e.dx + (f.z - e.z1) * e.dz, room = (2 * Math.min(at, e.len - at)) / FK - 0.2;
            const over = Math.max(storeyH * SIGN_BAND[1] - rise, doorH + 0.6); // (where the next floor's windows start)
            const k = dim.blade ? Math.min(BLADE_K, Math.max(0.6, ((tall - (f.y - foot)) / FK - over) / dim.h))
              : UPRIGHT.has(shape) ? Math.min(room, clearW ? clearW - 0.3 : (bayF || 3) * 1.3) / dim.w
                : Math.min((over - doorH) / dim.h, room / dim.w);
            fit = k;
            sign.scale.set(k, k, 1);
            sign.position.y = signBottom + (dim.h * k) / 2;
            if (dim.blade) { // on the pier between this bay and the next, over the board on the door
              const side = at + (doorW / 2 + 0.3) * FK < e.len === (e.dx * f.nz - e.dz * f.nx > 0) ? 1 : -1;
              sign.position.set((side * doorW) / 2, over + (dim.h * k) / 2, (dim.w * k) / 2 + 0.12);
            }
          } else if (SIGN_UP !== 1 && !home && !bank) { // (bigger than the rest of the front, from the same bottom edge)
            sign.scale.set(sign.scale.x * SIGN_UP, sign.scale.y * SIGN_UP, 1);
            sign.position.y += (dim.h * fit * (SIGN_UP - 1)) / 2;
            if (dim.blade) sign.position.z += (dim.w * (SIGN_UP - 1)) / 2;
          }
          group.add(sign);
          if (home) { // a smaller nameplate over a residential entrance
            sign.scale.set(0.6, 0.6, 1);
            sign.position.y = 3.2;
          }
          signTop = home ? 0 : sign.position.y + (dim.h * fit) / 2;
          if (bank) {
            sign.position.y += 0.3; // (over the canopy)
            signTop += 0.3;
          }

          // Shops have no awning (Yozi 2026-12-21: with real walls behind them
          // it stuck out over the pavement); a home's entrance keeps its small one.
          if (home) {
            const awning = new THREE.Mesh(
              new THREE.BoxGeometry(5.4, 0.08, 1.6),
              new THREE.MeshLambertMaterial({ map: awningTexture(store.colors.awning) }),
            );
            awning.position.set(0, 2.7, 0.8);
            awning.rotation.x = 0.28;
            awning.scale.set(0.5, 1, 0.8);
            group.add(awning);
          }
        }

        // A sign that sticks out shows only its edge from in front, so at the
        // 1/4 size the shop has a small board over its door as well.
        let board = null;
        if (QUARTER && sign && SIGN_SHAPES[shape].blade) {
          const dim = SIGN_SHAPES.short, band = Math.max(storeyH * SIGN_BAND[1] - rise - doorH, 0.6);
          const e = f.edge, at = (f.x - e.x1) * e.dx + (f.z - e.z1) * e.dz, room = Math.min(band / dim.h, ((2 * Math.min(at, e.len - at)) / FK - 0.2) / dim.w);
          board = new THREE.Mesh(signGeometry('short'), [new THREE.MeshBasicMaterial({ color: store.colors.sign }), mat(store.colors.sign)]);
          board.scale.set(room, room, 1);
          board.position.set(0, doorH + (dim.h * room) / 2, 0.2);
          group.add(board);
        }

        // Shop front: glass panes either side of a door.
        // Hanok shops: a wooden frame with papered lattice (core/hanok-front.js).
        // Frame and door are baked into one mesh (a vertex colour each) and the
        // three panes into another: two draw calls a shop, not five.
        const solid = [], panes = [];
        const part = (list, sx, sy, sz, x, y, z, color, scale) => {
          const g = new THREE.BoxGeometry(sx, sy, sz);
          if (scale) g.scale(...scale);
          g.translate(x, y, z);
          if (color) tint(g, color);
          list.push(g);
        };
        // (as wide as its bays; `along`: that much wider than it is made)
        const along = QUARTER && bays ? (bays * bayF) / (bank ? 7.6 : 5.2) : 1;
        const wide = (list, sx, sy, sz, x, ...o) => part(list, sx * along, sy, sz, x * along, ...o);
        if (bank) bankFrontParts(wide, solid, panes, store.colors.sign);
        else if (hanok) hanokFrontParts((...box) => wide(solid, ...box), store.colors.sign);
        else if (home) {
          part(solid, 5.2, 2.6, 0.12, 0, 1.3, 0.06, '#fffaf0', [0.5, 1.05, 1]);
          part(solid, 1.4, 2.3, 0.06, 0, 1.15, 0.15, store.colors.sign);
          part(panes, 0.9, 1.4, 0.04, 0, 1.35, 0.2);
        } else if (CUTE) solid.push(...cuteDoor(doorW, doorH, store.colors.sign));
        else shopFrontParts(part, solid, FACADE_DOOR[wallKind], store.colors, doorW, doorH);
        if (bank && QUARTER) shopFrontParts(part, solid, FACADE_DOOR[wallKind], store.colors, 2.4001, 2.75, 0.1);
        else if (bank) {
          part(solid, 1.4, 2.3, 0.06, 0, 1.15, 0.15, store.colors.sign);
          part(panes, 0.9, 1.4, 0.04, 0, 1.35, 0.2);
        }
        const front = new THREE.Mesh(mergeGeometries(solid), FRONT_MAT);
        front.name = 'front';
        group.add(front);
        if (panes.length) { // (a shop's door has its glass in the front mesh, in its wall's window colour)
          const glass = new THREE.Mesh(mergeGeometries(panes), GLASS_MAT);
          glass.name = 'glass';
          group.add(glass);
        }
        for (const g of [...solid, ...panes]) g.dispose();
        if (bank) addAtmPlate(group, store.colors.sign).position.x *= along;

        // Entrance marker: a soft glowing ring on the pavement.
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }),
        );
        ring.position.set(0, 0.09 * RING_K, RING_OUT / FK);
        group.add(ring);

        const door3 = new THREE.Vector3(0, 0, RING_OUT / FK).applyMatrix4(group.matrixWorld.compose(
          group.position, group.quaternion, group.scale,
        ));
        // Floating badge above the entrance (sprites always face the camera).
        // Shops have a big sign already, so only homes (a small nameplate)
        // get one, and it hides behind buildings.
        // (Only homes ever show it, so shops don't draw one: 240 of them were
        // 60 MB of canvas memory for nothing.)
        const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: home ? badgeTexture(storeIcon(store), store.name.ko, store.colors.sign) : null, depthWrite: false, depthTest: true, transparent: true }));
        badge.visible = false;
        badge.userData.home = home;
        badge.scale.set(6 * RING_K, 1.5 * RING_K, 1);
        badge.position.set(0, home ? 3.4 + 1.8 * RING_K : Math.max(6.4, signTop + 1), 2.0);
        badge.renderOrder = 3;
        group.add(badge);

        signMat.color.set(store.colors.sign); // plain board until its face is drawn
        this.items.push({ store, group, sign, signMat, shape, hanokStyle, ring, badge, door: door3, ...(board && { boardMat: board.material[0] }), ...(alt && { alt: true }) });
      }
    }
    if (CUTE) doorsAre(onWalls, plain);
    if (QUARTER) shopWalls(walls, onWalls);
    this.plainBays = plainColumns(walls, plain);
    this.tallSigns = plain;
  }

  // Sign faces are canvases (~100-500 KB each, 240 shops): drawn only within
  // SIGN_NEAR of the player and let go past SIGN_FAR. Fog starts at 140 m and
  // a board's letters can't be read that far away, so the street looks the
  // same; the board keeps its shape and colour either way.
  _signText(it) {
    const { store } = it;
    // A hidden bar (stores.json "signAs"): the board says what the front
    // pretends to be (a coin laundry), in any language.
    if (store.signAs) return this.translated ? [localName(store.signAs, this.lang), ''] : [store.signLocal || store.signAs.en, store.signAs.ko];
    if (this.translated || !store.signLocal) return [this.translated ? localName(store.name, this.lang) : store.name.ko, ''];
    return [store.signLocal, store.name.ko];
  }

  showSign(it, on) {
    if (on === !!it.signMat.map) return;
    for (const [m, shape] of [[it.signMat, it.shape], ...(it.boardMat ? [[it.boardMat, 'short']] : [])]) this._face(it, m, shape, on);
  }

  _face(it, m, shape, on) {
    if (m.map) {
      m.map.dispose();
      m.map = null;
      // The renderer keeps the material's last uniforms, map included, until
      // it draws it again: a board out of sight (behind you, or the street
      // while you're in a shop) held its canvas, and after a tour of shops
      // dozens of let-go faces were still in memory. Disposing the material
      // lets those go too (it is set up again when next drawn).
      m.dispose();
      m.color.set(it.store.colors.sign);
    } else {
      const [t, sub] = this._signText(it);
      m.map = it.hanokStyle ? hanokSignTexture(it.hanokStyle, t, it.store.colors.sign, sub) : signTexture(t, it.store.colors.sign, '#ffffff', sub, shape);
      m.color.set('#ffffff');
    }
    m.needsUpdate = true;
  }

  setTranslated(on, lang) {
    this.translated = on;
    this.lang = lang;
    for (const it of this.items) {
      if (it.outdoor || it.bare) continue;
      if (it.signMat.map) { this.showSign(it, false); this.showSign(it, true); } // (faraway ones are drawn in the new language when you get there)
      if (!it.badge.userData.home) continue;
      it.badge.material.map.dispose();
      it.badge.material.map = badgeTexture(storeIcon(it.store), on ? localName(it.store.name, lang) : it.store.name.ko, it.store.colors.sign);
    }
  }

  // (cute) The letters of the signs near you, thick: over the painted ones, one board a call at most (a shop with two took two late frames' time).
  thickLetters(x, z) {
    let made = false;
    for (const it of this.items) {
      if (!it.sign || !it.signMat || it.hanokStyle) continue;
      const d = Math.hypot(it.door.x - x, it.door.z - z);
      if (it.letters && (d > 40 || it.letters[0].lang !== this.translated)) { for (const m of it.letters) { m.removeFromParent(); m.geometry.dispose(); } it.letters = null; }
      if (made || (it.letters ? it.letters.done : d > 32)) continue;
      made = true;
      const [t, sub] = this._signText(it), on = [[it.sign, it.shape]];
      const board = it.boardMat && it.group.children.find((o) => o.material?.[0] === it.boardMat);
      if (board) on.push([board, 'short']);
      const done = it.letters || (it.letters = []), [parent, shape] = on[done.length], { w, h, blade } = SIGN_SHAPES[shape];
      const m = letterMesh(signLetters(t, sub, shape), w, h, blade, it.store.colors.sign);
      m.lang = this.translated;
      parent.add(m);
      done.push(m);
      done.done = done.length === on.length;
    }
  }

  // Returns the store whose entrance the player is standing at, if any.
  nearby(x, z, t) {
    let hit = null, drew = false;
    const end = performance.now() + 4;
    for (const it of this.items) {
      if (it.outdoor) continue;
      const s = 1 + Math.sin(t * 3) * 0.08;
      const rk = it.bare ? K : RING_K;
      it.ring.scale.set(s * rk, 1, s * rk);
      if (it.bare) { if (Math.hypot(it.door.x - x, it.door.z - z) < REACH) hit = it; continue; } // (no sign to draw)
      // Badges show through walls, so fade them out with distance.
      const d = Math.hypot(it.door.x - x, it.door.z - z);
      it.ring.visible = d < RING_FAR; // (a faint ring on the pavement: no one sees it from further, but it was a draw call per shop)
      if (it.signMat.map ? d > SIGN_FAR : d < SIGN_NEAR && (!drew || performance.now() < end)) { drew ||= !it.signMat.map; this.showSign(it, !it.signMat.map); } // (new faces for 4 ms a frame, one at least: six were a late frame each time on a phone that had just come in)
      it.badge.visible = it.badge.userData.home && d < 60;
      it.badge.material.opacity = d < 40 ? 1 : 1 - (d - 40) / 20;
      if (Math.hypot(it.door.x - x, it.door.z - z) < REACH) hit = it;
    }
    if (CUTE && !drew) this.thickLetters(x, z); // (the painted ones first)
    return hit;
  }

  get(id) {
    return this.items.find((i) => i.store.id === id);
  }
}

// (cute) How far along a building's side its flat wall starts, and how long it is.
function wallBetween(p, e) {
  const c = cornerCuts(p), i = p.findIndex(([x, z]) => x === e.x1 && z === e.z1), a = c[i] || 0;
  return [a, e.len - a - (c[(i + 1) % p.length] || 0)];
}

// Shared by every shop front (see "Shop front" above).
// A shop's front (not a home's, a hanok's or a bank's) is its door alone:
// the building's own wall and windows are the rest of the front (Yozi
// 2026-12-21: with real walls, the cream panel and its panes were a second
// front pasted over the wall and did not suit it). The door is made like
// the wall's own windows (FACADE_DOOR: the same frame and glass colours, the
// same stone over it), two glass leaves with a transom; the shop's own
// colour is only a thin band over the door (the sign hangs just above,
// between this floor and the next floor's windows) and the pulls.
// `w` m wide (a whole window of the wall), `h` m high (where the wall's
// ground-floor windows end).
// At the 1/4 size it takes a whole bay, so the two leaves stand between a
// narrow pane each side (`z`: how far out, over a bank's stone).
function shopFrontParts(part, solid, k, colors, w, h, z = 0) {
  if (QUARTER && w > 2.4) return wideDoorParts((...b) => { b[5] += z; part(solid, ...b); }, k, colors, w, h);
  const kx = w / 2.0, ky = h / 2.62, sc = [kx, ky, 1];
  const P = (sx, sy, sz, x, y, z, color) => part(solid, sx, sy, sz, x * kx, y * ky, z, color, sc);
  P(2.0, 2.62, 0.1, 0, 1.31, 0.05, k.frame); // the frame, set a little out of the wall
  if (k.lintel) P(2.0, 0.16, 0.13, 0, 2.54, 0.07, k.lintel);
  P(1.84, 0.12, 0.04, 0, 2.2, 0.11, colors.sign); // the shop's colour under the transom
  P(1.84, 0.2, 0.02, 0, 2.36, 0.105, k.glass); // transom
  for (const sx of [-0.465, 0.465]) { // two leaves
    P(0.86, 1.86, 0.02, sx, 1.17, 0.105, k.glass);
    P(0.86, 0.36, 0.02, sx, 1.92, 0.11, k.shine); // (the lighter top of the wall's windows)
    part(solid, 0.05, 0.5, 0.06, (sx - Math.sign(sx) * 0.33) * kx, 1.15 * ky, 0.15, colors.sign); // pull
  }
  P(1.84, 0.2, 0.03, 0, 0.14, 0.11, k.frame); // kick rail
}

function wideDoorParts(P, k, colors, w, h) {
  const F = 0.1, door = Math.min(w * 0.62, 2.3), top = h - 0.34, sides = (w - door) / 2; // (F: a bar of the frame)
  P(w, h, 0.1, 0, h / 2, 0.05, k.frame);
  if (k.lintel) P(w, 0.12, 0.13, 0, h - 0.06, 0.07, k.lintel);
  P(w - 2 * F, 0.1, 0.05, 0, top + 0.03, 0.115, colors.sign); // the shop's colour under the transom
  P(w - 2 * F, 0.13, 0.02, 0, top + 0.145, 0.105, k.glass); // transom
  const lw = door / 2 - 0.09, foot = 0.2, tall = top - 0.06 - foot;
  for (const s of [-1, 1]) {
    const pane = (pw, x, y0) => {
      const ph = top - 0.06 - y0;
      P(pw, ph, 0.02, x, y0 + ph / 2, 0.105, k.glass);
      P(pw, 0.3, 0.02, x, top - 0.21, 0.115, k.shine);
    };
    pane(lw, s * (lw / 2 + 0.04), foot); // a leaf
    P(0.06, tall * 0.32, 0.06, s * 0.17, foot + tall * 0.45, 0.15, colors.sign); // its pull
    if (sides > 0.35) pane(sides - F * 1.6, s * (door / 2 + sides / 2 - F * 0.2), 0.42); // the pane beside the door
  }
}

const FRONT_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const GLASS_MAT = new THREE.MeshLambertMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.85 });
const _c = new THREE.Color();
function tint(geo, color) {
  _c.set(color);
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

const mats = {};
function mat(color) {
  return (mats[color] ||= new THREE.MeshLambertMaterial({ color }));
}
