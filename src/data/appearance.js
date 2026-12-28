// Character customisation options. Everything is data so new colours and
// accessories (and later, shop items) can be added here.
//
// A "look" is what gets saved and sent to other players:
//   { shirt, pants, hair, skin, head, face, ear, neck, back }
// plus shoes and skirt (the shoe and skirt shops),
// plus hatColor/hatPatch (hat workshop), dye and hairStyle (hair salon), lip
// (Petal Lip), and eyes, tone, eyeShape, nose and jaw (clinics: eye colour,
// skin tone and the face's shape; the head's size is the same for everyone,
// so hats and glasses fit).
// colours are palette ids, accessories are ids or null. One accessory per
// slot, so at most five at once.

import { PACK } from './characters/index.js';
import { emblemById, nameColorById } from '../core/emblems.js';
import { isTitle } from '../core/titles.js';
import { skirtById } from './skirts.js';
import { TEAM_LIST } from './ballpark-teams.js';
import { glowLeft } from '../core/glow.js';

// Hairstyles from the hair salon (built in core/hair-styles.js).
// The Lv 10 level reward's colours (core/level-rewards.js): the ㅎㅇ
// headband's band and its ㅎ and ㅇ discs; c is the pick the server keeps.
export const HIBAND_COLORS = {
  1: { id: 'pink', band: 0xff7fa3, a: 0xffd84d, b: 0x7fd4f0, name: { en: 'Pink', ko: '분홍', ja: 'ピンク', zh: '粉色' } },
  2: { id: 'yellow', band: 0xffc53d, a: 0xff8fb0, b: 0x8fe0a8, name: { en: 'Yellow', ko: '노랑', ja: 'イエロー', zh: '黄色' } },
  3: { id: 'sky', band: 0x5fb8ec, a: 0xfff07a, b: 0xffa3c4, name: { en: 'Sky blue', ko: '하늘', ja: 'スカイブルー', zh: '天蓝' } },
};

export const HAIR_STYLES = ['short', 'crop', 'bangs', 'bob', 'long', 'pony', 'twin', 'bun', 'curly', 'pomp',
  'slick', 'buzz', 'comma', 'dandy', 'asperm', 'side', 'center', 'hippie', 'wave', 'hime', 'hush', 'mohawk', 'spiky', 'mullet', 'wolf', 'manbun', 'layered', 'afro', 'braids', 'dreads',
  'bowl', 'drill', 'fountain'];
// Plain hairstyles anyone can pick on the start screen (the rest are cut at
// the hair salon). With none picked, the model's own hair stays.
// Hairstyles only the game's own people wear (no salon cuts them): a monk's
// shaved head (core/hair-styles.js).
export const NPC_HAIR_STYLES = ['shaved'];
export const START_HAIR_STYLES = ['short', 'bob', 'long', 'pony', 'comma', 'curly'];
// T-shirt colours on the first character screen: one row on a phone. The
// rest of the clothes, hair and looks are found in town (Yozi 2026-11-26:
// "you shop inside anyway; fewer first choices, less to take in up front").
export const START_SHIRTS = ['coral', 'mint', 'butter', 'lilac', 'sky'];
// Eye shapes from the two cosmetic clinics (core/hair-styles.js shapes them).
export const EYE_SHAPE_IDS = ['big', 'round', 'cat', 'puppy'];
export const NOSE_IDS = ['big', 'small', 'high'];
export const JAW_IDS = ['vline', 'square'];

// Printed T-shirts (drawn in core/tee-prints.js).
export const TEE_IDS = ['simurugi', 'mongle', 'mandu', 'ddeok', 'crew-tiger', 'crew-magpie']; // (crew-*: the Moon of Seoul's, worn for the game only)

// Body models from the active model pack (src/data/characters).
export const MODELS = Object.keys(PACK.models);

