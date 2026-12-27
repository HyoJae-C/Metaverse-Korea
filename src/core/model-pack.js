// Loads the active character model pack (src/data/characters) and puts a
// model on a character: one GLB load per model (shared by every player),
// a skeleton clone per character, and an AnimationMixer driven by our action
// names (idle, walk, run, sit, ride and the emotes).
import * as THREE from 'three';
import { FOLK_DANCES, folkHandProps } from './folk-dance.js';
import { SNOW_MOVES } from './snow-moves.js';
import { STUDIO_MOVES } from './studio-moves.js';
import { listenPose } from './headphones.js';
import { PUNGMUL_HANDS } from './pungmul-props.js';
import { SKATE_LIFT, RIDE_CLEAR } from './rides.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { PACK } from '../data/characters/index.js';
import { PALETTES, dyeColor, PANTS_CUT, LOAFERS, BOOTS, accessory, shapeOf } from '../data/appearance.js';
import { buildBlush, buildGlow, buildHair, buildLips, jawMove, isScalpHair, EYE_TRANSFORM, NOSE_TRANSFORM } from './hair-styles.js';
import { buildOutfit } from './outfit-mesh.js';
import { furMaterial } from './fur-trim.js';
import { addSkirt, printMaterial } from './skirt-mesh.js';
import { restBox } from './skin-bounds.js';
import { makeEars } from './animal-wear.js';
import { makeAntlers, makeHoodTopHat } from './xmas-wear.js';
import { skirtById } from '../data/skirts.js';
import { HUGS, pillowMesh, PILLOW_R } from './body-pillow.js';

// Kick scooter and inline skate strokes, added to the idle clip per bone
// (radians). pose(t, a): t the stroke phase, a 0 standing … 1 moving.
// rate: strokes per second, kept slow whatever the speed so skating reads as
// long glides rather than running.
const STRIDE = {
  kick: {
    rate: 0.8,
    pose(t, a) {
      // sin: the kicking foot from forward (-) to pushed back (+); it pushes
      // along the ground on the way back and lifts, knee bent, to come forward.
      const s = Math.sin(t), push = Math.max(0, Math.cos(t)), back = Math.max(0, -Math.cos(t));
      return {
        spine: [0.2, 0, 0], head: [-0.1, 0, 0],
        upperarml: [-1.05, 0, 0.12], upperarmr: [-1.05, 0, -0.12], lowerarml: [-0.3, 0, 0], lowerarmr: [-0.3, 0, 0],
        // the standing leg bends as the other one reaches down to the ground
        upperlegl: [-a * (0.1 + 0.25 * push), 0, 0], lowerlegl: [a * (0.2 + 0.5 * push), 0, 0], footl: [-a * (0.1 + 0.25 * push), 0, 0],
        upperlegr: [a * (0.15 + 0.6 * s), 0, 0.15 * a], lowerlegr: [a * (0.05 + 1.0 * back), 0, 0],
        y: -a * (0.015 + 0.05 * push),
      };
    },
  },
  board: {
    rate: 1 / 3.2, // one push every few seconds, gliding in between
    pose(t, a) {
      // u: where we are in the cycle. The first PUSH of it is one kick of the
      // back foot along the ground (like the scooter); then both feet on the
      // board, knees soft, arms out a little for balance.
      const PUSH = 0.32, u = (t / (Math.PI * 2)) % 1;
      const k = u < PUSH ? (u / PUSH) * Math.PI * 2 : 0, w = u < PUSH ? Math.sin((u / PUSH) * Math.PI) : 0;
      const s = -Math.cos(k), push = w * Math.max(0, Math.sin(k)), back = w * Math.max(0, -Math.sin(k));
      const glide = a * (1 - w);
      return {
        spine: [a * (0.08 + 0.12 * w), 0, 0],
        upperarml: [0, 0, -0.35 * glide], upperarmr: [0, 0, 0.35 * glide],
        upperlegl: [-a * (0.15 + 0.2 * push), 0, 0], lowerlegl: [a * (0.3 + 0.45 * push), 0, 0], footl: [-a * (0.15 + 0.25 * push), 0, 0],
        upperlegr: [a * (-0.15 * (1 - w) + w * (0.15 + 0.55 * s)), 0, 0.15 * a * w], lowerlegr: [a * (0.3 * (1 - w) + w * (0.05 + 0.9 * back)), 0, 0],
        footr: [-0.15 * glide, 0, 0],
        y: -a * (0.03 + 0.04 * push),
      };
    },
  },
  skates: {
    rate: 0.5,
    pose(t, a) {
      const s = Math.sin(t), pl = Math.max(0, s), pr = Math.max(0, -s); // which leg is pushing out
      const c = 0.5 * a; // knees bent
      const leg = (p, side) => ({ // side: -1 left, 1 right (z out)
        up: [-c + 0.55 * a * p, 0, side * 0.6 * a * p], low: [c * 1.7 - 0.5 * a * p, 0, 0], foot: [-c * 0.7, 0, 0],
      });
      const L = leg(pl, -1), R = leg(pr, 1);
      return {
        spine: [0.35 * a, 0.15 * a * s, 0],
        head: [-0.2 * a, -0.12 * a * s, 0],
        upperarml: [0.6 * a * s, 0, 0], upperarmr: [-0.6 * a * s, 0, 0],
        upperlegl: L.up, lowerlegl: L.low, footl: L.foot,
        upperlegr: R.up, lowerlegr: R.low, footr: R.foot,
        y: -0.05 * a,
      };
    },
  },
};

const LIE_MAT = { y: 0.16, z: 0.6 }; // lying on a picnic mat on the grass
// Tripping (Bukhansan): a lurch forward for the first 0.35 s (radians), easing off by 0.8 s into sitting on the ground.
export const TRIP_FALL = (t) => (t < 0.35 ? 0.9 * Math.sin((t / 0.35) * Math.PI / 2) : t < 0.8 ? 0.9 * (1 - (t - 0.35) / 0.45) : 0);
const SIT_MAT = { y: 0.02, z: 0 }; // sitting on a picnic mat (the floor-sitting clip)
export const MODEL_IDS = Object.keys(PACK.models);
export const SIT_UNDER = PACK.sitUnder || [[0, 0.33]]; // (game/seat-fit.js)
export const SIT_KNEE = PACK.sitKnee ?? 0.2;
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const loader = new GLTFLoader();
const cache = new Map();
// A hat over a hood or a swim cap: two crowns on one head poked through each
// other. Under a hat that covers the crown (HAT_CROWNS) those clothes change
// to a second build of themselves: the hood lies down on the back, on the
// same face with its hair out; a swim cap comes off. A player can also put
// the hood down by hand (look.hoodDown, 🪞 Style). Id: the model's + DOWN.
const DOWN = '~down';
const downDefs = new Map();
function defOf(id) {
  if (!id?.endsWith(DOWN)) return PACK.models[id];
  if (!downDefs.has(id)) {
    const def = PACK.models[id.slice(0, -DOWN.length)];
    // (the hooded head's own colour rules go with the head)
    const wear = def.ownHood ? { ...def.wear, rules: def.wear.rules.filter(([, , role]) => role !== 'top'), outfit: { ...def.wear.outfit, hood: 'accent3' } } : def.wear;
    downDefs.set(id, { ...def, url: PACK.models[MODEL_IDS[0]].url, wear, hood: false, cap: false, ears: null });
  }
  return downDefs.get(id);
}
// The model a look is drawn with: its own, or that second build.
export function modelIdOf(look) {
  const id = PACK.models[look?.model] ? look.model : MODEL_IDS[0];
  const def = PACK.models[id];
  const hat = HAT_CROWNS[shapeOf(accessory('head', look?.head))];
  return (def.ownHood && (hat || look.hoodDown)) || (def.cap && hat) ? id + DOWN : id;
}
// Clothes with a hood of their own: 'up' or 'down' as it is drawn now, else null.
export const hoodOf = (look) => (PACK.models[look?.model]?.ownHood ? (modelIdOf(look).endsWith(DOWN) ? 'down' : 'up') : null);
// Is this hat one that covers the crown (so no hood goes over it)?
export const coversCrown = (head) => !!HAT_CROWNS[shapeOf(accessory('head', head))];
// Clip files: the pack's animFiles (several files, one shared rig), or the
// clips inside one model's own file (animsFrom). Eager files are awaited
// before the model shows; the rest add their clips when they arrive.
const clips = new Map(); // clip name -> AnimationClip
let animsReady = null;
function loadAnims() {
  if (animsReady) return animsReady;
  const add = (g) => { for (const c of g?.animations || []) if (!clips.has(c.name)) clips.set(c.name, c); return g; };
  const files = PACK.animFiles || [{ model: PACK.animsFrom, eager: true }];
  const jobs = files.map((f) => (f.model ? load(f.model) : loader.loadAsync(BASE + f.url).catch(() => null)).then(add));
  const eager = jobs.filter((_, i) => files[i].eager);
  animsReady = Promise.all(eager).then((r) => r.every(Boolean));
  animsReady.then((ok) => { if (!ok) animsReady = null; }); // (a later call tries again)
  return animsReady;
}
// The pack's raised hood, reshaped for every hooded garment (Yozi 2026-12-26):
// the back is round, without the wizard's point that stuck out behind, and
// the front is parted under the chin, two edges running down to a V (the
// throat behind it: core/outfit-mesh.js o.throat). Head-mesh units (the head
// is about ±1, the face toward +z).
const HOOD_BACK = { c: [0, -0.02, 0], r: [0.9, 1.02, 0.88] };
const HOOD_PART = { top: -0.6, bottom: -1, wide: 0.42, narrow: 0.1, side: 0.75 }; // (half widths, and where the pull ends)
function shapeHood(gltf) {
  const A = PACK.atlas, [hc, hr] = WEAR_CELLS.top, step = THREE.MathUtils.smoothstep;
  gltf.scene.traverse((o) => {
    if (!o.isMesh || !/head/i.test(o.name)) return;
    const g = o.geometry, from = g.attributes.position, fromN = g.attributes.normal, uv = g.attributes.uv;
    const pos = new THREE.Float32BufferAttribute(from.count * 3, 3), nor = new THREE.Float32BufferAttribute(from.count * 3, 3);
    const p = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), { c, r } = HOOD_BACK, H = HOOD_PART;
    for (let i = 0; i < from.count; i++) {
      p.fromBufferAttribute(from, i); n.fromBufferAttribute(fromN, i);
      if (Math.floor(uv.getX(i) * A.cols) === hc && Math.floor(uv.getY(i) * A.rows) === hr) {
        const k = step(-p.z, 0, 0.35) * step(p.y, -0.5, -0.2); // the back of the head, not the folds round the neck
        if (k > 0) {
          q.set((p.x - c[0]) / r[0], (p.y - c[1]) / r[1], (p.z - c[2]) / r[2]).normalize();
          n.lerp(new THREE.Vector3(q.x / r[0], q.y / r[1], q.z / r[2]).normalize(), k).normalize();
          p.lerp(q.set(c[0] + q.x * r[0], c[1] + q.y * r[1], c[2] + q.z * r[2]), k);
        }
        if (p.y < H.top + 0.1 && p.z > 0.2 && Math.abs(p.x) < H.side) {
          // Each triangle is on one side of the middle, so its own side says which way it goes.
          const t = i - (i % 3), sd = Math.sign(from.getX(t) + from.getX(t + 1) + from.getX(t + 2)) || 1;
          const gap = THREE.MathUtils.lerp(H.narrow, H.wide, step(p.y, H.bottom, H.top)) * step(-p.y, -H.top - 0.1, -H.top) * step(p.z, 0.2, 0.4);
          p.x = sd * (gap + Math.abs(p.x) * (1 - gap / H.side));
        }
      }
      pos.setXYZ(i, p.x, p.y, p.z); nor.setXYZ(i, n.x, n.y, n.z);
    }
    g.setAttribute('position', pos); g.setAttribute('normal', nor);
    g.computeBoundingBox(); g.computeBoundingSphere();
  });
}
function load(id) {
  if (!cache.has(id)) {
    // A failed load resolves to null and is forgotten, so a later call
    // (core/character.js retries) downloads it again.
    const def = defOf(id);
    cache.set(id, loader.loadAsync(BASE + def.url)
      .then((g) => { if (def.recolor) recolor(g, def.recolor); if (def.wear) applyWear(g, def.wear);
        const up = def.ownHood && !id.endsWith(DOWN);
        if (up) shapeHood(g);
        if (def.wear?.outfit) buildOutfit(g, up ? { ...def.wear.outfit, throat: true } : def.wear.outfit, wearUv);
        return g;
      })
      .catch(() => { cache.delete(id); return null; }));
  }
  return cache.get(id);
}
// The pack model's loaded file, as the characters use it (core/statue-face.js
// takes its head for the city's statues).
export const loadPackModel = load;

