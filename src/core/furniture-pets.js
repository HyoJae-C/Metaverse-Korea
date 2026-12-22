// A dog house and a cat tower for the home (Yozi 2026-12-01: "the dog now
// and then goes into its house, the cat onto its tower"). Sold where the
// animals are: the dog house at the big dog café, the tower at the cat café.
// White and light oak, like the 화이트 무드 pieces, so they sit well in any
// room. Same format as core/furniture-shop.js:
// [id, emoji, footprint [w, d], seat, name, build(g, part, box, glow)]
// The pets at home use them (game/home-pets.js), from PET_SPOTS below.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const WHITE = '#f4f1ec', WHITE2 = '#e6e1d8', OAK = '#d8b88a', OAK2 = '#b8935f', ROPE = '#cdb38a', DARK = '#4a4038', MUSTARD = '#e0b04a';

// Where a pet rests in each piece, in the piece's own x (right), y (up) and
// z (front): `kind` is the animal it is for, `door` the floor spot in front
// that it walks to first, `spots` the places (one animal each; `nap`: it
// only sleeps there). Lying down lowers an animal 0.14 m and sitting 0.06 m
// (core/pets.js), so what it rests on is that thick.
export const PET_SPOTS = {
  'f-dog-house': { kind: 'dog', door: [0, 0.95], spots: [{ at: [0, 0.11, 0.16], nap: true }] },
  'f-bird-perch': { kind: 'bird', door: [0, 0.7], spots: [{ at: [0, 1.2, 0] }] },
  'f-bird-cage': { kind: 'bird', door: [0, 0.8], spots: [{ at: [0, 1.0, 0], nap: true }] },
  'f-cat-tower': { kind: 'cat', door: [0, 0.75], spots: [{ at: [-0.2, 1.41, 0], nap: true }, { at: [0.2, 0.99, 0] }, { at: [-0.19, 0.07, 0] }] },
};

// A house-shaped wall (flat bottom, gable top) with an optional arched doorway.
function gable(w, wall, peak, door) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, wall); s.lineTo(0, peak); s.lineTo(-w / 2, wall); s.closePath();
  if (door) {
    const [dw, dh] = door, h = new THREE.Path();
    h.moveTo(-dw / 2, 0.03); h.lineTo(-dw / 2, dh - dw / 2); h.absarc(0, dh - dw / 2, dw / 2, Math.PI, 0, true); h.lineTo(dw / 2, 0.03); h.closePath();
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 10 });
}
// A square wall with a round hole in it (the tower's little room).
function holed(size, r) {
  const s = new THREE.Shape();
  s.moveTo(-size / 2, 0); s.lineTo(size / 2, 0); s.lineTo(size / 2, size); s.lineTo(-size / 2, size); s.closePath();
  const h = new THREE.Path(); h.absarc(0, size * 0.46, r, 0, Math.PI * 2, true); s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 14 });
}

