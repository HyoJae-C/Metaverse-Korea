// The weekend farm (core/farm.js has the rules, core/farm-till.js the
// keeper): the glasshouse at Yongsan Family Park's eco allotments with
// everyone's twelve beds, and the stall outside that buys what you picked.
// You see your own crops in the beds; someone else standing there sees
// theirs. Loaded by game/farm-near.js when you come near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeStatic } from '../core/merge-static.js';
import { lazyPanel } from '../core/lazy-panel.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { CROPS, barnCount, barnSplit, barnWorth, bedAct, bedState, cropById, cropDays, sellPrice, timeLeft } from '../core/farm.js';
import { lendHeld } from '../core/held.js';
import { BED, BED_SPOTS, FARM_HOUSE, STALL, STALL_STAND, bedNear, farmToLocal, farmToWorld } from '../core/farm-site.js';
import { LocalFarm, SupabaseFarm, newRequestId } from '../core/farm-till.js';
import { DEFAULT_LOOK } from '../data/appearance.js';
import { did } from '../core/did.js';

const STALL_NEAR = 3; // m from the stall's counter: its button
const SHOW = 140; // m: the glasshouse is drawn
const ASK_EVERY = 120e3; // ms: ask the keeper again while you stay (another device may have farmed)
const FARMER_LOOK = { ...DEFAULT_LOOK, model: 'basic', shirt: 'leaf', pants: 'olive', hair: 'espresso', skin: 'warm', head: 'bucket-grey' };
const FARMER_LINES = [
  ['물은 하루에 한 번, 매일 줘야 싱싱해요!', 'mureun harue han beon, maeil jwoya singsinghaeyo!', 'farm.hi1'],
  ['오늘 딴 채소가 제일 맛있죠!', 'oneul ttan chaesoga jeil masitjyo!', 'farm.hi2'],
];
const SOIL_TOP = 0.34;
const RIDGES = [-0.36, 0.36]; // tilled soil: two raised rows (두둑), the plants sit on them
const WEED_AT = [[0, -0.62], [0.04, 0.05], [-0.04, 0.7], [0.03, -0.3], [-0.03, 0.38]]; // weeds come up between the rows (5 shown at most)
// The tools lent to your hand for a moment: a hoe (괭이), a watering can.
// In the tool's own frame +y runs along the handle (or up the can) and +z
// is where the blade (or the spout) faces; work() turns it in the world.
// Sizes are /1.8: the hand scales what it holds up 1.8x.
const H8 = 1 / 1.8;
lendHeld('farm-hoe', (g) => {
  const wood = new THREE.MeshLambertMaterial({ color: '#a8794e' }), iron = new THREE.MeshLambertMaterial({ color: '#6d7175' });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * H8, 0.02 * H8, 1.1 * H8, 6), wood);
  stick.position.y = 0.35 * H8;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.17 * H8, 0.22 * H8, 0.025 * H8), iron);
  blade.position.set(0, 0.8 * H8, 0.1 * H8);
  blade.rotation.x = -1.2;
  g.add(stick, blade);
});
lendHeld('farm-can', (g) => {
  const green = new THREE.MeshLambertMaterial({ color: '#3f9a5c' });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * H8, 0.1 * H8, 0.2 * H8, 10), green);
  body.position.set(0, -0.12 * H8, 0.06 * H8);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * H8, 0.024 * H8, 0.3 * H8, 6), green);
  spout.position.set(0, -0.06 * H8, 0.24 * H8);
  spout.rotation.x = 1.1;
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * H8, 0.024 * H8, 0.035 * H8, 8), green);
  rose.position.set(0, 0.0, 0.37 * H8);
  rose.rotation.x = 1.1;
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.07 * H8, 0.014 * H8, 5, 10, Math.PI), green);
  grip.position.set(0, -0.02 * H8, 0.04 * H8);
  grip.rotation.y = Math.PI / 2;
  g.add(body, spout, rose, grip);
});
// How you work a bed (bone offsets as core/dance-moves.js): t in seconds.
const ease = (k) => k * k * (3 - 2 * k);
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const crouch = (k, extra = {}) => ({ bob: -0.22 * k, spine: [0.45 * k, 0, 0], head: [0.2 * k, 0, 0], legL: [-1.0 * k, 0, 0], legR: [-1.0 * k, 0, 0], kneeL: [1.5 * k, 0, 0], kneeR: [1.5 * k, 0, 0], ...extra });
const SWING = 0.7; // s: one stroke of the hoe; three strokes till a bed
const strokeLift = (t) => { const ph = (Math.min(t, SWING * 3 - 0.01) % SWING) / SWING; return ph < 0.6 ? ease(ph / 0.6) : ph < 0.8 ? 1 - (ph - 0.6) / 0.2 : 0; };
// tilt(t): how far the tool leans from straight up towards where you face
// (radians; the hoe over the shoulder at -0.5, its blade in the soil at 1.8).
const MOVES = {
  till: { dur: SWING * 3 + 0.2, hits: [0, 1, 2].map((n) => n * SWING + 0.56), tilt: (t) => 1.8 - 2.3 * strokeLift(t), pose(t) {
    const lift = strokeLift(t);
    return { bob: -0.04, spine: [0.4 - 0.35 * lift, 0, 0], head: [0.15 - 0.25 * lift, 0, 0], armR: [-0.55 - 2.0 * lift, 0.12, 0], armL: [-0.55 - 2.0 * lift, -0.12, 0], foreR: [-0.35, 0, 0], foreL: [-0.35, 0, 0], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], legL: [-0.2, 0, 0] };
  } },
  weed: { dur: 1.9, hits: [0.75, 1.2], pose(t) {
    const k = ease(clamp01(t / 0.35)) * (1 - ease(clamp01((t - 1.55) / 0.35)));
    const yank = Math.max(Math.exp(-(((t - 0.8) / 0.09) ** 2)), Math.exp(-(((t - 1.25) / 0.09) ** 2)));
    return crouch(k, { armR: [-0.9 * k + 0.6 * yank, 0.25, 0], armL: [-0.7 * k, -0.2, 0], foreR: [-0.5 - 0.6 * yank, 0, 0], foreL: [-0.4, 0, 0], spine: [0.45 * k - 0.15 * yank, 0, 0] });
  } },
  water: { dur: 1.9, hits: [0.5, 0.9, 1.3], tilt: (t) => 0.7 * ease(clamp01(t / 0.35)) * (1 - ease(clamp01((t - 1.5) / 0.3))) + Math.sin(t * 9) * 0.05, pose(t) {
    const k = ease(clamp01(t / 0.3)) * (1 - ease(clamp01((t - 1.6) / 0.3))), tip = Math.sin(t * 9) * 0.08;
    return { spine: [0.18 * k, 0, 0], head: [0.25 * k, 0, 0], armR: [-1.05 * k + tip, 0.15, 0], foreR: [-0.25 * k, 0, 0], armL: [-0.2, -0.1, 0] };
  } },
  pick: { dur: 1.5, hits: [0.85], pose(t) {
    const k = ease(clamp01(t / 0.35)) * (1 - ease(clamp01((t - 0.75) / 0.25)));
    const up = ease(clamp01((t - 0.8) / 0.3)) * (1 - ease(clamp01((t - 1.25) / 0.25)));
    return { ...crouch(k), armR: [-0.9 * k - 2.3 * up, 0.3, 0], armL: [-0.9 * k - 2.3 * up, -0.3, 0], foreR: [-0.4 * k, 0, 0], foreL: [-0.4 * k, 0, 0] };
  } },
};
const PLANTS = [[-0.36, -0.42], [0.36, -0.42], [-0.36, 0.42], [0.36, 0.42]]; // four in a bed
// How each crop looks: its leaves (a squashed ball: half sizes when grown,
// colour) and its fruit (when it shows, where, sizes, colour unripe → ripe).
const LOOKS = {
  lettuce: { leaf: [0.27, 0.15, 0.27], color: '#93d05c' },
  spinach: { leaf: [0.22, 0.2, 0.22], color: '#2f7d3a' },
  cucumber: { leaf: [0.24, 0.42, 0.24], color: '#4c9a4a', fruit: { at: [0.16, 0.3, 0.1], s: [0.055, 0.17, 0.055], from: '#7fbf5a', to: '#2f8a3c' } },
  carrot: { leaf: [0.16, 0.3, 0.16], color: '#58a84a', fruit: { at: [0, 0.0, 0], s: [0.09, 0.07, 0.09], from: '#f2a14a', to: '#ee7b22', ripeOnly: true } },
  corn: { leaf: [0.15, 0.62, 0.15], color: '#5aa13f', fruit: { at: [0.13, 0.5, 0.06], s: [0.07, 0.17, 0.07], from: '#cfe07a', to: '#f5d13a' } },
  tomato: { leaf: [0.2, 0.5, 0.2], color: '#3f8f3f', fruit: { at: [0.14, 0.52, 0.1], s: [0.1, 0.1, 0.1], from: '#9fc24a', to: '#e2412f' } },
  strawberry: { leaf: [0.27, 0.16, 0.27], color: '#3f9a48', fruit: { at: [0.17, 0.12, 0.13], s: [0.085, 0.1, 0.085], from: '#e9efc0', to: '#e8283c' } },
  ginseng: { leaf: [0.2, 0.3, 0.2], color: '#2f8f4f', fruit: { at: [0, 0.36, 0], s: [0.07, 0.07, 0.07], from: '#5fa83f', to: '#d8262c' } },
  broccoli: { leaf: [0.26, 0.2, 0.26], color: '#3f8f4a', fruit: { at: [0, 0.3, 0], s: [0.17, 0.13, 0.17], from: '#7fbf6a', to: '#2f7d3a' } },
  sprout: { leaf: [0.07, 0.3, 0.07], color: '#f1ecd2', fruit: { at: [0, 0.34, 0], s: [0.07, 0.05, 0.07], from: '#f2e27a', to: '#f4d84a' } },
  pumpkin: { leaf: [0.3, 0.13, 0.3], color: '#3f8a45', fruit: { at: [0.12, 0.16, 0.1], s: [0.2, 0.15, 0.2], from: '#9fbf4a', to: '#f08a1f' } },
  cabbage: { leaf: [0.31, 0.25, 0.31], color: '#bfe0a0', fruit: { at: [0, 0.2, 0], s: [0.2, 0.2, 0.2], from: '#d8ecb4', to: '#eef6d2' } },
};

