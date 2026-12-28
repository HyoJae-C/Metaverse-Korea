// Clothes, shoes and accessories from the clothes and accessory shops
// (each shop product's `item` in stores.json). wear: what the item changes
// on your look; off: what taking it off changes back (null: it can only be
// swapped for another, like trousers).
import { WEAR_DESC } from './wear-desc.js';
import { SKIRTS, SKIRT_PRICE, skirtName } from './skirts.js';
import { HIBAND_COLORS, ANIMAL_LOOKS, PENDANT_CHARMS, KNOT_COLORS, KNOTS } from './appearance.js';
import { TEAM_LIST } from './ballpark-teams.js';

const ANIMAL_NAMES = {
  'cat-black': { en: 'Black cat', ko: '검은 고양이', ja: '黒猫', zh: '黑猫' },
  'cat-ginger': { en: 'Ginger cat', ko: '치즈 고양이', ja: '茶トラ猫', zh: '橘猫' },
  dog: { en: 'Puppy', ko: '강아지', ja: '子犬', zh: '小狗' },
  'bunny-white': { en: 'White bunny', ko: '흰 토끼', ja: '白うさぎ', zh: '小白兔' },
  'bunny-pink': { en: 'Pink bunny', ko: '분홍 토끼', ja: 'ピンクうさぎ', zh: '粉兔子' },
  panda: { en: 'Panda', ko: '판다', ja: 'パンダ', zh: '熊猫' },
};

// Taken off the shops to keep at most two colours of one design (2026-11-10).
// Anyone who bought one keeps it: it still works and shows "Retired".
export const RETIRED = new Set([
  'outfit-jacket-cocoa', 'outfit-jacket-olive', 'outfit-hoodie-orange', 'outfit-shirt-olive', 'outfit-varsity-green', 'outfit-knit-navy',
  'skirt-pleats-mini-white', 'skirt-pleats-mini-black', 'skirt-solid-mini-black', 'skirt-solid-mini-camel', 'skirt-solid-long-butter', 'skirt-floral-long-butter',
  'acc-cap-sky', 'acc-cap-orange', 'acc-beanie-mustard',
  'acc-glasses-gold', 'acc-glasses-pink', 'acc-sunglasses-brown', 'acc-sunglasses-blue',
  'acc-scarf-cream', 'acc-tote-brick',
  // Maeum Knot Studio makes butterfly and double-coin knots in red and indigo
  // only (2026-11-15); these come from old knot charms.
  'acc-knot-red-chrysanthemum', 'acc-knot-blue-chrysanthemum',
  ...['green', 'yellow', 'purple'].flatMap((c) => ['butterfly', 'chrysanthemum', 'double-coin'].map((k) => `acc-knot-${c}-${k}`)),
]);

// secs: limited-time clothes, gone that many seconds after buying
// (game/timed-wear.js). 7 days (Yozi 2026-11-20). The server drops them
// from the account save too: change timed_items there (supabase/058) with it.
export const TIMED_SECS = 7 * 24 * 3600;

// price: listed in ₩1,000s (70 = ₩70,000).
const item = (emoji, price, wear, off, desc, name, extra = {}) => ({ emoji, price: price * 1000, wear, off, desc, name, ...extra });
// Trousers also take a skirt off (look.skirt), so a pair can be put back on.
const pants = (id) => ({ pants: id, skirt: null });

