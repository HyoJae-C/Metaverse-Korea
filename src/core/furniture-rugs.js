// Rugs for the home (Yozi 2026-12-01: more kinds, round ones too). One in
// each of six furniture shops, in that shop's look. Same format as
// core/furniture-shop.js: [id, emoji, footprint [w, d], 'rug', name,
// build(g, part, box)]. 'rug': walked over, never blocks (core/furniture.js).
// Every rug has three layers with tops at 22, 25 and 27 mm, like the worn
// rug: two rugs overlapping (the next lies 8 mm higher, game/decor.js) never
// share a plane.
import * as THREE from 'three';

const L = [[0.02, 0.012], [0.022, 0.014], [0.024, 0.015]]; // [thickness, middle] of each layer
const disc = (part, r, i, c) => part(new THREE.CylinderGeometry(r, r, L[i][0], 40), c, 0, L[i][1], 0);
const slab = (box, w, d, i, c, x = 0, z = 0) => box(w, L[i][0], d, x, L[i][1], z, c);

export const RUG_FURNITURE = [
  // 햇살 리빙: soft and calm.
  ['f-rug-round-ivory', '⚪', [1.8, 1.8], 'rug', { en: 'Ivory round rug', ko: '아이보리 원형 러그', ja: 'アイボリーの丸いラグ', zh: '象牙白圆形地毯' }, (g, part) => {
    disc(part, 0.9, 0, '#efe6d4');
    disc(part, 0.76, 1, '#bfe0d2'); // a mint band
    disc(part, 0.66, 2, '#f6f0e2');
  }],
  // 화이트 무드 리빙: a white flower, petals round a middle.
  ['f-rug-white-flower', '🌼', [1.6, 1.6], 'rug', { en: 'White flower rug', ko: '화이트 꽃 모양 러그', ja: '白い花形ラグ', zh: '白色花朵地毯' }, (g, part) => {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; part(new THREE.CylinderGeometry(0.32, 0.32, L[0][0], 24), '#f7f5f0', Math.sin(a) * 0.48, L[0][1], Math.cos(a) * 0.48); }
    disc(part, 0.5, 1, '#f7f5f0');
    disc(part, 0.26, 2, '#f2d98a'); // the yellow middle
  }],
  // 을지 레트로: an orange and cream checkerboard.
  ['f-rug-check', '🟧', [1.8, 1.2], 'rug', { en: 'Retro checker rug', ko: '레트로 체커 러그', ja: 'レトロなチェッカーラグ', zh: '复古棋盘格地毯' }, (g, part, box) => {
    slab(box, 1.8, 1.2, 0, '#7a4a2a'); // a brown edge
    slab(box, 1.72, 1.12, 1, '#f3e5c8');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) slab(box, 0.28, 0.27, 2, '#d9743a', -0.7 + i * 0.28, -0.405 + j * 0.27);
  }],
  // 풀파워 게이밍: black with neon lines.
  ['f-rug-neon', '⬛', [2.0, 1.4], 'rug', { en: 'Neon line rug', ko: '네온 라인 러그', ja: 'ネオンラインのラグ', zh: '霓虹线条地毯' }, (g, part, box) => {
    slab(box, 2.0, 1.4, 0, '#2ee6ff');
    slab(box, 1.92, 1.32, 1, '#1c1d22');
    for (const z of [-0.36, 0.36]) slab(box, 1.5, 0.04, 2, '#2ee6ff', 0, z);
    slab(box, 0.5, 0.04, 2, '#ff4fd8', 0, 0);
  }],
  // 을지 사랑방: hwamunseok, a woven sedge mat with flower patterns.
  ['f-rug-hwamunseok', '🟨', [2.0, 1.3], 'rug', { en: 'Hwamunseok flower mat', ko: '화문석 돗자리', ja: '花紋席（ござ）', zh: '花纹席' }, (g, part, box) => {
    slab(box, 2.0, 1.3, 0, '#3a2a4a'); // a dark cloth edge
    slab(box, 1.86, 1.16, 1, '#e3cf9a'); // woven sedge
    for (const [x, z, c] of [[-0.6, -0.3, '#c8463c'], [0, 0.3, '#3f7f5a'], [0.6, -0.3, '#c8463c'], [-0.6, 0.3, '#3f6fb0'], [0, -0.3, '#3f6fb0'], [0.6, 0.3, '#3f7f5a']]) {
      part(new THREE.CylinderGeometry(0.11, 0.11, L[2][0], 8), c, x, L[2][1], z);
    }
  }],
  // 느긋한 오후: a long striped runner.
  ['f-rug-stripe', '🟦', [2.4, 0.8], 'rug', { en: 'Blue striped runner', ko: '파란 줄무늬 러너', ja: '青いストライプのランナー', zh: '蓝色条纹长地毯' }, (g, part, box) => {
    slab(box, 2.4, 0.8, 0, '#f4f1ea');
    for (let i = 0; i < 6; i++) slab(box, 0.2, 0.78, 1, '#3a8ab8', -1.0 + i * 0.4, 0);
    for (const x of [-1.16, 1.16]) slab(box, 0.06, 0.79, 2, '#1f5f88', x, 0); // bound ends
  }],
];