export const PET_FURNITURE = [
  ['f-dog-house', '🏠', [1.0, 1.05], false, { en: 'Dog house', ko: '강아지 집', ja: '犬小屋', zh: '狗屋' }, (g, part, box) => {
    const W = 0.9, D = 0.95, WALL = 0.56, PEAK = 0.92;
    box(0.96, 0.04, 1.0, 0, 0.02, 0, OAK); // an oak floor, a little wider than the walls
    part(gable(W, WALL, PEAK, [0.48, 0.52]), WHITE, 0, 0.04, D / 2 - 0.035); // the front, with its doorway
    part(gable(W, WALL, PEAK), WHITE, 0, 0.04, -D / 2); // the back
    for (const s of [-1, 1]) box(0.035, WALL, D, s * (W / 2 - 0.0175), 0.04 + WALL / 2, 0, WHITE);
    const run = W / 2 + 0.08, rise = PEAK - WALL, len = Math.hypot(run, rise * run / (W / 2)), tilt = Math.atan2(rise, W / 2);
    for (const s of [-1, 1]) { // the oak roof, overhanging all round
      const r = part(new THREE.BoxGeometry(len, 0.04, D + 0.14), OAK, s * run / 2, 0.04 + PEAK - (run / 2) * Math.tan(tilt) + 0.025, 0);
      r.rotation.z = -s * tilt;
    }
    box(0.07, 0.05, D + 0.16, 0, 0.04 + PEAK + 0.03, 0, OAK2); // the ridge
    box(0.74, 0.07, 0.7, 0, 0.075, -0.04, MUSTARD); // a cushion inside
    box(0.22, 0.07, 0.02, 0, 0.04 + 0.7, D / 2 + 0.008, OAK2); // a little name board over the door
    for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.04, 10, 8), OAK2, s * 0.11, 0.04 + 0.7, D / 2 + 0.008).scale.set(1, 1.25, 0.3); // (its round ends: a bone)
    part(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 16), WHITE2, 0.33, 0.065, D / 2 + 0.02); // a water bowl by the door
    part(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 16), '#9fd0e6', 0.33, 0.088, D / 2 + 0.02);
  }],
  ['f-cat-tower', '🐈', [0.95, 0.7], false, { en: 'Cat tower', ko: '캣타워', ja: 'キャットタワー', zh: '猫爬架' }, (g, part, box) => {
    box(0.9, 0.05, 0.64, 0, 0.025, 0, WHITE); // the base
    // The little room, bottom left: a white box with a round door.
    const R = 0.44, rx = -0.19;
    part(holed(R, 0.14), WHITE, rx, 0.05, R / 2 - 0.03);
    box(R, R, 0.03, rx, 0.05 + R / 2, -R / 2 + 0.015, WHITE);
    for (const s of [-1, 1]) box(0.03, R, R, rx + s * (R / 2 - 0.015), 0.05 + R / 2, 0, WHITE);
    box(R + 0.04, 0.035, R + 0.04, rx, 0.05 + R + 0.0175, 0, OAK); // its oak top, a step up
    box(R - 0.08, 0.03, R - 0.08, rx, 0.065, 0, DARK); // (dark inside)
    // Two rope posts: a short one to the middle shelf, a tall one to the bed on top.
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 12), ROPE, 0.3, 0.5, -0.12);
    box(0.44, 0.07, 0.44, 0.2, 0.955, 0, OAK); // the middle shelf (thick: a sitting cat's paws sink a little)
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 12), ROPE, rx - 0.04, 0.05 + R + 0.035 + 0.36, -0.1);
    part(new THREE.CylinderGeometry(0.28, 0.26, 0.04, 24), OAK, rx - 0.01, 1.245, 0); // the bed on top: a round oak dish…
    part(new THREE.CylinderGeometry(0.27, 0.27, 0.15, 24), WHITE2, rx - 0.01, 1.34, 0); // …a deep soft drum (a sleeping cat sinks into it)…
    part(new THREE.TorusGeometry(0.235, 0.05, 8, 24), WHITE2, rx - 0.01, 1.42, 0).rotation.x = Math.PI / 2; // …and a soft rim
    // A pompom on a string under the middle shelf.
    box(0.006, 0.2, 0.006, 0.36, 0.84, 0.16, DARK);
    part(new THREE.SphereGeometry(0.045, 10, 8), MUSTARD, 0.36, 0.72, 0.16);
  }],
  // A parrot's perch and cage (Yozi 2026-12-01: "we need a birdcage too").
  ['f-bird-perch', '🦜', [0.6, 0.6], false, { en: 'Parrot perch', ko: '앵무새 횃대', ja: 'オウムの止まり木', zh: '鹦鹉站架' }, (g, part, box) => {
    part(new THREE.CylinderGeometry(0.27, 0.29, 0.04, 24), WHITE, 0, 0.02, 0); // a round white foot
    part(new THREE.CylinderGeometry(0.022, 0.026, 1.14, 10), OAK, 0, 0.61, 0); // the oak pole
    part(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24), WHITE, 0, 0.72, 0); // a tray under the bird (seed husks fall here)…
    part(new THREE.TorusGeometry(0.24, 0.014, 6, 24), WHITE2, 0, 0.735, 0).rotation.x = Math.PI / 2; // …with a rim
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 10), OAK2, 0, 1.18, 0).rotation.z = Math.PI / 2; // the perch bar it stands on
    for (const s of [-1, 1]) { // a cup at each end: seeds and water
      part(new THREE.CylinderGeometry(0.05, 0.04, 0.05, 12), WHITE2, s * 0.26, 1.215, 0);
      part(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 12), s < 0 ? MUSTARD : '#9fd0e6', s * 0.26, 1.238, 0);
    }
    box(0.005, 0.2, 0.005, 0.15, 1.07, 0, DARK); // a toy on a string: three wooden beads and a bell
    for (const [i, c] of [MUSTARD, '#e07a5f', '#7fb7a4'].entries()) part(new THREE.SphereGeometry(0.024, 8, 6), c, 0.15, 1.08 - i * 0.045, 0);
    part(new THREE.ConeGeometry(0.022, 0.035, 8), '#d9b24a', 0.15, 0.94, 0);
  }],
  ['f-bird-cage', '🪺', [0.8, 0.8], false, { en: 'Birdcage', ko: '새장', ja: '鳥かご', zh: '鸟笼' }, (g, part, box) => {
    const R = 0.33, FLOOR = 0.62, TOP = 1.42, N = 18; // a round white cage on an oak stand, its door left open
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // four splayed oak legs
      const leg = part(new THREE.CylinderGeometry(0.02, 0.016, 0.64, 8), OAK, x * 0.25, 0.31, z * 0.25);
      leg.rotation.z = -x * 0.12; leg.rotation.x = z * 0.12;
    }
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), OAK, 0, 0.26, 0); // a shelf between them
    part(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.05, 28), WHITE, 0, FLOOR, 0); // the cage's tray…
    part(new THREE.CylinderGeometry(R - 0.01, R - 0.01, 0.006, 28), '#e9dfc8', 0, FLOOR + 0.028, 0); // …lined with paper
    const bars = [];
    const DOOR = 2; // (the bars either side of the front are left out: the doorway)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + Math.PI / 2, front = Math.min(i, N - i) < DOOR - 1 || i === 0;
      const h = front ? 0.3 : TOP - FLOOR, y = front ? TOP - 0.15 : (TOP + FLOOR) / 2;
      bars.push(new THREE.CylinderGeometry(0.006, 0.006, h, 5).translate(Math.cos(a) * R, y, Math.sin(a) * R));
    }
    for (let i = 0; i < N / 2; i++) bars.push(new THREE.TorusGeometry(R, 0.006, 5, 16, Math.PI).rotateY((i / (N / 2)) * Math.PI).translate(0, TOP, 0)); // the dome's ribs
    for (const y of [FLOOR + 0.04, TOP - 0.3, TOP]) bars.push(new THREE.TorusGeometry(R, 0.009, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0)); // hoops
    part(mergeGeometries(bars), WHITE);
    part(new THREE.SphereGeometry(0.03, 10, 8), OAK2, 0, TOP + R + 0.02, 0); // a knob on top…
    part(new THREE.TorusGeometry(0.035, 0.008, 6, 14), OAK2, 0, TOP + R + 0.075, 0); // …and a ring to carry it by
    part(new THREE.CylinderGeometry(0.016, 0.016, R * 1.8, 8), OAK2, 0, 0.98, 0).rotation.z = Math.PI / 2; // the perch inside
    part(new THREE.CylinderGeometry(0.014, 0.014, R * 1.2, 8), OAK2, 0, 1.2, -0.14).rotation.z = Math.PI / 2; // a higher one at the back
    for (const s of [-1, 1]) { // seed and water cups hung on the bars
      part(new THREE.CylinderGeometry(0.045, 0.035, 0.05, 12), WHITE2, s * (R - 0.07), FLOOR + 0.2, 0.1);
      part(new THREE.CylinderGeometry(0.037, 0.037, 0.008, 12), s < 0 ? MUSTARD : '#9fd0e6', s * (R - 0.07), FLOOR + 0.222, 0.1);
    }
    const door = []; // the door, swung open to the right
    for (let i = 0; i < 4; i++) door.push(new THREE.CylinderGeometry(0.006, 0.006, 0.48, 5).translate(i * 0.05, 0, 0));
    for (const y of [-0.24, 0.24]) door.push(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 5).rotateZ(Math.PI / 2).translate(0.075, y, 0));
    const d = part(mergeGeometries(door), WHITE, 0.115, FLOOR + 0.3, R - 0.01);
    d.rotation.y = -1.9;
  }],
];
