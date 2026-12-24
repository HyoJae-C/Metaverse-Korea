// The clubs of Itaewon at Christmas (Yozi 2026-12-24: "change all the clubs to
// a Christmas mood"). Each club has a Christmas of its own, as each street
// has: CLUB ORBIT an ice palace, BASEMENT 808 a red and gold party, HEARTBEAT
// a pink candy land. Comes with the first club you walk into in the season
// (room-kit.js xmasClub), never with the first download.
//
// One merged mesh for everything that stands and hangs, two for the bulbs
// (they take turns on the beat), one big thing turning over the dance floor
// and the snow: five draws. What stands on the floor is by the walls, clear of
// the door, the dance floor, the bar and its stools.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeSantaHat, makeElfHat } from '../core/xmas-wear.js';
import { RED, GREEN, GOLD, WHITE, ICE, paint, box, ball, bead, cone, tube, move, wreath, ribbon, snowflake, garland, gifts, snowman, cane, nutcracker, reindeer, poinsettia, gingerbread } from './xmas-doors.js';

const put = (list, k, x, y, z, turn = 0) => move(list.map((g) => g.scale(k, k, k)), x, y, z, turn);

// A tall tree for a corner, 3.6 m: four skirts, balls round each, a star.
function bigTree(leaf, tip, balls, star) {
  const out = [tube('#6a4a32', 0.16, 0.2, 0.5, 0, 0.25, 0)];
  [[1.05, 1.2, 0.95], [0.86, 1.1, 1.6], [0.64, 1.0, 2.2], [0.42, 0.9, 2.75]].forEach(([r, h, y], n) => {
    out.push(cone(leaf, r, h, 0, y, 0, 12), cone(tip, r * 0.42, h * 0.42, 0, y + h * 0.3, 0, 12));
    const many = 11 - n * 2;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * Math.PI * 2 + n * 0.4;
      out.push(ball(balls[(i + n) % balls.length], 0.1, Math.cos(a) * r * 0.92, y - h * 0.42, Math.sin(a) * r * 0.92));
    }
  });
  return [...out, bead(star, 0.24, 0, 3.4, 0)];
}
const bauble = (c, cap = GOLD) => [ball(c, 0.24, 0, 0, 0, 2), tube(cap, 0.07, 0.07, 0.09, 0, 0.26, 0)];
function candy(c) {
  const out = [ball(c, 0.2, 0, 0, 0, 2), paint(new THREE.TorusGeometry(0.2, 0.035, 5, 16), WHITE)];
  for (const s of [-1, 1]) out.push(paint(new THREE.ConeGeometry(0.16, 0.24, 8).rotateZ(s * Math.PI / 2).translate(s * 0.28, 0, 0), c));
  return out;
}
function lollipop(c) {
  const out = [tube(WHITE, 0.04, 0.04, 1.3, 0, 0.65, 0)];
  [0.42, 0.31, 0.2, 0.1].forEach((r, i) => out.push(paint(new THREE.CylinderGeometry(r, r, 0.14 + i * 0.03, 20).rotateX(Math.PI / 2).translate(0, 1.6, 0), i % 2 ? WHITE : c)));
  return out;
}
function heart(c, r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.6, r * 0.1, -r * 0.9, r * 1.2, 0, r * 0.45);
  s.bezierCurveTo(r * 0.9, r * 1.2, r * 1.6, r * 0.1, 0, -r);
  return [paint(new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.1, bevelThickness: r * 0.1, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -r * 0.15), c)];
}
const crystal = () => [[0.3, 1.6, 0, 0, 0], [0.2, 1.05, 0.32, 0.1, 0.35], [0.18, 0.85, -0.3, 0.12, -0.4], [0.15, 0.6, 0.05, 0.32, 0.1]].map(([r, h, x, z, tilt], i) => paint(new THREE.ConeGeometry(r, h, 5).rotateZ(-tilt).translate(x, h * 0.46, z), i % 2 ? WHITE : '#9fd8f6'));
// Icicles along a wall's top, from -w to w.
const icicles = (w) => Array.from({ length: Math.round(w * 4) }, (_, i, n = Math.round(w * 4)) => {
  const h = 0.3 + ((i * 7) % 5) * 0.14;
  return paint(new THREE.ConeGeometry(0.09, h, 5).rotateX(Math.PI).translate(((i + 0.5) / n) * w * 2 - w, -h / 2, 0.1), i % 2 ? ICE : WHITE);
});

