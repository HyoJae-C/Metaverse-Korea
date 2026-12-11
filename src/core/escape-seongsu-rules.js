// The Seongsu escape room (성수 방탈출): "the night before the pop-up".
// BORI, a made-up character brand (a puppy), opens its first pop-up at
// 10:00 tomorrow; the manager hid the limited golden BORI and went home.
// You are the part-timer called in to finish the shop by morning. Easy
// (fire 2), 20 minutes, made to be finished alone (Yozi 2026-12-11); with
// two or more some things are done together (TOGETHER). No words to read:
// colours, numbers and pictures. Three rooms: A the shop, B the packing
// room, C the stock room. Nine steps (bit k of a game's `done`):
//   0 the shelf: four plushies in the planogram's colour order → the register key
//   1 the receipt's three products: each price tag's circled digit → door B (3 digits)
//   2 packing: each product into the box with its pattern → the label's red digit
//   3 the photo booth: the flash shows a green digit
//   4 the gacha: three coins found, the handle turned → the capsule's blue digit
//   5 the stock room door: red, green, blue (3 digits)
//   6 the stock box whose three stickers all match the note → golden BORI + the wiring card
//   7 the neon: each letter's plug into its colour, then the lever (two together)
//   8 BORI into the glass case, then the shutter (everyone on the footprints)
// 1 to 6 open in that order, 2 to 4 in any order. The server makes the
// answers and judges (supabase/121_escape_seongsu.sql, the same rules);
// this file is the offline game and the tests' copy.

export const COLORS = ['pink', 'mint', 'yellow', 'sky', 'violet'];
export const COLOR_HEX = { pink: '#ff9ec4', mint: '#7fdcc0', yellow: '#ffd966', sky: '#8cc8ff', violet: '#b9a0ff' };
export const PRODUCTS = ['cap', 'bear', 'mug', 'tote', 'keyring', 'socks', 'case', 'note'];
export const PRODUCT_ICON = { cap: '🧢', bear: '🧸', mug: '☕', tote: '👜', keyring: '🔑', socks: '🧦', case: '📱', note: '📒' };
export const TABLES = { table1: ['cap', 'bear', 'mug', 'tote'], table2: ['keyring', 'socks', 'case', 'note'] };
export const SHAPES = ['circle', 'triangle', 'square', 'star'];
export const SHAPE_ICON = { circle: '●', triangle: '▲', square: '■', star: '★' };
export const COIN_PROPS = ['mannequin', 'fitting1', 'fitting2', 'plant', 'bags', 'lockers', 'aprons'];
export const TAPES = ['red', 'blue', 'green'];
export const TAPE_HEX = { red: '#e8505b', blue: '#4f8de8', green: '#4cbf73' };
export const MARKS = ['heart', 'bone', 'paw'];
export const MARK_ICON = { heart: '♥', bone: '🦴', paw: '🐾' };
export const LETTERS = ['B', 'O', 'R', 'I'];
export const PLUGS = ['red', 'yellow', 'blue', 'white'];
export const PLUG_HEX = { red: '#e8505b', yellow: '#ffd23f', blue: '#4f8de8', white: '#f4f4f4' };
export const TOP_ROW = 4; // boxes 0..3 sit on the top shelf: two hands, or the hand truck
export const MS = { lift: 3000, lever: 3000, leverSolo: 15000, feet: 5000, feetGiveUp: 60000, wrong: 3000, wrongBox: 5000 };

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const digit = (rnd) => Math.floor(rnd() * 10);
const has = (done, k) => ((done >> k) & 1) === 1;
export const NEED = [0, 1, 2, 2, 2, 28, 32, 64, 128];
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// The stock room's twelve boxes: the one, six that miss one sticker, five others.
function stockBoxes(target, rnd) {
  const [t, m, d] = target;
  const near = [];
  for (const tt of TAPES) if (tt !== t) near.push([tt, m, d]);
  for (const mm of MARKS) if (mm !== m) near.push([t, mm, d]);
  for (const dd of [1, 2, 3]) if (dd !== d) near.push([t, m, dd]);
  const same = (a) => a.filter((x, i) => x === target[i]).length;
  const far = [];
  for (const tt of TAPES) for (const mm of MARKS) for (const dd of [1, 2, 3]) if (same([tt, mm, dd]) <= 1) far.push([tt, mm, dd]);
  return shuffle([target, ...near, ...shuffle(far, rnd).slice(0, 5)], rnd);
}

