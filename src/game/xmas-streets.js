// Christmas on the shopping streets of Seongsu, Hongdae and Itaewon (Yozi
// 2026-12-22): strings of lights over one alley in each, each with its own
// thing hung on them, and at most shop doors one of twelve dressings
// (game/xmas-doors.js). Where they go: core/xmas-streets.js.
// From 8 to 31 December, like the full dressing of the trees (?xmas=2 shows
// it any day). Lights and what hangs with them are instanced and the near doors' dressings
// are one merged mesh, filled only with what is near you; the bulbs twinkle by changing two shared
// materials, not by adding lights. Nothing here blocks the way.
//
// game: { scene, map, fronts (Storefronts.items), lowSpec,
// dark() 0-1, flat(x, z) }
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { xmasPhase, hash } from '../core/xmas-trees.js';
import { streetStrings, onString, bulbCount, placeAt, pickStyles } from '../core/xmas-streets.js';
import { STYLES, doorGeometry } from './xmas-doors.js';

const LOOK_MS = 1000, MOVED = 8; // refilled at most this often, after walking this far (m)
const TWINKLE_MS = 700;

// What hangs from the strings, a kind for each alley (core/xmas-streets.js
// place.hang): its shape, its colours, and where along the string (0-1) and
// how far below it (m).
const flatShape = (s, depth) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g; };
function starGeometry() {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.17 : 0.42, a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return flatShape(s, 0.08);
}
// Two quavers joined by a beam.
function noteGeometry() {
  const head = (x) => new THREE.SphereGeometry(0.13, 8, 6).scale(1.2, 0.85, 0.5).rotateZ(0.35).translate(x, -0.3, 0);
  const stem = (x) => new THREE.BoxGeometry(0.05, 0.62, 0.05).translate(x + 0.12, 0, 0);
  const list = [head(-0.24), head(0.2), stem(-0.24), stem(0.2), new THREE.BoxGeometry(0.49, 0.12, 0.05).translate(0.1, 0.27, 0)];
  return mergeGeometries(list.map((g) => { const f = g.toNonIndexed(); f.deleteAttribute('uv'); return f; }));
}
// A big pear-shaped bulb, its top at y 0.35.
const filamentGeometry = () => new THREE.LatheGeometry([[0.001, -0.22], [0.12, -0.18], [0.17, -0.06], [0.14, 0.06], [0.06, 0.18], [0.055, 0.35]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
const HANG = {
  star: { geo: starGeometry, colors: ['#ffd86a'], at: [[0.5, 0.55]] },
  notes: { geo: noteGeometry, colors: ['#ff5ac8', '#4ad8ff', '#ffe14a', '#8aff6a'], at: [[0.28, 0.6], [0.72, 0.75]] },
  filament: { geo: filamentGeometry, colors: ['#ffc466', '#ffd894'], at: [[0.14, 0.5], [0.26, 0.95], [0.38, 0.6], [0.5, 1.05], [0.62, 0.6], [0.74, 0.95], [0.86, 0.5]] },
};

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
      out.push({ x, y, z, turn: it.group.rotation.y, half: Math.min(2.7, bb.max.x), top: Math.min(3, bb.max.y), out: bb.max.z, place, side: hash(x, z) < 0.5 ? 1 : -1 });
    }
    const styles = pickStyles(out.map((d) => [d.x, d.z]));
    return out.map((d, i) => ({ ...d, style: styles[i] })).filter((d) => d.style >= 0);
  }

  function build() {
    const inst = (geo, material, n) => {
      const m = new THREE.InstancedMesh(geo, material, n);
      m.count = 0; m.frustumCulled = false; m.name = 'xmas-streets';
      game.scene.add(m);
      return m;
    };
    const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#2c2c2c' });
    const bulb = new THREE.OctahedronGeometry(0.095, 0);
    const lines = streetStrings(game.map, game.flat);
    const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#3a4038' }));
    wire.name = 'xmas-streets'; wire.frustumCulled = false;
    game.scene.add(wire);
    const dress = new THREE.Mesh(new THREE.BufferGeometry(), solid);
    dress.name = 'xmas-streets'; dress.frustumCulled = false;
    game.scene.add(dress);
    built = {
      lines, doors: doorsOf(), wire,
      bulbs: [0, 1].map(() => inst(bulb, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 1100)),
      hang: Object.fromEntries(Object.entries(HANG).map(([k, h]) => [k, inst(h.geo(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 80)])),
      dress,
    };
    built.all = [wire, dress, ...built.bulbs, ...Object.values(built.hang)];
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const put = (mesh, x, y, z, turn = 0, color = null) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, turn), one));
    if (color) mesh.setColorAt(mesh.count, c.set(color));
    mesh.count++;
  };

  function fill(px, pz) {
    const { lines, doors, wire, bulbs, hang, dress } = built, sets = [...bulbs, ...Object.values(hang)];
    for (const m of sets) m.count = 0;
    let n = 0; // bulbs, taking turns between the two meshes
    const light = (x, y, z, colors) => { put(bulbs[n % 2], x, y, z, 0, colors[n % colors.length]); n++; };
    const byNear = (list, near, spot) => list.map((o) => ({ o, d: Math.hypot(spot(o)[0] - px, spot(o)[1] - pz) })).filter((e) => e.d < near).sort((a, b) => a.d - b.d).map((e) => e.o);

    const worn = [];
    for (const d of byNear(doors, NEAR_DOOR, (o) => [o.x, o.z])) {
      const s = Math.sin(d.turn), k = Math.cos(d.turn);
      // (made once, in the street's own metres, then kept)
      d.geo ||= doorGeometry(d.style, d).rotateY(d.turn).translate(d.x, d.y, d.z);
      worn.push(d.geo);
      const { bulbs: b } = STYLES[d.style], colors = b === 'place' ? d.place.bulbs : b;
      if (colors) for (const sx of [-1, 1]) for (let y = 0.7; y < d.top - 0.2; y += 0.45) { const x = sx * (d.half + 0.05); light(d.x + x * k + 0.16 * s, d.y + y, d.z - x * s + 0.16 * k, colors); }
    }
    dress.geometry.dispose();
    dress.geometry = worn.length ? mergeGeometries(worn) : new THREE.BufferGeometry();

    const seg = [];
    for (const l of byNear(lines, NEAR_LINE, (o) => [(o.a[0] + o.b[0]) / 2, (o.a[2] + o.b[2]) / 2])) {
      const count = bulbCount(l);
      let last = onString(l, 0);
      for (let i = 1; i <= count; i++) {
        const p = onString(l, i / count);
        seg.push(...last, ...p);
        last = p;
        if (i < count) light(p[0], p[1] - 0.07, p[2], l.place.bulbs);
      }
      const h = HANG[l.place.hang], turn = Math.atan2(l.a[0] - l.b[0], l.a[2] - l.b[2]) + Math.PI / 2;
      h.at.forEach(([k, down], i) => {
        const [x, y, z] = onString(l, k);
        put(hang[l.place.hang], x, y - down, z, turn, h.colors[Math.abs(i + Math.round(x + z)) % h.colors.length]);
        seg.push(x, y, z, x, y - down + 0.3, z);
      });
    }
    wire.geometry.dispose();
    wire.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    for (const m of sets) {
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
    state: () => built && { lines: built.lines.length, doors: built.doors.length, styles: built.doors.map((d) => [d.style, Math.round(d.x), Math.round(d.z), +d.turn.toFixed(2)]), drawn: built.all.map((m) => m.count ?? m.geometry.attributes.position?.count ?? 0) },
  };
}
