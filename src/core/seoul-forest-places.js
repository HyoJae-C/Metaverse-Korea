// What stands in Seoul Forest's room (core/seoul-forest-room.js) past its
// front part: the deer, Soft Cone Hill, the ponds, the butterfly greenhouse,
// the four galleries, the sports courts, the bridge walk, the ice cream
// sculptures and the signs. The park's own ways and waters are real
// (data/seoul-forest-plan.js); the spots follow its guide map; the hill, the
// sculptures, the galleries and what is planted are the game's own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { rnd } from './garden-kit.js';
import { PEOPLE_K } from './world-scale.js';
import { edgeDist, inPoly } from './seoul-forest-lid.js';

const N = (ko, en, ja, zh) => ({ ko, en, ja, zh });
export const SIGNS = {
  "Soft Cone Hill": {
    title: {"ko": "소프트콘언덕", "en": "Soft Cone Hill", "ja": "ソフトクリームの丘", "zh": "甜筒山丘"},
    text: {"ko": "나무 계단을 올라가면 넓은 전망 데크와 하얀 소프트콘 조각이 있어요. 서울숲이 한눈에 보여요!", "en": "Climb the wooden stairs to a wide look-out deck and the white soft serve sculpture. You can see all of Seoul Forest!", "ja": "木の階段を上ると、広い展望デッキと白いソフトクリームの彫刻があります。ソウルの森が一望できます！", "zh": "登上木台阶，就是宽敞的观景台和白色甜筒雕塑，可以一览首尔林！"},
  },
  "Metasequoia Avenue": {
    title: {"ko": "메타세쿼이아길", "en": "Metasequoia Avenue", "ja": "メタセコイア並木", "zh": "水杉大道"},
    text: {"ko": "키 큰 메타세쿼이아가 양옆으로 늘어선 숲길이에요. 가을에는 주황빛 나무 터널이 돼요. 길 끝에서 서울숲 스탬프를 찍어 보세요!", "en": "A forest walk lined with tall metasequoia trees, an orange tree tunnel in autumn. Get the Seoul Forest stamp at the far end!", "ja": "背の高いメタセコイアが両側に並ぶ森の道。秋にはオレンジ色の木のトンネルに。道の先でソウルの森のスタンプを押してね！", "zh": "两旁种满高大水杉的林间小路，秋天会变成橙色的树木隧道。到路尽头盖个首尔林印章吧！"},
  },
  "Butterfly Greenhouse": {
    title: {"ko": "나비 온실", "en": "Butterfly Greenhouse", "ja": "蝶の温室", "zh": "蝴蝶温室"},
    text: {"ko": "따뜻한 유리 온실 안에서 나비들이 꽃 사이를 날아다녀요. 천천히 걸으며 구경해 보세요. 밖에는 분수 연못이 있어요.", "en": "Butterflies flutter among the flowers in this warm glass house. Walk in slowly and enjoy them. The fountain pond is just outside.", "ja": "暖かいガラスの温室で、蝶が花のあいだを飛んでいます。ゆっくり歩いて眺めてね。外には噴水の池があります。", "zh": "在温暖的玻璃温室里，蝴蝶在花丛间飞舞。慢慢走，好好欣赏吧。外面还有喷泉池。"},
  },
  "Tulip Garden": {
    title: {"ko": "튤립 정원", "en": "Tulip Garden", "ja": "チューリップガーデン", "zh": "郁金香花园"},
    text: {"ko": "빨강, 노랑, 분홍 튤립이 줄지어 피어 있어요. 봄 사진 찍기 좋은 곳이에요.", "en": "Rows of red, yellow and pink tulips. A lovely spot for spring photos.", "ja": "赤、黄、ピンクのチューリップが並んで咲いています。春の写真にぴったり。", "zh": "红、黄、粉色的郁金香排排开放，很适合拍春天的照片。"},
  },
  "Sunflower Garden": {
    title: {"ko": "해바라기 정원", "en": "Sunflower Garden", "ja": "ひまわりガーデン", "zh": "向日葵花园"},
    text: {"ko": "키 큰 해바라기 사이를 걸어 보세요. 모두 해를 보고 있어요.", "en": "Walk among the tall sunflowers, all turned to the sun.", "ja": "背の高いひまわりの間を歩いてみて。みんな太陽を向いています。", "zh": "在高高的向日葵间走走吧，它们都朝着太阳。"},
  },
  "Hydrangea Garden": {
    title: {"ko": "수국 정원", "en": "Hydrangea Garden", "ja": "アジサイガーデン", "zh": "绣球花园"},
    text: {"ko": "파랑, 보라, 분홍 수국이 동그랗게 피어 있어요. 초여름의 서울숲이에요.", "en": "Round blue, purple and pink hydrangeas: Seoul Forest in early summer.", "ja": "青、紫、ピンクのアジサイがまあるく咲いています。初夏のソウルの森。", "zh": "蓝、紫、粉色的绣球圆圆地开着，是初夏的首尔林。"},
  },
  "Lavender Garden": {
    title: {"ko": "라벤더 정원", "en": "Lavender Garden", "ja": "ラベンダーガーデン", "zh": "薰衣草花园"},
    text: {"ko": "보랏빛 라벤더 줄 사이로 은은한 향기가 나요. 벤치에 앉아 쉬어 가세요.", "en": "A soft scent between the purple lavender rows. Sit on the bench and rest a while.", "ja": "紫のラベンダーの列からやさしい香り。ベンチでひと休みしてね。", "zh": "紫色薰衣草间飘着淡淡的香气，坐在长椅上歇一会儿吧。"},
  },
  "Deer Meadow": {
    title: {"ko": "꽃사슴 방사장", "en": "Deer Meadow", "ja": "シカの放牧場", "zh": "梅花鹿园"},
    text: {"ko": "서울숲 생태숲에 사는 꽃사슴들이에요. 하얀 점무늬가 예쁘죠? 울타리 밖에서 조용히 지켜봐 주세요.", "en": "The sika deer of Seoul Forest's Eco Forest. See their white spots? Please watch quietly from outside the fence.", "ja": "ソウルの森の生態林に住むニホンジカです。白い斑点がかわいいでしょう？柵の外から静かに見守ってね。", "zh": "住在首尔林生态林里的梅花鹿，白色斑点很可爱吧？请在围栏外安静地观看。"},
  },
  "Family Lawn": {
    title: {"ko": "가족마당", "en": "Family Lawn", "ja": "ファミリー広場", "zh": "家庭草坪"},
    text: {"ko": "넓은 잔디밭이에요. 돗자리를 펴고 쉬거나 반려동물과 원반 놀이를 해 보세요.", "en": "A wide open lawn. Spread a picnic mat and relax, or play frisbee with your pet.", "ja": "広い芝生です。レジャーシートを広げて休んだり、ペットとフリスビーで遊んだりしてね。", "zh": "宽阔的草坪。铺开野餐垫休息，或者和宠物玩飞盘吧。"},
  },
  'Mirror Pond': {
    title: N('거울연못', 'Mirror Pond', '鏡の池', '镜池'),
    text: N('물이 아주 얕아서 나무와 하늘이 거울처럼 비쳐요. 연못가에서 사진을 찍어 보세요.', 'The water is so shallow that the trees and the sky stand in it like in a mirror. Take a photo by the edge.', '水がとても浅く、木々と空が鏡のように映ります。池のほとりで写真をどうぞ。', '水很浅，树木和天空像镜子一样映在水里。在池边拍张照吧。'),
  },
  'Ginkgo Wood': {
    title: N('은행나무숲', 'Ginkgo Wood', 'イチョウの森', '银杏林'),
    text: N('촘촘하게 심은 은행나무가 하늘로 곧게 자란 숲이에요. 가을이면 바닥까지 노랗게 물들어요.', 'Ginkgo trees planted close together, growing straight up. In autumn even the ground turns yellow.', '密に植えられたイチョウがまっすぐ伸びる森です。秋は地面まで黄色に染まります。', '密密栽种的银杏笔直向上生长，秋天连地面都染成金黄。'),
  },
  'Wetland': {
    title: N('습지생태원', 'Wetland Ecology Garden', '湿地生態園', '湿地生态园'),
    text: N('갈대와 물풀 사이로 나무 데크길이 이어져요. 물가의 새들을 조용히 살펴보세요.', 'A boardwalk runs through the reeds and water plants. Look quietly for the birds by the water.', '葦と水草のあいだに木道が続きます。水辺の鳥を静かに観察してね。', '木栈道穿过芦苇和水草，请安静地观察水边的鸟儿。'),
  },
};
const GALLERY = N('숲속 전시관', 'Forest Gallery', '森のギャラリー', '林中展馆');
const EDGE_OF = (g, k) => [g.x + Math.sin(g.ry) * k, g.z + Math.cos(g.ry) * k];
// The galleries: x, z, the way the door faces. (Where they are: guide map A, B; C and D by the Gallery Garden.)
export const GALLERIES = [
  { id: 'seoul-forest-culture', n: 'A', x: -306, z: 44, ry: 3.46, c: '#2f6b3f' },
  { id: 'forest-gallery-1', n: 'B', x: -394, z: -5.6, ry: 2.3, c: '#7a5a8c' },
  { id: 'forest-gallery-2', n: 'C', x: -345, z: 78, ry: 0.2, c: '#3d6f9c' },
  { id: 'forest-gallery-3', n: 'D', x: -326, z: 74, ry: 4.4, c: '#b0643a' },
].map((g) => ({ ...g, w: g.n === 'B' ? 5 : 7.4, d: g.n === 'B' ? 4 : 5.4 })).map((g) => { const [dx, dz] = EDGE_OF(g, g.d / 2 + 1.1); return { ...g, dx, dz }; });
export const DEER = { x: -481, z: 34, a: 8.4, b: 7 };
export const HILL = { type: 'hill', x: -462, z: 26, r: 6.9, h: 2.4, top: 3.6, deck: 2.6, ry: 1.75 };
export const HOUSE = { type: 'greenhouse', x: -379, z: 83, w: 14, d: 10, door: 2.6, ry: 0.14 };
export const FOUNTAIN = { type: 'pond', mark: 'forestpond', x: -361.5, z: 88, r: 3.6, statue: true };
export const BOOTH = { x: -299.6, z: 39.4, ry: 3.46 }; // the tandem bikes (game/tandem-rental.js)
export const STAMP = { at: [-323.6, -21], ry: 2.9 }; // (data/stamps.js: at the avenue's far end)
export const ROSES = { x: -329, z: 36 };
const pen = Array.from({ length: 12 }, (_, k) => [DEER.x + Math.cos((k / 12) * 6.283) * DEER.a, DEER.z + Math.sin((k / 12) * 6.283) * DEER.b]);
const ice = (model, x, z, ry, o) => ({ type: 'icecream', model, x, z, ry, s: 1.6, ...o });
const S = (k, x, z, ry) => ({ type: 'sign', x, z, ry, ...SIGNS[k] });
// Built by core/landmarks.js, as the street's are.
export const ITEMS = [
  HILL, HOUSE, FOUNTAIN,
  { type: 'deerpen', x: DEER.x, z: DEER.z, sc: [1 / PEOPLE_K], deer: 5, p: pen.map(([x, z]) => [DEER.x + (x - DEER.x) * PEOPLE_K, DEER.z + (z - DEER.z) * PEOPLE_K]) },
  ice('soft-serve', HILL.x, HILL.z, HILL.ry, { y: HILL.h + 0.12, s: 1.3 }),
  ice('mint-chocolate', FOUNTAIN.x, FOUNTAIN.z, 3.1, { y: 1.3, reach: 5 }),
  ice('strawberry', ROSES.x, ROSES.z, 1.2, { mark: 'forestroses' }), ice('chocolate', -328, -20.4, 2.9),
  S('Soft Cone Hill', -453.4, 28.4, 1.4), S('Metasequoia Avenue', -325, -32.8, 0.35), S('Butterfly Greenhouse', -374.4, 76.4, 3.3), S('Deer Meadow', -481.5, 43, 0),
  S('Family Lawn', -347.6, 5.4, 0.6), S('Tulip Garden', -308.2, -4.6, 2.8), S('Sunflower Garden', -297.6, -1.4, 2.8), S('Lavender Garden', -319.6, 18.6, -0.3), S('Hydrangea Garden', -308.8, 22.2, -0.3),
  S('Mirror Pond', -334.4, 2.2, 2.8), S('Ginkgo Wood', -399.6, -29, 1.4), S('Wetland', -353.6, -115, 2.6),
];
// Where no tree may stand: [x, z, r].
export const CLEAR = [
  [DEER.x, DEER.z, 11], [HILL.x, HILL.z, 9], [HOUSE.x, HOUSE.z, 10.5], [FOUNTAIN.x, FOUNTAIN.z, 6.5], [ROSES.x, ROSES.z, 7], [BOOTH.x, BOOTH.z, 6], [STAMP.at[0], STAMP.at[1], 3],
  [-350, -56, 6], [-337, -52, 6], [-323, -48, 6], ...GALLERIES.map((g) => [g.x, g.z, g.w * 0.62 + 2.4]), ...GALLERIES.map((g) => [g.dx, g.dz, 3]), ...ITEMS.filter((l) => l.type === 'sign' || l.type === 'icecream').map((l) => [l.x, l.z, 2.8]),
];
// The Bridge Walk: wooden, along the line of the real footbridge from the lake to the river.
export const DECKS = [[[-444, 27], [-452, 32.6], [-468, 39.6], [-482, 46.4], [-517, 63.4]], [[-430, 18.4], [-410, 10], [-400.5, 6]], [[-349, -118], [-346.5, -131], [-338.4, -141.5], [-333, -149]]];

