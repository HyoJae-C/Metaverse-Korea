// Christmas on the shopping streets of Seongsu, Hongdae and Itaewon (Yozi
// 2026-12-22): strings of lights from wall to wall over the street, with a
// star in the middle, and at each shop door a wreath, bulbs round the frame,
// and a little tree or presents beside it. Where they go: core/xmas-streets.js.
// From 8 to 31 December, like the full dressing of the trees (?xmas=2 shows
// it any day). Everything is a handful of instanced meshes, filled only
// with what is near you; the bulbs twinkle by changing two shared
// materials, not by adding lights. Nothing here blocks the way.
//
// game: { scene, map, fronts (Storefronts.items), avoid, lowSpec,
// dark() 0-1, flat(x, z) }
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { xmasPhase, hash } from '../core/xmas-trees.js';
import { streetStrings, onString, bulbCount, placeAt } from '../core/xmas-streets.js';

const LOOK_MS = 1000, MOVED = 8; // refilled at most this often, after walking this far (m)
const TWINKLE_MS = 700;

const paint = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};

// A green ring with red berries and a bow, 0.8 m across, its back at z 0.
function wreathGeometry() {
  const list = [paint(new THREE.TorusGeometry(0.3, 0.09, 5, 12).translate(0, 0, 0.09), '#2c6b3c')];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    list.push(paint(new THREE.OctahedronGeometry(0.045).translate(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.18), i % 2 ? '#e8b83a' : '#d8303a'));
  }
  for (const s of [-1, 1]) {
    list.push(paint(new THREE.ConeGeometry(0.1, 0.2, 4).rotateZ(s * Math.PI / 2).translate(s * 0.1, -0.3, 0.2), '#d8303a'));
    list.push(paint(new THREE.BoxGeometry(0.06, 0.22, 0.02).rotateZ(s * 0.35).translate(s * 0.06, -0.43, 0.18), '#b8232c'));
  }
  return mergeGeometries(list);
}

// A little tree in a red pot, 1.5 m tall.
function treeGeometry() {
  const list = [paint(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 8).translate(0, 0.14, 0), '#b8232c')];
  for (const [r, h, y] of [[0.42, 0.6, 0.55], [0.32, 0.5, 0.88], [0.2, 0.42, 1.2]]) list.push(paint(new THREE.ConeGeometry(r, h, 8).translate(0, y, 0), '#256238'));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, k = i / 9, r = 0.36 - k * 0.25;
    list.push(paint(new THREE.OctahedronGeometry(0.055).translate(Math.cos(a) * r, 0.42 + k * 0.8, Math.sin(a) * r), ['#d8303a', '#e8b83a', '#f4f1ea'][i % 3]));
  }
  list.push(paint(new THREE.OctahedronGeometry(0.1).translate(0, 1.47, 0), '#ffd24a'));
  return mergeGeometries(list);
}

// Three presents in a small pile.
function giftsGeometry() {
  const list = [];
  for (const [w, h, x, y, z, turn, box, ribbon] of [[0.5, 0.36, 0, 0, 0, 0.2, '#c8303a', '#f4e3b0'], [0.34, 0.28, 0.4, 0, 0.12, -0.4, '#2f7a48', '#f4f1ea'], [0.3, 0.24, -0.03, 0.36, 0, 0.6, '#e8b83a', '#c8303a']]) {
    const one = [paint(new THREE.BoxGeometry(w, h, w).translate(0, h / 2, 0), box),
      paint(new THREE.BoxGeometry(w * 0.18, h + 0.02, w + 0.02).translate(0, h / 2 + 0.005, 0), ribbon),
      paint(new THREE.BoxGeometry(w + 0.02, h + 0.02, w * 0.18).translate(0, h / 2 + 0.005, 0), ribbon)];
    list.push(...one.map((g) => g.rotateY(turn).translate(x, y, z)));
  }
  return mergeGeometries(list);
}

function starGeometry() {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.17 : 0.42, a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04);
  g.deleteAttribute('uv');
  return g;
}