export const WEARABLES = {
  // Clothes: the Daily Closet's clothes in other colours (data/characters).
  'outfit-jacket-black': item('🧥', 70, { model: 'jacket-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black denim jacket', ko: '블랙 청재킷', ja: 'ブラックデニムジャケット', zh: '黑色牛仔夹克' }, { outfit: 'jacket-black' }),
  'outfit-jacket-indigo': item('🧥', 70, { model: 'jacket-indigo' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Indigo denim jacket', ko: '인디고 청재킷', ja: 'インディゴデニムジャケット', zh: '靛蓝牛仔夹克' }, { outfit: 'jacket-indigo' }),
  'outfit-jacket-cocoa': item('🧥', 70, { model: 'jacket-cocoa' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Brown corduroy jacket', ko: '브라운 코듀로이 재킷', ja: 'ブラウンのコーデュロイジャケット', zh: '棕色灯芯绒夹克' }, { outfit: 'jacket-cocoa' }),
  'outfit-jacket-olive': item('🧥', 70, { model: 'jacket-olive' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Olive field jacket', ko: '올리브 필드 재킷', ja: 'オリーブのフィールドジャケット', zh: '橄榄色工装夹克' }, { outfit: 'jacket-olive' }),
  'outfit-hoodie-black': item('🖤', 60, { model: 'hoodie-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black hoodie', ko: '블랙 후드티', ja: '黒のパーカー', zh: '黑色连帽卫衣' }, { outfit: 'hoodie-black' }),
  'outfit-hoodie-wine': item('🍷', 60, { model: 'hoodie-wine' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Burgundy hoodie', ko: '버건디 후드티', ja: 'バーガンディのパーカー', zh: '酒红色连帽卫衣' }, { outfit: 'hoodie-wine' }),
  'outfit-hoodie-orange': item('🧡', 60, { model: 'hoodie-orange' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Orange hoodie', ko: '오렌지 후드티', ja: 'オレンジのパーカー', zh: '橙色连帽卫衣' }, { outfit: 'hoodie-orange' }),
  'outfit-shirt-white': item('👔', 50, { model: 'shirt-white' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'White shirt', ko: '화이트 셔츠', ja: '白シャツ', zh: '白衬衫' }, { outfit: 'shirt-white' }),
  'outfit-shirt-denim': item('👔', 50, { model: 'shirt-denim' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Denim shirt', ko: '데님 셔츠', ja: 'デニムシャツ', zh: '牛仔衬衫' }, { outfit: 'shirt-denim' }),
  'outfit-shirt-olive': item('👔', 50, { model: 'shirt-olive' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Olive shirt', ko: '올리브 셔츠', ja: 'オリーブのシャツ', zh: '橄榄色衬衫' }, { outfit: 'shirt-olive' }),
  'outfit-puffer-black': item('🧥', 110, { model: 'puffer-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black puffer jacket', ko: '블랙 숏패딩', ja: '黒のショートダウン', zh: '黑色短款羽绒服' }, { outfit: 'puffer-black' }),
  'outfit-puffer-mustard': item('🧥', 110, { model: 'puffer-mustard' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Mustard puffer jacket', ko: '머스타드 숏패딩', ja: 'マスタードのショートダウン', zh: '芥末黄短款羽绒服' }, { outfit: 'puffer-mustard' }),
  'outfit-padding-white': item('🤍', 140, { model: 'padding-white' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'White long padded coat', ko: '화이트 롱패딩', ja: '白のロングダウン', zh: '白色长款羽绒服' }, { outfit: 'padding-white' }),
  // Men's clothes (Dongdaemun Fashion Town: Gentle Floor, Gwajam Club).
  'outfit-suit-charcoal': item('🤵', 150, { model: 'suit-charcoal' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Charcoal suit jacket', ko: '차콜 수트 재킷', ja: 'チャコールのスーツジャケット', zh: '炭灰色西装外套' }, { outfit: 'suit-charcoal' }),
  'outfit-suit-navy': item('🤵', 150, { model: 'suit-navy' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Navy suit jacket', ko: '네이비 수트 재킷', ja: 'ネイビーのスーツジャケット', zh: '藏青色西装外套' }, { outfit: 'suit-navy' }),
  'outfit-coat-camel': item('🧥', 180, { model: 'coat-camel' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Camel wool coat', ko: '카멜 울 코트', ja: 'キャメルのウールコート', zh: '驼色羊毛大衣' }, { outfit: 'coat-camel' }),
  'outfit-coat-charcoal': item('🧥', 180, { model: 'coat-charcoal' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Charcoal wool coat', ko: '차콜 울 코트', ja: 'チャコールのウールコート', zh: '炭灰色羊毛大衣' }, { outfit: 'coat-charcoal' }),
  'outfit-varsity-navy': item('🧥', 90, { model: 'varsity-navy' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Navy varsity jacket', ko: '네이비 과잠', ja: 'ネイビーのスタジャン', zh: '藏青色棒球夹克' }, { outfit: 'varsity-navy' }),
  'outfit-varsity-black': item('🧥', 90, { model: 'varsity-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black varsity jacket', ko: '블랙 과잠', ja: 'ブラックのスタジャン', zh: '黑色棒球夹克' }, { outfit: 'varsity-black' }),
  'outfit-varsity-green': item('🧥', 90, { model: 'varsity-green' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Green varsity jacket', ko: '그린 과잠', ja: 'グリーンのスタジャン', zh: '绿色棒球夹克' }, { outfit: 'varsity-green' }),
  'outfit-knit-grey': item('🧶', 55, { model: 'knit-grey' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Grey crew-neck knit', ko: '그레이 라운드 니트', ja: 'グレーのクルーネックニット', zh: '灰色圆领毛衣' }, { outfit: 'knit-grey' }),
  'outfit-knit-navy': item('🧶', 55, { model: 'knit-navy' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Navy crew-neck knit', ko: '네이비 라운드 니트', ja: 'ネイビーのクルーネックニット', zh: '藏青色圆领毛衣' }, { outfit: 'knit-navy' }),
  'outfit-knit-cream': item('🧶', 55, { model: 'knit-cream' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Cream crew-neck knit', ko: '크림 라운드 니트', ja: 'クリームのクルーネックニット', zh: '奶油色圆领毛衣' }, { outfit: 'knit-cream' }),
  // Unisex tops, one colour each (data/characters/kaykit2.js, TOPS).
  'outfit-sweat-pistachio': item('👕', 50, { model: 'sweat-pistachio' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Pistachio sweatshirt', ko: '피스타치오 맨투맨', ja: 'ピスタチオのスウェット', zh: '开心果绿卫衣' }, { outfit: 'sweat-pistachio' }),
  'outfit-cardigan-brown': item('🧥', 55, { model: 'cardigan-brown' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Brown cardigan', ko: '브라운 가디건', ja: 'ブラウンのカーディガン', zh: '棕色开衫' }, { outfit: 'cardigan-brown' }),
  'outfit-vest-denim': item('🦺', 50, { model: 'vest-denim' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Denim vest', ko: '데님 조끼', ja: 'デニムベスト', zh: '牛仔背心' }, { outfit: 'vest-denim' }),
  'outfit-rugby-green': item('👕', 50, { model: 'rugby-green' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Green rugby shirt', ko: '그린 럭비 티', ja: 'グリーンのラガーシャツ', zh: '绿色橄榄球衫' }, { outfit: 'rugby-green' }),
  'outfit-polo-mint': item('👕', 45, { model: 'polo-mint' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Mint polo shirt', ko: '민트 카라 티', ja: 'ミントのポロシャツ', zh: '薄荷绿Polo衫' }, { outfit: 'polo-mint' }),
  'outfit-jersey-red': item('⚾', 60, { model: 'jersey-red' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Red baseball jersey', ko: '레드 야구 저지', ja: 'レッドのベースボールシャツ', zh: '红色棒球衫' }, { outfit: 'jersey-red' }),
  'outfit-track-blue': item('🧥', 60, { model: 'track-blue' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Blue track jacket', ko: '블루 트레이닝 집업', ja: 'ブルーのトラックジャケット', zh: '蓝色运动夹克' }, { outfit: 'track-blue' }),
  'outfit-fleece-orange': item('🧥', 70, { model: 'fleece-orange' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Orange fleece jacket', ko: '오렌지 플리스', ja: 'オレンジのフリース', zh: '橙色摇粒绒外套' }, { outfit: 'fleece-orange' }),
  'outfit-breton-navy': item('👕', 40, { model: 'breton-navy' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Striped long-sleeve tee', ko: '스트라이프 티', ja: 'ボーダーの長袖T', zh: '条纹长袖T恤' }, { outfit: 'breton-navy' }),
  'outfit-turtle-camel': item('👕', 50, { model: 'turtle-camel' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Camel turtleneck', ko: '카멜 터틀넥', ja: 'キャメルのタートルネック', zh: '驼色高领衫' }, { outfit: 'turtle-camel' }),
  'outfit-windbreaker-yellow': item('🧥', 75, { model: 'windbreaker-yellow' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Yellow windbreaker', ko: '옐로 바람막이', ja: 'イエローのウィンドブレーカー', zh: '黄色防风夹克' }, { outfit: 'windbreaker-yellow' }),
  'outfit-vest-padded': item('🦺', 80, { model: 'vest-padded' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Sky blue padded vest', ko: '하늘색 패딩 조끼', ja: '水色のダウンベスト', zh: '天蓝色羽绒背心' }, { outfit: 'vest-padded' }),
  // Floral dresses (Bomnal Dresses): the dress has its own skirt, so a skirt comes off.
  'outfit-dress-floral-navy': item('👗', 75, { model: 'dress-floral-navy', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Navy floral dress', ko: '네이비 꽃무늬 원피스', ja: 'ネイビーの花柄ワンピース', zh: '藏青色碎花连衣裙' }, { outfit: 'dress-floral-navy' }),
  'outfit-dress-floral-yellow': item('👗', 75, { model: 'dress-floral-yellow', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Yellow floral dress', ko: '옐로 꽃무늬 원피스', ja: 'イエローの花柄ワンピース', zh: '黄色碎花连衣裙' }, { outfit: 'dress-floral-yellow' }),
  // Animal onesies (Pogeun Onesies): hood with ears, a tummy and a tail.
  // Limited-time (a test for seasonal sales): gone TIMED_SECS after you buy
  // one (game/timed-wear.js), so cheaper, and never resold or gifted.
  'outfit-onesie-bear': item('🐻', 50, { model: 'onesie-bear', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Bear onesie', ko: '곰돌이 잠옷', ja: 'くまの着ぐるみパジャマ', zh: '小熊连体睡衣' }, { outfit: 'onesie-bear', secs: TIMED_SECS }),
  'outfit-onesie-bunny': item('🐰', 50, { model: 'onesie-bunny', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Bunny onesie', ko: '토끼 잠옷', ja: 'うさぎの着ぐるみパジャマ', zh: '兔子连体睡衣' }, { outfit: 'onesie-bunny', secs: TIMED_SECS }),
  'outfit-onesie-dino': item('🦖', 50, { model: 'onesie-dino', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Dinosaur onesie', ko: '공룡 잠옷', ja: '恐竜の着ぐるみパジャマ', zh: '恐龙连体睡衣' }, { outfit: 'onesie-dino', secs: TIMED_SECS }),
  // Pop-up A (Seongsu), the autumn season: trench coats, limited-time like
  // the onesies, ₩30,000 (Yozi 2026-11-23).
  'outfit-trench-beige': item('🧥', 30, { model: 'trench-beige' }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Beige trench coat', ko: '베이지 트렌치코트', ja: 'ベージュのトレンチコート', zh: '米色风衣' }, { outfit: 'trench-beige', secs: TIMED_SECS }),
  'outfit-trench-brown': item('🧥', 30, { model: 'trench-brown' }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Brown trench coat', ko: '브라운 트렌치코트', ja: 'ブラウンのトレンチコート', zh: '棕色风衣' }, { outfit: 'trench-brown', secs: TIMED_SECS }),
  'outfit-trench-navy': item('🧥', 30, { model: 'trench-navy' }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Navy trench coat', ko: '네이비 트렌치코트', ja: 'ネイビーのトレンチコート', zh: '藏青色风衣' }, { outfit: 'trench-navy', secs: TIMED_SECS }),
  // Tracer (트레이서, Seongsu, Yozi 2026-12-18): cropped and long shearling
  // (무스탕) in four colours, made with more care and priced high on purpose.
  'outfit-mustang-crop-black': item('🧥', 500, { model: 'mustang-crop-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black cropped shearling jacket', ko: '블랙 크롭 무스탕', ja: 'ブラックのショートムートンジャケット', zh: '黑色短款羊羔毛皮夹克' }, { outfit: 'mustang-crop-black' }),
  'outfit-mustang-crop-beige': item('🧥', 500, { model: 'mustang-crop-beige' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Beige cropped shearling jacket', ko: '베이지 크롭 무스탕', ja: 'ベージュのショートムートンジャケット', zh: '米色短款羊羔毛皮夹克' }, { outfit: 'mustang-crop-beige' }),
  'outfit-mustang-crop-brown': item('🧥', 500, { model: 'mustang-crop-brown' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Dark brown cropped shearling jacket', ko: '진갈색 크롭 무스탕', ja: 'ダークブラウンのショートムートンジャケット', zh: '深棕色短款羊羔毛皮夹克' }, { outfit: 'mustang-crop-brown' }),
  'outfit-mustang-crop-gray': item('🧥', 500, { model: 'mustang-crop-gray' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Grey cropped shearling jacket', ko: '회색 크롭 무스탕', ja: 'グレーのショートムートンジャケット', zh: '灰色短款羊羔毛皮夹克' }, { outfit: 'mustang-crop-gray' }),
  'outfit-mustang-long-black': item('🧥', 900, { model: 'mustang-long-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black long shearling coat', ko: '블랙 롱 무스탕', ja: 'ブラックのロングムートンコート', zh: '黑色长款羊羔毛大衣' }, { outfit: 'mustang-long-black' }),
  'outfit-mustang-long-beige': item('🧥', 900, { model: 'mustang-long-beige' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Beige long shearling coat', ko: '베이지 롱 무스탕', ja: 'ベージュのロングムートンコート', zh: '米色长款羊羔毛大衣' }, { outfit: 'mustang-long-beige' }),
  'outfit-mustang-long-brown': item('🧥', 900, { model: 'mustang-long-brown' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Dark brown long shearling coat', ko: '진갈색 롱 무스탕', ja: 'ダークブラウンのロングムートンコート', zh: '深棕色长款羊羔毛大衣' }, { outfit: 'mustang-long-brown' }),
  'outfit-mustang-long-gray': item('🧥', 900, { model: 'mustang-long-gray' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Grey long shearling coat', ko: '회색 롱 무스탕', ja: 'グレーのロングムートンコート', zh: '灰色长款羊羔毛大衣' }, { outfit: 'mustang-long-gray' }),
  // Wild Neon (Hongdae, Yozi 2026-12-22): leather rider jackets, kept for good.
  'outfit-rider-black': item('🧥', 350, { model: 'rider-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black leather rider jacket', ko: '블랙 레더 라이더 자켓', ja: 'ブラックのレザーライダースジャケット', zh: '黑色皮革机车夹克' }, { outfit: 'rider-black' }),
  'outfit-rider-wine': item('🧥', 350, { model: 'rider-wine' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Wine leather rider jacket', ko: '와인 레더 라이더 자켓', ja: 'ワインのレザーライダースジャケット', zh: '酒红色皮革机车夹克' }, { outfit: 'rider-wine' }),
  // Winter tops for everyone (Yozi 2026-12-27), in shops already open:
  // Monoroom, Gwajam Club, Seongsu Denim Lab and the department store.
  'outfit-liner-olive': item('🧥', 99, { model: 'liner-olive' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Olive quilted liner jacket', ko: '올리브 누빔 깔깔이', ja: 'オリーブのキルティングジャケット', zh: '橄榄色绗缝夹克' }, { outfit: 'liner-olive' }),
  'outfit-liner-black': item('🧥', 99, { model: 'liner-black' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Black quilted liner jacket', ko: '블랙 누빔 깔깔이', ja: 'ブラックのキルティングジャケット', zh: '黑色绗缝夹克' }, { outfit: 'liner-black' }),
  'outfit-nordic-red': item('🧶', 88, { model: 'nordic-red' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Red Nordic jumper', ko: '레드 노르딕 니트', ja: 'レッドのノルディックニット', zh: '红色北欧风毛衣' }, { outfit: 'nordic-red' }),
  'outfit-nordic-navy': item('🧶', 88, { model: 'nordic-navy' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Navy Nordic jumper', ko: '네이비 노르딕 니트', ja: 'ネイビーのノルディックニット', zh: '藏青色北欧风毛衣' }, { outfit: 'nordic-navy' }),
  'outfit-shacket-red': item('🧥', 99, { model: 'shacket-red' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Red checked overshirt', ko: '레드 체크 셔켓', ja: 'レッドチェックのシャツジャケット', zh: '红色格纹衬衫外套' }, { outfit: 'shacket-red' }),
  'outfit-shacket-camel': item('🧥', 99, { model: 'shacket-camel' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Camel checked overshirt', ko: '카멜 체크 셔켓', ja: 'キャメルチェックのシャツジャケット', zh: '驼色格纹衬衫外套' }, { outfit: 'shacket-camel' }),
  'outfit-shell-teal': item('🧥', 176, { model: 'shell-teal' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Teal hiking shell jacket', ko: '청록 등산 바람막이', ja: 'ティールのマウンテンジャケット', zh: '青绿色登山冲锋衣' }, { outfit: 'shell-teal' }),
  'outfit-shell-orange': item('🧥', 176, { model: 'shell-orange' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Orange hiking shell jacket', ko: '오렌지 등산 바람막이', ja: 'オレンジのマウンテンジャケット', zh: '橙色登山冲锋衣' }, { outfit: 'shell-orange' }),
  // A puffer whose fur-trimmed hood goes up and down (price: Yozi 2026-12-27).
  'outfit-raccoon-white': item('🧥', 499, { model: 'raccoon-white' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'White fur-hood puffer', ko: '흰색 라쿤 후드패딩', ja: 'ホワイトのファーフードダウン', zh: '白色毛领连帽羽绒服' }, { outfit: 'raccoon-white' }),
  // Trousers (a colour of look.pants).
  'pants-indigo': item('👖', 40, pants('indigo'), null, WEAR_DESC.swap, { en: 'Indigo jeans', ko: '인디고 청바지', ja: 'インディゴジーンズ', zh: '靛蓝牛仔裤' }),
  'pants-lightwash': item('👖', 40, pants('lightwash'), null, WEAR_DESC.swap, { en: 'Light-wash jeans', ko: '연청바지', ja: 'ライトウォッシュジーンズ', zh: '浅色牛仔裤' }),
  'pants-black': item('👖', 40, pants('black'), null, WEAR_DESC.swap, { en: 'Black jeans', ko: '흑청바지', ja: 'ブラックジーンズ', zh: '黑色牛仔裤' }),
  'pants-sand': item('👖', 40, pants('sand'), null, WEAR_DESC.swap, { en: 'Beige wide pants', ko: '베이지 와이드 팬츠', ja: 'ベージュのワイドパンツ', zh: '米色阔腿裤' }),
  'pants-charcoal': item('👖', 40, pants('charcoal'), null, WEAR_DESC.swap, { en: 'Charcoal slacks', ko: '차콜 슬랙스', ja: 'チャコールのスラックス', zh: '炭灰色西裤' }),
  'pants-cream': item('👖', 40, pants('cream'), null, WEAR_DESC.swap, { en: 'Cream wide pants', ko: '크림 와이드 팬츠', ja: 'クリームのワイドパンツ', zh: '奶油色阔腿裤' }),
  'pants-olive': item('👖', 40, pants('olive'), null, WEAR_DESC.swap, { en: 'Olive cargo pants', ko: '올리브 카고 팬츠', ja: 'オリーブのカーゴパンツ', zh: '橄榄色工装裤' }),
  'pants-cocoa': item('👖', 40, pants('cocoa'), null, WEAR_DESC.swap, { en: 'Brown cotton pants', ko: '브라운 면바지', ja: 'ブラウンのチノパン', zh: '棕色棉裤' }),
  'pants-denim': item('👖', 40, pants('denim'), null, WEAR_DESC.swap, { en: 'Classic blue jeans', ko: '기본 청바지', ja: 'ブルージーンズ', zh: '经典蓝色牛仔裤' }),
  // Shoes (look.shoes; taking them off goes back to white sneakers).
  'shoes-white': item('👟', 45, { shoes: 'white' }, { shoes: null }, WEAR_DESC.shoes, { en: 'White sneakers', ko: '흰 운동화', ja: '白いスニーカー', zh: '白色运动鞋' }),
  'shoes-black': item('👟', 45, { shoes: 'black' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Black sneakers', ko: '검정 운동화', ja: '黒いスニーカー', zh: '黑色运动鞋' }),
  'shoes-pink': item('👟', 45, { shoes: 'pink' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Pink sneakers', ko: '핑크 운동화', ja: 'ピンクのスニーカー', zh: '粉色运动鞋' }),
  'shoes-sky': item('👟', 45, { shoes: 'sky' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Sky blue sneakers', ko: '하늘색 운동화', ja: '水色のスニーカー', zh: '天蓝色运动鞋' }),
  'shoes-butter': item('👟', 45, { shoes: 'butter' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Butter yellow sneakers', ko: '버터 옐로 운동화', ja: 'バターイエローのスニーカー', zh: '奶油黄运动鞋' }),
  'shoes-red': item('👟', 50, { shoes: 'red' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Red high-tops', ko: '빨간 하이탑', ja: '赤いハイカット', zh: '红色高帮鞋' }),
  'shoes-lime': item('👟', 50, { shoes: 'lime' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Lime high-tops', ko: '라임 하이탑', ja: 'ライムのハイカット', zh: '青柠色高帮鞋' }),
  'shoes-brown': item('👞', 60, { shoes: 'brown' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Brown leather loafers', ko: '브라운 가죽 로퍼', ja: 'ブラウンの革ローファー', zh: '棕色皮质乐福鞋' }),
  'shoes-tan': item('👞', 60, { shoes: 'tan' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Tan leather loafers', ko: '탄 가죽 로퍼', ja: 'タンの革ローファー', zh: '浅棕色皮质乐福鞋' }),
  'shoes-burgundy': item('👞', 60, { shoes: 'burgundy' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Burgundy leather shoes', ko: '버건디 가죽 구두', ja: 'バーガンディの革靴', zh: '酒红色皮鞋' }),
  // Wool & Boots (울앤부츠, Seongsu, Yozi 2026-12-18): boa fleece zip jackets
  // sold with the sheepskin boots.
  'outfit-fleece-ivory': item('🐑', 120, { model: 'fleece-ivory' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Ivory boa fleece jacket', ko: '아이보리 양털 후리스', ja: 'アイボリーのボアフリース', zh: '象牙白羊羔绒外套' }, { outfit: 'fleece-ivory' }),
  'outfit-fleece-mocha': item('🐑', 120, { model: 'fleece-mocha' }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Mocha boa fleece jacket', ko: '모카 양털 후리스', ja: 'モカのボアフリース', zh: '摩卡色羊羔绒外套' }, { outfit: 'fleece-mocha' }),
  // Its sheepskin boots (어그 부츠).
  'shoes-ugg-beige': item('👢', 150, { shoes: 'ugg-beige' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Beige sheepskin boots', ko: '베이지 어그 부츠', ja: 'ベージュのムートンブーツ', zh: '米色雪地靴' }),
  'shoes-ugg-gray': item('👢', 150, { shoes: 'ugg-gray' }, { shoes: null }, WEAR_DESC.shoes, { en: 'Grey sheepskin boots', ko: '회색 어그 부츠', ja: 'グレーのムートンブーツ', zh: '灰色雪地靴' }),
  // Accessories: one per slot (data/appearance.js ACCESSORIES).
  // Modu Ballpark's team shop: each team's jersey, cap and cheer towel.
  ...Object.fromEntries(TEAM_LIST.flatMap((t) => {
    const n = t.name;
    return [
      ['outfit-jersey-' + t.id, item('⚾', 60, { model: 'jersey-' + t.id }, { model: 'basic' }, WEAR_DESC.clothes, { en: `${n.en} jersey`, ko: `${n.ko} 유니폼`, ja: `${n.ja}ユニフォーム`, zh: `${n.zh}球衣` }, { outfit: 'jersey-' + t.id, team: t.id })],
      ['acc-cap-' + t.id, item('🧢', 25, { head: 'cap-' + t.id, hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: `${n.en} cap`, ko: `${n.ko} 모자`, ja: `${n.ja}キャップ`, zh: `${n.zh}棒球帽` }, { team: t.id })],
      ['acc-towel-' + t.id, item('🧣', 15, { neck: 'towel-' + t.id }, { neck: null }, WEAR_DESC.accessory, { en: `${n.en} cheer towel`, ko: `${n.ko} 응원 수건`, ja: `${n.ja}応援タオル`, zh: `${n.zh}应援毛巾` }, { team: t.id })],
    ];
  })),
  'acc-cap-red': item('🧢', 25, { head: 'cap-red', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Red cap', ko: '빨간 캡모자', ja: '赤いキャップ', zh: '红色棒球帽' }),
  'acc-cap-sky': item('🧢', 25, { head: 'cap-sky', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Sky blue cap', ko: '하늘색 캡모자', ja: '水色のキャップ', zh: '天蓝色棒球帽' }),
  'acc-cap-black': item('🧢', 25, { head: 'cap-black', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Black cap', ko: '검정 캡모자', ja: '黒いキャップ', zh: '黑色棒球帽' }),
  'acc-cap-orange': item('🧢', 25, { head: 'cap-orange', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Orange graffiti cap', ko: '오렌지 그래피티 캡', ja: 'オレンジのグラフィティキャップ', zh: '橙色涂鸦棒球帽' }),
  'acc-bucket-cream': item('👒', 30, { head: 'bucket-cream', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Cream bucket hat', ko: '크림 버킷햇', ja: 'クリームのバケットハット', zh: '奶油色渔夫帽' }),
  'acc-bucket-denim': item('👒', 30, { head: 'bucket-denim', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Denim bucket hat', ko: '데님 버킷햇', ja: 'デニムのバケットハット', zh: '牛仔渔夫帽' }),
  'acc-beanie-grey': item('🧶', 20, { head: 'beanie-grey', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Grey beanie', ko: '회색 비니', ja: 'グレーのニット帽', zh: '灰色毛线帽' }),
  'acc-beanie-cream': item('🧶', 20, { head: 'beanie-cream', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Cream knit beanie', ko: '크림 니트 비니', ja: 'クリームのニット帽', zh: '奶油色针织帽' }),
  'acc-beanie-mustard': item('🧶', 20, { head: 'beanie-mustard', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Mustard knit beanie', ko: '머스타드 니트 비니', ja: 'マスタードのニット帽', zh: '芥末黄针织帽' }),
  'acc-beret-black': item('🎨', 30, { head: 'beret-black', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Black beret', ko: '검정 베레모', ja: '黒いベレー帽', zh: '黑色贝雷帽' }),
  // Pop-up A's autumn caps in the trench coats' colours: limited-time,
  // ₩30,000 (Yozi 2026-11-23).
  'acc-newsboy-beige': item('🧢', 30, { head: 'newsboy-beige', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Beige newsboy cap', ko: '베이지 빵모자', ja: 'ベージュのキャスケット', zh: '米色报童帽' }, { secs: TIMED_SECS }),
  'acc-newsboy-brown': item('🧢', 30, { head: 'newsboy-brown', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Brown newsboy cap', ko: '브라운 빵모자', ja: 'ブラウンのキャスケット', zh: '棕色报童帽' }, { secs: TIMED_SECS }),
  'acc-newsboy-navy': item('🧢', 30, { head: 'newsboy-navy', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Navy newsboy cap', ko: '네이비 빵모자', ja: 'ネイビーのキャスケット', zh: '藏青色报童帽' }, { secs: TIMED_SECS }),
  'acc-flatcap-beige': item('🧢', 30, { head: 'flatcap-beige', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Beige flat cap', ko: '베이지 헌팅캡', ja: 'ベージュのハンチング', zh: '米色鸭舌帽' }, { secs: TIMED_SECS }),
  'acc-flatcap-brown': item('🧢', 30, { head: 'flatcap-brown', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Brown flat cap', ko: '브라운 헌팅캡', ja: 'ブラウンのハンチング', zh: '棕色鸭舌帽' }, { secs: TIMED_SECS }),
  'acc-flatcap-navy': item('🧢', 30, { head: 'flatcap-navy', hatPatch: null }, { head: null }, WEAR_DESC.timed, { en: 'Navy flat cap', ko: '네이비 헌팅캡', ja: 'ネイビーのハンチング', zh: '藏青色鸭舌帽' }, { secs: TIMED_SECS }),
  'acc-ribbon-red': item('🎀', 10, { head: 'ribbon-red', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Red hair ribbon', ko: '빨간 리본 핀', ja: '赤いリボン', zh: '红色发带蝴蝶结' }),
  'acc-glasses': item('👓', 30, { face: 'glasses' }, { face: null }, WEAR_DESC.accessory, { en: 'Brown round glasses', ko: '브라운 동그란 안경', ja: 'ブラウンの丸メガネ', zh: '棕色圆框眼镜' }),
  'acc-glasses-black': item('👓', 30, { face: 'glasses-black' }, { face: null }, WEAR_DESC.accessory, { en: 'Black round glasses', ko: '검정 동그란 안경', ja: '黒の丸メガネ', zh: '黑色圆框眼镜' }),
  'acc-glasses-gold': item('👓', 35, { face: 'glasses-gold' }, { face: null }, WEAR_DESC.accessory, { en: 'Gold wire glasses', ko: '골드 메탈 안경', ja: 'ゴールドのメタルメガネ', zh: '金色金属框眼镜' }),
  'acc-glasses-pink': item('👓', 30, { face: 'glasses-pink' }, { face: null }, WEAR_DESC.accessory, { en: 'Pink round glasses', ko: '핑크 동그란 안경', ja: 'ピンクの丸メガネ', zh: '粉色圆框眼镜' }),
  'acc-sunglasses': item('🕶️', 35, { face: 'sunglasses' }, { face: null }, WEAR_DESC.accessory, { en: 'Black sunglasses', ko: '검정 선글라스', ja: '黒いサングラス', zh: '黑色墨镜' }),
  'acc-sunglasses-brown': item('🕶️', 35, { face: 'sunglasses-brown' }, { face: null }, WEAR_DESC.accessory, { en: 'Brown tinted sunglasses', ko: '브라운 틴트 선글라스', ja: 'ブラウンのカラーサングラス', zh: '棕色墨镜' }),
  'acc-sunglasses-pink': item('🕶️', 35, { face: 'sunglasses-pink' }, { face: null }, WEAR_DESC.accessory, { en: 'Pink tinted sunglasses', ko: '핑크 틴트 선글라스', ja: 'ピンクのカラーサングラス', zh: '粉色墨镜' }),
  'acc-sunglasses-blue': item('🕶️', 35, { face: 'sunglasses-blue' }, { face: null }, WEAR_DESC.accessory, { en: 'Blue tinted sunglasses', ko: '블루 틴트 선글라스', ja: 'ブルーのカラーサングラス', zh: '蓝色墨镜' }),
  'acc-hoops-gold': item('💛', 20, { ear: 'hoops-gold' }, { ear: null }, WEAR_DESC.accessory, { en: 'Gold hoop earrings', ko: '골드 링 귀걸이', ja: 'ゴールドのフープピアス', zh: '金色圈形耳环' }),
  'acc-hoops-silver': item('🩶', 20, { ear: 'hoops-silver' }, { ear: null }, WEAR_DESC.accessory, { en: 'Silver hoop earrings', ko: '실버 링 귀걸이', ja: 'シルバーのフープピアス', zh: '银色圈形耳环' }),
  'acc-pearls': item('🤍', 25, { ear: 'pearls' }, { ear: null }, WEAR_DESC.accessory, { en: 'Pearl studs', ko: '진주 귀걸이', ja: 'パールのピアス', zh: '珍珠耳钉' }),
  'acc-stars': item('⭐', 15, { ear: 'stars' }, { ear: null }, WEAR_DESC.accessory, { en: 'Star drop earrings', ko: '별 귀걸이', ja: '星のピアス', zh: '星星耳坠' }),
  'acc-hearts': item('💗', 15, { ear: 'hearts' }, { ear: null }, WEAR_DESC.accessory, { en: 'Heart drop earrings', ko: '하트 귀걸이', ja: 'ハートのピアス', zh: '爱心耳坠' }),
  'acc-cherries': item('🍒', 15, { ear: 'cherries' }, { ear: null }, WEAR_DESC.accessory, { en: 'Cherry earrings', ko: '체리 귀걸이', ja: 'さくらんぼのピアス', zh: '樱桃耳坠' }),
  'acc-scarf': item('🧣', 25, { neck: 'scarf' }, { neck: null }, WEAR_DESC.accessory, { en: 'Coral knit scarf', ko: '코랄 니트 목도리', ja: 'コーラルのニットマフラー', zh: '珊瑚色针织围巾' }),
  'acc-scarf-mint': item('🧣', 25, { neck: 'scarf-mint' }, { neck: null }, WEAR_DESC.accessory, { en: 'Mint knit scarf', ko: '민트 니트 목도리', ja: 'ミントのニットマフラー', zh: '薄荷色针织围巾' }),
  'acc-scarf-cream': item('🧣', 25, { neck: 'scarf-cream' }, { neck: null }, WEAR_DESC.accessory, { en: 'Cream knit scarf', ko: '크림 니트 목도리', ja: 'クリームのニットマフラー', zh: '奶油色针织围巾' }),
  // Necklaces (Jongno Geumeunbang, Gyeol Ring Studio): silver or gold, a moon, a plum blossom or an
  // engraved syllable (PENDANT_CHARMS).
  ...Object.fromEntries(['silver', 'gold'].flatMap((metal) => Object.entries(PENDANT_CHARMS).map(([charm, c]) => {
    const M = metal === 'gold' ? { en: 'Gold', ko: '골드', ja: 'ゴールドの', zh: '金色' } : { en: 'Silver', ko: '실버', ja: 'シルバーの', zh: '银色' };
    const S = c.name;
    return [`acc-pendant-${metal}-${charm}`, item(c.emoji || c.letter, 25, { neck: `pendant-${metal}-${charm}` }, { neck: null }, WEAR_DESC.accessory, { en: `${M.en} ${S.en} necklace`, ko: `${M.ko} ${S.ko} 목걸이`, ja: `${M.ja}${S.ja}ネックレス`, zh: `${M.zh}${S.zh}项链` })];
  }))),
  'acc-tote-forest': item('👜', 25, { back: 'tote-forest' }, { back: null }, WEAR_DESC.accessory, { en: 'Forest green tote bag', ko: '숲 초록 에코백', ja: 'フォレストグリーンのトート', zh: '森林绿帆布包' }),
  'acc-tote-river': item('👜', 25, { back: 'tote-river' }, { back: null }, WEAR_DESC.accessory, { en: 'River blue tote bag', ko: '강물 파랑 에코백', ja: 'リバーブルーのトート', zh: '河水蓝帆布包' }),
  'acc-tote-brick': item('👜', 25, { back: 'tote-brick' }, { back: null }, WEAR_DESC.accessory, { en: 'Brick red tote bag', ko: '벽돌 빨강 에코백', ja: 'レンガ色のトート', zh: '砖红色帆布包' }),
  'acc-backpack-graffiti': item('🎒', 45, { back: 'backpack-graffiti' }, { back: null }, WEAR_DESC.accessory, { en: 'Graffiti backpack', ko: '그래피티 백팩', ja: 'グラフィティのリュック', zh: '涂鸦双肩包' }),
  // Nyang Meong To Pan (Modu Land): animal-ear headbands and matching paw gloves.
  ...Object.fromEntries(ANIMAL_LOOKS.flatMap((a) => {
    const n = ANIMAL_NAMES[a.id];
    return [
      ['acc-ears-' + a.id, item(a.emoji, 20, { head: 'ears-' + a.id, hatPatch: null }, { head: null }, WEAR_DESC.accessory,
        { en: `${n.en} ears headband`, ko: `${n.ko} 귀 머리띠`, ja: `${n.ja}耳カチューシャ`, zh: `${n.zh}耳朵发箍` })],
      ['acc-paws-' + a.id, item(a.emoji, 25, { hand: 'paws-' + a.id }, { hand: null }, WEAR_DESC.accessory,
        { en: `${n.en} paw gloves`, ko: `${n.ko} 발바닥 장갑`, ja: `${n.ja}の肉球手袋`, zh: `${n.zh}爪爪手套` })],
    ];
  })),
  // Pop-up B (Seongsu): Christmas accessories, limited-time like the
  // onesies (gone TIMED_SECS after buying, never resold or gifted).
  'acc-santa-hat': item('🎅', 20, { head: 'santa-hat', hatPatch: null }, { head: null }, WEAR_DESC.timedAcc, { en: 'Santa hat', ko: '산타 모자', ja: 'サンタ帽', zh: '圣诞帽' }, { secs: TIMED_SECS }),
  'acc-santa-beard': item('🧔', 15, { face: 'santa-beard' }, { face: null }, WEAR_DESC.timedAcc, { en: 'Santa beard', ko: '산타 수염', ja: 'サンタのひげ', zh: '圣诞老人胡子' }, { secs: TIMED_SECS }),
  'acc-rudolph-nose': item('🔴', 10, { face: 'rudolph-nose' }, { face: null }, WEAR_DESC.timedAcc, { en: 'Rudolph nose', ko: '루돌프 코', ja: 'ルドルフの鼻', zh: '鲁道夫红鼻子' }, { secs: TIMED_SECS }),
  'acc-antlers': item('🦌', 20, { head: 'antlers', hatPatch: null }, { head: null }, WEAR_DESC.timedAcc, { en: 'Rudolph antlers headband', ko: '루돌프 머리띠', ja: 'ルドルフのツノカチューシャ', zh: '鲁道夫鹿角发箍' }, { secs: TIMED_SECS }),
  'acc-santa-gloves': item('🧤', 15, { hand: 'santa-gloves' }, { hand: null }, WEAR_DESC.timedAcc, { en: 'Santa gloves', ko: '산타 장갑', ja: 'サンタの手袋', zh: '圣诞老人手套' }, { secs: TIMED_SECS }),
  'acc-rudolph-gloves': item('🦌', 15, { hand: 'rudolph-gloves' }, { hand: null }, WEAR_DESC.timedAcc, { en: 'Rudolph hoof gloves', ko: '루돌프 장갑', ja: 'ルドルフの手袋', zh: '鲁道夫鹿蹄手套' }, { secs: TIMED_SECS }),
  'outfit-santa-suit': item('🎅', 50, { model: 'santa-suit', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Santa suit', ko: '산타클로스 옷', ja: 'サンタクロースの服', zh: '圣诞老人套装' }, { outfit: 'santa-suit', secs: TIMED_SECS }),
  'outfit-dress-santa': item('🤶', 50, { model: 'dress-santa', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Santa dress', ko: '산타걸 원피스', ja: 'サンタのワンピース', zh: '圣诞连衣裙' }, { outfit: 'dress-santa', secs: TIMED_SECS }),
  'outfit-onesie-rudolph': item('🦌', 50, { model: 'onesie-rudolph', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Rudolph onesie', ko: '루돌프 잠옷', ja: 'ルドルフの着ぐるみ', zh: '鲁道夫连体衣' }, { outfit: 'onesie-rudolph', secs: TIMED_SECS }),
  // Rovaniemi's souvenir shop (game/arctic.js, Christmas 2026): sold only
  // there, for good (not limited-time). The elves' own hat, and Lapland knits.
  'acc-elf-hat': item('🧝', 30, { head: 'elf-hat', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Elf hat (Rovaniemi)', ko: '엘프 모자 (로바니에미)', ja: 'エルフの帽子（ロヴァニエミ）', zh: '精灵帽（罗瓦涅米）' }, { only: 'rovaniemi' }),
  'acc-beanie-lapland': item('🧶', 25, { head: 'beanie-lapland', hatPatch: null }, { head: null }, WEAR_DESC.accessory, { en: 'Lapland knit beanie', ko: '라플란드 털모자', ja: 'ラップランドのニット帽', zh: '拉普兰针织帽' }, { only: 'rovaniemi' }),
  'acc-scarf-lapland': item('🧣', 25, { neck: 'scarf-lapland' }, { neck: null }, WEAR_DESC.accessory, { en: 'Lapland red scarf', ko: '라플란드 빨간 목도리', ja: 'ラップランドの赤いマフラー', zh: '拉普兰红围巾' }, { only: 'rovaniemi' }),
  // Snowman onesie (Yozi 2026-12-17): two scarf colours, the top hat's band to match.
  'outfit-onesie-snowman-red': item('⛄', 50, { model: 'onesie-snowman-red', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Snowman onesie (red scarf)', ko: '눈사람 잠옷 (빨강 목도리)', ja: '雪だるまの着ぐるみ（赤いマフラー）', zh: '雪人连体衣（红围巾）' }, { outfit: 'onesie-snowman-red', secs: TIMED_SECS }),
  'outfit-onesie-snowman-green': item('⛄', 50, { model: 'onesie-snowman-green', skirt: null }, { model: 'basic' }, WEAR_DESC.timed, { en: 'Snowman onesie (green scarf)', ko: '눈사람 잠옷 (초록 목도리)', ja: '雪だるまの着ぐるみ（緑のマフラー）', zh: '雪人连体衣（绿围巾）' }, { outfit: 'onesie-snowman-green', secs: TIMED_SECS }),
  // Fruit pajamas (Kkuljam Pajamas, Gangnam, Yozi 2026-12-10): top and
  // trousers in one, kept for good (not limited-time like the onesies).
  'outfit-pajama-strawberry': item('🍓', 60, { model: 'pajama-strawberry', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Strawberry pajamas', ko: '딸기 파자마', ja: 'いちごのパジャマ', zh: '草莓睡衣' }, { outfit: 'pajama-strawberry' }),
  'outfit-pajama-watermelon': item('🍉', 60, { model: 'pajama-watermelon', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Watermelon pajamas', ko: '수박 파자마', ja: 'すいかのパジャマ', zh: '西瓜睡衣' }, { outfit: 'pajama-watermelon' }),
  'outfit-pajama-banana': item('🍌', 60, { model: 'pajama-banana', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Banana pajamas', ko: '바나나 파자마', ja: 'バナナのパジャマ', zh: '香蕉睡衣' }, { outfit: 'pajama-banana' }),
  'outfit-pajama-apple': item('🍎', 60, { model: 'pajama-apple', skirt: null }, { model: 'basic' }, WEAR_DESC.clothes, { en: 'Apple pajamas', ko: '사과 파자마', ja: 'りんごのパジャマ', zh: '苹果睡衣' }, { outfit: 'pajama-apple' }),
  // Maeum Knot Studio (Bukchon): maedeup bracelets, worn like gloves (look.hand).
  // Made in the studio for ₩8,000, never sold in a shop.
  ...Object.fromEntries(Object.entries(KNOT_COLORS).flatMap(([c, { name: C }]) => Object.entries(KNOTS).map(([k, K]) => [`acc-knot-${c}-${k}`,
    item('🎀', 8, { hand: `knot-${c}-${k}` }, { hand: null }, WEAR_DESC.accessory,
      { en: `${C.en} ${K.en} knot bracelet`, ko: `${C.ko} ${K.ko}매듭 팔찌`, ja: `${C.ja}の${K.ja}結びブレスレット`, zh: `${C.zh}${K.zh}结手链` })]))),
  // Level rewards (core/level-rewards.js): in no shop, price 0, given by the
  // server's record of the pick (supabase/167). reward: main.js never "buys" one.
  ...Object.fromEntries(Object.values(HIBAND_COLORS).map((h) => ['acc-hiband-' + h.id,
    item('🎀', 0, { head: 'hiband-' + h.id, hatPatch: null }, { head: null }, WEAR_DESC.levelTimed,
      { en: `ㅎㅇ headband (${h.name.en})`, ko: `ㅎㅇ 머리띠 (${h.name.ko})`, ja: `ㅎㅇカチューシャ（${h.name.ja}）`, zh: `ㅎㅇ发箍（${h.name.zh}）` }, { reward: true, secs: TIMED_SECS })])),
  'toy-fan': item('🪭', 0, { toy: 'fan' }, { toy: null }, WEAR_DESC.levelToy, { en: 'Seoul fan', ko: '서울 부채', ja: 'ソウルのうちわ', zh: '首尔团扇' }, { reward: true }),
  'toy-pinwheel': item('🎐', 0, { toy: 'pinwheel' }, { toy: null }, WEAR_DESC.levelToy, { en: 'Pinwheel', ko: '바람개비', ja: '風車', zh: '风车' }, { reward: true }),
  'toy-haechi': item('🦁', 0, { toy: 'haechi' }, { toy: null }, WEAR_DESC.levelToy, { en: 'Haechi plush', ko: '해치 인형', ja: 'ヘチのぬいぐるみ', zh: '獬豸玩偶' }, { reward: true }),
  // Beside Seongsu Square (game/dalgona-cart.js): for all five shapes out whole, sold nowhere.
  'acc-dalgona-pin': item('🍯', 0, { head: 'pin-dalgona', hatPatch: null }, { head: null }, WEAR_DESC.dalgonaPin,
    { en: 'Dalgona hairpin', ko: '달고나 머리핀', ja: 'タルゴナのヘアピン', zh: '椪糖发夹', es: 'Pasador dalgona', fr: 'Barrette dalgona', pt: 'Presilha dalgona', id: 'Jepit rambut dalgona', th: 'กิ๊บติดผมทัลโกนา', vi: 'Kẹp tóc dalgona', ar: 'دبوس شعر دالغونا' }, { reward: true }),
  // Skirts (look.skirt, data/skirts.js): two lengths, many colours and patterns.
  ...Object.fromEntries(Object.entries(SKIRTS).map(([id, sk]) => ['skirt-' + id,
    item('👗', sk.price ?? SKIRT_PRICE[sk.length], { skirt: id }, { skirt: null }, WEAR_DESC.skirt, skirtName(sk))])),
};
