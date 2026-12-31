// 「눈 떼지 마」 (core/escape-mannequin-rules.js), its floor, with no drawing: the plan, who may stand where, what can be
// seen, and the mannequins' one step at a time. One cell = 1 m; x right, z down.
// z runs from -34: behind the shutter are the sewing room (left), the photo booth (right), a corridor for the
// mannequins only (x = 8), the show window, the staff room, the mirror room, children's wear, and the long way out. Q (the storeroom)/B/K/E: doors that open; T: tables and stands; D: the glass door.
import { CHAINS, TRUE } from '../core/escape-mannequin-rules.js';

export const OFF = 34;
export const MAP = [
  '#################',
  'D...............#',
  'D...............#',
  'D...............#',
  '############X####',
  '#...............#',
  '#...RR....R.....#',
  '#.........R.....#',
  '#..RR...........#',
  '#.......RR...R..#',
  '#............R..#',
  '#...............#',
  '###M#############',
  '#.......#.......#',
  '#.......#.......#',
  '#.......#.......#',
  '#.......F.......#',
  '#.......#.......#',
  '#.......#.......#',
  '#.......#.......#',
  '###############E#',
  '#......#.#WWWWW.#',
  '#......#.#TTTTT.#',
  '#......#.#......#',
  '#......#.#......#',
  '#......#.#......#',
  '#......#.#......#',
  '######Q#.###KKK##',
  '#..TT..#.#......#',
  '#......#.#......#',
  '#......#.#......#',
  '#......#........#',
  '#......###...L..#',
  '#......###......#',
  '##.##.######BB###', // 0
  '#...............#', // 1 behind the shutter
  '#...............#',
  '###SSS###########', // 3 the shutter
  '#...............#', // 4
  '#........RR.....#',
  '#...............#',
  '#RRRPRRRRRRRRR.R#', // 7 a row of racks; the pad is the near gap, the other gap is at the far end
  '#...............#',
  '#.b.b.b.b.....R.#', // 9 the hat shop: sixteen boxes
  '#.............R.#',
  '#.b.b.b.b.......#',
  '#...............#',
  '#.b.b.b.b.......#',
  '#...............#',
  '#.b.b.b.b.......#',
  '#...............#',
  '############GG###', // 17 the folding gate, up once the torch is taken
  '#..#............#',
  '#...............#', // 19 the fitting room is the two cells on the left
  '#..#..........C.#',
  '#################',
];
export const W = MAP[0].length, H = MAP.length;
const all = (c) => MAP.flatMap((r, z) => [...r].flatMap((ch, x) => (ch === c ? [[x, z - OFF]] : [])));
export const BOXES = all('b'), RACKS = all('R'), WALLS = all('#'), PAD = all('P')[0], SHUTTER = all('S'), GATE = all('G'), COUNTER = all('C')[0];
// The mall's own mannequins, x, z, which way they face (radians, 0 = down the map) and how they stand (figure.js ARMS).
export const STILL = [[6, 18, 0.3, 1], [7, 20, 2.9, 0], [11, 20, -2.4, 2], [10, 8, 0.6, 1], [3, 14, 1.2, 0], [1, 8, 1.4, 2], [15, 5, -1.3, 0], [1, 5, 1.7, 1], [10, 15, 0.2, 3], [15, 16, -2.2, 1], [11, 11, -0.6, 0]];
export const START = { x: 1.6, z: 19 }, CRANK = [6, 4], HOMES = [[9, 19], [13, 13], [15, -6]];
// Nobody is followed in the first room, where the gate's buttons are (Yozi): none stirs while the whole team is in there.
// The one with its arm out stands there all along, and comes after whoever goes in through the gate; once out, none goes back.
// In the hall: past the gate. (Doorways they pass, but never stand in.)
export const inHall = (v) => v.z < 16.5;
const NEVER = new Set([...GATE, ...SHUTTER].map(String)), SAFE = (x, z, m) => (z >= 17 && !(m?.z >= 17 && x > 3)) || (x < 8 && z <= -7 && z > -14); // (nor the storeroom: nine are enough to tell apart)
export const at = (x, z) => MAP[z + OFF]?.[x];
export const key = (x, z) => x + ',' + z;

