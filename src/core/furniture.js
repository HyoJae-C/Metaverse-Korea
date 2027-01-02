// Furniture for decorating your home: a small catalogue of low-poly pieces.
// Each piece has a footprint (w × d metres, before rotation) used for
// collision, and chairs and sofas have a seat you can sit on.
import { PLUSHIES } from './plushies.js';
import * as THREE from 'three';
import { matCache, addBox } from './three-kit.js';
import { SHOP_FURNITURE as SHOP_PIECES, HAMMOCK_HOOK } from './furniture-list.js';
import { APPLIANCE_KIND } from './appliances.js';
import { PARTITIONS } from './partitions.js';
import { TVS, TV_IDS, wallTvs } from './tv-pieces.js';
import { PILLOW_TO_SPOT } from './lie-spot.js';
import { isBodyPillow, BED_TOPS } from './body-pillow.js';
// The furniture shops' pieces, with the room dividers (core/partitions.js)
// and the big TVs (core/tv-pieces.js).
const SHOP_FURNITURE = [...SHOP_PIECES, ...PARTITIONS, ...TVS];
import { TANKS, buildTank } from './fish-tank-pieces.js';
import { photoOfFrame } from './ride-photos.js';
import { FRAME_IDS, framePieces, framedPiece, isDeskFrame } from './photo-frames.js';
import { PLANTS, THEME_PLANTS, PLANT_IDS } from './house-plants.js';
import { BOARD_SETS, BOARD_SET_IDS } from './board-game-sets.js';
import { CHANDELIERS, hangs } from './chandeliers.js';
import { COVER_IDS, windowCovers } from './window-covers.js';
import { EGG_HOOK, FUN_SEATS, WINTER_LIT, WINTER_SEATS, WINTER_TIMED } from './furniture-list.js';
import { XMAS_PIECES } from './xmas-decor.js';
import { REWARD_PIECES } from './level-rewards.js';

export { PLANT_IDS, BOARD_SET_IDS };
export { hangs, hangY } from './chandeliers.js';

const mat = matCache();

const box = (g, sx, sy, sz, x, y, z, c) => addBox(g, mat, sx, sy, sz, x, y, z, c);

