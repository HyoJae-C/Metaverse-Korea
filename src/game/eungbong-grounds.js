// Eungbongsan (응봉산) at the all-1/4 size (?scale=quarter): what you see there
// (its land and houses are put into the map by game/quarter-places-east.js;
// tools/seoul-city/build_eungbong.py made the numbers). The hill with its bare
// rock and its ways up, trees (game/park-grounds.js) and the forsythias it is
// known for. The pavilion on its top and the climbing wall wait for pictures.
import * as THREE from 'three';
import { SEASON, leafColor, leafHash } from '../core/season.js';
import { addSnowCover } from '../core/snow-cover.js';
import { buildParkGrounds } from './park-grounds.js';
import { heightOn, hillMeshes } from './place-hills.js';

const BLOOM = '#f6cf2a', NEAR = 120; // m: past it no bush is drawn

// One bush, about 0.5 m high (2 m really): long twigs that arch out and hang. w: a twig's width.
function spray(w) {
  const p = [], n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (i % 3) * 0.25, r = 0.42 + (i % 4) * 0.09, h = 0.36 + (i % 3) * 0.09, c = Math.cos(a), s = Math.sin(a);
    const at = (d, y, side) => [c * d - s * side, y, s * d + c * side];
    const l = at(0.05, 0, -w / 2), k = at(0.05, 0, w / 2), L = at(r * 0.55, h, -w / 2), K = at(r * 0.55, h, w / 2), tip = at(r, h * 0.55, 0);
    p.push(...l, ...k, ...L, ...k, ...K, ...L, ...L, ...K, ...tip);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  // lit from above like the ground: thin blades would else flicker dark and light
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group(), y = heightOn(data.hills);
  group.name = 'eungbong';
  const park = buildParkGrounds({ scene: group, real: data, y, lowSpec });
  group.add(...hillMeshes(data.hills, y, { cell: 2, rocks: data.rocks }));

  // Forsythias: yellow in spring, bare twigs in winter.
  const at = [];
  for (let i = 0; i < data.bushes.length; i += 2) if (!lowSpec || leafHash(data.bushes[i], 9) < 0.7) at.push([data.bushes[i], data.bushes[i + 1]]);
  const bushes = new THREE.InstancedMesh(spray(SEASON === 'winter' ? 0.055 : 0.24), addSnowCover(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), at.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  at.forEach(([x, z], i) => {
    const h = leafHash(x, z);
    o.position.set(x, y(x, z) - 0.05, z); o.rotation.y = h * 6.28; o.scale.setScalar(0.75 + leafHash(z, x) * 0.6); o.updateMatrix();
    bushes.setMatrixAt(i, o.matrix);
    bushes.setColorAt(i, SEASON === 'spring' ? c.set(BLOOM) : c.copy(leafColor('#7da04e', h)));
  });
  bushes.name = 'eungbong-forsythias'; bushes.matrixAutoUpdate = false; bushes.receiveShadow = !lowSpec;
  group.add(bushes);

  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group,
    update(p, dt) {
      const far = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
      group.visible = far < 520;
      if (!group.visible) return;
      bushes.visible = far < NEAR;
      park.update(p, dt);
    },
  };
}
