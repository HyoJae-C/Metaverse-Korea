// A Christmas market drawn (core/xmas-market.js says where and when;
// game/xmas-market.js puts it out). Downloaded the first time you come near
// one in its season, never with the game.
//
// Every booth is the same shape, so each part is one InstancedMesh for all
// of them (floor, walls, counter, roof, snow on it, the shutter that is down
// while the market is shut, bulbs along the roof, the glow on the ground),
// plus their goods baked together and one sign texture. The tree is merged
// into a few meshes; the carousel is a still base and canopy and one
// InstancedMesh each for the reindeer and their poles, turned every frame.
// No real lights: bulbs glow by themselves and a soft pool lies under each.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { productModel } from './product-model.js';
import { snackModel } from './held.js';
import { localName } from './i18n.js';
import { mergeStatic } from './merge-static.js';
import { COUNTER_H } from './counter-face.js';
import { BOOTH, BOOTH_SELLER_Z, BOOTH_BUY_Z } from './xmas-market.js';

// What the booths sell: one thing each, as the night carts do (the store's
// "market" stalls and its products' "stall"). All food and drinks, eaten
// from the hand (a thing you could only carry is not sold: ui/shop-ui.js usable).
const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const XMAS_STORE = {
  id: 'xmas-market', category: 'market', carts: true,
  name: N('Christmas Market', '크리스마스 마켓', 'クリスマスマーケット', '圣诞市集'),
  market: { stalls: [
    { id: 'choco', name: N('Hot Chocolate', '핫초코', 'ホットチョコ', '热巧克力'), color: '#7a3b24' },
    { id: 'punch', name: N('Christmas Punch', '무알콜 뱅쇼', 'ノンアル・ホットワイン風', '无酒精热红酒'), color: '#a8322d' },
    { id: 'churro', name: N('Churros', '츄러스', 'チュロス', '吉事果'), color: '#c47a2c' },
    { id: 'wurst', name: N('Sausage Hot Dogs', '소시지 핫도그', 'ソーセージドッグ', '香肠热狗'), color: '#b5452b' },
    { id: 'stollen', name: N('Stollen', '슈톨렌', 'シュトーレン', '史多伦面包'), color: '#2f6b45' },
    { id: 'ginger', name: N('Gingerbread', '진저브레드', 'ジンジャーブレッド', '姜饼'), color: '#8a4b22' },
    { id: 'chestnut', name: N('Roasted Chestnuts', '군밤', '焼き栗', '烤栗子'), color: '#5c3a22' },
    { id: 'hotteok', name: N('Hotteok', '호떡', 'ホットク', '糖饼'), color: '#b8892b' },
    { id: 'eomuk', name: N('Fish Cake Skewers', '어묵꼬치', 'おでん串', '鱼饼串'), color: '#2f5f8a' },
    { id: 'goguma', name: N('Roasted Sweet Potatoes', '군고구마', '焼き芋', '烤红薯'), color: '#6a3a5a' },
  ] },
  products: [
    { id: 'xm-choco', stall: 'choco', model: 'cup', color: '#5b3a26', price: 4500, noGift: true,
      name: N('Hot Chocolate', '핫초코', 'ホットチョコ', '热巧克力'),
      desc: N('Thick hot chocolate with a marshmallow on top, to hold on a cold night.', '마시멜로를 올린 진한 핫초코. 추운 밤에 손에 쥐고 다녀요.', 'マシュマロをのせた濃いホットチョコ。寒い夜に手に持って歩きます。', '加了棉花糖的浓热巧克力，冷夜里捧在手上。') },
    { id: 'xm-punch', stall: 'punch', model: 'cup', color: '#a8322d', price: 4500, noGift: true,
      name: N('Alcohol-free Christmas Punch', '무알콜 뱅쇼', 'ノンアルコールのホットワイン風ドリンク', '无酒精热红酒'),
      desc: N('Warm grape juice simmered with orange, cinnamon and cloves, like mulled wine but with no alcohol.', '오렌지·계피·정향을 넣고 끓인 따뜻한 포도 주스예요. 뱅쇼 맛, 알코올은 없어요.', 'オレンジ、シナモン、クローブで煮た温かいぶどうジュース。ホットワインの味でアルコールなし。', '用橙子、肉桂和丁香煮的热葡萄汁，热红酒的味道，不含酒精。') },
    { id: 'xm-churro', stall: 'churro', model: 'churro', snack: 'churro', color: '#c98a3a', price: 3500, noGift: true,
      name: N('Churros', '츄러스', 'チュロス', '吉事果'),
      desc: N('Fried dough sticks rolled in cinnamon sugar, hot from the fryer.', '갓 튀겨 시나몬 설탕을 묻힌 츄러스예요.', '揚げたてにシナモンシュガーをまぶしたチュロス。', '刚炸好、裹满肉桂糖的吉事果。') },
    { id: 'xm-wurst', stall: 'wurst', model: 'hotdog', snack: 'hotdog', color: '#b5452b', price: 5000, noGift: true,
      name: N('Sausage hot dog', '소시지 핫도그', 'ソーセージドッグ', '香肠热狗'),
      desc: N('A grilled sausage in a soft bun with mustard, as at a German Christmas market.', '구운 소시지를 부드러운 빵에 끼우고 머스터드를 뿌렸어요. 독일 크리스마스 마켓처럼요.', '焼いたソーセージをやわらかいパンに挟んでマスタードを。ドイツのクリスマスマーケット風。', '烤香肠夹在软面包里，挤上芥末酱，像德国圣诞市集那样。') },
    { id: 'xm-stollen', stall: 'stollen', model: 'bread', color: '#efe2c6', price: 6000, noGift: true,
      name: N('Stollen slice', '슈톨렌 한 조각', 'シュトーレン（ひと切れ）', '史多伦面包（一片）'),
      desc: N('German Christmas bread full of dried fruit and nuts, under a thick coat of powdered sugar.', '말린 과일과 견과가 가득한 독일 크리스마스 빵. 슈거파우더가 두껍게 덮여 있어요.', 'ドライフルーツとナッツたっぷりのドイツのクリスマスパン。粉砂糖がたっぷり。', '满是果干和坚果的德国圣诞面包，裹着厚厚的糖粉。') },
    { id: 'xm-ginger', stall: 'ginger', model: 'bread', color: '#a8642c', price: 3000, noGift: true,
      name: N('Gingerbread cookie', '진저브레드 쿠키', 'ジンジャーブレッドクッキー', '姜饼人饼干'),
      desc: N('A spiced cookie shaped like a little man, with white icing buttons.', '하얀 아이싱 단추를 단 사람 모양 생강 쿠키예요.', '白いアイシングのボタンがついた人型のスパイスクッキー。', '小人形状的香料饼干，点着白色糖霜纽扣。') },
    { id: 'xm-chestnut', stall: 'chestnut', model: 'bread', color: '#7a4a2a', price: 3000, noGift: true,
      name: N('Roasted chestnuts', '군밤', '焼き栗', '烤栗子'),
      desc: N('Chestnuts roasted over charcoal, in a paper bag that keeps your hands warm.', '숯불에 구운 군밤. 종이봉투째 들면 손도 따뜻해요.', '炭火で焼いた栗。紙袋ごと持つと手も温まります。', '炭火烤的栗子，捧着纸袋手也暖和。') },
    { id: 'xm-hotteok', stall: 'hotteok', model: 'bread', color: '#c78a3f', price: 2500, noGift: true,
      name: N('Hotteok', '호떡', 'ホットク', '糖饼'),
      desc: N('A Korean winter pancake, crisp outside, with melted brown sugar, cinnamon and seeds inside.', '겉은 바삭하고 속엔 흑설탕·계피·씨앗이 녹아 있는 겨울 호떡이에요.', '外はカリッと、中は黒糖とシナモン、ナッツがとろける韓国の冬のおやつ。', '外酥里嫩，里面是融化的红糖、肉桂和坚果，韩国冬天的小吃。') },
    { id: 'xm-eomuk', stall: 'eomuk', model: 'skewer', color: '#d9a65a', price: 3000, noGift: true,
      name: N('Fish cake skewers', '어묵꼬치', 'おでん串', '鱼饼串'),
      desc: N('Folded fish cakes on skewers, simmered in a hot, clear broth.', '뜨끈한 국물에 푹 담가 둔 어묵꼬치예요.', '熱いだしでじっくり煮た韓国のおでん串。', '在热汤里煮透的鱼饼串。') },
    { id: 'xm-goguma', stall: 'goguma', model: 'bread', color: '#8a3f5a', price: 3000, noGift: true,
      name: N('Roasted sweet potato', '군고구마', '焼き芋', '烤红薯'),
      desc: N('A sweet potato roasted in a drum until the inside goes soft and golden.', '드럼통에서 구워 속이 노랗고 말랑한 군고구마예요.', 'ドラム缶で焼いて中が黄金色にほくほくの焼き芋。', '在铁桶里烤到里面金黄软糯的红薯。') },
  ],
};
// The market's name over each end of the lane (kept in Korean and English
// on the board, as the real one is; translated with the signs button).
export const XMAS_SIGN = N('Gwanghwamun Christmas Market', '광화문 크리스마스 마켓', '光化門クリスマスマーケット', '光化门圣诞市集');
export const XMAS_SELLER = N('Market seller', '마켓 상인', 'マーケットの店員', '市集摊主');