export const PALETTES = {
  shirt: {
    coral: 0xff9b85, mint: 0x8fd3c7, butter: 0xffd36e, lilac: 0xb9a6f0,
    leaf: 0xa6d97a, sky: 0x86b8f0, peach: 0xffb3c7, cream: 0xf6f1e7,
  },
  pants: {
    denim: 0x5b6c8f, navy: 0x34495e, cocoa: 0x7a5c4a, olive: 0x4f7a5a,
    charcoal: 0x55505e, sand: 0xc9b08f,
    // Only from the shops (Denim Lab, Wide Pants Club).
    black: 0x2b2b31, cream: 0xeee6d6, indigo: 0x2f3f6e, lightwash: 0x9db4d2,
  },
  // Sneakers and shoes from the shoe shops (null: plain white sneakers).
  shoes: {
    white: 0xffffff, black: 0x2b2b31, pink: 0xff9bb3, sky: 0x86b8f0, butter: 0xffd36e,
    red: 0xe0402f, lime: 0xb5e04a, brown: 0x6b4a2f, tan: 0xc49a6c, burgundy: 0x7a2a3a,
    // Sheepskin boots (어그 부츠) from Tracer (BOOTS below).
    'ugg-beige': 0xe6c99c, 'ugg-gray': 0xc2beb6,
  },
  hair: {
    black: 0x1f1b1a, espresso: 0x3a2a22, chestnut: 0x7a4a2e, caramel: 0xc98b4f,
    rose: 0xe89aa8, ash: 0xb8b2ad,
  },
  skin: {
    light: 0xffe6d2, fair: 0xffd9bd, warm: 0xe8b48f, tan: 0xc98e66, deep: 0x8d5b3f,
  },
  // Hair salon dyes and clinic options (null = the model's own colours).
  dye: {
    black: 0x1f1b1a, brown: 0x6b4026, ash: 0x8a8580, blonde: 0xe8c27a, pink: 0xf29bb6,
    red: 0xc8463c, blue: 0x4f7fd6, purple: 0x8a5cc9, mint: 0x6fcdb8, silver: 0xd6d9de,
  },
  eyes: {
    black: 0x1c1c22, brown: 0x7a4a2e, gray: 0x8c97a3, blue: 0x3f7fd0, green: 0x4a9a5c, violet: 0x8a5cc9,
    hazel: 0xa0703a, honey: 0xd9a441, aqua: 0x3fc6d0, emerald: 0x1f9e6e, pink: 0xe87fae, red: 0xc23b3b,
    silver: 0xc8ced6, gold: 0xe0b43a,
  },
  // Lip tints from Petal Lip (꽃잎 립).
  // The colour-family lip shops on Yeonmujang-gil add their own shades
  // (LIP_FAMILIES below says which shop sells which).
  lip: {
    camellia: 0xd94c5f, cherry: 0xc21f3a, coral: 0xff6f61, peach: 0xf7957a, rose: 0xe8798f,
    pink: 0xff8fb1, berry: 0xa8325e, plum: 0x7d2f52, nude: 0xc98a78, mauve: 0xb07489,
    scarlet: 0xe0162b, tomato: 0xf0442e, ruby: 0xb3123f, brick: 0xa5302a, wine: 0x7b1e2b,
    tangerine: 0xff7a2f, apricot: 0xffa067, mango: 0xffab3d, salmon: 0xf2836b, persimmon: 0xe8572a,
    bubblegum: 0xff6fb5, hotpink: 0xff2e8a, sakura: 0xffb3c9, fuchsia: 0xd6247f, babypink: 0xf7a1c4,
    lavender: 0xb48ae0, lilac: 0xc9a2e8, orchid: 0xc24fb0, violet: 0x8a3fc9, grape: 0x5e2a84,
    mint: 0x7fdcb0, matcha: 0x8db255, emerald: 0x1f9e6e, olive: 0x6b7a2f, forest: 0x2f6b3f,
    ice: 0xb8d9f0, sky: 0x7fb8f0, teal: 0x2a9a9a, cobalt: 0x2f5fd6, navy: 0x2b3f7a,
  },
  // Blush (볼 터치) from the lip shops' second tab (core/lipstick.js).
  blush: { peach: 0xff9070, coral: 0xff6a5e, rose: 0xe86a8a, pink: 0xff7fb5, berry: 0xc94d70, lilac: 0xb987e0 },
  // Hat colours from the hat workshop.
  hat: {
    butter: 0xffd36e, sky: 0x86b8f0, coral: 0xff9b85, mint: 0x8fd3c7, lilac: 0xb9a6f0,
    black: 0x2b2230, cream: 0xf6f1e7, denim: 0x5b6c8f, olive: 0x6f8a55, berry: 0xc2456b,
  },
};

