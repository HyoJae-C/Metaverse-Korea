// 「웃음이 남은 자리」, chapters 3 and 4: the Queen's own yard and the court,
// then the tea house again and its last window. From Carroll's book (croquet,
// the cat with no body to behead, the Mock Turtle's dance, the tarts, Rule
// Forty-two, a pack of cards), told in a Korean way (Yozi 2026-12-19):
// jangchigi with a crane for a stick, a gatekeeper, the turtle of 별주부전 and
// a haetae, yakgwa, cards of tujeon. Pure rules; the moves are in
// escape-cheshire-rules.js, whose steps these count on from:
//
//    6 the hedgehog: struck, it rolls till something stops it. Out by the gate
//    7 the cat's shadow: the gatekeeper will not go for a head with no body.
//      Three things before a lamp make the shadow of one
//    8 the turtle's dance: danced face to face, so it is done as in a mirror
//    9 the yakgwa: nobody stole them. They rolled under the cloth, where only
//      a small body can go
//   10 forty-two: who stands over forty-two lengths must leave the court, and
//      the King measures with whatever he is handed
//   11 the stair of cards: as high as their strokes, and no step over two
//   12 the clock: the rabbit's watch runs as in a mirror
//   13 the drawers: where the cat left its smile, in the order it did
//   14 the last window: it slides shut, and wants something sound under it
//   15 the empty chair: nobody sits where there is no cup

// --- 6: the hedgehog on a board of 7 by 6, north (y 0) the way out -------------------------
export const BOARD = { w: 7, h: 6, gate: 3, start: [3, 4], stones: [[1, 5], [3, 1], [4, 0], [1, 3], [6, 3], [2, 4], [6, 2], [0, 0]] };
export const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const stone = (x, y) => BOARD.stones.some(([a, b]) => a === x && b === y);
// Where it stops: [x, y], or null when it is out by the gate.
export function roll([x, y], dir) {
  const [dx, dy] = DIRS[dir];
  for (;;) {
    const a = x + dx, b = y + dy;
    if (b < 0 && a === BOARD.gate) return null;
    if (a < 0 || b < 0 || a >= BOARD.w || b >= BOARD.h || stone(a, b)) return [x, y];
    x = a; y = b;
  }
}

// --- 7: three places before the lamp ---------------------------------------------------------
export const SPOTS = ['body', 'legs', 'tail'];
export const SHADES = { body: 'jar', legs: 'table', tail: 'cane' };
export const THINGS = ['jar', 'table', 'cane', 'basket', 'fan'];
export const noShade = () => ({ body: null, legs: null, tail: null });
export function setShade(s, spot, thing) { // (a thing is in one place at a time; null takes it away)
  const next = { ...s };
  for (const k of SPOTS) if (thing && next[k] === thing) next[k] = null;
  next[spot] = thing;
  return next;
}
export const isCat = (s) => SPOTS.every((k) => s[k] === SHADES[k]);

// --- 8: five steps, each to one of four stones -------------------------------------------------
export const STEPS = 5;
const SIDES = ['n', 'e', 's', 'w'];
// The turtle's own steps, never the same twice running. The first is to me or
// from me: sides alone would not show that it is a mirror.
export function drawDance(rnd = Math.random) {
  const out = [];
  for (let i = 0; i < STEPS; i++) { const left = i ? SIDES.filter((d) => d !== out[i - 1]) : ['n', 's']; out.push(left[Math.min(left.length - 1, Math.floor(rnd() * left.length))]); }
  return out;
}
// It faces me from the north: to one side is the same side for us both, but
// when it comes to me (south) I go to it (north).
export const mirror = (d) => ({ n: 's', s: 'n', e: 'e', w: 'w' })[d];

// --- 9: who took them ----------------------------------------------------------------------------
export const FALLEN = 4;
export const ACCUSED = ['jack', 'hatter', 'hare', 'nobody'];
export const FUSS_MS = 30000; // a wrong word in court

// --- 10: how many of each thing I am tall -----------------------------------------------------------
export const RULERS = { broom: 1, chopstick: 5, spoon: 6, thimble: 38, bean: 126 };
export const RULE = 42;

// --- 11: the stair ------------------------------------------------------------------------------------
export const CARDS = [1, 3, 4, 5, 6, 8, 9];
export const SLOTS = 5;
export const LEDGE = 10;
export const REACH = 2; // the highest step I can take
// Which step is too high (0 the first, SLOTS the ledge), or -1 when it can be climbed.
export function tooHigh(cards) {
  const way = [0, ...cards, LEDGE];
  for (let i = 1; i < way.length; i++) if (way[i] - way[i - 1] > REACH) return i - 1;
  return -1;
}
export const validStair = (cards) => Array.isArray(cards) && cards.length === SLOTS && new Set(cards).size === SLOTS && cards.every((c) => CARDS.includes(c));

// --- 12: what the watch seems to say, in steps of five minutes ---------------------------------------------
export const TICKS = 144;
// (never a time that reads the same both ways, nor close to it)
export const drawWatch = (rnd = Math.random) => { const t = 8 + Math.floor(rnd() * 57); return rnd() < 0.5 ? t : TICKS - t; };
export const trueTime = (seen) => (TICKS - seen) % TICKS;

// --- 13: the pictures on the drawers -----------------------------------------------------------------------------
export const DRAWERS = ['peony', 'hole', 'cord', 'gong', 'door', 'shade', 'cup', 'screen'];
export const SMILES = ['door', 'cord', 'screen', 'hole', 'shade'];

// --- 14: what is put under the sash --------------------------------------------------------------------------------
export const UNDER = { cushion: 'soft', cup: 'weak', tin: 'sound' };