const lambert = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const SIGN_PX = 72;

// The glow under a lamp: a soft round texture, shared.
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,200,120,1)'); grad.addColorStop(0.45, 'rgba(255,170,90,0.4)'); grad.addColorStop(1, 'rgba(255,150,70,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// A reindeer for the carousel, one geometry with its colours in it (facing
// +x, the way it goes round): body, neck, head, antlers, a red nose, legs.
function reindeerGeometry() {
  const parts = [];
  const add = (geo, x, y, z, color, rz = 0) => {
    geo.rotateZ(rz); geo.translate(x, y, z);
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  add(new THREE.BoxGeometry(0.8, 0.34, 0.3), 0, 0, 0, '#9a6236'); // body (the saddle on top, y 0.17)
  add(new THREE.BoxGeometry(0.34, 0.06, 0.32), -0.04, 0.2, 0, '#c62f2f'); // saddle
  add(new THREE.BoxGeometry(0.16, 0.36, 0.16), 0.36, 0.26, 0, '#9a6236', -0.5); // neck
  add(new THREE.BoxGeometry(0.3, 0.17, 0.17), 0.52, 0.44, 0, '#a8703f'); // head
  add(new THREE.SphereGeometry(0.06, 8, 6), 0.69, 0.43, 0, '#ff2a2a'); // the red nose
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.04, 0.26, 0.04), 0.46, 0.64, s * 0.08, '#e8d2a8', s * 0.3); // antlers
    add(new THREE.BoxGeometry(0.14, 0.04, 0.04), 0.5, 0.7, s * 0.1, '#e8d2a8');
    for (const lx of [-0.3, 0.3]) add(new THREE.BoxGeometry(0.08, 0.36, 0.08), lx, -0.32, s * 0.1, '#7a4a28', lx > 0 ? -0.35 : 0.35); // legs, out in a gallop
  }
  return mergeGeometries(parts);
}