// Which lip shades each lip shop sells (a store's "lipFamily"; Petal Lip,
// with no family, has the first ten).
export const LIP_FAMILIES = {
  mixed: ['camellia', 'cherry', 'coral', 'peach', 'rose', 'pink', 'berry', 'plum', 'nude', 'mauve'],
  red: ['scarlet', 'tomato', 'cherry', 'ruby', 'brick', 'wine'],
  coral: ['tangerine', 'apricot', 'mango', 'salmon', 'persimmon', 'coral'],
  pink: ['bubblegum', 'hotpink', 'sakura', 'fuchsia', 'babypink', 'pink'],
  purple: ['lavender', 'lilac', 'orchid', 'violet', 'grape', 'plum'],
  green: ['mint', 'matcha', 'emerald', 'olive', 'forest'],
  blue: ['ice', 'sky', 'teal', 'cobalt', 'navy'],
};

// Embroidered patches for workshop hats (drawn as a small badge on the front).
export const PATCHES = {
  heart: '♥', star: '★', flower: '✿', smile: '☺', hangul: '한', moon: '☾',
};
export const HAT_SHAPES = ['bucket', 'cap', 'beanie', 'beret'];

export const SLOTS = ['head', 'face', 'ear', 'neck', 'back', 'hand', 'toy']; // (toy: carried in the hand while it is free, core/level-rewards.js TOY_LOOKS)

// Maeum Knot Studio's maedeup bracelets: a silk cord round the wrist with one
// knot on it, worn in the glove slot (look.hand), so a bracelet and paw
// gloves don't go on together. The colours and knots of the studio
// (ui/bukchon-ui.js CRAFT.knot).
export const KNOT_COLORS = {
  red: { color: 0xc8323f, name: { en: 'Red', ko: '다홍', ja: '紅', zh: '朱红' } },
  green: { color: 0x2f6b4f, name: { en: 'Green', ko: '초록', ja: '緑', zh: '绿色' } },
  blue: { color: 0x2d4f8a, name: { en: 'Indigo', ko: '쪽빛', ja: '藍', zh: '靛蓝' } },
  yellow: { color: 0xe3b23c, name: { en: 'Yellow', ko: '노랑', ja: '黄', zh: '黄色' } },
  purple: { color: 0x8b5aa8, name: { en: 'Purple', ko: '보라', ja: '紫', zh: '紫色' } },
};
export const KNOTS = {
  butterfly: { en: 'butterfly', ko: '나비', ja: '蝶', zh: '蝴蝶' },
  chrysanthemum: { en: 'chrysanthemum', ko: '국화', ja: '菊', zh: '菊花' },
  'double-coin': { en: 'double coin', ko: '도래', ja: '二つ輪', zh: '双钱' },
};

// The animals of Nyang Meong To Pan (cat, dog, bunny, panda): each as an
// ear headband and a pair of paw gloves in the same colours. Two colours at
// most per animal.
export const ANIMAL_LOOKS = [
  { id: 'cat-black', animal: 'cat', emoji: '🐱', color: 0x2b2a30, inner: 0xf2a0b4, pad: 0xf2a0b4 },
  { id: 'cat-ginger', animal: 'cat', emoji: '🐱', color: 0xe8954a, inner: 0xffd9c2, pad: 0xf7b0a0 },
  { id: 'dog', animal: 'dog', emoji: '🐶', color: 0x9a6a44, inner: 0x6e4a2e, pad: 0x4a3426 },
  { id: 'bunny-white', animal: 'bunny', emoji: '🐰', color: 0xfaf6ee, inner: 0xf7b6c8, pad: 0xf7b6c8 },
  { id: 'bunny-pink', animal: 'bunny', emoji: '🐰', color: 0xf7b6c8, inner: 0xfff0f4, pad: 0xffffff },
  { id: 'panda', animal: 'panda', emoji: '🐼', color: 0x1f1d22, inner: 0x1f1d22, band: 0xf7f4ee, pad: 0x3a3840 },
];

