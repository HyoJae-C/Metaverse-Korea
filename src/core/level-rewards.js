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
// Things picked earlier that are not in this inventory (a new device): put back.
export const prizesLost = (picked, has) => LEVEL_PRIZES.filter((p) => p.item && picked[p.kind]).map((p) => p.item(picked[p.kind].c)).filter((id) => !has(id));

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

// ---- Lv 10: the ㅎㅇ headband (core/character.js, look.head 'hiband-…') ----
// A thin arch over the crown and a round ㅎ and ㅇ up on springs, which
// wobble a little, more when you move. Built of bars and rings, no font.
const INK = '#3b3026';
export function makeHiBand(a) {
  const g = new THREE.Group();
  g.add(merged('hiArch' + a.id, () => [[bandGeometry().rotateX(-0.18), a.color, 0, -0.025, 0.04]]));
  const tops = [-1, 1].map((s) => { // (-1: the wearer's right, on the left when you face them: ㅎ first, then ㅇ)
    const top = merged('hiTop' + s + a.id, () => {
      const coil = Array.from({ length: 41 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.785) * 0.016, i / 40 * 0.13, Math.sin(i * 0.785) * 0.016));
      const y = 0.225;
      return [
        [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 80, 0.005, 4), '#f7f3ea'],
        [disc(0.105, 0.035), s < 0 ? a.left : a.right, 0, y],
        ...[0.021, -0.021].flatMap((z) => (s < 0 // (the letter on both faces)
          ? [[slab(0.04, 0.016, 0.01), INK, 0, y + 0.066, z], [slab(0.115, 0.016, 0.01), INK, 0, y + 0.034, z], [new THREE.TorusGeometry(0.034, 0.009, 6, 20), INK, 0, y - 0.03, z]]
          : [[new THREE.TorusGeometry(0.052, 0.011, 6, 24), INK, 0, y, z]])),
      ];
    });
    top.position.set(s * 0.11, 0.292, 0); // (close together, so they read as one ㅎㅇ: Yozi 2026-12-27)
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
    tops.forEach((o, i) => {
      o.rotation.z = (i ? -0.12 : 0.12) + Math.sin(now * 6 + i * 0.6) * (0.03 + wobble * 0.14);
      o.rotation.x = Math.sin(now * 8 + i) * (0.02 + wobble * 0.16);
    });
  };
  return g;
}

// ---- In the hand (core/held.js: the hand is the origin, +y up, +z ahead) ----
// g.userData.pose(seconds, speed 0…1): the arm's own move while you stand or
// walk with it (core/character.js), as bone offsets, or null.

// Lv 20: a round Seoul fan, Namsan with its tower and the Han River on it.
// Every few seconds you lift it and fan your face.
const FAN_EVERY = 7, FAN_FOR = 3;
const CARRY = { armR: [-0.5, 1, 0], foreR: [-1.1, 0, 0] }; // carried up at the side, clear of the head
const FAN_UP = { armR: [-0.9, 0.75, 0.15], foreR: [-1, 0.4, 0] };
export const fanning = (s) => { const k = s % FAN_EVERY; return k < FAN_FOR ? Math.min(1, k / 0.35, (FAN_FOR - k) / 0.35) : 0; }; // 0 … 1: how far it is lifted
function fanLook(g) {
  const fan = merged('fan', () => {
    const y = 0.2, side = (z) => [
      [slab(0.17, 0.034, 0.003), '#5aa9dc', 0, y - 0.058, z], // the river
      [new THREE.SphereGeometry(0.062, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.85, 0.05), '#6fae5c', 0, y - 0.042, z], // Namsan
      [slab(0.008, 0.06, 0.004), '#7d8794', 0, y + 0.032, z], [slab(0.02, 0.012, 0.005), '#d9423f', 0, y + 0.04, z], // the tower
      [disc(0.016, 0.004, 14), '#f0a63a', 0.055, y + 0.045, z],
    ];
    return [
      [new THREE.CylinderGeometry(0.009, 0.011, 0.13, 8), '#8a5a33', 0, 0.045],
      [disc(0.114, 0.008, 28), '#d9423f', 0, y], [disc(0.104, 0.011, 28), '#fbf3dc', 0, y],
      ...side(0.0065), ...side(-0.0065),
    ];
  });
  fan.position.set(-0.008, 0, 0.02);
  g.add(fan);
  const t0 = performance.now() / 1000;
  const lift = () => fanning(performance.now() / 1000 - t0);
  g.userData.pose = (speed) => {
    const k = speed > 0.55 ? 0 : lift(), w = Math.sin((performance.now() / 1000) * 11) * k; // (not while running)
    fan.rotation.set(0.26 * k + w * 0.24, 0.35 * k, 0); // (turned to the face; it only tips away from the head, never into the hair)
    return speed > 0.55 ? null : { armR: CARRY.armR.map((v, i) => v + (FAN_UP.armR[i] - v) * k), foreR: CARRY.foreR.map((v, i) => v + (FAN_UP.foreR[i] - v) * k + (i ? 0 : w * 0.14)) };
  };
}

