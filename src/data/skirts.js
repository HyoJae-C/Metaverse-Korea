// Skirts from the skirt shops: two lengths (mini and long) in many colours
// and patterns. A skirt is worn over the everyday clothes (look.skirt), on
// top of whatever trousers you have; taking it off shows the trousers again.
// The skirt itself is built in code (core/skirt-mesh.js) and painted with
// its pattern; under a skirt the legs are bare.
//
//   length:  'mini' (mid-thigh) or 'long' (to the ankles)
//   pattern: solid, pleats, tartan, gingham, dots, floral, stripe, denim, leopard,
//            leather, cargo (these two drawn once round: a front zip, side pockets)
//   price:   in ₩1,000s, when not SKIRT_PRICE's for its length
//   color:   the main colour; accent: the pattern's second colour
//   tone:    the colour word for the name (COLOR_NAMES), null for none

export const SKIRT_LENGTHS = ['mini', 'long'];
export const SKIRT_PATTERNS = ['solid', 'pleats', 'tartan', 'gingham', 'dots', 'floral', 'stripe', 'denim', 'leopard', 'leather', 'cargo'];
export const SKIRT_PRICE = { mini: 45, long: 55 }; // in ₩1,000s (see wearables.js)

const COLOR_NAMES = {
  navy: { en: 'Navy', ko: '네이비', ja: 'ネイビー', zh: '藏青色' },
  black: { en: 'Black', ko: '블랙', ja: 'ブラック', zh: '黑色' },
  white: { en: 'White', ko: '화이트', ja: 'ホワイト', zh: '白色' },
  pink: { en: 'Pink', ko: '핑크', ja: 'ピンク', zh: '粉色' },
  sage: { en: 'Sage green', ko: '세이지 그린', ja: 'セージグリーン', zh: '鼠尾草绿' },
  red: { en: 'Red', ko: '레드', ja: 'レッド', zh: '红色' },
  green: { en: 'Green', ko: '그린', ja: 'グリーン', zh: '绿色' },
  sky: { en: 'Sky blue', ko: '하늘색', ja: '水色', zh: '天蓝色' },
  butter: { en: 'Butter yellow', ko: '버터 옐로', ja: 'バターイエロー', zh: '奶油黄' },
  camel: { en: 'Camel', ko: '카멜', ja: 'キャメル', zh: '驼色' },
  cream: { en: 'Cream', ko: '크림', ja: 'クリーム', zh: '奶油色' },
  lilac: { en: 'Lilac', ko: '라일락', ja: 'ライラック', zh: '淡紫色' },
  mint: { en: 'Mint', ko: '민트', ja: 'ミント', zh: '薄荷色' },
  wine: { en: 'Wine', ko: '와인', ja: 'ワイン', zh: '酒红色' },
  khaki: { en: 'Khaki', ko: '카키', ja: 'カーキ', zh: '卡其色' },
  dark: { en: 'Dark', ko: '진청', ja: '濃色', zh: '深色' },
  light: { en: 'Light', ko: '연청', ja: '淡色', zh: '浅色' },
  neonpink: { en: 'Neon pink', ko: '네온 핑크', ja: 'ネオンピンク', zh: '荧光粉' },
  lime: { en: 'Lime', ko: '라임', ja: 'ライム', zh: '青柠色' },
};
const PATTERN_NAMES = {
  solid: { en: '', ko: '', ja: '', zh: '' },
  pleats: { en: 'pleated', ko: '플리츠', ja: 'プリーツ', zh: '百褶' },
  tartan: { en: 'tartan', ko: '타탄 체크', ja: 'タータンチェック', zh: '格纹' },
  gingham: { en: 'gingham', ko: '깅엄 체크', ja: 'ギンガムチェック', zh: '小格子' },
  dots: { en: 'polka-dot', ko: '도트', ja: 'ドット', zh: '波点' },
  floral: { en: 'floral', ko: '꽃무늬', ja: '花柄', zh: '碎花' },
  stripe: { en: 'striped', ko: '스트라이프', ja: 'ボーダー', zh: '条纹' },
  denim: { en: 'denim', ko: '데님', ja: 'デニム', zh: '牛仔' },
  leopard: { en: 'leopard', ko: '호피', ja: 'ヒョウ柄', zh: '豹纹' },
  leather: { en: 'leather', ko: '레더', ja: 'レザー', zh: '皮革' },
  cargo: { en: 'cargo', ko: '카고', ja: 'カーゴ', zh: '工装' },
};
const LENGTH_NAMES = {
  mini: { en: 'mini skirt', ko: '미니스커트', ja: 'ミニスカート', zh: '短裙' },
  long: { en: 'long skirt', ko: '롱스커트', ja: 'ロングスカート', zh: '长裙' },
  chima: { en: 'chima', ko: '치마', ja: 'チマ', zh: '韩服裙' },
};

