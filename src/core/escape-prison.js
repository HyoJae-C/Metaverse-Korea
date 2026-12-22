// The Itaewon escape room (이태원 방탈출): 「강철교도소: 새벽 5시 점호」, a
// made-up modern prison (no real one's name, mark or plan; nothing to do
// with Seodaemun Prison). One scene holds every place of the game, apart from
// each other, and the game moves me between them (a lifted tile, a drain, a
// door, a manhole; game/escape-prison-ui.js):
//   the lobby       the visiting-room counter, the record board
//   cell 304        the bunk, the toilet, the rules board, the tally under
//                   the bed, the loose tile; through its bars, the block
//   the tunnel      the last inmate's hole: dug by hand, crawled along. Drawn
//                   as a cut-away trench: its roof faces only down, so the
//                   camera above looks in (a camera in a 0.8 m hole sees nothing)
//   the laundry     washers, the uniform rail, the roster
//   the workshop    the bench and the vice, the hooks, the patrol sheet
//   the guard room  the corridor clock, the key board, the head guard's desk
//   the sewer       two channels, crawled at its narrow end
//   the yard        the wall, the wire, the searchlight
// The things the puzzles hang on are the close-ups' own models
// (game/escape-prison-models.js), baked into a few meshes; the parts that
// move with the game are kept apart and moved here (escape.set). The rules:
// core/escape-prison-rules.js. Loaded with the room builder
// (core/interior.js), not in the first download.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './cathedral-hall.js';
import { PRISON_MODELS } from '../game/escape-prison-models.js';
import { COUNTER_H } from './counter-face.js';
import { searchlight } from './escape-prison-rules.js';

export const ROOM_ESCAPE_PRISON = { w: 170, d: 46, h: 3.4 };

const H = 3.4, Z0 = 23, DOOR_W = 1.6, DOOR_H = 2.3;
// The places: [x1, x2, z1, z2] (z1 north). The camera and I stay inside the one I am in.
export const ZONES = {
  lobby: [-5, 5, 16, Z0], cell: [-2.4, 2.4, 11, 16], block: [2.4, 7, 9, 16],
  tunnel: [-30.6, -29.4, -7, 7],
  laundry: [-54, -46, 0, 6], workshop: [-54, -46, -7, 0],
  corridor: [22, 34, -2, 0.6], guard: [26, 32, 0.6, 5],
  sewer: [50, 58, -7, 7], pipe: [53.4, 54.6, -14, -7],
  yard: [72, 82, -6, 6],
};
// What I am while in a place: crawling (the tunnel, the sewer's pipe).
export const CRAWL = new Set(['tunnel', 'pipe']);
// The places that see each other through a door or bars (one dark box round each set).
export const SEEN_TOGETHER = [['lobby', 'cell', 'block'], ['tunnel'], ['laundry', 'workshop'], ['corridor', 'guard'], ['sewer', 'pipe'], ['yard']];
// The tunnel's dirt: how far the face stands from its start (it falls back as I dig).
export const FACE_Z = [2.6, 6.4];

export const PRISON_LAYOUT = {
  zones: ZONES, walls: [16],
  desk: { x: 3.6, z: 20.4 }, out: { x: 0, z: 19.4 },
  in: { x: 0, z: 14.6 },
  // Where each way sets me down (game/escape-prison-ui.js moves me).
  ways: {
    tunnel: { x: -30, z: -6.3, ry: 0 }, cellBack: { x: -0.8, z: 13.4, ry: Math.PI },
    laundry: { x: -52.6, z: 4.8, ry: Math.PI }, tunnelBack: { x: -30, z: 6.2, ry: Math.PI },
    corridor: { x: 23, z: -0.7, ry: -Math.PI / 2 }, workshopBack: { x: -50, z: -6.2, ry: 0 },
    sewer: { x: 54, z: 6.2, ry: Math.PI }, guardBack: { x: 30.6, z: 1.6, ry: 0 },
    yard: { x: 77, z: 3.6, ry: Math.PI }, pipeBack: { x: 54, z: -13.4, ry: 0 },
  },
  props: [
    // the lobby (before the game)
    { id: 'board', x: -4.6, z: 19 }, { id: 'window', x: -1.8, z: 17.2 }, { id: 'dummy', x: 4.2, z: 17.6 },
    // cell 304
    { id: 'tally', x: -1.9, z: 13.4 }, { id: 'bunk', x: -1.75, z: 13.4 }, { id: 'tile', x: 0.6, z: 12.2 }, { id: 'grind', x: 1.9, z: 14.6 },
    { id: 'rules', x: 2.3, z: 12.6 }, { id: 'toilet', x: 1.7, z: 11.5 }, { id: 'bars', x: 0, z: 15.8 },
    // the tunnel
    { id: 'dig', x: -30, z: 0 }, { id: 'pipes', x: -30, z: 6.4 },
    // the laundry
    { id: 'washer', x: -47, z: 1.2 }, { id: 'washer1', x: -52.0, z: 0.6 }, { id: 'washer2', x: -53.2, z: 0.6 },
    { id: 'uniforms', x: -46.6, z: 3.6 }, { id: 'roster', x: -53.6, z: 3 }, { id: 'baskets', x: -51, z: 5.4 },
    // the workshop
    { id: 'vise', x: -47, z: -3.4 }, { id: 'hooks', x: -53.6, z: -3 }, { id: 'patrol', x: -50, z: -6.6 }, { id: 'lumber', x: -52.6, z: -5.6 }, { id: 'shopdoor', x: -46.4, z: -5.6 },
    // the corridor and the guard room
    { id: 'clock', x: 28, z: 0.45 }, { id: 'guarddoor', x: 29, z: 0.6 }, { id: 'keys', x: 26.4, z: 3 }, { id: 'desk', x: 30.4, z: 3.9 }, { id: 'manhole', x: 30.6, z: 1.6 }, { id: 'monitors', x: 31.6, z: 2.2 },
    // the sewer
    { id: 'sewer', x: 54, z: -5.6 }, { id: 'ladder', x: 54, z: -13.6 },
    // the yard
    { id: 'wall', x: 77, z: -5.4 },
  ],
};

