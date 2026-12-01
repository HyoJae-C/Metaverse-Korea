// MODU Department Store's own clothes (모두백화점, stores.json "haneul-dept"):
// the luxury floors' new shapes, at most two colours each, more unisex and
// men's than women's (item-design-direction). Each one is a model in
// data/characters/kaykit2.js (built in code, core/outfit-mesh.js, on the
// basic model so the face stays the same) and an item in data/wearables.js.
// Every brand in the store is made up; no real label, logo or pattern.
//   def: the outfit's shape (core/outfit-mesh.js); colors: its colours.
//   price: in ₩1,000s, like wearables.js. hex: the hanger's colour in the shop.
//   floor: the store floor it's sold on (2F casual, 3F women, 4F men, 5F sport).
const W = 0xf4f1ea;
const GOLD = 0xd4af37;

// A collarless tweed jacket with a braided trim and gold buttons: fine
// stripes stand in for the woven tweed.
const TWEED = { hem: 0.54, sleeve: 0.84, cuff: 'accent', collar: 'accent', placket: 'accent', pockets: 'stitch', stripes: { step: 0.035, width: 0.01, role: 'stitch' }, buttons: { role: 'accent2', n: 3, x: 0.05, top: 0.86, gap: 0.1 }, bulk: 0.012 };
// A sleeveless silk dress down to the ankles, a thin belt at the waist (its
// skirt is the dress model's own, data/skirts.js DRESS_SKIRTS).
const SILK = { hem: 0.6, sleeve: 0, collar: 'top', belt: 'accent' };
// A cashmere wrap coat: long, belted, no buttons.
const WRAP = { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', collar: 'top', lapel: 'accent3', belt: 'top', bulk: 0.022 };
// A double-breasted suit jacket over a white shirt and tie, black shoes.
const DSUIT = { dress: true, hem: 0.6, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'accent', lapel: 'accent3', tie: 'accent2', buttons: { role: 'stitch', n: 3, x: 0.06, top: 0.8, gap: 0.1, double: true }, bulk: 0.012 };
// A long double-breasted cashmere coat over a turtleneck.
const DCOAT = { dress: true, hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', panel: 'accent', turtle: 'accent', collar: 'top', lapel: 'accent3', buttons: { role: 'stitch', n: 3, x: 0.08, top: 0.8, gap: 0.13, double: true }, bulk: 0.02 };
// A leather rider jacket: short, a silver zip, a belt at the hem.
const RIDER = { hem: 0.52, sleeve: 0.84, cuff: 'top', collar: 'top', lapel: 'top', zip: 'accent', belt: 'top', pockets: 'accent', bulk: 0.014 };
// A quilted jacket with a corduroy collar and cuffs.
const QUILTED = { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'accent', placket: 'accent', pockets: 'stitch', quilt: true, bulk: 0.018 };
// A knitted polo: long sleeves, ribbed cuffs and hem, a buttoned placket.
const KNIT_POLO = { hem: 0.58, sleeve: 0.84, cuff: 'accent', rib: 'accent', collar: 'top', points: 'top', placket: 'accent', bulk: 0.01 };
// A ski jacket: quilted, sleeves in a second colour, a chest badge.
const SKI = { hem: 0.54, sleeve: 0.84, cuff: 'accent', collar: 'top', quilt: true, zip: 'accent', arms: 'accent2', badge: 'accent', bulk: 0.03 };
// A cable-knit tennis vest over a white polo shirt.
const TENNIS = { hem: 0.56, sleeve: 0.46, vest: true, arms: 'accent2', cuff: 'accent2', collar: 'accent2', points: 'accent2', rib: 'accent', bulk: 0.012 };
// A golf half-zip pullover with a small chest badge.
const GOLF = { hem: 0.58, sleeve: 0.84, cuff: 'top', rib: 'top', collar: 'accent', zip: 'accent', badge: 'accent', bulk: 0.012 };

const n = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const LUXE = [
  // 2F casual
  { id: 'quilted-navy', floor: 2, def: QUILTED, colors: { top: 0x2e3550, accent: 0x6b4a32, stitch: 0x252b42 }, hex: '#2e3550', price: 380, emoji: '🧥', name: n('Navy quilted jacket', '네이비 퀼팅 재킷', 'ネイビーのキルティングジャケット', '藏青色绗缝夹克') },
  { id: 'quilted-olive', floor: 2, def: QUILTED, colors: { top: 0x5a6440, accent: 0x4a3424, stitch: 0x4a5334 }, hex: '#5a6440', price: 380, emoji: '🧥', name: n('Olive quilted jacket', '올리브 퀼팅 재킷', 'オリーブのキルティングジャケット', '橄榄色绗缝夹克') },
  { id: 'knitpolo-cream', floor: 2, def: KNIT_POLO, colors: { top: 0xeee3cc, accent: 0xddd0b4 }, hex: '#eee3cc', price: 290, emoji: '🧶', name: n('Cream knit polo', '크림 니트 폴로', 'クリームのニットポロ', '奶油色针织Polo衫') },
  { id: 'knitpolo-navy', floor: 2, def: KNIT_POLO, colors: { top: 0x2c3557, accent: 0x242c4a }, hex: '#2c3557', price: 290, emoji: '🧶', name: n('Navy knit polo', '네이비 니트 폴로', 'ネイビーのニットポロ', '藏青色针织Polo衫') },
  // 3F women
  { id: 'tweed-ivory', floor: 3, def: TWEED, colors: { top: 0xf1ebdf, accent: 0x2b2b31, accent2: GOLD, stitch: 0xd8cfbf }, hex: '#f1ebdf', price: 980, emoji: '🧥', name: n('Ivory tweed jacket', '아이보리 트위드 재킷', 'アイボリーのツイードジャケット', '象牙白粗花呢外套') },
  { id: 'tweed-pink', floor: 3, def: TWEED, colors: { top: 0xeab8c4, accent: 0xf6f1e7, accent2: GOLD, stitch: 0xd79eac }, hex: '#eab8c4', price: 980, emoji: '🧥', name: n('Pink tweed jacket', '핑크 트위드 재킷', 'ピンクのツイードジャケット', '粉色粗花呢外套') },
  { id: 'dress-silk-champagne', floor: 3, dress: true, def: SILK, colors: { top: 0xe9d6b0, accent: GOLD }, hex: '#e9d6b0', price: 850, emoji: '👗', name: n('Champagne silk dress', '샴페인 실크 롱원피스', 'シャンパンのシルクワンピース', '香槟色真丝长裙') },
  { id: 'dress-silk-black', floor: 3, dress: true, def: SILK, colors: { top: 0x24232a, accent: GOLD }, hex: '#24232a', price: 850, emoji: '👗', name: n('Black silk dress', '블랙 실크 롱원피스', 'ブラックのシルクワンピース', '黑色真丝长裙') },
  { id: 'wrapcoat-ivory', floor: 3, def: WRAP, colors: { top: 0xefe7da, accent3: 0xe2d8c8 }, hex: '#efe7da', price: 1200, emoji: '🧥', name: n('Ivory cashmere wrap coat', '아이보리 캐시미어 랩코트', 'アイボリーのカシミヤラップコート', '象牙白羊绒裹身大衣') },
  { id: 'wrapcoat-cocoa', floor: 3, def: WRAP, colors: { top: 0x5a3b2c, accent3: 0x4c3124 }, hex: '#5a3b2c', price: 1200, emoji: '🧥', name: n('Cocoa cashmere wrap coat', '코코아 캐시미어 랩코트', 'ココアのカシミヤラップコート', '可可色羊绒裹身大衣') },
  // 4F men
  { id: 'dsuit-black', floor: 4, def: DSUIT, colors: { top: 0x23232a, accent: W, accent2: 0x3a3a44, shoes: 0x1d1d22, sole: 0x111114 }, hex: '#23232a', price: 1500, emoji: '🤵', name: n('Black double-breasted suit', '블랙 더블 수트', 'ブラックのダブルスーツ', '黑色双排扣西装') },
  { id: 'dsuit-navy', floor: 4, def: DSUIT, colors: { top: 0x26314f, accent: W, accent2: 0x8a2f45, shoes: 0x1d1d22, sole: 0x111114 }, hex: '#26314f', price: 1500, emoji: '🤵', name: n('Navy double-breasted suit', '네이비 더블 수트', 'ネイビーのダブルスーツ', '藏青色双排扣西装') },
  { id: 'dcoat-grey', floor: 4, def: DCOAT, colors: { top: 0x8d8f96, accent: 0x23232a, shoes: 0x1d1d22, sole: 0x111114 }, hex: '#8d8f96', price: 1300, emoji: '🧥', name: n('Grey double cashmere coat', '그레이 더블 캐시미어 코트', 'グレーのダブルカシミヤコート', '灰色双排扣羊绒大衣') },
  { id: 'dcoat-navy', floor: 4, def: DCOAT, colors: { top: 0x2c3450, accent: 0xeee6d3, shoes: 0x1d1d22, sole: 0x111114 }, hex: '#2c3450', price: 1300, emoji: '🧥', name: n('Navy double cashmere coat', '네이비 더블 캐시미어 코트', 'ネイビーのダブルカシミヤコート', '藏青色双排扣羊绒大衣') },
  { id: 'rider-black', floor: 4, def: RIDER, colors: { top: 0x1f1f24, accent: 0xc9ccd2 }, hex: '#1f1f24', price: 1100, emoji: '🧥', name: n('Black leather rider jacket', '블랙 가죽 라이더 재킷', 'ブラックのレザーライダース', '黑色皮革机车夹克') },
  { id: 'rider-brown', floor: 4, def: RIDER, colors: { top: 0x5a3a28, accent: 0xc9a46a }, hex: '#5a3a28', price: 1100, emoji: '🧥', name: n('Brown leather rider jacket', '브라운 가죽 라이더 재킷', 'ブラウンのレザーライダース', '棕色皮革机车夹克') },
  // 5F sportswear
  { id: 'ski-white', floor: 5, def: SKI, colors: { top: 0xf2f0ec, accent: 0x2b2b31, accent2: 0x2b2b31, stitch: 0xd6d2ca }, hex: '#f2f0ec', price: 1400, emoji: '🎿', name: n('White ski jacket', '화이트 스키 재킷', 'ホワイトのスキージャケット', '白色滑雪夹克') },
  { id: 'ski-red', floor: 5, def: SKI, colors: { top: 0xc8323f, accent: W, accent2: 0x2b2b31, stitch: 0xa82834 }, hex: '#c8323f', price: 1400, emoji: '🎿', name: n('Red ski jacket', '레드 스키 재킷', 'レッドのスキージャケット', '红色滑雪夹克') },
  { id: 'tennis-cream', floor: 5, def: TENNIS, colors: { top: 0xf0e8d4, accent: 0x2c3a6e, accent2: W }, hex: '#f0e8d4', price: 420, emoji: '🎾', name: n('Cream tennis knit vest', '크림 테니스 니트 조끼', 'クリームのテニスニットベスト', '奶油色网球针织背心') },
  { id: 'golf-white', floor: 5, def: GOLF, colors: { top: W, accent: 0x26314f }, hex: '#f4f1ea', price: 450, emoji: '⛳', name: n('White golf half-zip', '화이트 골프 반집업', 'ホワイトのゴルフハーフジップ', '白色高尔夫半拉链衫') },
];
