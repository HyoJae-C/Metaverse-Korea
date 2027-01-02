// The furniture shops' pieces as the bag, the shops' shelves and the street
// need them: names, sizes and seats, no drawing. How each looks is in
// core/furniture-shop.js, core/furniture-gangnam.js and
// core/furniture-winter.js and core/furniture-fun.js, which come with the rooms.
// [id, emoji, footprint [w, d], seat, name]
// seat: false, true (one person), 2 (two side by side), 'floor' (two
// floor cushions) or 'bed' (two lie down); see furnitureSeats in furniture.js.
import { APPLIANCES } from './appliances.js';
import { PET_FURNITURE } from './furniture-pets.js';
import { PILLOW_FURNITURE } from './body-pillow.js';

// How high the hammock's ropes meet the stand: what it swings about (core/furniture.js SWINGS).
export const HAMMOCK_HOOK = 0.94;

// Limited-time ones (Yozi 2026-12-26): gone 7 days after buying; buying one
// again adds 7 days, once. The server drops them too (supabase/260).
export const WINTER_TIMED = ['f-fireplace', 'f-quilt-table', 'f-tent'];
export const WINTER_SECS = 7 * 24 * 3600;
// Pieces with a light or a fire of their own, switched like a lamp (core/furniture.js isLamp).
export const WINTER_LIT = ['f-fireplace', 'f-pocha', 'f-loft-bed', 'f-tent'];
// How high the hanging chair's hook is: what it swings about (core/furniture.js SWINGS).
export const EGG_HOOK = 1.78;
// Where people sit and lie, in the piece's own x (right) and z (front); y:
// the height of what they lie or sit on, when it isn't a chair. also: the
// other place offered with this one.
const LOFT_TOP = { x: 0, z: -0.17, y: 1.51, lie: true, bed: true, mat: true, reach: 0.5, stand: [1.05, 0.5] };
export const WINTER_SEATS = {
  quilt: { seat: 4, floor: true, spots: [[0, -0.72, 0], [0, 0.72, Math.PI], [-0.8, 0, Math.PI / 2], [0.8, 0, -Math.PI / 2]].map(([x, z, ry]) => ({ x, z, ry, mat: true, cushion: true, y: 0.02, stand: [x * 1.65, z * 1.75] })) },
  pocha: { seat: 2, spots: [-0.45, 0.45].map((x) => ({ x, z: 0.44, ry: Math.PI, stand: [x, 1.15] })) },
  loft: { seat: 2, floor: true, spots: [{ x: 0.08, z: 0.3, ry: Math.PI / 2, y: 0.11, mat: true, cushion: true, reach: 1, stand: [1.05, 0.3], also: LOFT_TOP }, LOFT_TOP] },
  tent: { seat: 2, floor: true, spots: [-0.33, 0.33].map((x) => ({ x, z: -0.15, y: 0.1, lie: true, bed: true, mat: true, reach: 0.9, stand: [x, 1.45] })) },
  egg: { seat: true, spots: [{ x: 0, z: 0.05, recline: true, stand: [0, 1.1] }] }, // (the legs out over the rim)
  recliner: { seat: true, spots: [{ x: 0, z: 0.05, recline: true, stand: [0, 1.15] }] },
};
// January 2027: pieces you do something with (game/home-fun.js). fun: which;
// own: stood on or at, not sat on (only its button or the stick gets you off).
export const FUN_SEATS = {
  kiln: { seat: 2, floor: true, spots: [-0.3, 0.3].map((x) => ({ x, z: 0.12, y: 0.115, fun: 'kiln', mat: true, cushion: true, reach: 0.5, stand: [x, 1.5] })) },
  ramen: { seat: 2, spots: [-0.45, 0.45].map((x) => ({ x, z: 0.44, ry: Math.PI, fun: 'ramen', stand: [x, 1.15] })) },
  massage: { seat: true, spots: [{ x: 0, z: 0.05, fun: 'massage', recline: true, stand: [0, 1.25] }] },
  piano: { seat: true, spots: [{ x: 0, z: 0.28, ry: Math.PI, fun: 'piano', stand: [0.75, 0.75] }] },
  tramp: { seat: true, floor: true, spots: [{ x: 0, z: 0, y: 0.38, fun: 'tramp', own: true, reach: 0.5, stand: [0, 1.25] }] },
  foos: { seat: 2, floor: true, spots: [1, -1].map((s) => ({ x: 0, z: s * 0.68, ry: s > 0 ? Math.PI : 0, fun: 'foos', side: s > 0 ? 0 : 1, own: true, stand: [0, s * 0.95] })) },
};
const FUN_FURNITURE = [
  ['f-kiln', '🥚', [2.1, 2.1], 'kiln', { en: 'Mini jjimjilbang', ko: '미니 찜질방', ja: 'ミニチムジルバン', zh: '迷你汗蒸房' }],
  ['f-ramen', '🍜', [1.8, 1.3], 'ramen', { en: 'Han River ramen corner', ko: '한강라면 코너', ja: '漢江ラーメンコーナー', zh: '汉江拉面角' }],
  ['f-massage', '💆', [1.0, 1.5], 'massage', { en: 'Massage chair', ko: '안마의자', ja: 'マッサージチェア', zh: '按摩椅' }],
  ['f-piano', '🎹', [1.56, 1.1], 'piano', { en: 'Upright piano', ko: '업라이트 피아노', ja: 'アップライトピアノ', zh: '立式钢琴' }],
  ['f-trampoline', '🤸', [1.8, 1.8], 'tramp', { en: 'Trampoline', ko: '트램펄린', ja: 'トランポリン', zh: '蹦床' }],
  ['f-foosball', '⚽', [1.4, 1.1], 'foos', { en: 'Foosball table', ko: '테이블 축구', ja: 'テーブルサッカー', zh: '桌上足球' }],
];
export const FIRE_TEXT = {
  on: { en: 'Light the fire', ko: '불 피우기', ja: '火をつける', zh: '生火', es: 'Encender el fuego', fr: 'Allumer le feu', pt: 'Acender o fogo', id: 'Nyalakan api', th: 'จุดไฟ', vi: 'Nhóm lửa', ar: 'أشعل النار' },
  off: { en: 'Put out the fire', ko: '불 끄기', ja: '火を消す', zh: '熄火', es: 'Apagar el fuego', fr: 'Éteindre le feu', pt: 'Apagar o fogo', id: 'Padamkan api', th: 'ดับไฟ', vi: 'Dập lửa', ar: 'أطفئ النار' },
};