// The photo booth's marks and the three posts along the corridor (near to far).
export const MARKS = [[11, -5], [13, -5], [15, -5]], POSTS = [[8, -5], [8, -8], [8, -11]];
export { TRUE };
// The storeroom: nine that stand close together. Look away from them all, look back, and one is not as it was.
export const STORE = [1, 3, 5].flatMap((x) => [-13, -11, -9].map((z) => [x, z])), JOINT = [12, -9];
// 9 the staff room: seven who each look at another; from the one with the red scarf, five looks on, to a locker.
export const STAFF = [[10, -16], [13, -16], [11, -18], [13, -19], [15, -18], [9, -20], [12, -20]], LOCKERS = [9, 10, 11, 12, 13, 14, 15].map((x) => [x, -21.45]);
// 10 the mirror room: where they really stand; 11 the child, where it starts, and its mother in the corner.
export const HALL = [[2, -16], [5, -16], [3, -20], [6, -20], [5, -18]], GHOSTS = [[3, -17], [4, -19], [6, -17], [2, -19], [4, -16], [5, -20]], KID = [4, -25], MOTHER = [15, -29];
export const SEAT = { x: 3.5, z: -4.9 }, MIRROR = { x: 3.5, y: 1.2, z: -6.3, w: 1.25, h: 0.95 };
// Where each of the seven looks: the chain's five on to a locker, the two others at one of them and at another locker.
export function lookOf(order, box) {
  const look = [];
  order.forEach((c, i) => { look[c] = i < 4 ? STAFF[order[i + 1]] : i === 4 ? LOCKERS[box] : i === 5 ? STAFF[order[2]] : LOCKERS[(box + 3) % 7]; });
  return look;
}
// (a small generator, so everyone of a team has the same mannequins standing the same way)
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
// p: the game's puzzle, as the server gave it (core/escape-mannequin-rules.js).
export function createRules(p) {
  const rand = seeded(p.seed), order = CHAINS[p.chain][0], box = CHAINS[p.chain][1];
  const s = {
    torch: false, open: false, handle: false, fitted: false, through: false, // 1 to 3
    sewn: false, key: false, got: false, card: false, lamp: false, dressed: false, lights: false, shown: false, // 4 to 8
    fkey: false, gaze: false, mkey: false, ghost: false, kid: false, out: false, // 9 to 12
    up: 0, deep: false, // (how far the shutter is up; the rooms behind the show window are here)
    target: p.box, sizes: p.sizes, who: p.who, depth: p.depth, gap: p.gap, joints: [0, 0, 0], odd: -1, shifts: 0,
    men: HOMES.map(([x, z]) => ({ x, z, on: false, t: 0, steps: 0, seen: true, push: 0 })),
    still: STILL.map(([x, z]) => ({ x, z })), // (these never move)
  };
  s.post = (i) => POSTS[s.depth.indexOf(s.who[i])];
  // the show window: five steps of one movement, the one on stand `gap` missing; each joint rises or falls along the row
  s.level = (i, j) => (p.dir[j] ? i : 4 - i);
  s.store = STORE.map(([x, z]) => ({ x, z, ry: (rand() - 0.5) * 1.2 + 0.2, k: Math.floor(rand() * 4) }));
  s.still.push(...s.store, { x: JOINT[0], z: JOINT[1], joint: true }, ...[...STAFF, ...HALL, MOTHER].map(([x, z]) => ({ x, z })));
  // One of them changes (never the same one twice running): another way to stand, and turned well round.
  s.shift = (from) => { const i = from[Math.floor(Math.random() * from.length)], m = s.store[i]; m.k = (m.k + 1 + Math.floor(Math.random() * 3)) % 4; m.ry += (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.5); s.odd = i; s.shifts += 1; return i; };
  // 9: who looks at whom, from the red scarf on; the two left over look elsewhere
  s.staff = { chain: order.slice(0, 5), box, look: lookOf(order, box) };
  s.ghostAt = GHOSTS[p.ghost]; s.child = { x: KID[0], z: KID[1] };
  // 11: the child backs away from whoever looks at it, one cell; into a wall it slides along, in a corner it stays.
  s.shy = (px, pz) => {
    const k = s.child, dx = k.x - px, dz = k.z - pz, sx = Math.sign(dx), sz = Math.sign(dz), ok = (x, z) => !wall(x, z) && z > -30 && z < -22 && !(x === MOTHER[0] && z === MOTHER[1]);
    const big = Math.abs(dx) > Math.abs(dz) ? [sx, 0] : [0, sz], other = big[0] ? [0, sz] : [sx, 0], slant = Math.min(Math.abs(dx), Math.abs(dz)) > 0.42 * Math.max(Math.abs(dx), Math.abs(dz));
    for (const [a, b] of [...(slant && ok(k.x + sx, k.z) && ok(k.x, k.z + sz) ? [[sx, sz]] : []), big, ...(slant ? [other] : [])]) if ((a || b) && ok(k.x + a, k.z + b)) { k.x += a; k.z += b; return true; }
    return false;
  };
  s.withMother = () => Math.max(Math.abs(s.child.x - MOTHER[0]), Math.abs(s.child.z - MOTHER[1])) <= 1;
  function wall(x, z) {
    const c = at(x, z);
    return !c || c === '#' || c === 'W' || c === 'D' || c === 'T' || c === 'L' || (c === 'Q' && !s.key) || (c === 'B' && !s.card) || (c === 'K' && !s.lights) || (c === 'E' && !(s.shown && s.deep)) || (c === 'F' && !s.gaze) || (c === 'M' && !s.ghost) || (c === 'X' && !s.kid) || c === 'R' || c === 'b' || c === 'C' || (c === 'G' && !s.open) || (c === 'S' && !s.through && s.up <= 0.92);
  }
  const taken = (x, z, me) => s.men.some((m) => m !== me && m.x === x && m.z === z) || s.still.some((m) => m.x === x && m.z === z);
  const free = (x, z, me) => !wall(x, z) && !SAFE(x, z, me) && !NEVER.has(key(x, z)) && !taken(x, z, me) && (z > 2 || s.through);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // The shortest way round walls, racks and each other to the player (or to the nearest spot it can reach): the cells after m's own.
  function way(m, px, pz) {
    const gx = Math.round(px), gz = Math.round(pz), from = key(m.x, m.z), prev = new Map([[from, null]]), q = [[m.x, m.z]];
    const pass = (x, z) => (x === gx && z === gz) || (!wall(x, z) && !SAFE(x, z, m) && !taken(x, z, m) && (z > 2 || s.through));
    let best = null, bd = Infinity;
    for (let i = 0; i < q.length; i++) {
      const [x, z] = q[i], d = Math.hypot(x - gx, z - gz); if (d < bd) { bd = d; best = [x, z]; } if (!d) break;
      for (const [a, b] of DIRS) { const k = key(x + a, z + b); if (prev.has(k) || !pass(x + a, z + b) || (a && b && (!pass(x + a, z) || !pass(x, z + b)))) continue; prev.set(k, [x, z]); q.push([x + a, z + b]); }
    }
    const path = []; for (let c = best; c; c = prev.get(key(...c))) path.unshift(c);
    return { cells: path.slice(1), there: bd === 0 };
  }
  // One step: the next cell on the way where it may stand; null when it is right by the player already.
  function next(m, px, pz) { const w = way(m, px, pz), c = w.there ? w.cells.slice(0, -1) : w.cells; return c.find(([x, z]) => free(x, z, m)) || null; }
  // Dressed as themselves they go to their own post, one cell at a time; anyone in the way and they stand still.
  function toPost(i, at) {
    const m = s.men[i], [x, z] = s.post(i); if (m.x === x && m.z === z) return null; const w = way(m, x, z); if (!w.there || !w.cells.length) return null;
    return w.cells.filter(([a, b]) => at.every((v) => Math.hypot(a - v.x, b - v.z) >= 0.8)); // (the way there)
  }
  const near = (m, px, pz) => { const w = way(m, px, pz); return w.there && w.cells.length <= 1; };
  // Something on the pad: one of the players, or one of the men.
  const onPad = (at) => at.some((v) => Math.round(v.x) === PAD[0] && Math.round(v.z) === PAD[1]) || s.men.some((m) => m.on && m.x === PAD[0] && m.z === PAD[1]);
  // The counter's bell: they go back to where they began.
  function reset() { s.men.forEach((m, i) => { if (i === 2) return; [m.x, m.z] = HOMES[i]; m.t = 0; m.seen = true; m.steps = 0; }); }
  return { s, toPost, wall, free, next, near, onPad, reset, taken };
}

// Is the point b in sight from a? (each { x, y, z }; racks 1.55 m, boxes and counter low.) Boxes that block: walls, racks, a shut shutter or gate.
export function clear(a, b, rules) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12);
  for (let i = 1; i < n; i++) {
    const k = i / n, x = Math.round(a.x + (b.x - a.x) * k), z = Math.round(a.z + (b.z - a.z) * k), y = a.y + (b.y - a.y) * k, c = at(x, z);
    if (c === '#' || c === 'W' || (c === 'G' && !rules.s.open) || (c === 'Q' && !rules.s.key) || (c === 'K' && !rules.s.lights) || (c === 'E' && !(rules.s.shown && rules.s.deep)) || (c === 'F' && !rules.s.gaze) || (c === 'M' && !rules.s.ghost) || (c === 'X' && !rules.s.kid) || (c === 'T' && y < (z > -8 ? 0.8 : 0.35)) || (c === 'R' && y < 1.55) || (c === 'b' && y < 0.62) || (c === 'C' && y < 0.8)) return false;
    if ((c === 'S' && !rules.s.through && y > rules.s.up * 1.9 && rules.s.up < 0.95) ) return false;
  }
  return true;
}
