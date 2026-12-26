// Character model pack: KayKit "Adventurers" 2.0 with the "Character
// Animations" 1.1 pack, both by Kay Lousberg (CC0, https://kaylousberg.com).
// Capes, hats, helmets and the quiver are stripped from the GLBs, and only
// the clips we use are kept (scripts/models/build-kaykit2.mjs).
// Everyday clothes: each model's own torso, legs and sleeves are swapped for
// modern clothes built in code (core/outfit-mesh.js), keeping its head.
// outfit: the shape (hem height, sleeve length, collar, pockets...);
// colors: fixed colours for roles ("top" and "bottom" default to the look's
// T-shirt and trouser colours); wear: atlas rules for what is left of the
// model's head (core/model-pack.js, applyWear), e.g. no earrings.
import { TEAM_LIST } from '../ballpark-teams.js';

const HANDS = [['Head', '3,0', 'cut']]; // no earrings
const wear = ({ outfit, colors, rules = [] }) => ({
  outfit,
  rules: [...rules, ...HANDS],
  colors: { shoes: 0xffffff, sole: 0xf1ede4, accent: 0x3b3a40, stitch: 0x1d1d22, ...colors },
});
// A crew-neck T-shirt, jeans and sneakers.
const TEE = { outfit: { hem: 0.6, sleeve: 0.42, collar: 'top' } };
// A denim jacket, open over a white T-shirt.
const JACKET = { outfit: { hem: 0.58, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'top', flaps: 'accent3', bulk: 0.012 }, colors: { top: 0x7f9fcc, accent: 0xf4f1ea } };
// A grey hoodie with a front pocket, hood up.
const HOODIE = { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', pocket: 'accent', strings: 'accent2', bulk: 0.012 }, colors: { top: 0x9d9fa6, accent: 0x8a8c93, accent2: 0xf4f1ea }, rules: [['Head', '1,1', 'top']] };
// A black long padded coat (롱패딩) down to the knees.
const LONG_PADDING = { outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', quilt: true, bulk: 0.03, zip: 'accent', collar: 'top' }, colors: { top: 0x2b2b31, accent: 0x55565e, stitch: 0x111114 } };
// A short cream puffer jacket.
const PUFFER = { outfit: { hem: 0.5, sleeve: 0.84, cuff: 'top', quilt: true, bulk: 0.045, zip: 'accent', collar: 'top' }, colors: { top: 0xe8e2d6, accent: 0x8d8a84, stitch: 0xb9b2a5 } };
// A sleeveless sports top, shorts and white socks.
const TANK = { outfit: { hem: 0.6, sleeve: 0, shorts: 0.3, socks: 'accent2' }, colors: { accent2: 0xf4f1ea } };
// A short-sleeved shirt with a collar and a button placket.
const SHIRT = { outfit: { hem: 0.6, sleeve: 0.5, cuff: 'top', collar: 'top', points: 'top', placket: 'accent' }, colors: { accent: 0xf4f1ea } };
// A dark suit jacket, open over a white dress shirt (front and collar), with
// black leather shoes: the guide at the War History Museum's information
// desk wears it with a suit skirt (look.skirt).
const SUIT = { outfit: { dress: true, hem: 0.6, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'accent', lapel: 'accent3', tie: 'accent2', buttons: { role: 'stitch', n: 2, x: 0.06, top: 0.8, gap: 0.1 }, bulk: 0.01 }, colors: { top: 0x2a2e38, accent: 0xf4f1ea, accent2: 0x8a2f45, shoes: 0x1d1d22, sole: 0x111114 } };
// Men's clothes from the Dongdaemun fashion malls (Gentle Floor, Gwajam
// Club), all on the basic model so the face stays the same.
// A wool overcoat down to the knees, open over a knit (accent).
const OVERCOAT = { outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'top', lapel: 'accent3', buttons: { role: 'stitch', n: 3, x: 0.09, top: 0.82, gap: 0.14 }, bulk: 0.018 }, colors: { accent: 0x2b2b31 } };
// A trench coat (Pop-up A, the autumn season): down to the knees, double-
// breasted, a belt round the waist (accent2), a white shirt in the V.
// Its cloth draws darker and stronger than a hat, so the colours are lighter
// and greyer than the caps' (data/appearance.js) to look the same (Yozi).
const TRENCH = { outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'top', lapel: 'accent3', belt: 'accent2', buttons: { role: 'stitch', n: 3, x: 0.07, top: 0.84, gap: 0.12, double: true }, bulk: 0.018 }, colors: { accent: 0xf4f1ea } };
// Shearling jackets (무스탕, Tracer in Seongsu, Yozi 2026-12-18): suede
// with fleece (fur) on a wide collar, down the open front, round the cuffs
// and the hem, over a knit (panel). Cropped to the waist, or long to the
// knees, the long one with a tie belt and fleece-edged pockets. Four colours each (Yozi's choice, an exception to two per shape);
// like the trench coats the suede draws darker, so the colours are lighter.
const MUSTANG_CROP = { outfit: { hem: 0.68, sleeve: 0.84, cuff: 'accent', rib: 'accent', panel: 'accent2', fur: 'accent', bulk: 0.03 } };
const MUSTANG_LONG = { outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'accent', panel: 'accent2', fur: 'accent', belt: 'accent3', ties: true, bulk: 0.03 } };
const MUSTANG_COLORS = {
  black: { top: 0x2b2b31, accent: 0xefe4cf, accent2: 0xf4f1ea },
  beige: { top: 0xdcc29e, accent: 0xf6eedf, accent2: 0x2b2b31 },
  brown: { top: 0x82573d, accent: 0xefe4cf, accent2: 0xf4f1ea },
  gray: { top: 0xa3a3a8, accent: 0xe8e6e1, accent2: 0x2b2b31 },
};
// Boa fleece zip jacket (양털 후리스, Yozi 2026-12-18): soft ridged boa
// fleece (boa), a stand collar, a zip, binding at the cuffs and hem and a
// smooth chest pocket with a flap (patch) in the trim colour (accent).
const BOA_FLEECE = { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', collar: 'top', zip: 'accent', patch: 'accent', boa: true, bulk: 0.035 } };
const mustangs = (cut) => Object.fromEntries(Object.entries(MUSTANG_COLORS).map(([c, colors]) => [`mustang-${cut}-${c}`, colors]));
// A leather rider jacket (라이더 자켓, Wild Neon in Hongdae, Yozi 2026-12-22):
// zipped up with the zip off to one side, wide pointed lapels with snap
// studs, slanted zip pockets, shoulder straps and a belt at the hem with a
// silver buckle; a little of the white T-shirt in the V at the neck.
const RIDER = { outfit: { hem: 0.6, sleeve: 0.84, cuff: 'top', panel: 'accent', closed: true, lapel: 'accent3', rider: 'accent2', belt: 'accent3', buckle: 'accent2', bulk: 0.018 }, colors: { accent: 0xf4f1ea, accent2: 0xc9ccd2 } };
// A varsity jacket (과잠): wool body, sleeves in another colour (accent2),
// ribbed collar, cuffs and snap placket (accent).
const VARSITY = { outfit: { hem: 0.56, sleeve: 0.84, arms: 'accent2', cuff: 'accent', collar: 'accent', placket: 'accent', bulk: 0.016 } };
// A crew-neck knit jumper with ribbed cuffs.
const KNIT = { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'accent', rib: 'accent', bulk: 0.012 } };