export const WINTER_FURNITURE = [
  ['f-fireplace', '🔥', [1.5, 0.5], false, { en: 'Stone fireplace', ko: '벽난로', ja: '暖炉', zh: '壁炉' }],
  ['f-egg-chair', '🥚', [1.05, 1.05], 'egg', { en: 'Hanging rattan chair', ko: '라탄 행잉 체어', ja: 'ラタンのハンギングチェア', zh: '藤编吊椅' }],
  ['f-quilt-table', '🍊', [1.7, 1.5], 'quilt', { en: 'Warm quilt table', ko: '이불 난로 탁자', ja: 'こたつ', zh: '暖被桌' }],
  ['f-pocha', '🍢', [1.8, 1.3], 'pocha', { en: 'Home pojangmacha', ko: '홈 포장마차', ja: 'おうちポジャンマチャ', zh: '居家布帐马车' }],
  ['f-loft-bed', '🪜', [1.25, 1.75], 'loft', { en: 'Loft bed with a den', ko: '아지트 벙커 침대', ja: 'ロフトベッド', zh: '阁楼床' }],
  ['f-tent', '⛺', [1.9, 1.8], 'tent', { en: 'Indoor camping tent', ko: '실내 캠핑 텐트', ja: '室内キャンプテント', zh: '室内露营帐篷' }],
  ['f-recliner', '💺', [0.95, 1.25], 'recliner', { en: 'Leather recliner', ko: '가죽 리클라이너', ja: 'レザーリクライナー', zh: '真皮躺椅' }],
];