// Everyday clothes on the adventurer models. Each model's texture is an
// 8×4 atlas of flat colour cells, and every part of the mesh points at one
// cell. A wear rule moves a part onto a cell of the unused bottom row, which
// dyedMaterial paints per look: the top in the T-shirt colour, the bottom in
// the trousers colour, plus the outfit's own fixed colours (shoes, accents).
// Moving a part to the skin cell bares it (short sleeves). The cell's
// light-to-dark shading is kept because only the cell changes, not the spot
// inside it.
//   wear: { rules: [[mesh, 'col,row', role, min?, max?, axis?], ...], colors: { role: 0xrrggbb } }
//   mesh: a regex source matched against the mesh name. min/max split a part
//   along the mesh's own axis (-1..1): 'y' (default) up the body or leg, to
//   cut a boot into trouser leg and shoe; 'hand' along an arm, 1 at the hand.
//   The first matching rule wins. Roles: top, bottom, shoes, accent,
//   accent2, accent3, skin (bared), cut (that part folded away), and hide
//   (with cell '*': the whole mesh).
export const WEAR_CELLS = { top: [0, 3], bottom: [1, 3], shoes: [2, 3], accent: [3, 3], accent2: [4, 3], accent3: [5, 3], sole: [6, 3], stitch: [7, 3], skin: null, hide: null, cut: null };
// The centre of the atlas cell a role is painted on (for outfit meshes).
function wearUv(role) {
  const A = PACK.atlas;
  const [cx, cy] = role === 'skin' ? A.skin : WEAR_CELLS[role] || WEAR_CELLS.top;
  return [(cx + 0.5) / A.cols, (cy + 0.5) / A.rows];
}
// accent3 (unless set): a shade of the top's colour, for lapels, collar
// points and pocket flaps, so they show against the cloth they lie on.
const shade = (hex, k = 0.8) => [16, 8, 0].reduce((c, b) => c | (Math.round(((hex >> b) & 255) * k) << b), 0);
function applyWear(gltf, wear) {
  const A = PACK.atlas;
  const rules = wear.rules.map(([mesh, cell, role, min = -Infinity, max = Infinity, axis = 'y']) => ({ mesh: new RegExp(mesh, 'i'), cell, role, min, max, axis }));
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const mine = rules.filter((r) => r.mesh.test(o.name));
    if (!mine.length) return;
    if (mine.some((r) => r.cell === '*' && r.role === 'hide')) { o.userData.wearHidden = true; return; }
    // One triangle, one cell: unshare the vertices so a split can't smear.
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (mine.some((r) => r.role === 'cut')) geo.setAttribute('position', geo.attributes.position.clone());
    const pos = geo.attributes.position;
    const uvSrc = geo.attributes.uv;
    const uv = new THREE.Float32BufferAttribute(uvSrc.count * 2, 2);
    for (let i = 0; i < uvSrc.count; i++) uv.setXY(i, uvSrc.getX(i), uvSrc.getY(i));
    for (let t = 0; t < pos.count; t += 3) {
      const u = (uv.getX(t) + uv.getX(t + 1) + uv.getX(t + 2)) / 3;
      const v = (uv.getY(t) + uv.getY(t + 1) + uv.getY(t + 2)) / 3;
      const cx = Math.floor(u * A.cols), cy = Math.floor(v * A.rows);
      const y = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
      const hand = ((pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3) * (/right/i.test(o.name) ? -1 : 1);
      const r = mine.find((q) => {
        const at = q.axis === 'hand' ? hand : y;
        return (q.cell === '*' || q.cell === cx + ',' + cy) && at >= q.min && at < q.max;
      });
      if (!r) continue;
      if (r.role === 'cut') { // fold the triangle away (furs, pouches)
        for (let k = t + 1; k < t + 3; k++) pos.setXYZ(k, pos.getX(t), pos.getY(t), pos.getZ(t));
        continue;
      }
      const to = r.role === 'skin' ? A.skin : WEAR_CELLS[r.role];
      if (!to) continue;
      for (let k = t; k < t + 3; k++) {
        const fu = uv.getX(k) * A.cols - cx, fv = uv.getY(k) * A.rows - cy;
        uv.setXY(k, (to[0] + Math.min(0.98, Math.max(0.02, fu))) / A.cols, (to[1] + Math.min(0.98, Math.max(0.02, fv))) / A.rows);
      }
    }
    geo.setAttribute('uv', uv);
    o.geometry = geo;
  });
}

// Repaints one colour family in the model's texture atlas, e.g. the hooded
// rogue's green outfit to black for the ninja. Runs once per loaded model.
// rule: { hue: [from, to] degrees, sat: min saturation, to: '#rrggbb' }
function recolor(gltf, rule) {
  gltf.scene.traverse((o) => {
    const mat = o.material;
    if (!o.isMesh || !mat?.map?.image || mat.userData.recolored) return;
    const img = mat.map.image;
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height);
    const px = data.data;
    const target = new THREE.Color(rule.to);
    const hsl = {};
    const col = new THREE.Color();
    for (let i = 0; i < px.length; i += 4) {
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      col.getHSL(hsl);
      const h = hsl.h * 360;
      if (h < rule.hue[0] || h > rule.hue[1] || hsl.s < rule.sat) continue;
      const k = 0.55 + hsl.l * 0.9; // keep the atlas's light-to-dark gradient
      px[i] = Math.min(255, target.r * 255 * k);
      px[i + 1] = Math.min(255, target.g * 255 * k);
      px[i + 2] = Math.min(255, target.b * 255 * k);
    }
    g.putImageData(data, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = mat.map.flipY;
    tex.colorSpace = mat.map.colorSpace;
    tex.magFilter = mat.map.magFilter;
    tex.minFilter = mat.map.minFilter;
    mat.map = tex;
    mat.userData.recolored = true;
    mat.needsUpdate = true;
  });
}