const C = {
  floor: '#8f8a7c', paint: '#c9cbb8', paintLow: '#5d7a6a', ceil: '#3a3d40', steel: '#5c646b', steelDark: '#3c4247',
  lobbyFloor: '#6f6a5e', lobbyWall: '#d8d9cc', soil: '#6b4a2e', soilDark: '#4a321e', timber: '#7a5a38',
  laundryFloor: '#7d8a8c', laundryWall: '#dfe3dc', shopFloor: '#8a6a45', shopWall: '#b9b29a', corridorFloor: '#8c8b84', guardWall: '#c4cbd1',
  sewerWall: '#5f6458', sewerFloor: '#46493f', water: '#4c6a6c', yardFloor: '#3d4038', wall: '#a49f95', night: '#0d121c',
};

// A close-up model made into room furniture: what never moves merged per
// colour; a part named in the model (userData.part) keeps its own group so
// the game can move it; a face with a picture, glass, water stays whole.
const NO_FX = { trash: [], turns: [], pulls: [], sound() {}, tween() {}, pull() {} };
function bake(id, s = {}) {
  const src = new THREE.Group();
  PRISON_MODELS['prison-' + id](src, { open: false, ...s }, NO_FX);
  src.updateMatrixWorld(true);
  const out = new THREE.Group(), parts = {}, byKey = new Map(), loose = [];
  const partOf = (m) => { for (let o = m; o; o = o.parent) if (o.userData.part) return o; return null; };
  const inv = new THREE.Matrix4();
  src.traverse((m) => {
    if (!m.isMesh || m.userData.backdrop) return;
    const part = partOf(m), local = part ? inv.copy(part.matrixWorld).invert().multiply(m.matrixWorld) : m.matrixWorld.clone();
    if (m.material.map || m.material.transparent || m.userData.keep) { const c = new THREE.Mesh(m.geometry, m.material); c.applyMatrix4(local); loose.push([part, c]); return; }
    const key = (part?.userData.part || '') + '|' + m.material.uuid;
    if (!byKey.has(key)) byKey.set(key, { part, material: m.material, geos: [] });
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(local);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    byKey.get(key).geos.push(g);
  });
  const holder = (part) => {
    if (!part) return out;
    const name = part.userData.part;
    if (!parts[name]) { const g = new THREE.Group(); part.matrixWorld.decompose(g.position, g.quaternion, g.scale); out.add(g); parts[name] = g; }
    return parts[name];
  };
  for (const { part, material, geos } of byKey.values()) holder(part).add(new THREE.Mesh(mergeGeometries(geos), material));
  for (const [part, c] of loose) holder(part).add(c);
  const box = new THREE.Box3().setFromObject(out), wrap = new THREE.Group();
  out.position.y = -box.min.y;
  wrap.add(out);
  return { root: wrap, parts, size: box.getSize(new THREE.Vector3()) };
}