export const SHOP_FURNITURE = [
  // --- Traditional: 전통 가구 ---
  ['f-najeon', '🗄️', [1.2, 0.5], false, { en: 'Mother-of-pearl wardrobe', ko: '자개장', ja: '螺鈿のたんす', zh: '螺钿衣柜' }],
  ['f-bandaji', '🧰', [0.9, 0.45], false, { en: 'Bandaji chest', ko: '반닫이', ja: 'パンダジ（衣装箱）', zh: '半开柜' }],
  ['f-tea-table', '🍵', [0.8, 0.55], false, { en: 'Floor tea table', ko: '좌식 찻상', ja: '座卓の茶台', zh: '矮茶桌' }],
  ['f-bangseok', '🟥', [1.0, 0.55], 'floor', { en: 'Floor cushions', ko: '방석 두 개', ja: '座布団ふたつ', zh: '坐垫两个' }],
  ['f-byeongpung', '🎎', [1.6, 0.4], false, { en: 'Folding screen', ko: '병풍', ja: '屏風', zh: '屏风' }],
  // --- Retro Euljiro: 레트로 ---
  ['f-retro-sofa', '🛋️', [1.7, 0.8], 2, { en: 'Retro check sofa', ko: '레트로 체크 소파', ja: 'レトロなチェックのソファ', zh: '复古格纹沙发' }],
  ['f-steel-stool', '🪑', [0.4, 0.4], true, { en: 'Steel stool', ko: '철제 원형 의자', ja: 'スチールの丸椅子', zh: '铁艺圆凳' }],
  ['f-crt-tv', '📺', [0.7, 0.55], false, { en: 'Old-school box TV', ko: '브라운관 TV', ja: 'ブラウン管テレビ', zh: '显像管电视' }],
  ['f-record', '🎶', [0.9, 0.45], false, { en: 'Record player cabinet', ko: '전축 장식장', ja: 'レコードプレーヤーのキャビネット', zh: '唱机柜' }],
  // --- Modern: 모던 ---
  ['f-modular', '🛋️', [2.2, 0.9], 2, { en: 'Modular sofa', ko: '모듈 소파', ja: 'モジュールソファ', zh: '模块沙发' }],
  ['f-beanbag', '🫘', [0.8, 0.8], true, { en: 'Bean bag', ko: '빈백', ja: 'ビーズクッション', zh: '懒人沙发' }],
  ['f-mirror', '🪞', [0.7, 0.3], false, { en: 'Round wavy mirror', ko: '웨이브 원형 거울', ja: '波形の丸い鏡', zh: '波浪圆镜' }],
  ['f-cloud-shelf', '☁️', [1.1, 0.3], false, { en: 'Arch bookshelf', ko: '아치 책장', ja: 'アーチ型の本棚', zh: '拱形书架' }],
  ['f-fabric-bed', '🛏️', [1.7, 2.2], 'bed', { en: 'Upholstered bed', ko: '패브릭 침대', ja: 'ファブリックベッド', zh: '布艺床' }],
  // --- Cute beds: 꽃잠 침대 (Yozi 2026-11-18: cute beds, like a big flower quilt) ---
  ['f-flower-bed', '🌺', [1.6, 2.1], 'bed', { en: 'Big flower quilt bed', ko: '큰 꽃무늬 이불 침대', ja: '大きな花柄布団のベッド', zh: '大花被子床' }],
  ['f-cloud-bed', '☁️', [1.6, 2.1], 'bed', { en: 'Cloud bed', ko: '구름 침대', ja: '雲のベッド', zh: '云朵床' }],
  ['f-bear-bed', '🧸', [1.6, 2.1], 'bed', { en: 'Teddy bear bed', ko: '곰돌이 침대', ja: 'くまのベッド', zh: '小熊床' }],
  // --- Woodwork: 원목 공방 ---
  ['f-wood-table', '🪵', [1.6, 0.9], false, { en: 'Solid wood dining table', ko: '원목 식탁', ja: '無垢材のダイニングテーブル', zh: '实木餐桌' }],
  ['f-wood-bench', '🪑', [1.4, 0.4], 2, { en: 'Wooden bench', ko: '원목 벤치', ja: '木のベンチ', zh: '木长凳' }],
  ['f-rocking', '🪑', [0.7, 0.9], true, { en: 'Rocking chair', ko: '흔들의자', ja: 'ロッキングチェア', zh: '摇椅' }],
  ['f-wood-shelf', '🪵', [1.2, 0.35], false, { en: 'Ladder shelf', ko: '원목 사다리 선반', ja: '木のはしご棚', zh: '实木梯形架' }],
  // --- More for the seven shops of three ---
  ['f-gyeongdae', '🪞', [0.5, 0.4], false, { en: 'Gyeongdae dressing box', ko: '경대', ja: 'キョンデ（鏡台）', zh: '镜台' }],
  ['f-radio', '📻', [0.45, 0.25], false, { en: 'Vintage radio', ko: '진공관 라디오', ja: '真空管ラジオ', zh: '电子管收音机' }],
  ['f-jukebox', '🎵', [0.7, 0.5], false, { en: 'Jukebox', ko: '주크박스', ja: 'ジュークボックス', zh: '点唱机' }],
  // --- Two more shops (Yozi 2026-11-22 picked five): 느긋한 오후 (a low
  ['f-low-table', '☕', [1.1, 0.6], false, { en: 'Low coffee table', ko: '거실 좌탁', ja: 'リビングのローテーブル', zh: '客厅矮茶几' }],
  ['f-grand-clock', '🕰️', [0.5, 0.32], false, { en: 'Grandfather clock', ko: '괘종시계', ja: '振り子の大時計', zh: '落地摆钟' }],
  ['f-hammock', '🏝️', [0.9, 2.3], 'hammock', { en: 'Hammock on a stand', ko: '해먹', ja: 'スタンド付きハンモック', zh: '带支架的吊床' }],
  ['f-vanity', '💄', [0.9, 0.85], 'vanity', { en: 'Vanity with a stool', ko: '화장대와 의자', ja: 'スツール付きドレッサー', zh: '梳妆台和凳子' }],
  ['f-clothes-rack', '👗', [1.2, 0.5], false, { en: 'Clothes rack', ko: '옷걸이 행거', ja: 'ハンガーラック', zh: '衣架' }],
  // --- Home appliances: 테헤란로, Gangnam (core/appliances.js) ---
  ...APPLIANCES,
  // --- 화이트 무드 and gaming, Gangnam ---
  // --- 화이트 무드: white and light oak ---
  ['f-white-sofa', '🛋️', [2.0, 0.9], 2, { en: 'White fabric sofa', ko: '화이트 패브릭 소파', ja: '白いファブリックソファ', zh: '白色布艺沙发' }],
  ['f-white-dining', '🍽️', [1.4, 1.0], 'dining', { en: 'Round white table and chairs', ko: '화이트 원형 식탁과 의자', ja: '白い丸テーブルと椅子', zh: '白色圆桌和椅子' }],
  ['f-white-shelf', '📚', [1.0, 0.36], false, { en: 'White open shelf', ko: '화이트 오픈 선반', ja: '白いオープンシェルフ', zh: '白色开放式书架' }],
  // --- Gaming: black with cyan neon ---
  ['f-gaming-chair', '🎮', [0.72, 0.72], true, { en: 'Gaming chair', ko: '게이밍 의자', ja: 'ゲーミングチェア', zh: '电竞椅' }],
  ['f-gaming-desk', '🖥️', [1.4, 0.7], false, { en: 'Gaming desk with two monitors', ko: '게이밍 책상과 모니터 2대', ja: 'モニター2台のゲーミングデスク', zh: '双屏电竞桌' }],
  ['f-arcade-mini', '🕹️', [0.6, 0.62], false, { en: 'Mini arcade machine', ko: '미니 오락기', ja: 'ミニアーケード筐体', zh: '迷你街机' }],
  // --- A dog house and a cat tower, from the animal cafés (core/furniture-pets.js) ---
  ...PET_FURNITURE,
  // --- Body pillows, from Kkuljam Pajamas (core/body-pillow.js) ---
  ...PILLOW_FURNITURE,
  // --- Winter 2026: fireplace, quilt table, pojangmacha, hanging chair, recliner, loft bed, tent ---
  ...WINTER_FURNITURE,
  // --- January 2027: kiln, ramen corner, massage chair, piano, trampoline, foosball ---
  ...FUN_FURNITURE,
];
