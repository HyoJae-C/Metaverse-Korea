// Level rewards Lv 1 ~ 60 (Yozi 2026-12-27: "60까지만 설계해서 만들어줘";
// small at first, "어차피 레벨 200까지 몇 번씩 더 주니까"): what each level
// gives, and the models of the new things. The server keeps who picked what,
// once per account (supabase/165 + 167); game/level-prize.js has the window.
//   Lv 1  welcome postcard (home piece)       Lv 40 moon jar (home piece)
//   Lv 10 ㅎㅇ headband, one of three colours  Lv 50 fireworks mat (165)
//   Lv 20 Seoul fan (you fan yourself)        Lv 60 haechi plush
//   Lv 30 pinwheel, spins as you walk
// The fan, pinwheel and plush are worn from the wardrobe (look.toy) and show
// in the hand while it holds nothing else, so they never fill the bag. All
// are items of the inventory (reward: true): in no shop, never sold or given.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HIBAND_COLORS } from '../data/appearance.js';
import { bandGeometry } from './animal-wear.js';

// kind: the server's name (level_prize_kinds). choices: the c it may be
// picked with. item(c): the inventory id (the mat goes in the bag instead).
export const LEVEL_PRIZES = [
  { kind: 'lv1', at: 1, item: () => 'f-lv-postcard' },
  { kind: 'lv10', at: 10, choices: [1, 2, 3], item: (c) => 'acc-hiband-' + HIBAND_COLORS[c]?.id },
  { kind: 'lv20', at: 20, item: () => 'toy-fan' },
  { kind: 'lv30', at: 30, item: () => 'toy-pinwheel' },
  { kind: 'lv40', at: 40, item: () => 'f-lv-moonjar' },
  { kind: 'mat50', at: 50, choices: [4, 5] },
  { kind: 'lv60', at: 60, item: () => 'toy-haechi' },
];
// What I may pick now and haven't (picked: { kind: { c, op } }), lowest level first.
export const prizesDue = (lv, picked = {}) => LEVEL_PRIZES.filter((p) => lv >= p.at && !picked[p.kind]);
export const nextPrize = (lv) => LEVEL_PRIZES.find((p) => p.at > lv) || null;
// The things picked earlier, with the seconds a limited-time one has left
// (the ㅎㅇ headband, 7 days from the pick; age: seconds since, from the
// server); one whose time is up is not among them.
export const prizesKept = (picked, items) => LEVEL_PRIZES.filter((p) => p.item && picked[p.kind]).map((p) => {
  const id = p.item(picked[p.kind].c), secs = items[id]?.secs;
  return { id, left: secs ? secs - (picked[p.kind].age || 0) : null };
}).filter((k) => k.left === null || k.left > 0);

// One mesh per model: every part painted and merged (parts: [geometry, colour, x, y, z]).
const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
const glossy = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const made = {};
function merged(key, parts, m = paint) {
  made[key] ||= mergeGeometries(parts().map(([g, color, x = 0, y = 0, z = 0]) => {
    const geo = (g.index ? g.toNonIndexed() : g).translate(x, y, z), c = new THREE.Color(color), n = geo.attributes.position.count, rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
    geo.deleteAttribute('uv');
    return geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  }));
  return new THREE.Mesh(made[key], m);
}
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz);
const disc = (r, depth, n = 24) => new THREE.CylinderGeometry(r, r, depth, n).rotateX(Math.PI / 2); // (its face to +z)
const slab = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// A picture (core/level-art.js) as a material: plain until it is drawn, a
// moment after the first use. artReady(): every picture asked for is drawn.
const arts = {};
export const artReady = () => Promise.all(Object.values(arts).map((a) => a.ready));
function art(name, w, h) {
  if (arts[name] || typeof document === 'undefined') return arts[name]?.m || paint;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  c.fillStyle = '#fbf3dc'; c.fillRect(0, 0, w, h);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ map });
  const font = Promise.race([document.fonts?.load('900 40px Nunito'), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});
  arts[name] = { m, ready: Promise.all([import('./level-art.js'), font]).then(([{ ART }]) => { ART[name](c, w, h); map.needsUpdate = true; }).catch(() => { delete arts[name]; }) }; // (offline: asked again next time)
  return m;
}