const glows = {};
const glow = (c) => (glows[c] ||= new THREE.MeshBasicMaterial({ color: c }));
function part(g, geo, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function neonText(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#1b1a24'; x.fillRect(0, 0, 256, 96);
  x.font = 'bold 56px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = color; x.shadowBlur = 18; x.fillStyle = '#ffffff';
  x.fillText(text, 128, 52); x.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t });
}
// [id, emoji, footprint [w, d], name, build]
const LAMPS = [
  ['lamp-hanji', '🏮', [0.6, 0.6], { en: 'Round hanji lamp', ko: '둥근 한지 조명', ja: '丸い韓紙ランプ', zh: '圆形韩纸灯' }, (g) => {
    for (const a of [0, 2.1, 4.2]) part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), '#8a5a3a', Math.cos(a) * 0.16, 0.18, Math.sin(a) * 0.16).rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    part(g, new THREE.SphereGeometry(0.32, 16, 12), glow('#fff1cf'), 0, 0.68, 0);
    for (const y of [0.52, 0.68, 0.84]) part(g, new THREE.TorusGeometry(Math.sqrt(0.32 ** 2 - (y - 0.68) ** 2) + 0.005, 0.008, 4, 24).rotateX(Math.PI / 2), '#b58a5a', 0, y, 0);
  }],
  ['lamp-corong', '🏮', [0.5, 0.5], { en: 'Cheongsachorong lantern stand', ko: '청사초롱 스탠드', ja: '青紗提灯スタンド', zh: '青纱灯笼立灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.18, 0.2, 0.05, 12), '#5a3a20', 0, 0.025, 0);
    part(g, new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6), '#5a3a20', 0, 0.8, 0);
    part(g, new THREE.BoxGeometry(0.4, 0.03, 0.03), '#5a3a20', 0.18, 1.58, 0);
    part(g, new THREE.CylinderGeometry(0.15, 0.15, 0.32, 12), glow('#ff5a4a'), 0.34, 1.2, 0);
    for (const y of [1.39, 1.01]) part(g, new THREE.CylinderGeometry(0.155, 0.155, 0.07, 12), glow('#4a7ad8'), 0.34, y, 0);
    part(g, new THREE.ConeGeometry(0.1, 0.1, 8), '#d9a93a', 0.34, 1.47, 0);
  }],
  ['lamp-lotus', '🪷', [0.5, 0.5], { en: 'Lotus lamp', ko: '연꽃 조명', ja: '蓮の花ランプ', zh: '莲花灯' }, (g) => {
    const petal = new THREE.SphereGeometry(0.12, 8, 6).scale(0.5, 1, 0.2).translate(0, 0.12, 0);
    for (const [k, r, tilt, c] of [[8, 0.12, 0.8, '#ff8fb8'], [6, 0.06, 0.35, '#ffc2d8']]) for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2, m = part(g, petal, glow(c), Math.cos(a) * r, 0.05, Math.sin(a) * r);
      m.rotation.set(0, -a + Math.PI / 2, 0); m.rotateX(tilt);
    }
    part(g, new THREE.CylinderGeometry(0.06, 0.05, 0.08, 10), glow('#ffd24a'), 0, 0.12, 0);
    part(g, new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), '#5fae5a', 0, 0.02, 0);
  }],
  ['lamp-moon', '🌕', [0.5, 0.5], { en: 'Moon lamp', ko: '달 조명', ja: '月のランプ', zh: '月亮灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.16, 0.18, 0.08, 16), '#a0703a', 0, 0.04, 0);
    part(g, new THREE.SphereGeometry(0.26, 20, 14), glow('#fff3b8'), 0, 0.34, 0);
    for (const [x, y, z, r] of [[0.1, 0.42, 0.2, 0.05], [-0.12, 0.3, 0.2, 0.04], [0.02, 0.24, 0.24, 0.03]]) part(g, new THREE.SphereGeometry(r, 8, 6), glow('#efd98a'), x, y, z);
  }],
  ['lamp-mushroom', '🍄', [0.4, 0.4], { en: 'Mushroom table lamp', ko: '버섯 무드등', ja: 'きのこのテーブルランプ', zh: '蘑菇台灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.06, 0.09, 0.3, 12), '#f4ead8', 0, 0.15, 0);
    part(g, new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow('#ff7a6b'), 0, 0.28, 0);
    for (const [x, z] of [[0.08, 0.1], [-0.1, 0.04], [0.02, -0.12], [0.12, -0.04]]) part(g, new THREE.SphereGeometry(0.025, 6, 4), glow('#ffffff'), x, 0.28 + Math.sqrt(Math.max(0, 0.04 - x * x - z * z)), z);
  }],
  ['lamp-star', '⭐', [0.4, 0.4], { en: 'Star night light', ko: '별 수면등', ja: '星のナイトライト', zh: '星星小夜灯' }, (g) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.1 : 0.24; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    part(g, new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), glow('#ffe066'), 0, 0.3, -0.04);
    part(g, new THREE.BoxGeometry(0.3, 0.06, 0.18), '#f4ead8', 0, 0.03, 0);
  }],
  ['lamp-neon-heart', '💗', [0.6, 0.3], { en: 'Neon heart sign', ko: '네온 하트 사인', ja: 'ネオンハートサイン', zh: '霓虹爱心灯牌' }, (g) => {
    part(g, new THREE.BoxGeometry(0.5, 0.04, 0.2), '#2b2b31', 0, 0.02, 0);
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.2); heart.bezierCurveTo(-0.32, 0.02, -0.18, 0.26, 0, 0.1); heart.bezierCurveTo(0.18, 0.26, 0.32, 0.02, 0, -0.2);
    const pts = heart.getPoints(40).map((p) => new THREE.Vector3(p.x, p.y, 0));
    part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, 0.02, 6, true), glow('#ff4fa3'), 0, 0.36, 0);
    part(g, new THREE.BoxGeometry(0.6, 0.55, 0.02), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }), 0, 0.33, -0.03);
  }],
  ['lamp-neon-hi', '💬', [0.7, 0.25], { en: 'Neon “안녕” sign', ko: '네온 “안녕” 사인', ja: 'ネオン「アンニョン」サイン', zh: '霓虹“안녕”灯牌' }, (g) => {
    part(g, new THREE.BoxGeometry(0.7, 0.04, 0.2), '#2b2b31', 0, 0.02, 0);
    part(g, new THREE.BoxGeometry(0.68, 0.26, 0.03), neonText('안녕', '#4fe3ff'), 0, 0.2, 0);
  }],
  ['lamp-tube', '🌈', [0.35, 0.35], { en: 'Rainbow LED tube lamp', ko: '무지개 LED 튜브등', ja: '虹色LEDチューブライト', zh: '彩虹LED灯管' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.12, 0.14, 0.05, 12), '#2b2b31', 0, 0.025, 0);
    const cols = ['#ff5a5f', '#ff9f40', '#ffd93d', '#6bcb77', '#4d96ff', '#b983ff'];
    cols.forEach((c, i) => part(g, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), glow(c), 0, 0.16 + i * 0.22, 0));
  }],
  ['lamp-desk', '💡', [0.4, 0.4], { en: 'Retro desk lamp', ko: '레트로 책상 스탠드', ja: 'レトロなデスクランプ', zh: '复古台灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.13, 0.15, 0.04, 14), '#2f6f6a', 0, 0.02, 0);
    part(g, new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), '#2f6f6a', 0.05, 0.2, 0).rotation.z = -0.3;
    part(g, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), '#2f6f6a', 0.02, 0.48, 0).rotation.z = 0.6;
    const head = part(g, new THREE.ConeGeometry(0.1, 0.14, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#2f6f6a', side: THREE.DoubleSide }), -0.12, 0.58, 0);
    head.rotation.z = 2.4;
    part(g, new THREE.SphereGeometry(0.045, 8, 6), glow('#fff2c4'), -0.15, 0.55, 0);
  }],
  ['lamp-arc', '🛋️', [0.6, 0.6], { en: 'Brass arc floor lamp', ko: '황동 아크 플로어 램프', ja: '真鍮のアーチ型フロアランプ', zh: '黄铜弧形落地灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.18, 0.2, 0.06, 16), '#3a3a3a', 0, 0.03, 0);
    const arc = new THREE.CatmullRomCurve3([[0, 0.05], [0, 1.1], [0.12, 1.55], [0.45, 1.72], [0.72, 1.6]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    part(g, new THREE.TubeGeometry(arc, 32, 0.018, 6), '#c9a227');
    part(g, new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c9a227', side: THREE.DoubleSide }), 0.74, 1.45, 0);
    part(g, new THREE.SphereGeometry(0.07, 8, 6), glow('#fff2c4'), 0.74, 1.44, 0);
  }],
  ['lamp-lava', '🫧', [0.35, 0.35], { en: 'Lava lamp', ko: '라바 램프', ja: 'ラバランプ', zh: '熔岩灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.06, 0.12, 0.16, 12), '#c0c4ca', 0, 0.08, 0);
    part(g, new THREE.CylinderGeometry(0.07, 0.1, 0.38, 14), new THREE.MeshBasicMaterial({ color: '#b983ff', transparent: true, opacity: 0.75 }), 0, 0.35, 0);
    for (const [y, r] of [[0.26, 0.05], [0.4, 0.035], [0.48, 0.03]]) part(g, new THREE.SphereGeometry(r, 8, 6), glow('#ff7a3d'), 0.01, y, 0);
    part(g, new THREE.CylinderGeometry(0.03, 0.06, 0.08, 12), '#c0c4ca', 0, 0.58, 0);
  }],
  ['lamp-string', '✨', [0.9, 0.3], { en: 'Fairy light arch', ko: '전구 줄조명 아치', ja: '電球ガーランドのアーチ', zh: '串灯拱门' }, (g) => {
    for (const x of [-0.42, 0.42]) part(g, new THREE.CylinderGeometry(0.015, 0.015, 1.1, 5), '#8a5a3a', x, 0.55, 0);
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI, x = -Math.cos(a) * 0.42, y = 1.1 + Math.sin(a) * 0.22;
      part(g, new THREE.SphereGeometry(0.03, 6, 4), glow(['#fff2c4', '#ffd2a8', '#fff9e0'][i % 3]), x, y, 0);
    }
    part(g, new THREE.BoxGeometry(0.9, 0.04, 0.2), '#8a5a3a', 0, 0.02, 0);
  }],
  ['lamp-bulb', '💡', [0.4, 0.4], { en: 'Big Edison bulb lamp', ko: '대형 에디슨 전구 램프', ja: '大きなエジソン電球ランプ', zh: '大号爱迪生灯泡灯' }, (g) => {
    part(g, new THREE.CylinderGeometry(0.1, 0.12, 0.08, 12), '#5a3a20', 0, 0.04, 0);
    part(g, new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12), '#c9a227', 0, 0.13, 0);
    part(g, new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.6 }), 0, 0.34, 0);
    part(g, new THREE.TorusGeometry(0.05, 0.008, 4, 12), glow('#ff9a3d'), 0, 0.34, 0);
  }],
  ['lamp-candle', '🕯️', [0.35, 0.35], { en: 'Candle lantern', ko: '캔들 랜턴', ja: 'キャンドルランタン', zh: '烛台灯笼' }, (g) => {
    part(g, new THREE.BoxGeometry(0.26, 0.04, 0.26), '#2b2b31', 0, 0.02, 0);
    for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) part(g, new THREE.BoxGeometry(0.02, 0.34, 0.02), '#2b2b31', x, 0.21, z);
    part(g, new THREE.BoxGeometry(0.24, 0.32, 0.24), new THREE.MeshBasicMaterial({ color: '#fff4d8', transparent: true, opacity: 0.35 }), 0, 0.21, 0);
    part(g, new THREE.ConeGeometry(0.18, 0.1, 4).rotateY(Math.PI / 4), '#2b2b31', 0, 0.43, 0);
    part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), '#fff6e6', 0, 0.09, 0);
    part(g, new THREE.SphereGeometry(0.025, 6, 4).scale(1, 1.6, 1), glow('#ffb347'), 0, 0.17, 0);
  }],
  // Chandeliers that hang from the ceiling (core/chandeliers.js).
  ...CHANDELIERS.map(([id, emoji, size, name, make]) => [id, emoji, size, name, (g) => make(g, (geo, m, x, y, z) => part(g, geo, m, x, y, z), glow)]),
];
export const LAMP_IDS = LAMPS.map((l) => [l[0], l[1], l[3]]);
// The shop pieces' seat field (furniture-shop.js) as FURNITURE fields.
// hammock: one lies down; vanity: one sits on the stool in front, facing the mirror;
// dining: a chair each side of a table, facing it (facing: the chairs' distance from the middle).
const SEAT_KIND = { true: { seat: true }, 2: { seat: 2 }, floor: { seat: 2, floor: true }, bed: { lie: 2, pillow: -0.745 }, hammock: { lie: 1, pillow: -0.62 }, vanity: { seat: true, seatAt: 0.2, faceMirror: true }, dining: { seat: 2, facing: 0.58 }, ...WINTER_SEATS, ...FUN_SEATS };
export const SHOP_FURNITURE_IDS = [...SHOP_FURNITURE.map((f) => [f[0], f[1], f[4]]), ...COVER_IDS, ...FRAME_IDS]; // (and the blinds and curtains: core/window-covers.js)
export const TANK_IDS = TANKS.map((t) => [t.id, t.emoji, t.name]);

// How the shops' pieces are drawn, by id: core/furniture-shop.js puts them
// here when the rooms load (core/interior.js); nothing is drawn before that.
const builds = {};
export const addBuilds = (more) => { Object.assign(builds, more); };