// Lv 30: a pinwheel, four bright sails; turns slowly by itself and fast as you run.
function pinwheelLook(g) {
  const wheel = merged('pinwheel', () => ['#ef5350', '#ffca3a', '#4cc38a', '#4fb3e8'].flatMap((c, i) => {
    const sail = (pts, z) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ShapeGeometry(s).rotateZ(i * Math.PI / 2).translate(0, 0, z); };
    return [[sail([[0, 0], [0.096, 0], [0.096, 0.048]], 0), new THREE.Color(c).multiplyScalar(0.72)], [sail([[0, 0], [0.096, 0.048], [0.048, 0.096]], 0.004), c]];
  }).concat([[disc(0.014, 0.012, 12), '#fffdf6', 0, 0, 0.006]]), glossy);
  wheel.position.set(0, 0.25, 0.014);
  g.add(merged('pinstick', () => [[new THREE.CylinderGeometry(0.007, 0.007, 0.32, 6), '#f3e3c2', 0, 0.1]]), wheel);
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
  g.userData.pose = (speed) => (speed > 0.55 ? null : CARRY);
}

// Lv 60: a haechi plush, the guardian beast of Gwanghwamun, hugged at the
// side: a round cream-yellow body, a blue curly mane, a bell and a small horn.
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
  doll.position.set(0, -0.02, 0.05);
  g.add(doll);
  g.userData.pose = () => ({ armR: [-0.35, 0, 0.1], foreR: [-1.15, 0, 0] }); // (hugged up at the chest)
}
export const TOY_LOOKS = { fan: fanLook, pinwheel: pinwheelLook, haechi: haechiLook };

// ---- Home pieces (core/furniture.js) ----
// Lv 1: a postcard on a small easel: Seoul's hills, the tower and the river
// under a yellow sky, a stamp in the corner.
function postcard(g) {
  g.add(merged('postcard', () => [
    [slab(0.36, 0.26, 0.012), '#fffaf0', 0, 0.2, 0],
    [slab(0.32, 0.22, 0.004), '#bfe3f5', 0, 0.2, 0.007],
    [disc(0.028, 0.004), '#ffd45e', -0.1, 0.265, 0.0095],
    [new THREE.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 0.03), '#7fbf6a', 0.02, 0.145, 0.01],
    [new THREE.SphereGeometry(0.08, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.75, 0.75, 0.03), '#9bd085', -0.1, 0.145, 0.009],
    [slab(0.007, 0.05, 0.004), '#ffffff', 0.02, 0.25, 0.011], [slab(0.02, 0.011, 0.005), '#d9423f', 0.02, 0.255, 0.012],
    ...[[-0.13, 0.05, '#f2b8a0'], [-0.095, 0.035, '#fff3d2'], [0.085, 0.045, '#f7dc9a'], [0.125, 0.065, '#c9d6ea']].map(([x, h, c]) => [slab(0.03, h, 0.005), c, x, 0.135 + h / 2, 0.013]),
    [slab(0.32, 0.045, 0.005), '#5aa9dc', 0, 0.1125, 0.0105],
    [slab(0.034, 0.042, 0.004), '#d9423f', 0.13, 0.28, 0.012], [slab(0.024, 0.032, 0.004), '#fff3d2', 0.13, 0.28, 0.0135],
    [slab(0.3, 0.014, 0.06), '#a5713f', 0, 0.063, 0.012], ...[-0.12, 0.12].map((x) => [slab(0.014, 0.3, 0.014).rotateX(-0.12), '#a5713f', x, 0.15, -0.026]),
    [slab(0.014, 0.28, 0.014).rotateX(0.42), '#8a5a33', 0, 0.13, -0.085],
  ]));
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