// ---- Lv 10: the ㅎㅇ headband (core/character.js, look.head 'hiband-…') ----
// A thin arch over the crown and a round ㅎ and ㅇ up on springs, which
// wobble a little, more when you move. The letters are drawn here as brush
// strokes in the manner of gungseo, the court hand (Yozi 2026-12-27:
// "글씨체 궁서체라던가 그런 게 좋을 듯"): no font to download or license.
const INK = '#2b211b';
function brushLetter(which) {
  const stroke = (...d) => { const p = new THREE.Shape(); p.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 4) p.quadraticCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3]); return p; };
  // A ring pressed harder on its left and lower right, as a brush goes round, and the beak where it starts.
  const ring = (x, y, r) => {
    const o = new THREE.Shape().absellipse(x, y, r * 1.08, r, 0, Math.PI * 2, false, 0.12);
    o.holes.push(new THREE.Path().absellipse(x + r * 0.05, y + r * 0.03, r * 0.72, r * 0.68, 0, Math.PI * 2, false, 0.5));
    return [o, stroke(x - r * 0.62, y + r * 1.32, x - r * 0.1, y + r * 1.3, x + r * 0.2, y + r * 0.95, x - r * 0.05, y + r * 0.78, x - r * 0.3, y + r * 0.86, x - r * 0.42, y + r * 1.1, x - r * 0.62, y + r * 1.32)];
  };
  // One sweep of the brush along points [x, y, how wide there], round at both ends.
  const sweep = (...pts) => {
    const line = new THREE.CatmullRomCurve3(pts.map(([x, y, w]) => new THREE.Vector3(x, y, w))), N = 22, left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const p = line.getPoint(i / N), d = line.getTangent(i / N), l = Math.hypot(d.x, d.y) || 1, nx = -d.y / l * p.z / 2, ny = d.x / l * p.z / 2;
      left.push(new THREE.Vector2(p.x + nx, p.y + ny));
      right.unshift(new THREE.Vector2(p.x - nx, p.y - ny));
      if (i === N) left.push(new THREE.Vector2(p.x + d.x / l * p.z * 0.4, p.y + d.y / l * p.z * 0.4));
      if (i === 0) left.unshift(new THREE.Vector2(p.x - d.x / l * p.z * 0.4, p.y - d.y / l * p.z * 0.4));
    }
    return new THREE.Shape([...left, ...right]);
  };
  const shapes = {
    ㅇ: () => ring(0, -0.008, 0.055),
    ㅂ: () => [
    stroke(-0.066, 0.07, -0.05, 0.07, -0.034, 0.056, -0.034, 0.02, -0.036, -0.056, -0.042, -0.066, -0.054, -0.06, -0.05, 0, -0.052, 0.04, -0.054, 0.052, -0.066, 0.07), // the left post, pressed at its head
    stroke(0.03, 0.078, 0.048, 0.077, 0.06, 0.06, 0.057, 0.01, 0.054, -0.062, 0.049, -0.074, 0.036, -0.066, 0.041, 0, 0.041, 0.045, 0.041, 0.058, 0.03, 0.078), // the right one, a little taller
    stroke(-0.042, 0.008, 0, 0.013, 0.046, 0.022, 0.046, 0.012, 0.046, 0.007, 0, 0, -0.042, -0.006, -0.042, 0, -0.042, 0.008),
    stroke(-0.042, -0.041, 0, -0.037, 0.044, -0.03, 0.044, -0.04, 0.044, -0.048, 0, -0.053, -0.042, -0.057, -0.042, -0.05, -0.042, -0.041),
    ],
    ㅎ: () => [
    stroke(-0.026, 0.092, 0.004, 0.092, 0.022, 0.071, 0.026, 0.06, 0.013, 0.059, -0.004, 0.066, -0.026, 0.092), // the dot on top, pressed down to the right
    stroke(-0.078, 0.046, -0.066, 0.043, -0.056, 0.036, 0, 0.041, 0.044, 0.049, 0.06, 0.053, 0.078, 0.036, 0.074, 0.026, 0.056, 0.027, 0, 0.022, -0.052, 0.016, -0.068, 0.018, -0.078, 0.046), // the long stroke: a slanted start, a thin waist, a pressed end
    ...ring(0, -0.041, 0.037)],
    ㅅ: () => [sweep([0.002, 0.07, 0.026], [-0.006, 0.03, 0.02], [-0.03, -0.018, 0.016], [-0.07, -0.056, 0.005]), sweep([-0.008, 0.012, 0.007], [0.018, -0.018, 0.016], [0.046, -0.044, 0.026], [0.062, -0.053, 0.02])],
    ㅈ: () => [sweep([-0.056, 0.05, 0.024], [-0.01, 0.051, 0.014], [0.04, 0.06, 0.022]), sweep([0.04, 0.06, 0.022], [0.018, 0.018, 0.018], [-0.02, -0.03, 0.014], [-0.07, -0.062, 0.005]), sweep([0.004, 0.0, 0.007], [0.026, -0.028, 0.016], [0.05, -0.051, 0.026], [0.064, -0.058, 0.02])],
    ㅋ: () => [sweep([-0.054, 0.054, 0.024], [-0.008, 0.055, 0.014], [0.042, 0.063, 0.022]), sweep([0.042, 0.064, 0.024], [0.042, 0.02, 0.021], [0.024, -0.036, 0.015], [-0.016, -0.076, 0.005]), sweep([-0.05, 0.0, 0.018], [-0.006, 0.004, 0.012], [0.032, 0.011, 0.012])],
    ㅠ: () => [sweep([-0.076, 0.036, 0.026], [-0.03, 0.036, 0.015], [0.03, 0.043, 0.016], [0.074, 0.038, 0.024]), sweep([-0.024, 0.03, 0.013], [-0.028, -0.02, 0.018], [-0.052, -0.066, 0.006]), sweep([0.026, 0.034, 0.013], [0.028, -0.02, 0.018], [0.027, -0.064, 0.018])],
    ㄱ: () => [sweep([-0.052, 0.052, 0.024], [-0.008, 0.052, 0.014], [0.04, 0.06, 0.022]), sweep([0.04, 0.062, 0.025], [0.042, 0.02, 0.022], [0.026, -0.036, 0.016], [-0.014, -0.074, 0.005])],
    ㄴ: () => [sweep([-0.05, 0.064, 0.026], [-0.045, 0.02, 0.018], [-0.046, -0.03, 0.018], [-0.034, -0.047, 0.017], [0.008, -0.045, 0.015], [0.062, -0.034, 0.025])],
    ㄷ: () => [sweep([-0.054, 0.056, 0.024], [-0.008, 0.055, 0.014], [0.046, 0.062, 0.022]), sweep([-0.042, 0.048, 0.016], [-0.042, 0.01, 0.017], [-0.044, -0.034, 0.018], [-0.032, -0.052, 0.017], [0.01, -0.05, 0.015], [0.064, -0.04, 0.025])],
    ㅊ: () => [sweep([-0.016, 0.088, 0.012], [0.012, 0.073, 0.022]), sweep([-0.056, 0.034, 0.022], [-0.01, 0.035, 0.013], [0.04, 0.043, 0.02]), sweep([0.04, 0.043, 0.02], [0.018, 0.006, 0.017], [-0.02, -0.036, 0.013], [-0.068, -0.066, 0.005]), sweep([0.004, -0.008, 0.007], [0.026, -0.034, 0.015], [0.05, -0.056, 0.025], [0.064, -0.063, 0.019])],
  }[which]();
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.004, bevelEnabled: false, curveSegments: 14 });
}