// Hair dye, eye colour and skin tone (hair salon, clinic): a copy of the
// model's material whose atlas has those cells repainted, keeping each cell's
// light-to-dark shading. One copy per model and combination, shared.
// Every head is this size (the clinics' smaller head, Yozi 2026-11-11): one
// size for all, so hats, glasses and earrings always sit right.
const HEAD_SCALE = 0.88;
// Hanging from the gym's pull-up bar: the body is moved so both hands sit on
// the bar (2.05 m, minus its radius) whatever the arms are doing.
const PULLUP = { hang: 0.5, bar: 2.03 };
// Dumbbell curls: extra rotation (radians) on the upper arm and the forearm at the top of a curl.
const CURL = { foreL: [0, 0, -2], foreR: [0, 0, 2] };
// Hugging a body pillow on a bed (activity 'hug'/'hugg', core/body-pillow.js):
// lying rolled onto the side, the pillow held along the body in front, both
// arms round it and the top leg over it. Rotations added per bone, as below.
const HUG_ROLL = Math.PI / 2;
const HUG_POSE = { armL: [-1.4, 0, 0], armR: [-1.4, 0, 0], foreL: [-0.9, 0, 0], foreR: [-0.9, 0, 0], upperlegl: [-1.0, 0, 0.5], lowerlegl: [1.1, 0, 0], upperlegr: [-0.6, 0, -0.2], lowerlegr: [0.8, 0, 0] };
// Where the held pillow lies, in the model's rest units: along the body,
// its middle at the tummy, a little in front.
const HUG_AT = { y: 0.72, z: 0.38 };
const _hv = new THREE.Vector3(), _hv2 = new THREE.Vector3(), _hv3 = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion();
// The bench press bar: a long bar with a plate at each end, along its y axis.
function makeBarbell() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 8), new THREE.MeshLambertMaterial({ color: '#c9ced3' })));
  for (const y of [-0.6, 0.6]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), new THREE.MeshLambertMaterial({ color: '#2b2b2e' }));
    plate.position.y = y;
    g.add(plate);
  }
  return g;
}
// A small dumbbell for curls, held in each hand (hand bones scale things up 1.8x).
// The left arm holding an open umbrella (bone rotations, set over the clip).
const UMB_ARM = { arm: [-1.2, 0, -0.4], fore: [-1.5, 0, 0] };
// Hairdresser's scissors, held in the right hand while snipping.
function makeScissors() {
  const g = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({ color: '#d7dde2' });
  for (const a of [-0.25, 0.25]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.006), steel);
    blade.position.y = 0.06;
    blade.rotation.z = a;
    g.add(blade);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), new THREE.MeshLambertMaterial({ color: '#e0566b' }));
  ring.position.y = -0.015;
  g.add(ring);
  g.scale.setScalar(0.8);
  return g;
}
function makeDumbbell() {
  const g = new THREE.Group();
  const metal = new THREE.MeshLambertMaterial({ color: '#3a3d44' });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), new THREE.MeshLambertMaterial({ color: '#9aa1a8' }));
  g.add(grip);
  for (const y of [-0.075, 0.075]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.045, 12), metal);
    plate.position.y = y;
    g.add(plate);
  }
  g.scale.setScalar(0.8);
  return g;
}
const dyed = new Map();
export const DYE_SIZE = 256; // px, the longer side of a dyed colour atlas
function dyedMaterial(id, src, look) {
  const A = PACK.atlas;
  const paint = [['hair', dyeColor(look.dye)], ['eyes', PALETTES.eyes[look.eyes]], ['skin', PALETTES.skin[look.tone]]]
    .filter(([cell, c]) => A?.[cell] && c != null);
  const shirtRule = defOf(id)?.shirt;
  const shirt = shirtRule && PALETTES.shirt[look.shirt];
  const wear = defOf(id)?.wear;
  if (wear) { // everyday clothes: the top, bottom, shoes and accent cells
    const c = wear.colors || {};
    const top = c.top ?? PALETTES.shirt[look.shirt] ?? PALETTES.shirt.coral;
    const bottom = c.bottom ?? PALETTES.pants[look.pants] ?? PALETTES.pants.denim;
    for (const [role, cell] of Object.entries(WEAR_CELLS)) {
      if (!cell) continue;
      const hex = role === 'top' ? top : role === 'bottom' ? bottom : role === 'shoes' ? PALETTES.shoes[look.shoes] ?? c.shoes
        : role === 'accent3' ? c.accent3 ?? shade(top) : c[role];
      if (hex != null) paint.push([cell, hex]);
    }
  }
  // Under a skirt the legs are bare: the trousers cells take the skin's.
  // (A dress has its own skirt: the model's "skirt".)
  const bareLegs = !!(wear?.outfit && skirtById(look.skirt || defOf(id)?.skirt));
  if (!paint.length && shirt == null) return null;
  const key = [id, look.dye, look.eyes, look.tone, shirt || wear ? look.shirt : '', wear ? look.pants : '', wear ? look.shoes : '', bareLegs ? 'legs' : ''].join('|');
  if (dyed.has(key)) return dyed.get(key);
  let base = null;
  src.scene.traverse((o) => { if (!base && o.isMesh && o.material?.map?.image) base = o.material; });
  if (!base) return null;
  // The atlas is read once per model texture (atlasPixels) and every look is
  // painted from that copy in plain memory, with no canvas: a canvas made or
  // drawn late in a long iPhone session (past Safari's canvas memory) can
  // read back black, and the face, hands and hair came out black while the
  // printed clothes (their own texture) looked fine (Yozi 2026-12-04, again
  // 2026-12-12 after the escape rooms).
  const src0 = atlasPixels(base.map.image);
  if (!src0) return null;
  const { w, h } = src0;
  const pixels = paintAtlas(new Uint8ClampedArray(src0.px), w, h, A, { shirt, shirtRule, paint, bareLegs });
  const tex = new THREE.DataTexture(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.length), w, h);
  for (const k of ['flipY', 'colorSpace', 'magFilter', 'minFilter', 'wrapS', 'wrapT', 'generateMipmaps', 'anisotropy']) tex[k] = base.map[k];
  tex.needsUpdate = true;
  const m = base.clone();
  m.map = tex;
  dyed.set(key, m);
  return m;
}
// The model's atlas as pixels, a small copy (DYE_SIZE): the atlas is flat
// colour bands (8x4 cells of soft vertical gradients), so a small copy looks
// the same. Full size (1024x1024) cost 4 MB per dyed look, ~400 MB with a
// street of passers-by. Read once per texture image (two in the pack) on a
// canvas that is let go at once; a read that came back empty or dark (no
// canvas memory) is not kept, so a later look tries again.
const atlasCache = new WeakMap();
function atlasPixels(img) {
  const A = PACK.atlas;
  if (atlasCache.has(img)) return atlasCache.get(img);
  const s = Math.min(1, DYE_SIZE / Math.max(img.width, img.height));
  const w = Math.max(A.cols, Math.round(img.width * s)), h = Math.max(A.rows, Math.round(img.height * s));
  let px = null;
  try {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) { g.drawImage(img, 0, 0, w, h); px = g.getImageData(0, 0, w, h).data; }
    c.width = c.height = 0;
  } catch { px = null; }
  if (!px || !atlasReadOk(px, w, h, A)) return null;
  const out = { px, w, h };
  atlasCache.set(img, out);
  return out;
}
// A good read of the atlas: something drawn, and the skin cell is skin, not
// black (an iPhone canvas without memory reads back all zeros, or black).
export function atlasReadOk(px, w, h, A) {
  if (isBlank(px)) return false;
  if (!A?.skin) return true;
  const [cx, cy] = A.skin;
  const x = Math.floor((cx + 0.5) * w / A.cols), y = Math.floor((cy + 0.5) * h / A.rows), i = (y * w + x) * 4;
  return px[i + 3] > 0 && Math.max(px[i], px[i + 1], px[i + 2]) > 40;
}
// Paints a look onto atlas pixels (RGBA, w x h, changed in place and
// returned), all in memory: the plain clothes' colour family becomes the
// T-shirt colour (shirt + shirtRule), each [cell, hex] of paint takes its
// colour keeping the cell's light-to-dark shading, and bare legs copy the
// skin cell onto the trousers cell. Every painted pixel is opaque.
export function paintAtlas(px, w, h, A, { shirt = null, shirtRule = null, paint = [], bareLegs = false } = {}) {
  const cw = w / A.cols, ch = h / A.rows;
  const rect = (cx, cy) => [Math.round(cx * cw), Math.round(cy * ch), Math.round((cx + 1) * cw), Math.round((cy + 1) * ch)];
  const col = new THREE.Color(), hsl = {}, target = new THREE.Color();
  if (shirt != null && shirtRule) {
    target.set(shirt);
    for (let i = 0; i < px.length; i += 4) {
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      col.getHSL(hsl);
      const hu = hsl.h * 360;
      if (hu < shirtRule.hue[0] || hu > shirtRule.hue[1] || hsl.s < shirtRule.sat) continue;
      const k = 0.6 + hsl.l * 0.8;
      px[i] = Math.min(255, target.r * 255 * k);
      px[i + 1] = Math.min(255, target.g * 255 * k);
      px[i + 2] = Math.min(255, target.b * 255 * k);
    }
  }
  for (const [cell, hex] of paint) {
    const [cx, cy] = Array.isArray(cell) ? cell : A[cell];
    const [x0, y0, x1, y1] = rect(cx, cy);
    let mean = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      mean += col.getHSL(hsl).l; n++;
    }
    mean /= n || 1;
    target.set(hex);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      const k = Math.min(1.3, Math.max(0.55, 1 + (col.getHSL(hsl).l - mean) * 1.4));
      px[i] = Math.min(255, target.r * 255 * k);
      px[i + 1] = Math.min(255, target.g * 255 * k);
      px[i + 2] = Math.min(255, target.b * 255 * k);
      px[i + 3] = 255;
    }
  }
  if (bareLegs) {
    const [sx0, sy0, sx1, sy1] = rect(...A.skin), [bx0, by0] = rect(...WEAR_CELLS.bottom);
    for (let y = 0; y < sy1 - sy0; y++) {
      const from = ((sy0 + y) * w + sx0) * 4, to = ((by0 + y) * w + bx0) * 4;
      px.copyWithin(to, from, from + (sx1 - sx0) * 4);
    }
  }
  return px;
}
// No pixel drawn at all (every alpha 0): the atlas is opaque, so this only
// happens when the canvas has no memory behind it.
export function isBlank(px) {
  for (let i = 3; i < px.length; i += 4) if (px[i] !== 0) return false;
  return true;
}