// Each accessory is drawn by its `shape` (the id when there is none), in its
// own colour. The plain ids (bucket, cap, ...) are the hat workshop's shapes,
// worn with a chosen hatColor; the coloured variants come from the shops.
// Glasses: `lens` is the lens colour and `tint` its opacity.
// The pendant charms: five shapes (Gyeol Ring Studio, Seongsu) (moon, plum blossom,
// heart, star, butterfly) or a
// round tag engraved with a word Koreans wish on, the Hangul large and its
// hanja small under it (Yozi: Hangul first). A fixed list
// (Yozi 2026-11-11), so there is nothing to type and nothing to filter.
const wish = (hanja, letter, en, ja, zh) => ({ hanja, letter, name: { en: `${letter} ${hanja} · ${en}`, ko: `${letter} ${hanja}`, ja: `${letter} ${hanja}（${ja}）`, zh: `${letter} ${hanja}（${zh}）` } });
export const PENDANT_CHARMS = {
  moon: { emoji: '🌙', name: { en: 'Moon', ko: '달', ja: '月', zh: '月亮' } },
  plum: { emoji: '🌸', name: { en: 'Plum blossom', ko: '매화', ja: '梅', zh: '梅花' } },
  heart: { emoji: '💗', name: { en: 'Heart', ko: '하트', ja: 'ハート', zh: '爱心' } },
  star: { emoji: '⭐', name: { en: 'Star', ko: '별', ja: '星', zh: '星星' } },
  butterfly: { emoji: '🦋', name: { en: 'Butterfly', ko: '나비', ja: '蝶', zh: '蝴蝶' } },
  jeong: wish('情', '정', 'warm heart', '情け', '情谊'),
  an: { ...wish('安', '안', 'peace', '安らぎ', '平安'), retired: true }, // (off the studio's list, Yozi 2026-11-12; kept for those who made one)
  cheong: wish('淸', '청', 'clear', '清らか', '清澈'),
  jin: wish('眞', '진', 'truth', 'まこと', '真诚'),
  bok: wish('福', '복', 'luck', '福', '福气'),
  ae: wish('愛', '애', 'love', '愛', '爱'),
  hui: wish('喜', '희', 'joy', '喜び', '喜悦'),
  rak: wish('樂', '락', 'delight', '楽しみ', '快乐'),
  mong: wish('夢', '몽', 'dream', '夢', '梦想'),
  sin: wish('信', '신', 'trust', '信頼', '信任'),
  sim: wish('心', '심', 'heart', '心', '心'),
  seon: wish('善', '선', 'kindness', '善', '善良'),
  mi: wish('美', '미', 'beauty', '美', '美丽'),
  bu: wish('富', '부', 'wealth', '富', '富裕'),
  gwi: wish('貴', '귀', 'honour', '貴さ', '尊贵'),
  yeong: wish('榮', '영', 'glory', '栄え', '荣耀'),
  hwa: wish('華', '화', 'splendour', '華やか', '繁华'),
  gwang: wish('光', '광', 'light', '光', '光明'),
  gil: wish('吉', '길', 'good fortune', '吉', '吉祥'),
  geon: { ...wish('健', '건', 'health', '健やか', '健康'), retired: true },
  yeon: wish('緣', '연', 'bond', '縁', '缘分'), // (these four added, Yozi 2026-11-12: 22 words, 11 in each studio)
  yong: wish('勇', '용', 'courage', '勇気', '勇气'),
  eun: wish('恩', '은', 'gratitude', '恩', '恩情'),
  hye: wish('慧', '혜', 'wisdom', '知恵', '智慧'),
};