// The band's two ends turn in under the hair, instead of grazing it in a thin spike.
function tucked(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXY(i, p.getX(i) * (1 - 0.4 * Math.max(0, 1 - y / 0.13) ** 1.3), Math.max(y, 0.105)); // (never down to the temples, where short hair leaves it showing)
  }
  geo.computeVertexNormals();
  return geo;
}

// a.front, a.back: the two letters on each side, as you read them.
export function makeHiBand(a) {
  const [front, back] = [a.front || 'ㅎㅇ', a.back || 'ㅂㅇ'];
  const g = new THREE.Group();
  g.add(merged('hiArch' + a.id, () => [[tucked(bandGeometry()).rotateX(-0.18), a.color, 0, -0.025, 0.04]]));
  const tops = [-1, 1].map((s) => { // (-1: the wearer's right, on the left when you face them: ㅎ first, then ㅇ)
    const top = merged('hiTop' + s + a.id, () => {
      const coil = Array.from({ length: 41 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.785) * 0.016, i / 40 * 0.116, Math.sin(i * 0.785) * 0.016));
      const y = 0.225;
      return [
        [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 80, 0.005, 4), '#f7f3ea'],
        [disc(0.105, 0.035), s < 0 ? a.left : a.right, 0, y],
        [new THREE.TorusGeometry(0.103, 0.011, 8, 36).scale(1, 1, 1.9), a.color, 0, y], // the rim, in the band's colour
        ...[[0, front[s < 0 ? 0 : 1]], [Math.PI, back[s < 0 ? 1 : 0]]].map(([ry, l]) => [brushLetter(l).translate(0, 0, 0.0185).rotateY(ry), INK, 0, y]), // ㅎㅇ (hi) as you come, ㅂㅇ (bye) as you go (Yozi 2026-12-27)
      ];
    });
    top.position.set(s * 0.12, 0.292, 0); // (close together, so they read as one ㅎㅇ, with a little air between)
    g.add(top);
    return top;
  });
  const here = new THREE.Vector3(), last = new THREE.Vector3();
  let wobble = 0, at = 0;
  tops[0].onBeforeRender = () => {
    const now = performance.now() / 1000, dt = Math.min(0.1, now - at);
    if (dt < 0.004) return; // (drawn again this frame: the shadow pass)
    at = now;
    g.getWorldPosition(here);
    wobble += (Math.min(1, here.distanceTo(last) / dt / 2) - wobble) * Math.min(1, dt * 4);
    last.copy(here);
    // Two springs, each with its own beat, so they never nod together (Yozi 2026-12-27).
    tops.forEach((o, i) => {
      const f = i ? 7.3 : 5.1, sway = Math.sin(now * f + i * 2) * 0.7 + Math.sin(now * f * 0.43 + i * 4) * 0.3, nod = Math.sin(now * f * 1.27 + i) * 0.7 + Math.sin(now * f * 0.61 + i * 3) * 0.3;
      o.rotation.z = (i ? -0.12 : 0.12) + sway * (0.05 + wobble * 0.13);
      o.rotation.x = nod * (0.04 + wobble * 0.18);
    });
  };
  return g;
}