// Each club: its colours ({ tiles, edge, lights } as in core/interior.js),
// tree, wall wreath, what hangs, what stands along the left wall ([half size
// of its footprint, z, geometry]), on the speakers, over the floor; led: sky,
// ground and tree colours of the LED wall.
const THEMES = {
  edm: {
    colours: { tiles: ['#2f8fff', '#e8f6ff', '#5ad1ff', '#8f9bff', '#bfeaff'], edge: '#9fe0ff', lights: [0x4aa8ff, 0xd6f0ff] },
    tree: ['#8fc6e8', '#f4fbff', ['#3f8fe0', WHITE, '#c9d6e4'], WHITE],
    wall: () => put(snowflake('#e6f6ff', 0.75), 1, 0, 0, 0.05),
    garland: [ICE, '#5aa8f0', WHITE],
    hang: (i) => (i % 2 ? snowflake('#dff3ff', 0.34) : bauble(['#4a9af0', '#dfe9f2'][(i >> 1) % 2], WHITE)),
    stands: [[0.55, -2.6, () => put(crystal(), 1.2, 0, 0, 0)], [0.6, 0, () => put(snowman(), 1.5, 0, 0, 0, Math.PI / 2 - 0.3)], [0.45, 1.7, () => put(snowman(), 1, 0, 0, 0, Math.PI / 2 + 0.3)], [0.55, 4, () => put(crystal(), 1, 0, 0, 0, 2)]],
    speaker: () => put(crystal(), 0.9, 0, 0, 0),
    big: () => [0, Math.PI / 3, -Math.PI / 3].flatMap((a) => move(snowflake('#eaf8ff', 0.8), 0, 0, 0, a)),
    bulbs: ['#ffffff', '#9fdcff'], snow: '#ffffff', led: ['#0a2a6a', '#dff2ff', '#7fc4f0'],
    extra: () => [-1, 1].flatMap((s) => move(icicles(7.6), s * 10.95, 4.55, 0, -s * Math.PI / 2)),
  },
  hiphop: {
    colours: { tiles: ['#d81f2c', '#f2b705', '#0f7a3c', '#fff1cf', '#a81420'], edge: '#ffc93a', lights: [0xff3b30, 0xffc04a] },
    tree: ['#1f6a38', '#2f8a4c', [GOLD, RED, '#ffe9a8'], '#ffd24a'],
    wall: () => put(wreath(GREEN, [RED, GOLD], RED), 2, 0, 0, 0),
    garland: [GREEN, GOLD, RED],
    hang: (i) => bauble([RED, GOLD, '#1f8a4a'][i % 3]),
    stands: [[0.45, -2.6, () => put(nutcracker(), 1.35, 0, 0, 0, Math.PI / 2)], [0.75, -0.6, () => put(gifts([[RED, GOLD], [GOLD, RED], ['#1f7a42', GOLD]]), 1.7, 0, 0, 0, Math.PI / 2)], [0.45, 1.4, () => put(poinsettia(), 1.5, 0, 0, 0)], [0.75, 3, () => put(gifts([['#1f7a42', GOLD], [RED, WHITE], [GOLD, RED]]), 1.5, 0, 0, 0, 1.2)], [0.45, 5, () => put(nutcracker(), 1.35, 0, 0, 0, Math.PI / 2)]],
    speaker: () => put(gifts([[RED, GOLD], [GOLD, RED], ['#1f7a42', GOLD]]), 1.5, -0.15, 0, 0),
    big: () => [...put(bauble('#f0b92c', '#fff0c0'), 2.7, 0, 0, 0), paint(new THREE.TorusGeometry(0.64, 0.07, 6, 28).rotateX(Math.PI / 2), RED), ...put(ribbon(RED, 3), 1, 0, 0.75, 0)],
    bulbs: ['#ffd27a', '#ff5a48'], snow: '#ffe6a8', led: ['#5a0a14', '#ffe3a0', '#1f8a4a'],
  },
  kpop: {
    colours: { tiles: ['#ff5fa8', '#ffffff', '#ff2f5f', '#8fe6d8', '#ffb3d6'], edge: '#ff9cc8', lights: [0xff6ab0, 0xfff0f6] },
    tree: ['#f48fbd', '#ffe3f0', [WHITE, '#ff3f78', '#8fe6d8'], '#fff07a'],
    wall: () => put(heart('#ff4f8f', 0.62), 1, 0, 0, 0.15),
    garland: ['#ffc4de', '#ff3f78', WHITE],
    hang: (i) => (i % 2 ? candy(['#ff4f8f', '#5fd6c4'][(i >> 1) % 2]) : heart(['#ff6aa8', '#ffffff'][(i >> 1) % 2], 0.24)),
    stands: [[0.4, -2.7, () => put(cane(), 1.7, 0, 0, 0, Math.PI / 2)], [0.45, -1.2, () => put(gingerbread(), 1.4, 0, 0, 0, Math.PI / 2)], [0.45, 0.3, () => put(lollipop('#ff4f8f'), 1, 0, 0, 0, Math.PI / 2)], [0.7, 2.1, () => put(reindeer(), 1.3, 0, 0, 0, Math.PI / 2 - 0.4)], [0.45, 3.8, () => put(lollipop('#5fd6c4'), 0.85, 0, 0, 0, Math.PI / 2)], [0.4, 5.2, () => put(cane(), 1.7, 0, 0, 0, Math.PI / 2)]],
    speaker: () => put(gingerbread(), 1.2, 0, 0, 0),
    big: () => heart('#ff3f86', 0.8),
    bulbs: ['#ff9ccb', '#ffffff'], snow: '#ffe6f2', led: ['#7a1f5a', '#ffe0ee', '#ff8fc0'],
  },
};
export const themeOf = (store) => THEMES[store.genre] || THEMES.edm;

