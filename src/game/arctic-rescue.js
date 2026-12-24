// The elves' rescue team (Yozi 12-24 "치이면 엘프 구조대가 와서 데려가는 건 어때?"):
// whoever the giant elk hits is thrown through the air and sits dazed on the
// snow; two elves come running with the stretcher sled, lay them on it and run
// off with it. Everyone in the village sees it: the victim's own screen says
// so (st.ek of 10 or more) and each screen plays the same show round them.
// When and how far: core/arctic-elk.js rescueAt.
import * as THREE from 'three';
import { Batch } from '../core/cathedral-hall.js';
import { frame, stretcherSled } from '../core/arctic-houses.js';
import { rescueAt, rescueWay } from '../core/arctic-elk.js';

const BED = 0.46, LIE = -0.09, BACK = 0.25, PULL = 1.75; // the stretcher's top; a lying body's own spot on it (it is laid out for a hospital bed, 0.55 m up: kaykit2.js `lie`) and towards the pillow; how far ahead of it the elves run

// makeNpc(name, look): as in main.js; look: an elf's; name(): the team's name tag.
export function createRescue({ makeNpc, placeLabels, look, name, bell }) {
  const teams = [], shows = new Map(); // by player id
  const o3 = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  function makeTeam() {
    const g = new THREE.Group(), b = new Batch(), cover = new THREE.Group(), cb = new Batch();
    stretcherSled(frame(b, 0, 0));
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.018, 0.018, PULL - 0.6, 5).rotateX(Math.PI / 2 - 0.22), '#8a5a34', s * 0.34, 0.5, 0.95 + (PULL - 0.6) / 2); // the ropes
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), '#6b4327', 0.42, 0.75, -0.9); // a lantern on a pole
    b.add(new THREE.SphereGeometry(0.13, 12, 8), '#ff5a4a', 0.42, 1.36, -0.9, { basic: true }); b.add(new THREE.ConeGeometry(0.16, 0.12, 8), '#f8fbff', 0.42, 1.5, -0.9);
    b.flush(g);
    // The blanket over the patient, tucked in once they are aboard.
    cb.add(new THREE.CapsuleGeometry(0.3, 0.75, 5, 14).rotateX(Math.PI / 2).scale(1.18, 0.62, 1), '#2f9a62', 0, BED + 0.14, 0.38);
    for (const z of [0.05, 0.4, 0.75]) cb.add(new THREE.CapsuleGeometry(0.305, 0.02, 4, 14).rotateX(Math.PI / 2).scale(1.18, 0.63, 0.12), '#fdf6e8', 0, BED + 0.14, z);
    cb.flush(cover); g.add(cover);
    const elves = ['coral', 'navy'].map((shirt, i) => { const n = makeNpc(name(), { ...look, shirt, hair: i ? 'espresso' : 'chestnut' }); n.labelY = 1.75; n.tag.style.display = 'none'; return n; });
    const snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshLambertMaterial({ color: '#f6faff', transparent: true, opacity: 0.8 }), 14);
    snow.frustumCulled = false;
    return { g, cover, elves, snow, used: false };
  }
  const show = (T, scene) => { T.used = true; scene.add(T.g, T.snow, ...T.elves.map((n) => n.ch.root)); };
  const hide = (T) => { T.used = false; T.g.removeFromParent(); T.snow.removeFromParent(); for (const n of T.elves) { n.ch.root.removeFromParent(); n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } };
  // A cloud of snow where the sled comes out of the dark and goes back into it.
  function cloud(T, x, z, k) {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = (0.4 + (i % 5) * 0.3) * (0.5 + k);
      if (k >= 1) { T.snow.setMatrixAt(i, none); continue; }
      o3.position.set(x + Math.cos(a) * r * 1.4, 0.2 + (i % 4) * 0.35 * (0.4 + k), z + Math.sin(a) * r * 1.4); o3.scale.setScalar((0.8 + (i % 3) * 0.5) * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.75))); o3.updateMatrix();
      T.snow.setMatrixAt(i, o3.matrix);
    }
    T.snow.instanceMatrix.needsUpdate = true;
  }

  return {
    // Have a team ready before anyone is hit (the characters load meanwhile).
    ready() { if (!teams.length) teams.push(makeTeam()); },
    has: (id) => shows.has(id),
    // Someone was hit at (x, z), thrown towards ry. root: their character.
    start({ id, root, x, z, ry, scene, colliders, home }) {
      if (shows.has(id)) return;
      let T = teams.find((q) => !q.used);
      if (!T) teams.push(T = makeTeam());
      const at = { x: x + Math.sin(ry) * 2.8, z: z + Math.cos(ry) * 2.8 };
      shows.set(id, { T, root, x, z, ry, scene, t: 0, t0: performance.now(), rang: 0, at, way: rescueWay(at.x, at.z, home, colliders) });
      show(T, scene); T.g.visible = false; for (const n of T.elves) n.ch.root.visible = false;
      cloud(T, 0, 0, 1);
    },
    // Each frame. Puts everyone hit where they are in the show; mine(R, pos, ry): my own.
    tick(dt, myId, camera, w, h, mine) {
      const now = performance.now();
      for (const [id, s] of shows) {
        s.t = (now - s.t0) / 1000; // (the real clock: a slow phone's show ends when everyone's does)
        const R = rescueAt(s.t, s.way.len), { T, way, at } = s, ux = Math.sin(way.ry), uz = Math.cos(way.ry);
        if (R.over || !s.scene) { hide(T); shows.delete(id); continue; }
        const on = R.sled != null, sx = at.x + ux * (R.sled ?? 0), sz = at.z + uz * (R.sled ?? 0), sry = way.ry + Math.PI * (1 - R.turn);
        T.g.visible = on;
        T.g.position.set(sx, 0, sz); T.g.rotation.y = sry;
        T.cover.visible = R.phase === 'go';
        T.elves.forEach((n, i) => {
          const side = i ? 0.42 : -0.42, r = n.ch.root;
          r.visible = on;
          r.position.set(sx + Math.sin(sry) * PULL + Math.cos(sry) * side, 0, sz + Math.cos(sry) * PULL - Math.sin(sry) * side); r.rotation.y = sry;
          n.ch.animate(dt, on ? (R.phase === 'load' ? 0.4 : 1) : 0);
          if (on && !i) placeLabels(n, camera, w, h); else n.tag.style.display = 'none';
        });
        cloud(T, at.x + ux * way.len, at.z + uz * way.len, R.puff);
        if (on && s.t > s.rang) { s.rang = s.t + 0.42; bell(Math.max(0, 1 - Math.hypot(camera.position.x - sx, camera.position.z - sz) / 30)); }
        // The one who was hit: in the air, down, over onto the stretcher (lying down, Yozi 12-25), away.
        const lx = sx - Math.sin(sry) * BACK, lz = sz - Math.cos(sry) * BACK;
        let x = at.x, y = 0, z = at.z, ry = s.ry + Math.PI;
        if (R.phase === 'air') { x = s.x + (at.x - s.x) * R.k; z = s.z + (at.z - s.z) * R.k; y = Math.sin(R.k * Math.PI) * 1.7; }
        else if (R.phase === 'load') { x += (lx - x) * R.k; z += (lz - z) * R.k; y = LIE * R.k + Math.sin(R.k * Math.PI) * 0.7; ry += Math.atan2(Math.sin(sry - ry), Math.cos(sry - ry)) * R.k; }
        else if (R.phase === 'go') { x = lx; z = lz; y = LIE; ry = sry; }
        const root = s.root;
        if (root.parent === s.scene) { root.position.set(x, y, z); root.rotation.y = ry; }
        if (id === myId) mine(R, x, y, z, ry);
      }
    },
    clear() { for (const s of shows.values()) hide(s.T); shows.clear(); },
    drop(id) { const s = shows.get(id); if (s) { hide(s.T); shows.delete(id); } },
    dispose() { this.clear(); for (const T of teams) for (const n of T.elves) n.tag.remove(); teams.length = 0; },
    _shows: shows,
  };
}