export function createXmasStreets(game) {
  const force = Number(new URLSearchParams(globalThis.location?.search || '').get('xmas')) || null;
  const inSeason = () => xmasPhase(Date.now(), force) === 2;
  const NEAR_LINE = game.lowSpec ? 80 : 130, NEAR_DOOR = game.lowSpec ? 50 : 85; // m

  let built = null, at = null, lookAt = -1e9, twinkleAt = 0;

  // The doors that dress up, with their front's size (each shop's door is
  // as wide as its wall's windows, so it is read off the front itself).
  function doorsOf() {
    const out = [];
    for (const it of game.fronts) {
      if (it.bare || it.outdoor || it.store.category === 'home') continue;
      const { x, y, z } = it.group.position, place = placeAt(x, z);
      const front = place && it.group.getObjectByName('front');
      if (!front) continue;
      front.geometry.computeBoundingBox();
      const bb = front.geometry.boundingBox;
      out.push({ x, y, z, turn: it.group.rotation.y, half: Math.min(2.7, bb.max.x), top: Math.min(3, bb.max.y), out: bb.max.z, place, h: hash(x, z) });
    }
    return out;
  }

  function build() {
    const inst = (geo, material, n) => {
      const m = new THREE.InstancedMesh(geo, material, n);
      m.count = 0; m.frustumCulled = false; m.name = 'xmas-streets';
      game.scene.add(m);
      return m;
    };
    const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#1c1c1c' });
    const bulb = new THREE.OctahedronGeometry(0.095, 0);
    const lines = streetStrings(game.map, game.flat, game.avoid);
    const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#3a4038' }));
    wire.name = 'xmas-streets'; wire.frustumCulled = false;
    game.scene.add(wire);
    built = {
      lines, doors: doorsOf(), wire,
      bulbs: [0, 1].map(() => inst(bulb, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 1100)),
      stars: inst(starGeometry(), new THREE.MeshBasicMaterial({ color: '#ffd86a' }), 60),
      wreaths: inst(wreathGeometry(), solid, 70), trees: inst(treeGeometry(), solid, 70), gifts: inst(giftsGeometry(), solid, 70),
    };
    built.all = [wire, ...built.bulbs, built.stars, built.wreaths, built.trees, built.gifts];
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const put = (mesh, x, y, z, turn = 0, color = null) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, turn), one));
    if (color) mesh.setColorAt(mesh.count, c.set(color));
    mesh.count++;
  };

  function fill(px, pz) {
    const { lines, doors, wire, bulbs, stars, wreaths, trees, gifts } = built;
    for (const m of [...bulbs, stars, wreaths, trees, gifts]) m.count = 0;
    let n = 0; // bulbs, taking turns between the two meshes
    const light = (x, y, z, place) => { put(bulbs[n % 2], x, y, z, 0, place.bulbs[n % place.bulbs.length]); n++; };
    const byNear = (list, near, spot) => list.map((o) => ({ o, d: Math.hypot(spot(o)[0] - px, spot(o)[1] - pz) })).filter((e) => e.d < near).sort((a, b) => a.d - b.d).map((e) => e.o);

    for (const d of byNear(doors, NEAR_DOOR, (o) => [o.x, o.z])) {
      const s = Math.sin(d.turn), k = Math.cos(d.turn);
      const spot = (x, z) => [d.x + x * k + z * s, d.z - x * s + z * k]; // (x along the wall, z out from it)
      const [wx, wz] = spot(0, d.out);
      put(wreaths, wx, d.y + 1.8, wz, d.turn);
      const side = d.h < 0.5 ? 1 : -1, [tx, tz] = spot(side * (d.half + 0.5), 0.5), [gx, gz] = spot(-side * (d.half + 0.6), 0.42);
      put(trees, tx, d.y, tz, d.turn + d.h * 6);
      if ((d.h * 10) % 1 < 0.5) put(gifts, gx, d.y, gz, d.turn);
      for (const sx of [-1, 1]) for (let y = 0.7; y < d.top - 0.2; y += 0.45) { const [x, z] = spot(sx * (d.half + 0.05), 0.16); light(x, d.y + y, z, d.place); }
    }

    const seg = [];
    for (const l of byNear(lines, NEAR_LINE, (o) => [(o.a[0] + o.b[0]) / 2, (o.a[2] + o.b[2]) / 2])) {
      const count = bulbCount(l);
      let last = onString(l, 0);
      for (let i = 1; i <= count; i++) {
        const p = onString(l, i / count);
        seg.push(...last, ...p);
        last = p;
        if (i < count) light(p[0], p[1] - 0.07, p[2], l.place);
      }
      const mid = onString(l, 0.5);
      put(stars, mid[0], mid[1] - 0.55, mid[2], Math.atan2(l.a[0] - l.b[0], l.a[2] - l.b[2]) + Math.PI / 2);
      seg.push(...mid, mid[0], mid[1] - 0.15, mid[2]);
    }
    wire.geometry.dispose();
    wire.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    for (const m of [...bulbs, stars, wreaths, trees, gifts]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  return {
    update(p, street) {
      const now = Date.now();
      if (now - lookAt > LOOK_MS) {
        lookAt = now;
        const here = street && inSeason() && !!placeAt(p.x, p.z);
        // (a little past the edge of a place it still shows: what you walk away from doesn't vanish)
        if (here && !built) build();
        if (built && street && (!at || Math.hypot(at.x - p.x, at.z - p.z) > MOVED)) { at = { x: p.x, z: p.z }; fill(p.x, p.z); }
        if (built) built.on = inSeason();
      }
      if (!built) return;
      const on = street && built.on;
      for (const m of built.all) m.visible = on && (m.isInstancedMesh ? m.count > 0 : m.geometry.attributes.position?.count > 0);
      if (on && now - twinkleAt > TWINKLE_MS) {
        twinkleAt = now;
        const tick = Math.floor(now / TWINKLE_MS) % 2, dark = game.dark?.() ?? 0;
        built.bulbs.forEach((m, i) => m.material.color.setScalar(i === tick ? 1 : 0.85 - dark * 0.15));
      }
    },
    state: () => built && { lines: built.lines.length, doors: built.doors.length, drawn: built.all.map((m) => m.count ?? 0) },
  };
}
