// Things a character can hold in the right hand (others see them too).
// Sizes are in metres; the caller scales them to the hand they sit in.
import { drawFish } from './bungeo-truck.js';
import { SHAPES, SHAPE_IDS } from './dalgona-shapes.js';
import { TOY_LOOKS } from './level-rewards.js';
import * as THREE from 'three';
import { rodSkin } from './rod-skins.js';
import { frisbeeColor } from './frisbee.js';
import { shadeHex } from './lipstick.js';
import { baitById } from './bait.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
// A lit-from-within look for the fancy rod skins (gold shines, aurora glows).
const glowMat = (c, k) => (mats[c + k] ||= new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: k }));

// 'rod:gold' → 'rod' (any skin is still a rod).
export const heldBase = (kind) => (typeof kind === 'string' ? kind.split(':')[0] : null);

export const HELD_KINDS = ['coffee', 'rod', 'book', 'food', 'glass', 'gift', 'perfume', 'spear', 'duckmold', 'balloon', 'lipstick', 'bait', 'blush', 'camera'];
// Bag goods that are held as themselves, not in a shopping bag: the held
// kind is 'gift:<g>' (older clients still see 'gift', a shopping bag).
export const GIFT_LOOKS = ['frisbee', 'mat', 'ramyeon', 'egg', 'kimchi', 'japchae', 'kimbap', 'tteok', 'bibimbap', 'fan', 'pinwheel', 'haechi'];
// (a frisbee also carries its colour: 'gift:frisbee.2')
// (an upgraded dish carries its level from +5, when it looks bigger: 'gift:kimbap.12')
export const giftKind = (e) => (!GIFT_LOOKS.includes(e?.g) ? 'gift' : e.g === 'frisbee' ? `gift:frisbee.${(e.q | 0) % 3}` : (e.lv | 0) >= 5 ? `gift:${e.g}.${Math.min(30, e.lv | 0)}` : 'gift:' + e.g);
// How much bigger an upgraded dish is in the hand, every 5 levels (as core/dish-tier.js TIERS).
const TIER_SCALE = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.7];
export const COFFEE_SIPS = 5; // taps to finish a cup

// Modu Land's food truck snacks (park-food.js): an ice cream cone, a
// churro, a hot dog, in metres at hand size (the trucks scale them up).
// And the bungeoppang truck's (core/bungeo-truck.js): a white paper bag
// with a fish drawn on it, a pastry's head showing at the top.
export const SNACKS = ['icecream', 'churro', 'hotdog', 'bungeoppang', ...SHAPE_IDS.map((id) => 'dalgona-' + id)];
let bagMat = null;
function fishBagMat() {
  if (bagMat) return bagMat;
  const c = document.createElement('canvas');
  c.width = 96; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 96, 128);
  g.fillStyle = '#e6e2d8'; g.fillRect(0, 0, 96, 9); // the folded top
  g.strokeStyle = '#d9d4c8'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 93, 125);
  drawFish(g, 44, 72, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return (bagMat = new THREE.MeshLambertMaterial({ map: tex }));
}
export function snackModel(id) {
  const g = new THREE.Group();
  const part = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  if (id === 'icecream') {
    part(new THREE.ConeGeometry(0.04, 0.12, 10).rotateX(Math.PI), '#c98b4f', 0, 0.06, 0);
    part(new THREE.SphereGeometry(0.045, 10, 8), '#fffaf3', 0, 0.13, 0);
    part(new THREE.SphereGeometry(0.035, 10, 8), '#ff8fb8', 0, 0.18, 0);
  } else if (id === 'bungeoppang') {
    part(new THREE.BoxGeometry(0.13, 0.17, 0.055), '#f4f1ea', 0, 0.085, 0); // the bag
    for (const s of [-1, 1]) { // the fish picture, front and back
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.17), fishBagMat());
      p.position.set(0, 0.085, s * 0.0282);
      if (s < 0) p.rotation.y = Math.PI;
      g.add(p);
    }
    const head = part(new THREE.SphereGeometry(1, 10, 6), '#d9963a', 0.005, 0.175, 0); // one peeking out
    head.scale.set(0.045, 0.05, 0.02);
  } else if (id.startsWith('dalgona-')) { // the shape you scratched out whole, on a stick
    const s = new THREE.Shape(SHAPES[id.slice(8)]().map(([x, y]) => new THREE.Vector2(x * 0.00125, -y * 0.00125)));
    part(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.006), '#f39a14', 0, 0.17, 0);
    part(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), '#e8cf9c', 0, 0.045, 0);
  } else if (id === 'churro') {
    const c = part(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), '#c98b4f', 0, 0.12, 0);
    c.rotation.z = 0.12;
    part(new THREE.CylinderGeometry(0.03, 0.026, 0.07, 10), '#fffaf3', 0, 0.035, 0); // paper sleeve
  } else {
    part(new THREE.CapsuleGeometry(0.03, 0.14, 4, 10).rotateZ(Math.PI / 2), '#ffd36e', 0, 0.03, 0); // the bun
    part(new THREE.CapsuleGeometry(0.018, 0.17, 4, 8).rotateZ(Math.PI / 2), '#ff5a5f', 0, 0.055, 0); // the sausage
    part(new THREE.BoxGeometry(0.15, 0.006, 0.012), '#ffe27a', 0, 0.075, 0); // mustard
  }
  return g;
}