export const FURNITURE = [
  // The free basics every home starts with are worn hand-me-downs: faded,
  // stained, patched and a little crooked, so the furniture shops on
  // Euljiro have something to replace (Yozi 2026-11-16). Ids stay the same,
  // so rooms already decorated keep their pieces.
  { id: 'bed', emoji: '🛏️', size: [1.6, 2.1], lie: 2, pillow: -0.75, name: { en: 'Old bed', ko: '낡은 침대', ja: '古いベッド', zh: '旧床' },
    build(g) {
      box(g, 1.6, 0.35, 2.1, 0, 0.18, 0, '#a99278');
      box(g, 1.5, 0.15, 2.0, 0, 0.42, 0, '#e8e2d4'); // yellowed mattress
      box(g, 1.52, 0.05, 1.3, 0, 0.5, 0.33, '#9fb0b8'); // faded blanket (a little wider than the mattress: no shared faces)
      box(g, 0.32, 0.055, 0.3, 0.42, 0.5, 0.55, '#c9a46a'); // a patch sewn on
      box(g, 0.6, 0.1, 0.35, -0.3, 0.55, -0.75, '#e6dcc6'); // flat pillow
      box(g, 1.62, 0.8, 0.1, 0, 0.4, -1.03, '#8a6e52'); // headboard
      box(g, 0.5, 0.04, 0.11, 0.5, 0.62, -1.03, '#6e5640').rotation.z = 0.2; // a cracked board
    } },
  { id: 'sofa', emoji: '🛋️', size: [1.8, 0.8], seat: 2, name: { en: 'Old sofa', ko: '낡은 소파', ja: '古いソファ', zh: '旧沙发' },
    build(g) {
      box(g, 1.8, 0.36, 0.8, 0, 0.18, 0, '#b3877a');
      box(g, 1.8, 0.5, 0.2, 0, 0.55, -0.3, '#b3877a');
      // The arms stand 1 cm proud of the seat and back on every side: faces
      // in the same plane flicker (z-fighting, Yozi 2026-11-25).
      for (const s of [-1, 1]) box(g, 0.19, 0.5, 0.82, 0.815 * s, 0.33, 0, '#9e766a');
      box(g, 0.5, 0.03, 0.45, -0.4, 0.37, 0.05, '#8c9c7a'); // a mismatched patch
      box(g, 0.08, 0.06, 0.08, 0.5, 0.39, 0.1, '#e8dcc0'); // stuffing poking out
      box(g, 0.3, 0.012, 0.22, 0.35, 0.367, -0.05, '#8f6a5e'); // a stain
    } },
  { id: 'chair', emoji: '🪑', size: [0.5, 0.5], seat: true, name: { en: 'Creaky chair', ko: '삐걱이는 의자', ja: 'きしむ椅子', zh: '吱呀作响的椅子' },
    build(g) {
      box(g, 0.45, 0.06, 0.45, 0, 0.35, 0, '#c4a37e');
      box(g, 0.45, 0.5, 0.06, 0, 0.62, -0.2, '#c4a37e').rotation.z = 0.05; // leans a little
      for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) box(g, 0.05, 0.33, 0.05, x, 0.16, z, '#7a5a40');
      box(g, 0.07, 0.08, 0.07, 0.18, 0.12, 0.18, '#d8c8a0'); // taped-up leg
    } },
  { id: 'table', emoji: '🍽️', size: [1.2, 0.8], name: { en: 'Wobbly table', ko: '흔들리는 테이블', ja: 'ぐらつくテーブル', zh: '摇晃的桌子' },
    build(g) {
      box(g, 1.2, 0.06, 0.8, 0, 0.62, 0, '#a8866a');
      for (const x of [-0.52, 0.52]) for (const z of [-0.32, 0.32]) box(g, 0.07, 0.6, 0.07, x, 0.3, z, '#7a5a40');
      box(g, 0.12, 0.04, 0.1, 0.52, 0.02, 0.32, '#e8e0cc'); // folded paper under one leg
      for (const [x, z] of [[-0.3, 0.1], [0.2, -0.15]]) box(g, 0.16, 0.004, 0.16, x, 0.652, z, '#8f6f55'); // cup rings
    } },
  { id: 'desk', emoji: '💻', size: [1.2, 0.6], name: { en: 'Old desk', ko: '낡은 책상', ja: '古い机', zh: '旧书桌' },
    build(g) {
      box(g, 1.2, 0.06, 0.6, 0, 0.68, 0, '#ddd6c6');
      for (const s of [-1, 1]) box(g, 0.06, 0.66, 0.58, 0.56 * s, 0.33, 0, '#c4bcaa');
      box(g, 0.45, 0.03, 0.3, 0, 0.72, 0.05, '#4a4f5a'); // an old laptop
      box(g, 0.45, 0.3, 0.02, 0, 0.87, -0.1, '#4a4f5a');
      box(g, 0.22, 0.004, 0.1, -0.38, 0.712, 0.12, '#7aa0c8'); // stickers
      box(g, 0.12, 0.004, 0.12, -0.42, 0.712, -0.08, '#e8a0a0');
    } },
  { id: 'shelf', emoji: '📚', size: [1.0, 0.35], name: { en: 'Old bookshelf', ko: '낡은 책장', ja: '古い本棚', zh: '旧书架' },
    build(g) {
      box(g, 1.0, 1.6, 0.35, 0, 0.8, 0, '#8a6e52');
      const colors = ['#b87a6e', '#7d93a8', '#c9b07a', '#8aa08e', '#998aa8'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        if ((i + r * 2) % 5 === 4) continue; // a few gaps
        const b = box(g, 0.1, 0.32, 0.25, -0.33 + i * 0.13, 0.3 + r * 0.5, 0.06, colors[(i + r) % colors.length]);
        if ((i + r) % 4 === 3) b.rotation.z = 0.25; // a book leaning over
      }
    } },
  { id: 'tv', emoji: '📺', size: [1.2, 0.45], tv: true, name: { en: 'Old TV', ko: '낡은 TV', ja: '古いテレビ', zh: '旧电视' },
    build(g) {
      box(g, 1.2, 0.45, 0.45, 0, 0.23, 0, '#ddd6c6');
      box(g, 1.1, 0.62, 0.05, 0, 0.82, -0.05, '#2b2c30');
      box(g, 1.02, 0.54, 0.01, 0, 0.82, -0.02, '#56606e').userData.screen = true; // a dim screen (the news when it's on: game/tv.js)
      box(g, 0.5, 0.012, 0.004, 0.18, 0.95, -0.013, '#8a929e').rotation.z = -0.5; // a crack
    } },
  { id: 'lamp', emoji: '💡', size: [0.4, 0.4], name: { en: 'Old floor lamp', ko: '낡은 스탠드', ja: '古いフロアランプ', zh: '旧落地灯' },
    build(g) {
      box(g, 0.35, 0.04, 0.35, 0, 0.02, 0, '#4a3f35');
      box(g, 0.04, 1.4, 0.04, 0, 0.72, 0, '#4a3f35');
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 14),
        new THREE.MeshBasicMaterial({ color: '#e8d6a8' })); // a yellowed shade
      shade.position.set(0.03, 1.5, 0);
      shade.rotation.z = -0.18; // sits crooked
      g.add(shade);
    } },
  { id: 'plant', emoji: '🪴', size: [0.5, 0.5], name: { en: 'Droopy plant', ko: '시든 화분', ja: 'しおれた鉢植え', zh: '蔫了的盆栽' },
    build(g) {
      box(g, 0.4, 0.4, 0.4, 0, 0.2, 0, '#a8866a');
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), mat('#a8b86a'));
      leaf.position.set(0.06, 0.74, 0);
      leaf.scale.set(1, 0.75, 1); // drooping
      g.add(leaf);
      box(g, 0.08, 0.02, 0.06, 0.24, 0.41, 0.12, '#b89a5a'); // a fallen leaf
    } },
  { id: 'rug', emoji: '🟫', size: [2.0, 1.4], walkable: true, name: { en: 'Worn rug', ko: '닳은 러그', ja: 'すり切れたラグ', zh: '磨旧的地毯' },
    build(g) {
      box(g, 2.0, 0.02, 1.4, 0, 0.012, 0, '#cdb89e');
      box(g, 1.7, 0.022, 1.1, 0, 0.014, 0, '#b89a78');
      box(g, 0.5, 0.024, 0.35, 0.35, 0.015, 0.1, '#c8b49a'); // a bare patch
    } },
  // The Euljiro basement escape room's keepsake (game/escape-room.js): a
  // framed proof sheet, only for those who got out. Never sold.
  { id: 'escape-press-proof', emoji: '📜', item: 'escape-press-proof', size: [0.5, 0.26], name: { en: 'Euljiro Basement proof sheet', ko: '을지로 지하실 교정쇄 액자', ja: '乙支路地下室の校正刷り額', zh: '乙支路地下室校样画框' },
    build(g) {
      const f = new THREE.Group();
      f.position.set(0, 0.36, 0.02);
      f.rotation.x = -0.14;
      g.add(f);
      box(f, 0.46, 0.62, 0.03, 0, 0, 0, '#2b2c30'); // a black frame
      box(f, 0.4, 0.56, 0.005, 0, 0, 0.017, '#efe7d2'); // the sheet
      box(f, 0.3, 0.07, 0.004, 0, 0.19, 0.02, '#2a2d31'); // a headline in lead type
      for (const [x, c] of [[-0.1, '#22b8cf'], [0, '#e64980'], [0.1, '#fcc419']]) box(f, 0.09, 0.09, 0.004, x, 0.04, 0.02, c); // the three inks
      for (const y of [-0.08, -0.13, -0.18]) box(f, 0.3, 0.015, 0.004, 0, y, 0.02, '#8a8478');
      box(g, 0.04, 0.5, 0.03, 0, 0.25, -0.1, '#2b2c30').rotation.x = 0.35; // the stand at the back
      box(g, 0.4, 0.02, 0.08, 0, 0.01, 0.02, '#2b2c30');
    } },
  // Night at the Shrine's keepsake: a framed charm, yellow paper and red ink (a made-up charm, no real one's words).
  { id: 'escape-shaman-charm', emoji: '🧧', item: 'escape-shaman-charm', size: [0.4, 0.26], name: { en: 'Night at the Shrine charm frame', ko: '신당의 밤 부적 액자', ja: '神堂の夜 お札の額', zh: '神堂之夜 符纸画框' },
    build(g) {
      const f = new THREE.Group();
      f.position.set(0, 0.36, 0.02);
      f.rotation.x = -0.14;
      g.add(f);
      box(f, 0.32, 0.62, 0.03, 0, 0, 0, '#3a2a1e'); // a dark wood frame
      box(f, 0.26, 0.56, 0.005, 0, 0, 0.017, '#e9c75a'); // the yellow paper
      for (const [y, w] of [[0.2, 0.16], [0.1, 0.04], [0.02, 0.18], [-0.08, 0.06], [-0.18, 0.14]]) box(f, w, 0.03, 0.004, 0, y, 0.02, '#c0392b'); // red strokes
      box(f, 0.03, 0.42, 0.004, 0, 0.0, 0.021, '#c0392b');
      box(g, 0.04, 0.5, 0.03, 0, 0.25, -0.1, '#3a2a1e').rotation.x = 0.35;
      box(g, 0.3, 0.02, 0.08, 0, 0.01, 0.02, '#3a2a1e');
    } },
  // The Hongdae escape room's keepsake: the band's last setlist, signed, in a frame.
  { id: 'escape-hongdae-setlist', emoji: '🎸', item: 'escape-hongdae-setlist', size: [0.5, 0.26], name: { en: 'Signed setlist, The Last Show', ko: '「마지막 공연」 사인 세트리스트 액자', ja: '「ラストショー」サイン入りセットリスト額', zh: '「最后一场演出」签名歌单画框' },
    build(g) {
      const f = new THREE.Group();
      f.position.set(0, 0.36, 0.02);
      f.rotation.x = -0.14;
      g.add(f);
      box(f, 0.46, 0.62, 0.03, 0, 0, 0, '#1c1c22'); // a black frame
      box(f, 0.4, 0.56, 0.005, 0, 0, 0.017, '#f6f1e4'); // the setlist
      box(f, 0.3, 0.06, 0.004, 0, 0.2, 0.02, '#ff2e8a'); // CLUB dB
      for (let i = 0; i < 6; i++) box(f, 0.06, 0.04, 0.004, -0.1, 0.11 - i * 0.055, 0.02, ['#ffd23f', '#3b6cff', '#e5484d', '#3fd07a', '#9b5de5', '#2fd6e0'][i]); // six songs, as pictures
      for (const [x, y, c] of [[0.06, -0.08, '#3b6cff'], [0.12, -0.14, '#e5484d'], [0.04, -0.18, '#1c1c22'], [0.13, -0.21, '#9b5de5']]) box(f, 0.1, 0.012, 0.004, x, y, 0.021, c).rotation.z = 0.3; // four signatures
      box(g, 0.04, 0.5, 0.03, 0, 0.25, -0.1, '#1c1c22').rotation.x = 0.35; // the stand at the back
      box(g, 0.4, 0.02, 0.08, 0, 0.01, 0.02, '#1c1c22');
    } },
  // The Seongsu pop-up escape room's keepsake: the golden BORI on a pink stand. Never sold.
  { id: 'escape-golden-bori', emoji: '🏆', item: 'escape-golden-bori', size: [0.34, 0.34], name: { en: 'Golden BORI figure', ko: '황금 보리 피규어', ja: '黄金のボリ フィギュア', zh: '黄金波利公仔' },
    build(g) {
      part(g, new THREE.CylinderGeometry(0.16, 0.17, 0.08, 20), '#ff9ec4', 0, 0.04, 0); // the stand
      const gold = '#f1c232';
      part(g, new THREE.SphereGeometry(0.11, 16, 12), gold, 0, 0.19, 0); // body
      part(g, new THREE.SphereGeometry(0.09, 16, 12), gold, 0, 0.34, 0.02); // head
      for (const s of [-1, 1]) part(g, new THREE.SphereGeometry(0.035, 10, 8), gold, s * 0.065, 0.42, 0).scale.set(1, 1.7, 0.6); // ears
      part(g, new THREE.SphereGeometry(0.018, 8, 6), '#3a2c25', 0, 0.33, 0.105); // nose
      for (const s of [-1, 1]) part(g, new THREE.SphereGeometry(0.012, 8, 6), '#3a2c25', s * 0.035, 0.36, 0.095); // eyes
      box(g, 0.14, 0.02, 0.005, 0, 0.06, 0.168, '#fff6f8'); // a little plate: LIMITED
    } },
  // The gallery's second hall's keepsake: the stone on its cushion under glass, the scroll behind it.
  // The secret study's keepsake: the doctor's bookcase (a cornice, brass finials, five shelves of books, one book out a finger and tied in gold thread). Never sold.
  { id: 'escape-study-bookcase', emoji: '📚', item: 'escape-study-bookcase', size: [1.1, 0.4], name: { en: 'Secret bookcase', ko: '비밀 책장', ja: '秘密の本棚', zh: '秘密书柜' },
    build(g) {
      box(g, 1.1, 2.0, 0.1, 0, 1.0, -0.13, '#5a3a22'); box(g, 0.98, 1.78, 0.01, 0, 1.03, -0.075, '#2a1a0e'); // the case's back, dark inside
      for (const sx of [-1, 1]) box(g, 0.06, 2.0, 0.26, sx * 0.52, 1.0, 0.05, '#5a3a22'); // its sides
      box(g, 1.2, 0.07, 0.42, 0, 2.035, 0, '#3b2414'); box(g, 1.14, 0.04, 0.4, 0, 1.98, 0, '#7d5532'); box(g, 1.16, 0.12, 0.4, 0, 0.06, 0, '#3b2414'); // cornice, plinth
      for (const sx of [-1, 1]) { box(g, 0.08, 1.8, 0.05, sx * 0.52, 1.03, 0.17, '#7d5532'); part(g, new THREE.SphereGeometry(0.035, 10, 8), '#c9a23f', sx * 0.52, 2.1, 0.16); }
      const cols = ['#b5302a', '#2f4f9a', '#2f6a4a', '#d9a82e', '#d9742a', '#6a3f8a', '#3a3a40', '#7a5a2a'];
      let n = 0, tied = false;
      for (let r = 0; r < 5; r++) {
        box(g, 0.98, 0.025, 0.25, 0, 0.16 + r * 0.36, 0.045, '#7d5532');
        for (let x = -0.47; x < 0.44;) {
          const t = 0.045 + ((n * 7) % 5) * 0.012, h = 0.22 + ((n * 5) % 4) * 0.028, secret = r === 2 && !tied && n % 9 === 4;
          if (secret) tied = true;
          box(g, t, h, 0.2, x + t / 2, 0.175 + r * 0.36 + h / 2, secret ? 0.09 : 0.05, secret ? '#efe6cf' : cols[n % cols.length]);
          if (secret) { box(g, t + 0.006, 0.012, 0.206, x + t / 2, 0.175 + r * 0.36 + h * 0.6, 0.09, '#c9a23f'); part(g, new THREE.TorusGeometry(0.014, 0.005, 6, 10), '#c9a23f', x + t / 2, 0.175 + r * 0.36 + h * 0.6, 0.198); }
          x += t + 0.004; n++;
        }
      }
    } },
  // The Steel Prison escape room's keepsake: the spoon from cell 304, its tip ground flat, in a small frame. Never sold.
  { id: 'escape-prison-spoon', emoji: '🥄', item: 'escape-prison-spoon', size: [0.4, 0.12], name: { en: 'The spoon from cell 304', ko: '304호 숟가락 액자', ja: '304号室のスプーン', zh: '304号牢房的勺子' },
    build(g) {
      box(g, 0.34, 0.26, 0.03, 0, 0.13, 0, '#20324a'); box(g, 0.3, 0.22, 0.006, 0, 0.13, 0.016, '#e8e3d2');
      box(g, 0.03, 0.12, 0.06, 0, 0.06, -0.04, '#20324a'); // the stand behind it
      box(g, 0.16, 0.012, 0.006, -0.03, 0.13, 0.021, '#c9cfd3'); box(g, 0.05, 0.03, 0.006, 0.07, 0.13, 0.021, '#c9cfd3'); // the spoon, its bowl flat
      box(g, 0.1, 0.02, 0.004, 0, 0.055, 0.021, '#c9a23f'); // its brass plate: 304
    } },
  // The Midnight Masquerade's keepsake: the silver half mask with its purple plume, on a gold stand. Never sold.
  { id: 'escape-masque-mask', emoji: '🎭', item: 'escape-masque-mask', size: [0.36, 0.16], name: { en: 'The silver mask of midnight', ko: '자정의 은빛 가면', ja: '真夜中の銀の仮面', zh: '午夜的银色面具' },
    build(g) {
      box(g, 0.2, 0.02, 0.12, 0, 0.01, 0, '#d4af37'); box(g, 0.02, 0.16, 0.02, 0, 0.09, 0, '#d4af37'); // the stand
      box(g, 0.3, 0.09, 0.02, 0, 0.2, 0.01, '#c9ced6'); box(g, 0.08, 0.05, 0.022, -0.075, 0.24, 0.01, '#c9ced6'); box(g, 0.08, 0.05, 0.022, 0.075, 0.24, 0.01, '#c9ced6'); // the mask, its brows up
      box(g, 0.06, 0.03, 0.022, -0.068, 0.203, 0.012, '#17161a'); box(g, 0.06, 0.03, 0.022, 0.068, 0.203, 0.012, '#17161a'); // its eyes
      box(g, 0.02, 0.18, 0.012, 0.16, 0.3, 0.01, '#7a3fc0'); box(g, 0.05, 0.08, 0.008, 0.18, 0.37, 0.01, '#7a3fc0'); // the plume
      box(g, 0.012, 0.12, 0.01, -0.15, 0.14, 0.01, '#7a1f33'); // a ribbon
    } },
  // Don't Look Away's keepsake: a jointed wooden mannequin with a red scarf, on a round base. Never sold.
  { id: 'escape-mannequin-doll', emoji: '🪆', item: 'escape-mannequin-doll', size: [0.3, 0.3], name: { en: 'The little wooden mannequin', ko: '작은 나무 마네킹', ja: '小さな木のマネキン', zh: '小木头人偶' },
    build(g) {
      const w = '#d9a96c', j = '#a87440';
      box(g, 0.24, 0.03, 0.24, 0, 0.015, 0, '#5a3a26'); box(g, 0.02, 0.22, 0.02, 0, 0.14, -0.05, '#8a8d92');
      for (const s of [-1, 1]) { box(g, 0.042, 0.09, 0.042, s * 0.035, 0.085, 0, w); box(g, 0.03, 0.02, 0.03, s * 0.035, 0.138, 0, j); box(g, 0.046, 0.08, 0.046, s * 0.035, 0.186, 0, w); box(g, 0.046, 0.022, 0.075, s * 0.035, 0.041, 0.014, w); } // the legs
      box(g, 0.12, 0.05, 0.065, 0, 0.25, 0, w); box(g, 0.06, 0.02, 0.045, 0, 0.283, 0, j); box(g, 0.13, 0.1, 0.075, 0, 0.342, 0, w); // hips, waist, chest
      box(g, 0.1, 0.035, 0.09, 0, 0.408, 0, '#d0301f'); box(g, 0.03, 0.09, 0.018, 0.035, 0.36, 0.045, '#d0301f'); box(g, 0.085, 0.1, 0.08, 0, 0.476, 0, w); // the scarf, the head (no face)
      for (const s of [-1, 1]) box(g, 0.026, 0.026, 0.026, s * 0.08, 0.378, 0, j);
      box(g, 0.032, 0.085, 0.032, -0.098, 0.322, 0, w); box(g, 0.03, 0.08, 0.03, -0.098, 0.232, 0.004, w); box(g, 0.032, 0.085, 0.032, 0.1, 0.43, 0, w); box(g, 0.03, 0.09, 0.03, 0.1, 0.525, 0.004, w); // one arm down, one up
    } },
  // I Am the Culprit's keepsake: the golden turtle on a red cushion, on a dark base. Never sold.
  { id: 'escape-double-turtle', emoji: '🐢', item: 'escape-double-turtle', size: [0.34, 0.34], name: { en: 'The little golden turtle', ko: '작은 황금 거북이', ja: '小さな黄金の亀', zh: '小金龟' },
    build(g) {
      box(g, 0.32, 0.04, 0.32, 0, 0.02, 0, '#5a3a26'); box(g, 0.28, 0.05, 0.28, 0, 0.065, 0, '#8c1f35');
      box(g, 0.17, 0.045, 0.2, 0, 0.12, 0, '#a87818'); box(g, 0.15, 0.04, 0.17, 0, 0.155, 0, '#e3b341'); box(g, 0.1, 0.025, 0.12, 0, 0.187, 0, '#f0c95c'); // the shell
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.05, 0.03, 0.05, x * 0.085, 0.105, z * 0.085, '#e3b341'); // its feet
      box(g, 0.06, 0.06, 0.07, 0, 0.15, 0.13, '#e3b341'); for (const x of [-1, 1]) box(g, 0.012, 0.014, 0.008, x * 0.02, 0.165, 0.167, '#2b2118'); // its head
      box(g, 0.02, 0.02, 0.05, 0, 0.11, -0.12, '#e3b341');
    } },
  // The Seoul Station escape room's keepsake: the departure board, 00:17 in lit bars, four lamps for the four aboard. Never sold.
  { id: 'escape-train-board', emoji: '🚉', item: 'escape-train-board', size: [0.5, 0.2], name: { en: 'The 00:17 departure board', ko: '00:17 전광판', ja: '00:17の発車標', zh: '00:17发车牌' },
    build(g) {
      box(g, 0.3, 0.02, 0.16, 0, 0.01, 0, '#3a3d42'); for (const x of [-0.1, 0.1]) box(g, 0.02, 0.08, 0.02, x, 0.06, 0, '#9aa0a6');
      box(g, 0.5, 0.26, 0.07, 0, 0.23, 0, '#1f3350'); box(g, 0.46, 0.22, 0.006, 0, 0.23, 0.036, '#0b0d10');
      const bars = ['abcdef', 'abcdef', 'bc', 'abc'], at = { a: [0, 0.05, 1], b: [0.025, 0.025, 0], c: [0.025, -0.025, 0], d: [0, -0.05, 1], e: [-0.025, -0.025, 0], f: [-0.025, 0.025, 0] };
      bars.forEach((on, i) => { for (const s of on) { const [x, y, flat] = at[s]; box(g, flat ? 0.04 : 0.01, flat ? 0.01 : 0.04, 0.005, [-0.16, -0.08, 0.06, 0.14][i] + x, 0.26 + y, 0.041, '#ffb02e'); } });
      for (const y of [0.24, 0.28]) box(g, 0.012, 0.012, 0.005, -0.01, y, 0.041, '#ffb02e');
      for (let i = 0; i < 4; i++) part(g, new THREE.SphereGeometry(0.011, 10, 8), '#3fd07a', -0.06 + i * 0.04, 0.155, 0.04);
    } },
  { id: 'escape-jewel-case', emoji: '💎', item: 'escape-jewel-case', size: [0.4, 0.4], name: { en: 'The Moon of Seoul, in its case', ko: '「서울의 달」 유리 진열장', ja: '「ソウルの月」ガラスケース', zh: '《首尔之月》玻璃展柜' },
    build(g) {
      box(g, 0.4, 0.5, 0.4, 0, 0.25, 0, '#141a2e'); // the plinth
      box(g, 0.44, 0.03, 0.44, 0, 0.515, 0, '#d8b25a');
      box(g, 0.2, 0.04, 0.2, 0, 0.55, 0, '#5a2a30'); // the cushion
      const gem = part(g, new THREE.OctahedronGeometry(0.06), '#bfe9ff', 0, 0.66, 0);
      gem.scale.y = 1.3;
      box(g, 0.14, 0.24, 0.006, 0, 0.7, -0.15, '#efe4c6'); // the scroll
      box(g, 0.14, 0.02, 0.007, 0, 0.81, -0.15, '#7a1f1f');
      box(g, 0.07, 0.06, 0.008, -0.01, 0.66, -0.146, '#e0962f'); // its tiger
      box(g, 0.03, 0.015, 0.008, 0.02, 0.76, -0.146, '#1b1b1f'); // its magpie
      for (const [x, z] of [[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]]) box(g, 0.012, 0.34, 0.012, x, 0.7, z, '#d5d9de'); // the glass's edges
      box(g, 0.38, 0.012, 0.38, 0, 0.875, 0, '#d5d9de');
    } },
  // The Gangnam gallery escape room's keepsake: the night painting, small, in a gold frame on a stand.
  { id: 'escape-gangnam-frame', emoji: '🖼️', item: 'escape-gangnam-frame', size: [0.5, 0.26], name: { en: 'Birds in Moonlight, gold frame', ko: '「달밤의 새」 금박 액자', ja: '「月夜の鳥」金箔の額', zh: '《月夜之鸟》金箔画框' },
    build(g) {
      const f = new THREE.Group();
      f.position.set(0, 0.34, 0.02);
      f.rotation.x = -0.14;
      g.add(f);
      box(f, 0.56, 0.46, 0.04, 0, 0, 0, '#c9a24a'); // the gold frame
      box(f, 0.46, 0.36, 0.005, 0, 0, 0.022, '#1d2a44'); // the night sky
      box(f, 0.46, 0.08, 0.006, 0, -0.14, 0.023, '#2d3a2a'); // the ground
      box(f, 0.06, 0.06, 0.006, 0.15, 0.1, 0.024, '#f6e7a1'); // the moon
      box(f, 0.14, 0.08, 0.006, -0.02, -0.07, 0.024, '#4a3a2e'); // the house
      for (const x of [-0.05, 0.0]) box(f, 0.025, 0.025, 0.007, x, -0.07, 0.026, '#ffd970'); // its lit windows
      for (const [x, y] of [[-0.16, 0.1], [-0.1, 0.13], [-0.04, 0.1]]) box(f, 0.04, 0.008, 0.007, x, y, 0.025, '#e8e8e8'); // three birds
      box(g, 0.04, 0.48, 0.03, 0, 0.24, -0.1, '#8a6a2a').rotation.x = 0.35; // the stand at the back
      box(g, 0.44, 0.02, 0.08, 0, 0.01, 0.02, '#8a6a2a');
    } },
  // Lamps from the lighting shops on Cheonggyecheon-ro (stores.json
  // "furniture"): only once you've bought one. Shades glow (unlit material).
  ...LAMPS.map(([id, emoji, size, name, build]) => ({ id, emoji, item: id, size, name, build })),
  // The Euljiro furniture shops (core/furniture-shop.js): only once bought.
  ...SHOP_FURNITURE.map(([id, emoji, size, seat, name, make]) => ({ id, emoji, item: id, size, ...SEAT_KIND[seat], name, ...(APPLIANCE_KIND[id] && { appliance: APPLIANCE_KIND[id] }), // (appliance: game/appliances.js)
    ...(WINTER_TIMED.includes(id) && { timed: true }), // (limited-time: gone from the room when its days are up, game/decor.js)
    ...(id === 'f-crt-tv' && { tv: true }), ...(TV_IDS.includes(id) && { tv: true, mount: 'stand' }), // (tv: it shows the news, game/tv.js; mount: core/tv-pieces.js)
    build(g) { (make || builds[id])?.(g, (geo, m, x, y, z) => part(g, geo, m, x, y, z), (...a) => box(g, ...a), glow); } })),
  // The big TVs hung on a wall (core/tv-pieces.js): the same TV, mounted the other way.
  ...wallTvs(part, box, glow),
  // Empty photo frames (core/photo-frames.js): only once bought.
  ...framePieces(box, (c) => mat(c)),
  // Blinds and curtains over the home's windows (core/window-covers.js): only once bought.
  ...windowCovers(),
  // Christmas wreath, mini tree and neon signs from Seongsu's Pop-up C (core/xmas-decor.js): limited-time.
  ...XMAS_PIECES,
  ...REWARD_PIECES, // (level rewards: never sold)
  // Fish tanks from the KONEXT Aquarium shop (core/fish-tank.js): only once
  // bought; any home takes any tank that fits the room (Yozi 2026-11-18).
  ...TANKS.map((t) => ({ id: t.id, emoji: t.emoji, item: t.id, size: t.size, name: t.name, tank: true, needsHomeLevel: t.needsHomeLevel, build(g) { buildTank(g, t); } })),
  // Pot plants from the greenhouse shop in Seoul Botanic Park (core/house-plants.js): only once bought.
  ...[...PLANTS, ...THEME_PLANTS].map(([id, emoji, size, , name, make]) => ({ id, emoji, item: id, size, name, build(g) { make(g, (geo, m, x, y, z) => part(g, geo, m, x, y, z)); } })),
  // Board game sets from the board game café (core/board-game-sets.js): only once bought; the host starts a game at one.
  ...BOARD_SETS.map((s) => ({ id: s.id, emoji: s.emoji, item: s.id, size: s.size, name: s.name, boardgame: s.game, build(g) { s.build((...a) => box(g, ...a)); } })),
  // Claw and ten-second machine plushies (core/plushies.js): only once you own the item.
  ...Object.entries(PLUSHIES).map(([id, p]) => ({ id, emoji: p.emoji, item: id, size: p.size, name: p.name, build(g) { buildPlush(g, p); } })),
  // The balloon booth's gold medal prize: a little teddy bear with a red bow.
  { id: 'plush-bear-small', emoji: '🧸', item: 'plush-bear-small', size: [0.32, 0.32],
    name: { en: 'Small teddy bear', ko: '작은 곰인형', ja: '小さなくまのぬいぐるみ', zh: '小泰迪熊' },
    build(g) {
      const ball = (r, x, y, z, c) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(c));
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      const body = '#c98b4f', accent = '#f3d9b8';
      ball(0.13, 0, 0.13, 0, body).scale.set(1, 0.9, 0.9); // body
      ball(0.11, 0, 0.31, 0.01, body); // head
      ball(0.045, 0, 0.29, 0.1, accent); // muzzle
      ball(0.03, 0, 0.21, 0.1, '#e2457a').scale.set(1.8, 0.8, 0.6); // bow
      for (const s of [-1, 1]) {
        ball(0.037, 0.08 * s, 0.41, 0, body); // ears
        ball(0.02, 0.08 * s, 0.41, 0.02, accent); // inner ears
        ball(0.042, 0.1 * s, 0.15, 0.07, body); // paws
        ball(0.016, 0.04 * s, 0.33, 0.1, '#2b2630'); // eyes
      }
    } },
];
// Beds are shorter than they were drawn (Yozi 2026-11-27: a 2.1 m bed was far
// too long for our 1.2 m people): each one is drawn as before and squeezed
// lengthwise, footprint and pillow with it. A bed already in a home keeps
// its middle, so it stays where it was, a little shorter.
export const BED_SQUEEZE = 1.75 / 2.1;
for (const f of FURNITURE) {
  if (f.lie !== 2) continue;
  const make = f.build, k = BED_SQUEEZE;
  f.size = [f.size[0], +(f.size[1] * k).toFixed(3)];
  f.pillow *= k;
  f.build = (g) => { const inner = new THREE.Group(); inner.scale.z = k; g.add(inner); make(inner); };
}