// Unisex tops, one colour each (2026-11-10): new shapes rather than more
// colours of the same one. W: the white T-shirt worn under some of them.
const W = 0xf4f1ea;
const TOPS = {
  // A sweatshirt (맨투맨) with a small chest logo.
  'sweat-pistachio': { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'accent', rib: 'accent', badge: 'accent2', bulk: 0.014 }, colors: { top: 0xb5d68c, accent: 0x9fc376, accent2: 0x3f5a2c } },
  // A cardigan, open over a white T-shirt.
  'cardigan-brown': { outfit: { hem: 0.54, sleeve: 0.84, cuff: 'top', rib: 'top', panel: 'accent', collar: 'accent', buttons: { role: 'accent2', n: 3, x: 0.065, top: 0.9, gap: 0.1 }, bulk: 0.012 }, colors: { top: 0x7a5640, accent: W, accent2: 0xe8d7b8 } },
  // A denim vest over a white T-shirt.
  'vest-denim': { outfit: { hem: 0.58, sleeve: 0.42, vest: true, arms: 'accent2', panel: 'accent', collar: 'top', bulk: 0.014 }, colors: { top: 0x9db8dc, accent: W, accent2: W } },
  // A rugby shirt: wide stripes, a white collar.
  'rugby-green': { outfit: { hem: 0.58, sleeve: 0.84, cuff: 'accent2', collar: 'accent2', placket: 'accent2', stripes: { step: 0.12, width: 0.05, role: 'accent' } }, colors: { top: 0x2f5a3e, accent: 0xe9dfc4, accent2: W } },
  // A short-sleeved polo shirt.
  'polo-mint': { outfit: { hem: 0.6, sleeve: 0.46, cuff: 'top', collar: 'top', points: 'top', placket: 'accent' }, colors: { top: 0x8fd6c4, accent: 0x74c0ad } },
  // A baseball jersey with white piping and a chest number.
  'jersey-red': { outfit: { hem: 0.6, sleeve: 0.46, cuff: 'accent', collar: 'accent', placket: 'accent', badge: 'accent' }, colors: { top: 0xe0574f, accent: W } },
  // Modu Ballpark's eight team jerseys (data/ballpark-teams.js): the team
  // colour with piping, collar and number in its trim colour.
  ...Object.fromEntries(TEAM_LIST.map((t) => ['jersey-' + t.id, { outfit: { hem: 0.6, sleeve: 0.46, cuff: 'accent', collar: 'accent', placket: 'accent', badge: 'accent' }, colors: { top: parseInt(t.color.slice(1), 16), accent: parseInt(t.trim.slice(1), 16) } }])),
  // A track jacket (트레이닝 집업): white zip, collar and cuffs.
  'track-blue': { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'accent', zip: 'accent', bulk: 0.01 }, colors: { top: 0x4a8be0, accent: W } },
  // A fluffy fleece with a zip.
  'fleece-orange': { outfit: { hem: 0.54, sleeve: 0.84, cuff: 'accent', collar: 'accent', zip: 'accent', bulk: 0.035 }, colors: { top: 0xf29a4a, accent: 0x8a5a32 } },
  // A Breton stripe T-shirt, long-sleeved.
  'breton-navy': { outfit: { hem: 0.6, sleeve: 0.84, cuff: 'top', collar: 'top', stripes: { step: 0.07, width: 0.025, role: 'accent' } }, colors: { top: W, accent: 0x2c3a6e } },
  // A turtleneck.
  'turtle-camel': { outfit: { hem: 0.58, sleeve: 0.84, cuff: 'top', turtle: 'top', bulk: 0.006 }, colors: { top: 0xd9ab72 } },
  // A grey fishing vest with a zip and pockets over a long-sleeved T-shirt:
  // the Han River parks' bait-stall grandpa wears it (game/fish-bait.js).
  'vest-fishing': { outfit: { hem: 0.56, sleeve: 0.84, vest: true, arms: 'accent2', cuff: 'accent2', zip: 'accent', pockets: 'stitch', collar: 'top', bulk: 0.02 }, colors: { top: 0x8f9188, accent: 0x3b3a40, stitch: 0x7a7c73, accent2: 0xe9e3d3 } },
  // A padded vest over a long-sleeved T-shirt.
  'vest-padded': { outfit: { hem: 0.54, sleeve: 0.84, vest: true, arms: 'accent2', cuff: 'accent2', quilt: true, zip: 'accent', collar: 'top', bulk: 0.035 }, colors: { top: 0x8cc4ec, accent: 0x6aa6d4, stitch: 0x6c9fc8, accent2: W } },
  // Steel Prison (escape room, Yozi 2026-12-21: the Papillon stripes say "prisoner" at a
  // glance; the guard's suit looked like an office suit): wide black stripes round body and arms,
  'prison-stripe': { outfit: { hem: 0.62, sleeve: 0.84, cuff: 'top', collar: 'top', stripes: { step: 0.1, width: 0.045, role: 'accent' } }, colors: { top: 0xe8e4d8, accent: 0x2a2a30 } },
  // and the guard's light-blue uniform shirt, dark collar and placket, a gold badge on the chest.
  'guard-blue': { outfit: { hem: 0.6, sleeve: 0.84, cuff: 'top', collar: 'accent', points: 'accent', placket: 'accent', badge: 'accent2' }, colors: { top: 0x8aa6c8, accent: 0x2a3550, accent2: 0xd8b24a } },
};
// Floral dresses (원피스, Bomnal Dresses): a bodice with cap sleeves over
// its own long skirt (the model's "skirt", data/skirts.js DRESS_SKIRTS),
// the bodice in the skirt's print (print) and a cream belt between.
const FLORAL_DRESS = { outfit: { hem: 0.6, sleeve: 0.3, cuff: 'top', collar: 'top', belt: 'accent', print: true } };
const DRESSES = {
  'dress-floral-navy': { def: FLORAL_DRESS, colors: { top: 0x2f3c66, accent: 0xf6f1e7 } },
  'dress-floral-yellow': { def: FLORAL_DRESS, colors: { top: 0xf2cf5b, accent: 0xf6f1e7 } },
};
// Animal onesies (동물 잠옷, Nyang Meong To Pan): one colour from the hood to
// the ankles, wide legs over the shoes, the animal's ears on the hood
// (the model's "ears", core/animal-wear.js), a tummy patch and a tail.
// accent: the inside of the ears, the tummy and the spikes.
const ONESIE = { hem: 0.6, sleeve: 0.84, cuff: 'top', collar: 'top', zip: 'accent2', bulk: 0.03, cut: 'wide' };
const SNOWMAN = { ...ONESIE, bulk: 0.06, zip: null, scarf: 'accent', buttons: { role: 'stitch', n: 3, x: 0, top: 1.0, gap: 0.14, size: 0.065 } };
const SNOW = { top: 0xf4f7fb, bottom: 0xf4f7fb, stitch: 0x222226, shoes: 0x2b2b30, sole: 0x161619 };
const ONESIES = {
  'onesie-bear': { ears: 'bear', outfit: { ...ONESIE, belly: 'accent', tail: 'pom' }, colors: { top: 0xc08a5a, bottom: 0xc08a5a, accent: 0xf2dcb8, accent2: 0x9a6a44 } },
  'onesie-bunny': { ears: 'bunny', outfit: { ...ONESIE, tail: 'pom' }, colors: { top: 0xf6f1ea, bottom: 0xf6f1ea, accent: 0xf7b6c8, accent2: 0xe2dbd0 } },
  // Rudolph: dark brown hooves for shoes (Yozi 2026-12-06).
  'onesie-rudolph': { ears: 'antlers', outfit: { ...ONESIE, belly: 'accent', tail: 'pom', hoof: true }, colors: { top: 0x9a6a44, bottom: 0x9a6a44, accent: 0xefdcbc, accent2: 0x7a5234, shoes: 0x6a4a34, sole: 0x1e130c } },
  // Snowman (Yozi 2026-12-17): snow white with three coal buttons down the
  // front, a knit scarf round the neck (accent) and a little black top hat
  // on the hood (core/xmas-wear.js makeHoodTopHat), its band in the scarf's colour.
  'onesie-snowman-red': { ears: 'tophat', outfit: SNOWMAN, colors: { ...SNOW, accent: 0xd7262e, accent2: 0xa81c24 } },
  'onesie-snowman-green': { ears: 'tophat', outfit: SNOWMAN, colors: { ...SNOW, accent: 0x2f7d4f, accent2: 0x225f3b } },
  'onesie-dino': { ears: 'dino', outfit: { ...ONESIE, belly: 'accent', tail: 'dino', spikes: 'accent' }, colors: { top: 0x7cc36a, bottom: 0x7cc36a, accent: 0xf2d36b, accent2: 0x5f9e50 } },
};
// Fruit pajamas (과일 파자마, Kkuljam Pajamas, Yozi 2026-12-10): a long-sleeved
// button-up top and wide trousers, all over in a fruit print (data/skirts.js
// PAJAMA_PRINTS), with piping (accent) at the collar, the front, the cuffs,
// the hem and the ankles; buttons in stitch. The watermelon's top is the
// flesh and its trousers the rind.
const PAJAMA = { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', collar: 'accent', points: 'accent', placket: 'accent', buttons: { role: 'stitch', n: 4, x: 0.04, top: 1.0, gap: 0.11, size: 0.028 }, legCuff: 'accent', cut: 'wide', bulk: 0.015 };
const PAJAMAS = {
  'pajama-strawberry': { emoji: '🍓', outfit: { ...PAJAMA, print: 'pj-strawberry', printLegs: 'pj-strawberry' }, colors: { top: 0xfbd3dc, bottom: 0xfbd3dc, accent: 0xe8364a, stitch: 0xffffff } },
  'pajama-watermelon': { emoji: '🍉', outfit: { ...PAJAMA, print: 'pj-melon', printLegs: 'pj-rind' }, colors: { top: 0xef5b66, bottom: 0x5cb85c, accent: 0x3f9a4a, stitch: 0x2a1a1a } },
  'pajama-banana': { emoji: '🍌', outfit: { ...PAJAMA, print: 'pj-banana', printLegs: 'pj-banana' }, colors: { top: 0xfff4c2, bottom: 0xfff4c2, accent: 0x8a5a32, stitch: 0xffffff } },
  'pajama-apple': { emoji: '🍎', outfit: { ...PAJAMA, print: 'pj-apple', printLegs: 'pj-apple' }, colors: { top: 0xd8f0e2, bottom: 0xd8f0e2, accent: 0xd7262e, stitch: 0xffffff } },
};
// Christmas (Pop-up B, limited-time): a Santa suit (fluffy red jacket
// with white fur at the hem, cuffs, collar and down the front, a black belt
// with a gold buckle, red trousers, black boots); a Santa dress (a red mini
// dress with a white fur hem, its own skirt); and a Rudolph onesie (brown,
// antlers on the hood, a cream tummy).
const XMAS_CLOTHES = {
  'santa-suit': { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'accent', rib: 'accent', placket: 'accent', belt: 'accent2', buckle: 'stitch', bulk: 0.035, cut: 'wide' }, colors: { top: 0xd7262e, bottom: 0xd7262e, accent: 0xfbfaf6, accent2: 0x1d1d22, stitch: 0xe2b33c, shoes: 0x1d1d22, sole: 0x111114 } },
};
const XMAS_DRESSES = {
  'dress-santa': { def: { outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent', belt: 'accent2', buckle: 'stitch', buttons: { role: 'accent', n: 4, x: 0, top: 1.06, gap: 0.1, size: 0.045 }, bulk: 0.015 } }, colors: { top: 0xd7262e, accent: 0xfbfaf6, accent2: 0x1d1d22, stitch: 0xe2b33c, shoes: 0x1d1d22, sole: 0x111114 } },
};
// The tea house's clothes (「웃음이 남은 자리」, game/escape-cheshire-ui.js): a
// jade jeogori over a deep teal chima, with a white work apron (haengju
// chima) tied behind. Worn for the game only, never sold.
const GAME_DRESSES = {
  'dress-teahouse': { def: { outfit: { hem: 0.86, sleeve: 0.84, cuff: 'accent', collar: 'accent2', goreum: 'accent', ties: 'accent2', bulk: 0.006 } }, colors: { top: 0x9fdccb, accent: 0xc8473f, accent2: 0xffffff, shoes: 0xf3ecdc, sole: 0xb8433c } },
};
// A windbreaker with the hood up (on the hooded model).
const WINDBREAKER = { outfit: { hem: 0.56, sleeve: 0.84, cuff: 'accent', collar: 'top', zip: 'accent', bulk: 0.02 }, colors: { top: 0xffc93c, accent: 0x2c3a6e }, rules: [['Head', '1,1', 'top']] };

// Swimwear (the changing rooms at Olympic Park Pool, core/pool-hall.js):
// a sleeveless one-piece, or a short-sleeved rash guard over swim shorts,
// barefoot, with a swim cap (cap: its colour; hood: the cap hides the hair).
// Only worn inside the pool hall, like trying clothes on.
const SWIM_ONE = { outfit: { hem: 0.6, sleeve: 0, shorts: 0.5, barefoot: true } };
const TOWEL = { outfit: { hem: 0.6, coat: 0.32, stripes: { step: 0.3, width: 0.05, role: 'accent' }, wrap: 1.02, sleeve: 0, shorts: 0.5, barefoot: true, bulk: 0.012 } }; // Rovaniemi's sauna (Yozi 12-24: no pool suit there)
const SWIM_GUARD = { outfit: { hem: 0.6, sleeve: 0.42, cuff: 'accent', shorts: 0.36, barefoot: true } };

// Hanbok (rented at the hanbok shop, data/hanbok.js). A short jeogori over a
// high chima (look.skirt), with a white collar (dongjeong), coloured cuffs
// (kkeutdong) and a ribbon (goreum); a longer jeogori over baji trousers;
// and a long durumagi overcoat. "bottom" is the baji's own colour.
const IVORY = 0xfbf6ea;
const JEOGORI = { outfit: { hem: 0.86, sleeve: 0.84, cuff: 'accent', collar: 'accent2', goreum: 'accent', bulk: 0.006 }, colors: { accent2: IVORY } };
const BAJI = { outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent2', goreum: 'accent', bulk: 0.014 }, colors: { accent2: IVORY } };
const DURUMAGI = { outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', collar: 'accent2', goreum: 'accent', bulk: 0.02 }, colors: { accent2: IVORY } };

// Drafts (2026-12-27).
const SUKAJAN = { hem: 0.56, sleeve: 0.84, arms: 'accent2', cuff: 'accent', rib: 'accent', collar: 'accent', zip: 'stitch', wrapPrint: true, bulk: 0.02 };
const LINER = { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', collar: 'accent', placket: 'accent', buttons: { role: 'accent2', n: 4, x: 0, top: 1.02, gap: 0.12, size: 0.026 }, slant: 'accent', bulk: 0.026 };
const BOMBER = { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', collar: 'accent', zip: 'accent2', slant: 'accent3', points: 'accent2', armPocket: 'accent2', bulk: 0.038 };
const NORDIC = { hem: 0.56, sleeve: 0.84, cuff: 'accent', rib: 'accent', turtle: 'accent', wrapPrint: true, bulk: 0.018 };
const SHACKET = { hem: 0.54, sleeve: 0.84, cuff: 'top', collar: 'accent', points: 'accent', flaps: 'accent', buttons: { role: 'accent2', n: 4, x: 0, top: 0.98, gap: 0.12, size: 0.03 }, bulk: 0.024 };
const SHELL = { hem: 0.54, sleeve: 0.84, arms: 'accent', yoke: 'accent', cuff: 'accent2', collar: 'accent', zip: 'accent2', hood: 'accent', slant: 'accent2', chestZip: 'accent2', bulk: 0.022 };
const RACCOON = { hem: 0.5, sleeve: 0.84, cuff: 'accent', quilt: true, zip: 'accent', collar: 'top', slant: 'accent', furTrim: ['#b39a80', '#fff6e8', '#cbb092'], bulk: 0.045 };
const RACCOON_COLORS = { top: 0xffffff, accent: 0xc9c4ba, stitch: 0xe6e2da };
const DRAFTS = {
  'raccoon-white': { outfit: { ...RACCOON, hood: 'top' }, colors: RACCOON_COLORS },
  'raccoon-white-up': { up: true, outfit: { ...RACCOON }, colors: RACCOON_COLORS, rules: [['Head', '1,1', 'top']] },
  'sukajan-black': { outfit: { ...SUKAJAN, print: 'sukajan-black' }, colors: { top: 0x2b2b34, accent: 0x2b2b34, accent2: 0xf3e6c8, stitch: 0xd8b24a } },
  'sukajan-green': { outfit: { ...SUKAJAN, print: 'sukajan-green' }, colors: { top: 0x2f7a5c, accent: 0x2f7a5c, accent2: 0xf3e6c8, stitch: 0xd8b24a } },
  'liner-olive': { outfit: { ...LINER, print: 'quilt-olive' }, colors: { top: 0x8a9358, accent: 0x5f673c, accent2: 0xe9dfc4 } },
  'liner-black': { outfit: { ...LINER, print: 'quilt-black' }, colors: { top: 0x4a4a54, accent: 0x26262b, accent2: 0xe9dfc4 } },
  'bomber-sage': { outfit: BOMBER, colors: { top: 0x9aa886, accent: 0x76836a, accent2: 0xf08a3c } },
  'bomber-black': { outfit: BOMBER, colors: { top: 0x565660, accent: 0x34343b, accent2: 0xf08a3c } },
  'nordic-red': { outfit: { ...NORDIC, print: 'nordic-red' }, colors: { top: 0xc8322f, accent: 0xc8322f } },
  'nordic-navy': { outfit: { ...NORDIC, print: 'nordic-navy' }, colors: { top: 0x3a4f8c, accent: 0x3a4f8c } },
  'shacket-red': { outfit: { ...SHACKET, print: 'check-red' }, colors: { top: 0xd8392f, accent: 0x3a3338, accent2: 0xe9dfc4 } },
  'shacket-camel': { outfit: { ...SHACKET, print: 'check-camel' }, colors: { top: 0xe0b67c, accent: 0x7a5640, accent2: 0xf3e6c8 } },
  'shell-blue': { outfit: SHELL, colors: { top: 0xe9e6de, accent: 0x3f78c8, accent2: 0x2b2b31 } },
  'shell-orange': { outfit: SHELL, colors: { top: 0x5a5e68, accent: 0xf07a34, accent2: 0x2b2b31 } },
};

// Colour variants of a garment: { id: colours } -> model defs on one GLB.
const variants = (glb, emoji, base, list, extra = {}) => Object.fromEntries(Object.entries(list).map(([id, colors]) => [id,
  { url: `models/kaykit2/${glb}.glb`, emoji, wear: wear({ ...base, colors: { ...base.colors, ...colors } }), ...extra }]));

export default {
  id: 'kaykit2',
  models: {
    // Everyone wears everyday clothes: the adventurer outfits repainted part
    // by part (core/model-pack.js, applyWear). "top" takes the T-shirt
    // colour picked at the start (look.shirt), "bottom" the trousers colour.
    // basic: a T-shirt, jeans and sneakers on the rogue.
    basic: { url: 'models/kaykit2/rogue.glb', emoji: '👕', wear: wear(TEE) },
    // The rest are sold at the clothes shop (the old costume ids are kept so
    // bought items and saved looks still work).
    rogue: { url: 'models/kaykit2/rogue.glb', emoji: '🧥', wear: wear(JACKET) },
    hooded: { url: 'models/kaykit2/rogue_hooded.glb', emoji: '🧢', wear: wear(HOODIE), hood: true },
    // The padded coats, the tank top and the shirt are all on the basic
    // model too: every other head is someone else's face (the knight's is
    // blond with a big nose, the mage's has long black hair and thick brows,
    // the barbarian and ranger have a beard and a moustache), which players
    // saw as their face changing when they put the clothes on.
    mage: { url: 'models/kaykit2/rogue.glb', emoji: '🧥', wear: wear(LONG_PADDING) },
    knight: { url: 'models/kaykit2/rogue.glb', emoji: '🧥', wear: wear(PUFFER) },
    barbarian: { url: 'models/kaykit2/rogue.glb', emoji: '🎽', wear: wear(TANK) },
    ranger: { url: 'models/kaykit2/rogue.glb', emoji: '👔', wear: wear(SHIRT) },
    // The gym trainer (an NPC) keeps the bearded head.
    trainer: { url: 'models/kaykit2/barbarian.glb', emoji: '🎽', wear: wear(TANK) },
    // The museum guide (an NPC): a suit over a white shirt.
    suit: { url: 'models/kaykit2/rogue.glb', emoji: '👔', wear: wear(SUIT) },
    // The same clothes in other colours, sold at the other clothes shops.
    ...variants('rogue', '🧥', JACKET, {
      'jacket-black': { top: 0x2b2b31 }, 'jacket-indigo': { top: 0x34477a }, 'jacket-cocoa': { top: 0x8a5a3c }, 'jacket-olive': { top: 0x6b7a45 },
    }),
    ...variants('rogue_hooded', '🧢', HOODIE, {
      'hoodie-black': { top: 0x2b2b31, accent: 0x3a3a42 }, 'hoodie-wine': { top: 0x8a2f45, accent: 0x74263a }, 'hoodie-orange': { top: 0xff7a00, accent: 0xd96800 },
    }, { hood: true }),
    ...variants('rogue', '👔', SHIRT, {
      'shirt-white': { top: 0xf4f1ea, accent: 0xd9d4ca }, 'shirt-denim': { top: 0x8fb0d6 }, 'shirt-olive': { top: 0x7a8a55 },
    }),
    ...variants('rogue', '🧥', PUFFER, {
      'puffer-black': { top: 0x2b2b31, accent: 0x55565e, stitch: 0x111114 }, 'puffer-mustard': { top: 0xd9a43a, accent: 0x8d6a2a, stitch: 0xa8822e },
    }),
    ...variants('rogue', '🧥', LONG_PADDING, {
      'padding-white': { top: 0xeeeae2, accent: 0xa9a59c, stitch: 0xc4beb2 },
    }),
    // Men's clothes (Dongdaemun Fashion Town).
    ...variants('rogue', '🤵', SUIT, {
      'suit-charcoal': { top: 0x767a84 }, 'suit-navy': { top: 0x44589a },
    }),
    ...variants('rogue', '🧥', OVERCOAT, {
      'coat-camel': { top: 0xdcbc8e, accent: 0x2b2b31 }, 'coat-charcoal': { top: 0x7a7c84, accent: 0xe9e4d8 },
    }),
    ...variants('rogue', '🧥', TRENCH, {
      'trench-beige': { top: 0xe4d0ae, accent2: 0xcfb894, stitch: 0x5a4632 },
      'trench-brown': { top: 0x9c7c60, accent2: 0x86684e, stitch: 0x2e2118 },
      'trench-navy': { top: 0x4c5c8c, accent2: 0x404e78, stitch: 0x15192a },
    }),
    ...variants('rogue', '🧥', MUSTANG_CROP, mustangs('crop')),
    ...variants('rogue', '🧥', MUSTANG_LONG, mustangs('long')),
    // the bobbly boa texture (data/skirts.js boa-*) printed on the cloth
    ...variants('rogue', '🐑', { outfit: { ...BOA_FLEECE.outfit, print: 'boa-ivory' } }, { 'fleece-ivory': { top: 0xf1ebdd, accent: 0x6b4a32 } }),
    ...variants('rogue', '🐑', { outfit: { ...BOA_FLEECE.outfit, print: 'boa-mocha' } }, { 'fleece-mocha': { top: 0xc29f80, accent: 0xf1ebdd } }),
    ...variants('rogue', '🧥', RIDER, {
      'rider-black': { top: 0x34343a, accent3: 0x232328 },
      'rider-wine': { top: 0x93394a, accent3: 0x6e2634 },
    }),
    ...variants('rogue', '🧥', VARSITY, {
      'varsity-navy': { top: 0x44589a, accent: 0xf3ecdc, accent2: 0xf3ecdc },
      'varsity-black': { top: 0x22222a, accent: 0xf4f1ea, accent2: 0xf4f1ea },
      'varsity-green': { top: 0x3f7a52, accent: 0xf3ecdc, accent2: 0xc9b38a },
    }),
    ...variants('rogue', '🧶', KNIT, {
      'knit-grey': { top: 0x9a9ca3, accent: 0x84868d }, 'knit-navy': { top: 0x51639a, accent: 0x44558a }, 'knit-cream': { top: 0xeee6d3, accent: 0xddd3bd },
    }),
    ...Object.fromEntries(Object.entries(DRAFTS).map(([id, def]) => [id, { url: `models/kaykit2/rogue${def.up ? '_hooded' : ''}.glb`, emoji: '🧥', wear: wear(def), ...(def.up ? { hood: true } : {}) }])),
    ...Object.fromEntries(Object.entries(TOPS).map(([id, def]) => [id, { url: 'models/kaykit2/rogue.glb', emoji: '👕', wear: wear(def) }])),
    ...Object.fromEntries(Object.entries(XMAS_CLOTHES).map(([id, def]) => [id, { url: 'models/kaykit2/rogue.glb', emoji: '🎅', wear: wear(def) }])),
    ...Object.fromEntries(Object.entries(PAJAMAS).map(([id, def]) => [id, { url: 'models/kaykit2/rogue.glb', emoji: def.emoji, wear: wear(def) }])),
    ...Object.fromEntries(Object.entries({ ...DRESSES, ...XMAS_DRESSES, ...GAME_DRESSES }).map(([id, { def, colors }]) => [id,
      { url: 'models/kaykit2/rogue.glb', emoji: '👗', skirt: id, wear: wear({ ...def, colors }) }])),
    ...Object.fromEntries(Object.entries(ONESIES).map(([id, { ears, outfit, colors }]) => [id,
      { url: 'models/kaykit2/rogue_hooded.glb', emoji: '🧸', ears, hood: true, wear: wear({ outfit, colors, rules: [['Head', '1,1', 'top']] }) }])),
    'windbreaker-yellow': { url: 'models/kaykit2/rogue_hooded.glb', emoji: '🧥', wear: wear(WINDBREAKER), hood: true },
    // Hanbok: all on the basic model, so the face stays the same.
    ...variants('rogue', '🪭', JEOGORI, {
      'hanbok-yellow': { top: 0xffd36e, accent: 0xc8323f },
      'hanbok-pink': { top: 0xffc2d2, accent: 0x2f3c66 },
      'hanbok-mint': { top: 0x9edccf, accent: 0xe0607e },
      // a court lady (궁녀) in the Gyeongbokgung procession
      'hanbok-gungnyeo': { top: 0x5f9e6e, accent: 0x7a2e3a },
      // the queen (왕비): a light green jeogori over a red chima
      'hanbok-queen': { top: 0xb4e07a, accent: 0xc8323f },
    }),
    ...variants('rogue', '🪭', BAJI, {
      'hanbok-baji': { top: 0x9cc3e6, accent: 0x2f3c66, bottom: 0xd8d2c2 },
      // more men's sets
      'hanbok-baji-navy': { top: 0x2f3c66, accent: 0xc8a24a, bottom: 0xd8d2c2 },
      'hanbok-baji-jade': { top: 0x5fae8f, accent: 0x2f3c66, bottom: 0xe8e0cc },
      'hanbok-baji-ivory': { top: 0xf3ecdc, accent: 0x8a5a34, bottom: 0x6b6f7a },
      // all in white: the Bukcheong lion dance musicians (core/bukcheong.js)
      'hanbok-baji-white': { top: 0xf7f4ec, accent: 0xe2dccd, bottom: 0xf3efe5 },
      // the pungmul troupe (core/pungmul.js): white clothes, a blue collar and ties
      'hanbok-pungmul': { top: 0xfbf8f0, accent: 0x2f5fb0, bottom: 0xfbf8f0 },
    }),
    ...variants('rogue', '🪭', DURUMAGI, {
      'hanbok-durumagi': { top: 0xb9a6f0, accent: 0x6b4fb8, bottom: 0xefe6d2 },
      'hanbok-durumagi-navy': { top: 0x34477a, accent: 0x1f2a4a, bottom: 0xefe6d2 },
      'hanbok-durumagi-gray': { top: 0x8f939a, accent: 0x4a4e57, bottom: 0xd8d2c2 },
      'hanbok-durumagi-white': { top: 0xf3eee2, accent: 0x9a8f7a, bottom: 0xefe6d2 },
      // the Gyeongbokgung procession: the king's red robe (곤룡포) and the
      // eunuch's dark green robe (단령)
      'hanbok-gonryongpo': { top: 0xc23a33, accent: 0xd9a43a, bottom: 0xc23a33 },
      'hanbok-dallyeong': { top: 0x2f5a4a, accent: 0x1d1b22, bottom: 0x2f5a4a },
      // the bearers of the red parasol and the ceremonial fan (홍포)
      'hanbok-hongpo': { top: 0xb8322c, accent: 0x1d1b22, bottom: 0xb8322c },
    }),
    // Sky view costumes (operators only, game/sky-flight.js): Seoulman's
    // green suit with blue trousers and red cuffs, collar and boots; the
    // flight suit's armoured under-layer with light-bar trims.
    'sky-seoulman': { url: 'models/kaykit2/rogue.glb', emoji: '🦸', wear: wear({ outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent', bulk: 0.004 }, colors: { top: 0x1f9e5a, bottom: 0x2f5fd6, accent: 0xe0302f, shoes: 0xe0302f, sole: 0xb8262a } }) },
    'sky-armor': { url: 'models/kaykit2/rogue.glb', emoji: '🤖', wear: wear({ outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent', placket: 'accent', bulk: 0.03 }, colors: { top: 0x3a4658, bottom: 0x2e3746, accent: 0x5ff5d8, shoes: 0x262e3b, sole: 0x1b2029, stitch: 0x5ff5d8 } }) },
    // The Monkey King (손오공): a red jacket over golden-yellow trousers.
    'sky-wukong': { url: 'models/kaykit2/rogue.glb', emoji: '🐒', wear: wear({ outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent', bulk: 0.004 }, colors: { top: 0xc8352a, bottom: 0xe8b13a, accent: 0xf2c94c, shoes: 0x3a2a1e, sole: 0x24180f } }) },
    // The aquarium's diver keeper (core/aquarium.js): a full black wetsuit
    // with a hood and bright blue trims.
    'wetsuit': { url: 'models/kaykit2/rogue.glb', emoji: '🤿', wear: wear({ outfit: { hem: 0.6, sleeve: 0.84, cuff: 'accent', collar: 'accent', placket: 'accent', bulk: 0.01 }, colors: { top: 0x1d2329, bottom: 0x1d2329, accent: 0x35c2f0, shoes: 0x1d2329, sole: 0x111418, stitch: 0x35c2f0 } }), hood: true, cap: true },
    // The Moon of Seoul's crew (game/escape-jewel-ui.js): black tights from
    // neck to toe, worn for the game only.
    'tights-black': { url: 'models/kaykit2/rogue.glb', emoji: '🥷', wear: wear({ outfit: { hem: 0.6, sleeve: 0.84, cuff: 'top', collar: 'top', bulk: 0.004 }, colors: { top: 0x1c1c21, bottom: 0x1c1c21, accent: 0x1c1c21, shoes: 0x1c1c21, sole: 0x101013 } }) },
    // The cosmetic clinic's operating team (game/beauty.js): the surgeon in a
    // white doctor's coat open over green scrubs, the nurses in blue scrubs,
    // (their surgical caps and masks are props, game/beauty.js).
    'doctor-coat': { url: 'models/kaykit2/rogue.glb', emoji: '🩺', wear: wear({ outfit: { hem: 0.6, coat: 0.2, sleeve: 0.84, cuff: 'top', panel: 'accent', collar: 'top', bulk: 0.014 }, colors: { top: 0xf7f7f4, accent: 0x3f8f7a, bottom: 0x3f8f7a, shoes: 0xf4f1ea } }), hood: true },
    'scrubs-blue': { url: 'models/kaykit2/rogue.glb', emoji: '🩺', wear: wear({ outfit: { hem: 0.6, sleeve: 0.42, cuff: 'top', collar: 'accent', pocket: 'accent' }, colors: { top: 0x7fb0d8, accent: 0x6a9cc6, bottom: 0x7fb0d8, shoes: 0xf4f1ea } }), hood: true },
    // Swimwear (Olympic Park Pool).
    ...variants('rogue', '🩱', SWIM_ONE, {
      'swim-navy': { top: 0x24407a, bottom: 0x24407a },
      'swim-coral': { top: 0xff7a6b, bottom: 0xff7a6b },
    }, { hood: true, cap: true }),
    ...variants('rogue', '🧖', TOWEL, {
      'swim-towel': { top: 0xd6262f, accent: 0xffffff, bottom: 0xd6262f },
      'swim-towel-blue': { top: 0x1f5fc4, accent: 0xffffff, bottom: 0x1f5fc4 },
      'swim-towel-white': { top: 0xffffff, accent: 0x1f5fc4, bottom: 0xffffff },
    }),
    ...variants('rogue', '🩳', SWIM_GUARD, {
      'swim-mint': { top: 0x7cd3c7, accent: 0x1f4e8c, bottom: 0x1f4e8c },
      'swim-yellow': { top: 0xffd93d, accent: 0x1d1b22, bottom: 0x1d1b22 },
      'swim-red': { top: 0xe5383b, accent: 0xffffff, bottom: 0xe5383b }, // the lifeguard's
    }, { hood: true, cap: true }),
  },
  // Every model shares one rig ("Rig_Medium"); the clips are in these files.
  // The first ones are needed right away, the rest load in the background.
  animFiles: [
    { url: 'models/kaykit2/anims-general.glb', eager: true },
    { url: 'models/kaykit2/anims-movementbasic.glb', eager: true },
    { url: 'models/kaykit2/anims-simulation.glb', eager: true },
    { url: 'models/kaykit2/anims-tools.glb' },
    { url: 'models/kaykit2/anims-combatmelee.glb' },
  ],
  scale: 0.57, // model is ~2.2 units tall; our characters are ~1.25 m
  // Offset on a chair (metres, after scale): every seat's top is 0.38 m above
  // the character's feet; up so the thighs rest on top of it, not in it.
  sit: { y: 0.12, z: 0.24 },
  // The sitting pose's underside: [metres in front of the feet's spot, its
  // lowest point there above the feet], measured with the offset above
  // (__mk.bodyProfile(0.13), legs only). game/seat-fit.js rests this on the seat's real top.
  sitUnder: [[0, 0.33], [0.16, 0.29], [0.22, 0.31], [0.28, 0.35]],
  sitKnee: 0.14, // just behind the shins: a seat's front edge goes here, so they hang over it
  // Added to the chair clip, which leaves the legs hanging straight: thighs
  // forward along the seat, knees bent so the shins go down.
  sitPose: { upperlegl: [-1.45, 0, 0], upperlegr: [-1.45, 0, 0], lowerlegl: [1.3, 0, 0], lowerlegr: [1.3, 0, 0] },
  ride: { y: 0.24, z: 0.16 }, // offset on a bike
  // Lying flat on the back (the model is turned about its feet): up by half
  // the body's depth, and forward so the middle of the body is on the spot.
  lie: { y: 0.7, z: 0.6 }, // on a clinic bed (top at 0.55 m)
  lieMat: { y: 0.16, z: 0.6 }, // on a picnic mat on the grass
  // On a bike the sitting clip is bent a little more: lean forward, head down,
  // arms reaching for the handlebar (radians added to the clip, per bone).
  ridePose: { spine: [0.35, 0, 0], head: [0.15, 0, 0], upperarml: [-1.25, 0, 0], upperarmr: [-1.25, 0, 0], lowerarml: [-0.25, 0, 0], lowerarmr: [-0.25, 0, 0] },
  // Driving a car: sit upright, only the arms reach forward to the wheel.
  carPose: { upperarml: [-1.15, 0, 0], upperarmr: [-1.15, 0, 0], lowerarml: [-0.35, 0, 0], lowerarmr: [-0.35, 0, 0] },
  hide: /Cape|Hat|Helmet|Visor|Quiver/i, // any leftover non-body meshes
  bones: { head: 'head', chest: 'chest' },
  // Cells of the 8×4 colour atlas (column, row from the top) that the hair
  // salon and the clinic repaint: hair (and beards), skin, and eyes.
  atlas: { cols: 8, rows: 4, hair: [1, 0], skin: [0, 0], eyes: [2, 0] },
  // Our action names -> clip names in the pack.
  anims: {
    idle: 'Idle_A', walk: 'Walking_A', run: 'Running_A', sit: 'Sit_Chair_Idle', ride: 'Sit_Chair_Idle',
    wave: 'Waving', cheer: 'Cheering', laugh: 'Jump_Full_Short', clap: 'Use_Item', bow: 'PickUp',
    angry: 'Melee_Unarmed_Attack_Punch_A', shrug: 'Interact', cry: 'Sit_Floor_Idle',
    // Activities: held as a pose while doing them (gym, fishing, sauna).
    pushup: 'Push_Ups', situp: 'Sit_Ups', fish: 'Fishing_Idle', cast: 'Fishing_Cast', reel: 'Fishing_Reeling', catch: 'Fishing_Catch', lie: 'Lie_Idle', floor: 'Sit_Floor_Idle',
  },
};