// The name of a skirt in en/ko/ja/zh, from its colour, pattern and length.
export function skirtName(s) {
  const c = s.tone ? COLOR_NAMES[s.tone] : null, p = PATTERN_NAMES[s.pattern], l = LENGTH_NAMES[s.length];
  const words = (lang, sep) => [c?.[lang], p[lang], l[lang]].filter(Boolean).join(sep);
  const en = words('en', ' ');
  return {
    en: en[0].toUpperCase() + en.slice(1),
    ko: words('ko', ' '),
    ja: c ? `${c.ja}の${p.ja}${l.ja}` : p.ja + l.ja,
    zh: words('zh', ''),
  };
}

const sk = (length, pattern, tone, color, accent = null, price = null) => ({ length, pattern, tone, color, accent, ...(price ? { price } : {}) });

// Grouped by the shop that sells them (stores.json: each product's item is
// 'skirt-' + the skirt id).
export const SKIRTS = {
  // 주름 플리츠 (Seongsu): pleated skirts.
  'pleats-mini-navy': sk('mini', 'pleats', 'navy', 0x2f3c66),
  'pleats-mini-pink': sk('mini', 'pleats', 'pink', 0xf4a6c0),
  'pleats-mini-white': sk('mini', 'pleats', 'white', 0xf4f1ea),
  'pleats-long-black': sk('long', 'pleats', 'black', 0x2b2b31),
  'pleats-long-sage': sk('long', 'pleats', 'sage', 0x9db39a),
  // 체크룸 (Seongsu): tartan and gingham checks.
  'tartan-mini-red': sk('mini', 'tartan', 'red', 0xc0283a, 0x1f2a4a),
  'tartan-mini-green': sk('mini', 'tartan', 'green', 0x2f6b4a, 0x1f2a4a),
  'gingham-mini-sky': sk('mini', 'gingham', 'sky', 0xffffff, 0x6fa3e0),
  'gingham-long-butter': sk('long', 'gingham', 'butter', 0xffffff, 0xf2c94c),
  'tartan-long-camel': sk('long', 'tartan', 'camel', 0xc49a6c, 0x5a3e2b),
  // 땡땡이 상점 (Seongsu): polka dots.
  'dots-mini-black': sk('mini', 'dots', 'black', 0x2b2b31, 0xffffff),
  'dots-mini-red': sk('mini', 'dots', 'red', 0xd8303f, 0xffffff),
  'dots-long-navy': sk('long', 'dots', 'navy', 0x2f3c66, 0xffffff),
  'dots-long-pink': sk('long', 'dots', 'pink', 0xf7b6c8, 0xffffff),
  // 꽃밭 스커트 (Seongsu): flowers.
  'floral-mini-cream': sk('mini', 'floral', 'cream', 0xf6eedc, 0xf07aa0),
  'floral-mini-sky': sk('mini', 'floral', 'sky', 0x8fbbe8, 0xffffff),
  'floral-long-butter': sk('long', 'floral', 'butter', 0xf6d77a, 0xffffff),
  'floral-long-black': sk('long', 'floral', 'black', 0x2b2b31, 0xe0405a),
  'floral-long-lilac': sk('long', 'floral', 'lilac', 0xc4b0ec, 0xfff6d6),
  // 날개 롱스커트 (Seongsu): plain colours, mostly long.
  'solid-mini-black': sk('mini', 'solid', 'black', 0x2b2b31),
  'solid-mini-camel': sk('mini', 'solid', 'camel', 0xc49a6c),
  'solid-long-cream': sk('long', 'solid', 'cream', 0xefe6d2),
  'solid-long-lilac': sk('long', 'solid', 'lilac', 0xb9a6f0),
  'solid-long-butter': sk('long', 'solid', 'butter', 0xffd36e),
  // 청치마 공장 (Hongdae): denim skirts.
  'denim-mini-dark': sk('mini', 'denim', 'dark', 0x34477a, 0xe0a640),
  'denim-mini-light': sk('mini', 'denim', 'light', 0x8fb0d6, 0xe0a640),
  'denim-long-dark': sk('long', 'denim', 'dark', 0x34477a, 0xe0a640),
  'denim-long-light': sk('long', 'denim', 'light', 0x8fb0d6, 0xe0a640),
  // 줄무늬 골목 (Hongdae): stripes.
  'stripe-mini-navy': sk('mini', 'stripe', 'navy', 0xffffff, 0x2f3c66),
  'stripe-mini-red': sk('mini', 'stripe', 'red', 0xffffff, 0xd8303f),
  'stripe-long-black': sk('long', 'stripe', 'black', 0xffffff, 0x2b2b31),
  'stripe-long-mint': sk('long', 'stripe', 'mint', 0xffffff, 0x6fcdb8),
  // 와일드 네온 (Hongdae): leopard and neon.
  'leopard-mini': sk('mini', 'leopard', null, 0xd9a35a, 0x3a2414),
  'leopard-long': sk('long', 'leopard', null, 0xd9a35a, 0x3a2414),
  'solid-mini-neonpink': sk('mini', 'solid', 'neonpink', 0xff2e8a),
  'solid-mini-lime': sk('mini', 'solid', 'lime', 0xb5e04a),
  'pleats-mini-black': sk('mini', 'pleats', 'black', 0x2b2b31),
  // and its rock-and-street line (Yozi 2026-12-22, with the rider jackets):
  // leather minis with a silver zip down the front, in the jackets' black
  // and wine, and cargo minis with flap pockets on the hips.
  'leather-mini-black': sk('mini', 'leather', 'black', 0x303036, 0xc9ccd2, 80),
  'leather-mini-wine': sk('mini', 'leather', 'wine', 0x7a2a36, 0xc9ccd2, 80),
  'cargo-mini-khaki': sk('mini', 'cargo', 'khaki', 0x8c8a5e, 0xd9cf9a, 60),
  'cargo-mini-black': sk('mini', 'cargo', 'black', 0x34353a, 0x8e8f96, 60),
};