// A ride photo in a frame (core/ride-photos.js): 'ph:<photo id>', made on
// demand. Its picture comes from setPhotoSrc (my own photos, or the ones a
// host sends to visitors); until then the print is blank.
const PHOTO_NAME = { en: 'Jelly Flume photo', ko: '젤리 후룸라이드 사진', ja: 'ゼリー・フルームの写真', zh: '果冻激流勇进照片' };
const photoSrcs = new Map(), photoTex = new Map(), photoDefs = new Map();
export function setPhotoSrc(id, src) {
  if (!id || !src || photoSrcs.get(id) === src) return false;
  photoSrcs.set(id, src);
  photoTex.get(id)?.dispose();
  photoTex.delete(id);
  return true;
}
// Where the album's pictures are (the 'photos' bucket's public address, with
// its last slash): a framed album photo ('<owner>/<file>') is drawn from there.
let photoBase = '';
export function setPhotoBase(url) { photoBase = url || ''; }
function photoMat(id) {
  const src = photoSrcs.get(id) || (photoBase && id.length === 73 && id[36] === '/' ? `${photoBase}${id}.jpg` : null);
  if (!src) return mat('#efe9dc');
  if (!photoTex.has(id)) {
    const tex = new THREE.TextureLoader().load(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    photoTex.set(id, new THREE.MeshBasicMaterial({ map: tex }));
  }
  return photoTex.get(id);
}
function photoFrame(fid) {
  const pid = photoOfFrame(fid);
  if (!pid) return null;
  if (!photoDefs.has(fid)) photoDefs.set(fid, { id: fid, emoji: '🖼️', size: [0.42, 0.24], name: PHOTO_NAME, photo: pid,
    // A wooden frame on a little stand, the print with a white film border, leaning back a little.
    build(g) {
      const f = new THREE.Group();
      f.position.set(0, 0.2, 0.02);
      f.rotation.x = -0.14;
      g.add(f);
      box(f, 0.4, 0.32, 0.03, 0, 0, 0, '#7a4f2e');
      box(f, 0.35, 0.27, 0.005, 0, 0, 0.017, '#fbf8f1'); // the print's white border
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2325), photoMat(pid));
      pic.position.set(0, 0.008, 0.021);
      f.add(pic);
      box(g, 0.04, 0.3, 0.03, 0, 0.15, -0.09, '#7a4f2e').rotation.x = 0.35; // the stand at the back
      box(g, 0.34, 0.02, 0.07, 0, 0.01, 0.02, '#6a4226'); // the foot
    } });
  return photoDefs.get(fid);
}