// Balloon art from Modu Land's clown (game/balloon-clown.js): a sword in
// the hand, a dog floating on a string beside the head, a crown worn on the
// head ('balloon:crown'). Twisted glossy sausages of latex, in metres (the
// crown in the head's own units). In the hand at the side, the arm and the
// shoulder hid them from the camera behind; so the sword leans out away
// from the body, and the dog flies up where its shape shows.
export const BALLOONS = ['sword', 'dog', 'crown'];
export const SWORD_LEAN = 0.45; // radians out from upright
const FLOAT_SCALE = 1.8; // the dog as big as it was in the hand (hands scale held things 1.8x)
const glossy = (c) => (mats['b' + c] ||= new THREE.MeshPhongMaterial({ color: c, shininess: 90, specular: 0x666666 }));
function sausage(g, c, len, r, x, y, z, rx = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), glossy(c));
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  g.add(m);
  return m;
}
function balloonLook(g, sub) {
  if (sub === 'sword') {
    // Leaning out from the right hand (held things stay upright in the
    // body's frame, so +x is the character's left: lean towards -x).
    const s = new THREE.Group();
    s.rotation.z = SWORD_LEAN;
    sausage(s, '#8fd0ff', 0.42, 0.018, 0, 0.3, 0); // the blade
    sausage(s, '#ffe27a', 0.1, 0.02, 0, 0.06, 0, 0, Math.PI / 2); // the guard
    sausage(s, '#ffe27a', 0.05, 0.02, 0, 0.02, 0); // the grip
    g.add(s);
  } else if (sub === 'dog') {
    // Floats on a string (core/character.js ties it to the hand): the
    // group's origin is the knot, the dog above it, side on to the camera
    // behind (nose to the character's right).
    const c = '#ff8fb8';
    const d = new THREE.Group();
    d.scale.setScalar(FLOAT_SCALE);
    d.rotation.y = -Math.PI / 2;
    d.position.y = -0.05 * FLOAT_SCALE; // the legs' feet at the knot
    sausage(d, c, 0.08, 0.026, 0, 0.12, 0, Math.PI / 2); // body
    for (const z of [-0.05, 0.05]) for (const x of [-0.025, 0.025]) sausage(d, c, 0.04, 0.02, x, 0.08, z); // legs
    sausage(d, c, 0.03, 0.026, 0, 0.18, 0.07); // neck
    sausage(d, c, 0.03, 0.024, 0, 0.21, 0.1, Math.PI / 2); // snout
    for (const x of [-0.03, 0.03]) sausage(d, c, 0.035, 0.018, x, 0.24, 0.07, 0, x * 8); // ears
    sausage(d, c, 0.035, 0.016, 0, 0.17, -0.08, -0.6); // tail
    g.add(d);
    g.userData.floats = true;
  } else {
    // The crown: a band round the head and five upright loops, a ball on each.
    const cols = ['#ff5f9e', '#ffe27a', '#8fe3c7', '#c9a8ff', '#8fd0ff'];
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 8, 24), glossy('#ffd23a'));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.22;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 14), glossy(cols[i]));
      loop.position.set(Math.sin(a) * 0.3, 0.32, Math.cos(a) * 0.3);
      loop.rotation.y = a;
      g.add(loop);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glossy(cols[(i + 2) % 5]));
      ball.position.set(Math.sin(a) * 0.3, 0.44, Math.cos(a) * 0.3);
      g.add(ball);
    }
    g.userData.onHead = true;
  }
  return g;
}

// Tools a place that loads later lends for a moment (the farm's hoe and
// watering can, game/farm.js): kind → build(group). Not sent to others.
const lent = {};
export const lendHeld = (kind, build) => { lent[kind] = build; };