export const ACCESSORIES = {
  head: [
    { id: 'bucket', emoji: '👒', color: 0xffd36e },
    { id: 'cap', emoji: '🧢', color: 0x86b8f0 },
    { id: 'ribbon', emoji: '🎀', color: 0xff9bb3 },
    { id: 'beanie', emoji: '🧶', color: 0xff9b85 },
    { id: 'beret', emoji: '🎨', color: 0xc2456b },
    { id: 'towel', emoji: '🐑', color: 0xf7c6d0 }, // 양머리 수건 from the jjimjilbang
    // Hat and accessory shops (data/wearables.js)
    { id: 'cap-red', shape: 'cap', emoji: '🧢', color: 0xd8452f },
    { id: 'cap-sky', shape: 'cap', emoji: '🧢', color: 0x86b8f0 },
    { id: 'cap-black', shape: 'cap', emoji: '🧢', color: 0x2b2230 },
    { id: 'cap-orange', shape: 'cap', emoji: '🧢', color: 0xff7a00 },
    { id: 'bucket-cream', shape: 'bucket', emoji: '👒', color: 0xf6f1e7 },
    { id: 'bucket-denim', shape: 'bucket', emoji: '👒', color: 0x5b6c8f },
    { id: 'bucket-grey', shape: 'bucket', emoji: '👒', color: 0x8e8a92 }, // (the bait-stall grandpa's, game/fish-bait.js)
    { id: 'beanie-grey', shape: 'beanie', emoji: '🧶', color: 0x8e8a92 },
    { id: 'beanie-cream', shape: 'beanie', emoji: '🧶', color: 0xefe6d2 },
    { id: 'beanie-mustard', shape: 'beanie', emoji: '🧶', color: 0xd9a43a },
    { id: 'beret-black', shape: 'beret', emoji: '🎨', color: 0x2b2230 },
    // Pop-up A (Seongsu): autumn season caps in the trench coats' colours,
    // limited-time (Yozi 2026-11-23): a newsboy cap (빵모자) and a flat cap (헌팅캡).
    { id: 'newsboy-beige', shape: 'newsboy', emoji: '🧢', color: 0xc9ad84 },
    { id: 'newsboy-brown', shape: 'newsboy', emoji: '🧢', color: 0x7a5638 },
    { id: 'newsboy-navy', shape: 'newsboy', emoji: '🧢', color: 0x2f3a5c },
    { id: 'flatcap-beige', shape: 'flatcap', emoji: '🧢', color: 0xc9ad84 },
    { id: 'flatcap-brown', shape: 'flatcap', emoji: '🧢', color: 0x7a5638 },
    { id: 'flatcap-navy', shape: 'flatcap', emoji: '🧢', color: 0x2f3a5c },
    { id: 'ribbon-red', shape: 'ribbon', emoji: '🎀', color: 0xe0405a },
    { id: 'pin-dalgona', shape: 'pin', emoji: '🍯', color: 0xf39a14 }, // all five shapes at the dalgona cart (game/dalgona-cart.js)
    // Modu Ballpark's team caps (the team shop).
    ...TEAM_LIST.map((t) => ({ id: 'cap-' + t.id, shape: 'cap', emoji: '🧢', color: parseInt(t.color.slice(1), 16) })),
    // Animal-ear headbands from Nyang Meong To Pan (core/animal-wear.js):
    // color the ears and band, inner the inside of the ears.
    ...ANIMAL_LOOKS.map((a) => ({ id: 'ears-' + a.id, shape: 'ears', animal: a.animal, emoji: a.emoji, color: a.color, inner: a.inner, band: a.band ?? a.color })),
    // The Moon of Seoul's crew (game/escape-jewel-ui.js): worn for the game
    // only, sold nowhere. A headband with a small tiger's face on top; one with a magpie's head.
    { id: 'ears-tiger', shape: 'ears', animal: 'tiger', emoji: '🐯', color: 0xe8862e, inner: 0xfff1dc, band: 0x1d1d22, stripe: 0x1d1d22 },
    { id: 'ears-magpie', shape: 'ears', animal: 'magpie', emoji: '🐦', color: 0x1d1d22, inner: 0xf7f7f2, band: 0x1d1d22, stripe: 0x2a4fa8 },
    // Pop-up B (Seongsu), limited-time for Christmas (core/xmas-wear.js).
    { id: 'santa-hat', shape: 'santa', emoji: '🎅', color: 0xd7262e },
    // The North Pole's elves (game/arctic.js): worn by them only, sold nowhere.
    { id: 'elf-hat', shape: 'elf', emoji: '🧝', color: 0x1f8a4a },
    // Rovaniemi's souvenir shop (game/arctic.js): a Lapland knit beanie.
    { id: 'beanie-lapland', shape: 'beanie', emoji: '🧶', color: 0x24407a },
    { id: 'antlers', shape: 'antlers', emoji: '🦌', color: 0x8a5a35, band: 0x5a3a22, ear: 0xa8774c },
    // The Lv 10 reward (core/level-rewards.js): the ㅎㅇ headband, one of three colours.
    ...Object.values(HIBAND_COLORS).map((h) => ({ id: 'hiband-' + h.id, shape: 'hiband', emoji: '🎀', color: h.band, left: h.a, right: h.b })),
  ],
  face: [
    { id: 'glasses', emoji: '👓', color: 0x4a3f35 },
    { id: 'sunglasses', emoji: '🕶️', color: 0x2b2230 },
    // Ttoryeot Optical and Ear Candy
    { id: 'glasses-black', shape: 'glasses', emoji: '👓', color: 0x1f1b22 },
    { id: 'glasses-gold', shape: 'glasses', emoji: '👓', color: 0xd4a640 },
    { id: 'glasses-pink', shape: 'glasses', emoji: '👓', color: 0xf08bb0 },
    { id: 'sunglasses-brown', shape: 'sunglasses', emoji: '🕶️', color: 0x6b4a2f, lens: 0x8a5a32, tint: 0.85 },
    { id: 'sunglasses-pink', shape: 'sunglasses', emoji: '🕶️', color: 0xf6f1e7, lens: 0xff6fa8, tint: 0.8 },
    { id: 'sunglasses-blue', shape: 'sunglasses', emoji: '🕶️', color: 0xd9dde2, lens: 0x3f7fd6, tint: 0.8 },
    // Pop-up B (Seongsu), limited-time for Christmas (core/xmas-wear.js).
    { id: 'santa-beard', shape: 'beard', emoji: '🧔', color: 0xfbfaf6 },
    { id: 'rudolph-nose', shape: 'nose', emoji: '🔴', color: 0xe0202a },
  ],
  // Earrings (the earring shops): a pair, one on each ear.
  ear: [
    { id: 'hoops-gold', shape: 'hoops', emoji: '💛', color: 0xe8b84a },
    { id: 'hoops-silver', shape: 'hoops', emoji: '🩶', color: 0xd9dde2 },
    { id: 'pearls', shape: 'studs', emoji: '🤍', color: 0xfbf6ec },
    { id: 'stars', shape: 'star', emoji: '⭐', color: 0xf5c842 },
    { id: 'hearts', shape: 'heart', emoji: '💗', color: 0xff5c8a },
    { id: 'cherries', shape: 'cherry', emoji: '🍒', color: 0xd8203a },
  ],
  // Level rewards carried in the hand (Lv 20, 30, 60).
  toy: [
    { id: 'fan', emoji: '🪭', color: 0xd9423f },
    { id: 'pinwheel', emoji: '🎐', color: 0xffca3a },
    { id: 'haechi', emoji: '🦁', color: 0xf6cf63 },
  ],
  neck: [
    { id: 'scarf', emoji: '🧣', color: 0xe9735c },
    { id: 'scarf-mint', shape: 'scarf', emoji: '🧣', color: 0x8fd3c7 },
    { id: 'scarf-cream', shape: 'scarf', emoji: '🧣', color: 0xefe6d2 },
    { id: 'scarf-lapland', shape: 'scarf', emoji: '🧣', color: 0xc8102e }, // (Rovaniemi's souvenir shop)
    // Modu Ballpark's cheer towels (the team shop): round the neck, held up
    // over the head when cheering in the stadium (game/ballpark-cams.js).
    ...TEAM_LIST.map((t) => ({ id: 'towel-' + t.id, shape: 'towel', emoji: '🧣', color: parseInt(t.color.slice(1), 16), trim: parseInt(t.trim.slice(1), 16), team: t.id })),
    // Necklaces from Jongno Geumeunbang and Gyeol Ring Studio:
    // a fine chain with a charm: a moon, a plum blossom, or a round tag
    // engraved with a hanja word (PENDANT_CHARMS).
    ...['silver', 'gold'].flatMap((metal) => Object.entries(PENDANT_CHARMS).map(([charm, c]) => ({ id: `pendant-${metal}-${charm}`, shape: 'pendant', charm, hanja: c.hanja, letter: c.letter, emoji: c.emoji || c.letter, color: metal === 'gold' ? 0xe8b84a : 0xd9dde2 }))),
  ],
  back: [
    { id: 'backpack', emoji: '🎒', color: 0x8fd3c7 },
    { id: 'tote', emoji: '👜', color: 0xf3e5c8 },
    { id: 'tote-forest', shape: 'tote', emoji: '👜', color: 0x3f7a5a },
    { id: 'tote-river', shape: 'tote', emoji: '👜', color: 0x5b8fb9 },
    { id: 'tote-brick', shape: 'tote', emoji: '👜', color: 0xb5523b },
    { id: 'backpack-graffiti', shape: 'backpack', emoji: '🎒', color: 0xff7a00 },
  ],
  // Gloves, one on each hand: the animal paws match the headbands (pad: the
  // paw pads' colour).
  // A knot bracelet (KNOT_COLORS, KNOTS) goes in the same slot, on the left wrist.
  hand: [
    // Pop-up B (core/xmas-wear.js makeMitten).
    { id: 'santa-gloves', shape: 'mitten', emoji: '🧤', color: 0xfbfaf6, cuff: 0xfbfaf6 },
    { id: 'rudolph-gloves', shape: 'mitten', emoji: '🦌', color: 0x9a6a44, cuff: 0xefdcbc, hoof: 0x3a2618 },
    ...ANIMAL_LOOKS.map((a) => ({ id: 'paws-' + a.id, shape: 'paws', animal: a.animal, emoji: a.emoji, color: a.color, pad: a.pad })),
    ...Object.entries(KNOT_COLORS).flatMap(([c, k]) => Object.keys(KNOTS).map((knot) => ({ id: `knot-${c}-${knot}`, shape: 'bracelet', knot, emoji: '🎀', color: k.color }))),
  ],
};
// What an accessory is drawn as.
export const shapeOf = (a) => a?.shape || a?.id || null;