function signTexture(top, bottom, bg) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 160);
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 56px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
  x.fillText(top, 256, 62);
  x.font = '600 28px system-ui, sans-serif';
  x.fillText(bottom, 256, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function emojiTexture(emoji) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d');
  x.font = '72px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(emoji, 48, 54);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The glasshouse and the stall, in the house's own metres (door at +z).
function makeHouse() {
  const g = new THREE.Group();
  const { hw, hl, wall, ridge, door } = FARM_HOUSE;
  const mats = {};
  const m = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const box = (sx, sy, sz, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m(c)); b.position.set(x, y, z); g.add(b); return b; };
  const WHITE = '#f3f5f1', KNEE = '#b9b3a6', WOOD = '#9a6f48';
  box(hw * 2, 0.04, hl * 2, 0, 0.02, 0, '#d6cfbf'); // the floor
  box(1.3, 0.02, hl * 2 - 0.6, 0, 0.05, 0, '#c2b9a6'); // the aisle's paving
  // The low wall round it (not across the door).
  for (const sx of [-hw, hw]) box(0.16, 0.4, hl * 2, sx, 0.2, 0, KNEE);
  box(hw * 2, 0.4, 0.16, 0, 0.2, -hl, KNEE);
  const side = hw - door / 2;
  for (const s of [-1, 1]) box(side, 0.4, 0.16, s * (door / 2 + side / 2), 0.2, hl, KNEE);
  // The frame: posts, eaves, the ridge and a rafter pair at every post.
  const N = 6, rl = Math.hypot(hw, ridge - wall), ra = Math.atan2(ridge - wall, hw);
  for (let i = 0; i <= N; i++) {
    const z = -hl + (i * hl * 2) / N;
    for (const s of [-1, 1]) {
      box(0.09, wall, 0.09, s * hw, wall / 2, z, WHITE);
      const r = box(rl, 0.08, 0.08, (s * hw) / 2, (wall + ridge) / 2, z, WHITE);
      r.rotation.z = -s * ra;
    }
  }
  for (const s of [-1, 1]) box(0.09, 0.09, hl * 2, s * hw, wall, 0, WHITE);
  box(0.09, 0.09, hl * 2, 0, ridge, 0, WHITE);
  for (const s of [-1, 1]) box(0.09, 2.1, 0.09, (s * door) / 2, 1.05, hl, WHITE); // the door's posts
  box(door + 0.1, 0.09, 0.09, 0, 2.1, hl, WHITE);
  box(hw * 2, 0.09, 0.09, 0, wall, -hl, WHITE);
  box(hw * 2, 0.09, 0.09, 0, wall, hl, WHITE);
  // The beds' wooden edges (the soil and the plants are drawn apart: they change).
  for (const [bx, bz] of BED_SPOTS) box(BED.w + 0.14, 0.3, BED.l + 0.14, bx, 0.15, bz, WOOD);
  // The glass: the walls, the gable ends and the roof, one see-through mesh.
  const panes = [];
  const pane = (w, h, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const p = new THREE.PlaneGeometry(w, h);
    p.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    panes.push(p);
  };
  for (const s of [-1, 1]) {
    pane(hl * 2, wall - 0.4, s * hw, (wall + 0.4) / 2, 0, Math.PI / 2);
    pane(hl * 2, rl, (s * hw) / 2, (wall + ridge) / 2, 0, Math.PI / 2, -Math.PI / 2 + s * ra);
    pane(side, wall - 0.4, s * (door / 2 + side / 2), (wall + 0.4) / 2, hl);
  }
  pane(hw * 2, wall - 0.4, 0, (wall + 0.4) / 2, -hl);
  pane(door, wall - 2.1, 0, (wall + 2.1) / 2, hl);
  for (const z of [-hl, hl]) { // the gables' triangles
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-hw, wall, z, hw, wall, z, 0, ridge, z], 3));
    tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
    panes.push(tri);
  }
  const glass = new THREE.Mesh(mergeGeometries(panes.map((p) => (p.index ? p.toNonIndexed() : p))), new THREE.MeshBasicMaterial({ color: '#d5eef5', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 2;
  g.add(glass);
  // The sign over the door.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.78), new THREE.MeshBasicMaterial({ map: signTexture('🥬 친환경 텃밭', 'Eco Farm', '#3d8a52') }));
  sign.position.set(0, 2.62, hl + 0.08);
  g.add(sign);
  // The stall: a counter under a striped awning, crates of vegetables.
  const sx = STALL.x, sz = STALL.z;
  box(2.4, 0.9, 0.8, sx, 0.45, sz, WOOD);
  box(2.5, 0.08, 0.95, sx, 0.94, sz, '#c79a6b');
  for (const px of [-1.15, 1.15]) for (const pz of [-0.4, 0.5]) box(0.07, 2.3, 0.07, sx + px, 1.15, sz + pz, WHITE);
  for (let i = 0; i < 6; i++) { const a = box(0.42, 0.06, 1.3, sx - 1.05 + i * 0.42, 2.34, sz + 0.05, i % 2 ? '#f3f5f1' : '#4c9a5f'); a.rotation.x = 0.12; }
  [['#93d05c', -0.75], ['#e2412f', 0], ['#bfe0a0', 0.75]].forEach(([c, dx]) => {
    box(0.6, 0.22, 0.5, sx + dx, 1.09, sz, '#b98a58');
    for (const [ox, oz] of [[-0.14, -0.1], [0.14, -0.08], [0, 0.1]]) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), m(c)); v.position.set(sx + dx + ox, 1.26, sz + oz); g.add(v); }
  });
  const stallSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.72), new THREE.MeshBasicMaterial({ map: signTexture('🧺 채소 직판장', 'Farm Stand', '#b0692f') }));
  stallSign.position.set(sx, 2.75, sz + 0.62);
  g.add(stallSign);
  for (const px of [-1.1, 1.1]) box(0.06, 0.5, 0.06, sx + px, 2.6, sz + 0.6, WHITE);
  mergeStatic(g, [glass, sign, stallSign]);
  return g;
}