// ---- In the hand (core/held.js: the hand is the origin, +y up, +z ahead) ----
// g.userData.pose(speed 0…1): how the arms carry it while you stand, walk
// or run (core/model-pack.js setHeldPose): { R: [upper arm, forearm], L? },
// each the way that part points in the body's own frame (-x the right side,
// +y up, +z ahead). The elbow stays down by the waist and the forearm comes
// up in front, as an arm does.
const mix = (a, b, k) => a.map((v, i) => v.map((n, j) => n + (b[i][j] - n) * k));
const CARRY = [[-0.42, -0.85, 0.12], [-0.3, 0.3, 0.9]];

// Lv 20: a round Seoul fan with Gyeongbokgung on both faces: Geunjeongjeon
// under Bugaksan (Yozi 2026-12-27: "남산타워 말고 … 경복궁 같은 거").
// Every few seconds you lift it and fan your face.
const FAN_EVERY = 7, FAN_FOR = 3;
const FAN_UP = [[-0.5, -0.75, 0.4], [-0.02, 0.62, 0.78]];
export const fanning = (s) => { const k = s % FAN_EVERY; return k < FAN_FOR ? Math.min(1, k / 0.35, (FAN_FOR - k) / 0.35) : 0; }; // 0 … 1: how far it is lifted
function fanLook(g) {
  const fan = new THREE.Group(), y = 0.2;
  const face = made.fanFace ||= mergeGeometries([0, Math.PI].map((ry) => new THREE.CircleGeometry(0.105, 40).translate(0, 0, 0.0062).rotateY(ry).translate(0, y, 0)));
  fan.add(merged('fan', () => [
    [new THREE.CylinderGeometry(0.009, 0.011, 0.13, 8), '#8a5a33', 0, 0.045],
    [new THREE.TorusGeometry(0.108, 0.0065, 6, 40), '#c93a34', 0, y], [disc(0.107, 0.011, 40), '#fbf3dc', 0, y],
    [ball(0.011), '#c93a34', 0, y - 0.115],
  ]), new THREE.Mesh(face, art('fan', 512, 512)));
  fan.position.set(-0.008, 0, 0.02);
  g.add(fan);
  const t0 = performance.now() / 1000;
  const lift = () => fanning(performance.now() / 1000 - t0);
  g.userData.pose = (speed) => {
    const k = speed > 0.55 ? 0 : lift(), w = Math.sin((performance.now() / 1000) * 11) * k; // (not while running)
    fan.rotation.set(0.26 * k + w * 0.24, 0.35 * k, 0.42 * (1 - k)); // (turned to the face; it only tips away from the head, never into the hair)
    const up = mix(CARRY, FAN_UP, k);
    up[1][2] += w * 0.12;
    return { R: up };
  };
}

