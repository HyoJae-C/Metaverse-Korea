// The Myeongdong escape room (명동 방탈출): "Dr. Geum's secret study". One
// scene holds every place of the game, far apart, and the game moves me
// between them (game/escape-study-ui.js: opening a book on the reading stand):
//   the house       the front desk, the study, the reading room behind the
//                   bookcase, the room behind the fireplace
//   the album       a grey alley of old Seoul; only what was brought from the
//                   study, and three things here, have colour
//   the atlas       I stand small on the open map: six lands, five folds
//   under the map   the way the two folds open
//   the picture book  four pages, a scene each, in the order they are bound
//   the sea book    a shore, a rowing boat on a rope, a wreck
// The study's furniture is the close-ups' own (game/escape-study-models.js),
// baked into a few meshes; the parts that move with the game are kept apart
// and moved here (escape.set, from the ui's dress). The rules:
// core/escape-study-rules.js. Loaded with the room builder
// (core/interior.js), not in the first download.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { createCharacter } from './character.js';
import { STUDY_MODELS } from '../game/escape-study-models.js';
import { ALLEY, SPINE_HEX, MARKS, CREASES, PAGES, LEVELS, SHELVES } from './escape-study-rules.js';

export const ROOM_ESCAPE_STUDY = { w: 150, d: 46, h: 3.6 };

const H = 3.6, Z0 = 23, DOOR_W = 1.6, DOOR_H = 2.3;
// The places: [x1, x2, z1, z2] (z1 north). The camera and I stay inside the one I am in.
export const ZONES = {
  lobby: [-6, 6, 15, Z0], study: [-6, 6, 1, 15], reading: [-4, 4, -7, 1], vault: [-11, -6, 5, 10],
  album: [-58, -52, -11, 11], studio: [-58, -52, -16, -11],
  atlas: [-38, -18, -5, 5], under: [-31, -25, -18, -11],
  tale: [22, 34, -17, 17], hut: [25, 31, -22, -17],
  sea: [45, 65, -12, 11],
};
const LAND_W = 2.3, GAP_W = 1.0, ATLAS_X0 = -37.4; // six lands and five gaps across the atlas
export const landX = (i, folds = []) => ATLAS_X0 + LAND_W / 2 + i * (LAND_W + GAP_W) - folds.filter((f) => f < i).length * GAP_W;
const PAGE_D = 8, TALE_Z0 = 17; // the picture book's pages, south to north
export const pageZ = (slot) => TALE_Z0 - PAGE_D / 2 - slot * PAGE_D - 1;
const SPOT_X = [49.5, 55, 60.5], WRECK_Z = -7;
export const waterY = (level) => -0.62 + level * 0.2;

export const STUDY_LAYOUT = {
  zones: ZONES, walls: [15],
  desk: { x: 3.6, z: 20.4 }, out: { x: 0, z: 19.4 }, back: { x: 0, z: 19.4 },
  doors: { in: { x: 0, z: 15 }, bookcase: { x: 0, z: 1 }, hearth: { x: -6, z: 7.5 }, back: { x: 2.6, z: -7 } },
  // Where a book sets me down, and its way back (the page's edge).
  worlds: {
    album: { x: -55, z: 9.6, ry: Math.PI }, atlas: { x: ATLAS_X0 + LAND_W / 2, z: 3.4, ry: Math.PI }, tale: { x: 28, z: 15.6, ry: Math.PI }, sea: { x: 55, z: 9.6, ry: Math.PI },
    study: { x: 0, z: -2.6, ry: 0 }, under: { x: -28, z: -12, ry: Math.PI }, studio: { x: -55, z: -12, ry: Math.PI }, hut: { x: 28, z: -18, ry: Math.PI },
  },
  spots: SPOT_X.map((x) => ({ x, z: WRECK_Z })), boatAt: SPOT_X.map((x) => ({ x, z: 1.6 })),
  props: [
    // the front desk (before the game)
    { id: 'board', x: -5.7, z: 19 }, { id: 'poster', x: -3, z: 22.8 },
    // the study
    { id: 'bookcase', x: 0, z: 1.5 }, { id: 'photo', x: -0.9, z: 7.3 }, { id: 'desk', x: 0.4, z: 7.3 }, { id: 'clock', x: 5.6, z: 11 },
    { id: 'fireplace', x: -5.5, z: 7.5 }, { id: 'tank', x: -3.4, z: 14.4 }, { id: 'shelves', x: 3.4, z: 14.5 },
    { id: 'case0', x: -3.5, z: 1.5 }, { id: 'case1', x: 3.5, z: 1.5 }, { id: 'case2', x: 5.6, z: 5 },
    { id: 'crate', x: 2.2, z: 11.6 }, { id: 'lighttable', x: 3.5, z: 1.4 }, { id: 'armchair', x: -3.6, z: 9.6 }, { id: 'window', x: 5.9, z: 8 },
    { id: 'rug', x: 0, z: 9.8 }, { id: 'ladder', x: 1.9, z: 1.9 }, { id: 'gramophone', x: -5.3, z: 12.4 }, { id: 'coat', x: 5.4, z: 13.6 }, { id: 'umbrella', x: 4.7, z: 14.4 },
    // the reading room
    { id: 'lectern', x: 0, z: -3.6 }, { id: 'globe', x: -2.8, z: -4.6 }, { id: 'backdoor', x: 2.6, z: -6.6 }, { id: 'daybed', x: 3.2, z: -2.2 }, { id: 'cabinet', x: -3.5, z: -1.4 },
    // behind the fireplace
    { id: 'typewriter', x: -9.6, z: 7.5 }, { id: 'safe', x: -9.6, z: 8.4 }, { id: 'manuscript', x: -9.6, z: 6.4 }, { id: 'pipes', x: -10.6, z: 5.6 },
    // the album
    { id: 'postbox', x: -57.2, z: 7 }, { id: 'awning', x: -52.8, z: 4.2 }, { id: 'bicycle', x: -57.1, z: 1.2 }, { id: 'alleywindow', x: -52.7, z: -1.8 }, { id: 'gate', x: -57.3, z: -5 }, { id: 'lantern', x: -52.8, z: -7.6 },
    { id: 'studiodoor', x: -55, z: -10.6 }, { id: 'showcase', x: -55, z: -14.6 }, { id: 'camera', x: -57, z: -13.6 }, { id: 'cart', x: -53.2, z: 8.6 },
    // the atlas
    { id: 'cross', x: 0, z: -2.6, moves: 'cross' }, { id: 'rose', x: -20, z: 3.6 }, { id: 'pencil', x: -28, z: -4.6 }, { id: 'stairs', x: 0, z: 1.8, moves: 'stairs' },
    { id: 'stand', x: -28, z: -16.6 },
    // the picture book
    { id: 'tree', x: 0, z: 0, moves: 'tree' }, { id: 'well', x: 0, z: 0, moves: 'well' }, { id: 'stream', x: 0, z: 0, moves: 'stream' }, { id: 'hutdoor', x: 0, z: 0, moves: 'hutdoor' },
    { id: 'mini', x: 28, z: -20.6 }, { id: 'hutshelf', x: 30.4, z: -19.4 }, { id: 'stove', x: 25.7, z: -20.6 },
    // the sea book
    { id: 'rock', x: 47, z: 4.4 }, { id: 'boat', x: 0, z: 0, moves: 'boat' }, { id: 'cairn', x: 0, z: 0, moves: 'cairn' }, { id: 'shells', x: 62, z: 8.2 }, { id: 'net', x: 58.4, z: 9.4 },
  ],
};

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const plane = (tex, w, h, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.clear, side: o.both ? THREE.DoubleSide : THREE.FrontSide }));

