// Rovaniemi's little airport (Yozi 12-23 "도착지에도 작은 공항 하나 만들어야겠네"):
// a log terminal between the plane and the village. You land inside it: a
// baggage belt going round, the border desk with its elf officer (the Finnish
// stamp), a welcome banner; the front door to the village, the side door to the
// plane's stairs. A made-up building, not the real terminal.
import * as THREE from 'three';
import { frame, logWall as logs, gableWall, gableRoof, porch, pane, rake, WOOD } from './arctic-houses.js';

// A: { x, z, w, d, h }, its front to -z. b: the village's Batch; hide: a Batch
// for what is hidden when the camera looks in from above (the roof). bulbs: string
// lights to add to. text(name, sub, opt) → a sign's material. Returns where things are.
export function buildAirport({ A, b, hide, scene, roof, bulbs, block, seats, text, reindeer, Batch, stairs }) {
  const logWall = (f, a, c, e, g, h, o) => logs(f, a, c, e, g, h, { y0: 0.17, ...o }); // (down to the snow: you walk in on the flat)
  const { x: X, z: Z, w, d, h } = A, x0 = X - w / 2, x1 = X + w / 2, z0 = Z - d / 2, z1 = Z + d / 2, door = 2;
  const f = frame(b, X, Z), g = frame(hide, X, Z, Math.PI); // g: out of the front door
  const gateZ = Z + 0.7; // the side door to the plane, in the west wall
  b.add(new THREE.PlaneGeometry(w - 0.2, d - 0.2).rotateX(-Math.PI / 2), '#b98a5c', X, 0.02, Z);
  for (let i = 1; i < 10; i++) b.box(w - 0.3, 0.004, 0.03, X, 0.024, z0 + i * d / 10, '#9a6f45'); // floorboards
  b.add(new THREE.PlaneGeometry(2.6, d - 1.2).rotateX(-Math.PI / 2), '#a3242c', X, 0.03, Z - 0.3); // the runner to the front door
  // Walls: back and sides stay; the west one has the gap to the plane.
  logWall(f, -w / 2, d / 2, w / 2, d / 2, h);
  logWall(f, w / 2, -d / 2, w / 2, d / 2, h);
  logWall(f, -w / 2, -d / 2, -w / 2, gateZ - Z - 1.2, h, { ends: 0 });
  logWall(f, -w / 2, gateZ - Z + 1.2, -w / 2, d / 2, h, { ends: 0 });
  f.box(0.36, h - 2.4, 2.5, -w / 2, 2.4 + (h - 2.4) / 2, gateZ - Z, WOOD.log2);
  // The front stays, inside and out, so that you are in a room (Yozi 12-24: "건물
  // 안에서 벽 다 보이는 거"); the roof goes only when the camera is over it.
  const front = frame(b, X, Z, Math.PI);
  const half = (w - door) / 2;
  for (const s of [-1, 1]) {
    logWall(front, s * (door / 2), d / 2, s * w / 2, d / 2, h, { ends: 0.1 });
    pane(front, s * 4, 1.8, d / 2 + 0.16, 2.2, 1.3, { cols: 4 }); pane(f, s * 4, 1.8, -d / 2 + 0.16, 2.2, 1.3, { cols: 4 });
  }
  front.box(door, h - 2.5, 0.36, 0, 2.5 + (h - 2.5) / 2, d / 2, WOOD.log2);
  porch(g, 0, d / 2, { w: 4.4, back: 0.15 }); // (its roof ends at the wall: it used to come through into the room)
  for (const s of [-1, 1]) front.box(half, 0.34, 0.26, s * (door / 2 + half / 2), 0.17, d / 2, WOOD.dark); // sills, no snow showing under the logs
  f.box(w, 0.34, 0.26, 0, 0.17, d / 2, WOOD.dark); f.box(0.26, 0.34, d, w / 2, 0.17, 0, WOOD.dark);
  for (const [a, c] of [[-d / 2, gateZ - Z - 1.2], [gateZ - Z + 1.2, d / 2]]) f.box(0.26, 0.34, c - a, -w / 2, 0.17, (a + c) / 2, WOOD.dark);
  // Overhead: boards on beams, with three warm lamps.
  g.box(w - 0.3, 0.08, d - 0.3, 0, h + 0.02, 0, '#a9784a'); for (let i = -2; i <= 2; i++) g.box(0.24, 0.26, d - 0.3, i * 2.6, h - 0.14, 0, WOOD.log2);
  for (const dx of [-4, 0, 4]) { g.box(0.03, 0.5, 0.03, dx, h - 0.4, 0.6, WOOD.dark); g.add(new THREE.ConeGeometry(0.34, 0.26, 14, 1), '#a3242c', dx, h - 0.66, 0.6); g.add(new THREE.SphereGeometry(0.14, 10, 8), '#ffe2a0', dx, h - 0.82, 0.6, { basic: true }); }
  gableWall(g, { x: -w / 2, span: d, len: 0.3, h, color: WOOD.core, turn: true }); gableWall(g, { x: w / 2, span: d, len: 0.3, h, color: WOOD.core, turn: true });
  gableRoof(g, { span: d, len: w + 1, h, turn: true });
  bulbs.push(...rake(g, 0, d / 2 + 2.3, 4.4, 2.75, 0.45, 0.68));
  // A little control tower on the east end.
  const tx = w / 2 + 1.6;
  g.box(2.6, 6.2, 2.6, -tx, 3.1, -1, WOOD.log2); g.box(3.4, 1.3, 3.4, -tx, 6.7, -1, '#bfe3ff'); g.box(3.7, 0.2, 3.7, -tx, 6.05, -1, WOOD.dark);
  for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(0.18, 1.4, 0.18, -tx + a * 1.65, 6.7, -1 + c * 1.65, WOOD.dark);
  g.add(new THREE.ConeGeometry(2.9, 1.2, 4).rotateY(Math.PI / 4), WOOD.snow, -tx, 7.95, -1);
  g.add(new THREE.SphereGeometry(0.16, 8, 6), '#ff5a5a', -tx, 8.7, -1, { basic: true });
  // (its foot stays when the rest is hidden)
  f.box(2.6, 1, 2.6, tx, 0.5, 1, WOOD.log2);
  block(X + tx, Z + 1, 2.7, 2.7);
  block(X, z1, w + 0.5, 0.5); block(x1, Z, 0.5, d); block(x0, (z0 + gateZ - 1.2) / 2, 0.5, gateZ - 1.2 - z0); block(x0, (z1 + gateZ + 1.2) / 2, 0.5, z1 - gateZ - 1.2);
  for (const s of [-1, 1]) block(X + s * (door / 2 + half / 2), z0, half, 0.5);

  const put = (to, mat, W, H, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); };
  put(roof, text('✈ ROVANIEMI AIRPORT', '로바니에미 공항 · 산타의 공항', { bg: '#1f3c5a', w: 1024, h: 200 }), 7.4, 1.45, X, 5.15, z0 - 2.55, Math.PI);
  // Inside: the banner you see on landing, the way out, the way to the plane.
  put(scene, text('TERVETULOA! WELCOME', '산타의 마을 로바니에미에 온 걸 환영해요', { bg: '#a3242c', w: 1024, h: 200 }), 5.6, 1.1, X, 3.15, z0 + 0.5, 0);
  put(scene, text('✈ GATE · 김포행 GIMPO', null, { bg: '#2f8fe0', w: 768, h: 120 }), 2.5, 0.42, x0 + 0.24, 2.75, gateZ, Math.PI / 2);
  // The red carpet through the side door to the foot of the plane's stairs.
  b.box(x0 + 0.5 - stairs.x, 0.02, 1.5, (x0 + 0.5 + stairs.x) / 2, 0.04, gateZ, '#a3242c');
  // Glass barriers in both doorways, shut until the border elf has stamped your passport
  // (Yozi 12-23 "도착지도 입국수속해서 나오게"): they slide into the wall, their lamps turn green.
  const glass = new THREE.MeshLambertMaterial({ color: '#8fd0f5', transparent: true, opacity: 0.62 });
  const doors = [[X, z0 + 0.1, door, 0], [x0 + 0.1, gateZ, 2.4, Math.PI / 2]].map(([x, z, len, ry]) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(len, 1.15, 0.08), glass), lamp = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.12), new THREE.MeshBasicMaterial({ color: '#e2483d' }));
    leaf.position.set(x, 0.62, z); leaf.rotation.y = ry; lamp.position.y = 0.6; leaf.add(lamp); scene.add(leaf);
    const D0 = { x, z, len, ry, leaf, lamp, open: true, k: 1 };
    block(x, z, ry ? 0.3 : len, ry ? len : 0.3, () => D0.open);
    return D0;
  });

  // The border desk.
  const D = { x: x0 + 3.4, z: z0 + 2.7 };
  b.box(2.6, 0.86, 0.7, D.x, 0.43, D.z, WOOD.log2); b.box(2.8, 0.08, 0.86, D.x, 0.9, D.z, WOOD.dark);
  b.box(0.42, 0.3, 0.05, D.x + 0.8, 1.1, D.z, '#273038'); b.box(0.2, 0.16, 0.2, D.x - 0.6, 1.02, D.z + 0.1, '#b3202e'); // the screen, the stamp
  put(scene, text('PASSI · PASSPORTS', '핀란드 입국 심사', { bg: '#1f3c5a', w: 640, h: 170 }), 2.4, 0.64, D.x, 2.55, D.z + 0.38, 0);
  for (const s of [-1, 1]) b.box(0.08, 1.5, 0.08, D.x + s * 1.1, 1.65, D.z + 0.33, WOOD.dark);
  b.box(1.4, 0.3, 0.8, D.x, 0.15, D.z - 0.85, WOOD.dark); // (a step for a short elf)
  block(D.x, D.z - 0.4, 2.8, 1.7);

  // The baggage belt: an oval of dark rubber round a snowy island, cases going round.
  const B = { x: x1 - 3, z: Z + 0.4, rx: 1.9, rz: 1.15 };
  const oval = (rx, rz, y, color, hh) => b.add(new THREE.CylinderGeometry(1, 1, hh, 28), color, B.x, y, B.z, { sx: rx, sz: rz });
  oval(B.rx + 0.45, B.rz + 0.45, 0.2, '#9aa3ad', 0.4); oval(B.rx + 0.38, B.rz + 0.38, 0.43, '#2b3036', 0.06); oval(B.rx - 0.45, B.rz - 0.45, 0.5, '#f4f8fc', 0.3);
  for (const [dx, k] of [[-0.5, 0.7], [0.45, 1]]) { b.add(new THREE.ConeGeometry(0.34 * k, 0.8 * k, 7), '#2f6b4a', B.x + dx, 0.62 + 0.4 * k, B.z); b.add(new THREE.ConeGeometry(0.2 * k, 0.32 * k, 7), '#f4f8fc', B.x + dx, 0.62 + 0.66 * k, B.z); }
  put(scene, text('🧳 BAGGAGE', '짐 찾는 곳', { bg: '#e0a72e', fg: '#1b2430', w: 640, h: 170 }), 2, 0.53, B.x, 2.6, z1 - 0.3, Math.PI);
  block(B.x, B.z, B.rx * 2 + 0.7, B.rz * 2 + 0.7);
  const cases = ['#c8102e', '#2f8fe0', '#e0a72e', '#2f6b3f', '#8a63d2'].map((c, i) => {
    const m = new THREE.Group(), t = new Batch();
    if (i === 3) { t.box(0.5, 0.42, 0.5, 0, 0.21, 0, c); t.box(0.52, 0.43, 0.1, 0, 0.21, 0, '#ffd84a'); t.box(0.1, 0.43, 0.52, 0, 0.21, 0, '#ffd84a'); } // (someone's present)
    else { t.box(0.62, 0.42, 0.26, 0, 0.21, 0, c); t.box(0.2, 0.06, 0.05, 0, 0.46, 0, '#2b2f36'); }
    t.flush(m); scene.add(m);
    return m;
  });
  // A bench, a map of lights on the wall, and the airport's own reindeer.
  b.box(2.6, 0.1, 0.55, x0 + 3.2, 0.42, z1 - 0.7, WOOD.log); b.box(2.6, 0.45, 0.08, x0 + 3.2, 0.75, z1 - 0.42, WOOD.log2); for (const s of [-1, 1]) b.box(0.12, 0.4, 0.5, x0 + 3.2 + s * 1.1, 0.2, z1 - 0.7, WOOD.dark);
  block(x0 + 3.2, z1 - 0.6, 2.7, 0.7);
  for (const k of [-0.8, 0, 0.8]) seats.push({ x: x0 + 3.2 + k, z: z1 - 0.75, y: 0, ry: Math.PI, stand: [x0 + 3.2 + k, z1 - 1.7] });
  reindeer(b, x1 - 1.8, z0 + 1.7, -2.6);
  block(x1 - 1.8, z0 + 1.7, 1.4, 1.6);

  const inside = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  let within = false; // are you in here? (the camera stays in with you, and out without)
  return {
    inside, height: h, setInside: (v) => { within = v; },
    x0, x1, z0, z1, doors, stairs, gate: { x: x0 + 0.9, z: gateZ }, desk: { x: D.x, z: D.z + 1.3 }, officer: { x: D.x, z: D.z - 0.85, y: 0.3, ry: 0 },
    walls: (x, z) => x > x0 - 0.4 && x < x1 + 0.4 && z > z0 - 0.4 && z < z1 + 0.4 && !(within && x > x0 + 0.45 && x < x1 - 0.45 && z > z0 + 0.45 && z < z1 - 0.45) || within && z <= z0 - 0.4,
    // The barriers slide: open or shut.
    tickDoors(dt, open) {
      for (const q of doors) {
        q.open = open; q.k += ((open ? 1 : 0) - q.k) * Math.min(1, dt * 5);
        const s = q.k * q.len * 0.97;
        q.leaf.position.set(q.x + (q.ry ? 0 : s), 0.62, q.z - (q.ry ? s : 0)); // (into the wall beside it)
        q.lamp.material.color.set(open ? '#3ccf6e' : '#e2483d');
      }
    },
    // The cases go round.
    turn(t) { cases.forEach((m, i) => { const a = t * 0.32 + i * 1.256; m.position.set(B.x + Math.cos(a) * B.rx, 0.46, B.z + Math.sin(a) * B.rz); m.rotation.y = -a + Math.PI / 2; }); },
  };
}