export function buildEscapePrison(store, ROOM, EXIT) {
  const L = PRISON_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0d10');
  scene.add(new THREE.HemisphereLight(0xeef2f5, 0x3a3f44, 1.3), new THREE.AmbientLight(0xfff3e0, 0.35));
  const colliders = [];
  const block = (x, z, sx, sz, off) => { const c = { p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) }; colliders.push(c); return c; };
  // A wall round a place, with gaps: [side, from, to, off?] (side n/s: along x; e/w: along z).
  const fence = ([x1, x2, z1, z2], gaps = []) => {
    for (const side of ['n', 's', 'w', 'e']) {
      const along = side === 'n' || side === 's', a0 = along ? x1 : z1, a1 = along ? x2 : z2, at = side === 'n' ? z1 : side === 's' ? z2 : side === 'w' ? x1 : x2;
      let from = a0;
      for (const [, g0, g1, off] of [...gaps.filter((g) => g[0] === side).sort((p, q) => p[1] - q[1]), [side, a1, a1]]) {
        if (g0 > from) { const mid = (from + g0) / 2, len = g0 - from; if (along) block(mid, at, len, 0.3); else block(at, mid, 0.3, len); }
        if (off && g1 > g0) { const mid = (g0 + g1) / 2, len = g1 - g0; if (along) block(mid, at, len, 0.3, off); else block(at, mid, 0.3, len, off); }
        from = g1;
      }
    }
  };
  const state = {
    open: false, tile: false, dummy: false, dug: 0, washer: false, carved: false, guard: false, drawer: false, manhole: false,
    door: false, out: false, patrol: 0, dark: null, siren: false, steps: 3, order: null, roster: null, uniforms: null, cuts: null,
  };
  const b = new Batch();
  const room = ([x1, x2, z1, z2], floor, wall, ceil, h = H, holes = {}) => {
    const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor, cx, 0, cz);
    if (ceil) b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), ceil, cx, h, cz);
    const across = (z, ry, hole) => {
      if (!hole) { b.add(new THREE.PlaneGeometry(w, h), wall, cx, h / 2, z, { ry }); return; }
      const [a0, a1, top] = hole;
      for (const [p0, p1, y0, y1] of [[x1, a0, 0, h], [a1, x2, 0, h], [a0, a1, top, h]]) if (p1 > p0 && y1 > y0) b.add(new THREE.PlaneGeometry(p1 - p0, y1 - y0), wall, (p0 + p1) / 2, (y0 + y1) / 2, z, { ry });
    };
    across(z1, 0, holes.n);
    across(z2, Math.PI, holes.s);
    b.add(new THREE.PlaneGeometry(d, h), wall, x1, h / 2, cz, { ry: Math.PI / 2 });
    b.add(new THREE.PlaneGeometry(d, h), wall, x2, h / 2, cz, { ry: -Math.PI / 2 });
  };
  // A band of darker paint at hand height and a skirting, round a place's walls.
  // (gaps: { s: [a, b] } leaves a doorway on that side bare)
  const dado = ([x1, x2, z1, z2], color, hh = 1.1, gaps = {}) => {
    const d = z2 - z1, cz = (z1 + z2) / 2, G = 0.015;
    for (const [side, z] of [['n', z1 + G], ['s', z2 - G]]) {
      const g = gaps[side], runs = g ? [[x1 + 0.02, g[0]], [g[1], x2 - 0.02]] : [[x1 + 0.02, x2 - 0.02]];
      for (const [a, c] of runs) if (c - a > 0.01) b.box(c - a, hh, 0.02, (a + c) / 2, hh / 2, z, color);
    }
    b.box(0.02, hh, d - 0.04, x1 + G, hh / 2, cz, color); b.box(0.02, hh, d - 0.04, x2 - G, hh / 2, cz, color);
  };
  const put = (id, x, z, ry = 0, y = 0, s = {}) => { const m = bake(id, s); m.root.position.set(x, y, z); m.root.rotation.y = ry; scene.add(m.root); return m; };
  const lamp = (x, z, power = 10, color = 0xfff3dc, y = H - 0.4, range = 14) => { const l = new THREE.PointLight(color, power, range); l.position.set(x, y, z); scene.add(l); return l; };
  const glow = new THREE.MeshBasicMaterial({ color: '#fff1c4' });

  // --- The lobby: a visiting room ---------------------------------------------
  room(ZONES.lobby, C.lobbyFloor, C.lobbyWall, C.ceil, H, { n: [-DOOR_W / 2, DOOR_W / 2, DOOR_H] });
  dado(ZONES.lobby, '#7d8a8c');
  fence(ZONES.lobby, [['n', -DOOR_W / 2, DOOR_W / 2, () => state.open]]);
  b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, Z0 - 0.03, { ry: Math.PI });
  // the visiting window: a counter, glass, two stools and the phones
  b.box(4.2, 0.9, 0.5, -1.8, 0.45, 16.6, C.steel); b.box(4.3, 0.05, 0.6, -1.8, 0.92, 16.6, C.steelDark);
  for (const x of [-3.2, -1.8, -0.4]) { b.box(0.04, 1.3, 0.04, x - 0.7, 1.6, 16.35, C.steelDark); b.box(0.12, 0.2, 0.08, x + 0.3, 1.2, 16.5, '#26272a'); b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), '#2f3e52', x, 0.48, 17.3); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 8), C.steelDark, x, 0.23, 17.3); }
  const lobbyGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshLambertMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.3, depthWrite: false }));
  lobbyGlass.position.set(-1.8, 1.6, 16.35); lobbyGlass.rotation.y = Math.PI; scene.add(lobbyGlass);
  block(-1.8, 16.6, 4.3, 0.6);
  // the front desk, the record board, a mannequin in the uniform of the game
  b.box(0.6, COUNTER_H, 2.0, L.desk.x, COUNTER_H / 2, L.desk.z, '#2f3e52'); b.box(0.7, 0.04, 2.1, L.desk.x, COUNTER_H, L.desk.z, '#20324a');
  block(L.desk.x, L.desk.z, 0.6, 2.0);
  b.box(0.06, 1.4, 1.8, -4.95, 1.5, 19, '#20324a'); b.box(0.04, 1.2, 1.6, -4.9, 1.5, 19, '#e8ebe4');
  for (let i = 0; i < 5; i++) b.box(0.03, 0.05, 1.2 - (i % 2) * 0.3, -4.87, 1.9 - i * 0.18, 19, i ? '#9aa3a8' : '#c9a23f');
  b.box(0.36, 0.7, 0.24, 4.2, 1.05, 17.6, '#e8e4d8'); b.box(0.3, 0.75, 0.2, 4.2, 0.37, 17.6, '#e8e4d8');
  for (let i = 0; i < 4; i++) b.box(0.37, 0.07, 0.25, 4.2, 0.78 + i * 0.17, 17.6, '#2a2a30'); // (the stripes, as the players wear them) b.add(new THREE.SphereGeometry(0.14, 12, 10), '#d9d4c8', 4.2, 1.55, 17.6);
  b.box(0.16, 0.08, 0.004, 4.2, 1.2, 17.722, '#f4f1e8');
  block(4.2, 17.6, 0.5, 0.4);
  lamp(0, 19.5, 9, 0xf4f8ff);

  // --- Cell 304 --------------------------------------------------------------------
  const [cx1, cx2, cz1, cz2] = ZONES.cell;
  room(ZONES.cell, '#9c978a', C.paint, C.ceil, 3.0, { s: [-DOOR_W / 2, DOOR_W / 2, DOOR_H] });
  dado(ZONES.cell, C.paintLow);
  fence(ZONES.cell, [['s', -DOOR_W / 2, DOOR_W / 2, () => state.open]]);
  // the barred door and the bars along the front: the block beyond, dim
  const bars = new THREE.Group();
  for (let x = -DOOR_W / 2 + 0.08; x < DOOR_W / 2; x += 0.16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, DOOR_H, 8), new THREE.MeshLambertMaterial({ color: C.steel })); m.position.set(x, DOOR_H / 2, 0); bars.add(m); }
  for (const y of [0.1, 1.1, DOOR_H - 0.1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, 0.06, 0.05), new THREE.MeshLambertMaterial({ color: C.steelDark })); m.position.set(0, y, 0); bars.add(m); }
  const barHinge = new THREE.Group();
  barHinge.position.set(-DOOR_W / 2, 0, cz2 - 0.05);
  bars.position.x = DOOR_W / 2;
  barHinge.add(bars);
  scene.add(barHinge);
  // the window high on the north wall: bars against the night
  b.box(0.9, 0.5, 0.04, 0.6, 2.35, cz1 + 0.03, '#141a26', { basic: true });
  for (let i = 1; i < 5; i++) b.box(0.03, 0.5, 0.05, 0.6 - 0.45 + i * 0.18, 2.35, cz1 + 0.05, C.steel);
  const bunk = put('bunk', -1.75, 13.4, Math.PI / 2);
  const bunkMade = put('bunk', -1.75, 13.4, Math.PI / 2, 0, { open: true });
  block(-1.75, 13.4, 0.85, 1.95);
  put('tally', cx1 + 0.06, 13.4, Math.PI / 2, 0.05);
  const tile = put('tile', 0.6, 12.2);
  block(0.6, 12.2, 0.4, 0.4, () => !state.tile);
  put('grind', 1.9, 14.6, -Math.PI / 2);
  block(1.9, 14.6, 0.8, 1.4);
  put('rules', cx2 - 0.03, 12.6, -Math.PI / 2, 1.1);
  // the steel toilet and basin in the corner
  b.box(0.42, 0.42, 0.5, 1.75, 0.21, 11.4, '#a9b1b7'); b.add(new THREE.CylinderGeometry(0.2, 0.18, 0.06, 16), '#c9cfd3', 1.75, 0.45, 11.45);
  b.box(0.5, 0.06, 0.36, 0.95, 0.85, 11.2, '#a9b1b7'); b.box(0.05, 0.12, 0.05, 0.95, 0.95, 11.06, C.steelDark);
  block(1.6, 11.4, 1.4, 0.6);
  // a bulb in a cage
  b.add(new THREE.SphereGeometry(0.09, 10, 8), '#fff1c4', 0, 2.88, 13.4, { basic: true });
  lamp(0, 13.4, 7, 0xfff0d0, 2.6, 8);
  // the block beyond the bars: a gallery rail, other doors, dim
  room(ZONES.block, '#5d5a52', '#7c8178', null, 3.0);
  for (let z = 10; z < 16; z += 1.6) b.box(0.05, 1.0, 0.05, 6.2, 0.5, z, C.steelDark);
  b.box(0.05, 0.05, 7, 6.2, 1.0, 12.5, C.steelDark);
  for (const z of [10.2, 12.4]) { for (let x = 3; x < 5.6; x += 0.16) b.add(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 6), C.steel, x, 1.1, z); }
  fence(ZONES.cell, []);

  // --- The tunnel: a trench seen from above ------------------------------------------
  const [tx1, tx2, tz1, tz2] = ZONES.tunnel;
  b.add(new THREE.PlaneGeometry(tx2 - tx1, tz2 - tz1).rotateX(-Math.PI / 2), C.soilDark, -30, 0, 0);
  for (const sx of [tx1, tx2]) b.box(0.6, 0.9, tz2 - tz1, sx + (sx < -30 ? -0.3 : 0.3), 0.45, 0, C.soil); // (low: the camera beside me looks over them)
  b.box(tx2 - tx1 + 1.2, 1.2, 0.6, -30, 0.6, tz2 + 0.3, C.soil); // the end under the laundry
  b.box(tx2 - tx1 + 1.2, 1.2, 0.6, -30, 0.6, tz1 - 0.3, C.soil); // the end under the cell
  // its roof: planks that face only down (the camera above sees through them)
  const roof = new THREE.MeshLambertMaterial({ color: C.timber, side: THREE.BackSide });
  for (let z = tz1 + 0.6; z < tz2; z += 1.4) {
    b.box(0.08, 0.8, 0.08, tx1 + 0.05, 0.4, z, C.timber); b.box(0.08, 0.8, 0.08, tx2 - 0.05, 0.4, z, C.timber);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(tx2 - tx1, 0.5).rotateX(-Math.PI / 2), roof); p.position.set(-30, 0.82, z); scene.add(p);
  }
  // the old hole's start: a candle stub, the scrape marks, light from the tile above
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), '#efe6cf', -29.8, 0.03, -6.6);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.25, depthWrite: false }));
  shaft.position.set(-30, 0.01, -6.4); scene.add(shaft);
  // where the corridor lies overhead: light through a grate, and feet passing
  const grates = [-2, 3].map((z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0.35, depthWrite: false })); m.position.set(-30, 0.012, z); scene.add(m); return m; });
  const feet = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.4, depthWrite: false }));
  feet.position.set(-30, 0.014, 3); scene.add(feet);
  const dig = put('dig', -30, FACE_Z[0], Math.PI);
  const pipes = put('pipes', -30, 6.5, Math.PI, 0.3);
  pipes.root.scale.setScalar(0.5);
  lamp(-30, -5.6, 2.5, 0xffe2b0, 0.7, 4);
  lamp(-30, 4.8, 3, 0xffe2b0, 0.7, 5);
  const tunnelEnd = block(-30, FACE_Z[0], 1.2, 0.3, () => state.dug >= 1);
  void tunnelEnd;
  fence(ZONES.tunnel, []);
  // Each place shows only itself (and the places it opens on): a dark box round it,
  // seen from inside only and shown only while I am in it. Without it the camera,
  // over the low walls and the open trench, saw the other places standing in the dark.
  const earth = new THREE.MeshBasicMaterial({ color: '#100c08', side: THREE.BackSide }); // (underground)
  const dark = new THREE.MeshBasicMaterial({ color: C.night, side: THREE.BackSide }); // (the night, as before)
  const under = {};
  for (const group of SEEN_TOGETHER) {
    const zs = group.map((k) => ZONES[k]), x1 = Math.min(...zs.map((z) => z[0])), x2 = Math.max(...zs.map((z) => z[1])), z1 = Math.min(...zs.map((z) => z[2])), z2 = Math.max(...zs.map((z) => z[3]));
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1 + 9, 14, z2 - z1 + 5), group.some((k) => CRAWL.has(k)) ? earth : dark);
    m.position.set((x1 + x2) / 2, 7 - 0.06, (z1 + z2) / 2); m.visible = false; scene.add(m);
    for (const k of group) under[k] = m;
  }

  // --- The laundry and the workshop ---------------------------------------------------
  const DOOR_LW = [-50.8, -49.2, DOOR_H];
  room(ZONES.laundry, C.laundryFloor, C.laundryWall, C.ceil, 3.0, { n: DOOR_LW });
  room(ZONES.workshop, C.shopFloor, C.shopWall, C.ceil, 3.0, { s: DOOR_LW });
  dado(ZONES.laundry, '#7d8a8c');
  fence(ZONES.laundry, [['n', DOOR_LW[0], DOOR_LW[1]]]);
  fence(ZONES.workshop, [['s', DOOR_LW[0], DOOR_LW[1]]]);
  // the drain I come up through, its grate set aside
  b.add(new THREE.CircleGeometry(0.34, 16).rotateX(-Math.PI / 2), '#1a1c1e', -52.6, 0.006, 5.2);
  b.box(0.5, 0.02, 0.5, -51.9, 0.01, 5.5, C.steelDark, { ry: 0.4 });
  const washer = put('washer', -47.2, 1.2, -Math.PI / 2 + 0.0);
  for (const [x, z] of [[-52.0, 0.6], [-53.2, 0.6]]) put('washer', x, z, 0);
  block(-47.4, 1.2, 1.0, 1.0); block(-52.0, 0.6, 1.0, 1.0); block(-53.2, 0.6, 1.0, 1.0); // (west of the door to the workshop, clear of it)
  const uniforms = put('uniforms', -46.5, 3.8, -Math.PI / 2, 0.55);
  block(-46.5, 3.8, 0.5, 2.4);
  put('roster', -53.95, 3, Math.PI / 2, 1.0);
  for (const [x, z] of [[-51, 5.5], [-50.2, 5.5]]) { b.add(new THREE.CylinderGeometry(0.28, 0.24, 0.5, 14), '#c9c2b0', x, 0.25, z); b.add(new THREE.SphereGeometry(0.24, 10, 8), '#e7e2d4', x, 0.5, z, { sy: 0.4 }); }
  block(-50.6, 5.5, 1.4, 0.6);
  lamp(-50, 3, 9, 0xf2f6ff, 2.6, 10);
  // the workshop: the bench and vice, lumber, the tool wall with the hook, the patrol sheet
  const vise = put('vise', -47.1, -3.4, -Math.PI / 2, 0.55);
  b.box(0.9, 0.55, 1.6, -47.1, 0.275, -3.4, '#6b4f33');
  block(-47.1, -3.4, 0.9, 1.6);
  b.box(0.05, 1.4, 2.4, -53.97, 1.5, -3, '#c9b48a');
  for (let i = 0; i < 6; i++) b.box(0.08, 0.04, 0.04, -53.9, 1.2 + (i % 3) * 0.4, -3.8 + Math.floor(i / 3) * 1.4, C.steelDark);
  const hook = new THREE.Group();
  for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI * 0.8), new THREE.MeshLambertMaterial({ color: C.steelDark })); t.rotation.y = k / 3 * Math.PI * 2; t.position.y = 0.1; hook.add(t); }
  hook.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), new THREE.MeshLambertMaterial({ color: C.steelDark })));
  hook.position.set(-53.82, 1.8, -2.4); scene.add(hook);
  put('patrol', -50, -6.97, 0, 1.0);
  for (let i = 0; i < 5; i++) b.box(0.1, 0.1, 2.2, -52.9 + i * 0.12, 0.05 + (i % 2) * 0.1, -5.6, '#a77d4c');
  block(-52.6, -5.6, 0.8, 2.2);
  lamp(-50, -3.5, 9, 0xffe8c4, 2.6, 10);
  // the door to the corridor: east wall, shut until the key
  b.box(0.08, DOOR_H, 1.0, -46.07, DOOR_H / 2, -5.6, '#5a6a72');
  b.add(new THREE.SphereGeometry(0.04, 8, 6), '#c9a23f', -46.1, 1.05, -5.25);

  // --- The corridor and the guard room ---------------------------------------------
  const DOOR_G = [28.4, 29.6, DOOR_H];
  room(ZONES.corridor, C.corridorFloor, C.paint, C.ceil, 3.0, { s: DOOR_G });
  room(ZONES.guard, '#7c8890', C.guardWall, C.ceil, 3.0, { n: DOOR_G });
  dado(ZONES.corridor, C.paintLow, 1.1, { s: DOOR_G });
  fence(ZONES.corridor, [['s', DOOR_G[0], DOOR_G[1], () => !state.guard]]);
  fence(ZONES.guard, [['n', DOOR_G[0], DOOR_G[1], () => !state.guard]]);
  const gDoor = new THREE.Group();
  gDoor.position.set(DOOR_G[0], 0, 0.6);
  const gLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, DOOR_H, 0.05), new THREE.MeshLambertMaterial({ color: '#5a6a72' }));
  gLeaf.position.set(0.6, DOOR_H / 2, 0); gDoor.add(gLeaf);
  const gKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshLambertMaterial({ color: '#c9a23f' }));
  gKnob.position.set(1.05, 1.05, -0.04); gDoor.add(gKnob);
  scene.add(gDoor);
  const clock = put('patrol', 27, -1.97, 0, 1.2);
  void clock;
  // the stairs at the corridor's end the guard goes down
  for (let i = 0; i < 6; i++) b.box(0.3, 0.12, 2.4, 33.7 - i * 0.3, -0.065 - i * 0.12, -0.7, '#7d7a72');
  b.box(0.05, 1.0, 2.6, 33.95, 0.5, -0.7, C.steelDark);
  const guardMan = new THREE.Group(); // a guard on his round: body, cap, a torch
  const gm = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); guardMan.add(m); return m; };
  gm(new THREE.BoxGeometry(0.4, 0.75, 0.25), '#8aa6c8', 0, 1.0, 0); gm(new THREE.BoxGeometry(0.34, 0.6, 0.22), '#2a3550', 0, 0.3, 0);
  gm(new THREE.SphereGeometry(0.16, 10, 8), '#e2c4a8', 0, 1.55, 0); gm(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12), '#20324a', 0, 1.68, 0);
  guardMan.position.set(25, 0, -0.9); guardMan.visible = false; scene.add(guardMan);
  put('keys', 26.03, 3, Math.PI / 2, 1.2);
  const desk = put('desk', 30.4, 4.35, Math.PI, 0.0);
  block(30.4, 4.3, 1.4, 0.7);
  // the CCTV monitors on the east wall, the corridor on them
  for (let i = 0; i < 4; i++) { b.box(0.06, 0.34, 0.46, 31.95, 1.5 + Math.floor(i / 2) * 0.38, 2.0 + (i % 2) * 0.5, '#1c1e21'); b.add(new THREE.PlaneGeometry(0.4, 0.28), '#28453a', 31.91, 1.5 + Math.floor(i / 2) * 0.38, 2.0 + (i % 2) * 0.5, { ry: -Math.PI / 2, basic: true }); }
  // the manhole in the guard room's floor
  const manhole = new THREE.Group();
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 18), new THREE.MeshLambertMaterial({ color: '#3c4247' }));
  manhole.add(mh); manhole.position.set(30.6, 0.015, 1.8); scene.add(manhole);
  b.add(new THREE.CircleGeometry(0.34, 16).rotateX(-Math.PI / 2), '#0b0d10', 30.6, 0.004, 1.8, { basic: true });
  lamp(28, -0.7, 7, 0xfff3dc, 2.6, 9);
  lamp(29, 3, 7, 0xeef4ff, 2.6, 8);

  // --- The sewer --------------------------------------------------------------------------
  room(ZONES.sewer, C.sewerFloor, C.sewerWall, '#2c2f28', 2.8, { n: [53.4, 54.6, 1.2] });
  fence(ZONES.sewer, [['n', 53.4, 54.6, () => state.out]]); // (the narrow pipe out: behind a grate until the way is found)
  const grate = new THREE.Group();
  for (let x = 53.5; x < 54.6; x += 0.14) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), new THREE.MeshLambertMaterial({ color: C.steel })); m.position.set(x, 0.6, -6.95); grate.add(m); }
  scene.add(grate);
  const water = [52, 56].map((x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 13.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: C.water, transparent: true, opacity: 0.85 })); m.position.set(x, 0.02, 0); scene.add(m); return m; });
  for (const x of [52, 56]) block(x, 0, 1.0, 13.6);
  put('sewer', 54, -6.0, 0, 0, {});
  // the ladder down from the manhole, and the narrow pipe out
  for (let i = 0; i < 7; i++) b.box(0.5, 0.03, 0.03, 54, 0.3 + i * 0.35, 6.9, C.steel);
  b.add(new THREE.PlaneGeometry(1.2, 7).rotateX(-Math.PI / 2), '#3a3c35', 54, 0, -10.5);
  for (const sx of [53.4, 54.6]) b.box(0.4, 0.8, 6.96, sx + (sx < 54 ? -0.2 : 0.2), 0.4, -10.5, '#55594d');
  b.box(1.58, 1.0, 0.4, 54, 0.5, -14.2, '#55594d');
  for (let i = 0; i < 6; i++) b.box(0.5, 0.03, 0.03, 54, 0.3 + i * 0.35, -13.85, C.steel);
  fence(ZONES.pipe, [['s', 53.4, 54.6, () => true]]);
  lamp(54, 0, 5, 0xc4e0d8, 2.4, 12);
  lamp(54, -12, 2.5, 0xc4e0d8, 0.8, 5);

  // --- The yard ---------------------------------------------------------------------------
  const [yx1, yx2, yz1, yz2] = ZONES.yard;
  b.add(new THREE.PlaneGeometry(yx2 - yx1, yz2 - yz1).rotateX(-Math.PI / 2), C.yardFloor, 77, 0, 0);
  b.box(yx2 - yx1, 5, 0.4, 77, 2.5, yz1 - 0.2, C.wall);
  for (const sx of [yx1, yx2]) b.box(0.3, 3, yz2 - yz1, sx, 1.5, 0, '#5b5d56');
  b.box(yx2 - yx1, 3, 0.3, 77, 1.5, yz2, '#5b5d56');
  for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.015, 6, 20), new THREE.MeshLambertMaterial({ color: '#9aa1a6' })); r.position.set(yx1 + 0.4 + i * 0.84, 5.2, yz1 - 0.2); r.rotation.y = Math.PI / 2; scene.add(r); }
  b.box(0.8, 7, 0.8, 81, 3.5, -5.2, '#7c776d');
  // (the lamp's beam ends on the wall's face; the bright patch there is what the last step is read from)
  const beamFrom = new THREE.Vector3(81, 7.1, -5.2), beamTo = new THREE.Vector3(), beamDown = new THREE.Vector3(0, -1, 0);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(beam);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.45, depthWrite: false }));
  spot.position.set(77, 3.7, yz1 + 0.03);
  scene.add(spot);
  b.box(0.9, 0.7, 0.5, 74, 0.35, 5.4, '#3c4247');
  fence(ZONES.yard, []);
  lamp(77, 2, 4, 0x9fb4d8, 4, 14);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ color: C.night }));
  sky.position.set(77, 9, -6.5);
  scene.add(sky);

  b.flush(scene);

  // --- What the game moves -----------------------------------------------------------
  const zoneAt = (x, z) => { for (const [k, [x1, x2, z1, z2]] of Object.entries(ZONES)) if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return k; return 'lobby'; };
  let zone = 'lobby', t = 0, doorA = 0, gA = 0;
  function tick(dt, pos) {
    t += dt;
    if (pos) zone = zoneAt(pos.x, pos.z);
    for (const k in under) under[k].visible = false;
    if (under[zone]) under[zone].visible = true;
    const k = Math.min(1, dt * 4);
    doorA += ((state.open ? 1 : 0) - doorA) * k;
    barHinge.rotation.y = doorA * 1.6;
    bunk.root.visible = !state.dummy; bunkMade.root.visible = state.dummy;
    if (tile.parts.lid) { const l = tile.parts.lid; l.position.y += ((state.tile ? 0.06 : 0.003) - l.position.y) * k; l.rotation.z += ((state.tile ? -0.5 : 0) - l.rotation.z) * k; }
    // the dug face falls back; once through, it is gone
    const fz = FACE_Z[0] + (FACE_Z[1] - FACE_Z[0]) * Math.min(1, state.dug);
    dig.root.position.z += (fz - dig.root.position.z) * k;
    dig.root.visible = state.dug < 1;
    // feet over the tunnel, now and then
    const f = (t % 9) / 9;
    feet.visible = f < 0.35;
    feet.position.z = -2.4 + f * 14;
    for (const g of grates) g.material.opacity = 0.28 + (feet.visible && Math.abs(feet.position.z - g.position.z) < 0.5 ? -0.2 : 0);
    if (washer.parts.cap) washer.parts.cap.visible = !state.washer;
    uniforms.root.visible = true;
    hook.visible = !state.hook;
    gA += ((state.guard ? 1 : 0) - gA) * k;
    gDoor.rotation.y = -gA * 1.5;
    if (desk.parts.drawer) desk.parts.drawer.position.z += ((state.drawer ? 0.85 : 0.33) - desk.parts.drawer.position.z) * k;
    manhole.position.x = 30.6 + (state.manhole ? 0.8 : 0);
    grate.position.y += ((state.out ? 1.15 : 0) - grate.position.y) * k;
    // the guard's round: four minutes a round, the last two down the stairs (state.patrol: 0..1 of a round)
    const p = state.patrol;
    guardMan.visible = p < 0.5;
    guardMan.position.x = 22.6 + (p < 0.5 ? p * 2 * 11 : 11);
    guardMan.rotation.y = -Math.PI / 2;
    // the searchlight sweeps the wall, never one stretch of it (state.dark)
    const l = searchlight(t, state.dark);
    beam.visible = spot.visible = l.on;
    spot.position.x = yx1 + l.x * (yx2 - yx1);
    beamTo.copy(spot.position).sub(beamFrom);
    beam.scale.y = beamTo.length();
    beam.position.copy(beamFrom).addScaledVector(beamTo, 0.5);
    beam.quaternion.setFromUnitVectors(beamDown, beamTo.normalize());
    for (const w of water) w.material.opacity = 0.8 + Math.sin(t * 2) * 0.05;
    void vise; void glow;
  }
  tick(1, null);

  // (a place I crawl along is narrower than the camera's least distance: there it may stand over the earth beside it)
  const inZone = (x, z) => { const [x1, x2, z1, z2] = ZONES[zone], w = CRAWL.has(zone) ? -1.8 : 0.3; return x > x1 + w && x < x2 - w && z > z1 + 0.3 && z < z2 - 0.3; };
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => !inZone(x, z),
    pace: (p) => (CRAWL.has(zoneAt(p.x, p.z)) ? 0.45 : 1), // (crawling: main.js walks me slower)
    clerk: { x: L.desk.x + 0.9, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors: [] },
    tick,
    escape: {
      layout: L, zoneAt,
      set(next) { for (const k in next) if (next[k] !== undefined) state[k] = next[k]; },
    },
  };
}