const framedDefs = new Map();
function framed(id) {
  if (typeof id !== 'string' || !id.startsWith('cf:')) return null;
  if (!framedDefs.has(id)) { const d = framedPiece(id, box, (c) => mat(c), photoMat); if (!d) return null; framedDefs.set(id, d); }
  return framedDefs.get(id);
}
export const furnitureById = (id) => FURNITURE.find((f) => f.id === id) || photoFrame(id) || framed(id);

// Where people sit or lie on a placed piece ({ id, x, z, ry }): seats in the
// shape interiors use (main.js sitDown). Long sofas and benches seat two side
// by side, a bed lies two (Yozi 2026-11-16), floor cushions sit on the floor.
// Pieces that rock (Yozi 2026-11-22): r, the rockers' radius, and y, the
// height of their centre (game/rocking.js rolls the chair on them).
const ROCKERS = { 'f-rocking': { r: 1.2, y: 1.22 } };
// Pieces that swing side to side while you lie in them (Yozi 2026-12-02):
// swing, the height they hang from. The build puts the swinging parts in
// mesh.userData.swing (core/furniture-shop.js); game/rocking.js swings it.
const SWINGS = { 'f-hammock': HAMMOCK_HOOK, 'f-egg-chair': EGG_HOOK };
// Chairs on wheels (Yozi 2026-11-29): sat in one at home, the stick rolls it
// along with you (game/chair-roll.js).
const ROLLERS = new Set(['f-gaming-chair']);
export const rolls = (id) => ROLLERS.has(id);
// it.mesh: the piece as built (a home's piece gets it when the room is
// laid; a shop's sample passes it), needed only by a rocking chair or a hammock.
export function furnitureSeats(it) {
  const f = furnitureById(it.id);
  const n = f?.lie || f?.seat;
  if (!n) return [];
  const [w, d] = f.size, c = Math.cos(it.ry), s = Math.sin(it.ry);
  const at = (lx, lz) => [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; // the piece's own x (right) and z (front)
  // Places of its own (core/furniture-winter.js WINTER_SEATS), each in the piece's frame.
  if (f.spots) {
    const place = ({ x: lx, z: lz, ry = 0, stand, also, ...o }) => { const [x, z] = at(lx, lz); return { ...o, x, z, ry: it.ry + ry, stand: at(...stand), ...(o.fun ? { piece: it } : {}), ...(SWINGS[it.id] ? { rock: { piece: it, swing: SWINGS[it.id] } } : {}), ...(also ? { also: place(also) } : {}) }; };
    return f.spots.map(place);
  }
  const xs = n === 2 ? [-w / 4, w / 4] : [0];
  // Head on the pillow at the back (pillow: its middle, in the piece's z;
  // core/lie-spot.js). A bed often stands against a wall, so both places are
  // offered from either side or the foot (reach: as far as from the bed's
  // middle), and you get up at the foot, never on the wall side.
  if (f.lie) return xs.map((lx) => {
    const lz = f.pillow + PILLOW_TO_SPOT, [x, z] = at(lx, lz);
    return { x, z, ry: it.ry, lie: true, bed: true, reach: 0.6 + 0.15 - lz, stand: at(lx, d / 2 + 0.55), ...(SWINGS[it.id] ? { rock: { piece: it, swing: SWINGS[it.id] }, swing: true } : {}) };
  });
  // A table with a chair each side (Yozi 2026-12-01: its chairs couldn't be
  // sat on): each faces the table; you get up beside your chair.
  if (f.facing) return [-1, 1].map((sd) => {
    const [x, z] = at(sd * (f.facing - 0.05), 0);
    return { x, z, ry: it.ry - sd * Math.PI / 2, stand: at(sd * f.facing, d / 2 + 0.3) };
  });
  return xs.map((lx) => {
    const [x, z] = at(lx, f.seatAt ?? 0.05);
    return { x, z, ry: it.ry + (f.faceMirror ? Math.PI : 0), stand: at(lx, d / 2 + 0.55), ...(f.floor ? { y: 0.08, mat: true, cushion: true } : {}), ...(ROCKERS[it.id] ? { rock: { piece: it, ...ROCKERS[it.id] } } : {}), ...(ROLLERS.has(it.id) ? { roll: { piece: it } } : {}) };
  });
}

// Lamps can be switched off (Yozi 2026-11-16): their glowing parts dim.
// (And the fireplace, the pojangmacha's bulbs and such: core/furniture-winter.js.)
export const isLamp = (id) => id === 'lamp' || id.startsWith('lamp-') || WINTER_LIT.includes(id);
const dimmed = new Map();
const dim = (m) => {
  if (!dimmed.has(m)) { const d = m.clone(); d.color.multiplyScalar(0.32); dimmed.set(m, d); }
  return dimmed.get(m);
};
// A plushie: its soft model is downloaded with the first one that stands in a
// home; two plain balls in its colours until then.
let plushModels = null;
function buildPlush(g, p) {
  const put = () => { const m = plushModels.homePlush(p.kind); m.scale.setScalar(p.k); g.add(m); };
  if (plushModels) { put(); return; }
  const wait = [[0.46, 0.45, p.body], [0.42, 1.15, p.body]].map(([r, y, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * p.k, 12, 10), mat(c)); m.position.y = y * p.k; g.add(m); return m; });
  import('../ui/claw3d-models.js').then((m) => { plushModels = m; wait.forEach((w) => w.removeFromParent()); put(); }).catch(() => { /* offline: the balls stay */ });
}
export function buildFurniture(id, { off = false, dress = '' } = {}) {
  const def = furnitureById(id);
  const g = new THREE.Group();
  def?.build(g, { off, dress }); // (off: a lamp switched off, a blind or curtain open; dress: what hangs on a Christmas tree)
  if (off) for (const n of ['fire0', 'fire1']) g.getObjectByName(n)?.removeFromParent(); // (a fire that is out)
  if (off && isLamp(id)) g.traverse((o) => { if (o.isMesh && o.material?.isMeshBasicMaterial) o.material = dim(o.material); });
  return g;
}