// Hairstyle and lip tint on the model's head (core/hair-styles.js). The
// head's scalp hair is hidden (brows and beards stay), and the new hair and
// lips ride on the head bone. Eye shapes reshape the head's own eyes.
const headInfo = new Map(); // model id -> { ey, mouth, bald }
function headFacts(id, geo) {
  if (headInfo.has(id)) return headInfo.get(id);
  const A = PACK.atlas;
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const cell = (i) => [Math.floor(uv.getX(i) * A.cols), Math.floor(uv.getY(i) * A.rows)];
  const is = (i, c) => { const [x, y] = cell(i); return x === c[0] && y === c[1]; };
  let ey = 0, ne = 0;
  for (let i = 0; i < pos.count; i++) if (is(i, A.eyes)) { ey += pos.getY(i); ne++; }
  ey = ne ? ey / ne : 0;
  // The mouth: the darker band of the skin cell, front and below the eyes.
  const mouth = new THREE.Vector3();
  let nm = 0, front = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (Math.abs(x) < 0.15 && Math.abs(y - (ey - 0.36)) < 0.1) front = Math.max(front, z);
    if (Math.abs(x) < 0.2 && y < ey - 0.15 && y > ey - 0.7 && z > 0.55 && is(i, A.skin) && (uv.getY(i) * A.rows) % 1 > 0.78) { mouth.x += x; mouth.y += y; mouth.z = Math.max(mouth.z, z); nm++; }
  }
  if (nm) { mouth.x = 0; mouth.y /= nm; } else mouth.set(0, ey - 0.36, Number.isFinite(front) ? front : 0.8);
  // The head without its scalp hair.
  const idx = geo.index;
  const keep = [];
  const tri = (k) => idx ? idx.getX(k) : k;
  const n = idx ? idx.count : pos.count;
  for (let k = 0; k < n; k += 3) {
    const a = tri(k), b = tri(k + 1), c = tri(k + 2);
    const hair = is(a, A.hair) && is(b, A.hair) && is(c, A.hair);
    if (hair && isScalpHair((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3, ey)) continue;
    keep.push(a, b, c);
  }
  const bald = new THREE.BufferGeometry();
  for (const [k, attr] of Object.entries(geo.attributes)) bald.setAttribute(k, attr);
  bald.setIndex(keep);
  bald.boundingBox = geo.boundingBox;
  bald.boundingSphere = geo.boundingSphere;
  const eyes = [];
  for (let i = 0; i < pos.count; i++) if (is(i, A.eyes)) eyes.push(i);
  // The cheeks (blush): out from under each eye, halfway down to the mouth,
  // on the face's surface there.
  let ex = 0;
  for (const i of eyes) ex += Math.abs(pos.getX(i));
  ex = eyes.length ? ex / eyes.length : 0.3;
  const cheeks = [-1, 1].map((sd) => {
    const cx = sd * ex * 1.25, cy = (ey + mouth.y) / 2 - 0.04;
    let cz = -Infinity;
    for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - cx) < 0.1 && Math.abs(pos.getY(i) - cy) < 0.1) cz = Math.max(cz, pos.getZ(i));
    return new THREE.Vector3(cx, cy, Number.isFinite(cz) ? cz : mouth.z - 0.1);
  });
  // The nose: the bump in the middle of the face, between the eyes and mouth.
  const nose = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (Math.abs(x) < 0.2 && y > mouth.y + 0.05 && y < ey - 0.02 && z > mouth.z + 0.02 && !is(i, A.eyes)) nose.push(i);
  }
  const cx = nose.length ? nose.reduce((a, i) => a + pos.getX(i), 0) / nose.length : 0; // the face's middle
  const info = { ey, mouth, bald, eyes, nose, cx, cheeks, shaped: new Map() };
  headInfo.set(id, info);
  return info;
}
// The head with its eyes reshaped (clinics): each eye scaled and tilted
// round its own centre, in the face plane.
function shapedHead(facts, geo, shape, key, jaw, nose) {
  const tf = EYE_TRANSFORM[shape];
  const nf = NOSE_TRANSFORM[nose];
  if (!tf && !jaw && !nf) return geo;
  if (facts.shaped.has(key)) return facts.shaped.get(key);
  const src = geo.attributes.position;
  const pos = src.clone();
  if (jaw) {
    const eyeSet = new Set(facts.eyes);
    const top = facts.ey - 0.25, span = 0.55;
    for (let i = 0; i < src.count; i++) {
      const y = src.getY(i), z = src.getZ(i);
      if (eyeSet.has(i) || y > facts.ey + 0.1 || z < -0.35) continue;
      const front = Math.min(1, (z + 0.35) / 0.5);
      const t = Math.max(0, Math.min(1, (top - y) / span)) * front;
      // The cheekbones: just under the eyes, out at the sides.
      const x = src.getX(i) - facts.cx;
      const cheek = Math.max(0, 1 - Math.abs(y - (facts.ey - 0.2)) / 0.3) * Math.max(0, Math.min(1, (Math.abs(x) - 0.3) / 0.4)) * front;
      if (!t && !cheek) continue;
      const [x2, y2, z2] = jawMove(jaw, x, y, z, t, cheek);
      pos.setXYZ(i, x2 + facts.cx, y2, z2);
    }
  }
  if (nf && facts.nose.length) {
    let cx = 0, cy = 0, cz = Infinity;
    for (const i of facts.nose) { cx += src.getX(i); cy += src.getY(i); cz = Math.min(cz, src.getZ(i)); }
    cx /= facts.nose.length; cy /= facts.nose.length;
    for (const i of facts.nose) {
      const dz = src.getZ(i) - cz, up = src.getY(i) - cy;
      pos.setXYZ(i, cx + (src.getX(i) - cx) * nf.sx * (up > 0 ? nf.top ?? 1 : 1), cy + up * (up > 0 ? nf.up ?? nf.sy : nf.sy) + dz * nf.lift, cz + dz * nf.sz);
    }
  }
  if (tf) for (const side of [-1, 1]) {
    const ids = facts.eyes.filter((i) => Math.sign(src.getX(i)) === side);
    if (!ids.length) continue;
    let cx = 0, cy = 0;
    for (const i of ids) { cx += src.getX(i); cy += src.getY(i); }
    cx /= ids.length; cy /= ids.length;
    const a = tf.tilt * side, c = Math.cos(a), sn = Math.sin(a);
    for (const i of ids) {
      const dx = (src.getX(i) - cx) * tf.sx, dy = (src.getY(i) - cy) * tf.sy;
      pos.setXYZ(i, cx + dx * c - dy * sn, cy + dx * sn + dy * c, src.getZ(i) + tf.dz);
    }
  }
  const out = new THREE.BufferGeometry();
  for (const [k, attr] of Object.entries(geo.attributes)) out.setAttribute(k, k === 'position' ? pos : attr);
  if (nf && geo.attributes.normal) { // the nose's normals follow its new proportions
    const nrm = geo.attributes.normal.clone();
    const n = new THREE.Vector3();
    for (const i of facts.nose) {
      n.fromBufferAttribute(nrm, i).set(n.x / nf.sx, n.y / nf.sy, n.z / nf.sz).normalize();
      nrm.setXYZ(i, n.x, n.y, n.z);
    }
    out.setAttribute('normal', nrm);
  }
  out.setIndex(geo.index);
  out.boundingBox = geo.boundingBox;
  out.boundingSphere = geo.boundingSphere;
  facts.shaped.set(key, out);
  return out;
}
const LIP_FWD = 0.035;
// Swimming (Olympic Park Pool): the body tips forward about the feet onto
// the water (tilt), lifted and pulled back so the middle stays on the spot;
// rate: strokes per second-ish; head: how far it lifts to look ahead.
const SWIM_POSE = { tilt: 1.35, lift: 0.74, back: 0.5, rate: 6.5, head: 0.5 };
// Sitting in a tube on the water (the chair clip, raised to the tube).
const TUBE_SIT = { y: 0.3, z: 0.05 };
// In a skirt the walk and run clips swing the legs out through the cloth
// (the knee up through the front, the heel kicked up through the back), so
// their leg bones keep only this much of the clip's turn away from rest:
// shorter, closer steps, the narrower the skirt's hem the more.
const SKIRT_STRIDE = { mini: 0.4, long: 0.3, chima: 0.3 };
const SKIRT_LEGS = ['upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr'];
// ...away from standing still: each leg bone's turn in the idle clip's first
// frame (the rig's bind pose has the legs apart, so not that).
let idleLegs = null;
function idleLegPose() {
  if (idleLegs) return idleLegs;
  const clip = clips.get(PACK.anims.idle);
  if (!clip) return null;
  idleLegs = new Map();
  for (const tr of clip.tracks) {
    const [bone, prop] = tr.name.split('.');
    if (prop === 'quaternion' && SKIRT_LEGS.includes(bone)) idleLegs.set(bone, new THREE.Quaternion().fromArray(tr.values, 0));
  }
  return idleLegs;
}
// Sitting in a bumper car (core/bumper-rink.js): the character's root is the
// car's middle, so slide back onto the cushion, against the seat back.
// Leant back in a recliner (core/furniture-winter.js): the body tipped back, the knees out so the feet rest on the stool.
const RECLINE = { lean: -0.32, legL: [0.12, 0, 0], legR: [0.12, 0, 0], kneeL: [-1.0, 0, 0], kneeR: [-1.0, 0, 0], head: [0.2, 0, 0] };
const BUMPER_SIT = { y: -0.02, z: PACK.sit.z - 0.19 }; // (tuned to the car's low seat)
function faceExtras(id, headMesh, headBone, look) {
  const A = PACK.atlas;
  const facts = headFacts(id, headMesh.geometry); // the model's own head
  // Head-mesh units -> head-bone space, from the skin's bind pose (exact
  // whatever pose the model was exported in).
  const extras = new THREE.Group();
  const bi = headMesh.skeleton?.bones.indexOf(headBone) ?? -1;
  if (bi >= 0) extras.matrix.multiplyMatrices(headMesh.skeleton.boneInverses[bi], headMesh.bindMatrix);
  else extras.matrix.copy(headBone.matrixWorld).invert().multiply(headMesh.matrixWorld);
  extras.matrix.decompose(extras.position, extras.quaternion, extras.scale);
  const material = Array.isArray(headMesh.material) ? headMesh.material[0] : headMesh.material;
  let geo = headMesh.geometry;
  const hair = look.hairStyle && !defOf(id)?.hood ? buildHair(look.hairStyle, material, A, facts.ey) : null;
  if (hair) geo = facts.bald;
  if (look.eyeShape || look.jaw || look.nose) geo = shapedHead(facts, geo, look.eyeShape, [hair ? 'bald' : '', look.eyeShape, look.jaw, look.nose].join('|'), look.jaw, look.nose);
  headMesh.geometry = geo;
  if (hair) extras.add(hair); // (the head is whole under its hair: no gap to fill)
  if (look.lip && PALETTES.lip[look.lip] != null) {
    extras.add(buildLips(PALETTES.lip[look.lip], facts.mouth.clone().add(new THREE.Vector3(0, 0, LIP_FWD - 0.04))));
  }
  if (look.blush && PALETTES.blush[look.blush] != null) extras.add(buildBlush(PALETTES.blush[look.blush], facts.cheeks, geo));
  if (look.glow) extras.add(buildGlow(facts, geo)); // 물광 (core/glow.js; the look is checked as it comes in)
  headBone.add(extras);
  return hair;
}

// Hats (core/character.js addHat) are sized for the model's own head, so a
// big salon style (curly, afro, pompadour, mohawk, spikes...) poked through
// them. Under a hat the hair is tucked in: every point of it above the
// hat's lower edge and outside the crown is pulled back inside, so the hair
// still shows below the hat but not through it. In the head accessory
// group's units (a chibi head, radius ~0.33): c the crown's centre, r its
// radii, y0 the height above which hair is tucked, turn its tilt (as the
// hat's own mesh is turned in addHat). flat: a wide, low hat, the crown its
// own shape: hair is pressed down into it, so the fringe under it stays.
const HAT_CROWNS = {
  cap: { c: [0, 0.05, -0.01], r: [0.33, 0.33, 0.33], y0: 0.11 },
  beanie: { c: [0, 0.04, -0.01], r: [0.34, 0.34, 0.34], y0: 0.08 },
  towel: { c: [0, 0.04, -0.01], r: [0.35, 0.35, 0.35], y0: 0.11 },
  bucket: { c: [0, 0.1, -0.02], r: [0.28, 0.28, 0.28], y0: 0.21 },
  beret: { c: [0.04, 0.26, -0.02], r: [0.36, 0.115, 0.36], flat: true, turn: [0, 0, -0.18] },
  newsboy: { c: [0, 0.24, -0.02], r: [0.38, 0.16, 0.38], flat: true, turn: [-0.08, 0, 0] },
  flatcap: { c: [0, 0.2, -0.03], r: [0.357, 0.175, 0.385], flat: true, turn: [0.16, 0, 0] },
  santa: { c: [0, 0.11, -0.01], r: [0.32, 0.32, 0.32], y0: 0.12 }, // (core/xmas-wear.js: under the fur band and the crown)
  elf: { c: [0, 0.11, -0.01], r: [0.32, 0.32, 0.32], y0: 0.12 }, // (a green Santa hat)
};
const TUCK = 0.94; // how far inside the crown the hair goes
const TUCK_BAND = 0.14, TUCK_BULGE = 0.5; // below the edge: over what height, and how far out
const FLAT_TUCK = 0.86, FLAT_BULGE = 0.25; // the same for a flat hat (its few facets cut in deeper)
const _tm = new THREE.Matrix4(), _ti = new THREE.Matrix4(), _tp = new THREE.Vector3();
// Pull the points of one geometry inside the crown; tm takes its points to
// the hat's space, keep(i) picks which. A clone if any moved, else null.
function squeezeIn(geo, tm, crown, keep) {
  const { c, r, y0 } = crown;
  const q = crown.turn && new THREE.Quaternion().setFromEuler(new THREE.Euler(...crown.turn));
  const back = q?.clone().invert();
  _ti.copy(tm).invert();
  const out = geo.clone();
  const pos = out.attributes.position;
  let moved = false;
  for (let i = 0; i < pos.count; i++) {
    if (keep && !keep(i)) continue;
    _tp.fromBufferAttribute(pos, i).applyMatrix4(tm);
    // Fully inside above the edge; just under it the hair may bulge out
    // more and more (pressed flat by the hat), with no step at the edge.
    const below = (y0 - _tp.y) / TUCK_BAND;
    if (below >= 1 && !crown.flat) continue;
    const limit = TUCK + Math.max(0, below) * TUCK_BULGE;
    _tp.set(_tp.x - c[0], _tp.y - c[1], _tp.z - c[2]); // from the crown's centre
    if (back) _tp.applyQuaternion(back);
    if (crown.flat) { // pressed down from above, and in from the sides at the hat's height
      if (_tp.y <= -TUCK_BAND) continue;
      const side = Math.hypot(_tp.x / r[0], _tp.z / r[2]), wide = FLAT_TUCK + Math.max(0, -_tp.y / TUCK_BAND) * FLAT_BULGE;
      const s = Math.min(1, wide / (side || 1)), top = FLAT_TUCK * r[1] * Math.sqrt(Math.max(0, 1 - (side * s) ** 2));
      if (s === 1 && _tp.y <= top) continue;
      _tp.set(_tp.x * s, Math.min(_tp.y, Math.max(0, top)), _tp.z * s);
      if (q) _tp.applyQuaternion(q);
      _tp.set(_tp.x + c[0], _tp.y + c[1], _tp.z + c[2]).applyMatrix4(_ti);
      pos.setXYZ(i, _tp.x, _tp.y, _tp.z);
      moved = true;
      continue;
    }
    const d = Math.hypot(_tp.x / r[0], _tp.y / r[1], _tp.z / r[2]);
    if (d <= limit) continue;
    _tp.multiplyScalar(limit / d);
    if (q) _tp.applyQuaternion(q);
    _tp.set(_tp.x + c[0], _tp.y + c[1], _tp.z + c[2]).applyMatrix4(_ti);
    pos.setXYZ(i, _tp.x, _tp.y, _tp.z);
    moved = true;
  }
  if (!moved) return null;
  out.computeBoundingSphere();
  return out;
}
function tuckHair(hair, headAcc, look) {
  const crown = HAT_CROWNS[shapeOf(accessory('head', look.head))];
  if (!hair || !crown) return;
  headAcc.updateMatrix();
  const toAcc = new THREE.Matrix4().copy(headAcc.matrix).invert(); // head bone -> hat space
  hair.parent.updateMatrix();
  hair.updateMatrix();
  for (const mesh of hair.children) {
    if (!mesh.isMesh) continue;
    mesh.updateMatrix();
    _tm.copy(toAcc).multiply(hair.parent.matrix).multiply(hair.matrix).multiply(mesh.matrix);
    const geo = squeezeIn(mesh.geometry, _tm, crown);
    if (!geo) continue;
    geo.computeVertexNormals();
    mesh.geometry = geo;
  }
}
// The model's own hair (no salon style) under a hat: its hair-coloured
// points are tucked in the same way, so no tuft pokes through the hat. One
// head per model and hat shape, shared.
const ownTucked = new Map();
function tuckOwnHair(id, headMesh, headBone, headAcc, look) {
  const shape = shapeOf(accessory('head', look.head));
  const crown = HAT_CROWNS[shape];
  if (!crown) return;
  const key = id + '|' + shape;
  if (!ownTucked.has(key)) {
    const A = PACK.atlas;
    const uv = headMesh.geometry.attributes.uv;
    const isHair = (i) => Math.floor(uv.getX(i) * A.cols) === A.hair[0] && Math.floor(uv.getY(i) * A.rows) === A.hair[1];
    const bi = headMesh.skeleton?.bones.indexOf(headBone) ?? -1;
    const meshToBone = new THREE.Matrix4();
    if (bi >= 0) meshToBone.multiplyMatrices(headMesh.skeleton.boneInverses[bi], headMesh.bindMatrix);
    else meshToBone.copy(headBone.matrixWorld).invert().multiply(headMesh.matrixWorld);
    headAcc.updateMatrix();
    const tm = new THREE.Matrix4().copy(headAcc.matrix).invert().multiply(meshToBone);
    ownTucked.set(key, squeezeIn(headMesh.geometry, tm, crown, isHair) || headMesh.geometry);
  }
  headMesh.geometry = ownTucked.get(key);
}

