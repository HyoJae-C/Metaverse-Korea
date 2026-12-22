// Christmas on the street trees (Yozi 2026-12-03; which trees and when:
// core/xmas-trees.js). Baubles hang from the bare winter trees' twig tips
// and a string of lights runs along their limbs (core/bare-tree.js); the
// biggest get a star in phase 2. Three instanced meshes for everything,
// filled only with the dressed trees near you. Downloaded a few seconds
// after the game starts, and only in December, in winter.
//
// game: { scene, crowns (world.js treeCrowns), shops ([x, z] doors),
// dark() 0-1, flat(x, z) }
import * as THREE from 'three';
import { BARE } from '../core/season.js';
import { TIPS, limbPoints } from '../core/bare-tree.js';
import { xmasPhase, pickTrees, dressedAt, dressFor, hash } from '../core/xmas-trees.js';

const NEAR = 140; // dressed trees drawn within this many metres
const LOOK_MS = 1000; // which trees are dressed and near (not every frame)
const TWINKLE_MS = 350;
const MAX_TREES = 40; // drawn at once
const BAUBLE = { 1: ['#d8303a', '#e8b83a'], 2: ['#d8303a', '#e8b83a', '#d9dde3', '#2f8a4a', '#3a6ad8', '#c23a8a'] };
const BULB = { warm: '#ffe6a0', 2: ['#ff4a4a', '#4aff7a', '#ffd84a', '#5a9cff', '#ffe6a0', '#ff7ad8'] };

function starGeometry() {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.11 : 0.27, a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025);
  g.deleteAttribute('uv');
  return g;
}

export function createXmasTrees(game) {
  const force = Number(new URLSearchParams(globalThis.location?.search || '').get('xmas')) || null;
  const none = { update() {}, state: () => ({ phase: 0, shown: 0 }) };
  if (!BARE || !game.crowns?.length) return none;
  let phase = xmasPhase(Date.now(), force), picked = pickTrees(game.crowns, game.shops, phase, game.flat), pickedPhase = phase;
  const lights = { round: limbPoints('round', 5), ginkgo: limbPoints('ginkgo', 5) };

  const baubles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#222222' }), MAX_TREES * 8);
  const bulbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), MAX_TREES * 24);
  const stars = new THREE.InstancedMesh(starGeometry(), new THREE.MeshBasicMaterial({ color: '#ffd24a' }), 12);
  for (const m of [baubles, bulbs, stars]) { m.count = 0; m.frustumCulled = false; m.name = 'xmas-trees'; game.scene.add(m); }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let lookAt = -1e9, twinkleAt = 0, shown = 0, bulbList = []; // bulbList: [{ i (instance), color, k }]

  // A crown's own point p in the world, for tree crown cr.
  const place = (cr, p, dy = 0) => {
    const [x, z, w, s, turn] = cr;
    v.set(p[0] * w, p[1] * s + dy, p[2] * w).applyAxisAngle(up, turn);
    return v.set(v.x + x, v.y, v.z + z);
  };

  function fill(px, pz, now) {
    let nb = 0, nl = 0, ns = 0;
    bulbList = [];
    shown = 0;
    for (const t of picked) {
      if (shown >= MAX_TREES) break;
      const cr = game.crowns[t.i];
      if (!cr || (cr[0] - px) ** 2 + (cr[1] - pz) ** 2 > NEAR * NEAR || !dressedAt(t.i, now, phase)) continue;
      shown++;
      const d = dressFor(t.i, phase, t.rank), kind = cr[5], tips = TIPS[kind];
      const cols = BAUBLE[phase];
      // (big trees, Seoul Forest's at half their real height, get bigger
      // baubles; half of them hang on the limbs, lower down where they show)
      const k = Math.min(2, Math.max(1, cr[2]));
      sc.set(k, k, k);
      for (let b = 0; b < d.baubles && nb < baubles.instanceMatrix.count; b++) {
        const pts = b % 2 ? lights[kind] : tips, at = pts[Math.floor(hash(t.i, b * 3.1) * pts.length + b * 5) % pts.length];
        baubles.setMatrixAt(nb, m4.compose(place(cr, at, -0.16 * k), q.identity(), sc));
        baubles.setColorAt(nb++, c.set(cols[Math.floor(hash(t.i + b, 1.7) * cols.length)]));
      }
      if (d.lights) {
        const pts = lights[kind], step = Math.max(1, Math.floor(pts.length / d.lights));
        for (let l = 0; l < d.lights && nl < bulbs.instanceMatrix.count; l++) {
          const p = pts[(l * step + Math.floor(hash(t.i, 2.2) * pts.length)) % pts.length];
          bulbs.setMatrixAt(nl, m4.compose(place(cr, p, -0.04), q.identity(), sc));
          const color = d.many ? BULB[2][(l + t.i) % BULB[2].length] : BULB.warm;
          bulbList.push({ i: nl, color, k: t.i * 31 + l });
          bulbs.setColorAt(nl++, c.set(color));
        }
      }
      if (d.star && ns < stars.instanceMatrix.count) {
        const top = kind === 'ginkgo' ? [0, 5.2, 0] : [0.05, 3.7, -0.04];
        stars.setMatrixAt(ns++, m4.compose(place(cr, top, 0.25 * k), q.setFromAxisAngle(up, cr[4]), sc));
      }
    }
    baubles.count = nb; bulbs.count = nl; stars.count = ns;
    for (const m of [baubles, bulbs, stars]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // Lights flicker softly, more brightly after dark.
  function twinkle(now) {
    if (!bulbList.length) return;
    const dark = game.dark?.() ?? 0, tick = Math.floor(now / TWINKLE_MS);
    for (const b of bulbList) {
      const h = hash(b.k, tick);
      bulbs.setColorAt(b.i, c.set(b.color).multiplyScalar((0.55 + dark * 0.25) + (h < 0.75 ? 0.45 : 0.1)));
    }
    bulbs.instanceColor.needsUpdate = true;
  }

  return {
    update(dt, p, street) {
      const now = Date.now();
      const on = street && phase > 0;
      for (const m of [baubles, bulbs, stars]) m.visible = on;
      if (!on && phase > 0) return;
      if (now - lookAt > LOOK_MS) {
        lookAt = now;
        phase = xmasPhase(now, force);
        if (phase !== pickedPhase) { picked = pickTrees(game.crowns, game.shops, phase, game.flat); pickedPhase = phase; }
        if (phase) fill(p.x, p.z, now);
        else { baubles.count = bulbs.count = stars.count = 0; }
      }
      if (phase && now - twinkleAt > TWINKLE_MS) { twinkleAt = now; twinkle(now); }
    },
    state: () => ({ phase, picked: picked.length, street: picked.filter((t) => !game.crowns[t.i][6]).slice(0, 6).map((t) => game.crowns[t.i].slice(0, 2).map(Math.round)), shown, baubles: baubles.count, bulbs: bulbs.count, stars: stars.count }),
  };
}