// Small things can stand on a table, desk or chest (Yozi 2026-11-16): the
// tops (height in metres) and the pieces small enough to go on them.
export const TOPS = { table: 0.65, desk: 0.71, 'f-wood-table': 0.755, 'f-tea-table': 0.32, 'f-bandaji': 0.7, 'f-low-table': 0.405 };
const SMALL = new Set(['escape-press-proof', 'escape-shaman-charm', 'escape-hongdae-setlist', 'escape-golden-bori', 'escape-gangnam-frame', 'escape-jewel-case', 'escape-train-board', 'escape-prison-spoon', 'escape-masque-mask', 'escape-double-turtle', 'escape-mannequin-doll', 'lamp-lotus', 'lamp-moon', 'lamp-mushroom', 'lamp-star', 'lamp-neon-heart', 'lamp-neon-hi', 'lamp-desk', 'lamp-lava', 'lamp-bulb', 'lamp-candle',
  ...Object.keys(PLUSHIES).filter((id) => !PLUSHIES[id].giant), 'plush-bear-small', 'f-radio', 'f-gyeongdae', 'plant-orchid', 'plant-flytrap', 'plant-succulents', 'plant-barrel', 'f-microwave', ...REWARD_PIECES.map((p) => p.id)]);
export const isSmall = (id) => SMALL.has(id) || isBodyPillow(id) || !!photoOfFrame(id) || isDeskFrame(id);
// The piece's place in a surface's own frame (x right, z front).
const localTo = (o, x, z) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; };
// What a small piece at its x, z would stand on: { on, y } for the highest
// top under its middle, or null (the floor).
// A body pillow also lies on a bed (core/body-pillow.js BED_TOPS), its
// middle anywhere over the mattress.
export function topUnder(item, items) {
  if (!isSmall(item.id)) return null;
  const pillow = isBodyPillow(item.id);
  let best = null;
  for (const o of items) {
    const top = !o.y && (TOPS[o.id] ?? (pillow ? BED_TOPS[o.id] : undefined));
    if (o === item || !top) continue;
    const [w, d] = furnitureById(o.id).size, [lx, lz] = localTo(o, item.x, item.z);
    if (Math.abs(lx) <= w / 2 - 0.08 && Math.abs(lz) <= d / 2 - 0.06 && (!best || top > best.y)) best = { on: o, y: top };
  }
  return best;
}
// The small pieces standing on a surface, in its own frame (they go with it
// when it's carried or turned).
export function ridersOf(surface, items) {
  return items.filter((i) => i.y && topUnder(i, [surface])?.on === surface).map((it) => { const [lx, lz] = localTo(surface, it.x, it.z); return { it, lx, lz, dry: it.ry - surface.ry }; });
}
export function placeRiders(surface, riders) {
  const c = Math.cos(surface.ry), s = Math.sin(surface.ry);
  for (const r of riders) {
    r.it.x = surface.x + r.lx * c + r.lz * s;
    r.it.z = surface.z - r.lx * s + r.lz * c;
    r.it.ry = surface.ry + r.dry;
  }
}