// A garland (green in xmas-doors.js) in the club's leaf colour.
function swag(w, [leaf, ...trims]) {
  const green = new THREE.Color(GREEN), to = new THREE.Color(leaf), c = new THREE.Color();
  return garland(w, trims).map((g) => {
    const a = g.attributes.color;
    if (c.fromBufferAttribute(a, 0).getHex() === green.getHex()) for (let i = 0; i < a.count; i++) to.toArray(a.array, i * 3);
    return g;
  });
}

const STRINGS = [-2.6, 0, 2.6, 5.2]; // z of the bulb strings, wall to wall under the ceiling
const BAR_H = 0.72; // the bar's top
const LEFT = 0.95; // how far from the left wall things stand

/** Everything still, as a list of geometries, and what blocks the way. */
export function clubParts(T, { w, d, h }) {
  const list = [], blocks = [];
  const sz = -d / 2 + 1.9, cx = w / 2 - 1.4; // the stage's and the bar's middle, as in core/interior.js
  for (const s of [-1, 1]) {
    list.push(...move(bigTree(...T.tree), s * (w / 2 - 1.25), 0, -d / 2 + 1.25)); // over the corner's potted plant
    blocks.push([s * (w / 2 - 1.05), -d / 2 + 1.05, 1.7, 1.7]);
    list.push(...move(T.speaker(), s * 6.6, 2.6, sz));
  }
  list.push(...move(swag(1.55, T.garland), 0, 0.9, sz + 1.02)); // the DJ booth
  for (const z of [-1.1, 1.05, 3.2]) list.push(...move(swag(1.05, T.garland), cx - 0.46, BAR_H - 0.08, z, -Math.PI / 2)); // the bar's front
  for (const z of [-1.5, 1.5, 4.5]) list.push(...move(T.wall(), -w / 2 + 0.02, 2.7, z, Math.PI / 2), ...move(T.wall(), w / 2 - 0.02, 2.7, z, -Math.PI / 2));
  // (Nothing on the front wall: the camera looks in through it, from behind.)
  for (const [r, z, make] of T.stands) {
    list.push(...move(make(), -w / 2 + LEFT, 0, z));
    blocks.push([-w / 2 + LEFT, z, r * 2, r * 2]);
  }
  let i = 0;
  for (const z of STRINGS) {
    for (const x of [-7.5, -4.5, -1.8, 1.8, 4.5, 7.5]) {
      const drop = 0.75 + ((i * 5) % 4) * 0.12;
      list.push(...move(T.hang(i), x, h - drop, z + 0.5, i * 0.7), box('#cfd3da', 0.015, drop - 0.2, 0.015, x, h - (drop - 0.2) / 2, z + 0.5));
      i++;
    }
  }
  list.push(...(T.extra?.() || []));
  return { list, blocks };
}

// The bulbs, in two sets: every other one, and a wire for the first.
function bulbs(T, { w, h }) {
  const sets = [[], []], n = 30;
  for (const z of STRINGS) {
    const at = (k) => [(k * 2 - 1) * (w / 2 - 0.1), h - 0.12 - 0.38 * Math.abs(Math.sin(k * Math.PI * 3))];
    for (let i = 1; i < n; i++) sets[i % 2].push(ball(T.bulbs[i % 2], 0.06, ...at(i / n), z, 0));
    for (let i = 0; i < n; i++) {
      const [ax, ay] = at(i / n), [bx, by] = at((i + 1) / n);
      sets[0].push(box('#2a3a34', Math.hypot(bx - ax, by - ay), 0.02, 0.02, (ax + bx) / 2, (ay + by) / 2, z, Math.atan2(by - ay, bx - ax)));
    }
  }
  return sets;
}