// A META COFFEE takeaway cup: white cup, black sleeve, black lid.
export function makeHeld(kind) {
  const g = new THREE.Group();
  g.name = 'held:' + kind;
  if (lent[kind]) { lent[kind](g); return g; }
  const sub = String(kind).split(':')[1];
  const skin = rodSkin(sub);
  kind = heldBase(kind);
  if (kind === 'gift' && GIFT_LOOKS.includes(String(sub).split('.')[0])) return giftLook(g, sub);
  if (kind === 'food' && SNACKS.includes(sub)) { const m = snackModel(sub); m.name = g.name; return m; }
  if (kind === 'balloon') return balloonLook(g, sub);
  if (kind === 'coffee') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.12, 14), mat('#fbfaf6'));
    cup.position.y = 0.06;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.037, 0.05, 14), mat('#1d1d22'));
    sleeve.position.y = 0.055;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 14), mat('#1d1d22'));
    lid.position.y = 0.126;
    const sip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.02), mat('#fbfaf6'));
    sip.position.set(0, 0.136, 0.025);
    g.add(cup, sleeve, lid, sip);
  } else if (kind === 'glass') {
    // A drink from the bar or a club: a tall glass with a straw and a lemon.
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.13, 14), new THREE.MeshLambertMaterial({ color: '#dff1f8', transparent: true, opacity: 0.55 }));
    glass.position.y = 0.065;
    const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.031, 0.09, 14), mat('#ff8a5c'));
    drink.position.y = 0.05;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), mat('#ff4f9a'));
    straw.position.set(0.015, 0.11, 0);
    straw.rotation.z = -0.25;
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 12), mat('#ffe066'));
    lemon.position.set(-0.03, 0.125, 0);
    lemon.rotation.z = Math.PI / 2;
    g.add(glass, drink, straw, lemon);
  } else if (kind === 'duckmold') {
    // A snow duck maker (눈오리 집게): two yellow plastic arms on a hinge,
    // a duck-shaped cup at the end of each; squeeze snow between them.
    const y = mat('#ffcf3a'), o = mat('#ff9a2e');
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.2, 0.02), y);
      arm.position.set(sx * 0.018, 0.1, 0);
      arm.rotation.z = -sx * 0.06;
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI), y); // half a duck's body
      cup.scale.set(1, 0.8, 1.25);
      cup.rotation.y = sx * Math.PI / 2;
      cup.position.set(sx * 0.03, 0.23, 0.01);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 6, 0, Math.PI), y);
      head.rotation.y = sx * Math.PI / 2;
      head.position.set(sx * 0.03, 0.27, 0.045);
      g.add(arm, cup, head);
    }
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8).rotateZ(Math.PI / 2), o);
    hinge.position.y = 0.01;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 6).rotateX(Math.PI / 2), o);
    beak.position.set(0, 0.268, 0.085);
    g.add(hinge, beak);
  } else if (kind === 'baton') {
    // A conductor's baton (core/stage-show.js).
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.34, 6), mat('#fbfaf6'));
    stick.position.y = 0.2;
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat('#b98a55'));
    grip.position.y = 0.03; grip.scale.set(1, 1.6, 1);
    g.add(stick, grip);
  } else if (kind === 'spear') {
    // A gate guard's spear (창) with a red tassel, held upright.
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 8), mat('#6b4426'));
    shaft.position.y = 0.3;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 6), mat('#d7dde2'));
    blade.position.y = 0.82;
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat('#d23a3a'));
    tassel.position.y = 0.76; tassel.scale.set(1, 1.6, 1);
    g.add(shaft, blade, tassel);
  } else if (kind === 'bat') {
    // A baseball bat (the batters at Modu Ballpark), held upright.
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.013, 0.62, 10), mat('#c99a5b'));
    bat.position.y = 0.3;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 10), mat('#3b2418'));
    knob.position.y = -0.01;
    g.add(bat, knob);
  } else if (kind === 'rod') {
    const k = skin.glow ? 0.6 : skin.shine ? 0.25 : 0;
    const sm = (c) => (k ? glowMat(c, k) : mat(c));
    // A fishing rod tilted forward over the water, with a reel and a line.
    // The pole is three jointed pieces so it can bend (fishing-rig.js casts
    // it, bends it on a bite and spins the reel); userData.rod has the parts.
    const rod = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 8), mat(skin.grip));
    grip.position.y = -0.05;
    const reel = new THREE.Group(); // spins about its axle (x)
    reel.position.set(0.04, 0.08, 0);
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 12), sm(skin.reel));
    spool.rotation.z = Math.PI / 2;
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.045), mat('#2b2230'));
    knob.position.set(0.016, 0, 0.022);
    reel.add(spool, knob);
    rod.add(grip, reel);
    const segs = [];
    let joint = rod;
    for (let i = 0; i < 3; i++) {
      const j = new THREE.Group();
      j.position.y = i ? 0.5 : -0.15;
      const r0 = 0.014 - i * 0.0027, r1 = 0.014 - (i + 1) * 0.0027;
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.5, 8), sm(i === 2 ? skin.tip : skin.pole));
      piece.position.y = 0.25;
      j.add(piece);
      joint.add(j);
      segs.push(j);
      joint = j;
    }
    const tip = new THREE.Object3D();
    tip.position.y = 0.5;
    joint.add(tip);
    rod.rotation.x = 0.95; // lean forward, over the water
    // The line hangs straight down from the tip (1.35 m up the tilted pole).
    const tipY = 1.35 * Math.cos(0.95), tipZ = 1.35 * Math.sin(0.95);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 4), mat(skin.line));
    line.position.set(0, tipY - 0.5, tipZ);
    const wrap = new THREE.Group();
    wrap.scale.setScalar(0.55); // the hand scales held things up 1.8x
    // The end of the line: a dark sinker, or with a bait on the hook
    // ('rod:<skin>:<bait>') a glowing lure in the bait's colour, so you and
    // everyone around see it's on (Yozi 2026-11-17).
    const bait = baitById(String(g.name).split(':')[3]);
    const lure = new THREE.Mesh(new THREE.SphereGeometry(bait ? 0.035 : 0.018, 10, 8), bait ? glowMat(bait.color, 0.7) : mat('#4a4a52'));
    lure.position.y = -0.5;
    if (bait) lure.scale.y = 1.5;
    line.add(lure);
    wrap.add(rod, line);
    g.add(wrap);
    g.userData.rod = { pivot: rod, segs, tip, reel, line, bait: bait?.color || null };
  } else if (kind === 'book') {
    // A hardback held upright: cover, pages and a spine band.
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.12), mat('#3f6e8c'));
    cover.position.y = 0.08;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.112), mat('#fbf7ec'));
    pages.position.set(0, 0.08, 0.006);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.122), mat('#d4a73a'));
    band.position.y = 0.12;
    g.add(cover, pages, band);
  } else if (kind === 'food') {
    // A takeout box: kraft paper box with a lid flap and a little sticker.
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.09), mat('#c99a63'));
    box.position.y = 0.035;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.012, 0.095), mat('#b5854f'));
    lid.position.y = 0.076;
    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.003, 0.04), mat('#e8473b'));
    sticker.position.y = 0.083;
    g.add(box, lid, sticker);
  } else if (kind === 'lipstick') {
    // A lipstick ('lipstick:<shade>'): a black case, a gold collar and the
    // bullet in its colour, slanted at the tip.
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), mat('#1d1d22'));
    tube.position.y = 0.03;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 12), mat('#d4a73a'));
    collar.position.y = 0.067;
    const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0105, 0.026, 12), mat(shadeHex(sub)));
    bullet.position.y = 0.087;
    bullet.rotation.z = 0.12;
    g.add(tube, collar, bullet);
  } else if (kind === 'blush') {
    // A blush compact ('blush:<shade>'): a round case with the lid open,
    // the colour in the pan.
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), mat('#f3e6ee'));
    base.position.y = 0.006;
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 16), mat(shadeHex(sub, 'blush')));
    pan.position.y = 0.014;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 16), mat('#d4a73a'));
    lid.position.set(0, 0.04, -0.035);
    lid.rotation.x = -1.3;
    g.add(base, pan, lid);
  } else if (kind === 'camera') { // core/camera.js: 'camera:disp' | 'camera:insta' | 'camera:pro'
    const box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); g.add(m); return m; };
    const lens = (r, len, y, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14).rotateX(Math.PI / 2), mat(c)); m.position.set(0, y, 0.03 + len / 2); g.add(m); };
    if (sub === 'pro') { // a black film camera with a long lens
      box(0.15, 0.09, 0.06, 0, 0.075, 0, '#1d1d22');
      box(0.06, 0.03, 0.05, 0, 0.135, 0, '#2a2a31'); // the prism
      box(0.15, 0.012, 0.062, 0, 0.115, 0, '#b9bcc4'); // a silver top plate
      lens(0.036, 0.07, 0.07, '#111114');
      lens(0.03, 0.006, 0.07, '#4a6a8a');
      box(0.02, 0.012, 0.02, 0.055, 0.127, 0, '#e5484d'); // the shutter button
    } else if (sub === 'insta') { // a chunky pastel instant camera
      box(0.13, 0.12, 0.07, 0, 0.09, 0, '#f6d6de');
      box(0.1, 0.012, 0.005, 0, 0.04, 0.036, '#fbf8f1'); // where the photo comes out
      lens(0.034, 0.03, 0.1, '#fbf8f1');
      lens(0.024, 0.034, 0.1, '#33363c');
      box(0.025, 0.02, 0.01, 0.04, 0.135, 0.036, '#dfe9f2'); // the flash
    } else { // a disposable: a yellow card box
      box(0.12, 0.07, 0.04, 0, 0.065, 0, '#f2c230');
      box(0.12, 0.022, 0.041, 0, 0.065, 0, '#2a2a31');
      lens(0.018, 0.012, 0.065, '#1d1d22');
      box(0.025, 0.014, 0.006, 0.035, 0.088, 0.021, '#dfe9f2');
    }
  } else if (kind === 'bait') {
    // A bait tin ('bait:<bait id>'): a round can with a lid in the bait's colour.
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 14), mat('#d8dde2'));
    can.position.y = 0.02;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.0355, 0.018, 14), mat(baitById(sub)?.color || '#c98b4f'));
    band.position.y = 0.02;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.008, 14), mat(baitById(sub)?.color || '#c98b4f'));
    lid.position.y = 0.044;
    g.add(can, band, lid);
  } else if (kind === 'perfume') {
    // A perfume bottle: square glass, pink juice, a gold collar and a cap.
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.035), new THREE.MeshLambertMaterial({ color: '#f4eef8', transparent: true, opacity: 0.6 }));
    glass.position.y = 0.035;
    const juice = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.026), mat('#ff9ccf'));
    juice.position.y = 0.028;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10), mat('#d4a73a'));
    collar.position.y = 0.076;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), mat('#2b2230'));
    cap.position.y = 0.097;
    g.add(glass, juice, collar, cap);
  } else if (kind === 'gift') {
    // A paper shopping bag with rope handles (something bought in a shop).
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.12), mat('#fff6ee'));
    bag.position.y = -0.04;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.03, 0.122), mat('#ff8fa3'));
    band.position.y = -0.01;
    g.add(bag, band);
    for (const z of [-0.03, 0.03]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 4, 10, Math.PI), mat('#c98a5a'));
      h.rotation.y = Math.PI / 2;
      h.position.set(0, 0.025, z);
      g.add(h);
    }
  }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// Many small parts as one mesh per colour (a dish's pieces), cached by kind.
