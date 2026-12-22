// The flags of the world over Itaewon's World Food Street, all year round
// (Yozi 2026-12-22: "how about flags of all nations somewhere like Itaewon,
// apart from Christmas?"). Rows of small flags on cords from wall to wall,
// halfway between the Christmas strings (core/xmas-streets.js flagLines).
// One mesh for all of it; the picture (48 flags, 8 across, from flag-icons,
// MIT licence, (c) 2013 Panayiotis Lipiridis) downloads when you come near.
//
// game: { scene, map }
import * as THREE from 'three';
import { flagLines, onString } from '../core/xmas-streets.js';

const COLS = 8, ROWS = 6, W = 0.68, H = 0.51, GAP = 0.86; // a flag's size and the distance between two (m)
const NEAR = 170; // m

export function createWorldFlags(game) {
  const lines = flagLines(game.map);
  if (!lines.length) return { update() {}, state: () => null };
  const middle = onString(lines[lines.length >> 1], 0.5);
  let group = null, flags = 0;

  function build() {
    const pos = [], uv = [], cord = [];
    for (const line of lines) {
      // (their fronts face south, to whoever comes in from Itaewon-ro)
      const l = line.a[0] < line.b[0] ? line : { ...line, a: line.b, b: line.a };
      const len = Math.hypot(l.b[0] - l.a[0], l.b[2] - l.a[2]), n = Math.floor((len - 0.6) / GAP), half = W / 2 / len;
      const p = (k) => onString(l, k);
      for (let i = 0; i < 12; i++) cord.push(...p(i / 12), ...p((i + 1) / 12));
      for (let i = 0; i < n; i++) {
        const k = 0.5 + ((i - (n - 1) / 2) * GAP) / len, [ax, ay, az] = p(k - half), [bx, by, bz] = p(k + half);
        const f = flags++ % (COLS * ROWS), e = 0.004; // (e: off the neighbour's edge in the picture)
        const u0 = (f % COLS) / COLS + e, u1 = (f % COLS + 1) / COLS - e, v1 = 1 - Math.floor(f / COLS) / ROWS - e, v0 = 1 - (Math.floor(f / COLS) + 1) / ROWS + e;
        pos.push(ax, ay - H, az, bx, by - H, bz, bx, by, bz, ax, ay - H, az, bx, by, bz, ax, ay, az);
        uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      }
    }
    const buf = (list, size) => new THREE.Float32BufferAttribute(list, size);
    const tex = new THREE.TextureLoader().load((import.meta.env?.BASE_URL || '/') + 'assets/flags/world.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const geo = new THREE.BufferGeometry().setAttribute('position', buf(pos, 3)).setAttribute('uv', buf(uv, 2));
    geo.computeVertexNormals();
    group = new THREE.Group();
    group.name = 'world-flags';
    group.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.3 })),
      new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', buf(cord, 3)), new THREE.LineBasicMaterial({ color: '#e8e2d4' })));
    game.scene.add(group);
  }

  return {
    update(p, street) {
      const on = street && Math.hypot(p.x - middle[0], p.z - middle[2]) < NEAR;
      if (on && !group) build();
      if (group) group.visible = on;
    },
    state: () => ({ rows: lines.length, flags, shown: !!group?.visible }),
  };
}