const box = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const turned = (o, u, v) => [o.x + u * Math.cos(o.ry) + v * Math.sin(o.ry), o.z - u * Math.sin(o.ry) + v * Math.cos(o.ry)];
export const boxOf = (o, w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => turned(o, u, v));

// A boardwalk has rails only where it is by the water, a metre at a time: [x, z, ry].
export const deckRails = (ponds) => DECKS.flatMap((p) => p.slice(1).flatMap((b, i) => {
  const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, out = [];
  for (let q = 0.5; q < l; q++) for (const s of [-1, 1]) { const x = a[0] + ux * q - uz * s * 1.45, z = a[1] + uz * q + ux * s * 1.45; if (ponds.some((w) => inPoly(x, z, w) || edgeDist(x, z, w) < 1)) out.push([x, z, -Math.atan2(uz, ux)]); }
  return out;
}));

// The still things that core/landmarks.js has no builder for, in one mesh.
// ctx: { scene, P (the planting), colliders, seats }.
export function buildForestPlaces({ scene, P, colliders, ponds }) {
  const parts = [], put = (o, w, h, d, u, y, v, c) => { const [x, z] = turned(o, u, v); parts.push(box(w, h, d, x, y, z, c, o.ry)); };
  // Galleries: a glass front under a wide wooden roof.
  for (const g of GALLERIES) {
    const { w, d } = g;
    put(g, w + 0.8, 0.12, d + 1.6, 0, 0.06, 0.3, '#d9d2c4'); put(g, w, 3, d, 0, 1.62, 0, '#f3f1ea');
    put(g, w * 0.86, 2.3, 0.08, 0, 1.36, d / 2 + 0.02, '#a9ccd6'); put(g, 1.7, 2.3, 0.12, 0, 1.36, d / 2 + 0.05, '#5f8d9c');
    for (const u of [-0.43, -0.13, 0.13, 0.43]) put(g, 0.1, 2.5, 0.16, u * w, 1.4, d / 2 + 0.06, '#8a6446');
    for (const u of [-1, 1]) put(g, 0.08, 1.5, d * 0.62, u * (w / 2 + 0.02), 1.8, 0, '#a9ccd6'); for (const u of [-0.27, 0.27]) put(g, w * 0.36, 1.1, 0.08, u * w, 2, -d / 2 - 0.02, '#a9ccd6');
    put(g, w + 1.6, 0.22, d + 2.2, 0, 3.22, 0.3, '#9a6f48'); put(g, w + 1.7, 0.1, d + 2.3, 0, 3.38, 0.3, '#5f7d52');
    for (const u of [-1, 1]) put(g, 0.16, 3.1, 0.16, u * (w / 2 + 0.5), 1.6, d / 2 + 1.15, '#8a6446');
    const tex = canvasTex(512, 128, (c) => { c.fillStyle = g.c; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 54px Pretendard, "Noto Sans KR", sans-serif'; c.fillText(`${GALLERY.ko} ${g.n}`, 256, 62); c.font = '600 30px sans-serif'; c.fillText(`${GALLERY.en} ${g.n}`, 256, 104); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: tex })), [sx, sz] = turned(g, 0, d / 2 + 1.42); s.position.set(sx, 2.98, sz); s.rotation.y = g.ry; scene.add(s);
    colliders.push({ p: boxOf(g, w, d) });
  }
  // The sports ground: a court each with its lines and a net or hoops.
  [[-350, -56, '#5f93b8'], [-337, -52, '#c98a56'], [-323, -48, '#6aa56a']].forEach(([x, z, c], i) => {
    const o = { x, z, ry: -0.28 }; put(o, 9.4, 0.05, 6, 0, 0.045, 0, c);
    for (const v of [-2.6, 2.6]) put(o, 8.4, 0.02, 0.08, 0, 0.08, v, '#ffffff'); for (const u of [-4.2, 0, 4.2]) put(o, 0.08, 0.02, 5.2, u, 0.08, 0, '#ffffff');
    if (i === 1) for (const s of [-1, 1]) { put(o, 0.12, 2.9, 0.12, s * 4.6, 1.45, 0, '#5a6a70'); put(o, 0.08, 0.8, 1.2, s * 4.4, 2.8, 0, '#f4f6f7'); put(o, 0.4, 0.05, 0.4, s * 4.1, 2.55, 0, '#e5673a'); }
    else { for (const s of [-1, 1]) put(o, 0.09, 1.3, 0.09, 0, 0.65, s * 3, '#5a6a70'); put(o, 0.04, 0.55, 6, 0, 0.98, 0, '#e9eef0'); colliders.push({ p: boxOf(o, 0.3, 6.1), low: true }); }
  });
  // The Bridge Walk and the wetland's boardwalk.
  DECKS.forEach((p, n) => {
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), o = { x: (ax + bx) / 2, z: (az + bz) / 2, ry };
      put(o, l + 0.5, 0.05, 2.8, 0, 0.05, 0, '#8d6340');
      for (let q = 0.25; q < l; q += 0.55) put(o, 0.48, 0.03, 2.7, q - l / 2, 0.075, 0, rnd(Math.round(q * 20), n * 9 + i) > 0.5 ? '#c08e5c' : '#b38050');
    }
  });
  for (const [x, z, ry] of deckRails(ponds)) { const o = { x, z, ry }; put(o, 1.02, 0.07, 0.08, 0, 0.95, 0, '#6f4d33'); put(o, 0.09, 0.95, 0.09, 0, 0.47, 0, '#6f4d33'); }
  // Seongsu Bridge's way over the park (really there: nothing to climb).
  { const o = { x: -442, z: 62, ry: Math.atan2(10, -70) }; put(o, 6.4, 0.9, 88, 0, 8.4, 0, '#b9bec2'); for (const s of [-1, 1]) put(o, 0.2, 0.7, 88, s * 3.1, 9.1, 0, '#d4d8da'); }
  // A low hide to watch the birds from, by the wetland.
  { const o = { x: -335.2, z: -121, ry: 4.3 }; put(o, 3.6, 1.9, 0.14, 0, 0.95, 0, '#9a6f48'); put(o, 3, 0.24, 0.16, 0, 1.25, 0, '#4a3728'); put(o, 4, 0.12, 1.8, 0, 2, -0.7, '#7a5a3c'); colliders.push({ p: boxOf(o, 3.6, 0.3) }); }
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'forest-places'; scene.add(m);

  // Roses in a ring round the strawberry sculpture.
  for (let k = 0; k < 26; k++) { const a = (k / 26) * 6.283; if (Math.abs(Math.sin(a * 2)) < 0.2) continue; const C = [['#ff5a76', '#ff8fa8'], ['#ffd1dc', '#ffffff'], ['#ff9a5a', '#ffc08a'], ['#d43a52', '#ff5a76']][k % 4]; P.bush(ROSES.x + Math.cos(a) * 2.7, ROSES.z + Math.sin(a) * 2.7, 0.85, C, 'blossoms'); }
  // What you can't walk through.
  colliders.push({ p: pen }, { p: boxOf({ ...HILL }, 1.5, 1.5) }, { p: Array.from({ length: 12 }, (_, k) => [FOUNTAIN.x + Math.cos(k * 0.5236) * 3.9, FOUNTAIN.z + Math.sin(k * 0.5236) * 3.9]) }, { p: boxOf({ x: ROSES.x, z: ROSES.z, ry: 1.2 }, 1.8, 1.8) }, { p: boxOf({ x: -328, z: -20.4, ry: 2.9 }, 1.8, 1.8) });
  for (const l of ITEMS) if (l.type === 'sign') colliders.push({ p: boxOf(l, 2.6, 0.3), low: true });
  { const { w, d, door } = HOUSE, wall = (u, v, a, b) => { const [x, z] = turned(HOUSE, u, v); colliders.push({ p: boxOf({ x, z, ry: HOUSE.ry }, a, b) }); }, side = (w - door) / 2; wall(0, d / 2, w, 0.3); wall(-w / 2, 0, 0.3, d); wall(w / 2, 0, 0.3, d); wall(-w / 2 + side / 2, -d / 2, side, 0.3); wall(w / 2 - side / 2, -d / 2, side, 0.3); }
}