const dishGeos = {};
function dishParts(g, key, build) {
  const byColor = (dishGeos[key] ||= (() => {
    const out = {};
    for (const [geo, color] of build()) (out[color] ||= []).push(geo);
    for (const c in out) out[c] = mergeGeometries(out[c]);
    return out;
  })());
  for (const [c, geo] of Object.entries(byColor)) g.add(new THREE.Mesh(geo, mat(c)));
}
// Kimbap: two rows of slices lying face up, each showing its rings:
// black seaweed, white rice, and a middle of yellow pickled radish, orange
// carrot, green spinach and pink ham.
function kimbapParts() {
  const out = [];
  const fill = [['#ffd23a', 0.0075, 0], ['#ff8a3d', -0.0065, 0.0045], ['#4caf50', -0.001, -0.0075], ['#f28fa6', 0.002, 0.0075]];
  const slot = [];
  for (let k = 0; k < 4; k++) slot.push([-0.051 + k * 0.034, -0.018]);
  for (let k = 0; k < 3; k++) slot.push([-0.034 + k * 0.034, 0.02]);
  slot.forEach(([x, z], k) => {
    const y = 0.0085 + (k % 2) * 0.001;
    out.push([new THREE.CylinderGeometry(0.0175, 0.0175, 0.017, 18).translate(x, y, z), '#1d2b1f']);
    out.push([new THREE.CylinderGeometry(0.015, 0.015, 0.0172, 18).translate(x, y + 0.0001, z), '#fbfaf3']);
    for (const [c, dx, dz] of fill) out.push([new THREE.CylinderGeometry(0.0048, 0.0048, 0.0174, 7).translate(x + dx, y + 0.0002, z + dz), c]);
  });
  return out;
}
// Kimchi: one piece of napa cabbage kimchi lying cut side up: the leaves
// nested like a cabbage's cross-section (closed rounded layers, the leafy
// top edge a little ruffled), pale gold at the heart turning deep red at
// the edges (vertex colours), with chilli flakes. Built once and shared.
let kimchiGeo = null;
function kimchiGeometry() {
  if (kimchiGeo) return kimchiGeo;
  const HEART = new THREE.Color('#ffcf66'), MID = new THREE.Color('#f04a1f'), EDGE = new THREE.Color('#b30d09');
  // A cabbage leaf's outline: narrow stem end at the bottom, wide rounded
  // leafy end at the top, ruffled along the top.
  const leaf = (w, h, ruffle) => {
    const s = new THREE.Shape(), N = 40;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const up = Math.sin(t); // -1 bottom … 1 top
      const x = Math.cos(t) * w * (0.62 + 0.38 * (up + 1) / 2);
      let y = h / 2 + up * h / 2;
      if (up > 0.2) y += Math.sin(t * 9) * ruffle * up;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    return s;
  };
  const parts = [];
  const L = 6, H = 0.085, W = 0.038;
  for (let k = 0; k < L; k++) {
    const f = k / (L - 1); // 0 outer leaf … 1 heart
    const w = W * (1 - f * 0.72), h = H * (1 - f * 0.55);
    const depth = 0.01 + k * 0.0026;
    const geo = new THREE.ExtrudeGeometry(leaf(w, h, 0.0045 * (1 - f * 0.6)), { depth, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0014, bevelSegments: 2 });
    geo.translate(0, f * 0.006, -depth / 2); // (inner leaves sit a little higher up the stem)
    const pos = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / H;
      const red = Math.min(1, Math.max(0, y * 1.15 - 0.15 + (1 - f) * 0.5));
      if (red < 0.5) c.copy(HEART).lerp(MID, red * 2); else c.copy(MID).lerp(EDGE, (red - 0.5) * 2);
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.deleteAttribute('uv');
    parts.push(geo);
  }
  for (let n = 0; n < 20; n++) { // chilli flakes on the cut face
    const k = n % L, f = k / (L - 1), depth = 0.01 + k * 0.0026;
    const a = n * 2.39, rw = W * (1 - f * 0.72) * 0.75, rh = H * (1 - f * 0.55);
    const fl = new THREE.BoxGeometry(0.0034, 0.0034, 0.0012).toNonIndexed().rotateZ(n);
    fl.translate(Math.cos(a) * rw * 0.85, rh * (0.45 + Math.sin(a) * 0.3) + f * 0.006, depth / 2 + 0.0025);
    fl.deleteAttribute('uv');
    fl.setAttribute('color', new THREE.Float32BufferAttribute(Array(fl.attributes.position.count).fill([0.5, 0.02, 0.02]).flat(), 3));
    parts.push(fl);
  }
  kimchiGeo = mergeGeometries(parts).scale(1.4, 1.4, 1.4).rotateX(-1.48).rotateY(0.4); // (1.4: as big on a plate as the other dishes)
  kimchiGeo.computeBoundingBox();
  const bb = kimchiGeo.boundingBox;
  kimchiGeo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); // (centred, resting on the plate)
  kimchiGeo.computeVertexNormals();
  return kimchiGeo;
}
let kimchiMat = null;
function kimchiLook(g) {
  kimchiMat ||= new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(kimchiGeometry(), kimchiMat));
}
// Japchae: a glossy tangle of glass noodles with carrot, spinach, beef,
// egg strips and onion through it, and sesame on top.
function japchaeParts() {
  const out = [];
  out.push([new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.5, 1), '#6a4528']); // the noodle mound
  for (let k = 0; k < 26; k++) { // loose noodles curling over it
    const a = k * 2.39, r = 0.012 + (k % 5) * 0.007;
    const arc = new THREE.TorusGeometry(0.01 + (k % 3) * 0.004, 0.0012, 4, 12, Math.PI * 1.1).rotateX(Math.PI / 2 - 0.25 + (k % 4) * 0.12).rotateY(a);
    out.push([arc.translate(Math.cos(a) * r, 0.014 + (k % 3) * 0.003, Math.sin(a) * r), k % 2 ? '#6e4a2c' : '#7d5634']);
  }
  let seed = 0;
  const strip = (c, n, len, w, y0) => {
    for (let k = 0; k < n; k++) {
      const a = (seed += 2.39), r = 0.012 + (seed * 7 % 4) * 0.008;
      out.push([new THREE.BoxGeometry(len, w, w).rotateY(a * 1.7).rotateZ(0.2).translate(Math.cos(a) * r, y0 + (k % 3) * 0.003, Math.sin(a) * r), c]);
    }
  };
  strip('#ff8a3d', 5, 0.02, 0.003, 0.018); // carrot
  strip('#3f9a46', 5, 0.02, 0.004, 0.018); // spinach
  strip('#3d2416', 4, 0.018, 0.005, 0.017); // beef
  strip('#ffd23a', 4, 0.02, 0.003, 0.019); // egg
  strip('#f4ead0', 3, 0.018, 0.004, 0.017); // onion
  for (let k = 0; k < 12; k++) { const a = k * 2.39, r = 0.004 + (k % 5) * 0.007; out.push([new THREE.SphereGeometry(0.0018, 4, 3).translate(Math.cos(a) * r, 0.028, Math.sin(a) * r), '#fff6dc']); }
  return out;
}
// Songpyeon: little half-moon rice cakes (white, green mugwort, pink) on a
// bed of pine needles.
function songpyeonParts() {
  const out = [];
  for (let k = 0; k < 14; k++) { // pine needles
    const a = k * 0.45;
    out.push([new THREE.CylinderGeometry(0.0011, 0.0011, 0.055, 3).rotateZ(Math.PI / 2).rotateY(a).translate(0, 0.002, 0), k % 2 ? '#3f7a3a' : '#4f8f45']);
  }
  const cakes = [[-0.02, -0.012, 0.3, '#f8f4ea'], [0.003, -0.017, -0.2, '#9cc47a'], [0.024, -0.009, 0.5, '#f4bccb'], [-0.012, 0.012, -0.4, '#9cc47a'], [0.012, 0.014, 0.1, '#f8f4ea'], [0, 0, 0.9, '#f4bccb']];
  cakes.forEach(([x, z, a, c], k) => {
    const y = k === 5 ? 0.018 : 0.0085;
    const cake = new THREE.SphereGeometry(0.012, 12, 8).scale(1.5, 0.75, 0.85);
    const pos = cake.attributes.position; // (flatten one long side: a half moon)
    for (let i = 0; i < pos.count; i++) if (pos.getZ(i) < 0) pos.setZ(i, pos.getZ(i) * 0.35);
    out.push([cake.rotateY(a).translate(x, y, z), c]);
  });
  return out;
}
// Bibimbap: a brass bowl of rice with the toppings set round in wedges,
// gochujang and a fried egg in the middle.
function bibimbapParts() {
  const out = [];
  const bowl = [[0.03, 0], [0.04, 0.004], [0.058, 0.026], [0.066, 0.046], [0.068, 0.05], [0.064, 0.05], [0.055, 0.03], [0.03, 0.01]].map(([x, y]) => new THREE.Vector2(x, y));
  out.push([new THREE.LatheGeometry(bowl, 22), '#c9a227']);
  const tops = ['#3f9a46', '#ff8a3d', '#f4ead0', '#7a4a2a', '#5a3220', '#e8c45a'];
  tops.forEach((c, k) => out.push([new THREE.CylinderGeometry(0.06, 0.06, 0.008, 6, 1, false, (k / 6) * Math.PI * 2, Math.PI / 3).translate(0, 0.047, 0), c]));
  out.push([new THREE.CylinderGeometry(0.024, 0.026, 0.006, 16).translate(0, 0.053, 0), '#ffffff']); // the egg white
  out.push([new THREE.SphereGeometry(0.011, 10, 6).scale(1, 0.55, 1).translate(0.003, 0.057, 0.002), '#ffb31a']); // the yolk
  out.push([new THREE.SphereGeometry(0.009, 8, 5).scale(1, 0.6, 1).translate(-0.016, 0.058, -0.008), '#c4271d']); // gochujang
  return out;
}