// The footprint of a placed piece (null for walkable ones: rugs).
function piecePoly(item) {
  const def = furnitureById(item.id);
  if (!def || def.walkable) return null;
  const [w, d] = def.size;
  const c = Math.cos(item.ry), s = Math.sin(item.ry);
  return { p: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [item.x + x * c + z * s, item.z - x * s + z * c]) };
}
// True when a piece pokes through a wall of a w × d room (Yozi 2026-11-18:
// any tank goes in any home it fits).
export function outsideRoom(item, w, d) {
  const me = piecePoly(item);
  return !!me && me.p.some(([x, z]) => Math.abs(x) > w / 2 - 0.02 || Math.abs(z) > d / 2 - 0.02);
}
// Collision polygon for a placed piece, or null for walkable ones (rugs) and
// things standing on a table (the table blocks you already).
export function furnitureCollider(item) {
  if (item.y || hangs(item.id)) return null; // (a chandelier hangs over your head)
  const def = furnitureById(item.id);
  if (!def || def.walkable) return null;
  const [w, d] = def.size;
  const c = Math.cos(item.ry), s = Math.sin(item.ry);
  const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
    .map(([x, z]) => [item.x + x * c + z * s, item.z - x * s + z * c]);
  return { p };
}

// Do two convex polygons overlap? (separating axis test; touching edges don't count)
function polysOverlap(a, b) {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
      const nx = z1 - z2, nz = x2 - x1;
      const proj = (p) => p.map(([x, z]) => x * nx + z * nz);
      const pa = proj(a), pb = proj(b);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6) return false;
    }
  }
  return true;
}

