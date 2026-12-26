// Eungbongsan (응봉산) at the all-1/4 size (?scale=quarter): what you see there
// (its land and houses are put into the map by game/quarter-places-east.js;
// tools/seoul-city/build_eungbong.py made the numbers). The hill with its bare
// rock and its ways up, trees (game/park-grounds.js) and the forsythias it is
// known for. The pavilion on its top and the climbing wall wait for pictures.
import * as THREE from 'three';
import { SEASON, leafColor, leafHash } from '../core/season.js';
import { buildParkGrounds } from './park-grounds.js';
import { heightOn, hillMeshes, tufts } from './place-hills.js';

const BLOOM = new THREE.Color('#f6cf2a'), green = new THREE.Color('#7da04e'), NEAR = 120; // m: past it no bush is drawn

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group(), y = heightOn(data.hills);
  group.name = 'eungbong';
  const park = buildParkGrounds({ scene: group, real: data, y, lowSpec });
  group.add(...hillMeshes(data.hills, y, { cell: 2, rocks: data.rocks }));

  // Forsythias, about 0.5 m high (2 m really): yellow in spring, bare twigs in winter.
  const bushes = tufts(data.bushes.filter((_, i, l) => !lowSpec || leafHash(l[i - i % 2], 9) < 0.7), y, {
    w: SEASON === 'winter' ? 0.055 : 0.24, tint: (h) => (SEASON === 'spring' ? BLOOM : leafColor(green, h)),
  });
  bushes.name = 'eungbong-forsythias';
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