const DISH_LOOKS = { kimbap: kimbapParts, japchae: japchaeParts, tteok: songpyeonParts, bibimbap: bibimbapParts };

// Bag goods as themselves in the hand (GIFT_LOOKS).
function giftLook(g, sub) {
  g.name = 'held:gift:' + sub;
  const add = (geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); g.add(m); return m; };
  const [base, variant] = sub.split('.');
  if (TOY_LOOKS[base]) TOY_LOOKS[base](g); // a level reward (core/level-rewards.js)
  else if (base === 'frisbee') { // held upright by its rim (game/frisbee.js), in its colour
    add(new THREE.CylinderGeometry(0.12, 0.11, 0.02, 20).rotateZ(Math.PI / 2), frisbeeColor({ q: +variant || 0 }), 0, 0.06);
    add(new THREE.TorusGeometry(0.105, 0.0035, 4, 24).rotateY(Math.PI / 2), '#ffffff', 0.011, 0.06); // a thin white line on the face
  } else if (sub === 'mat') { // a rolled-up picnic mat with two white straps, carried across
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12).rotateX(Math.PI / 2), '#3f7fd0', 0, 0.02);
    for (const z of [-0.09, 0.09]) add(new THREE.CylinderGeometry(0.054, 0.054, 0.025, 12).rotateX(Math.PI / 2), '#f4f8ff', 0, 0.02, z);
  } else if (sub === 'ramyeon') { // an instant-noodle pack: a red pillow bag with a yellow label
    add(new THREE.BoxGeometry(0.03, 0.12, 0.15), '#d8452f', 0, 0.02);
    add(new THREE.BoxGeometry(0.032, 0.06, 0.07), '#ffd166', 0, 0.03, 0.02);
  } else if (sub === 'egg') { // one egg
    add(new THREE.SphereGeometry(0.03, 10, 8).scale(1, 1.3, 1), '#fff6e6', 0, 0.04);
  } else if (base === 'kimchi' || DISH_LOOKS[base]) { // a cooking class's dish, as the food itself (bigger once upgraded)
    if (base === 'kimchi') kimchiLook(g); else dishParts(g, base, DISH_LOOKS[base]);
    const k = TIER_SCALE[Math.floor(Math.min(30, +variant || 0) / 5)] || 1;
    if (k !== 1) for (const m of g.children) { m.scale.multiplyScalar(k); m.position.multiplyScalar(k); }
  }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// An open umbrella held over the head (bought at the convenience store).