// The cut of each trouser colour (core/outfit-mesh.js LEG_CUTS; the rest
// are jeans) and which shoe colours are leather loafers, not sneakers.
export const PANTS_CUT = { navy: 'slacks', charcoal: 'slacks', cocoa: 'slacks', sand: 'wide', cream: 'wide', olive: 'cargo' };
export const LOAFERS = new Set(['brown', 'tan', 'burgundy']);
export const BOOTS = new Set(['ugg-beige', 'ugg-gray']); // sheepskin boots: the trousers tuck in (slim)

// Hair colours worn for a game only (game/escape-cheshire-ui.js: who is who
// in a team), so the salon never shows them.
export const GAME_DYES = { 'team-yellow': 0xffe14a, 'team-green': 0x86e070, 'team-pink': 0xffb4d6, 'team-blue': 0x6cacff };
export const dyeColor = (id) => PALETTES.dye[id] ?? GAME_DYES[id];

export const DEFAULT_LOOK = {
  model: MODELS[0],
  shirt: 'coral', pants: 'denim', hair: 'espresso', skin: 'fair',
  head: null, face: null, ear: null, neck: null, back: null, hand: null, toy: null,
  hatColor: null, hatPatch: null, // set in the hat workshop
  hoodDown: null, // true: a hoodie's own hood lies on the back (core/model-pack.js hoodOf)
  dye: null, hairStyle: null, // hair salon
  lip: null, // lip tint from Petal Lip
  blush: null, // blush from the lip shops
  glow: null, // 물광: dewy skin from the skin clinic, until this time (ms; core/glow.js)
  eyeShape: null, nose: null, jaw: null, // cosmetic clinics
  eyes: null, tone: null, // clinic
  tee: null, // printed T-shirt (an item from the bag)
  shoes: null, // shoe colour from the shoe shops
  skirt: null, // a skirt from the skirt shops (data/skirts.js), worn over the trousers
};