// Lv 30: a pinwheel, four bright sails; turns slowly by itself and fast as you run.
function pinwheelLook(g) {
  const wheel = merged('pinwheel', () => ['#ef5350', '#ffca3a', '#4cc38a', '#4fb3e8'].flatMap((c, i) => {
    const sail = (pts, z) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ShapeGeometry(s).rotateZ(i * Math.PI / 2).translate(0, 0, z); };
    return [[sail([[0, 0], [0.096, 0], [0.096, 0.048]], 0), new THREE.Color(c).multiplyScalar(0.72)], [sail([[0, 0], [0.096, 0.048], [0.048, 0.096]], 0.004), c]];
  }).concat([[disc(0.014, 0.012, 12), '#fffdf6', 0, 0, 0.006]]), glossy);
  wheel.position.set(0, 0.25, 0.014);
  const lean = new THREE.Group();
  lean.rotation.z = 0.42; // (out to the side, clear of the face)
  g.add(lean);
  lean.add(merged('pinstick', () => [[new THREE.CylinderGeometry(0.007, 0.007, 0.32, 6), '#f3e3c2', 0, 0.1]]), wheel);
  const here = new THREE.Vector3(), last = new THREE.Vector3();
  let turn = 1.2, at = 0;
  wheel.onBeforeRender = () => {
    const now = performance.now() / 1000, dt = Math.min(0.1, now - at);
    if (dt < 0.004) return;
    at = now;
    g.getWorldPosition(here);
    turn += (Math.min(16, 1.2 + here.distanceTo(last) / dt * 3.5) - turn) * Math.min(1, dt * 1.8);
    last.copy(here);
    wheel.rotation.z -= turn * dt;
  };
  g.userData.pose = () => ({ R: CARRY });
}