// The primitive chibi's head is ~0.65 m wide with its centre at the head
// group's origin. Accessories were made for those proportions.
const CHIBI_HEAD_W = 0.65, CHIBI_HEAD_D = 0.62;
const CHIBI_BODY_W = 0.42, CHIBI_BODY_D = 0.36, CHIBI_SHOULDER = 0.66;
const v = new THREE.Vector3();

// The beat dancers follow: () => { beat, phase } (the club's music), or null
// for a steady 120 bpm.
let beatSource = null;
export const setBeat = (fn) => { beatSource = fn; };
function beatNow() {
  const p = beatSource?.();
  if (p) return p;
  const s = performance.now() / 500;
  return { beat: Math.floor(s), phase: s % 1, energy: 0.7 };
}
// A little dance on top of the idle clip: a new move every 2 bars. Values are
// radians added per bone. Upper arms: -x swings the arm forward and up (to
// -2.8, overhead); y swings it out to the side (-y left, +y right).
const DANCE_MOVES = [
  (ph) => { // bounce with arm pumps
    const pump = Math.sin(ph * Math.PI * 2);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.06, spine: [0.12 * Math.abs(pump), 0, 0], head: [0.18 * Math.abs(pump), 0, 0], armL: [-1.0 - 0.5 * pump, 0, 0], armR: [-1.0 + 0.5 * pump, 0, 0], foreL: [-1.2, 0, 0], foreR: [-1.2, 0, 0] };
  },
  (ph, b) => { // side to side, arms out
    const side = (b % 2 ? 1 : -1) * Math.sin(ph * Math.PI);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.04, turn: side * 0.35, spine: [0, 0, 0.18 * side], head: [0, 0, -0.12 * side], armL: [-0.4, -1.0 + 0.4 * side, 0], armR: [-0.4, 1.0 + 0.4 * side, 0], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0] };
  },
  (ph, b) => { // hands up!
    const w = Math.sin((b % 2 + ph) * Math.PI);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.07, spine: [-0.08, 0, 0.1 * w], head: [-0.15, 0, 0], armL: [-2.8 + 0.2 * w, -0.3, 0], armR: [-2.8 - 0.2 * w, 0.3, 0] };
  },
  (ph, b) => { // the point: one arm up, then the other
    const r = b % 2 === 0;
    const k = Math.sin(ph * Math.PI);
    return { bob: k * 0.05, turn: (r ? -1 : 1) * 0.25, head: [0.1 * k, 0, 0], armL: r ? [-0.3, 0, 0] : [-2.6, -0.4, 0], armR: r ? [-2.6, 0.4, 0] : [-0.3, 0, 0], foreL: r ? [-1.0, 0, 0] : [0, 0, 0], foreR: r ? [0, 0, 0] : [-1.0, 0, 0] };
  },
];

// K-pop choreography for the busking dancers: sharper moves on the beat,
// a new one every bar (4 beats), the same for everyone in the group so they
// dance in unison. KPOP for the girl group, KPOP_B (heavier) for the boys.
const hit = (ph) => Math.pow(Math.sin(Math.min(1, ph * 1.6) * Math.PI / 2), 0.6); // snaps in, holds
const KPOP_ACTS = new Set(['kpop', 'kpopb', 'strum']);
const KPOP = [
  (ph, b) => { // point and hip: arm shoots up on 1 and 3
    const r = b % 2 === 0, k = hit(ph);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.05, turn: (r ? 0.3 : -0.3), spine: [0, 0, (r ? -0.14 : 0.14) * k], head: [0, 0, (r ? 0.1 : -0.1)], armR: r ? [-2.7 * k, 0.3, 0] : [-0.2, 0.5, 0], armL: r ? [-0.2, -0.5, 0] : [-2.7 * k, -0.3, 0], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], legL: [r ? 0 : -0.3 * k, 0, 0], legR: [r ? -0.3 * k : 0, 0, 0] };
  },
  (ph, b) => { // hand hearts over the head, swaying
    const s = (b % 2 ? 1 : -1) * Math.sin(ph * Math.PI);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.04, spine: [0, 0, 0.12 * s], head: [0, 0, -0.1 * s], armL: [-2.5, -0.6, 0], armR: [-2.5, 0.6, 0], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0] };
  },
  (ph, b) => { // body wave, arms rolling forward
    const w = Math.sin((ph + b % 2) * Math.PI);
    return { bob: 0.04 + w * 0.04, spine: [0.25 * w, 0, 0], head: [-0.2 * w, 0, 0], armL: [-1.3 - 0.6 * w, -0.2, 0], armR: [-1.3 + 0.6 * w, 0.2, 0], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0], kneeL: [0.3 * Math.max(0, w), 0, 0], kneeR: [0.3 * Math.max(0, w), 0, 0] };
  },
  (ph, b) => { // shoulder shimmy with a step to the side
    const side = b % 2 ? 1 : -1, sh = Math.sin(ph * Math.PI * 4);
    return { bob: Math.abs(sh) * 0.025, turn: side * 0.2, spine: [0, 0.15 * sh, 0], armL: [-0.5, -0.9 + 0.15 * sh, 0], armR: [-0.5, 0.9 + 0.15 * sh, 0], foreL: [-1.6, 0, 0], foreR: [-1.6, 0, 0], legL: [0, 0, side < 0 ? -0.25 : 0], legR: [0, 0, side > 0 ? 0.25 : 0] };
  },
];
const KPOP_B = [
  (ph, b) => { // power hits: both fists punch down on the beat
    const k = hit(ph);
    return { bob: -0.06 * k, spine: [0.2 * k, 0, 0], head: [0.15 * k, 0, 0], armL: [-0.6 + 0.4 * k, -0.7, 0], armR: [-0.6 + 0.4 * k, 0.7, 0], foreL: [-1.4 * (1 - k), 0, 0], foreR: [-1.4 * (1 - k), 0, 0], kneeL: [0.4 * k, 0, 0], kneeR: [0.4 * k, 0, 0], legL: [-0.25 * k, 0, 0], legR: [-0.25 * k, 0, 0] };
  },
  (ph, b) => { // arm sweep across the chest, turning
    const r = b % 2 === 0, k = hit(ph);
    return { bob: 0.03, turn: (r ? -0.45 : 0.45) * k, spine: [0, (r ? -0.25 : 0.25) * k, 0], armR: r ? [-1.5, 0.4 - 1.3 * k, 0] : [-0.3, 0.3, 0], armL: r ? [-0.3, -0.3, 0] : [-1.5, -0.4 + 1.3 * k, 0], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] };
  },
  (ph, b) => { // the bounce: knees and shoulders, one hand at the cap
    const k = Math.abs(Math.sin(ph * Math.PI));
    return { bob: -0.05 * k, spine: [0.12 * k, 0, 0], head: [0.2 * k, 0, 0], armR: [-2.6, 0.5, 0], foreR: [-1.9, 0, 0], armL: [-0.4, -0.6, 0], foreL: [-0.9 * k, 0, 0], kneeL: [0.35 * k, 0, 0], kneeR: [0.35 * k, 0, 0], legL: [-0.2 * k, 0, 0], legR: [-0.2 * k, 0, 0] };
  },
  (ph, b) => { // pointing out at the crowd, left then right
    const r = b % 2 === 0, k = hit(ph);
    return { bob: Math.abs(Math.sin(ph * Math.PI)) * 0.04, turn: r ? -0.3 : 0.3, armR: r ? [-1.6 * k, 0.5, 0] : [-0.2, 0.4, 0], armL: r ? [-0.2, -0.4, 0] : [-1.6 * k, -0.5, 0], foreL: [0, 0, 0], foreR: [0, 0, 0], head: [0, (r ? -0.2 : 0.2), 0] };
  },
];
// Strumming a guitar held across the body: the right hand strums at the
// sound hole, the left holds the neck up by the shoulder, the head nods.
function strumPose(t) {
  const st = Math.sin(t * Math.PI * 4); // two strums a second
  return { bob: 0, spine: [0.05, 0, 0], head: [0.08 + 0.06 * Math.abs(Math.sin(t * Math.PI * 2)), 0, 0.05], armR: [-0.7, 0.15, 0], foreR: [-1.0 + 0.3 * st, 0, 0], armL: [-1.2, -0.2, 0], foreL: [-1.3, 0, 0] };
}