// A close-up model made into room furniture: everything that never moves is
// merged per material; a part named in the model (userData.part) keeps its
// own group so the game can move it; a mesh marked keep stays as it is.
const NO_FX = { trash: [], turns: [], pulls: [], sound() {}, tween() {}, pull() {} };
const SIZE = new THREE.Box3(), V3 = new THREE.Vector3();
function bake(id, open = false) {
  const src = new THREE.Group();
  STUDY_MODELS['study-' + id](src, { open }, NO_FX);
  src.updateMatrixWorld(true);
  const out = new THREE.Group(), parts = {}, kept = {};
  const groups = new Map(); // part → material → [geometry]
  const partOf = (m) => { for (let o = m; o; o = o.parent) if (o.userData.part) return o; return null; };
  const inv = new THREE.Matrix4();
  src.traverse((m) => {
    if (!m.isMesh || m.userData.backdrop) return; // (the close-up's own bit of wall: the room has its walls)
    const part = partOf(m);
    // (parts thinner than a finger shimmer across a room on a phone's coarse screen: they stay in the close-up)
    if (!m.userData.keep && !m.material.map) { const q = SIZE.setFromObject(m).getSize(V3); if ([q.x, q.y, q.z].sort((p0, p1) => p0 - p1)[1] < 0.011) return; }
    if (m.userData.keep || m.material.map || m.material.transparent) {
      // (a face with its own picture, glass, water: left whole)
      const c = new THREE.Mesh(m.geometry, m.material);
      c.applyMatrix4(part ? inv.copy(part.matrixWorld).invert().multiply(m.matrixWorld) : m.matrixWorld);
      c.userData.part = part?.userData.part || null;
      c.userData.keep = m.userData.keep || null;
      (groups.get('loose') || groups.set('loose', []).get('loose')).push(c);
      return;
    }
    const key = part?.userData.part || '';
    if (!groups.has(key)) groups.set(key, new Map());
    const byMat = groups.get(key);
    if (!byMat.has(m.material)) byMat.set(m.material, []);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(part ? inv.copy(part.matrixWorld).invert().multiply(m.matrixWorld) : m.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    byMat.get(m.material).push(g);
  });
  const holder = (name, from) => {
    if (!name) return out;
    if (!parts[name]) {
      const g = new THREE.Group();
      // (where the part sits in the whole model)
      from.matrixWorld.decompose(g.position, g.quaternion, g.scale);
      out.add(g);
      parts[name] = g;
    }
    return parts[name];
  };
  const named = new Map();
  src.traverse((o) => { if (o.userData.part) named.set(o.userData.part, o); });
  for (const [key, byMat] of groups) {
    if (key === 'loose') continue;
    const to = holder(key, named.get(key));
    for (const [material, geos] of byMat) to.add(new THREE.Mesh(mergeGeometries(geos), material));
  }
  for (const c of groups.get('loose') || []) {
    holder(c.userData.part, named.get(c.userData.part)).add(c);
    if (c.userData.keep) kept[c.userData.keep] = c;
  }
  // Feet on the floor, centred.
  const box = new THREE.Box3().setFromObject(out);
  const wrap = new THREE.Group();
  out.position.y = -box.min.y;
  wrap.add(out);
  return { root: wrap, parts, kept, size: box.getSize(new THREE.Vector3()) };
}

const GREY = (v) => `rgb(${v},${v},${Math.round(v * 0.98)})`;

export function buildEscapeStudy(store, ROOM, EXIT) {
  const L = STUDY_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1512');
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x4a3f35, 1.25);
  const amb = new THREE.AmbientLight(0xffe9c8, 0.35);
  scene.add(hemi, amb);
  const colliders = [];
  const block = (x, z, sx, sz, off) => { const c = { p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) }; colliders.push(c); return c; };
  // A wall round a place, with gaps: [side, from, to] (side n/s: along x; e/w: along z).
  const fence = ([x1, x2, z1, z2], gaps = []) => {
    const run = (side) => {
      const along = side === 'n' || side === 's', a0 = along ? x1 : z1, a1 = along ? x2 : z2, at = side === 'n' ? z1 : side === 's' ? z2 : side === 'w' ? x1 : x2;
      let from = a0;
      // (a gap is kept inside its own side: one written [n, 0, 0] once set the wall's start back to x = 0, and the
      // sea's north wall ran 65 m west, unseen, across the picture book's last page: nobody could walk to the hut,
      // Yozi 2026-12-20)
      for (const [, q0, q1, off] of [...gaps.filter((g) => g[0] === side).sort((p, q) => p[1] - q[1]), [side, a1, a1]]) {
        const g0 = Math.min(a1, Math.max(from, q0)), g1 = Math.min(a1, Math.max(g0, q1));
        if (g0 > from) { const mid = (from + g0) / 2, len = g0 - from; if (along) block(mid, at, len, 0.3); else block(at, mid, 0.3, len); }
        if (off && g1 > g0) { const mid = (g0 + g1) / 2, len = g1 - g0; if (along) block(mid, at, len, 0.3, off); else block(at, mid, 0.3, len, off); }
        from = g1;
      }
    };
    for (const s of ['n', 's', 'w', 'e']) run(s);
  };
  const state = {
    open: false, bookcase: false, plate: false, unlocked: false, clock: 6, tank: LEVELS - 1, wreck: 0, cairn: 0, stain: 2,
    folds: [], arrive: 0, cross: -1, dug: false, under: false, pages: PAGES, branch: false, bridge: false, lit: false,
    shelves: Array(SHELVES).fill(0), worn: -1, crate: false, slid: false, drawing: false, doctor: false, back: false,
    kept: [], hour: 0, studio: false, post: false, marks: MARKS, window: null,
  };
  const b = new Batch();
  // (holes: a doorway cut in the north or south wall, { n: [x from, x to, height] }: an opened door shows the
  // next room, not this room's wall behind it)
  // (a wall that two rooms share is drawn apart, `mine: { n: 'lobby' }`, and shown only from its own room: the
  // camera behind me passes into the next room, and that room's side of the wall filled the screen)
  const mineWalls = [];
  const room = ([x1, x2, z1, z2], floor, wall, ceil, h = H, holes = {}, mine = {}) => {
    const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor, cx, 0, cz);
    if (ceil) b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), ceil, cx, h, cz);
    if (wall) {
      const face = (side, pw, ph, x, y, z, ry) => {
        if (!mine[side]) { b.add(new THREE.PlaneGeometry(pw, ph), wall, x, y, z, ry ? { ry } : undefined); return; }
        const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), (mine.mat ||= new THREE.MeshLambertMaterial({ color: wall })));
        m.position.set(x, y, z); m.rotation.y = ry; m.userData.zone = mine[side]; scene.add(m); mineWalls.push(m);
      };
      const across = (side, z, ry, hole) => {
        if (!hole) { face(side, w, h, cx, h / 2, z, ry); return; }
        const [a0, a1, top] = hole;
        for (const [p0, p1, y0, y1] of [[x1, a0, 0, h], [a1, x2, 0, h], [a0, a1, top, h]]) face(side, p1 - p0, y1 - y0, (p0 + p1) / 2, (y0 + y1) / 2, z, ry);
      };
      across('n', z1, 0, holes.n);
      across('s', z2, Math.PI, holes.s);
      face('w', d, h, x1, h / 2, cz, Math.PI / 2);
      face('e', d, h, x2, h / 2, cz, -Math.PI / 2);
    }
  };
  const C = {
    lobbyFloor: '#5a4636', lobbyWall: '#e9dcc3', wall: '#3f5247', wallLow: '#4a3324', floor: '#6b4a2f', floorDark: '#5a3d26', ceil: '#2a211b',
    wood: '#5a3a22', woodDark: '#3b2414', woodLight: '#7d5532', brass: '#c9a23f', rug: '#7a2a2a', rugEdge: '#c9a23f', stone: '#8c8576', cream: '#efe6cf',
    paper: '#efe2c0', paperDark: '#d9c79a', ink: '#5a4a30',
  };

  // --- The house ---------------------------------------------------------------
  const WAY_IN = [-DOOR_W / 2, DOOR_W / 2, DOOR_H], WAY_BOOKS = [-0.8, 0.8, 2.1]; // the door from the desk, the way the bookcase leaves
  room(ZONES.lobby, C.lobbyFloor, C.lobbyWall, C.ceil, H, { n: WAY_IN }, { n: 'lobby' });
  room(ZONES.study, C.floor, C.wall, C.ceil, H, { s: WAY_IN, n: WAY_BOOKS }, { s: 'study', n: 'study', w: 'study' });
  room(ZONES.reading, C.floorDark, '#4a3a4a', C.ceil, H, { s: WAY_BOOKS }, { s: 'reading' });
  room(ZONES.vault, '#4a4640', '#5d574e', C.ceil, 2.6, {}, { e: 'vault' });
  // Wainscot, floorboards, a cornice.
  for (const [zone, ways] of [[ZONES.study, { n: WAY_BOOKS, s: [-DOOR_W / 2 - 0.1, DOOR_W / 2 + 0.1] }], [ZONES.reading, { s: WAY_BOOKS }]]) {
    const [x1, x2, z1, z2] = zone, w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    // (each sits a finger off the wall: a back face in the wall's own plane flickers against the next room's wall,
    // Yozi 2026-12-14; they stop short of the corners and of the doorways)
    const G = 0.013;
    const along = (hh, t, y, z, color, way) => { for (const [p0, p1] of way ? [[x1 + 0.03, way[0]], [way[1], x2 - 0.03]] : [[x1 + 0.03, x2 - 0.03]]) b.box(p1 - p0, hh, t, (p0 + p1) / 2, y, z, color); };
    along(0.9, 0.04, 0.45, z1 + G + 0.02, C.wallLow, ways.n); along(0.9, 0.04, 0.45, z2 - G - 0.02, C.wallLow, ways.s);
    b.box(0.04, 0.9, d - 0.06, x1 + G + 0.02, 0.45, cz, C.wallLow); b.box(0.04, 0.9, d - 0.06, x2 - G - 0.02, 0.45, cz, C.wallLow);
    along(0.05, 0.07, 0.925, z1 + G + 0.035, C.woodLight, ways.n); along(0.05, 0.07, 0.925, z2 - G - 0.035, C.woodLight, ways.s);
    b.box(0.07, 0.05, d - 0.06, x1 + G + 0.035, 0.925, cz, C.woodLight); b.box(0.07, 0.05, d - 0.06, x2 - G - 0.035, 0.925, cz, C.woodLight);
    b.box(w - 0.06, 0.12, 0.12, cx, H - 0.06, z1 + G + 0.06, C.cream); b.box(w - 0.06, 0.12, 0.12, cx, H - 0.06, z2 - G - 0.06, C.cream);
    for (let x = x1 + 0.6, n = 0; x < x2 - 0.01; x += 1.2, n++) b.add(new THREE.PlaneGeometry(0.6, d).rotateX(-Math.PI / 2), zone === ZONES.study ? '#644528' : '#543922', x + 0.3, 0.004, cz); // (boards by shade, not by hairlines, which break into dashes on a phone)
  }
  // The street door, the wall between the desk and the study, the hole the bookcase fills.
  b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, Z0 - 0.03, { ry: Math.PI });
  fence(ZONES.lobby, [['n', -DOOR_W / 2, DOOR_W / 2, () => state.open]]);
  const inBlock = block(0, 15, DOOR_W, 0.3, () => state.open);
  fence(ZONES.study, [['s', -DOOR_W / 2, DOOR_W / 2], ['n', -0.75, 0.75, () => state.bookcase], ['w', 6.9, 8.1, () => state.plate]]);
  fence(ZONES.reading, [['s', -0.75, 0.75]]);
  fence(ZONES.vault, [['e', 6.9, 8.1]]);
  void inBlock;
  // (the walls between the rooms hide what is behind: a lid of the wall's colour over each doorway until it is open)
  const lid = (w, h, x, y, z, ry, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  // The door from the desk into the study.
  const doorMat = new THREE.MeshLambertMaterial({ color: C.woodDark });
  const inHinge = new THREE.Group();
  inHinge.position.set(-DOOR_W / 2, 0, 15);
  const inDoor = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.06), doorMat);
  inDoor.position.set(DOOR_W / 2, DOOR_H / 2, 0);
  const inKnob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshLambertMaterial({ color: C.brass }));
  inKnob.position.set(DOOR_W - 0.15, 1.05, 0.06);
  inHinge.add(inDoor, inKnob);
  scene.add(inHinge);
  b.box(0.1, DOOR_H + 0.1, 0.2, -DOOR_W / 2 - 0.05, DOOR_H / 2, 15, C.woodLight); b.box(0.1, DOOR_H + 0.1, 0.2, DOOR_W / 2 + 0.05, DOOR_H / 2, 15, C.woodLight);
  b.box(DOOR_W + 0.3, 0.1, 0.2, 0, DOOR_H + 0.05, 15, C.woodLight);
  // The front desk: a counter, the record board, a poster of the room, a bench.
  b.box(2.6, COUNTER_H, 0.7, L.desk.x, COUNTER_H / 2, L.desk.z, C.wood); b.box(2.7, 0.04, 0.8, L.desk.x, COUNTER_H, L.desk.z, C.woodLight);
  block(L.desk.x, L.desk.z, 2.7, 0.8);
  b.box(0.06, 1.3, 1.9, -5.95, 1.5, 19, C.woodDark); block(-5.8, 19, 0.3, 1.9);
  const poster = plane(canvasTexture(256, 384, (g, w, h) => {
    g.fillStyle = '#1f2d26'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a23f'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#c9a23f'; g.font = '700 150px serif'; g.textAlign = 'center'; g.fillText('?', w / 2, 220);
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#b5302a', '#2f4f9a', '#d9a82e', '#2f6a4a', '#6a3f8a'][i]; g.fillRect(44 + i * 34, 270, 26, 74); }
  }), 1.1, 1.65);
  poster.position.set(-3, 1.7, Z0 - 0.04); poster.rotation.y = Math.PI;
  scene.add(poster);
  // A waiting bench of wood, a runner from the street door to the study's, a plant.
  b.box(1.8, 0.06, 0.5, -4.6, 0.41, 16, C.woodLight); b.box(1.8, 0.5, 0.05, -4.6, 0.69, 15.78, C.wood);
  for (const sx of [-0.8, 0.8]) b.box(0.07, 0.38, 0.44, -4.6 + sx, 0.19, 16, C.woodDark);
  block(-4.6, 16, 1.8, 0.5);
  b.add(new THREE.PlaneGeometry(1.7, 6.6).rotateX(-Math.PI / 2), C.rugEdge, 0, 0.006, 19.2);
  b.add(new THREE.PlaneGeometry(1.5, 6.4).rotateX(-Math.PI / 2), C.rug, 0, 0.012, 19.2);
  b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 10), C.wood, -5.3, 0.21, 22.3);
  for (const [dx, dy, dz, r] of [[0, 0.95, 0, 0.42], [0.18, 0.7, 0.1, 0.3], [-0.16, 0.74, -0.12, 0.28]]) b.add(new THREE.IcosahedronGeometry(r, 1), C.wall, -5.3 + dx, dy, 22.3 + dz);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), C.woodDark, -5.3, 0.6, 22.3);
  block(-5.3, 22.3, 0.5, 0.5);
  // Tomorrow's sale is already half packed: crates with lot tags by the study's door, and the notice of the hour.
  for (const [x, y, z, k, ry] of [[4.9, 0.4, 16.0, 0.8, 0.1], [4.0, 0.3, 15.9, 0.6, -0.15], [4.85, 1.05, 16.0, 0.5, 0.3], [5.1, 0.3, 17.0, 0.6, 0.05]]) {
    b.box(k, k, k, x, y, z, C.woodLight, { ry });
    b.box(k + 0.03, 0.07, k + 0.03, x, y + k * 0.28, z, C.wood, { ry }); b.box(k + 0.03, 0.07, k + 0.03, x, y - k * 0.28, z, C.wood, { ry });
    b.box(0.16, 0.11, 0.012, x - Math.sin(ry) * 0 - 0.1, y, z + k / 2 + 0.03, C.cream, { ry });
  }
  block(4.6, 16.3, 1.9, 1.8);
  const lot = plane(canvasTexture(256, 320, (g, w, h) => {
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3b2414'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#3b2414'; g.textAlign = 'center';
    g.font = '700 44px serif'; g.fillText('LOT 1 – 214', w / 2, 84);
    g.fillRect(40, 108, w - 80, 4);
    g.font = '700 120px serif'; g.fillStyle = '#b5302a'; g.fillText('9:00', w / 2, 232);
    g.fillStyle = '#3b2414'; g.fillRect(96, 262, 64, 22); g.fillRect(122, 250, 12, 46); g.fillRect(70, 292, 116, 8); // (a gavel)
  }), 0.62, 0.78);
  lot.position.set(2.1, 1.65, 15.03); scene.add(lot);
  b.box(0.7, 0.86, 0.02, 2.1, 1.65, 15.014, C.woodDark);
  // Pictures the doctor hung for callers: old book plates in dark frames.
  for (const [z, col] of [[17.4, C.wall], [19.0, C.woodLight], [22.2, C.stone]]) {
    b.box(0.03, 0.8, 0.62, 5.97, 1.75, z, C.woodDark); b.box(0.012, 0.64, 0.46, 5.95, 1.75, z, C.cream); b.box(0.012, 0.36, 0.28, 5.94, 1.78, z, col);
  }
  // A skirting board round the hall.
  for (const sx of [-1, 1]) b.box(0.03, 0.14, 7.9, sx * 5.972, 0.07, 19, C.wood);
  for (const [p0, p1] of [[-5.95, -DOOR_W / 2 - 0.12], [DOOR_W / 2 + 0.12, 5.95]]) b.box(p1 - p0, 0.14, 0.03, (p0 + p1) / 2, 0.07, 15.028, C.wood);

  // The study's furniture, from the close-ups.
  const put = (m, x, z, ry = 0, k = 1) => { m.root.position.set(x, 0, z); m.root.rotation.y = ry; m.root.scale.setScalar(k); scene.add(m.root); return m; };
  const bookcase = put(bake('bookcase'), 0, 1.24, 0, 1.2);
  const desk = put(bake('desk'), 0.4, 7.0, Math.PI, 0.92);
  const clock = put(bake('clock'), 5.72, 11, -Math.PI / 2, 1.0);
  const fire = put(bake('fireplace'), -5.6, 7.5, Math.PI / 2, 1.0); // (its fireback a hand in front of the wall and the wainscot: in the wall's own plane it flickered, and its back stood out into the vault)
  const tank = put(bake('fishtank'), -3.4, 14.62, Math.PI, 0.9);
  const lectern = put(bake('lectern'), 0, -4.0, 0, 0.9);
  const globe = put(bake('globe'), -2.8, -5.0, 0.6, 0.85);
  const typer = put(bake('typewriter'), -10.2, 7.5, Math.PI / 2, 1.0);
  typer.root.position.y = 0.72;
  void desk; void lectern; void globe;
  block(0.4, 7.0, 1.6, 0.85); block(5.72, 11, 0.4, 0.6); block(-3.4, 14.6, 1.2, 0.6); block(0, -4.0, 0.7, 0.6); block(-2.8, -5.0, 0.8, 0.8);
  // The safe under the typewriter: iron, a wheel handle; its door swings when the lock is done.
  b.box(0.9, 0.7, 0.8, -10.3, 0.35, 7.5, '#34453b');
  const safeDoor = new THREE.Group();
  safeDoor.position.set(-9.85, 0.35, 7.9);
  const sd = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.72), new THREE.MeshLambertMaterial({ color: '#26332b' }));
  sd.position.set(0, 0, -0.365);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20), new THREE.MeshLambertMaterial({ color: C.brass }));
  sw.rotation.y = Math.PI / 2; sw.position.set(0.04, 0, -0.36);
  safeDoor.add(sd, sw);
  scene.add(safeDoor);
  block(-10.3, 7.5, 0.9, 0.9);
  // The manuscript on a slant desk in the vault; pipes; a hanging bulb.
  b.box(0.7, 0.9, 0.5, -9.6, 0.45, 5.5, C.wood); b.box(0.74, 0.04, 0.54, -9.6, 0.94, 5.5, C.woodLight, { rx: 0.25 });
  b.box(0.42, 0.03, 0.3, -9.6, 0.98, 5.5, C.paper, { rx: 0.25 });
  block(-9.6, 5.5, 0.8, 0.6);
  for (const z of [5.2, 9.8]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 5, 8).rotateZ(Math.PI / 2), '#6a7078', -8.5, 2.3, z);
  // (a workroom nobody was meant to see: a steel rack of boxed notes, filing drawers, tubes of drawings, sheets pinned up, a bare bulb)
  for (const sx of [-0.78, 0.78]) for (const dz of [-0.17, 0.17]) b.box(0.04, 1.9, 0.04, -7.6 + sx, 0.95, 5.32 + dz, '#6a7078');
  for (let i = 0; i < 4; i++) {
    b.box(1.6, 0.03, 0.38, -7.6, 0.25 + i * 0.5, 5.32, '#6a7078');
    for (let k = 0; k < 4; k++) if ((i * 3 + k) % 5) b.box(0.3, 0.26 + ((i + k) % 2) * 0.08, 0.3, -8.2 + k * 0.4, 0.4 + ((i + k) % 2) * 0.04 + i * 0.5, 5.32, [C.stone, C.paperDark, C.woodLight, C.wood][(i + k * 2) % 4]);
  }
  block(-7.6, 5.32, 1.7, 0.5);
  for (const x of [-7.1, -7.75]) {
    b.box(0.6, 1.3, 0.5, x, 0.65, 9.7, C.woodDark);
    for (let i = 0; i < 3; i++) { b.box(0.52, 0.36, 0.02, x, 0.24 + i * 0.42, 9.44, C.wood); b.box(0.16, 0.03, 0.03, x, 0.3 + i * 0.42, 9.42, C.brass); }
  }
  block(-7.42, 9.7, 1.3, 0.55);
  b.add(new THREE.CylinderGeometry(0.2, 0.18, 0.5, 10), '#5a4a36', -8.6, 0.25, 9.6);
  for (const [dx, dz, h] of [[0, 0, 1.0], [0.08, 0.06, 0.85], [-0.08, 0.03, 0.92], [0.02, -0.08, 0.78]]) b.add(new THREE.CylinderGeometry(0.035, 0.035, h, 6), C.paper, -8.6 + dx, 0.1 + h / 2, 9.6 + dz, { rx: dz * 1.5, rz: -dx * 1.5 });
  block(-8.6, 9.6, 0.45, 0.45);
  for (const [z, y, w, h, col] of [[6.3, 1.7, 0.5, 0.36, C.paper], [6.95, 1.55, 0.36, 0.5, C.cream], [8.6, 1.75, 0.6, 0.42, C.paperDark], [9.2, 1.4, 0.34, 0.26, C.paper]]) b.add(new THREE.PlaneGeometry(w, h), col, -10.985, y, z, { ry: Math.PI / 2 }); // (flat, seen from the room only: the camera behind the wall looks through them)
  b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), C.woodDark, -8.5, 2.35, 7.5);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }));
  bulb.position.set(-8.5, 2.06, 7.5); scene.add(bulb);
  // Three plain bookcases (the little study in the hut has the same three), each on a rail.
  const CASES = [{ x: -3.5, z: 1.28, ry: 0, slide: [1, 0] }, { x: 3.5, z: 1.28, ry: 0, slide: [1, 0] }, { x: 5.72, z: 5, ry: -Math.PI / 2, slide: [0, -1] }];
  const caseGeo = (() => {
    const cb = new Batch();
    // (open at the front: a back, two sides, boards and books each a finger behind the last; a solid box with a
    // dark panel in its front face flickered, Yozi 2026-12-14)
    cb.box(1.5, 2.2, 0.1, 0, 1.1, -0.13, C.wood);
    for (const sx of [-1, 1]) cb.box(0.06, 2.2, 0.26, sx * 0.72, 1.1, 0.05, C.wood);
    cb.box(1.38, 2.0, 0.01, 0, 1.12, -0.075, C.woodDark);
    for (let i = 0; i < 6; i++) cb.box(1.38, 0.03, 0.24, 0, 0.14 + i * 0.4, 0.05, C.woodLight);
    const cols = Object.values(SPINE_HEX).concat(['#3a3a40', '#7a5a2a', '#2d4a3a', '#8a7a5a']);
    let n = 0;
    for (let r = 0; r < 5; r++) for (let x = -0.64; x < 0.62;) {
      const t = 0.04 + ((n * 7) % 5) * 0.012, h = 0.24 + ((n * 5) % 4) * 0.03;
      cb.box(t, h, 0.2, x + t / 2, 0.155 + r * 0.4 + h / 2, 0.06, cols[n % cols.length]);
      x += t + 0.004; n++;
    }
    cb.box(1.6, 0.08, 0.42, 0, 2.245, 0, C.woodDark); cb.box(1.56, 0.1, 0.4, 0, 0.045, 0, C.woodDark);
    const g = new THREE.Group();
    cb.flush(g);
    return g;
  })();
  const cases = CASES.map((q, i) => {
    const g = i ? caseGeo.clone() : caseGeo;
    g.position.set(q.x, 0, q.z); g.rotation.y = q.ry;
    scene.add(g);
    block(q.x, q.z, q.ry ? 0.5 : 1.6, q.ry ? 1.6 : 0.5);
    // The floor worn by its sliding (shown at the one the game names).
    const worn = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ color: '#3a2a1c', transparent: true, opacity: 0.55 }));
    worn.rotation.x = -Math.PI / 2; worn.rotation.z = q.ry;
    worn.position.set(q.x + q.slide[0] * 0.9 + (q.ry ? -0.5 : 0), 0.004, q.z + q.slide[1] * 0.9 + (q.ry ? 0 : 0.5));
    worn.visible = false;
    scene.add(worn);
    return { g, q, worn, a: 0 };
  });
  // The gap in case 2's row of books, and the crate the auctioneer left.
  const crate = new THREE.Group();
  {
    const cb = new Batch();
    cb.box(0.9, 0.5, 0.6, 0, 0.25, 0, '#a87c4c');
    for (const z of [-0.31, 0.31]) for (const y of [0.1, 0.4]) cb.box(0.94, 0.06, 0.02, 0, y, z, '#8a6238');
    const sh = [[0.06, 0.42, '#b5302a'], [0.07, 0.26, '#2f4f9a'], [0.13, 0.34, '#2f6a4a'], [0.04, 0.34, '#d9a82e'], [0.07, 0.34, '#6a3f8a']];
    sh.forEach(([t, h, c], i) => cb.box(t, h, 0.3, -0.3 + i * 0.15, 0.5 + h / 2 - 0.1, 0, c, { rz: (i - 2) * 0.04 }));
    cb.flush(crate);
  }
  crate.position.set(2.2, 0, 11.6); crate.rotation.y = 0.3; crate.visible = false;
  scene.add(crate);
  block(2.2, 11.6, 1.0, 0.7, () => !state.crate);
  // The light table behind case 1 (seen when it has slid away).
  b.box(1.1, 0.8, 0.5, 3.5, 0.4, 0.66, C.woodDark);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.4), new THREE.MeshBasicMaterial({ color: '#fff2c4' }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(3.5, 0.805, 0.7); glow.visible = false;
  scene.add(glow);
  // The shelves that can be set (a tall open stand, five boards on pegs), by the south wall.
  const stand = new THREE.Group();
  {
    const sb = new Batch();
    for (const sx of [-1, 1]) sb.box(0.06, 2.3, 0.34, sx * 0.62, 1.15, 0, C.wood);
    sb.box(1.3, 0.06, 0.36, 0, 2.32, 0, C.woodDark); sb.box(1.3, 0.1, 0.36, 0, 0.05, 0, C.woodDark);
    for (const sx of [-1, 1]) for (let i = 0; i < 20; i++) sb.box(0.012, 0.012, 0.02, sx * 0.585, 0.25 + i * 0.1, 0.12, C.brass);
    sb.flush(stand);
  }
  stand.position.set(3.4, 0, 14.72); stand.rotation.y = Math.PI;
  scene.add(stand);
  block(3.4, 14.7, 1.3, 0.5);
  const boards = Array.from({ length: SHELVES }, (_, i) => {
    const g = new THREE.Group();
    const bd = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.035, 0.32), new THREE.MeshLambertMaterial({ color: C.woodLight }));
    g.add(bd);
    // (what stands on each: a few books, a jar, a shell)
    const on = new Batch();
    for (let k = 0; k < 3 + (i % 2); k++) on.box(0.05, 0.2 - k * 0.02, 0.2, -0.4 + k * 0.06 + (i % 3) * 0.2, 0.12 - k * 0.01, 0, Object.values(SPINE_HEX)[(i + k) % 6]);
    on.flush(g);
    stand.add(g);
    return g;
  });
  const boardY = (i, h) => 0.3 + i * 0.42 + h * 0.1;
  // The shadow the shelves throw on the floor when they are right (a key).
  // Comforts: a rug, an armchair and its lamp, a window on the night city, a ladder, a gramophone, a coat stand.
  b.box(4.6, 0.012, 3.2, 0, 0.006, 9.8, C.rug); b.box(4.3, 0.014, 2.9, 0, 0.007, 9.8, '#8f3a36'); b.box(3.2, 0.016, 1.9, 0, 0.008, 9.8, C.rug);
  for (const sx of [-1, 1]) b.box(0.1, 0.014, 3.2, sx * 2.35, 0.007, 9.8, C.rugEdge);
  b.box(0.8, 0.38, 0.8, -3.6, 0.19, 9.6, '#6e1f1f'); b.box(0.8, 0.7, 0.16, -3.6, 0.7, 9.28, '#6e1f1f', { rx: -0.12 });
  for (const sx of [-1, 1]) b.box(0.14, 0.26, 0.8, -3.6 + sx * 0.4, 0.5, 9.6, '#5a1818');
  block(-3.6, 9.6, 0.9, 0.9);
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), C.brass, -4.4, 0.7, 9.2); b.add(new THREE.ConeGeometry(0.22, 0.26, 12, 1, true), '#e8d9a8', -4.4, 1.5, 9.2);
  const lampGlow = new THREE.PointLight(0xffd9a0, 5, 7); lampGlow.position.set(-4.4, 1.4, 9.2); scene.add(lampGlow);
  const windowView = plane(canvasTexture(256, 320, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0f1730'); sky.addColorStop(1, '#3a3050');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3e7b0'; g.beginPath(); g.arc(w * 0.72, h * 0.2, 18, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) { const bw = 20 + (i * 13) % 22, bh = 60 + (i * 37) % 110, x = i * 30 - 6; g.fillStyle = '#141826'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = '#f2c96a'; for (let y = h - bh + 8; y < h - 8; y += 14) for (let xx = x + 4; xx < x + bw - 5; xx += 8) if ((xx * 7 + y * 3 + i) % 5 < 2) g.fillRect(xx, y, 4, 6); }
    g.fillStyle = '#c0392b'; g.fillRect(w * 0.44, h - 190, 3, 60); // (a far tower's light)
    g.strokeStyle = '#3b2414'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }), 1.4, 1.75);
  windowView.position.set(5.97, 1.9, 8); windowView.rotation.y = -Math.PI / 2;
  scene.add(windowView);
  for (const sz of [-1, 1]) b.box(0.08, 2.2, 0.5, 5.9, 1.75, 8 + sz * 0.95, '#6e1f1f'); // curtains
  b.box(0.06, 2.3, 0.06, 1.7, 1.15, 1.75, C.woodLight, { rx: -0.14 }); b.box(0.06, 2.3, 0.06, 2.1, 1.15, 1.75, C.woodLight, { rx: -0.14 });
  for (let i = 0; i < 7; i++) b.box(0.4, 0.03, 0.05, 1.9, 0.3 + i * 0.3, 1.9 - i * 0.042, C.woodLight);
  b.box(0.5, 0.7, 0.5, -5.3, 0.35, 12.4, C.wood); b.box(0.36, 0.1, 0.36, -5.3, 0.75, 12.4, C.woodDark);
  b.add(new THREE.ConeGeometry(0.3, 0.5, 12, 1, true), C.brass, -5.2, 1.15, 12.3, { rz: -0.9 });
  block(-5.3, 12.4, 0.6, 0.6);
  b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8), C.woodDark, 5.4, 0.95, 13.6); b.add(new THREE.ConeGeometry(0.22, 0.5, 8), '#3a3a40', 5.3, 1.45, 13.6);
  b.add(new THREE.CylinderGeometry(0.2, 0.26, 0.04, 12), C.woodDark, 5.4, 0.02, 13.6);
  b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.5, 10, 1, true), '#5a4a3a', 4.7, 0.25, 14.5);
  b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), '#1c1c1e', 4.7, 0.5, 14.5, { rz: 0.1 });
  // The walls are a collector's: built-in shelves to the ceiling on the west wall, framed plates, a wall map with pins, books in heaps.
  {
    const cols = Object.values(SPINE_HEX).concat(['#3a3a40', '#7a5a2a', '#2d4a3a', '#8a7a5a', '#5b2a2a']);
    b.box(0.1, 3.1, 3.5, -5.93, 1.55, 3.85, C.wood); b.box(0.01, 2.9, 3.3, -5.88, 1.55, 3.85, C.woodDark); // (a back, not a solid block: see the plain cases)
    for (const z of [2.12, 5.58]) b.box(0.38, 3.1, 0.04, -5.795, 1.55, z, C.wood);
    b.box(0.46, 0.1, 3.6, -5.77, 3.12, 3.85, C.woodDark);
    for (const z of [3.28, 4.42]) b.box(0.35, 2.9, 0.04, -5.8, 1.55, z, C.woodDark);
    let n = 0;
    for (let r = 0; r < 7; r++) {
      b.box(0.33, 0.03, 3.3, -5.8, 0.14 + r * 0.42, 3.85, C.woodLight);
      for (let z = 2.24; z < 5.44;) {
        const t = 0.04 + ((n * 7) % 5) * 0.012, h = 0.24 + ((n * 5) % 4) * 0.035, lean = n % 17 === 0;
        if (n % 23 !== 5) b.box(0.2, h, t, -5.75, 0.155 + r * 0.42 + h / 2, z + t / 2, cols[n % cols.length], lean ? { rx: 0.18 } : undefined);
        z += t + (lean ? 0.05 : 0.004); n++;
      }
    }
    block(-5.8, 3.85, 0.5, 3.6);
    // framed plates (a mushroom, a fern, a ship, a butterfly), drawn
    const plate = (kind, x, y, z, ry, w = 0.5, h = 0.64) => {
      const m = plane(canvasTexture(128, 164, (g, W, Hh) => {
        g.fillStyle = '#3b2414'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c9a23f'; g.fillRect(6, 6, W - 12, Hh - 12); g.fillStyle = '#efe6cf'; g.fillRect(12, 12, W - 24, Hh - 24);
        g.strokeStyle = '#5a4a30'; g.fillStyle = '#5a4a30'; g.lineWidth = 3; g.lineCap = 'round';
        const cx = W / 2, cy = Hh / 2 - 6;
        if (kind === 0) { g.fillStyle = '#b5482f'; g.beginPath(); g.ellipse(cx, cy - 8, 34, 24, 0, Math.PI, 0); g.fill(); g.fillStyle = '#efe6cf'; for (const [dx, dy] of [[-16, -18], [4, -24], [18, -14]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 4, 0, 7); g.fill(); } g.fillStyle = '#d9c79a'; g.fillRect(cx - 7, cy - 8, 14, 40); g.strokeRect(cx - 7, cy - 8, 14, 40); } // (a mushroom; it was a beetle, and a player took it for a cockroach on the wall, Yozi 2026-12-19)
        if (kind === 1) { g.strokeStyle = '#3f6b3a'; g.beginPath(); g.moveTo(cx, cy + 50); g.lineTo(cx, cy - 46); g.stroke(); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy + 40 - i * 11); g.lineTo(cx + s * (30 - i * 3), cy + 30 - i * 11); g.stroke(); } }
        if (kind === 2) { g.beginPath(); g.moveTo(cx - 34, cy + 20); g.lineTo(cx + 34, cy + 20); g.lineTo(cx + 22, cy + 38); g.lineTo(cx - 22, cy + 38); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx, cy + 20); g.lineTo(cx, cy - 44); g.stroke(); g.fillStyle = '#b5482f'; g.beginPath(); g.moveTo(cx + 3, cy - 40); g.lineTo(cx + 30, cy + 10); g.lineTo(cx + 3, cy + 10); g.closePath(); g.fill(); }
        if (kind === 3) { g.fillStyle = '#6a8aa8'; /* (a blue butterfly, not a brown moth: nothing here should read as a pest) */ for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 22, cy - 8, 22, 16, s * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 16, cy + 18, 14, 11, -s * 0.5, 0, 7); g.fill(); } g.fillStyle = '#3b2414'; g.beginPath(); g.ellipse(cx, cy, 5, 26, 0, 0, 7); g.fill(); }
        g.fillStyle = '#8a7a5a'; g.fillRect(cx - 22, Hh - 30, 44, 3); g.fillRect(cx - 14, Hh - 24, 28, 2);
      }), w, h);
      m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    };
    plate(0, -5.97, 2.1, 10.2, Math.PI / 2); plate(1, -5.97, 2.1, 10.95, Math.PI / 2); plate(3, -5.97, 2.1, 13.4, Math.PI / 2);
    plate(2, -1.7, 2.15, 14.97, Math.PI); plate(0, 1.7, 2.15, 14.97, Math.PI); plate(1, 5.97, 2.2, 2.6, -Math.PI / 2, 0.6, 0.77); plate(3, 5.97, 2.2, 3.4, -Math.PI / 2, 0.6, 0.77);
    // the wall map of Seoul with the doctor's pins and threads, over the armchair's corner
    const wallMap = plane(canvasTexture(256, 192, (g, W, Hh) => {
      g.fillStyle = '#3b2414'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#e6d8b0'; g.fillRect(8, 8, W - 16, Hh - 16);
      g.strokeStyle = '#7fa3b8'; g.lineWidth = 9; g.beginPath(); g.moveTo(8, 130); g.bezierCurveTo(70, 100, 120, 160, 180, 120); g.bezierCurveTo(210, 100, 230, 120, 248, 110); g.stroke();
      g.strokeStyle = '#b9a67a'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(20 + i * 34, 12); g.lineTo(10 + i * 36, 180); g.stroke(); g.beginPath(); g.moveTo(10, 24 + i * 24); g.lineTo(246, 30 + i * 22); g.stroke(); }
      const pins = [[60, 50, '#b5482f'], [120, 70, '#2f6fb5'], [190, 46, '#3f8a4a'], [150, 150, '#c9a23f'], [84, 104, '#b5482f']];
      g.strokeStyle = '#c9a23f'; g.lineWidth = 2; g.beginPath(); pins.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      for (const [x, y, c] of pins) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    }), 1.5, 1.12);
    wallMap.position.set(-5.97, 2.2, 12.0); wallMap.rotation.y = Math.PI / 2; scene.add(wallMap);
    // heaps of books on the floor, a side table with a cup, rolled charts in a tub
    const heap = (x, z, k, ry = 0) => { for (let i = 0; i < k; i++) b.box(0.3 - (i % 3) * 0.03, 0.05, 0.22, x + ((i * 7) % 3 - 1) * 0.015, 0.025 + i * 0.05, z, cols[(i * 3 + k) % cols.length], { ry: ry + ((i * 5) % 4 - 1.5) * 0.2 }); };
    heap(-1.6, 6.4, 6); heap(-1.95, 6.7, 3, 0.6); heap(2.6, 7.9, 5, 0.3); heap(-4.6, 10.6, 7, 1.2); heap(4.9, 6.6, 4); heap(-2.4, 2.0, 5, 0.4); heap(2.9, 12.6, 3, 1);
    b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16), C.woodDark, -2.8, 0.5, 9.3); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), C.woodDark, -2.8, 0.25, 9.3); b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.03, 12), C.woodDark, -2.8, 0.015, 9.3);
    b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.06, 10), C.cream, -2.75, 0.545, 9.25); b.box(0.2, 0.03, 0.14, -2.88, 0.53, 9.4, '#2d4a3a', { ry: 0.5 });
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), i % 2 ? C.paper : C.paperDark, 4.7 + ((i % 2) - 0.5) * 0.09, 0.5, 14.5 + (i > 1 ? 0.07 : -0.05), { rz: (i - 1.5) * 0.09 });
    // a second, small rug before the hearth; a brass telescope on a tripod by the window
    b.box(1.5, 0.012, 2.2, -4.2, 0.006, 7.5, '#2d4a3a'); b.box(1.3, 0.014, 2.0, -4.2, 0.007, 7.5, '#3f6b52');
    b.add(new THREE.CylinderGeometry(0.045, 0.06, 0.9, 10), C.brass, 5.2, 1.25, 9.3, { rz: 1.1, ry: 0.5 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), C.woodDark, 5.2 + Math.sin(a) * 0.18, 0.58, 9.3 + Math.cos(a) * 0.18, { rx: Math.cos(a) * 0.3, rz: -Math.sin(a) * 0.3 }); }
    block(5.2, 9.3, 0.5, 0.5);
  }
  // A chandelier.
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), C.brass, 0, H - 0.35, 9.8);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.07, 10, 8), '#fff2c4', Math.sin(a) * 0.5, H - 0.72, 9.8 + Math.cos(a) * 0.5, { basic: true }); b.box(0.5, 0.02, 0.02, Math.sin(a) * 0.25, H - 0.74, 9.8 + Math.cos(a) * 0.25, C.brass, { ry: a + Math.PI / 2 }); }
  for (const [x, z, p] of [[0, 9.8, 16], [0, 4, 8], [0, -3.4, 9], [-8.5, 7.5, 6], [0, 19, 12]]) { const l = new THREE.PointLight(0xffe2b0, p, 13); l.position.set(x, H - 0.8, z); scene.add(l); }
  // (a reader's room, not a bare one: a rug under the lectern, a standing lamp, plates on the walls, books in heaps)
  b.add(new THREE.PlaneGeometry(3.2, 2.6).rotateX(-Math.PI / 2), C.rugEdge, 0, 0.008, -3.8);
  b.add(new THREE.PlaneGeometry(3.0, 2.4).rotateX(-Math.PI / 2), C.rug, 0, 0.014, -3.8);
  b.add(new THREE.PlaneGeometry(2.2, 1.6).rotateX(-Math.PI / 2), C.wall, 0, 0.02, -3.8);
  b.add(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 10), C.woodDark, 3.4, 0.02, -4.5); b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), C.brass, 3.4, 0.77, -4.5);
  b.add(new THREE.CylinderGeometry(0.14, 0.24, 0.3, 10), C.cream, 3.4, 1.62, -4.5);
  block(3.4, -4.5, 0.4, 0.4);
  for (const [x, z, ry, col] of [[-3.955, -3.2, 0, C.wall], [-3.955, -4.4, 0, C.woodLight], [3.955, -5.6, 0, C.stone], [3.955, -3.6, 0, C.rug]]) {
    const sx = Math.sign(x); void ry;
    b.box(0.03, 0.7, 0.54, x, 1.9, z, C.woodDark); b.box(0.012, 0.56, 0.4, x - sx * 0.018, 1.9, z, C.cream); b.box(0.012, 0.3, 0.22, x - sx * 0.028, 1.93, z, col);
  }
  for (const [x, z, n] of [[1.5, -5.9, 4], [-1.6, -0.6, 3], [-3.3, -6.3, 5]]) for (let i = 0; i < n; i++) b.box(0.3 - (i % 2) * 0.04, 0.06, 0.22, x, 0.03 + i * 0.06, z, [C.rug, C.wall, C.brass, C.cream, C.woodLight][(i + n) % 5], { ry: i * 0.5 });
  // The reading room: a daybed, a map cabinet, the back door.
  b.box(0.8, 0.34, 1.9, 3.3, 0.17, -2.2, '#2f4f6a'); b.box(0.8, 0.5, 0.14, 3.3, 0.5, -3.1, '#2f4f6a'); block(3.3, -2.2, 0.9, 2);
  b.box(0.6, 1.0, 1.4, -3.6, 0.5, -1.2, C.wood); for (let i = 0; i < 5; i++) b.box(0.02, 0.14, 1.3, -3.29, 0.16 + i * 0.18, -1.2, C.woodLight); block(-3.6, -1.2, 0.7, 1.5);
  const backHinge = new THREE.Group();
  backHinge.position.set(2.6 - 0.5, 0, -6.97);
  const backDoor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.06), new THREE.MeshLambertMaterial({ color: '#2f3d36' }));
  backDoor.position.set(0.5, 1.1, 0);
  backHinge.add(backDoor);
  scene.add(backHinge);
  b.box(1.2, 2.36, 0.08, 2.6, 1.18, -7.0, C.woodLight);
  const dawn = plane(canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#9fd3ff'); s.addColorStop(1, '#ffe9c4'); g.fillStyle = s; g.fillRect(0, 0, w, h); }), 1.0, 2.2);
  dawn.position.set(2.6, 1.1, -6.985); dawn.visible = false; scene.add(dawn);
  // Lids over the hidden rooms' doorways (so nothing is seen through the wall before its time).
  const lidRead = lid(1.6, 2.1, 0, 1.05, 1.0, 0, '#141010'); // (in the doorway behind the bookcase until it turns)
  lid(0.62, 0.7, -6.02, 0.46, 7.5, -Math.PI / 2, '#0d0b09'); // (the vault's side of the way through the fireback)
  const lidVault = lid(1.3, 1.2, -5.895, 0.6, 7.5, Math.PI / 2, '#0d0b09');
  lidVault.visible = false; // (the fireback itself covers it)
  // The doctor (old, round glasses, a cardigan), unseen until the end.
  const doctor = createCharacter({ model: 'jacket-black', pants: 'black', shoes: 'black', hair: 'gray', hairStyle: 'short', skin: 'light' });
  doctor.root.position.set(-9.0, 0, 6.4); doctor.root.rotation.y = Math.PI / 2; doctor.root.visible = false;
  scene.add(doctor.root);

  // --- The album: a grey alley ----------------------------------------------------
  const AX = -55;
  room([ZONES.album[0], ZONES.album[1], ZONES.studio[2], ZONES.album[3]], GREY(120), null, null);
  fence(ZONES.album, [['n', AX - 0.7, AX + 0.7, () => state.studio]]);
  fence(ZONES.studio, [['s', AX - 0.7, AX + 0.7]]);
  const grey = new Batch();
  for (const sx of [-1, 1]) {
    const x = AX + sx * 3.2;
    for (let i = 0; i < 7; i++) {
      const z = 9.4 - i * 3.1, hh = 3.2 + ((i * 3 + (sx > 0 ? 1 : 0)) % 3) * 0.7, v = 150 + ((i * 37) % 4) * 14;
      grey.box(0.4, hh, 3.0, x, hh / 2, z, GREY(v));
      grey.box(0.7, 0.14, 3.1, x - sx * 0.2, hh + 0.07, z, GREY(90)); // the eaves
      for (let k = 0; k < 2; k++) { grey.box(0.06, 0.8, 0.7, x - sx * 0.2, 1.9, z - 0.7 + k * 1.4, GREY(70)); grey.box(0.07, 0.06, 0.8, x - sx * 0.2, 1.46, z - 0.7 + k * 1.4, GREY(200)); }
      if (i % 2 === (sx > 0 ? 0 : 1)) grey.box(0.05, 1.9, 0.66, x - sx * 0.2, 0.95, z, GREY(95)); // a door (between the windows, not under them)
    }
  }
  for (let z = 10; z > -11; z -= 1.4) grey.box(0.9, 0.006, 0.02, AX + ((z * 10) % 3) - 1, 0.004, z, GREY(100)); // paving joints
  for (const [x, z] of [[AX - 2.3, 9], [AX + 2.2, -3]]) { grey.add(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), GREY(60), x, 2.1, z); grey.box(1.4, 0.05, 0.05, x, 3.9, z, GREY(60)); } // poles
  for (let z = 9; z > -9; z -= 0.6) grey.box(0.012, 0.012, 0.6, AX - 1.2 + Math.sin(z) * 0.2, 3.85 - Math.abs(Math.sin(z * 0.5)) * 0.2, z, GREY(40)); // wires
  // A handcart of briquettes, laundry on a line.
  grey.box(1.0, 0.1, 0.6, AX + 1.8, 0.45, 8.6, GREY(110)); for (const s of [-1, 1]) grey.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14).rotateZ(Math.PI / 2), GREY(60), AX + 1.8 + s * 0.52, 0.3, 8.6);
  for (let i = 0; i < 8; i++) grey.add(new THREE.CylinderGeometry(0.09, 0.09, 0.13, 10), GREY(35), AX + 1.5 + (i % 4) * 0.2, 0.57 + Math.floor(i / 4) * 0.13, 8.5 + (i % 2) * 0.2);
  block(AX + 1.8, 8.6, 1.2, 0.8);
  for (let i = 0; i < 5; i++) grey.box(0.5, 0.6, 0.01, AX - 1.6 + i * 0.75, 2.9, 5.4, GREY(190 + (i % 3) * 20));
  grey.box(4.6, 0.012, 0.012, AX, 3.22, 5.4, GREY(50));
  // The six things that may keep a colour: each built grey, with a coloured twin shown by the game.
  const THINGS = {
    postbox: { x: AX - 2.75, z: 7, make: (t, c) => { t.add(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 12), c, 0, 0.75, 0); t.add(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, 1.2, 0); t.add(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 8), GREY(60), 0, 0.15, 0); t.box(0.2, 0.03, 0.02, 0, 1.05, 0.2, GREY(30)); } },
    awning: { x: AX + 2.55, z: 4.2, make: (t, c) => { t.box(0.9, 0.05, 1.8, -0.3, 2.2, 0, c, { rz: 0.35 }); for (let i = 0; i < 5; i++) t.box(0.1, 0.16, 0.36, -0.72, 1.98, -0.72 + i * 0.36, i % 2 ? c : GREY(225)); } },
    bicycle: { x: AX - 2.6, z: 1.2, make: (t, c) => { for (const s of [-1, 1]) t.add(new THREE.TorusGeometry(0.3, 0.025, 6, 18).rotateY(Math.PI / 2), GREY(40), 0, 0.32, s * 0.5); t.box(0.04, 0.04, 1.0, 0, 0.6, 0, c); t.box(0.04, 0.5, 0.04, 0, 0.7, -0.2, c); t.box(0.04, 0.5, 0.04, 0, 0.75, 0.42, c, { rx: -0.3 }); t.box(0.4, 0.03, 0.03, 0, 1.0, 0.5, GREY(40)); t.box(0.12, 0.05, 0.24, 0, 0.97, -0.2, GREY(30)); } },
    window: { x: AX + 2.72, z: -1.8, make: (t, c) => { t.box(0.05, 0.8, 0.9, 0, 1.9, 0, c); t.box(0.06, 0.82, 0.04, 0, 1.9, 0, GREY(230)); t.box(0.06, 0.04, 0.92, 0, 1.9, 0, GREY(230)); t.box(0.14, 0.06, 1.0, -0.05, 1.46, 0, GREY(200)); } },
    gate: { x: AX - 2.85, z: -5, make: (t, c) => { t.box(0.08, 2.0, 1.3, 0, 1.0, 0, c); for (let i = 0; i < 4; i++) t.add(new THREE.SphereGeometry(0.04, 8, 6), GREY(210), 0.05, 0.5 + (i % 2) * 0.9, -0.35 + Math.floor(i / 2) * 0.7); t.box(0.5, 0.12, 1.6, 0.05, 2.1, 0, GREY(80)); } },
    lantern: { x: AX + 2.6, z: -7.6, make: (t, c) => { t.box(0.4, 0.03, 0.03, -0.2, 2.4, 0, GREY(50)); t.add(new THREE.SphereGeometry(0.2, 12, 10), c, -0.4, 2.1, 0, { sy: 1.25 }); t.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10), GREY(40), -0.4, 2.36, 0); t.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10), GREY(40), -0.4, 1.84, 0); } },
  };
  const things = {};
  for (const id of ALLEY) {
    const q = THINGS[id], g = new THREE.Group(), gg = new Batch();
    q.make(gg, GREY(id === 'window' ? 60 : 128));
    gg.flush(g);
    g.position.set(q.x, 0, q.z);
    scene.add(g);
    if (id === 'postbox' || id === 'bicycle') block(q.x, q.z, 0.5, id === 'bicycle' ? 1.3 : 0.5);
    things[id] = { q, grey: g, col: null, color: '' };
  }
  // The photo studio at the alley's end: a shopfront, a round sign that is a clock face, a shutter.
  grey.box(6, 3.4, 0.3, AX, 1.7 + 2.3, -11, GREY(165)); for (const sx of [-1, 1]) grey.box(2.25, 2.3, 0.3, AX + sx * 1.875, 1.15, -11, GREY(165));
  grey.box(1.8, 0.3, 0.5, AX, 2.5, -10.8, GREY(70));
  const sign = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  sign.position.set(AX + 1.5, 2.0, -10.82);
  scene.add(sign);
  const drawSign = (hour) => canvasTexture(128, 128, (g, w) => {
    g.fillStyle = '#f1ede2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.strokeStyle = '#333'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillStyle = '#333'; g.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 2, 4, 4); }
    if (hour) { const a = (hour / 12) * Math.PI * 2; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * 30, 64 - Math.cos(a) * 30); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 64 - 44); g.stroke(); }
    void w;
  });
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.5, DOOR_H, 0.06), new THREE.MeshLambertMaterial({ color: GREY(105) }));
  shutter.position.set(AX, DOOR_H / 2, -10.9);
  scene.add(shutter);
  // Inside: a showcase, a view camera on its tripod, a painted backdrop, a bench.
  grey.add(new THREE.PlaneGeometry(6, 3.2), GREY(185), AX, 1.6, -15.98);
  grey.add(new THREE.PlaneGeometry(5, 3.2), GREY(170), AX - 2.98, 1.6, -13.5, { ry: Math.PI / 2 }); grey.add(new THREE.PlaneGeometry(5, 3.2), GREY(170), AX + 2.98, 1.6, -13.5, { ry: -Math.PI / 2 });
  grey.add(new THREE.PlaneGeometry(6, 5).rotateX(Math.PI / 2), GREY(60), AX, 3.2, -13.5);
  grey.box(1.4, 0.8, 0.5, AX, 0.4, -15.0, GREY(95)); grey.box(1.3, 0.04, 0.42, AX, 0.82, -15.0, GREY(215)); block(AX, -15.0, 1.5, 0.6);
  for (let i = 0; i < 3; i++) grey.box(0.03, 0.03, 1.2, AX - 2 + (i - 1) * 0.16, 0.55, -13.6, GREY(50), { rx: 0.12 * (i - 1), rz: 0.1 * (i - 1) });
  grey.box(0.3, 0.3, 0.4, AX - 2, 1.25, -13.6, GREY(45)); grey.add(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 10).rotateZ(Math.PI / 2), GREY(25), AX - 1.8, 1.25, -13.6); block(AX - 2, -13.6, 0.6, 0.6);
  grey.box(1.6, 2.2, 0.05, AX + 1.9, 1.1, -15.9, GREY(215)); grey.box(1.0, 0.36, 0.4, AX + 1.9, 0.18, -15.4, GREY(80));
  for (let i = 0; i < 6; i++) grey.box(0.3, 0.36, 0.02, AX - 2.2 + (i % 3) * 0.42, 2.0 + Math.floor(i / 3) * 0.48, -15.96, GREY(i % 2 ? 60 : 235)); // framed portraits
  grey.flush(scene);
  // The album's sky and sun: a backdrop the clock's hands move.
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: '#f5f5f0' }));
  scene.add(sunDisc);
  const sunLight = new THREE.DirectionalLight(0xffffff, 0);
  scene.add(sunLight, sunLight.target);
  sunLight.target.position.set(AX, 0, 0);
  // The page's edge: the way back, a tall strip of paper light at the alley's mouth (one in every book).
  const edges = [];
  const edge = (x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.85, side: THREE.DoubleSide })); m.position.set(x, 1.3, z); scene.add(m); edges.push(m); return m; };
  edge(AX, 10.9);

  // --- The atlas: I walk on the open map ---------------------------------------------
  const MX = (ZONES.atlas[0] + ZONES.atlas[1]) / 2;
  room(ZONES.atlas, C.paperDark, null, null);
  fence(ZONES.atlas);
  // Far round it: the doctor's desk, enormous (a pencil like a felled tree, an ink bottle like a tower).
  const big = new Batch();
  big.add(new THREE.PlaneGeometry(33, 40).rotateX(-Math.PI / 2), '#2f5a44', -29.25, -0.3, 0);
  big.add(new THREE.CylinderGeometry(0.5, 0.5, 14, 6).rotateZ(Math.PI / 2), '#d9a82e', MX, 0.2, -6.4, { ry: 0.08 });
  big.add(new THREE.ConeGeometry(0.5, 1.4, 6).rotateZ(-Math.PI / 2), '#e8d2a8', MX + 7.7, 0.2, -7.0, { ry: 0.08 });
  big.add(new THREE.CylinderGeometry(2.2, 2.2, 3.4, 10), '#1b2a44', MX + 13, 1.4, -3); big.add(new THREE.CylinderGeometry(1.0, 1.0, 1.2, 10), '#1b2a44', MX + 13, 3.6, -3);
  big.add(new THREE.TorusGeometry(3.2, 0.35, 8, 24).rotateX(Math.PI / 2), C.brass, MX - 14, 0.1, 2); // the magnifier's rim
  big.flush(scene);
  const landTex = (i) => canvasTexture(128, 512, (g, w, h) => {
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,74,48,.35)'; g.lineWidth = 1;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(w * (0.3 + ((i * 3 + k) % 5) * 0.1), h * (0.15 + k * 0.14), 30 - k * 3, 18, k, 0, 7); g.stroke(); } // contour lines
    g.strokeStyle = '#8a5a3a'; g.setLineDash([8, 6]); g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.5, h); g.bezierCurveTo(w * 0.1, h * 0.7, w * 0.9, h * 0.4, w * 0.5, 0); g.stroke(); g.setLineDash([]); // a road
    g.fillStyle = 'rgba(90,74,48,.5)'; for (let k = 0; k < 9; k++) g.fillRect(8 + ((k * 53 + i * 17) % (w - 20)), 20 + ((k * 97 + i * 31) % (h - 40)), 6, 5); // houses
  });
  const lands = Array.from({ length: CREASES + 1 }, (_, i) => {
    const g = new THREE.Group();
    const top = plane(landTex(i), LAND_W, 9.6);
    top.rotation.x = -Math.PI / 2; top.position.y = 0.012;
    g.add(top);
    // Low hills and woods in relief.
    const rb = new Batch();
    for (let k = 0; k < 3; k++) rb.add(new THREE.SphereGeometry(0.5 + ((i + k) % 3) * 0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), k % 2 ? '#c9b98a' : '#b9c29a', -0.6 + ((i * 2 + k * 3) % 5) * 0.3, 0, -3.6 + k * 2.9 + (i % 2), { sy: 0.45 });
    for (let k = 0; k < 5; k++) rb.add(new THREE.ConeGeometry(0.1, 0.3, 6), '#5a7a4a', -0.8 + ((i * 3 + k * 2) % 6) * 0.3, 0.15, 3.6 - k * 1.7 - (i % 3) * 0.3);
    rb.flush(g);
    scene.add(g);
    return { g, mark: null };
  });
  // The marks: one small landmark on each land (which is the game's).
  const MARK_MAKE = {
    tower: (t) => { t.add(new THREE.CylinderGeometry(0.05, 0.14, 0.9, 8), '#c0392b', 0, 0.45, 0); t.add(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), '#eee', 0, 0.62, 0); t.add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), '#888', 0, 1.05, 0); },
    bridge: (t) => { t.add(new THREE.TorusGeometry(0.3, 0.05, 6, 14, Math.PI), '#8a8a8a', 0, 0.02, 0); t.box(0.76, 0.04, 0.18, 0, 0.33, 0, '#a9a9a9'); },
    tree: (t) => { t.add(new THREE.CylinderGeometry(0.04, 0.06, 0.3, 6), '#6b4a2f', 0, 0.15, 0); t.add(new THREE.SphereGeometry(0.26, 10, 8), '#3f8f4a', 0, 0.5, 0); },
    well: (t) => { t.add(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12, 1, true), '#9a958a', 0, 0.11, 0); for (const s of [-1, 1]) t.box(0.03, 0.5, 0.03, s * 0.2, 0.3, 0, '#6b4a2f'); t.box(0.5, 0.04, 0.26, 0, 0.56, 0, '#8a3a2a'); },
    gate: (t) => { for (const s of [-1, 1]) t.add(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), '#c0392b', s * 0.25, 0.35, 0); t.box(0.76, 0.05, 0.07, 0, 0.7, 0, '#c0392b'); t.box(0.6, 0.04, 0.05, 0, 0.56, 0, '#c0392b'); },
    rock: (t) => { t.add(new THREE.DodecahedronGeometry(0.26), '#7d7a74', 0, 0.2, 0, { sy: 0.8 }); t.add(new THREE.DodecahedronGeometry(0.14), '#8d8a84', 0.22, 0.1, 0.1); },
  };
  const markModels = Object.fromEntries(MARKS.map((id) => { const g = new THREE.Group(), t = new Batch(); MARK_MAKE[id](t); t.flush(g); g.scale.setScalar(1.5); scene.add(g); return [id, g]; }));
  // The gaps: a river, a chasm, thorns, a marsh, a cliff; each folds away.
  const GAP_COL = ['#3f7fb5', '#2a221c', '#5a6a3a', '#6a7a5a', '#8c8576'];
  const gaps = Array.from({ length: CREASES }, (_, i) => {
    const g = new THREE.Group(), t = new Batch();
    t.add(new THREE.PlaneGeometry(GAP_W, 9.6).rotateX(-Math.PI / 2), GAP_COL[i], 0, 0.006, 0);
    if (i === 0) for (let k = 0; k < 7; k++) t.box(0.5, 0.004, 0.05, ((k * 3) % 5) * 0.1 - 0.2, 0.01, -4 + k * 1.3, '#9fd3ef');
    if (i === 1) t.box(GAP_W * 0.8, 0.5, 9.6, 0, -0.26, 0, '#0d0b09');
    if (i === 2) for (let k = 0; k < 16; k++) t.add(new THREE.ConeGeometry(0.1, 0.5, 5), '#3d4a2a', ((k * 7) % 6) * 0.14 - 0.35, 0.25, -4.5 + k * 0.6, { rz: ((k % 3) - 1) * 0.4 });
    if (i === 3) for (let k = 0; k < 12; k++) t.add(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), '#4a5a3a', ((k * 5) % 7) * 0.12 - 0.36, 0.25, -4.4 + k * 0.8);
    if (i === 4) t.box(GAP_W, 0.9, 7.8, 0, 0.45, -1.0, '#8c8576');
    // one narrow way over, at alternate ends (so the whole map can be walked, zigzag): a plank, a ford, a ledge
    t.box(GAP_W + 0.3, 0.05, 1.5, 0, 0.03, i % 2 ? -3.95 : 3.95, '#8a6a3a');
    for (const sz of [-1, 1]) t.box(GAP_W + 0.3, 0.05, 0.05, 0, 0.42, (i % 2 ? -3.95 : 3.95) + sz * 0.7, '#6a4a2a');
    t.flush(g);
    scene.add(g);
    // (a wall for each place the folds can leave this gap: the walls do not move, they switch)
    for (let k = 0; k <= Math.min(i, 2); k++) block(landX(i) + LAND_W / 2 + GAP_W / 2 - k * GAP_W, i % 2 ? 1.0 : -1.0, GAP_W + 0.1, 7.8, () => state.folds.includes(i) || state.folds.filter((f) => f < i).length !== k);
    return { g, a: 0 };
  });
  const cross = new THREE.Group();
  { const t = new Batch(); t.box(0.7, 0.012, 0.12, 0, 0.02, 0, '#b5302a', { ry: Math.PI / 4 }); t.box(0.7, 0.012, 0.12, 0, 0.02, 0, '#b5302a', { ry: -Math.PI / 4 }); t.flush(cross); }
  scene.add(cross);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: '#3a2a1c' }));
  hole.rotation.x = -Math.PI / 2; hole.visible = false; scene.add(hole);
  const stairs = new THREE.Group();
  { const t = new Batch(); t.box(1.0, 0.02, 1.4, 0, 0.012, 0, '#2a221c'); for (let k = 0; k < 4; k++) t.box(0.9, 0.02, 0.2, 0, 0.03, -0.5 + k * 0.33, k % 2 ? '#5a4a3a' : '#7a6a5a'); t.flush(stairs); }
  stairs.visible = false; scene.add(stairs);
  // A compass rose drawn on the corner, the atlas's ribbon where I arrive.
  const rose = plane(canvasTexture(128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? '#8a5a3a' : '#5a4a30'; g.beginPath(); g.moveTo(0, -60 + (i % 2) * 22); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); } g.strokeStyle = '#5a4a30'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); }, { clear: true }), 2, 2, { clear: true });
  rose.rotation.x = -Math.PI / 2; rose.position.set(-20, 0.016, 3.6); scene.add(rose);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.2), new THREE.MeshBasicMaterial({ color: '#b5302a' }));
  ribbon.rotation.x = -Math.PI / 2; scene.add(ribbon);
  const atlasEdge = edge(0, 4.9);
  // Under the map: a narrow way of brown paper, and at its end a stand with a page.
  room(ZONES.under, '#4a3a2a', '#5a4a36', '#3a2c20', 2.4);
  fence(ZONES.under);
  b.box(0.5, 0.9, 0.5, -28, 0.45, -17, C.stone); b.box(0.36, 0.02, 0.3, -28, 0.92, -17, C.paper, { rx: 0.2 }); block(-28, -17, 0.6, 0.6);
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6), '#3a2c20', -30.6 + (i % 2) * 5.2, 1.2, -12.5 - Math.floor(i / 2) * 3.5);
  const underLamp = new THREE.PointLight(0xffd9a0, 6, 9); underLamp.position.set(-28, 1.9, -15); scene.add(underLamp);
  edge(-28, -11.1);
  // (from the map this room is a great closed book lying beyond the paper's edge, not a shed without a roof;
  // from inside, its own dark closes it in: the camera rides above its walls)
  const underBook = new THREE.Group();
  for (const [w, h, d, y, color] of [[7.4, 0.18, 8.4, 0.09, '#5a2620'], [6.9, 2.5, 8.0, 1.43, '#e2d5b2'], [7.4, 0.18, 8.4, 2.77, '#6a2f2a'], [0.5, 0.02, 8.4, 2.87, '#c9a23f']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(-28 + (h === 0.02 ? -2.4 : 0), y, -14.5); underBook.add(m);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.86, 8.4), new THREE.MeshLambertMaterial({ color: '#5a2620' }));
  spine.position.set(-31.6, 1.43, -14.5); underBook.add(spine);
  scene.add(underBook);
  const underSky = new THREE.Mesh(new THREE.BoxGeometry(9.6, 16, 10.6), new THREE.MeshBasicMaterial({ color: '#1a1410', side: THREE.BackSide }));
  underSky.position.set(-28, 5, -14.5); underSky.visible = false; scene.add(underSky);

  // --- The picture book: four pages ---------------------------------------------------
  const TX = 28;
  room(ZONES.tale, '#f4ecd6', null, null);
  fence(ZONES.tale, [['n', TX - 0.6, TX + 0.6, () => state.lit]]);
  room(ZONES.hut, '#8a6a4a', '#a8845a', '#5a4030', 2.6);
  fence(ZONES.hut, [['s', TX - 0.6, TX + 0.6]]);
  const SKY = { dawn: '#ffd9c2', noon: '#bfe3f7', dusk: '#f3b27a', night: '#27305a' };
  const GROUND = { dawn: '#b9d49a', noon: '#9fcf7a', dusk: '#c9b46a', night: '#4a5f6a' };
  const pages = {};
  for (const id of PAGES) {
    const g = new THREE.Group(), t = new Batch();
    t.add(new THREE.PlaneGeometry(11, PAGE_D - 0.5).rotateX(-Math.PI / 2), GROUND[id], 0, 0.01, 0);
    // The sky of the page stands behind it like a card; the sun (or moon) in its corner tells the hour.
    for (const sx of [-1, 1]) t.add(new THREE.PlaneGeometry(PAGE_D - 0.5, 4), SKY[id], sx * 5.5, 2, 0, { ry: -sx * Math.PI / 2, basic: true });
    const sunAt = { dawn: [-4.2, 0.9], noon: [0, 3.3], dusk: [4.2, 0.9], night: [3.2, 3.0] }[id];
    t.add(new THREE.CircleGeometry(0.42, 18), id === 'night' ? '#f3efd0' : id === 'dusk' ? '#e8603a' : '#ffd23f', 5.45, sunAt[1], sunAt[0] * 0.7, { ry: -Math.PI / 2, basic: true });
    t.add(new THREE.CircleGeometry(0.42, 18), id === 'night' ? '#f3efd0' : id === 'dusk' ? '#e8603a' : '#ffd23f', -5.45, sunAt[1], -sunAt[0] * 0.7, { ry: Math.PI / 2, basic: true });
    // A path up the middle, tufts, flowers (drawn simply, as a picture book is).
    t.add(new THREE.PlaneGeometry(1.3, PAGE_D - 0.5).rotateX(-Math.PI / 2), id === 'night' ? '#6a6a5a' : '#e2cf9a', 0, 0.014, 0);
    for (let k = 0; k < 10; k++) { const x = -4.6 + ((k * 37) % 92) / 10, z = -3 + ((k * 53) % 60) / 10; if (Math.abs(x) < 1) continue; t.add(new THREE.ConeGeometry(0.12, 0.3, 5), id === 'night' ? '#3a4a4a' : '#6aa84f', x, 0.15, z); if (id === 'noon') t.add(new THREE.SphereGeometry(0.07, 6, 5), ['#e8505b', '#ffd23f', '#fff', '#b9a0ff'][k % 4], x + 0.2, 0.2, z + 0.1); }
    if (id === 'dawn') { // the tree whose low branch comes off
      t.add(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 8), '#7a5433', -2.4, 0.9, -0.6); for (const [x, y, z, r] of [[-2.4, 2.3, -0.6, 0.9], [-3.0, 1.9, -0.2, 0.6], [-1.8, 2.0, -1.0, 0.65]]) t.add(new THREE.SphereGeometry(r, 10, 8), '#5fae5a', x, y, z);
      for (const [x, z] of [[3, 1.5], [3.8, -1.2]]) { t.add(new THREE.CylinderGeometry(0.1, 0.14, 1.0, 6), '#7a5433', x, 0.5, z); t.add(new THREE.SphereGeometry(0.55, 8, 6), '#78c06a', x, 1.3, z); }
    }
    if (id === 'noon') { // a well and a washing line
      t.add(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 14, 1, true), '#b9b2a4', 2.6, 0.25, 0.4); for (const s of [-1, 1]) t.box(0.06, 1.2, 0.06, 2.6 + s * 0.5, 0.6, 0.4, '#7a5433'); t.box(1.3, 0.08, 0.5, 2.6, 1.24, 0.4, '#b5302a');
      for (const [x, z] of [[-3.2, 1.4], [-2.2, -1.8]]) { t.add(new THREE.CylinderGeometry(0.1, 0.14, 1.0, 6), '#7a5433', x, 0.5, z); t.add(new THREE.SphereGeometry(0.6, 8, 6), '#6ab85a', x, 1.3, z); }
    }
    if (id === 'dusk') { // the stream across
      t.add(new THREE.PlaneGeometry(11, 1.5).rotateX(-Math.PI / 2), '#5a9ac9', 0, 0.018, 0); for (let k = 0; k < 6; k++) t.box(0.7, 0.004, 0.05, -4.4 + k * 1.7, 0.022, ((k % 3) - 1) * 0.4, '#bfe3f7');
      for (const [x, z] of [[-3.6, 2.2], [3.4, -2.4], [-2.8, -2.6]]) { t.add(new THREE.CylinderGeometry(0.1, 0.14, 1.0, 6), '#6a4a2f', x, 0.5, z); t.add(new THREE.SphereGeometry(0.55, 8, 6), '#c98a3a', x, 1.3, z); }
      for (const x of [-1.4, 1.5]) t.add(new THREE.DodecahedronGeometry(0.25), '#8d8a84', x, 0.1, 0.9);
    }
    if (id === 'night') { // the hut, its back to the page's north edge
      t.box(4.2, 2.2, 0.3, 0, 1.1, -3.6, '#a8845a'); t.add(new THREE.ConeGeometry(3.3, 1.5, 4), '#7a3a2a', 0, 2.95, -4.4, { ry: Math.PI / 4 });
      t.box(0.5, 0.9, 0.5, 1.6, 3.0, -4.6, '#8c8576');
      for (const [x, z] of [[-4, 1], [4.1, 0.2], [-3.4, -2]]) t.add(new THREE.ConeGeometry(0.6, 2.0, 7), '#2f4f3f', x, 1.0, z);
      for (let k = 0; k < 14; k++) t.add(new THREE.SphereGeometry(0.03, 5, 4), '#fff', -5.4, 1.2 + ((k * 37) % 26) / 10, -3.4 + ((k * 53) % 68) / 10, { basic: true });
    }
    t.flush(g);
    scene.add(g);
    pages[id] = { g };
  }
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 6), new THREE.MeshLambertMaterial({ color: '#7a5433' }));
  branch.rotation.z = Math.PI / 2 - 0.2;
  pages.dawn.g.add(branch); branch.position.set(-1.5, 1.3, -0.5);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 2.0), new THREE.MeshLambertMaterial({ color: '#7a5433' }));
  plank.position.set(0, 0.07, 0); plank.visible = false; pages.dusk.g.add(plank);
  const hutWin = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ color: '#1c1a22' }));
  hutWin.position.set(-1.2, 1.3, -3.44); pages.night.g.add(hutWin);
  const hutDoor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.08), new THREE.MeshLambertMaterial({ color: '#6b4630' }));
  hutDoor.position.set(0, 0.9, -3.42); pages.night.g.add(hutDoor);
  for (let slot = 0; slot < PAGES.length; slot++) block(TX, pageZ(slot), 11, 1.4, () => state.bridge || state.pages.indexOf('dusk') !== slot); // (the stream, wherever its page is)
  edge(TX, 16.9);
  // Inside the hut: the little study on a table, a shelf with a silhouette of five boards, a stove.
  b.box(1.4, 0.6, 0.9, TX, 0.3, -20.8, C.wood); block(TX, -20.8, 1.5, 1.0);
  const mini = new THREE.Group();
  { const t = new Batch(); t.box(1.1, 0.03, 0.7, 0, 0.015, 0, '#6b4a2f'); t.box(1.1, 0.3, 0.02, 0, 0.18, -0.34, '#3f5247'); t.box(0.02, 0.3, 0.7, 0.54, 0.18, 0, '#3f5247'); t.box(0.26, 0.1, 0.14, 0.05, 0.08, 0.05, '#5a3a22'); t.box(0.2, 0.004, 0.14, 0, 0.032, 0.25, '#7a2a2a'); t.flush(mini); }
  mini.position.set(TX, 0.6, -20.8); scene.add(mini);
  const miniCases = [[-0.3, -0.3, 0], [0.3, -0.3, 0], [0.5, -0.05, -Math.PI / 2]].map(([x, z, ry]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), new THREE.MeshLambertMaterial({ color: '#7d5532' })); m.position.set(x, 0.14, z); m.rotation.y = ry; mini.add(m); return m; });
  void miniCases;
  b.box(0.2, 1.5, 0.9, TX + 2.85, 0.75, -19.4, C.woodDark); block(TX + 2.8, -19.4, 0.4, 1.0);
  const hutBoards = Array.from({ length: SHELVES }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.8), new THREE.MeshLambertMaterial({ color: C.woodLight })); scene.add(m); return m; });
  b.add(new THREE.CylinderGeometry(0.3, 0.34, 0.8, 10), '#2c2e33', TX - 2.3, 0.4, -20.8); b.add(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), '#2c2e33', TX - 2.3, 1.7, -20.8); block(TX - 2.3, -20.8, 0.7, 0.7);
  const hutLamp = new THREE.PointLight(0xffc27a, 7, 8); hutLamp.position.set(TX, 1.9, -19.5); scene.add(hutLamp);
  // (the inside of the hut is a room of its own at the book's north end, while the hut itself stands on the night
  // page, wherever that page is: from the pages the room showed alone, open and roofless, "does the hut open apart
  // from itself? I can't get there", Yozi 2026-12-20. From the pages it is covered in the paper's own colour; from
  // inside, its own dark closes it in, as under the map; and once the lamp is lit the door on the page is a dark way in)
  const hutHide = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.75, 5.2), new THREE.MeshBasicMaterial({ color: '#f4ecd6' }));
  hutHide.position.set(TX, 1.375, -19.55); hutHide.visible = false; hutHide.name = 'hutHide'; scene.add(hutHide);
  const hutSky = new THREE.Mesh(new THREE.BoxGeometry(9.4, 16, 8.4), new THREE.MeshBasicMaterial({ color: '#2a1f18', side: THREE.BackSide }));
  hutSky.position.set(TX, 5, -19.5); hutSky.visible = false; hutSky.name = 'hutSky'; scene.add(hutSky);
  const hutGap = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.8), new THREE.MeshBasicMaterial({ color: '#2a1f18' }));
  hutGap.position.set(0, 0.9, -3.43); hutGap.visible = false; pages.night.g.add(hutGap);

  // --- The sea book ------------------------------------------------------------------
  const SX = 55;
  // Sand that falls away to the north; the water is one sheet whose height is the tank's.
  b.add(new THREE.PlaneGeometry(22, 9).rotateX(-Math.PI / 2), '#e6d3a0', SX, 0, 6.5);
  b.add(new THREE.PlaneGeometry(22, 15).rotateX(-Math.PI / 2), '#b9a878', SX, -0.7, -5);
  b.box(22, 0.7, 0.2, SX, -0.35, 2.05, '#cdb98a', { rx: 0.6 });
  fence(ZONES.sea);
  block(SX, -5.2, 20, 14.2); // the sea: I do not walk into it (the boat takes me)
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), new THREE.MeshLambertMaterial({ color: '#2f7fb5', transparent: true, opacity: 0.78 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(SX, 0, -4.5);
  scene.add(sea);
  const seaSky = plane(canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7fbfe8'); s.addColorStop(1, '#e8f4fa'); g.fillStyle = s; g.fillRect(0, 0, w, h); }), 26, 9);
  seaSky.position.set(SX, 4.2, -12.4); scene.add(seaSky);
  // The rock with the marks of old tides (five lines; one is stained dark: the game's).
  b.add(new THREE.DodecahedronGeometry(1.1), '#7d7a74', 47, 0.2, 2.6, { sy: 1.3 }); block(47, 2.8, 1.8, 1.6);
  const tides = Array.from({ length: LEVELS }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: '#c9c4b8' })); m.position.set(47, waterY(i) + 0.42, 3.72); scene.add(m); return m; });
  // The wreck: a hull heeled over, a mast, the hatch on its high side.
  const wreck = new THREE.Group();
  { const t = new Batch();
    t.add(new THREE.CylinderGeometry(1.0, 0.6, 4.6, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), '#5b4027', 0, 0.3, 0, { rx: Math.PI });
    t.box(4.6, 0.08, 1.9, 0, 0.32, 0, '#7a5a38'); t.box(1.2, 0.7, 1.4, 1.5, 0.7, 0, '#4a3320');
    t.add(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 8), '#3d2a18', -0.4, 1.8, 0, { rz: 0.12 }); t.box(1.5, 0.05, 0.05, -0.5, 2.6, 0, '#3d2a18', { rz: 0.3 });
    t.box(0.9, 1.0, 0.02, -0.6, 2.0, 0.03, '#d9cfb4', { rz: 0.2 });
    t.box(0.6, 0.05, 0.6, 0.2, 0.37, 0, '#2a1c10'); // the hatch
    t.flush(wreck); }
  wreck.rotation.z = 0.2; wreck.rotation.y = 0.3;
  scene.add(wreck);
  // The rowing boat on its rope, the post, the cairn.
  const boat = new THREE.Group();
  { const t = new Batch(); t.add(new THREE.CylinderGeometry(0.45, 0.3, 1.7, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), '#c98a3a', 0, 0.2, 0, { rx: Math.PI, ry: Math.PI / 2 }); t.box(0.7, 0.04, 0.2, 0, 0.2, 0, '#8a5a2a'); for (const s of [-1, 1]) t.box(0.05, 0.03, 1.3, s * 0.5, 0.3, 0.2, '#e8d2a8', { ry: s * 0.3 }); t.flush(boat); }
  scene.add(boat);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 8), new THREE.MeshLambertMaterial({ color: '#5b4027' })); scene.add(post);
  const cairn = new THREE.Group();
  { const t = new Batch(); for (let k = 0; k < 4; k++) t.add(new THREE.DodecahedronGeometry(0.22 - k * 0.04), k % 2 ? '#8d8a84' : '#a9a59a', 0, 0.14 + k * 0.24, 0, { sy: 0.7 }); t.flush(cairn); }
  scene.add(cairn);
  // Shells, a net on stakes, driftwood, gulls far off.
  for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(0.07, 6, 4), ['#f6e9df', '#f1c6b8', '#fff'][k % 3], 60 + ((k * 37) % 40) / 10, 0.03, 6.6 + ((k * 53) % 34) / 10, { sy: 0.4 });
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), '#6b4a2f', 58.4 + s * 0.9, 0.7, 9.6); b.box(1.8, 0.9, 0.01, 58.4, 0.9, 9.6, '#c9c4b0');
  b.add(new THREE.CylinderGeometry(0.1, 0.14, 1.8, 6).rotateZ(Math.PI / 2), '#a8926a', 51, 0.1, 8.4, { ry: 0.4 });
  edge(SX, 10.9);
  b.flush(scene);

  // --- What moves with the game -----------------------------------------------------
  // Where the moving parts rest in their own models (a part's place is the model's, not the close-up group's:
  // the fireback once stood up the chimney until "opened", and the water hung a hand above the tank's floor).
  const PLATE_Y = fire.parts.plate ? fire.parts.plate.position.y : 0;
  const TANK_Y = tank.kept.water ? tank.kept.water.position.y - tank.kept.water.scale.y / 2 : 0;
  let zone = 'lobby', doorA = 0, leafA = 0, plateA = 0, safeA = 0, backA = 0, t = 0, lastSign = -2, lastKept = '', lastPages = '', lastMarks = '';
  const zoneAt = (x, z) => Object.keys(ZONES).find((k) => { const [x1, x2, z1, z2] = ZONES[k]; return x >= x1 - 0.2 && x <= x2 + 0.2 && z >= z1 - 0.2 && z <= z2 + 0.2; }) || zone;
  const BG = { album: '#bdbdb8', studio: '#3a3a38', atlas: '#1f3a2e', under: '#1a1410', tale: '#f4ecd6', hut: '#2a1f18', sea: '#cfe8f4' };
  // Each open book is closed in by its own sky, and the house by the dark: only the one I am in is shown, and
  // none reaches into another place (the atlas's sky once stood as a wall across the study; Yozi 2026-12-14:
  // "a wall appears in the middle", "against a wall I see across").
  const WORLD = { lobby: 'house', study: 'house', reading: 'house', vault: 'house', album: 'album', studio: 'album', atlas: 'atlas', under: 'atlas', tale: 'tale', hut: 'tale', sea: 'sea' };
  const skies = {};
  for (const [k, x1, x2, z1, z2, h, color] of [['house', -12, 7, -8, 24, 40, '#1a1512'], ['album', -72, -46.5, -30, 25, 26, BG.album], ['atlas', -46, -12.5, -30, 21, 26, BG.atlas], ['tale', 14, 40, -34, 23, 30, BG.tale], ['sea', 41, 79, -26, 25, 30, BG.sea]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, h, z2 - z1), new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
    m.position.set((x1 + x2) / 2, h / 2 - 6, (z1 + z2) / 2); m.visible = k === 'house'; scene.add(m); skies[k] = m;
  }
  // (the rooms I am not in keep their ceilings: the camera rides above the walls)
  const roofs = {};
  for (const [k, h] of [['lobby', H], ['study', H], ['reading', H], ['vault', 2.6]]) {
    const [x1, x2, z1, z2] = ZONES[k];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a1512' }));
    m.position.set((x1 + x2) / 2, h + 0.02, (z1 + z2) / 2); m.visible = k !== 'lobby'; scene.add(m); roofs[k] = m;
  }
  // (and their outer walls, dark from outside: over the low vault's walls the hall's pictures showed)
  const shells = {};
  const shellMat = new THREE.MeshBasicMaterial({ color: '#1a1512' });
  // [room, side, from, to, y0, y1]: only where no other room stands against the wall
  for (const [k, side, a0, a1, y0, y1] of [
    ['lobby', 'e', 15, 23, 0, H], ['lobby', 'w', 15, 23, 0, H], ['lobby', 's', -6, 6, 0, H],
    ['study', 'e', 1, 15, 0, H], ['study', 'w', 1, 5, 0, H], ['study', 'w', 10, 15, 0, H], ['study', 'w', 5, 10, 2.6, H], ['study', 'n', -6, -4, 0, H], ['study', 'n', 4, 6, 0, H],
    ['reading', 'e', -7, 1, 0, H], ['reading', 'w', -7, 1, 0, H], ['reading', 'n', -4, 4, 0, H],
    ['vault', 'w', 5, 10, 0, 2.6], ['vault', 'n', -11, -6, 0, 2.6], ['vault', 's', -11, -6, 0, 2.6],
  ]) {
    const [x1, x2, z1, z2] = ZONES[k], G = 0.012;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, y1 - y0), shellMat);
    if (side === 'e' || side === 'w') { m.position.set(side === 'e' ? x2 + G : x1 - G, (y0 + y1) / 2, (a0 + a1) / 2); m.rotation.y = side === 'e' ? Math.PI / 2 : -Math.PI / 2; }
    else { m.position.set((a0 + a1) / 2, (y0 + y1) / 2, side === 's' ? z2 + G : z1 - G); m.rotation.y = side === 's' ? 0 : Math.PI; }
    m.userData.zone = k; m.visible = k !== 'lobby'; scene.add(m); (shells[k] ||= []).push(m);
  }
  for (const m of mineWalls) m.visible = m.userData.zone === zone;
  underBook.visible = false;
  const move = (L.props.filter((q) => q.moves)).reduce((o, q) => { o[q.moves] = q; return o; }, {});
  function arrange() {
    // The atlas: lands and gaps where the folds leave them; the marks on their lands; the X, the hole, the stairs.
    const f = state.folds;
    lands.forEach((l, i) => { l.g.position.set(landX(i, f), 0, 0); });
    gaps.forEach((gp, i) => {
      const x = landX(i, f) + LAND_W / 2 + GAP_W / 2;
      gp.g.position.set(x, 0, 0); gp.g.visible = !f.includes(i);
    });
    state.marks.forEach((id, i) => { markModels[id].position.set(landX(i, f) + ((i % 2) ? 0.4 : -0.3), 0, (i % 3) - 1.4); });
    const arriveX = landX(state.arrive, f);
    ribbon.position.set(arriveX, 0.02, 4); atlasEdge.position.x = arriveX;
    L.worlds.atlas.x = arriveX;
    const cx = state.cross >= 0 ? landX(state.cross, f) : -99;
    cross.position.set(cx, 0, -2.6); cross.visible = state.cross >= 0;
    hole.position.set(cx, 0.03, -2.6); hole.visible = state.dug;
    move.cross.x = cx;
    const sx = state.under && f.length ? landX(Math.min(...f), f) + LAND_W / 2 : -99;
    stairs.position.set(sx, 0, 1.8); stairs.visible = !!state.under;
    move.stairs.x = sx;
    // The picture book: each page at its slot.
    state.pages.forEach((id, slot) => { pages[id].g.position.set(TX, 0, pageZ(slot)); });
    const zOf = (id) => pageZ(state.pages.indexOf(id));
    Object.assign(move.tree, { x: TX - 2.0, z: zOf('dawn') }); Object.assign(move.well, { x: TX + 2.6, z: zOf('noon') + 1.3 });
    Object.assign(move.stream, { x: TX, z: zOf('dusk') + 1.3 }); Object.assign(move.hutdoor, { x: TX, z: zOf('night') - 2.6 });
    // The sea: the wreck, the boat's post and the cairn.
    const w = SPOT_X[state.wreck] ?? SPOT_X[0];
    wreck.position.set(w, -0.5, WRECK_Z);
    const cx2 = SPOT_X[state.cairn] ?? SPOT_X[0];
    post.position.set(cx2 - 0.9, 0.3, 2.6); cairn.position.set(cx2 + 0.9, 0, 3.2);
    Object.assign(move.boat, { x: cx2, z: 2.9 }); Object.assign(move.cairn, { x: cx2 + 0.9, z: 3.6 });
  }
  function tick(dt, pos) {
    t += dt;
    if (pos) {
      const z = zoneAt(pos.x, pos.z);
      if (z !== zone) { zone = z; scene.background.set(BG[z] || '#1a1512'); for (const r in roofs) roofs[r].visible = r !== z; for (const r in shells) for (const m of shells[r]) m.visible = r !== z; for (const m of mineWalls) m.visible = m.userData.zone === z; for (const w in skies) skies[w].visible = w === WORLD[z]; underBook.visible = z === 'atlas'; underSky.visible = z === 'under'; hutHide.visible = z === 'tale'; hutSky.visible = z === 'hut'; }
    }
    const k = Math.min(1, dt * 3);
    doorA += ((state.open ? 1 : 0) - doorA) * k; inHinge.rotation.y = -doorA * 1.7;
    leafA += ((state.bookcase ? 1 : 0) - leafA) * Math.min(1, dt * 1.6); if (bookcase.parts.leaf) bookcase.parts.leaf.rotation.y = -leafA * 1.45;
    plateA += ((state.plate ? 1 : 0) - plateA) * Math.min(1, dt * 1.4); if (fire.parts.plate) fire.parts.plate.position.y = PLATE_Y - plateA * 0.66;
    safeA += ((state.safe ? 1 : 0) - safeA) * k; safeDoor.rotation.y = safeA * 1.6;
    backA += ((state.back ? 1 : 0) - backA) * k; backHinge.rotation.y = backA * 1.5; dawn.visible = backA > 0.05;
    // The clock: its pendulum, its hands at the game's hour.
    if (clock.parts.pend) clock.parts.pend.rotation.z = Math.sin(t * 3.1) * 0.09;
    if (clock.parts.hr) clock.parts.hr.rotation.z = -(state.clock / 12) * Math.PI * 2;
    if (clock.parts.mn) clock.parts.mn.rotation.z = 0;
    // The album's sun follows the clock: up in the east at 6, overhead at 12, down in the west.
    const h = ((state.clock % 12) + 12) % 12, a = (h / 12) * Math.PI * 2; // (12 → 0: straight up)
    sunDisc.position.set(AX + Math.sin(a) * 6, 5.5 + Math.cos(a) * 3.5, -18);
    sunLight.position.set(AX + Math.sin(a) * 8, 6 + Math.cos(a) * 4, 4);
    sunLight.intensity = zone === 'album' || zone === 'studio' ? 1.2 : 0;
    hemi.intensity = zone === 'album' ? 1.0 + Math.cos(a) * 0.35 : zone === 'tale' || zone === 'sea' || zone === 'atlas' ? 1.7 : 1.25;
    // The sign: a clock face at the studio's hour; the shutter up when the clock agrees.
    if (state.hour !== lastSign) { lastSign = state.hour; sign.material.map?.dispose(); sign.material.map = drawSign(state.hour); sign.material.needsUpdate = true; }
    const up = state.studio ? 1 : 0;
    shutter.position.y += ((DOOR_H / 2 + up * 2.2) - shutter.position.y) * k; shutter.scale.y = 1 - (shutter.position.y - DOOR_H / 2) / 2.2 * 0.9;
    // What kept its colour.
    const kk = state.kept.map((x) => x.thing + x.col).join();
    if (kk !== lastKept) {
      lastKept = kk;
      for (const id of ALLEY) {
        const th = things[id], want = state.kept.find((x) => x.thing === id)?.col || '';
        if (th.color === want) continue;
        if (th.col) { scene.remove(th.col); th.col = null; }
        if (want) { const g = new THREE.Group(), gg = new Batch(); th.q.make(gg, SPINE_HEX[want]); gg.flush(g); g.position.copy(th.grey.position); scene.add(g); th.col = g; }
        th.grey.visible = !want; th.color = want;
      }
    }
    const pk = state.pages.join() + state.folds.join() + state.arrive + state.cross + state.dug + state.under + state.wreck + state.cairn;
    const mk = state.marks.join();
    if (pk !== lastPages || mk !== lastMarks) { lastPages = pk; lastMarks = mk; arrange(); }
    branch.visible = !state.branch; plank.visible = state.bridge;
    hutWin.material.color.set(state.lit ? '#ffd27a' : '#1c1a22'); hutDoor.rotation.y = 0; hutDoor.visible = !state.lit; hutGap.visible = !!state.lit;
    // The shelves: the study's boards at their pegs; the hut's silhouette.
    boards.forEach((g, i) => { g.position.y += (boardY(i, state.shelves[i] || 0) - g.position.y) * k; });
    hutBoards.forEach((m, i) => { m.visible = !!state.window; if (state.window) m.position.set(TX + 2.72, 0.2 + (0.3 + i * 0.42 + state.window[i] * 0.1) * 0.56, -19.4); });
    cases.forEach((c, i) => {
      c.worn.visible = state.worn === i;
      const want = (i === 1 && state.slid) ? 1 : 0;
      c.a += (want - c.a) * Math.min(1, dt * 1.5);
      c.g.position.set(c.q.x + c.q.slide[0] * c.a * 1.7, 0, c.q.z + c.q.slide[1] * c.a * 1.7);
    });
    glow.visible = state.slid;
    crate.visible = state.crate;
    // The tank and the sea, one water.
    const wy = waterY(state.tank);
    sea.position.y += (wy - sea.position.y) * Math.min(1, dt * 1.2);
    if (tank.kept.water) { const hh = 0.12 + (state.tank / (LEVELS - 1)) * 0.38; tank.kept.water.scale.y += (hh - tank.kept.water.scale.y) * k; tank.kept.water.position.y = TANK_Y + tank.kept.water.scale.y / 2; if (tank.kept.sheen) tank.kept.sheen.position.y = TANK_Y + tank.kept.water.scale.y + 0.004; for (const f of [tank.parts.fish0, tank.parts.fish1]) if (f) f.visible = f.position.y < TANK_Y + tank.kept.water.scale.y - 0.02; }
    if (tank.parts.ship) tank.parts.ship.position.x += (([0.05, 0.3, -0.25][state.wreck] ?? 0.05) - tank.parts.ship.position.x) * k;
    tides.forEach((m, i) => m.material.color.set(i === state.stain ? '#3a2a1c' : '#c9c4b8'));
    const floats = wy > -0.3;
    const bx = SPOT_X[state.cairn] ?? SPOT_X[0];
    boat.position.set(bx, Math.max(wy - 0.12, -0.62) + (floats ? Math.sin(t * 1.6) * 0.03 : 0), 0.9);
    boat.rotation.z = floats ? Math.sin(t * 1.1) * 0.04 : 0.25;
    for (const e of edges) e.material.opacity = 0.7 + Math.sin(t * 2.2) * 0.15;
    doctor.root.visible = state.doctor;
    lidRead.visible = !state.bookcase; lidVault.visible = false;
  }
  arrange();
  tick(1, null);

  const inZone = (x, z) => { const [x1, x2, z1, z2] = ZONES[zone]; return x > x1 + 0.3 && x < x2 - 0.3 && z > z1 + 0.3 && z < z2 - 0.3; };
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => !inZone(x, z),
    clerk: { x: L.desk.x, z: L.desk.z + 0.9, ry: Math.PI },
    stations: { visitors: [] },
    tick,
    escape: {
      layout: L, zoneAt,
      set(next) { for (const k in next) if (next[k] !== undefined) state[k] = next[k]; },
      // The crease I stand at in the atlas (x): an open gap beside me, or a folded seam under me.
      creaseAt(x) {
        const f = state.folds;
        for (let i = 0; i < CREASES; i++) {
          const edge = landX(i, f) + LAND_W / 2;
          if (f.includes(i)) { if (Math.abs(x - edge) < 0.45) return { i, folded: true }; } else if (Math.abs(x - (edge + GAP_W / 2)) < 1.15) return { i, folded: false };
        }
        return null;
      },
    },
  };
}