// Is this piece blocked: by another solid piece, or by someone standing at
// `who` ({ x, z }, about 0.6 m wide)? Rugs never block and are never blocked.
// Room kept round a player when a piece is placed, carried or turned.
export const WHO_R = 0.45;
export function pieceBlocked(item, others, who = null) {
  // A chandelier's level is the ceiling (-1): it goes over a table or a bed,
  // only another chandelier is in its way, and never you.
  const level = (o) => (hangs(o.id) ? -1 : o.y || 0);
  const me = piecePoly(item), lvl = level(item);
  if (!me) return false;
  // Pieces only bump into pieces at the same height: the floor, the same top, or the ceiling.
  const same = (o) => o.id === item.id && !furnitureById(o.id)?.window; // (two of one piece may touch; two covers on one window may not)
  if (others.some((o) => o !== item && !same(o) && level(o) === lvl && piecePoly(o) && polysOverlap(me.p, piecePoly(o).p))) return true;
  if (who && !lvl) {
    const r = WHO_R; // (a little more than a player's radius, 0.35: a piece set down against you mustn't overlap you)
    if (polysOverlap(me.p, [[who.x - r, who.z - r], [who.x + r, who.z - r], [who.x + r, who.z + r], [who.x - r, who.z + r]])) return true;
  }
  return false;
}

// A first home isn't an empty floor: the room starts with a few basics
// (a bed in the back corner, a sofa facing the TV on a rug, a plant, a lamp,
// a little table and the old desk with its laptop: the home computer for
// trading investments, Yozi 2026-12-02). Positions are for a room w × d (metres, door at +z),
// kept clear of the door. Only used the very first time a home is opened.
export function starterLayout(w, d) {
  const L = -w / 2, R = w / 2, B = -d / 2;
  return [
    { id: 'rug', x: 0, z: B + 2.6, ry: 0 },
    { id: 'tv', x: 0, z: B + 0.45, ry: 0 },
    { id: 'sofa', x: 0, z: B + 3.6, ry: Math.PI },
    { id: 'bed', x: L + 1.2, z: B + 1.25, ry: 0 },
    { id: 'lamp', x: L + 2.45, z: B + 0.4, ry: 0 },
    { id: 'plant', x: R - 0.5, z: B + 0.5, ry: 0 },
    { id: 'table', x: R - 1.4, z: B + 3.2, ry: 0 },
    { id: 'chair', x: R - 1.4, z: B + 4.0, ry: Math.PI },
    { id: 'desk', x: L + 0.35, z: B + 3.4, ry: Math.PI / 2 }, // (against the left wall, past the bed: you stand on its right)
  ];
}

// Pieces with a computer on them: walk up to one at home to trade
// investments (game/invest.js). The free old desk's laptop is everyone's.
export const COMPUTERS = new Set(['desk', 'f-gaming-desk']);
// Wardrobes: walk up to one at home to dress (game/decor.js closetAct).
export const CLOSETS = new Set(['f-najeon']);
