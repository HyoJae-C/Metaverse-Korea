// The ground side of Gimpo Airport (loaded with game/gimpo-site.js): what is
// between the station's exits and the two terminals, so nobody stands on an
// empty plain wondering where the international terminal is (Yozi
// 2026-12-23). The way there: a blue line on the ground from every exit, a
// covered walk with hanging signs, big letters on the terminal's roof and a
// dressed-up entrance. And the life of an airport: taxis at their rank,
// limousine buses, a car park, a plane on a pedestal, trees, benches,
// luggage carts and travellers. All made up (only the terminals, the exits
// and the runways are real: scripts/build-gimpo.mjs).
//
// Everything is in the airport's own frame: x = u (towards the international
// terminal), z = v (away from the runways). Merged per colour or instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from '../core/three-kit.js';
import { addSnowCover } from '../core/snow-cover.js';
import { createCharacter } from '../core/character.js';
import { PEOPLE_K, PACE_K } from '../core/world-scale.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const BLUE = '#1457b8', NAVY = '#12305a', WHITE = '#ffffff', YELLOW = '#ffc72c';
export const XMAS_END = Date.parse('2026-12-31T20:00:00+09:00'); // the Rovaniemi flights stop (data stores.json modu-air-north)

// The blue line to the international terminal, exit by exit, and the walk it ends in.
export const WALK_V = 76, DOOR = [159.5, 108];
export const GUIDE_LINES = [
  [[12, 28], [12, 32], [92.5, 32], [92.5, WALK_V]], // from the domestic terminal, past exit 1
  [[74.7, 48.5], [74.7, WALK_V], [159.5, WALK_V], [159.5, 104.5]], // from exit 4, along the covered walk, to the door
  [[92.5, 27.5], [92.5, 32]], // exit 1
  [[98.6, 63.5], [98.6, WALK_V]], // exit 3
  [[127.5, 70.5], [127.5, WALK_V]], // exit 2
];
// Things you can't walk through: [u0, v0, u1, v1].
export const SOLID = {
  buses: [[-52, 26.4, -41.5, 29.1], [-38, 26.4, -27.5, 29.1]],
  taxis: [0, 1, 2, 3, 4].map((i) => [16 + i * 6.4, 26.6, 20.6 + i * 6.4, 28.6]),
  monument: [[31, 41, 41, 51]],
  shelters: [[-50, 32.3, -44, 32.7], [-36, 32.3, -30, 32.7]],
  beds: [[-26, 38, -10, 42], [-26, 50, -10, 54], [-60, 38, -44, 42], [-60, 50, -44, 54], [12, 36, 24, 39], [12, 53, 24, 56], [48, 36, 60, 39], [48, 53, 60, 56], [106, 34, 122, 38], [106, 48, 122, 52], [82, 84, 98, 88], [106, 84, 122, 88], [130, 84, 146, 88]],
};

// With the all-1/4 size (core/world-scale.js) what is made for people here
// shrinks with them. Things that belong together shrink round one middle:
// [u0, v0, u1, v1, middle u, middle v]; the rest each round its own (`about`).
const K = PEOPLE_K;
export const GROUPS = [
  [-60, 26.2, -8, 33.5, -40, 30], // the buses at their stops
  [10, 26.2, 56, 31.5, 31, 27], // the taxi rank
  [10, 64, 68, 94, 39, 79], // the car park
  [22.9, 40, 49.9, 60.5, 36, 46], // the plane on its pedestal, the flags
];
const groupOf = (u, v) => (K === 1 ? null : GROUPS.find((g) => u >= g[0] && u <= g[2] && v >= g[1] && v <= g[3])?.slice(4));
// Where a spot of the square is at this size.
export function spotAt(u, v) { const c = groupOf(u, v); return c ? [c[0] + (u - c[0]) * K, c[1] + (v - c[1]) * K] : [u, v]; }

// Which way to point for someone walking along h who should head for t (both [u, v]).
export function arrowFor([hu, hv], [tu, tv]) {
  const ahead = hu * tu + hv * tv, right = -hv * tu + hu * tv;
  return Math.abs(ahead) >= Math.abs(right) ? (ahead > 0 ? '↑' : '↓') : right > 0 ? '→' : '←';
}