// A new player's trousers: the first six colours (the rest are sold).
const START_PANTS = Object.fromEntries(Object.entries(PALETTES.pants).slice(0, 6));
const pick = (obj) => {
  const k = Object.keys(obj);
  return k[Math.floor(Math.random() * k.length)];
};

// A new player: plain clothes in a random T-shirt colour. Costumes and
// accessories come later, from the shops.
export function randomLook() {
  return {
    ...DEFAULT_LOOK,
    model: 'basic',
    shirt: pick(PALETTES.shirt), pants: pick(START_PANTS),
    hair: pick(PALETTES.hair), skin: pick(PALETTES.skin),
  };
}
// Costumes sold at the costume shop: model id -> item id (core/inventory.js).
export const OUTFIT_ITEM = (model) => (model && model !== 'basic' ? 'outfit-' + model : null);

// Validate a look from storage or the network; unknown values fall back.
export function sanitizeLook(raw) {
  const look = { ...DEFAULT_LOOK };
  if (!raw || typeof raw !== 'object') return look;
  if (MODELS.includes(raw.model)) look.model = raw.model;
  for (const k of ['shirt', 'pants', 'hair', 'skin']) {
    if (typeof raw[k] === 'string' && Object.hasOwn(PALETTES[k], raw[k])) look[k] = raw[k];
  }
  for (const s of SLOTS) {
    if (ACCESSORIES[s].some((a) => a.id === raw[s])) look[s] = raw[s];
  }
  if (typeof raw.hatColor === 'string' && Object.hasOwn(PALETTES.hat, raw.hatColor)) look.hatColor = raw.hatColor;
  if (typeof raw.hatPatch === 'string' && Object.hasOwn(PATCHES, raw.hatPatch)) look.hatPatch = raw.hatPatch;
  if (raw.hoodDown === true) look.hoodDown = true;
  if (typeof raw.dye === 'string' && (Object.hasOwn(PALETTES.dye, raw.dye) || Object.hasOwn(GAME_DYES, raw.dye))) look.dye = raw.dye;
  if (typeof raw.hairStyle === 'string' && (HAIR_STYLES.includes(raw.hairStyle) || NPC_HAIR_STYLES.includes(raw.hairStyle))) look.hairStyle = raw.hairStyle;
  if (typeof raw.eyeShape === 'string' && EYE_SHAPE_IDS.includes(raw.eyeShape)) look.eyeShape = raw.eyeShape;
  if (typeof raw.nose === 'string' && NOSE_IDS.includes(raw.nose)) look.nose = raw.nose;
  if (typeof raw.jaw === 'string' && JAW_IDS.includes(raw.jaw)) look.jaw = raw.jaw;
  if (typeof raw.lip === 'string' && Object.hasOwn(PALETTES.lip, raw.lip)) look.lip = raw.lip;
  if (typeof raw.blush === 'string' && Object.hasOwn(PALETTES.blush, raw.blush)) look.blush = raw.blush;
  if (glowLeft(raw) > 0) look.glow = Math.round(raw.glow);
  if (typeof raw.eyes === 'string' && Object.hasOwn(PALETTES.eyes, raw.eyes)) look.eyes = raw.eyes;
  if (typeof raw.tone === 'string' && Object.hasOwn(PALETTES.skin, raw.tone)) look.tone = raw.tone;
  if (typeof raw.tee === 'string' && TEE_IDS.includes(raw.tee)) look.tee = raw.tee;
  if (typeof raw.shoes === 'string' && Object.hasOwn(PALETTES.shoes, raw.shoes)) look.shoes = raw.shoes;
  if (skirtById(raw.skirt)) look.skirt = raw.skirt;
  if (typeof raw.emblem === 'string' && emblemById(raw.emblem)) look.emblem = raw.emblem; // name tag
  if (typeof raw.nameColor === 'string' && nameColorById(raw.nameColor)) look.nameColor = raw.nameColor;
  if (raw.op === true) look.op = true; // asks for the operator badge (checked on the server)
  if (isTitle(raw.ttl)) look.ttl = raw.ttl; // a weekly title over the name tag (checked on the server, core/titles.js)
  return look;
}

export function accessory(slot, id) {
  return ACCESSORIES[slot].find((a) => a.id === id) || null;
}