// Hanbok skirts (chima): only worn with a rented hanbok (data/hanbok.js),
// never sold on their own, so they are kept out of SKIRTS.
export const CHIMAS = {
  'chima-red': sk('chima', 'pleats', 'red', 0xc8323f),
  'chima-navy': sk('chima', 'pleats', 'navy', 0x2f3c66),
  'chima-pink': sk('chima', 'pleats', 'pink', 0xf29bb6),
};

// The palace fan dancers' chimas (core/palace-show.js): twenty colours
// spread evenly round the colour wheel, so no two dancers match.
const hsl = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255);
};
export const DANCER_CHIMAS = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [
  'chima-dance-' + (i + 1), sk('chima', 'pleats', null, hsl(i * 18, 0.68, i % 2 ? 0.62 : 0.5)),
]));

// The skirts of the floral dresses (data/characters/kaykit2.js, DRESSES):
// part of the dress model (its "skirt"; its bodice wears the same print),
// never sold or worn on their own.
export const DRESS_SKIRTS = {
  'dress-floral-navy': sk('long', 'floral', null, 0x2f3c66, 0xf6f1e7),
  'dress-floral-yellow': sk('long', 'floral', null, 0xf2cf5b, 0xffffff),
  // Pop-up B's Santa dress: red, with a white fur hem.
  'dress-santa': sk('mini', 'furhem', null, 0xd7262e, 0xfbfaf6),
  // The tea house's chima and apron (game/escape-cheshire-ui.js), for the game only.
  'dress-teahouse': sk('chima', 'apron', null, 0x2f7f7c, 0xf6f1e4),
};

// The prints of the fruit pajamas (data/characters/kaykit2.js, PAJAMAS):
// all over the top and the trousers (core/outfit-mesh.js o.print,
// o.printLegs), never a skirt. The watermelon's top is the red flesh with
// its seeds, its trousers the striped green rind.
export const PAJAMA_PRINTS = {
  'pj-strawberry': sk('long', 'strawberry', null, 0xfbd3dc, 0xe8364a),
  'pj-melon': sk('long', 'melon', null, 0xef5b66, 0x2a1a1a),
  'pj-rind': sk('long', 'rind', null, 0x5cb85c, 0x2f7a35),
  'pj-banana': sk('long', 'banana', null, 0xfff4c2, 0xf6c629),
  'pj-apple': sk('long', 'apple', null, 0xd8f0e2, 0xd7262e),
  // the boa fleece's bobbles (characters/kaykit2.js BOA_FLEECE)
  'boa-ivory': sk('long', 'boa', null, 0xf7f2e6),
  'boa-mocha': sk('long', 'boa', null, 0xc29f80),
  // drafts (2026-12-27)
  'sukajan-black': sk('long', 'sukajan', null, 0x2b2b34, 0xf0a03c),
  'sukajan-green': sk('long', 'sukajan', null, 0x2f7a5c, 0xf0a03c),
  'nordic-red': sk('long', 'nordic', null, 0xc8322f, 0xfbf6ea),
  'nordic-navy': sk('long', 'nordic', null, 0x3a4f8c, 0xfbf6ea),
  'check-red': sk('long', 'buffalo', null, 0xd8392f, 0x26262b),
  'check-camel': sk('long', 'buffalo', null, 0xe0b67c, 0x5a3a28),
  'quilt-olive': sk('long', 'quilt', null, 0x8a9358),
  'quilt-black': sk('long', 'quilt', null, 0x4a4a54),
};

const TABLES = [SKIRTS, CHIMAS, DANCER_CHIMAS, DRESS_SKIRTS, PAJAMA_PRINTS];
export const skirtById = (id) => (typeof id !== 'string' ? null : TABLES.find((t) => Object.hasOwn(t, id))?.[id] ?? null);