export function buildGimpoForecourt({ l, group, collision, scene, randomLook, lowSpec = false, now = Date.now() }) {
  const g0 = new THREE.Group();
  g0.name = 'gimpo-forecourt';
  g0.rotation.y = Math.atan2(l.v[0], l.v[1]); // (its x runs along u, its z along v)
  group.add(g0);
  const xmas = now < XMAS_END;
  const world = (u, v) => [l.x + u * l.u[0] + v * l.v[0], l.z + u * l.u[1] + v * l.v[1]];
  // What fn builds is made K as big round (u, v) (s: or by this much along u, up and along v).
  let pivot = null;
  const about = (u, v, fn, s = [K, K, K]) => { const was = pivot; pivot = { u, v, s }; fn(); pivot = was; };
  const pivotAt = (u, v) => { if (pivot) return pivot; const c = groupOf(u, v); return c && { u: c[0], v: c[1], s: [K, K, K] }; };
  const RAW = [1, 1, 1];
  const prop = (u, v, fn) => { const [x, z] = moved(u, v); about(x, z, () => fn(x, z)); }; // (one thing: where its group puts it)
  const moved = (u, v) => { const o = pivotAt(u, v); return o ? [o.u + (u - o.u) * o.s[0], o.v + (v - o.v) * o.s[2]] : [u, v]; };
  const solid = (a0, b0, a1, b1) => {
    const o = pivotAt((a0 + a1) / 2, (b0 + b1) / 2) || { u: 0, v: 0, s: RAW }, U = (u) => o.u + (u - o.u) * o.s[0], V = (v) => o.v + (v - o.v) * o.s[2];
    return solidAt(U(a0), V(b0), U(a1), V(b1));
  };
  const solidAt = (u0, v0, u1, v1) => ({ p: [world(u0, v0), world(u1, v0), world(u1, v1), world(u0, v1)], low: true });
  const walls = Object.values(SOLID).flat().map((r) => solid(...r));

  const parts = new Map();
  const add = (color, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, basic = false, level = false } = {}) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    const o = pivotAt(x, z);
    if (o) g.translate(-o.u, 0, -o.v).scale(o.s[0], level ? 1 : o.s[1], o.s[2]).translate(o.u, 0, o.v);
    g.deleteAttribute('uv');
    const key = (basic ? '*' : '') + color;
    if (!parts.has(key)) parts.set(key, []);
    parts.get(key).push(g);
  };
  const box = (color, w, h, d, x, y, z, o) => add(color, new THREE.BoxGeometry(w, h, d), x, y, z, o);
  const inst = (geo, mat, list, colors, k = K) => { // list: [x, y, z, ry, scale]
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, y, z, ry = 0, s = 1], i) => { const [u, v] = moved(x, z); o.position.set(u, y * k, v); o.rotation.y = ry; o.scale.setScalar(s * k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); });
    m.castShadow = !lowSpec;
    m.computeBoundingSphere();
    g0.add(m);
    return m;
  };
  const lam = (color) => new THREE.MeshLambertMaterial({ color });

  // --- The ground: granite slabs, and the blue line over them ------------------------
  const slabs = canvasTex(256, 256, (g) => {
    g.fillStyle = '#d3d2ce'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ['#dad9d4', '#cfceca', '#d6d3cc', '#c8c8c6'][(r * 3 + c * 5 + ((r * c) % 3)) % 4]; g.fillRect(c * 64 + 1, r * 64 + 1, 62, 62); }
    g.fillStyle = '#a9acb0'; g.fillRect(0, 0, 256, 12); // a darker band every 6 m
  }, { repeat: [1, 1], anisotropy: 4 });
  const paving = [];
  const pave = (u0, v0, u1, v1) => {
    const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0).rotateX(-Math.PI / 2).translate((u0 + u1) / 2, 0.03, (v0 + v1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (6 * K), p.getZ(i) / (6 * K));
    paving.push(g);
  };
  pave(-32, 13.3, 68, 17.9); pave(-90, 26.2, -1.4, 62); pave(7, 26.2, 72, 62); pave(72, 13, 147.8, 95.8); pave(156.2, 31, 163, 184);
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  const ground = new THREE.Mesh(mergeGeometries(paving), addSnowCover(new THREE.MeshLambertMaterial({ map: slabs }), 0.7));
  ground.receiveShadow = !lowSpec;
  g0.add(ground);
  const flat = (color, u0, v0, u1, v1, y = 0.05, o) => add(color, new THREE.PlaneGeometry(u1 - u0, v1 - v0).rotateX(-Math.PI / 2), (u0 + u1) / 2, y, (v0 + v1) / 2, { ...o, level: true }); // (its height keeps it over the paving)
  flat('#5b5e64', -60, 26.2, -8, 30, 0.04); flat('#5b5e64', 10, 26.2, 52, 29.6, 0.04); // the buses' and the taxis' lay-bys
  flat('#5b5e64', 10, 64, 68, 94, 0.04); // the car park
  const zebra = (u0, v0, u1, v1, along) => { // stripes across a road
    if (along === 'u') for (let v = v0; v < v1 - 0.3; v += 1.1) flat('#f5f5f2', u0, v, u1, v + 0.6, 0.09);
    else for (let u = u0; u < u1 - 0.3; u += 1.1) flat('#f5f5f2', u, v0, u + 0.6, v1, 0.09);
  };
  zebra(148.2, WALK_V - 2.6, 155.9, WALK_V + 2.6, 'u'); // to the international terminal
  zebra(-1, 18.2, 6.6, 25.8, 'v'); zebra(8.6, 18.2, 15.4, 25.8, 'v'); // from the domestic terminal's doors
  about(0, 0, () => { for (const line of GUIDE_LINES) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], w = 0.45 * K;
    flat(BLUE, Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w, 0.1, { basic: true }); // (lit: it shows at night too)
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / len, dv = (b[1] - a[1]) / len;
    for (let s = 2.5; s < len - 1; s += 5) { // white arrows along it
      const tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.34, -0.45), new THREE.Vector2(0.34, -0.45), new THREE.Vector2(0, 0.5)])).rotateX(Math.PI / 2).scale(K, 1, K);
      add(WHITE, tri, a[0] + du * s, 0.115, a[1] + dv * s, { ry: Math.atan2(du, dv), basic: true });
    }
  } }, RAW);

  // --- Signs ------------------------------------------------------------------------------
  const sign = (w, h, draw, x, y, z, ry, back = true) => {
    const mat = new THREE.MeshBasicMaterial({ map: canvasTex(1024, Math.round((1024 * h) / w), draw, { anisotropy: 4 }) });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x + Math.sin(ry) * 0.09, y, z + Math.cos(ry) * 0.09); m.rotation.y = ry;
    const o = pivotAt(x, z);
    if (o) { m.position.set(o.u + (m.position.x - o.u) * o.s[0], m.position.y * o.s[1], o.v + (m.position.z - o.v) * o.s[2]); m.scale.setScalar(o.s[1]); }
    g0.add(m);
    if (back) box('#93a0ad', w + 0.12, h + 0.12, 0.14, x, y, z, { ry });
    return m;
  };
  const twoRows = (arrow, ko, en, bg = BLUE, fg = WHITE) => (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    const left = arrow === '←', aw = H * 0.95;
    g.fillStyle = YELLOW; g.fillRect(left ? 0 : W - aw, 0, aw, H);
    g.fillStyle = NAVY; g.textAlign = 'center'; g.font = `900 ${H * 0.72}px ${FONT}`; g.fillText(arrow, left ? aw / 2 : W - aw / 2, H * 0.52);
    g.fillStyle = fg; g.textAlign = 'left';
    const x0 = (left ? aw : 0) + H * 0.22, room = W - aw - H * 0.4;
    g.font = `900 ${H * 0.4}px ${FONT}`; g.fillText('✈ ' + ko, x0, H * 0.34, room);
    g.font = `700 ${H * 0.24}px ${FONT}`; g.fillText(en, x0, H * 0.74, room);
  };
  // A sign on two posts, read by someone walking along `heading`; each row
  // points to its own place: [ko, en, target (u, v), background].
  const INTL = ['국제선', 'International', [159, 92], BLUE], DOM = ['국내선', 'Domestic', [8, 14], '#5a6673'];
  const guide = (u, v, heading, rows, y0 = 3.1) => about(u, v, () => {
    const ry = Math.atan2(-heading[0], -heading[1]), W = 5.2, H = 1.15;
    rows.forEach(([ko, en, at, bg], i) => sign(W, H, twoRows(arrowFor(heading, [at[0] - u, at[1] - v]), ko, en, bg), u, y0 + (rows.length - 1 - i) * (H + 0.08), v, ry));
    for (const s of [-1, 1]) box('#8c949c', 0.16, y0 + (rows.length - 1) * 1.25, 0.16, u + Math.cos(ry) * s * 2.1, (y0 + (rows.length - 1) * 1.25) / 2, v - Math.sin(ry) * s * 2.1);
    for (const s of [-1, 1]) { const x = u + Math.cos(ry) * s * 2.1, z = v - Math.sin(ry) * s * 2.1; walls.push(solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15)); }
  });
  const out = [0, 1]; // (you come up out of every exit walking along +v)
  guide(74.7, 62, out, [INTL, DOM]); // exit 4
  guide(98.6, 71, out, [INTL, DOM]); // exit 3
  guide(127.5, 72.8, out, [INTL], 2.85); // exit 2 (low: under the walk's roof)
  guide(92.5, 37, out, [INTL, DOM]); // exit 1
  guide(66, 34, [1, 0], [INTL]); // from the domestic terminal
  guide(-6, 34, [1, 0], [INTL]); // and from its far end

  // --- The covered walk to the international terminal -----------------------------------
  const LOW = [1, K, K]; // (as long, as wide and high as the people need)
  about(115, WALK_V, () => { for (let u = 84; u <= 146; u += 10.3) for (const s of [-1, 1]) {
    box('#e9edf1', 0.2, 3.7, 0.2, u, 1.85, WALK_V + s * 2.6);
    walls.push(solid(u - 0.15, WALK_V + s * 2.6 - 0.15, u + 0.15, WALK_V + s * 2.6 + 0.15));
  } }, LOW);
  about(115, WALK_V, () => { for (const s of [-1, 1]) { box('#e9edf1', 63.4, 0.22, 0.22, 115, 3.72, WALK_V + s * 2.6); box('#fff3cf', 62, 0.06, 0.12, 115, 3.58, WALK_V + s * 1.6, { basic: true }); } }, LOW);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 64, 12, 1, true, -0.66, 1.32).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9fd0ee', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  roof.position.set(115, 0.1, WALK_V); roof.scale.set(1, K, K);
  g0.add(roof);
  about(115, WALK_V, () => { for (let u = 84; u <= 146; u += 10.3) add('#e9edf1', new THREE.TorusGeometry(4.6, 0.07, 5, 10, 1.32).rotateZ(Math.PI / 2 - 0.66), u, 0.1, WALK_V, { ry: Math.PI / 2 }); }, LOW);
  for (const u of [88, 108, 130]) about(u, WALK_V, () => { // hanging signs: one side for those going there, the other for coming back
    sign(3.9, 0.86, twoRows('↑', '국제선', 'International'), u, 3.1, WALK_V, -Math.PI / 2);
    sign(3.9, 0.86, twoRows('↑', '국내선 · 지하철', 'Domestic · Subway', '#5a6673'), u, 3.1, WALK_V, Math.PI / 2, false);
  });

  // --- The international terminal: big letters on its roof and a dressed entrance ----------
  const letters = (ko, en) => (g, W, H) => {
    g.fillStyle = BLUE; g.fillRect(0, 0, W, H); g.fillStyle = YELLOW; g.fillRect(0, H * 0.93, W, H * 0.07);
    g.fillStyle = WHITE; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `900 ${H * 0.56}px ${FONT}`; g.fillText('✈ ' + ko, W * 0.31, H * 0.48, W * 0.54);
    g.font = `800 ${H * 0.26}px ${FONT}`; g.fillText(en, W * 0.77, H * 0.5, W * 0.4);
  };
  sign(30, 5, letters('국제선', 'INTERNATIONAL'), 164.2, l.h + 3.4, 108, -Math.PI / 2);
  sign(17, 3.6, letters('국제선', 'INTERNATIONAL'), 176, l.h + 2.7, 83, Math.PI); // seen from the exits' side
  for (const v of [96, 104, 112, 120]) box('#8c949c', 0.25, 1.2, 0.25, 164.6, l.h + 0.5, v);
  for (const u of [170, 182]) box('#8c949c', 0.25, 1.2, 0.25, u, l.h + 0.5, 83.4);
  sign(13, 1.7, (g, W, H) => {
    g.fillStyle = xmas ? '#b3142b' : NAVY; g.fillRect(0, 0, W, H);
    g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${H * 0.44}px ${FONT}`; g.fillText(xmas ? '🎅 로바니에미 산타마을 타는 곳' : '국제선 출발', W / 2, H * 0.35, W - 60);
    g.font = `700 ${H * 0.26}px ${FONT}`; g.fillText(xmas ? 'MODU AIR · Santa Claus Village, Finland · ~12/31' : 'INTERNATIONAL DEPARTURES', W / 2, H * 0.76, W - 60);
  }, 156.5, 4.45, 108, -Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) box('#e9edf1', 0.12, 1.6, 0.12, 156.9, 4.2, 108 + s * (2.5 + i * 3.4));
  flat(xmas ? '#b3142b' : BLUE, 156.4, 105.6, 163, 110.4, 0.06); // the carpet to the door
  for (const s of [-1, 1]) about(158.3, 108 + s * 2.9, () => { for (const u of [157, 159.6]) { // rope posts beside it
    add('#e2b13c', new THREE.CylinderGeometry(0.06, 0.16, 1, 8), u, 0.5, 108 + s * 2.9);
    add('#e2b13c', new THREE.SphereGeometry(0.11, 8, 6), u, 1.05, 108 + s * 2.9);
    if (u === 157) box('#8a1222', 2.6, 0.07, 0.07, u + 1.3, 0.86, 108 + s * 2.9);
  } });
  const bulbs = [];
  if (xmas) {
    for (const v of [99.5, 116.5]) about(158.3, v, () => { // two lit trees
      walls.push(solid(157.2, v - 1.1, 159.4, v + 1.1));
      add('#b8322c', new THREE.CylinderGeometry(0.6, 0.45, 0.7, 12), 158.3, 0.35, v);
      [[1.35, 1.3, 1.25], [1.05, 1.15, 2.0], [0.72, 1.0, 2.7]].forEach(([r, h, y], k) => {
        add('#1f6b45', new THREE.ConeGeometry(r, h, 10), 158.3, y, v);
        for (let i = 0; i < 8 - k; i++) { const a = (i / (8 - k)) * Math.PI * 2 + k; bulbs.push([158.3 + Math.cos(a) * r * 0.9 * K, (y - h * 0.36) * K, v + Math.sin(a) * r * 0.9 * K]); }
      });
      add('#ffd84a', new THREE.OctahedronGeometry(0.2), 158.3, 3.3, v, { basic: true });
    });
    for (let v = 92.5; v <= 123.5; v += 0.7) bulbs.push([156.6, 3.2 - Math.abs(Math.sin(v * 0.9)) * 0.22, v]); // along the canopy
  }
  for (let u = 84; u <= 146; u += 0.9) for (const s of [-1, 1]) bulbs.push([u, (3.52 - Math.abs(Math.sin(u * 0.305)) * 0.2) * K, WALK_V + s * 2.62 * K]); // and the walk
  inst(new THREE.OctahedronGeometry(0.085 * (K + 1) / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulbs, xmas ? ['#ffe08a', '#ff5a5a', '#ffe08a', '#6aff9a'] : ['#ffe9b0'], 1).castShadow = false;

  // --- The domestic terminal's doors -------------------------------------------------------
  about(8, 13.1, () => { for (let u = -12; u <= 28; u += 5) if (Math.abs(u - 8) > 1) for (const s of [-1, 1]) { box('#46657f', 2.1, 2.6, 0.14, u + s * 1.08, 1.3, 13.1); box('#e9edf1', 0.08, 1.0, 0.1, u + s * 0.2, 1.3, 13.24); } }, [1, K, 1]);
  about(8, 13.1, () => {
    box('#d4dae0', 46, 0.26, 4.2, 8, 3.1, 15.1);
    for (let u = -13; u <= 29; u += 10.5) { box('#8c949c', 0.24, 3, 0.24, u, 1.5, 16.8); walls.push(solid(u - 0.15, 16.65, u + 0.15, 16.95)); }
  }, [1, K, 0.4 + 0.6 * K]);
  about(18, 13.1, () => sign(9, 1.1, (g, W, H) => { g.fillStyle = '#5a6673'; g.fillRect(0, 0, W, H); g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.56}px ${FONT}`; g.fillText('국내선  Domestic', W / 2, H * 0.53); }, 18, 3.5, 17.25, 0), [K, K, 0.4 + 0.6 * K]);

  // --- Vehicles: taxis at the rank, limousine buses, the car park --------------------------
  // (Phones get plainer shapes: no rounded car edges, six-sided wheels and trees, chunkier hedges. Yozi 12-23 "느린 폰에서 안 무겁게".)
  const side = (pts, w) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: w - 0.16, bevelEnabled: !lowSpec, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); g.translate(0, 0, -(w - 0.16) / 2); return g; };
  // (nose to +x)
  const carBody = mergeGeometries([side([[-2.1, 0.36], [-2.15, 0.82], [-1.5, 0.94], [1.0, 0.94], [1.85, 0.8], [2.12, 0.62], [2.1, 0.36]], 1.78), side([[-1.0, 1.44], [-0.9, 1.5], [0.35, 1.5], [0.45, 1.44]], 1.5)]);
  const carGlass = side([[-1.45, 0.94], [-0.95, 1.42], [0.42, 1.42], [1.0, 0.94]], 1.52);
  const wheel = (x, z, r = 0.34) => new THREE.CylinderGeometry(r, r, 0.24, lowSpec ? 6 : 10).rotateX(Math.PI / 2).translate(x, r, z);
  const carWheels = mergeGeometries([-1.3, 1.3].flatMap((x) => [-0.8, 0.8].map((z) => wheel(x, z))));
  const carLights = mergeGeometries([-0.6, 0.6].map((z) => new THREE.BoxGeometry(0.06, 0.13, 0.36).translate(2.17, 0.68, z)));
  const taxis = SOLID.taxis.map(([u0, , u1]) => [(u0 + u1) / 2, 0.04, 27.6, 0]);
  const parked = [], COLORS = ['#f4f4f2', '#2b2f36', '#c9ced4', '#8d949c', '#f4f4f2', '#20406e', '#a3242c', '#5b6a5c'];
  for (const [v, ry] of [[69, -Math.PI / 2], [77, Math.PI / 2], [82.4, -Math.PI / 2], [89.6, Math.PI / 2]]) {
    for (let i = 0; i < 19; i++) {
      const u = 12.5 + i * 2.95;
      flat('#e9e9e4', u - 1.52, v - 2.5, u - 1.42, v + 2.5, 0.06);
      if ((i * 7 + Math.round(v)) % 10 < 7) { parked.push([u, 0.04, v, ry]); walls.push(solid(u - 0.95, v - 2.2, u + 0.95, v + 2.2)); }
    }
  }
  const cars = [...taxis, ...parked];
  const paint = inst(carBody, new THREE.MeshLambertMaterial({ color: '#ffffff' }), cars);
  paint.castShadow = false; // (a dark patch under each instead: 58 cars twice is a lot of triangles)
  for (const [u, , v, ry] of cars) { const [a, b] = ry ? [0.95, 2.2] : [2.2, 0.95]; flat('#3b3d42', u - a, v - b, u + a, v + b, 0.055); }
  { const c = new THREE.Color(); cars.forEach((_, i) => paint.setColorAt(i, c.set(i < taxis.length ? (i === 3 ? '#c9ced4' : '#ee8a3c') : COLORS[(i * 5) % COLORS.length]))); }
  inst(carGlass, lam('#2f3f4e'), cars).castShadow = false; inst(carWheels, lam('#23252a'), cars).castShadow = false; inst(carLights, new THREE.MeshBasicMaterial({ color: '#fffbe6' }), cars).castShadow = false;
  for (const [u, , v] of taxis) box('#fff4c2', 0.28, 0.2, 0.7, u - 0.3, 1.72, v, { basic: true });
  SOLID.buses.forEach(([u0, v0, u1, v1], i) => {
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, L = u1 - u0, color = i ? '#2f8fe0' : '#d9443a';
    const at = (g, c, o) => add(c, g, u, 0.04, v, o);
    at(side([[-L / 2, 0.45], [-L / 2, 3.0], [-L / 2 + 0.3, 3.25], [L / 2 - 0.5, 3.25], [L / 2 - 0.1, 2.7], [L / 2, 1.5], [L / 2, 0.45]], 2.4), '#f4f5f7');
    at(side([[-L / 2 + 0.4, 1.65], [-L / 2 + 0.4, 2.75], [L / 2 - 0.25, 2.75], [L / 2 - 0.12, 1.65]], 2.44), '#2f3f4e');
    at(side([[-L / 2 - 0.01, 1.0], [-L / 2 - 0.01, 1.35], [L / 2 + 0.01, 1.35], [L / 2 + 0.01, 1.0]], 2.44), color);
    box('#2f3f4e', 0.1, 1.3, 2.0, u1 - 0.05, 2.1, v, { rz: 0.1 });
    for (const x of [-L / 2 + 2, L / 2 - 2.2]) for (const z of [-1, 1]) at(wheel(x, z * 1.08, 0.48), '#23252a');
    for (const z of [-0.85, 0.85]) box('#fffbe6', 0.08, 0.2, 0.4, u1 + 0.02, 0.8, v + z, { basic: true });
    for (const s of [-1, 1]) sign(5, 0.5, (g, W, H) => { g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, W, H); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.8}px ${FONT}`; g.fillText('공항버스 AIRPORT BUS', W / 2, H * 0.54, W - 20); }, u, 0.76, v + s * 1.2, s > 0 ? 0 : Math.PI, false);
  });
  for (const [u0, v0, u1] of SOLID.shelters) { // the bus stops: a glass back, a roof, a bench, a lit sign
    const u = (u0 + u1) / 2;
    box('#cfe3f0', u1 - u0, 2.1, 0.08, u, 1.3, v0 + 0.2); box('#3a4654', u1 - u0 + 0.6, 0.16, 2.0, u, 2.55, v0 - 0.5);
    for (const s of [-1, 1]) box('#3a4654', 0.12, 2.5, 0.12, u + s * (u1 - u0) / 2, 1.25, v0 + 0.2);
    box('#9b6b43', u1 - u0 - 1, 0.1, 0.5, u, 0.5, v0 - 0.15);
    sign(3.4, 0.5, (g, W, H) => { g.fillStyle = '#1f7a44'; g.fillRect(0, 0, W, H); g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.62}px ${FONT}`; g.fillText('🚌 버스 Bus', W / 2, H * 0.54); }, u, 2.95, v0 - 1.4, Math.PI);
  }
  const placard = (pu, pv, text, bg, fg) => prop(pu, pv, (u, v) => { box('#8c949c', 0.12, 2.7, 0.12, u, 1.35, v); for (const ry of [0, Math.PI]) sign(2.6, 0.8, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.52}px ${FONT}`; g.fillText(text, W / 2, H * 0.54, W - 40); }, u, 3.0, v, ry); walls.push(solid(u - 0.15, v - 0.15, u + 0.15, v + 0.15)); });
  placard(17.5, 30.4, '🚕 택시 Taxi', '#f2a73a', NAVY); placard(8.8, 63.2, 'P 주차장 Parking', BLUE, WHITE);

  // --- The square: a MODU AIR plane on a pedestal, flags, beds of trees, benches, lamps -----
  add('#b9bcc0', new THREE.CylinderGeometry(5, 5.4, 0.5, 28), 36, 0.25, 46);
  add('#6f9b58', new THREE.CylinderGeometry(4.6, 4.6, 0.12, 28), 36, 0.52, 46);
  add('#d9dde1', new THREE.CylinderGeometry(0.35, 0.9, 5, 10), 36, 2.9, 46);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; add(['#e8536a', '#f2c230', '#ffffff'][i % 3], new THREE.SphereGeometry(0.3, 7, 5), 36 + Math.cos(a) * 3.9, 0.72, 46 + Math.sin(a) * 3.9); }
  ['#2f8fe0', '#ff6f5e', '#2bb39a', '#f2b632', '#8a63d2', '#2f8fe0'].forEach((c, i) => {
    const u = 23.5 + i * 5, v = 59;
    box('#d4dae0', 0.1, 7, 0.1, u, 3.5, v); walls.push(solid(u - 0.12, v - 0.12, u + 0.12, v + 0.12));
    const flag = new THREE.PlaneGeometry(2.1, 1.3, 8, 1), p = flag.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 2.4 + i) * 0.16);
    flag.computeVertexNormals();
    add(c, flag, u + 1.1, 6.2, v); // (both sides: the flush below draws double-sided)
  });
  const trees = [], hedge = [];
  for (const [u0, v0, u1, v1] of SOLID.beds) {
    about(0, 0, () => {
      box('#b4b0a8', u1 - u0, 0.45, v1 - v0, (u0 + u1) / 2, 0.22, (v0 + v1) / 2);
      box('#5c8a4c', u1 - u0 - 0.4, 0.12, v1 - v0 - 0.4, (u0 + u1) / 2, 0.46, (v0 + v1) / 2);
    }, [1, K, 1]);
    const n = Math.round((u1 - u0) / 4);
    for (let i = 0; i < n; i++) trees.push([u0 + ((i + 0.5) * (u1 - u0)) / n, 0.45, (v0 + v1) / 2, i * 1.7, 0.85 + ((i * 7 + Math.abs(Math.round(u0))) % 5) * 0.08]);
    for (let u = u0 + 0.8; u < u1 - 0.5; u += 1.15 * K) for (const s of [v0 + 0.6, v1 - 0.6]) hedge.push([u, 0.7, s, u, 1]);
    about((u0 + u1) / 2, v1, () => { box('#9b6b43', 2.6, 0.1, 0.55, (u0 + u1) / 2, 0.52, v1 + 0.45); for (const s of [-1, 1]) box('#4a4f57', 0.1, 0.5, 0.5, (u0 + u1) / 2 + s * 1.1, 0.25, v1 + 0.45); }); // a bench
  }
  about(0, 0, () => { // (the beds are where they were)
    inst(new THREE.CylinderGeometry(0.09, 0.15, 1.4, lowSpec ? 4 : 7, 1, true).translate(0, 0.7, 0), lam('#7a5640'), trees);
    inst(mergeGeometries([[1.15, 1.5, 1.7], [0.92, 1.35, 2.5], [0.62, 1.2, 3.25]].map(([r, h, y]) => new THREE.ConeGeometry(r, h, lowSpec ? 6 : 9, 1, lowSpec).translate(0, y, 0))), addSnowCover(lam('#3f7a52'), 0.8), trees);
    inst(lowSpec ? new THREE.IcosahedronGeometry(0.62, 0) : new THREE.SphereGeometry(0.55, 7, 5), addSnowCover(lam('#4f8a55'), 0.8), hedge).castShadow = false;
  }, RAW);
  for (const [pu, pv] of [[-56, 34], [-36, 46], [-14, 34], [10, 34], [26, 46], [46, 46], [64, 58], [104, 44], [126, 44], [140, 60], [90, 80.5], [112, 80.5], [142, 80.5], [157, 60], [157, 84], [157, 132], [20, 79.7], [44, 79.7], [66, 79.7]]) prop(pu, pv, (u, v) => {
    box('#59626d', 0.14, 4.6, 0.14, u, 2.3, v); box('#59626d', 1.5, 0.1, 0.14, u, 4.6, v);
    for (const s of [-1, 1]) add('#fff3cf', new THREE.SphereGeometry(0.2, 10, 8), u + s * 0.7, 4.45, v, { basic: true });
    walls.push(solid(u - 0.12, v - 0.12, u + 0.12, v + 0.12));
  });

  // --- Luggage: carts in rows by the doors, and suitcases ------------------------------------
  const cart = mergeGeometries([[0.62, 0.08, 1.0, 0, 0.22, 0], [0.62, 0.5, 0.05, 0, 0.5, -0.5], [0.66, 0.07, 0.07, 0, 1.0, -0.62], [0.05, 0.8, 0.05, -0.28, 0.62, -0.56], [0.05, 0.8, 0.05, 0.28, 0.62, -0.56]].map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)));
  const carts = [];
  for (const [u, v, ry, n] of [[-18, 16, Math.PI / 2, 8], [161.6, 90, 0, 7], [161.6, 126, 0, 7]]) {
    for (let i = 0; i < n; i++) carts.push([u + Math.sin(ry) * i * 0.42 * K, 0.03, v + Math.cos(ry) * i * 0.42 * K, ry]);
  }
  inst(cart, lam('#aeb6bf'), carts);
  const caseGeo = mergeGeometries([new THREE.BoxGeometry(0.42, 0.62, 0.26).translate(0, 0.4, 0), new THREE.BoxGeometry(0.24, 0.36, 0.03).translate(0, 0.86, -0.08)]);
  const CASES = ['#d9443a', '#2f8fe0', '#f2b632', '#2bb39a', '#8a63d2', '#2b2f36'];
  inst(caseGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), [[-47.6, 0.04, 31.4, 0.3], [-46.9, 0.04, 31.6, -0.4], [-33.4, 0.04, 31.5, 0.2], [21.7, 0.04, 30.7, 0.5], [22.4, 0.04, 31.0, 0], [157.9, 0.04, 103.6, 1.2], [158.4, 0.04, 103.2, 0.7], [24.5, 0.04, 16.2, 0.4], [-3.4, 0.04, 16.0, -0.3]], CASES);

  for (const [key, geos] of parts) {
    const basic = key[0] === '*', color = basic ? key.slice(1) : key;
    const mat = basic ? new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.receiveShadow = !lowSpec && !basic; m.castShadow = false;
    g0.add(m);
  }
  collision?.add(walls);

  // --- Travellers: some waiting, some pulling a suitcase to and from the terminals ------------
  const people = [];
  const toDoor = [[74.7, 50], [74.7, WALK_V - 0.9], [159, WALK_V - 0.9], [159, 103]];
  const WALKS = [toDoor, [...toDoor].reverse().map(([u, v]) => [u, v === WALK_V - 0.9 ? WALK_V + 1 : v]), [[127.5, 71], [127.5, WALK_V + 0.9], [158, WALK_V + 0.9], [158, 102.5]], [[12, 16], [12, 32], [92, 32], [92, 60]], [[-4, 45], [-40, 45], [-40, 33.4], [-20, 33.4], [-4, 36]]];
  const STAND = [[-46, 31.2, Math.PI], [-32.4, 31.0, Math.PI], [23.2, 30.6, Math.PI], [25, 30.9, 2.6], [158.6, 102.6, 0.4], [44, 50, -2.2], [16.5, 16.2, 0]];
  const suitcase = (c) => { const m = new THREE.Mesh(caseGeo, lam(c)); m.position.set(0.45, 0, -0.42); m.rotation.x = -0.35; return m; };
  if (randomLook) {
    const person = (u, v, extra) => { const ch = createCharacter(randomLook()), [x, z] = world(...spotAt(u, v)); ch.root.position.set(x, 0.03, z); scene.add(ch.root); people.push({ ch, ...extra }); return ch; };
    for (const [u, v, a] of STAND) person(u, v, {}).root.rotation.y = a + g0.rotation.y;
    (lowSpec ? WALKS.slice(0, 2) : WALKS).forEach((path, i) => person(...path[0], { path, i: 1, dir: 1, speed: (1.5 + (i % 3) * 0.2) * PACE_K, wait: i * 1.5 }).root.add(suitcase(CASES[i])));
  }
  const update = (p, dt) => {
    const near = Math.hypot(p.x - l.x, p.z - l.z) < 260, seen = lowSpec ? 45 : 90; // (a person is ~5,000 triangles: only those close enough to make out)
    for (const q of people) {
      const far = Math.hypot(p.x - q.ch.root.position.x, p.z - q.ch.root.position.z);
      q.ch.root.visible = near && far < seen;
      if (!near) continue;
      let moving = false;
      if (q.path) {
        if (q.wait > 0) q.wait -= dt;
        else {
          const [tx, tz] = world(...q.path[q.i]), r = q.ch.root, dx = tx - r.position.x, dz = tz - r.position.z, d = Math.hypot(dx, dz), step = q.speed * dt;
          if (d <= step + 0.05) {
            if (q.i + q.dir < 0 || q.i + q.dir >= q.path.length) { q.dir *= -1; q.wait = 5; }
            q.i += q.dir;
          } else {
            r.position.x += (dx / d) * step; r.position.z += (dz / d) * step; moving = true;
            const turn = Math.atan2(dx, dz) - r.rotation.y;
            r.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
          }
        }
      }
      if (far < seen) q.ch.animate(dt, moving ? q.speed / 12 : 0);
    }
  };
  return { update, people, monument: [36, 46] };
}
