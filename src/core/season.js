// The season the city's trees wear. One switch: change SEASON and every
// leafy tree, wood and bush picks its colour from here (pines and other
// evergreens keep their green whatever the season).
//
// Autumn (Yozi 2026-11-20): most trees yellow (ginkgo) and red (maple),
// some orange, a green one here and there; the big parks (Seoul Forest)
// the most colourful. Only colours change: no new geometry, so it costs
// nothing in download, triangles or draw calls.
//
// Winter (Yozi 2026-12-03): the leaves are gone. The street and park trees
// of core/world.js swap their crowns for bare branches (core/bare-tree.js);
// every other leafy crown in the city (palace yards, hill woods, single old
// trees) keeps its shape and goes the grey-brown of bare twigs, a few with
// dry leaves left on (oaks keep theirs till spring). Pines and the clipped
// evergreen shrubs stay green. No more yellow ginkgos (and no nuts).
import * as THREE from 'three';

export const SEASON = 'winter'; // 'summer' | 'autumn' | 'winter'
export const BARE = SEASON === 'winter'; // leafless: twig colours, bare branches
// Leaves not their summer green (autumn colours or bare twigs): the crowns
// whose material is tinted by instance colours use a muted white base then.
export const TURNED = SEASON === 'autumn' || BARE;

const C = (list) => list.map((c) => new THREE.Color(c));
const YELLOW = C(['#f2c230', '#f5d24a', '#e8ad1c', '#f7dc6a']); // ginkgo
const RED = C(['#d6402a', '#c3302b', '#e2552f', '#b02a2e']); // maple
const ORANGE = C(['#ec8a28', '#dd7424', '#f0a03a']); // zelkova, cherry
const BROWN = C(['#b8803a', '#a8743a']); // oak, late plane trees
// Winter: bare twigs seen as a mass (grey-brown), and the dry brown leaves
// an oak keeps on.
const TWIGS = C(['#8f7d6b', '#83725f', '#998770', '#7b6c5e', '#8a7b70']);
const DRY = C(['#a27a4c', '#96704a']);
const EVERGREEN = C(['#5f8a4f', '#6b9154', '#557f48']); // boxwood, spindle: dull green

// How each kind of planting mixes its colours in autumn (weights, any sum).
// Every round (broadleaf) tree turns; the green left in the city is the
// pointed trees, which are conifers (Yozi 2026-11-20: tell the kinds apart
// by shape). Ginkgos have their own shape and are always yellow (ginkgoColor).
//   street: the round trees on the avenues, zelkova and plane trees.
//   park:   a big wood (Seoul Forest), maples among them: the most red.
//   wood:   a hillside wood seen from afar (Bugaksan, Naksan, Jongmyo).
//   bush:   shrubs stay mostly green, a few going red.
export const MIX = {
  street: { green: 0, yellow: 0.3, orange: 0.34, red: 0.2, brown: 0.16 },
  park: { green: 0, yellow: 0.3, orange: 0.24, red: 0.38, brown: 0.08 },
  wood: { green: 0, yellow: 0.3, orange: 0.28, red: 0.3, brown: 0.12 },
  bush: { green: 0.55, yellow: 0.05, orange: 0.12, red: 0.28, brown: 0 },
};

// The colour of a bare branch (core/bare-tree.js): grey-brown bark.
const BARK = C(['#8d725a', '#836a54', '#957b62', '#7c6551']);
export const barkColor = (h) => BARK[Math.floor((((h % 1) + 1) % 1) * BARK.length) % BARK.length];

// A steady 0-1 number for an index or a spot (the same tree always gets the
// same colour, on every computer).
export function leafHash(a, b = 0) {
  const h = Math.sin(a * 12.9898 + b * 78.233 + 0.5) * 43758.5453;
  return h - Math.floor(h);
}

// The colour for one leafy tree: its summer green, or in autumn a colour
// picked by h (0-1) from the mix. Returns a shared Color: don't change it.
export function leafColor(green, h, mix = MIX.street, season = SEASON) {
  if (season === 'winter') return winterColor(h, mix);
  if (season !== 'autumn') return green;
  const total = mix.green + mix.yellow + mix.orange + mix.red + mix.brown;
  let t = (((h % 1) + 1) % 1) * total;
  for (const [w, list] of [[mix.green, null], [mix.yellow, YELLOW], [mix.orange, ORANGE], [mix.red, RED], [mix.brown, BROWN]]) {
    if (t < w) return list ? list[Math.floor(leafHash(h * 1000) * list.length) % list.length] : green;
    t -= w;
  }
  return green;
}

// Winter: twigs, an oak's dry leaves now and then, and the evergreen
// shrubs (as many as the mix keeps green: bushes) a dull green.
function winterColor(h, mix) {
  const u = ((h % 1) + 1) % 1, k = leafHash(h * 1000);
  const pick = (list) => list[Math.floor(k * list.length) % list.length];
  if (mix.green && u < mix.green) return pick(EVERGREEN);
  return u > 0.9 ? pick(DRY) : pick(TWIGS);
}

// The same as a '#rrggbb' string, for models that pick materials by colour.
const greenCache = new Map();
export function leafHex(greenHex, h, mix = MIX.street, season = SEASON) {
  if (season !== 'autumn' && season !== 'winter') return greenHex;
  if (!greenCache.has(greenHex)) greenCache.set(greenHex, new THREE.Color(greenHex));
  return '#' + leafColor(greenCache.get(greenHex), h, mix, season).getHexString();
}

// A ginkgo (은행나무): bright yellow in autumn, bare in winter, its green
// otherwise.
export function ginkgoColor(green, h, season = SEASON) {
  if (season === 'winter') return winterColor(h, MIX.street);
  return season === 'autumn' ? YELLOW[Math.floor(leafHash(h * 1000) * YELLOW.length) % YELLOW.length] : green;
}