// site: core/xmas-market.js MARKET_SITES entry.
export function buildXmasMarket(site) {
  const group = new THREE.Group();
  group.name = 'xmas-market:' + site.id;
  const store = XMAS_STORE;
  const spots = site.booths;
  const stalls = store.market.stalls.slice(0, spots.length);
  const n = stalls.length;
  const m4 = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const frames = spots.slice(0, n).map(([x, z, ry]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, ry, 0)), one));
  const inst = (geo, mat, per, at, color) => {
    const mesh = new THREE.InstancedMesh(geo, mat, n * per);
    for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) {
      mesh.setMatrixAt(i * per + k, m4.multiplyMatrices(frames[i], at(part, k)));
      if (color) mesh.setColorAt(i * per + k, new THREE.Color(color(i, k)));
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    return mesh;
  };
  const place = (x, y, z, rx = 0, rz = 0) => (m) => m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), one);
  const { w, d, wall, peak } = BOOTH, hw = w / 2, hd = d / 2;

  // The booth: a plank floor, a back and two side walls, the counter in
  // front (in the stall's colour), a pitched roof with snow on it.
  const wood = lambert('#8a5a34'), woodLight = lambert('#b98552');
  inst(new THREE.BoxGeometry(w, 0.12, d), wood, 1, place(0, 0.06, 0));
  inst(new THREE.BoxGeometry(w, wall, 0.1), woodLight, 1, place(0, wall / 2, -hd + 0.05));
  inst(new THREE.BoxGeometry(0.1, wall, d), woodLight, 2, (m, k) => place(k ? hw - 0.05 : -hw + 0.05, wall / 2, 0)(m));
  inst(new THREE.BoxGeometry(w - 0.2, COUNTER_H, 0.45), wood, 1, place(0, COUNTER_H / 2, hd - 0.25));
  inst(new THREE.BoxGeometry(w - 0.1, 0.06, 0.6), lambert('#ffffff'), 1, place(0, COUNTER_H + 0.03, hd - 0.25), (i) => stalls[i].color);
  const slope = Math.atan2(peak - wall, hw), rafter = Math.hypot(hw, peak - wall) + 0.25;
  // (the ridge runs along z, front to back: the gable faces the customers)
  inst(new THREE.BoxGeometry(rafter, 0.08, d + 0.5), lambert('#6e3b22'), 2, (m, k) => place((k ? 1 : -1) * hw / 2, (wall + peak) / 2, 0, 0, (k ? -1 : 1) * slope)(m));
  inst(new THREE.BoxGeometry(rafter, 0.07, d + 0.52), lambert('#f6f8fb'), 2, (m, k) => place((k ? 1 : -1) * hw / 2, (wall + peak) / 2 + 0.07, 0, 0, (k ? -1 : 1) * slope)(m)); // snow
  // The gable over the counter: the sign hangs here.
  const gable = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, peak - wall)]);
  inst(new THREE.ShapeGeometry(gable), lambert('#c79a66', { side: THREE.DoubleSide }), 1, place(0, wall, hd));
  // The shutter: down over the counter while the market is shut.
  const shutters = inst(new THREE.BoxGeometry(w - 0.2, wall - COUNTER_H - 0.1, 0.05), lambert('#7a4b2a'), 1, place(0, (wall + COUNTER_H) / 2, hd - 0.02));
  // Bulbs along the roof's front edge, and a glow on the ground in front.
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#cdbf9e' });
  const BULBS = 7;
  const bulbs = inst(new THREE.SphereGeometry(0.06, 8, 6), bulbMat, BULBS, (m, k) => {
    const u = k / (BULBS - 1), x = -hw - 0.1 + u * (w + 0.2), y = peak - Math.abs(x) * (peak - wall) / hw - 0.08;
    return place(x, y, hd + 0.27)(m);
  }, (i, k) => ['#ffe08a', '#ff6b5a', '#8fe08a', '#7fb6ff'][k % 4]);
  const glowTex = glowTexture();
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glows = inst(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), glowMat, 1, place(0, 0.13, 1.2));
  glows.renderOrder = 1;

  // The name boards: one texture, a row for each booth, on one mesh.
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = SIGN_PX * Math.max(1, n);
  const signTex = new THREE.CanvasTexture(canvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const boards = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(2.2, 0.38);
    const uv = g.attributes.uv, v0 = 1 - (i + 1) / n, v1 = 1 - i / n;
    for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) > 0.5 ? v1 : v0);
    g.applyMatrix4(m4.multiplyMatrices(frames[i], place(0, wall + 0.28, hd + 0.02)(part)));
    boards.push(g);
  }
  group.add(new THREE.Mesh(n ? mergeGeometries(boards) : new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: signTex })));
  const drawSigns = (lang) => {
    const g = canvas.getContext('2d'), H = SIGN_PX;
    stalls.forEach((s, i) => {
      const y = i * H;
      g.fillStyle = '#fbf3e4'; g.fillRect(0, y, canvas.width, H);
      g.fillStyle = s.color; g.fillRect(0, y, canvas.width, 8); g.fillRect(0, y + H - 8, canvas.width, 8);
      const text = lang ? localName(s.name, lang) : s.name.ko || s.name.en;
      let px = 40;
      const font = () => `800 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
      g.font = font();
      while (g.measureText(text).width > canvas.width - 40 && px > 14) { px--; g.font = font(); }
      g.fillStyle = s.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, canvas.width / 2, y + H / 2 + 2);
    });
    signTex.needsUpdate = true;
  };

  // Goods on the counters, where you stand to look, the sellers' places.
  const products = [], vendors = [], colliders = [];
  const goods = new THREE.Group();
  group.add(goods);
  const up = new THREE.Vector3(0, 1, 0);
  stalls.forEach((stall, i) => {
    const [x, z, ry] = spots[i];
    const product = store.products.find((p) => p.stall === stall.id);
    if (product) {
      for (const gx of [-0.95, 0.75, 1.05]) { // (a few on the counter, clear of the seller's face)
        const model = product.snack ? snackModel(product.snack) : productModel(product.model, product.color, product);
        model.scale.setScalar(product.snack ? 2.4 : 1.5);
        const at = new THREE.Vector3(gx, 0, hd - 0.25).applyAxisAngle(up, ry);
        model.position.set(x + at.x, COUNTER_H + 0.06, z + at.z);
        model.rotation.y = ry;
        goods.add(model);
      }
      const pos = new THREE.Vector3(0, 0, BOOTH_BUY_Z).applyAxisAngle(up, ry).add(new THREE.Vector3(x, 0, z));
      products.push({ product, pos });
    }
    const v = new THREE.Vector3(0, 0, BOOTH_SELLER_Z).applyAxisAngle(up, ry).add(new THREE.Vector3(x, 0, z));
    vendors.push({ x: v.x, z: v.z, ry, stall: stall.id });
    const c = Math.cos(ry), s = Math.sin(ry), ex = hw + 0.05, ez = hd + 0.05;
    colliders.push([[-ex, -ez], [ex, -ez], [ex, ez], [-ex, ez]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]));
  });
  mergeStatic(goods);

  // The big tree: three tiers of green, a gold star, baubles and bulbs.
  const tree = new THREE.Group();
  const T = site.tree, th = T.h, tr = th * 0.3;
  tree.position.set(T.at[0], 0, T.at[1]);
  const greens = [];
  greens.push(new THREE.CylinderGeometry(0.35, 0.45, th * 0.12, 10).translate(0, th * 0.06, 0)); // trunk (coloured below)
  const tiers = [[1, 0.1, 0.45], [0.75, 0.38, 0.4], [0.5, 0.62, 0.38]];
  const leaf = [];
  for (const [rk, y0, hk] of tiers) leaf.push(new THREE.ConeGeometry(tr * rk, th * hk, 14).translate(0, th * y0 + th * hk / 2, 0));
  tree.add(new THREE.Mesh(greens[0], lambert('#5b3a22')));
  tree.add(new THREE.Mesh(mergeGeometries(leaf), lambert('#1f5a35', { flatShading: true })));
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(th * 0.06, 0), new THREE.MeshBasicMaterial({ color: '#d8c27a' }));
  star.position.y = th + th * 0.02;
  tree.add(star);
  // Baubles and bulbs round the cone (where its surface is at height y).
  const surface = (y) => { // radius of the tree's outline at height y (the tier it is in)
    let r = 0;
    for (const [rk, y0, hk] of tiers) { const a = th * y0, b = a + th * hk; if (y >= a && y <= b) r = Math.max(r, tr * rk * (1 - (y - a) / (b - a))); }
    return r;
  };
  const baubleN = 46, lightN = 90;
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(th * 0.022, 8, 6), lambert('#ffffff'), baubleN);
  const COLS = ['#d6262e', '#e8c040', '#f2f2f2', '#2b6fd6'];
  for (let i = 0; i < baubleN; i++) {
    const y = th * (0.14 + 0.78 * ((i * 0.618) % 1)), a = i * 2.39, r = surface(y) + 0.02;
    baubles.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * r, y, Math.cos(a) * r));
    baubles.setColorAt(i, new THREE.Color(COLS[i % 4]));
  }
  tree.add(baubles);
  const treeBulbMat = new THREE.MeshBasicMaterial({ color: '#d9cdb0' });
  const treeBulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(th * 0.012, 6, 4), treeBulbMat, lightN);
  for (let i = 0; i < lightN; i++) {
    const u = i / lightN, y = th * (0.12 + 0.82 * u), a = u * Math.PI * 2 * 7, r = surface(y) + 0.03; // (a spiral string round it, seven turns)
    treeBulbs.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  tree.add(treeBulbs);
  const treeGlow = new THREE.Mesh(new THREE.PlaneGeometry(th * 1.4, th * 1.4).rotateX(-Math.PI / 2), glowMat.clone());
  treeGlow.position.y = 0.14; treeGlow.renderOrder = 1;
  tree.add(treeGlow);
  group.add(tree);
  colliders.push(ring(T.at[0], T.at[1], tr * 0.95, 12));

  // The carousel: a round deck, a middle post, a striped canopy with bulbs
  // round its rim; eight reindeer on gold poles go round and bob.
  const C = site.carousel, R = C.r, CANOPY_Y = 3.2;
  const car = new THREE.Group();
  car.position.set(C.at[0], 0, C.at[1]);
  car.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.1, 0.3, 28).translate(0, 0.15, 0), lambert('#f1e6d2')));
  car.add(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.12, R + 0.12, 0.08, 28).translate(0, 0.3, 0), lambert('#c62f2f')));
  car.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, CANOPY_Y, 12).translate(0, CANOPY_Y / 2, 0), lambert('#e9d9a8')));
  // The canopy: red and white wedges (vertex colours on one cone).
  const cone = new THREE.ConeGeometry(R + 0.35, 1.3, 16, 1, true).translate(0, CANOPY_Y + 0.65, 0).toNonIndexed();
  const cc = new Float32Array(cone.attributes.position.count * 3), red = new THREE.Color('#c62f2f'), white = new THREE.Color('#f7f3ea');
  for (let i = 0; i < cone.attributes.position.count; i++) {
    const a = Math.atan2(cone.attributes.position.getX(i), cone.attributes.position.getZ(i));
    const k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16 + 0.001) % 2 ? red : white;
    cc.set([k.r, k.g, k.b], i * 3);
  }
  cone.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  car.add(new THREE.Mesh(cone, lambert('#ffffff', { vertexColors: true, side: THREE.DoubleSide, flatShading: true })));
  car.add(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.36, R + 0.36, 0.3, 28, 1, true).translate(0, CANOPY_Y - 0.1, 0), lambert('#d8b04a', { side: THREE.DoubleSide })));
  const topBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#d8c27a' }));
  topBall.position.y = CANOPY_Y + 1.4;
  car.add(topBall);
  const rimN = 32;
  const rimBulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), bulbMat, rimN);
  for (let i = 0; i < rimN; i++) { const a = (i / rimN) * Math.PI * 2; rimBulbs.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * (R + 0.38), CANOPY_Y - 0.1, Math.cos(a) * (R + 0.38))); }
  car.add(rimBulbs);
  const HORSES = 8, RIDE_R = R - 0.9;
  const deer = new THREE.InstancedMesh(reindeerGeometry(), lambert('#ffffff', { vertexColors: true }), HORSES);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, CANOPY_Y - 0.35, 6), lambert('#d8b04a'), HORSES);
  car.add(deer, poles);
  group.add(car);
  colliders.push(ring(C.at[0], C.at[1], R + 0.15, 16));
  // Where reindeer i is when the carousel has turned by `turn` (radians)
  // and the music has played t seconds: { x, z, y (saddle top), ry (facing
  // the way it goes) } in the scene's metres.
  const BODY_Y = 0.95, BOB = 0.18;
  const horseAt = (i, turn, t) => {
    const a = turn + (i / HORSES) * Math.PI * 2;
    const lx = Math.sin(a) * RIDE_R, lz = Math.cos(a) * RIDE_R;
    const y = BODY_Y + Math.sin(t * 2.2 + i * 1.7) * BOB * 0.5;
    // (y: where a rider's feet go, as for a 0.38 m chair, so the sitting pose rests on the saddle at body + 0.23)
    return { x: C.at[0] + lx, z: C.at[1] + lz, y: y + 0.23 - 0.38, body: y, ry: a + Math.PI / 2, lx, lz }; // (facing the way round)
  };
  const v3 = new THREE.Vector3();
  const spin = (turn, t) => {
    for (let i = 0; i < HORSES; i++) {
      const h = horseAt(i, turn, t);
      // (the reindeer's nose points +x in its own frame: turned to face the way round)
      q.setFromEuler(e.set(0, h.ry - Math.PI / 2, 0)); // (= the angle round: +x turned onto the tangent)
      deer.setMatrixAt(i, m4.compose(v3.set(h.lx, h.body, h.lz), q, one));
      poles.setMatrixAt(i, m4.compose(v3.set(h.lx, 0.3 + (CANOPY_Y - 0.35) / 2, h.lz), q, one));
    }
    deer.instanceMatrix.needsUpdate = true;
    poles.instanceMatrix.needsUpdate = true;
  };
  spin(0, 0);

  // The market's name over each end of the lane: two posts and a board.
  const archCanvas = document.createElement('canvas');
  archCanvas.width = 1024; archCanvas.height = 160;
  const archTex = new THREE.CanvasTexture(archCanvas);
  archTex.colorSpace = THREE.SRGBColorSpace;
  const archGeos = [], postGeos = [];
  for (const [x, z, ry] of site.arches || []) {
    const f = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, ry, 0)), one);
    for (const s of [-1, 1]) postGeos.push(new THREE.CylinderGeometry(0.12, 0.14, 4.2, 8).translate(s * 5, 2.1, 0).applyMatrix4(f));
    // (a board each way, back to back: read from both ends of the lane)
    archGeos.push(new THREE.PlaneGeometry(8.6, 1.35).translate(0, 4.0, 0.05).applyMatrix4(f));
    archGeos.push(new THREE.PlaneGeometry(8.6, 1.35).rotateY(Math.PI).translate(0, 4.0, -0.05).applyMatrix4(f));
  }
  if (postGeos.length) {
    group.add(new THREE.Mesh(mergeGeometries(postGeos), lambert('#7a4b2a')));
    group.add(new THREE.Mesh(mergeGeometries(archGeos), new THREE.MeshBasicMaterial({ map: archTex })));
  }
  const drawArch = (lang) => {
    const g = archCanvas.getContext('2d'), W = archCanvas.width, H = archCanvas.height;
    g.fillStyle = '#1f5a35'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d8b04a'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6df';
    const main = lang ? localName(XMAS_SIGN, lang) : XMAS_SIGN.ko, sub = lang ? '' : XMAS_SIGN.en;
    let px = sub ? 64 : 78;
    const font = () => `900 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
    g.font = font();
    while (g.measureText('🎄 ' + main + ' 🎄').width > W - 60 && px > 20) { px--; g.font = font(); }
    g.fillText('🎄 ' + main + ' 🎄', W / 2, sub ? H * 0.4 : H / 2);
    if (sub) { g.font = '700 34px system-ui, sans-serif'; g.fillStyle = '#d8e8d8'; g.fillText(sub, W / 2, H * 0.78); }
    archTex.needsUpdate = true;
  };
  const setSignLang = (lang) => { drawSigns(lang); drawArch(lang); };
  setSignLang(null);

  // Open (0..1, with the dusk): shutters up, bulbs and the tree lit, the
  // glow on the ground. Shut: shutters down, everything dark.
  let shown = -1;
  const lit = new THREE.Color('#fff2c0'), unlit = new THREE.Color('#cdbf9e'), treeLit = new THREE.Color('#fff0b0'), treeUnlit = new THREE.Color('#d9cdb0');
  const setLit = (k) => {
    if (Math.abs(k - shown) < 0.01) return;
    shown = k;
    bulbMat.color.copy(unlit).lerp(lit, Math.min(1, k * 1.5));
    treeBulbMat.color.copy(treeUnlit).lerp(treeLit, Math.min(1, k * 1.5));
    star.material.color.set(k > 0.05 ? '#ffe680' : '#d8c27a');
    glowMat.opacity = 0.5 * k;
    treeGlow.material.opacity = 0.55 * k;
    glows.visible = treeGlow.visible = k > 0.02;
  };
  const setOpen = (open) => { shutters.visible = !open; };
  setLit(0);
  setOpen(false);
  return { group, store, products, vendors, colliders, horses: HORSES, horseAt, spin, setLit, setOpen, setSignLang, bulbs };
}

// A round footprint as a polygon (collision is polygons).
function ring(x, z, r, k) {
  const out = [];
  for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2; out.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); }
  return out;
}