// game: { scene, collision, spot: { x, z, ry } (the map's 'farm' landmark),
// root (the panel's element), cloud, wallet, refreshWallet(), toast(m), sfx,
// me, mode(), makeNpc(name, look), say(npc, phrase), journal (core/
// farm-journal.js), onJournal() }.
export function createFarm(game) {
  const spot = game.spot;
  const { hw, hl, door } = FARM_HOUSE, size = spot.sc?.[0] ?? 1; // (its size with ?scale=quarter)
  const group = makeHouse();
  group.userData.noSnow = true; // (under glass: core/snow-cover.js leaves the floor, the beds and the stall bare, Yozi 2026-11-21)
  group.position.set(spot.x, 0, spot.z);
  group.rotation.y = spot.ry || 0;
  group.scale.setScalar(size);
  if (size < 1) group.position.y = 0.04; // (its thinner floor over the grass)
  group.updateMatrixWorld(true); // (main.js's FarCull measures its parts where they stand)
  game.scene.add(group);
  const W = (lx, lz) => farmToWorld(spot, lx, lz);
  const rect = (x0, z0, x1, z1) => ({ p: [W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)], low: true }); // (low: the camera looks through the glass)
  game.collision.add([
    rect(-hw - 0.12, -hl, -hw + 0.12, hl), rect(hw - 0.12, -hl, hw + 0.12, hl), rect(-hw, -hl - 0.12, hw, -hl + 0.12),
    rect(-hw, hl - 0.12, -door / 2, hl + 0.12), rect(door / 2, hl - 0.12, hw, hl + 0.12),
    rect(-1.5 - BED.w / 2, BED_SPOTS.at(-1)[1] - BED.l / 2, -1.5 + BED.w / 2, BED_SPOTS[0][1] + BED.l / 2),
    rect(1.5 - BED.w / 2, BED_SPOTS.at(-1)[1] - BED.l / 2, 1.5 + BED.w / 2, BED_SPOTS[0][1] + BED.l / 2),
    rect(STALL.x - 1.25, STALL.z - 0.45, STALL.x + 1.25, STALL.z + 0.5),
  ]);
  const stand = W(...STALL_STAND);

  // The farmer behind the counter.
  const farmer = game.makeNpc('🧑‍🌾 ' + t('farm.farmer'), FARMER_LOOK);
  { const [x, z] = W(STALL.x, STALL.z - 0.75); farmer.ch.root.position.set(x, 0, z); farmer.ch.root.rotation.y = spot.ry || 0; farmer.tag.style.display = 'none'; game.scene.add(farmer.ch.root); }

  // What changes: the soil, the plants and their fruit, the signs over a bed.
  const n = BED_SPOTS.length, ball = new THREE.SphereGeometry(1, 8, 6);
  const soil = new THREE.InstancedMesh(new THREE.BoxGeometry(BED.w, 0.04, BED.l), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n);
  const leaves = new THREE.InstancedMesh(ball, new THREE.MeshLambertMaterial({ color: '#ffffff' }), n * PLANTS.length);
  const fruits = new THREE.InstancedMesh(ball, new THREE.MeshLambertMaterial({ color: '#ffffff' }), n * PLANTS.length);
  const ridges = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.07, BED.l * 0.92), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n * RIDGES.length);
  const blade = (rz, ry) => new THREE.ConeGeometry(0.045, 0.32, 4).translate(0, 0.16, 0).rotateZ(rz).rotateY(ry);
  const weeds = new THREE.InstancedMesh(mergeGeometries([blade(0.25, 0), blade(-0.3, 0.6), blade(0.1, 2.2), blade(-0.15, 4)]), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n * WEED_AT.length);
  for (const im of [soil, leaves, fruits, ridges, weeds]) { im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; group.add(im); }
  // Clods of earth and drops of water that fly while you work.
  const BITS = 14, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshLambertMaterial({ color: '#ffffff' }), BITS);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bits.frustumCulled = false; bits.count = 0; group.add(bits);
  const flying = []; // { x, y, z, vx, vy, vz, life, c }
  const TEX = { water: emojiTexture('💧'), pick: emojiTexture('🧺') };
  const marks = BED_SPOTS.map(([bx, bz]) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.water, depthTest: false }));
    s.scale.setScalar(0.55); s.position.set(bx, 1.45, bz); s.visible = false; s.renderOrder = 3;
    group.add(s);
    return s;
  });
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  const put = (im, i, x, y, z, sx, sy, sz, c) => { im.setMatrixAt(i, m4.compose(v3.set(x, y, z), q0, sc.set(sx, sy, sz))); im.setColorAt(i, c); };

  // My farm as the keeper last said, and how far its clock is from mine.
  let beds = Array.from({ length: n }, () => null), barn = {}, seeds = {}, crops = null, skew = 0, known = false, problem = null;
  let ploughed = new Set(), hands = false; // tilled empty beds; the server has the hoe and weeds (153)
  let busy = false, askedAt = -Infinity, drawn = '';
  const now = () => Date.now() + skew;
  const crop = (id) => { const c = cropById(id); return c && crops?.[id] ? { ...c, ...crops[id] } : c; };
  const name = (c) => t('farm.' + c.id);
  const time = (ms) => { const { d, h, m } = timeLeft(ms); return d ? t(h ? 'farm.dh' : 'farm.d', { d, h }) : h ? t(m ? 'farm.hm' : 'farm.h', { h, m }) : t('farm.m', { m: Math.max(1, m) }); };

  let till = null;
  const store = () => {
    const live = game.cloud.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(till instanceof SupabaseFarm)) till = new SupabaseFarm(game.cloud, game.wallet);
    if (!live && !till) till = new LocalFarm(game.wallet);
    return till;
  };
  async function ask() {
    askedAt = performance.now();
    const r = await store().info();
    if (r.error) { problem = r.error; return; }
    problem = null; known = true;
    skew = r.now - Date.now();
    beds = Array.from({ length: n }, (_, i) => r.beds[i] || null);
    barn = r.barn; seeds = r.seeds || {}; crops = r.crops;
    hands = Array.isArray(r.soil); ploughed = new Set(r.soil || []);
    drawn = '';
    if (ui.open) ui.refresh();
  }
  const whyNot = (e, v = {}) => t({ coins: 'farm.poor', price: 'farm.price', busy: 'farm.busy', missing: 'farm.missing', noseed: 'farm.noseed', late: 'farm.late', wet: 'farm.wetAlready', unripe: 'farm.unripe', none: 'farm.barnEmpty', done: 'farm.tillDone', noweeds: 'farm.noWeeds' }[e] || 'farm.network', v);

  // Draw the beds as they stand now (only when something changed).
  function draw() {
    const t0 = now();
    const states = beds.map((b) => bedState(b, t0));
    const key = states.map((s, i) => (s.crop ? `${beds[i].crop}${s.stage[0]}${s.n}${Math.round(s.t * 40)}${s.tilled ? 't' : ''}${s.weeds}` : ploughed.has(i) || !hands ? '~' : '-')).join('|');
    if (key === drawn) return;
    drawn = key;
    states.forEach((s, i) => {
      const [bx, bz] = BED_SPOTS[i];
      const tilled = s.crop ? s.tilled : ploughed.has(i) || !hands, hard = !s.crop && !tilled;
      put(soil, i, bx, SOIL_TOP - 0.02, bz, 1, 1, 1, col.set(s.crop && s.stage === 'growing' ? '#4a3222' : hard ? '#9a7b5c' : '#6e4d35')); // (dark: watered today; pale: hard, not tilled)
      RIDGES.forEach((rx, k) => { const j = i * RIDGES.length + k; if (tilled && hands) put(ridges, j, bx + rx, SOIL_TOP, bz, 1, 1, 1, col.set(s.crop && s.stage === 'growing' ? '#432d1f' : '#634330')); else put(ridges, j, bx, -5, bz, 0, 0, 0, col); });
      WEED_AT.forEach(([wx, wz], k) => { const j = i * WEED_AT.length + k; if (k < s.weeds) put(weeds, j, bx + wx, SOIL_TOP, bz + wz, 1 + 0.2 * (k % 2), 1 - 0.15 * k, 1, col.set(k % 2 ? '#a5cf3c' : '#86b82e')); else put(weeds, j, bx, -5, bz, 0, 0, 0, col); });
      const look = s.crop && LOOKS[s.crop.id];
      PLANTS.forEach(([px, pz], k) => {
        const j = i * PLANTS.length + k;
        if (!look) { put(leaves, j, bx, -5, bz, 0, 0, 0, col.set('#000')); put(fruits, j, bx, -5, bz, 0, 0, 0, col); return; }
        const gr = 0.18 + 0.82 * s.t, [lx, ly, lz] = look.leaf;
        put(leaves, j, bx + px, SOIL_TOP + ly * gr * 0.85, bz + pz, lx * gr, ly * gr, lz * gr, col.set(look.color));
        const f = look.fruit, fg = !f ? 0 : f.ripeOnly ? (s.stage === 'ripe' ? 1 : 0) : Math.max(0, (s.t - 0.55) / 0.45);
        if (!fg) { put(fruits, j, bx, -5, bz, 0, 0, 0, col); return; }
        col.set(f.from).lerp(col2.set(f.to), s.stage === 'ripe' ? 1 : fg * 0.6);
        put(fruits, j, bx + px + f.at[0], SOIL_TOP + Math.max(0.06, f.at[1] * gr), bz + pz + f.at[2], f.s[0] * fg, f.s[1] * fg, f.s[2] * fg, col);
      });
      const act = s.stage === 'thirsty' ? 'water' : s.stage === 'ripe' ? 'pick' : null;
      marks[i].visible = !!act && !working;
      if (act) marks[i].material.map = TEX[act];
    });
    for (const im of [soil, leaves, fruits, ridges, weeds]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  let working = false;
  draw();

  // ---------- Working a bed by hand ----------
  // Play the move (with its tool in hand) while the keeper is asked; the
  // answer shows when the move is done. Clods or drops fly at each hit.
  function spray(i, kind) {
    const [bx, bz] = BED_SPOTS[i], wet = kind === 'water';
    for (let k = 0; k < (wet ? 4 : 5); k++) {
      if (flying.length >= BITS) flying.shift();
      const a = Math.random() * Math.PI * 2, sp = wet ? 0.3 : 0.6 + Math.random() * 0.6;
      flying.push({ x: bx + (Math.random() - 0.5) * 0.6, y: wet ? 1.1 : SOIL_TOP + 0.05, z: bz + (Math.random() - 0.5) * 0.9, vx: Math.cos(a) * sp, vy: wet ? -0.5 : 1.6 + Math.random(), vz: Math.sin(a) * sp, life: wet ? 0.6 : 0.8,
        c: wet ? '#8fd3f5' : kind === 'weed' ? '#6aa63a' : '#5a3c28' });
    }
  }
  function stepBits(dt) {
    if (!flying.length && !bits.count) return;
    for (const b of flying) { b.life -= dt; b.vy -= 6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < SOIL_TOP) { b.y = SOIL_TOP; b.vx = b.vz = 0; } }
    for (let k = flying.length - 1; k >= 0; k--) if (flying[k].life <= 0) flying.splice(k, 1);
    flying.forEach((b, k) => put(bits, k, b.x, b.y, b.z, 1, b.c === '#8fd3f5' ? 1.6 : 1, 1, col.set(b.c)));
    bits.count = flying.length;
    bits.instanceMatrix.needsUpdate = true; if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  const TOOL = { till: 'farm-hoe', water: 'farm-can' };
  // Lean the tool in the hand as the move says (the hand keeps held things
  // upright to the body, core/character.js; userData.lean turns them from
  // there): about the body's side axis, + towards where you face.
  let swing = null;
  const X = new THREE.Vector3(1, 0, 0);
  function holdTool(dt) {
    const obj = game.me?.heldObject;
    if (!swing || !obj) return;
    swing.t += dt;
    (obj.userData.lean ||= new THREE.Quaternion()).setFromAxisAngle(X, swing.m.tilt(swing.t));
  }
  function work(i, kind, call) {
    const m = MOVES[kind];
    busy = working = true; drawn = '';
    try {
      const root = game.me?.root, [wx, wz] = W(...BED_SPOTS[i]);
      if (root) root.rotation.y = Math.atan2(wx - root.position.x, wz - root.position.z); // (face the bed)
      game.hand?.(TOOL[kind] || null);
      game.me?.playMoves?.(m.pose, m.dur);
    } catch (e) { console.warn('farm move', e); } // (only the look: the work goes on)
    swing = m.tilt ? { m, t: 0 } : null;
    const ask0 = Promise.resolve().then(call).catch(() => ({ error: 'network' }));
    const timers = m.hits.map((at) => setTimeout(() => {
      spray(i, kind);
      if (kind === 'water') game.sfx?.splash?.(0.15); else game.sfx?.tock?.(kind === 'till' ? 0.8 : 0.5, kind === 'till' ? 260 : 520);
    }, at * 1000));
    // (whatever happens, the farm is free again after: a busy flag left on
    // kept the stall's buttons and its close dead until a reload, 12-25)
    return Promise.all([ask0, new Promise((ok) => setTimeout(ok, m.dur * 1000))]).then(([r]) => r).finally(() => {
      timers.forEach(clearTimeout);
      swing = null;
      try { game.hand?.(null); } catch { /* the hand is not the farm's */ }
      busy = working = false; drawn = '';
    });
  }
  async function tillBed(i) {
    if (busy) return;
    const r = await work(i, 'till', () => store().till(i));
    if (r.error && r.error !== 'done') { game.toast(whyNot(r.error)); ask(); return; }
    ploughed.add(i); drawn = '';
    did('till');
    game.toast(t('farm.tilled'));
  }
  async function weedBed(i) {
    if (busy) return;
    const r = await work(i, 'weed', () => store().weed(i));
    if (r.error) { game.toast(whyNot(r.error)); ask(); return; }
    beds[i] = { ...beds[i], w: 0 }; drawn = '';
    did('weed');
    game.toast(t('farm.weeded', { n: r.pulled }));
  }

  // ---------- What you do ----------
  const empties = () => beds.map((b, i) => (b ? -1 : i)).filter((i) => i >= 0);
  // Plant `c` in these beds: one question for the lot, then bed by bed.
  function plant(list, c) {
    if (busy || !list.length) return;
    const paid = c.from === 'farm'; // (any other seed comes out of the pouch: no money)
    if (!paid) list = list.slice(0, seeds[c.id] || 0);
    if (!list.length) { game.toast(t('farm.noseed')); return; }
    const total = paid ? c.seed * list.length : 0;
    if (paid && game.wallet.coins < total) { game.toast(t('farm.poor', { n: won(total) })); return; }
    const go = async () => {
      busy = true;
      let done = 0, err = null;
      try {
        ui.refresh();
        for (const bed of list) {
          const r = await store().plant({ requestId: newRequestId(), bed, crop: c.id, price: paid ? c.seed : 0 }, { k: 'ledger.farmSeed' }).catch(() => ({ error: 'network' }));
          if (r.error) { err = r; if (r.error !== 'busy') break; continue; }
          if (r.seeds) seeds = r.seeds;
          if (r.bed) { beds[bed] = { tl: ploughed.has(bed) || !hands, w: 0, ...r.bed }; ploughed.delete(bed); done++; }
        }
      } finally { busy = false; drawn = ''; }
      game.refreshWallet();
      if (done) { for (let k = 0; k < done; k++) did('plant'); game.sfx?.pop?.(); game.me?.play?.('clap'); game.toast(t(done > 1 ? 'farm.plantedN' : 'farm.planted', { name: name(c), n: done, time: time(c.grow * 60e3) })); } // (one did per bed: "plant five" counts beds sown at once)
      if (err) { game.toast(whyNot(err.error, { n: won(err.price ?? total) })); await ask(); }
      if (done) ui.close(); else ui.refresh();
    };
    if (paid) game.wallet.confirm(total, { k: 'ledger.farmSeed' }, go); else go();
  }
  async function water(i) {
    if (busy) return;
    const r = await work(i, 'water', () => store().water(i));
    if (r.error) { game.toast(whyNot(r.error)); ask(); return; }
    beds[i] = { ...beds[i], wet: r.wet, n: r.n }; drawn = '';
    did('water');
    game.sfx?.pop?.();
    const need = bedState(beds[i], now()).need;
    game.toast(t(r.n >= need ? 'farm.wateredAll' : 'farm.watered', { n: r.n, all: need }));
  }
  async function pick(i) {
    if (busy) return;
    const r = await work(i, 'pick', () => store().pick(i));
    if (r.error) { game.toast(whyNot(r.error)); ask(); return; }
    beds[i] = null; barn = r.barn; drawn = '';
    did('harvest');
    game.sfx?.pop?.(); game.me?.play?.('clap');
    const c = crop(r.crop);
    game.toast(t(r.care ? 'farm.pickedCare' : r.fresh ? 'farm.pickedFresh' : 'farm.picked', { name: c ? name(c) : '', n: barnCount(barn) }));
    // The farmer's journal: a stamp for every kind you harvested yourself.
    if (c && game.journal?.add(c.id, r.fresh)) setTimeout(() => game.toast(t('farm.logNew', { name: name(c), k: game.journal.kinds, all: CROPS.length })), 2600);
    game.onJournal?.();
  }
  let sellId = null, sellNote = '';
  async function sell() {
    if (busy || !barnCount(barn)) return;
    busy = true; sellNote = '';
    let r;
    try {
      ui.refresh();
      sellId ||= newRequestId();
      // (never stay stuck: a call that hangs would leave the button dead, with no message)
      r = await Promise.race([
        Promise.resolve().then(() => store().sell({ requestId: sellId }, { k: 'ledger.farmSell' })).catch(() => ({ error: 'network' })),
        new Promise((ok) => setTimeout(() => ok({ error: 'network' }), 20000)),
      ]);
    } catch { r = { error: 'network' }; } finally { busy = false; }
    // (the toast sits under the panel, so the reason shows in the stall too)
    if (r.error) { sellNote = `${whyNot(r.error)} (${r.error})`; game.toast(whyNot(r.error)); if (r.error === 'none') { sellId = null; barn = {}; } ui.refresh(); return; }
    sellId = null; barn = {};
    game.refreshWallet();
    game.sfx?.pop?.();
    if (r.sold) game.toast(t('farm.sold', { n: r.sold, price: won(r.paid) }));
    ui.refresh();
  }

  // The panel: the seeds for a bed, or the stall.
  const view = {
    get note() { return sellNote; }, get busy() { return busy; }, get known() { return known; }, get problem() { return problem; }, get local() { return !store().shared; },
    get barn() { return barn; }, get coins() { return game.wallet.coins; }, get empty() { return empties().length; },
    crops: () => CROPS.map((c) => crop(c.id)), name, time, get seeds() { return seeds; }, days: cropDays,
    worth: () => Object.entries(barn).reduce((s, [k, v]) => { const b = barnSplit(k), c = crop(b.id); return s + (c && v > 0 ? sellPrice(c, b.fresh, b.care) * v : 0); }, 0) || barnWorth(barn),
    plantOne: (bed, c) => plant([bed], c), plantAll: (c) => plant(empties(), c), sell,
  };
  const ui = lazyPanel(() => import('../ui/farm-ui.js').then(({ FarmUI }) => new FarmUI({ root: game.root, view })), { refresh: () => {} });

  let seen = false, tick = 0;
  return {
    group, ui,
    update(p, dt) {
      const d = Math.hypot(p.x - spot.x, p.z - spot.z), street = game.mode() === 'street';
      group.visible = street && d < SHOW;
      const close = street && d < 30;
      farmer.ch.root.visible = close;
      if (close) farmer.ch.animate(dt, 0); else farmer.tag.style.display = 'none';
      if (!close) { seen = false; return; }
      if (!seen || performance.now() - askedAt > ASK_EVERY) { seen = true; if (!busy) ask(); }
      if ((tick -= dt) <= 0) { tick = 1; draw(); }
      stepBits(dt);
      holdTool(dt);
      const bob = 1.45 + Math.sin(performance.now() / 300) * 0.06;
      for (const s of marks) if (s.visible) s.position.y = bob;
    },
    staffNear: () => (farmer.ch.root.visible ? [farmer] : []),
    // The button: at a bed inside, or at the stall.
    act(p) {
      if (game.mode() !== 'street') return null;
      if (Math.hypot(p.x - stand[0], p.z - stand[1]) < STALL_NEAR * size) {
        return { key: 'farm-stall', label: '🧺 ' + t('farm.stall'), run: () => { farmer.ch.wave?.(); const [ko, rom, k] = FARMER_LINES[Math.floor(Math.random() * FARMER_LINES.length)]; game.say?.(farmer, [ko, rom, t(k)]); ui.showStall(); } };
      }
      const [lx, lz] = farmToLocal(spot, p.x, p.z);
      if (Math.abs(lx) > hw || Math.abs(lz) > hl) return null;
      const i = bedNear(lx, lz);
      if (i < 0) return null;
      if (problem === 'missing') return { key: 'farm-soon', label: '🌱 ' + t('farm.plant'), run: () => game.toast(t('farm.missing')) };
      if (!known) return null;
      if (working) return { key: 'farm-busy:' + i, label: '…', run: () => {} };
      const s = bedState(beds[i], now()), a = bedAct(beds[i], now(), ploughed.has(i) || !hands);
      if (a === 'till') return { key: 'farm-till:' + i, label: '⛏️ ' + t('farm.till'), run: () => tillBed(i) };
      if (a === 'weed') return { key: 'farm-weed:' + i, label: '🌿 ' + t('farm.weed', { n: s.weeds }), run: () => weedBed(i) };
      if (a === 'plant') return { key: 'farm-plant:' + i, label: '🌱 ' + t('farm.plant'), run: () => ui.showSeeds(i) };
      if (a === 'water') return { key: 'farm-water:' + i, label: `💧 ${t('farm.water')} ${s.n + 1}/${s.need}`, run: () => water(i) };
      if (a === 'pick') return { key: 'farm-pick:' + i, label: '🧺 ' + t('farm.pick', { name: name(s.crop) }), run: () => pick(i) };
      return { key: 'farm-wait:' + i, label: `${s.crop.emoji} ${time(s.left)}`, run: () => game.toast(t(s.fresh ? 'farm.growingWet' : 'farm.growing', { name: name(s.crop), time: time(s.left), n: s.n, all: s.need }) + (hands ? ' ' + t(s.tilled ? 'farm.careOn' : 'farm.careOff') : '')) };
    },
  };
}