// Lv 60: a haechi plush, the guardian beast of Gwanghwamun, hugged at the
// side: a round cream-yellow body, a blue curly mane, a bell and a small horn.
const HUG = [[-0.4, -0.88, 0.25], [0.5, 0.12, 0.86]];
function haechiLook(g) {
  const doll = merged('haechi', () => {
    const fur = '#f6cf63', mane = '#3f7fd0', dark = '#33271f', cream = '#fff3d2';
    const curls = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (-0.18 + i * 1.36 / 10); return [ball(0.026), i % 2 ? mane : '#5f9ae0', Math.cos(a) * 0.082, 0.165 + Math.sin(a) * 0.082, -0.012]; });
    return [
      [ball(0.072, 1, 1.05, 0.9), fur, 0, 0.045, 0], [ball(0.05, 1, 1.05, 0.5), cream, 0, 0.042, 0.042],
      [ball(0.082, 1.05, 0.95, 0.92), fur, 0, 0.165, 0.008], ...curls,
      [ball(0.036, 1.25, 0.8, 0.8), cream, 0, 0.143, 0.075], [ball(0.013, 1.3, 0.9, 0.8), dark, 0, 0.158, 0.104],
      ...[-1, 1].flatMap((s) => [
        [ball(0.0125, 1, 1.25, 0.6), dark, s * 0.034, 0.184, 0.078], [ball(0.013, 1.3, 0.7, 0.4), '#f7a08e', s * 0.058, 0.152, 0.066],
        [ball(0.022), fur, s * 0.06, 0.238, -0.004], // ears
        [ball(0.026, 1, 0.8, 1.2), fur, s * 0.045, -0.018, 0.04], [ball(0.022, 0.8, 1.2, 0.9), fur, s * 0.07, 0.07, 0.03],
      ]),
      [new THREE.ConeGeometry(0.014, 0.045, 8), '#fff3d2', 0, 0.262, 0.03],
      [new THREE.TorusGeometry(0.056, 0.0085, 6, 20).rotateX(Math.PI / 2), '#d9423f', 0, 0.098, 0.004], [ball(0.017), '#e8b93c', 0, 0.088, 0.062],
      [ball(0.03, 0.8, 1, 0.8), mane, 0, 0.05, -0.075], // tail
    ];
  });
  doll.position.set(0.015, -0.09, 0.015);
  g.add(doll);
  g.userData.pose = () => ({ R: HUG, L: HUG.map(([x, y, z]) => [-x, y, z]) }); // (in both arms)
}
export const TOY_LOOKS = { fan: fanLook, pinwheel: pinwheelLook, haechi: haechiLook };

// ---- Home pieces (core/furniture.js) ----
// Lv 1: a postcard of Seoul on a small easel (core/level-art.js).
function postcard(g) {
  g.add(merged('postcard', () => [
    [slab(0.372, 0.264, 0.012), '#fffaf0', 0, 0.2, 0],
    [slab(0.3, 0.014, 0.06), '#a5713f', 0, 0.063, 0.012], ...[-0.12, 0.12].map((x) => [slab(0.014, 0.3, 0.014).rotateX(-0.12), '#a5713f', x, 0.15, -0.026]),
    [slab(0.014, 0.28, 0.014).rotateX(0.42), '#8a5a33', 0, 0.13, -0.085],
  ]), new THREE.Mesh(made.postcardFace ||= new THREE.PlaneGeometry(0.346, 0.24).translate(0, 0.2, 0.0065), art('postcard', 720, 500)));
  g.children[0].castShadow = true;
}
// Lv 40: a moon jar, the round white porcelain of Joseon, on a low wooden stand.
function moonJar(g) {
  g.add(merged('moonjar', () => {
    const at = [[0.075, 0], [0.085, 0.012], [0.15, 0.06], [0.196, 0.13], [0.21, 0.2], [0.198, 0.272], [0.15, 0.342], [0.1, 0.378], [0.098, 0.4], [0.088, 0.4], [0.086, 0.37], [0, 0.36]];
    const curve = new THREE.CatmullRomCurve3(at.slice(1, 8).map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(22).map((p) => new THREE.Vector2(p.x, p.y));
    return [
      [new THREE.LatheGeometry([new THREE.Vector2(0.075, 0), ...curve, ...at.slice(8).map(([x, y]) => new THREE.Vector2(x, y))], 36), '#f7f4ec', 0, 0.09],
      [new THREE.CylinderGeometry(0.15, 0.15, 0.022, 28), '#6b4327', 0, 0.079], [new THREE.CylinderGeometry(0.115, 0.14, 0.068, 28), '#54331d', 0, 0.034],
    ];
  }, glossy));
  g.children[0].castShadow = true;
}
export const REWARD_PIECES = [
  { id: 'f-lv-postcard', emoji: '💌', item: 'f-lv-postcard', size: [0.36, 0.26], build: postcard,
    name: { en: 'Modu Seoul welcome postcard', ko: '모두서울 환영 엽서', ja: 'Modu Seoul ウェルカムはがき', zh: 'Modu Seoul 欢迎明信片' } },
  { id: 'f-lv-moonjar', emoji: '🏺', item: 'f-lv-moonjar', size: [0.44, 0.44], build: moonJar,
    name: { en: 'Moon jar', ko: '달항아리', ja: '白磁の壺「タルハンアリ」', zh: '月亮罐' } },
];