export function makePuzzle(rnd = Math.random) {
  const cols = shuffle(COLORS, rnd);
  const shelf = cols.slice(0, 4);
  // Every product's tag has a price with one digit circled; the receipt shows three products.
  const tags = {};
  for (const p of PRODUCTS) {
    const price = (5 + Math.floor(rnd() * 45)) * 1000; // ₩5,000 to ₩49,000
    const lead = String(price / 1000);
    const at = Math.floor(rnd() * lead.length);
    tags[p] = { price, at, d: Number(lead[at]) };
  }
  const receipt = shuffle(PRODUCTS, rnd).slice(0, 3);
  const pack = shuffle(PRODUCTS, rnd).slice(0, 4);
  const packShapes = shuffle(SHAPES, rnd);
  const red = digit(rnd), green = digit(rnd), blue = digit(rnd);
  const coins = shuffle(COIN_PROPS, rnd).slice(0, 3);
  const target = [TAPES[Math.floor(rnd() * 3)], MARKS[Math.floor(rnd() * 3)], 1 + Math.floor(rnd() * 3)];
  const boxes = stockBoxes(target, rnd);
  const box = boxes.indexOf(target);
  const plugs = shuffle(PLUGS, rnd); // the plug colour for B, O, R, I
  return {
    shelf, decoy: cols[4], tags, receipt, pack, packShapes, red, green, blue, coins, target, boxes, box, plugs,
    ans: [null, receipt.map((x) => tags[x].d).join(''), null, null, null, `${red}${green}${blue}`, null, null, null],
    // (the third hint of a puzzle that is not a lock)
    reveal: [shelf, null, pack.map((x, i) => `${x}:${packShapes[i]}`), 'flash', coins, null, box, plugs.map((c, i) => `${LETTERS[i]}:${c}`), null],
  };
}

// What member `me` of n may see now (away: members whose pieces everyone sees).
export function cluesFor(p, done, me, n, { away = [], extra = {} } = {}) {
  const mine = (i) => i % n === me || away.includes(i % n);
  const deal = (a) => a.map((x, i) => (mine(i) ? x : null));
  const out = { n, shelf: has(done, 0) ? p.shelf : deal(p.shelf), decoy: p.decoy, tags: p.tags };
  if (has(done, 0)) out.register = !!extra.register;
  if (has(done, 0) && extra.register) out.receipt = deal(p.receipt);
  // The coins can be found from the start (Yozi 2026-12-11: a thing looked into
  // early must not turn up empty and then hold what is needed later).
  out.found = (extra.found || []).filter((x) => p.coins.includes(x));
  out.looked = extra.found || [];
  if (has(done, 1)) {
    out.pack = p.pack;
    out.order = has(done, 2) ? p.packShapes : deal(p.packShapes);
  }
  // The three digits: each shown to one member, so a team has to say them out loud.
  if (has(done, 2)) out.red = mine(0) ? p.red : null;
  if (has(done, 3)) out.green = mine(1) ? p.green : null;
  if (has(done, 4)) out.blue = mine(2) ? p.blue : null;
  if (has(done, 5)) {
    out.slip = deal(p.target);
    out.boxes = p.boxes;
    out.truck = !!extra.truck;
    out.lifted = extra.lifted || [];
    out.tried = extra.tried || [];
  }
  if (has(done, 6)) { out.wiring = deal(p.plugs); out.wired = !!extra.wired; out.box = p.box; }
  if (has(done, 7)) out.placed = !!extra.placed;
  return out;
}

const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => String(x) === String(b[i]));
// Presses close together (as escape-rules.js together(), kept here so this
// file needs nothing else; the server's is escape_together).
function together(extra, key, spot, me, n, spots, teamMs, soloMs, now) {
  const a = { ...(extra?.[key] || {}), [spot]: { at: now, by: me } };
  const ms = n <= 1 ? soloMs : teamMs;
  const live = Object.entries(a).filter(([i, v]) => +i >= 0 && +i < spots && v.at >= now - ms);
  const open = live.length === spots && (n <= 1 || new Set(live.map(([, v]) => v.by)).size === Math.min(spots, n));
  return { extra: { ...(extra || {}), [key]: a }, open };
}