// The LED wall: snow falls on a row of Christmas trees that grow with the
// music, where the equaliser's bars are the rest of the year.
export function ledPicture([sky, snow, leaf]) {
  return (g, t, kick, energy) => {
    g.fillStyle = sky; g.fillRect(0, 0, 512, 160);
    for (let k = 0; k < 17; k++) {
      const v = (Math.sin(t * 6 + k * 0.9) + Math.sin(t * 9.7 + k * 1.7) + 2) / 4, x = k * 32;
      const top = 150 - (26 + v * 86 * (0.45 + 0.55 * energy) * (0.75 + 0.25 * kick));
      g.fillStyle = leaf;
      for (const [y, r] of [[0, 9], [0.3, 13], [0.6, 17]]) {
        const y0 = top + (150 - top) * y, y1 = top + (150 - top) * Math.min(1, y + 0.45);
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x - r, y1); g.lineTo(x + r, y1); g.fill();
      }
      g.fillStyle = '#ffe066'; g.fillRect(x - 3, top - 5, 6, 6);
    }
    g.fillStyle = snow; g.fillRect(0, 148, 512, 12);
    for (let k = 0; k < 60; k++) {
      const r = 1.5 + (k % 3);
      g.fillRect((k * 83 + Math.sin(t + k) * 12 + 512) % 512, (k * 47 + t * (22 + (k % 5) * 9)) % 160, r, r);
    }
    g.fillStyle = '#ffffff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 20px system-ui, sans-serif';
    g.strokeStyle = sky; g.lineWidth = 6; g.lineJoin = 'round';
    g.strokeText('MERRY CHRISTMAS', 256, 13); g.fillText('MERRY CHRISTMAS', 256, 13);
  };
}

const FLAKES = 220;

/** Dress a club (once a room); show(false) gives it its own look back, by
 * itself when inSeason() ends while you dance. */
export function dressClub(built, store, inSeason = () => true) {
  const T = themeOf(store), room = built.room, group = new THREE.Group();
  const merged = (list) => { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); return g; };
  const { list, blocks } = clubParts(T, room);
  // A club is dark: everything glows a little in its own colour.
  const paintMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  paintMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * 0.5;'); };
  group.add(new THREE.Mesh(merged(list), paintMat));
  const lit = bulbs(T, room).map((l) => {
    const m = new THREE.Mesh(merged(l), new THREE.MeshBasicMaterial({ vertexColors: true }));
    group.add(m);
    return m.material;
  });
  const big = new THREE.Mesh(merged(T.big()), paintMat);
  big.position.set(0, room.h - 0.98, 3.6); // (above the name on the LED wall, seen from the door)
  group.add(big);
  const at = new Float32Array(FLAKES * 3);
  for (let i = 0; i < FLAKES; i++) at.set([(Math.random() - 0.5) * (room.w - 1), Math.random() * room.h, (Math.random() - 0.5) * (room.d - 1)], i * 3);
  const flakes = new THREE.BufferAttribute(at, 3);
  const flakeMat = new THREE.PointsMaterial({ color: T.snow, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false });
  flakeMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', 'if (length(gl_PointCoord - 0.5) > 0.5) discard;'); }; // (round)
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', flakes), flakeMat);
  snow.frustumCulled = false;
  group.add(snow);
  built.scene.add(group);
  built.collision?.add(blocks.map(([x, z, sx, sz]) => ({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], off: () => !group.visible })));
  // The DJ in a Santa hat, the bartender as an elf.
  const hats = [[built.clerkNpc, makeSantaHat({ color: 0xd7262e })], [built.barkeepNpc, makeElfHat({ color: 0x1f8a4a })]];
  for (const [npc, hat] of hats) npc?.ch.addProp('head', hat);

  const led = ledPicture(T.led);
  let look = 0;
  const frame = (dt, t, beat, kick) => {
    if ((look += dt) > 5) { look = 0; if (!inSeason()) { show(false); return; } }
    lit.forEach((m, i) => m.color.setScalar(beat % 2 === i ? 1 : 0.35));
    big.rotation.y = t * 0.6;
    big.scale.setScalar(1 + 0.08 * kick);
    for (let i = 0; i < FLAKES; i++) {
      let y = at[i * 3 + 1] - dt * (0.35 + (i % 5) * 0.08);
      if (y < 0) y += room.h;
      at[i * 3 + 1] = y;
      at[i * 3] += Math.sin(t + i) * dt * 0.12;
    }
    flakes.needsUpdate = true;
  };
  function show(on) {
    group.visible = on;
    for (const [, hat] of hats) hat.visible = on;
    built.club.colours(on ? T.colours : null);
    built.club.led = on ? led : null;
    built.club.frame = on ? frame : null;
  }
  show(true);
  return { show, group, blocks };
}