// Start downloading a model and the eager clips before any character needs
// them (main.js: the saved look's model, while the map loads), so the first
// character shows at once.
export function preloadModel(look) {
  load(modelIdOf(look));
  loadAnims();
}

// Resolves to { update, play } once the model is on, or null on failure.
export async function attachModel(look, { root, body, headAcc, bodyAcc }) {
  const id = modelIdOf(look);
  const [src, animsOk] = await Promise.all([load(id), loadAnims()]);
  if (!src || !animsOk) return null;

  const m = SkeletonUtils.clone(src.scene);
  m.scale.setScalar(PACK.scale);
  let headMesh = null, bodyMesh = null;
  const dyeMat = dyedMaterial(id, src, look);
  // The trouser cut and the shoe kind this look wears (core/outfit-mesh.js):
  // straight legs under a skirt; a suit's own shoes are leather.
  const wearDef = defOf(id).wear;
  // A dress's own skirt (the model's "skirt") is worn like one; onesies
  // pick their own cut (outfit.cut).
  const skirtId = look.skirt || defOf(id).skirt || null;
  const shoeKind = BOOTS.has(look.shoes) ? 'boot' : LOAFERS.has(look.shoes) || (!look.shoes && wearDef?.outfit?.dress) ? 'loafer' : 'sneaker';
  // (in boots the trousers tuck in: slim, whatever their own cut)
  const cut = skirtId || wearDef?.outfit?.dress || shoeKind === 'boot' ? 'slacks' : wearDef?.outfit?.cut || (wearDef?.colors?.bottom != null ? 'slacks' : PANTS_CUT[look.pants] || 'jeans');
  const picked = (name) => {
    const [, part, kind] = /^Outfit_(Legs|Shoes)_(\w+)$/.exec(name) || [];
    if (!part) return true;
    const want = part === 'Legs' ? cut : shoeKind;
    // (shorts and swimwear only have one of each)
    return kind === want || !m.getObjectByName('Outfit_' + part + '_' + want);
  };
  m.traverse((o) => {
    if (!o.isMesh) return;
    if (dyeMat) o.material = dyeMat;
    if (PACK.hide.test(o.name) || o.userData.wearHidden || !picked(o.name)) { o.visible = false; return; }
    o.castShadow = true;
    if (/head/i.test(o.name)) headMesh = o;
    else if (/body/i.test(o.name)) bodyMesh = o;
  });
  // A printed dress: its top in the skirt's print (core/outfit-mesh.js o.print);
  // the fruit pajamas name their prints, the trousers' too (o.printLegs).
  const printId = typeof wearDef?.outfit?.print === 'string' ? wearDef.outfit.print : wearDef?.outfit?.print && defOf(id).skirt;
  if (printId) {
    const pm = printMaterial(printId), lm = wearDef.outfit.printLegs && printMaterial(wearDef.outfit.printLegs);
    m.traverse((o) => {
      if (!o.isMesh || !/^Outfit_Print/.test(o.name)) return;
      const mat = o.name === 'Outfit_PrintLegs' ? lm : pm;
      if (mat) o.material = mat;
    });
  }
  const furMesh = wearDef?.outfit?.furTrim && m.getObjectByName('Outfit_Fur');
  if (furMesh) furMesh.material = furMaterial(wearDef.outfit.furTrim); // a parka's fur trim
  // A skirt over the everyday clothes (its own mesh and patterned material).
  const outfit = defOf(id).wear?.outfit;
  const skirtMesh = outfit && skirtId ? addSkirt(m, skirtId, outfit) : null;
  // Under a skirt the walk and run clips take smaller steps (SKIRT_STRIDE).
  const skirtStride = skirtMesh ? SKIRT_STRIDE[skirtById(skirtId).length] ?? 1 : 1;
  m.updateMatrixWorld(true);

  // Move hats, glasses and bags onto the model's head and chest bones,
  // scaled from the chibi's proportions (measured in the rest pose).
  const headBone = m.getObjectByName(PACK.bones.head);
  const chestBone = m.getObjectByName(PACK.bones.chest);
  if (headMesh && headBone) {
    const box = restBox(headMesh).applyMatrix4(headMesh.matrixWorld);
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(v);
    headAcc.removeFromParent();
    headAcc.position.copy(v);
    const s = size.x / CHIBI_HEAD_W;
    headAcc.scale.set(s, s, size.z / CHIBI_HEAD_D);
    headAcc.updateMatrixWorld(true);
    headBone.attach(headAcc);
    // Swimwear: a swim cap over the hair, in the suit's colour.
    if (defOf(id).cap) {
      const capMat = new THREE.MeshLambertMaterial({ color: defOf(id).wear?.colors?.top ?? 0x24407a });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      cap.name = 'swimcap';
      cap.position.set(0, 0.03, -0.02);
      cap.rotation.x = -0.3;
      cap.scale.set(1.04, 0.98, 1.06);
      headAcc.add(cap);
    }
    // An animal onesie's hood: the animal's ears (or a dinosaur's spikes)
    // on top, in the onesie's colours (core/animal-wear.js). Under
    // a hat the hood is down (defOf) or the headband takes their place.
    const ears = defOf(id).ears;
    if (ears && !look.head) {
      const c = defOf(id).wear?.colors || {};
      const g = ears === 'antlers' // a Rudolph onesie (core/xmas-wear.js)
        ? makeAntlers({ color: 0x6b4428, ear: c.top, hood: true })
        : ears === 'tophat' ? makeHoodTopHat({ band: c.accent }) // a snowman onesie
        : makeEars({ animal: ears, color: c.top, inner: c.accent ?? c.top, hood: true });
      g.name = 'hoodEars';
      headAcc.add(g);
    }
    if (chestBone && bodyMesh) {
      // Chibi torso: ~0.42 m wide, 0.36 m deep, scarf sits at ~0.6 m.
      const b = restBox(bodyMesh).applyMatrix4(bodyMesh.matrixWorld);
      const bs = b.getSize(new THREE.Vector3());
      bodyAcc.removeFromParent();
      const ky = b.max.y / CHIBI_SHOULDER;
      bodyAcc.position.set(b.getCenter(v).x, 0, b.getCenter(v).z);
      bodyAcc.scale.set(bs.x / CHIBI_BODY_W, ky, bs.z / CHIBI_BODY_D);
      bodyAcc.updateMatrixWorld(true);
      chestBone.attach(bodyAcc);
    }
  }

  let styledHair = null; // (setWind blows its locks back)
  if (headMesh && headBone && (look.hairStyle || look.lip || look.blush || look.glow || look.eyeShape || look.nose || look.jaw)) {
    const hair = faceExtras(id, headMesh, headBone, look);
    if (hair && look.head) tuckHair(hair, headAcc, look);
    if (hair && !look.head) styledHair = hair; // (tucked under a hat: stays put)
  }
  if (headMesh && headBone && look.head && (!look.hairStyle || defOf(id)?.hood)) tuckOwnHair(id, headMesh, headBone, headAcc, look);
  // Wind: every piece but the cap over the skull streams back and up a
  // little and flutters, the long ones (low and behind) the most.
  let windK = 0, windT = 0;
  const locks = styledHair ? styledHair.children.slice(1).map((m) => ({ m, p: m.position.clone(), r: m.rotation.x, w: Math.min(1, 0.35 + Math.max(0, -m.position.y) * 0.9 + Math.max(0, -m.position.z) * 0.5) })) : [];
  const blow = (dt) => {
    windT += dt;
    for (const [i, l] of locks.entries()) {
      const k = windK * l.w, fl = Math.sin(windT * 31 + i * 1.7) * 0.05 * k;
      l.m.position.set(l.p.x, l.p.y + 0.14 * k, l.p.z - 0.32 * k + fl);
      l.m.rotation.x = l.r - 0.55 * k + fl * 3;
    }
  };

  body.visible = false;
  root.add(m);

  const bonePose = (pose) => Object.entries(pose || {}).map(([name, r]) => [m.getObjectByName(name), r]).filter(([b]) => b);
  const ridePose = bonePose(PACK.ridePose);
  const carPose = bonePose(PACK.carPose);
  const mixer = new THREE.AnimationMixer(m);
  const actions = {};
  const action = (key) => {
    if (actions[key]) return actions[key];
    const clip = clips.get(PACK.anims[key]); // may not be loaded yet: try again later
    return (actions[key] = clip ? mixer.clipAction(clip) : null);
  };
  let current = null, currentKey = '';
  const to = (key, fade = 0.2) => {
    if (key === currentKey) return;
    // A clip still loading: play idle for now and try the real one again
    // next frame (otherwise someone seated before the clips arrive stands
    // through the seat for good).
    const want = action(key);
    const next = want || action('idle');
    currentKey = want ? key : '';
    if (!next) return;
    if (next === current) { if (want) next.reset(); return; }
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(fade).play();
    current?.fadeOut(fade);
    current = next;
  };
  to('idle', 0);

  let emote = null; // { key, t, dur }
  let boardY = 0.11;
  let activity = null; // a looping pose while doing something (gym, fishing, dancing)
  let extStride = null; // on skates: (stroke, dt) => another pose for the stride bones (the ice rink's glides)
  let extMoves = null; // a scripted move (basketball shots): () => bone offsets
  let heldPose = null; // the fan or plush in the hand: how the arms carry it, see setHeldPose
  // Points the upper arm and the forearm along two directions in the body's
  // frame. Each bone takes the shortest turn from its rest pose, so the skin
  // of the shoulder and elbow doesn't twist.
  function carryArm(side, dirs) {
    [['arm', 'fore'], ['fore', null]].forEach(([part, next], i) => {
      const bone = dBones[part + side], child = next ? dBones[next + side] : bone?.children.find((c) => c.isBone);
      if (!bone || !child) return;
      const rest = armRest.get(bone);
      bone.parent.updateWorldMatrix(true, false);
      m.getWorldQuaternion(_cq);
      _hv.set(...dirs[i]).applyQuaternion(_cq).applyQuaternion(bone.parent.getWorldQuaternion(_cq2).invert()).normalize();
      _hv2.copy(child.position).applyQuaternion(rest).normalize();
      bone.quaternion.setFromUnitVectors(_hv2, _hv).multiply(rest);
    });
  }
  let danceEm = null; // a dance from the emote wheel: { fn(t), t, dur } (core/dance-moves.js)
  let umbrellaUp = false; // left hand up by the head, holding the umbrella's pole
  let pullT = 0;
  let hugPillow = null; // the body pillow in your arms (hugging on a bed)
  let tripT = -1; // seconds since you tripped (-1: not down): the tumble forward, then sat on the ground
  let swimT = 0, swimPr = 0; // swimming: stroke phase, and how flat on the water (0 upright .. 1)
  const handL = m.getObjectByName('handl'), handR = m.getObjectByName('handr');
  let bells = null; // dumbbells, made the first time you do curls
  let barbell = null; // the bench press bar, made the first time you bench
  let scissors = null; // the hairdresser's
  let folkProps = null; // fans or long sleeves for the palace performers
  const slotL = m.getObjectByName('handslotl') || handL, slotR = m.getObjectByName('handslotr') || handR;
  const lBones = Object.fromEntries(['hips', 'spine', 'head', 'upperlegl', 'lowerlegl', 'footl', 'upperlegr', 'lowerlegr', 'footr', 'upperarml', 'upperarmr', 'lowerarml', 'lowerarmr'].map((n) => [n, m.getObjectByName(n)]));
  const lRest = new Map(Object.values(lBones).filter(Boolean).map((b) => [b, b.quaternion.clone()]));
  let strideT = 0, strideAmp = 0; // kick scooter / inline skates: stroke phase and how much of it shows
  const dBones = { spine: m.getObjectByName('spine'), head: headBone, armL: m.getObjectByName('upperarml'), armR: m.getObjectByName('upperarmr'), foreL: m.getObjectByName('lowerarml'), foreR: m.getObjectByName('lowerarmr') };
  const armRest = new Map([dBones.armR, dBones.foreR, dBones.armL, dBones.foreL].filter(Boolean).map((b) => [b, b.quaternion.clone()])); // (before any clip plays)
  return {
    // Where held things go. The loader drops dots from names (handslot.r → handslotr).
    hand: m.getObjectByName('handslotr') || m.getObjectByName('handslot.r') || m.getObjectByName('handr'),
    scale: PACK.scale,
    // Hold an activity pose while standing still: one of our anim names, or
    // 'dance'. null stops it.
    setActivity(name) { activity = name && (name === 'dance' || name === 'kpop' || name === 'kpopb' || name === 'strum' || name === 'pullup' || name === 'curl' || name === 'snip' || name === 'mat' || name === 'matsit' || name === 'trip' || name === 'swim' || name === 'tube' || name === 'dive' || name === 'listen' || name === 'bumper' || name === 'recline' || HUGS[name] || FOLK_DANCES[name] || SNOW_MOVES[name] || STUDIO_MOVES[name] || PACK.anims[name]) ? name : null; },
    // Raise the left hand beside the head to hold an open umbrella.
    setUmbrella(on) { umbrellaUp = !!on; },
    // A scripted move laid over the clip: fn() → bone offsets, or null.
    setMoves(fn) { extMoves = fn || null; },
    setHeldPose(fn) { heldPose = fn || null; }, // what is in the hand shapes the arms: fn(speed01) → { R: [upper, fore], L } or null (core/level-rewards.js)
    // On skates, a pose in place of the stride: fn(stroke, dt) → bone offsets like STRIDE's, or null.
    setStride(fn) { extStride = fn || null; },
    // Wind in the hair, 0..1 (the roller coaster).
    setWind(k) { if (!locks.length || (k < 0.01 && windK < 0.01)) { windK = k; return; } windK = k; if (k < 0.01) blow(0); },
    // A dance from the emote wheel: fn(t) → bone offsets (with bob, turn
    // and spin: a whole turn), for dur seconds or until walking or sitting.
    playMoves(fn, dur) { danceEm = fn ? { fn, t: 0, dur } : null; if (fn) emote = null; },
    play(name) {
      if (!PACK.anims[name]) return;
      danceEm = null;
      const clip = action(name)?.getClip();
      emote = { key: name, t: 0, dur: Math.max(1.6, clip?.duration || 0) };
      currentKey = ''; // restart even if the same clip is already playing
    },
    feet: [m.getObjectByName('footl'), m.getObjectByName('footr')],
    hands: [handL, handR], // (gloves)
    headMesh, headBone, // (a costume head hides them)
    // How high a board or scooter deck holds you up.
    setBoardHeight(y) { boardY = y; },
    update(dt, speed01, sit, riding, legs = null) { // (legs: { walk, run }, how much quicker they go: world-scale.js LEGS)
      // In a bumper car (activity 'bumper'): driving, like the open car,
      // but sat back in the little car's seat.
      const bumper = activity === 'bumper' && sit && !riding;
      if (bumper) riding = 'car';
      if (emote) {
        emote.t += dt;
        if (emote.t >= emote.dur || (speed01 > 0.3 && !riding) || sit) emote = null;
      }
      if (danceEm) {
        danceEm.t += dt;
        if (danceEm.t >= danceEm.dur || speed01 > 0.3 || sit || riding) danceEm = null;
      }
      let key;
      // On a skateboard: glide, with a push of the back foot every few seconds.
      // On a kick scooter: hands on the T-bar, one foot kicking the ground.
      // On inline skates: crouched, long slow side pushes (see STRIDE).
      const board = riding === 'board', kick = riding === 'kick', skates = riding === 'skates';
      const seated = riding && !board && !kick && !skates;
      // In the pool (core/pool-hall.js): swimming (flat on the water while
      // moving, treading water upright when still), floating in a tube
      // (sitting in it), or arms up for a dive.
      const swimming = activity === 'swim' && !riding && !sit;
      const tubing = activity === 'tube' && !riding;
      if (swimming || (activity === 'dive' && !riding)) key = 'idle';
      else if (tubing) key = 'sit';
      else if (emote && !seated && speed01 < 0.3) key = emote.key;
      else if (board || kick || skates) key = 'idle'; // the stride is posed on top
      else if (seated) key = 'ride';
      else if (sit && (activity === 'lie' || activity === 'mat' || HUGS[activity])) key = 'lie'; // lying on a bed (clinic, home: hugging a body pillow) or a picnic mat
      else if (sit && activity === 'matsit' && action('floor')) key = 'floor'; // sitting on a picnic mat
      else if (sit) key = 'sit'; // on a chair, bench or pew
      else if (activity === 'trip') key = action('floor') ? 'floor' : 'idle'; // tripped (Bukhansan): down on the ground, not standing frozen as if the game hung
      else if (speed01 > 0.55) key = 'run';
      else if (speed01 > 0.01) key = 'walk';
      else if (activity && activity !== 'dance' && !KPOP_ACTS.has(activity) && action(activity)) key = activity;
      else key = 'idle';
      // Yoga poses, the pilates reformer and the bench press
      // (core/studio-moves.js): held while standing still.
      const studio = STUDIO_MOVES[activity] && key === 'idle' ? (globalThis.__studio?.[activity] || STUDIO_MOVES[activity])(performance.now() / 1000) : null; // (__studio: debug, tune live)
      if (studio?.clip && action(studio.clip)) key = studio.clip;
      const dancing = (activity === 'dance' || KPOP_ACTS.has(activity)) && key === 'idle';
      const listening = activity === 'listen' && key === 'idle'; // headphones on at the listening bar
      const hanging = activity === 'pullup' && key === 'idle'; // on the pull-up bar
      const curling = activity === 'curl' && key === 'idle'; // dumbbell curls
      if (curling && !bells && slotL && slotR) {
        bells = [makeDumbbell(), makeDumbbell()];
        slotL.add(bells[0]); slotR.add(bells[1]);
      }
      if (bells) for (const b of bells) b.visible = curling;
      const snipping = activity === 'snip' && key === 'idle'; // cutting hair
      if (snipping && !scissors && slotR) { scissors = makeScissors(); slotR.add(scissors); }
      if (scissors) scissors.visible = snipping;
      const folk = FOLK_DANCES[activity] && key === 'idle' ? activity : null; // fan or mask dance
      const snowy = SNOW_MOVES[activity] && (key === 'idle' || key === 'walk') ? activity : null; // making a snowball (core/snow-moves.js); walking one along: arms only
      if (folk && !folkProps && slotL && slotR) {
        folkProps = PUNGMUL_HANDS[folk] ? PUNGMUL_HANDS[folk]() : folkHandProps(folk);
        if (folkProps[0]) slotL.add(folkProps[0]);
        if (folkProps[1]) slotR.add(folkProps[1]);
      }
      if (folkProps) for (const f of folkProps) if (f) f.visible = !!folk;
      if (studio?.bar != null && !barbell && m.parent) { barbell = makeBarbell(); m.parent.add(barbell); }
      if (barbell) barbell.visible = studio?.bar != null;
      // Lying down: the pack's lying clip doesn't turn the hips on these
      // models (the body stayed upright, as if sitting), so the standing
      // idle is laid flat on its back instead: head towards -z, face up.
      to(key === 'lie' ? 'idle' : key);
      if (current && (key === 'walk' || key === 'run')) current.setEffectiveTimeScale((0.8 + speed01 * 0.5) * (legs?.[key] || 1));
      let stroke = null;
      if (board || kick || skates) {
        const S = globalThis.__stride?.[riding] || STRIDE[riding]; // debug: tune live
        const moving = speed01 > 0.01 && !emote;
        strideAmp += ((moving ? 1 : 0) - strideAmp) * Math.min(1, dt * 3);
        if (strideAmp > 0.01) strideT += dt * S.rate * Math.PI * 2;
        else strideT = 0;
        stroke = S.pose(strideT, strideAmp);
        if (extStride && skates) stroke = extStride(stroke, dt) || stroke;
      }
      swimPr += ((swimming && speed01 > 0.05 ? 1 : 0) - swimPr) * Math.min(1, dt * 4);
      // (Sitting on a chair, by the sit flag or the 'sit' activity (NPCs): up
      // onto the seat and forward so the hips are over the spot.)
      const off = studio ? { y: studio.y || 0, z: studio.z || 0 } : tubing ? TUBE_SIT : swimming ? { y: SWIM_POSE.lift * swimPr, z: -SWIM_POSE.back * swimPr } : board || kick ? { y: boardY + (stroke?.y || 0) } : skates ? { y: RIDE_CLEAR + SKATE_LIFT + (stroke?.y || 0) } : seated ? (bumper ? BUMPER_SIT : PACK.ride) : key === 'sit' ? PACK.sit : sit ? (key === 'lie' ? (activity === 'mat' ? PACK.lieMat || LIE_MAT : PACK.lie) : key === 'floor' ? PACK.sitMat || SIT_MAT : PACK.sit) : activity === 'trip' && key === 'floor' ? PACK.sitMat || SIT_MAT : null;
      const k = Math.min(1, dt * 10);
      let bob = 0, turn = 0, moves = null;
      const dEm = danceEm && key === 'idle' ? danceEm.fn(danceEm.t) : null;
      if (dEm) {
        moves = dEm;
        bob = dEm.bob || 0;
        turn = dEm.turn || 0;
      } else if (studio) {
        moves = studio;
        turn = studio.turn || 0;
      } else if (folk) {
        moves = FOLK_DANCES[folk](performance.now() / 1000);
        bob = moves.bob || 0;
        turn = moves.turn || 0;
      } else if (snowy) {
        moves = SNOW_MOVES[snowy](performance.now() / 1000);
        if (key === 'walk') moves = { spine: moves.spine, head: moves.head, armL: moves.armL, armR: moves.armR, foreL: moves.foreL, foreR: moves.foreR }; // (the walk clip keeps the legs)
        else { bob = moves.bob || 0; turn = moves.turn || 0; }
      } else if (listening) {
        moves = listenPose(performance.now() / 1000);
        bob = moves.bob || 0;
      } else if (dancing) {
        const { beat, phase } = beatNow();
        moves = globalThis.__dancePose // debug override
          || (activity === 'strum' ? strumPose(performance.now() / 1000)
            : activity === 'kpop' ? KPOP[Math.floor(beat / 4) % KPOP.length](phase, beat)
              : activity === 'kpopb' ? KPOP_B[Math.floor(beat / 4) % KPOP_B.length](phase, beat)
                : DANCE_MOVES[Math.floor(beat / 8) % DANCE_MOVES.length](phase, beat));
        bob = moves.bob || 0;
        turn = moves.turn || 0;
      }
      const hug = key === 'lie' && HUGS[activity];
      if (hug) turn = HUG_ROLL; // rolled onto the side
      m.rotation.y += (turn - m.rotation.y) * Math.min(1, dt * 12);
      if (dEm?.spin != null) m.rotation.y = Math.atan2(Math.sin(turn + dEm.spin), Math.cos(turn + dEm.spin)); // (wrapped, so the turn doesn't unwind after)
      tripT = activity === 'trip' && !sit && !riding ? Math.max(0, tripT) + dt : -1;
      const tumble = tripT >= 0 ? TRIP_FALL(tripT) : 0; // (pitched forward as you go down, then back upright, sitting)
      m.rotation.x += ((key === 'lie' ? -Math.PI / 2 : swimming ? SWIM_POSE.tilt * swimPr : tumble || studio?.pitch || (key === 'sit' && activity === 'recline' ? RECLINE.lean : 0)) - m.rotation.x) * Math.min(1, dt * (tumble ? 25 : 12));
      let pull = 0;
      if (hanging) {
        pullT += dt;
        pull = 0.5 - 0.5 * Math.cos((pullT / 1.6) * Math.PI * 2); // 0 hanging .. 1 chin over the bar
        m.position.y = PULLUP.hang; // corrected below, once the arms are posed
      } else if (dancing || folk || snowy || listening || dEm) m.position.y = bob;
      else m.position.y += ((off?.y || 0) - m.position.y) * k;
      m.position.z += ((off?.z || 0) - m.position.z) * k;
      // The clips don't key every bone: start the stroke bones from rest so
      // the offsets below don't pile up frame after frame.
      for (const [b, q] of lRest) b.quaternion.copy(q);
      mixer.update(dt);
      // A skirt on a seat (or a bike) lies on the lap (its 'sit' morph, core/skirt-mesh.js).
      if (skirtMesh?.morphTargetInfluences) {
        const inf = skirtMesh.morphTargetInfluences;
        inf[0] += ((key === 'sit' || key === 'ride' ? 1 : 0) - inf[0]) * Math.min(1, dt * 8);
      }
      if (skirtStride < 1 && (key === 'walk' || key === 'run')) {
        const still = idleLegPose();
        for (const name of SKIRT_LEGS) {
          const bone = lBones[name], q = still?.get(name);
          if (bone && q) bone.quaternion.slerp(q, 1 - skirtStride);
        }
      }
      // On a chair: thighs forward along the seat, shins down (the clip
      // leaves the legs hanging straight).
      if (key === 'sit' && !riding) {
        const S = globalThis.__sitPose || PACK.sitPose; // debug: tune live
        for (const [name, r] of Object.entries(S || {})) {
          const bone = lBones[name];
          if (bone) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
      }
      // riding: true on a bike, 'car' driving, 'seat' a car passenger (the
      // plain sitting clip).
      if (seated && riding !== 'seat') {
        const tune = globalThis.__ridePose; // debug: tweak the pose live
        for (const [bone, r] of riding === 'car' ? carPose : ridePose) {
          const [x, y, z] = tune?.[bone.name] || r;
          bone.rotation.set(bone.rotation.x + x, bone.rotation.y + y, bone.rotation.z + z);
        }
      }
      if (stroke) {
        for (const [name, r] of Object.entries(stroke)) {
          const bone = lBones[name];
          if (bone && Array.isArray(r)) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
      }
      if (swimming) { // front crawl while moving, treading water when still
        const S = globalThis.__swim || SWIM_POSE; // debug: tune live
        swimT += dt * (swimPr > 0.5 ? S.rate * (0.6 + 0.5 * speed01) : 2.2);
        const add = (b, x, y, z) => { if (b) b.rotation.set(b.rotation.x + x, b.rotation.y + y, b.rotation.z + z); };
        const crawl = swimPr, tread = 1 - swimPr;
        for (const [side, ph] of [['L', 0], ['R', Math.PI]]) {
          const a = ((swimT + ph) % (Math.PI * 2)); // one turn per stroke
          add(dBones['arm' + side], -a * crawl + tread * (-0.5 + 0.35 * Math.sin(swimT + ph)), 0, tread * (side === 'L' ? 0.5 : -0.5));
          add(dBones['fore' + side], tread * -0.6, 0, 0);
          add(lBones['upperleg' + side.toLowerCase()], Math.sin(swimT * 2 + ph) * (0.35 * crawl + 0.2 * tread), 0, 0);
        }
        add(dBones.head, -S.head * crawl, 0, 0);
      }
      if (activity === 'dive' && key === 'idle') { // arms straight up over the head
        for (const n of ['armL', 'armR']) { const b = dBones[n]; if (b) b.rotation.set(b.rotation.x - 2.95, b.rotation.y, b.rotation.z); }
      }
      if (hanging) { // arms up to the bar, elbows bending as you pull
        const bend = -1.5 * pull;
        for (const [name, r] of [['armL', [-2.95 - bend * 0.35, 0, 0]], ['armR', [-2.95 - bend * 0.35, 0, 0]], ['foreL', [bend, 0, 0]], ['foreR', [bend, 0, 0]]]) {
          const bone = dBones[name];
          if (bone) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
        if (handL && handR && m.parent) { // lift the body until the hands reach the bar
          m.updateMatrixWorld(true);
          const y = (m.parent.worldToLocal(handL.getWorldPosition(_hv)).y + m.parent.worldToLocal(handR.getWorldPosition(_hv)).y) / 2;
          m.position.y += PULLUP.bar - y;
        }
      }
      if (snipping) { // right hand up by the client's head, snip snip
        pullT += dt;
        const a = dBones.armR, f = dBones.foreR, sn = Math.sin(pullT * 14);
        if (a) a.rotation.set(a.rotation.x - 1.3, a.rotation.y, a.rotation.z + 0.3 * Math.sin(pullT * 1.7));
        if (f) f.rotation.set(f.rotation.x, f.rotation.y, f.rotation.z + 1.2 + 0.25 * sn);
        if (scissors) scissors.children.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (0.08 + 0.2 * Math.abs(sn)); });
      }
      if (curling) { // one arm curls up while the other lowers
        pullT += dt;
        const ph = Math.sin((pullT / 1.4) * Math.PI * 2);
        const C = globalThis.__curl || CURL; // debug: tune live
        for (const [side, c] of [['L', Math.max(0, ph)], ['R', Math.max(0, -ph)]]) {
          const f = dBones['fore' + side], r = C['fore' + side], amt = 0.15 + 0.85 * c;
          if (f) f.rotation.set(f.rotation.x + r[0] * amt, f.rotation.y + r[1] * amt, f.rotation.z + r[2] * amt);
        }
      }
      if (umbrellaUp && !moves) { // the umbrella: the hand in front of the chest on the handle
        const U = globalThis.__umb || UMB_ARM; // debug: tune live
        const a = dBones.armL, f = dBones.foreL;
        for (const [b, r] of [[a, U.arm], [f, U.fore]]) {
          if (!b) continue;
          if (lRest.has(b)) b.quaternion.copy(lRest.get(b)); // from rest: steady while walking
          b.rotation.set(b.rotation.x + r[0], b.rotation.y + r[1], b.rotation.z + r[2]);
        }
      }
      if (hug) { // arms round the pillow, the top leg over it
        for (const [name, r] of Object.entries(globalThis.__hugPose || HUG_POSE)) { // (debug: tune live)
          const bone = dBones[name] || lBones[name];
          if (bone) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
        if (hugPillow?.userData.hug !== activity) { // made the first time (and again for the other colour)
          hugPillow?.removeFromParent();
          hugPillow = new THREE.Group();
          hugPillow.userData.hug = activity;
          const p = pillowMesh(HUGS[activity].id);
          p.rotation.z = Math.PI / 2; // its length along the body
          p.position.set(PILLOW_R, 0, 0); // (its middle on the line; the mesh rests on y = 0)
          hugPillow.add(p);
          hugPillow.scale.setScalar(1 / PACK.scale);
          const at = globalThis.__hugAt || HUG_AT;
          hugPillow.position.set(0, at.y, at.z);
          m.add(hugPillow);
        }
      }
      if (hugPillow) hugPillow.visible = !!hug;
      if (key === 'sit' && activity === 'recline' && !riding) moves = globalThis.__recline || RECLINE; // (debug: tune live)
      if (extMoves) moves = extMoves() || moves; // basketball shots and other scripted moves
      if (moves) {
        for (const [name, bone] of Object.entries(dBones)) {
          const r = moves[name];
          if (bone && r) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
        for (const [name, bone] of [['legL', lBones.upperlegl], ['legR', lBones.upperlegr], ['kneeL', lBones.lowerlegl], ['kneeR', lBones.lowerlegr]]) {
          const r = moves[name];
          if (bone && r) bone.rotation.set(bone.rotation.x + r[0], bone.rotation.y + r[1], bone.rotation.z + r[2]);
        }
      }
      if (heldPose) { // carrying a level reward: the arms set from rest, so they stay steady over the walk and run clips
        const p = heldPose(speed01);
        if (p && !moves && !riding && !emote && !hug && (key === 'idle' || key === 'walk' || key === 'run')) for (const side of ['R', 'L']) if (p[side] && !(side === 'L' && umbrellaUp)) carryArm(side, p[side]);
      }
      if (barbell?.visible && handL && handR) { // the bar runs from hand to hand
        m.updateMatrixWorld(true);
        const a = m.parent.worldToLocal(handL.getWorldPosition(_hv)), b = m.parent.worldToLocal(handR.getWorldPosition(_hv2));
        barbell.position.addVectors(a, b).multiplyScalar(0.5);
        barbell.quaternion.setFromUnitVectors(_up, _hv3.subVectors(b, a).normalize());
      }
      if (windK > 0.01) blow(dt);
      if (headBone) headBone.scale.setScalar(HEAD_SCALE); // after the clip's pose
    },
  };
}