// Any move that is not a number lock. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done, me, n, now } = g;
  const ex = g.extra || {};
  const stage = { status: 'stage' };
  const wrong = (ms = MS.wrong) => ({ wrong: true, right: false, lock_ms: ms });
  switch (what) {
    case 'shelf':
      if (!ready(done, 0)) return stage;
      return same(arg.order, p.shelf) ? { right: true, set_done: 1 } : wrong();
    case 'register':
      if (!has(done, 0)) return stage;
      return { extra: { ...ex, register: true } };
    case 'pack':
      if (!ready(done, 2)) return stage;
      return same(arg.shapes, p.packShapes) ? { right: true, set_done: 4 } : wrong();
    case 'photo':
      if (!ready(done, 3)) return stage;
      return { right: true, set_done: 8 };
    case 'find': {
      if (!COIN_PROPS.includes(arg.prop)) return stage;
      const found = ex.found || [];
      const got = p.coins.includes(arg.prop);
      return { extra: found.includes(arg.prop) ? ex : { ...ex, found: [...found, arg.prop] }, got, again: found.includes(arg.prop) };
    }
    case 'gacha':
      if (!ready(done, 4)) return stage;
      if (!p.coins.every((c) => (ex.found || []).includes(c))) return { status: 'stage', coins: (ex.found || []).filter((c) => p.coins.includes(c)).length };
      return { right: true, set_done: 16 };
    case 'truck':
      if (!has(done, 5)) return stage;
      return { extra: { ...ex, truck: true } };
    case 'lift': {
      const i = Number(arg.i), side = Number(arg.side);
      if (!has(done, 5) || !(i >= 0 && i < TOP_ROW) || !(side === 0 || side === 1)) return stage;
      if (n <= 1) return stage; // (alone: the hand truck)
      const tg = together(ex, 'lift' + i, side, me, n, 2, MS.lift, MS.lift, now);
      const lifted = ex.lifted || [];
      return { extra: { ...tg.extra, lifted: tg.open && !lifted.includes(i) ? [...lifted, i] : lifted }, open: tg.open };
    }
    case 'box': {
      const i = Number(arg.i);
      if (!ready(done, 6) || !(i >= 0 && i < 12)) return stage;
      if (i < TOP_ROW && !ex.truck && !(ex.lifted || []).includes(i)) return { status: 'stage', heavy: true };
      if (i === p.box) return { right: true, set_done: 64 };
      const tried = ex.tried || [];
      return { ...wrong(MS.wrongBox), extra: { ...ex, tried: tried.includes(i) ? tried : [...tried, i] } };
    }
    case 'wire':
      if (!ready(done, 7)) return stage;
      return same(arg.plugs, p.plugs) ? { right: true, extra: { ...ex, wired: true } } : wrong();
    case 'lever': {
      const i = Number(arg.i);
      if (!ready(done, 7) || !ex.wired || !(i === 0 || i === 1)) return stage;
      if (n <= 1) return { open: true, set_done: 128 };
      const tg = together(ex, 'lever', i, me, n, 2, MS.lever, MS.leverSolo, now);
      return { extra: tg.extra, open: tg.open, set_done: tg.open ? 128 : 0 };
    }
    case 'place':
      if (!has(done, 6)) return stage;
      return { extra: { ...ex, placed: true } };
    case 'feet': {
      if (!ready(done, 8) || !ex.placed || n <= 1) return stage;
      const tg = together(ex, 'feet', me, me, n, n, MS.feet, MS.feet, now);
      const on = Object.values(tg.extra.feet).filter((v) => v.at >= now - MS.feet).length;
      return { extra: { ...tg.extra, feetFirst: ex.feetFirst || now }, open: tg.open, on, set_done: tg.open ? 256 : 0 };
    }
    case 'shutter':
      if (!ready(done, 8) || !ex.placed) return stage;
      // A team stands on the footprints; the button alone works for them only after a minute of trying (someone's away).
      if (n > 1 && !(ex.feetFirst && now - ex.feetFirst >= MS.feetGiveUp)) return { status: 'stage', feet: true };
      return { open: true, set_done: 256 };
    default:
      return null;
  }
}

export const rules = {
  id: 'seongsu', puzzles: 9, need: NEED, locks: [1, 5], mins: 20, fee: 5000, hints: 6, fire: 2,
  makePuzzle, cluesFor, act,
};