// Life size, in the character's own space: the hand on the handle at the
// origin, the pole straight up from it to the canopy 1 m up. The canopy and
// its tip hang on their own group (userData.top) and the pole's length is
// userData.pole.scale.y, so the character can fit the pole between the hand
// and over the head and keep the canopy nearly level.
// Styles: a plain colour, a rainbow of panels, or dots on a plain colour.
// trim: a fluffy band round the rim, pom: a ball on the tip instead of the
// spike, cane: the pole and hook striped like a candy cane, flakes: snowflakes instead of round dots (the Christmas one: red
// and green panels with a Santa hat's white; Yozi 2026-12-22 "mix in green").
export const UMBRELLA_STYLES = {
  blue: { color: '#4f7fd6' },
  rainbow: { panels: ['#e84a4a', '#f39a3c', '#f5d547', '#5cc46a', '#4fb8e0', '#4f6fd6', '#8a5cd0', '#e86ab0'] },
  dots: { color: '#1f1f24', dots: '#fbfaf6' },
  xmas: { panels: ['#e3343d', '#2e9c55'], flakes: '#fbfaf6', trim: '#fbfaf6', pom: '#fbfaf6', cane: ['#fbfaf6', '#e3343d'] },
};
const CANOPY_R = 0.62, CANOPY_H = 0.26, RIBS = 8;
const umbGeo = {};
// The canopy: an open cone, flat-shaded; a rainbow's panels by vertex colour.
function canopyGeo(st) {
  if (!st.panels) return (umbGeo.plain ||= new THREE.ConeGeometry(CANOPY_R, CANOPY_H, RIBS, 1, true));
  return (umbGeo[st.panels.join()] ||= (() => {
    const geo = new THREE.ConeGeometry(CANOPY_R, CANOPY_H, RIBS, 1, true).toNonIndexed();
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let f = 0; f < pos.count; f += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { x += pos.getX(f + k); z += pos.getZ(f + k); }
      const a = (Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2);
      c.set(st.panels[Math.floor(a / (Math.PI * 2 / RIBS)) % st.panels.length]).convertSRGBToLinear();
      for (let k = 0; k < 3; k++) c.toArray(col, (f + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  })());
}
// Candy-cane stripes: each face coloured by a band that winds round the
// stick (u: along it, v: the angle round it, 0..1).
function striped(geo, colors, along, bands) {
  geo = geo.toNonIndexed();
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), cs = colors.map((h) => new THREE.Color(h).convertSRGBToLinear());
  for (let f = 0; f < pos.count; f += 3) {
    let u = 0, v = 0;
    for (let k = 0; k < 3; k++) { const [a, b] = along(pos.getX(f + k), pos.getY(f + k), pos.getZ(f + k)); u += a / 3; v += b / 3; }
    c.copy(cs[Math.floor((u * bands + v) * 2) % 2 === 0 ? 0 : 1]);
    for (let k = 0; k < 3; k++) c.toArray(col, (f + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const round = (x, z) => (Math.atan2(x, z) / (Math.PI * 2) + 1) % 1;
const caneMat = () => (mats.cane ||= new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }));
// A six-armed snowflake, flat in its own XY plane.
function flakeGeo() {
  const arms = [0, 1, 2].map((i) => new THREE.PlaneGeometry(0.11, 0.016).rotateZ((i * Math.PI) / 3));
  return mergeGeometries(arms);
}
// Dots (or snowflakes): small marks lying on the canopy's top, three rows round it.
function dotsGeo(flakes) {
  return (umbGeo[flakes ? 'flakes' : 'dots'] ||= (() => {
    const parts = [], n = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
    const ROWS = [[0.16, 4, 0.5], [0.34, 8, 0], [0.52, 12, 0.5]]; // [radius, how many, offset]
    for (const [r, count, off] of ROWS) for (let i = 0; i < count; i++) {
      const a = ((i + off) / count) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      n.set(dx * CANOPY_H, CANOPY_R, dz * CANOPY_H).normalize();
      q.setFromUnitVectors(Z, n);
      const d = (flakes ? flakeGeo().rotateZ(a) : new THREE.CircleGeometry(0.04, 10)).applyQuaternion(q);
      d.translate(dx * r + n.x * 0.004, CANOPY_H / 2 - CANOPY_H * (r / CANOPY_R) + n.y * 0.004, dz * r + n.z * 0.004);
      parts.push(d);
    }
    return mergeGeometries(parts);
  })());
}
export function makeUmbrella(style = 'blue') {
  const st = UMBRELLA_STYLES[style] || UMBRELLA_STYLES.blue;
  const g = new THREE.Group();
  g.name = 'umbrella';
  const top = new THREE.Group();
  top.position.y = 1.0;
  const canopy = new THREE.Mesh(canopyGeo(st), new THREE.MeshLambertMaterial({ color: st.panels ? '#ffffff' : st.color, vertexColors: !!st.panels, side: THREE.DoubleSide, flatShading: true }));
  const tip = st.pom ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), mat(st.pom))
    : new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), mat('#d9dde2'));
  tip.position.y = st.pom ? CANOPY_H / 2 + 0.03 : 0.17;
  top.add(canopy, tip);
  if (st.dots || st.flakes) top.add(new THREE.Mesh(dotsGeo(!!st.flakes), mat(st.dots || st.flakes)));
  if (st.trim) {
    const rim = new THREE.Mesh((umbGeo.trim ||= new THREE.TorusGeometry(CANOPY_R, 0.035, 6, 24).rotateX(Math.PI / 2)), mat(st.trim));
    rim.position.y = -CANOPY_H / 2;
    top.add(rim);
  }
  const cane = st.cane;
  const pole = cane
    ? new THREE.Mesh((umbGeo.canePole ||= striped(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8, 40).translate(0, 0.5, 0), cane, (x, y, z) => [y, round(x, z)], 12)), caneMat())
    : new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6).translate(0, 0.5, 0), mat('#d9dde2'));
  // The handle in the fist (around the origin) with its hook curling below.
  const handle = cane
    ? new THREE.Mesh((umbGeo.caneHandle ||= striped(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 8, 6), cane, (x, y, z) => [y, round(x, z)], 12)), caneMat())
    : new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.11, 8), mat('#3b2a22'));
  handle.position.y = 0.0;
  const hook = cane
    ? new THREE.Mesh((umbGeo.caneHook ||= striped(new THREE.TorusGeometry(0.035, 0.02, 8, 16, Math.PI), cane, (x, y) => [Math.atan2(y, x) * 0.035, 0], 12)), caneMat())
    : new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.018, 6, 10, Math.PI), mat('#3b2a22'));
  hook.position.set(0.035, -0.055, 0);
  hook.rotation.z = Math.PI;
  g.add(top, pole, handle, hook);
  g.userData.top = top;
  g.userData.pole = pole;
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}
