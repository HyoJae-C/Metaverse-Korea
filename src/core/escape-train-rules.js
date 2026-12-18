// The Seoul Station escape room (서울역 방탈출): "00:17, the train that is not
// there" (「00:17, 없는 막차」). The last train has gone, yet at 00:17 the
// sensors count one more, and the board says it carries nobody. A crew went
// down to the closed platform tonight, and a trainee went with them. Find the
// train's number, count who is really aboard, open a line for it, and say so
// on the air before the station sends it back empty.
//
// Entered from the route map on the platform of Seoul Station (game/
// last-train-entry.js). 50 minutes, one to four players, everyone sees the
// same. Nothing is timed but the clock on the wall.
//
// Places: the night office, the signal room, the closed platform.
//
// Ten steps (bit k of a game's `done`):
//   0 the ledger against the sensor's strip: the sensor's clock runs fast, by
//     the same minutes on every line; one line has no partner → its record
//     number, set on the board's terminal
//   1 the lost property: the handover slip's order, the tags on the things →
//     the steel box (its number is the train's): the signal room's key, the
//     power manual
//   2 four tapes, put back in the order things happened → the circuit drawing
//     (the key, used on the signal room's door)
//   3 the relay board: the drawing is seen from its back, so left is right →
//     which line is open
//   4 the auxiliary power: three outputs by the manual's three lines
//   5 two films on the light table, turned to their notch: the numbers under
//     both dots → the film safe (the approval number): the access card, the
//     trainee's slip (the card, used on the platform door's pad)
//   6 the four cars of the rescue train, coupled by the repair log
//   7 the name tags: who went in and did not come out, and the trainee
//   8 the dispatch desk: the open line, the approval number, the car with the
//     aerial → the train comes in
//   9 the last broadcast: its number, how many, and what for → out
// NEED says what each needs first.
//
// The server makes the answers and judges (supabase/158_escape_train.sql, the
// same rules); this file is the offline game and the tests' copy.

export const GHOST = 17; // 00:17, in minutes after midnight
export const LOST = ['key', 'scarf', 'recorder', 'umbrella', 'hat', 'glove'];
export const TAPES = ['red', 'blue', 'yellow', 'green'];
export const EVENTS = ['call', 'signal', 'platform', 'seal']; // what each tape tells, in the order it happened
export const GRID = 4; // the relay board is 4 × 4; cell = row * 4 + column, row 0 at the top
export const LINES = ['north', 'east', 'west'];
export const POWER_MAX = 9;
export const CARS = ['guide', 'medical', 'power', 'radio'];
export const PURPOSES = ['back', 'rescue', 'test'];
export const PUZZLES = 10;
export const NEED = [0, 1, 1, 6, 2, 2, 56, 56, 192, 256];
export const MS = { wrong: 3000 };

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const int = (rnd, n) => Math.floor(rnd() * n);
export const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => String(x) === String(b[i]));

// Minutes after midnight (before it: negative) as a station clock shows them.
export const clock = (m) => { const x = (m + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
// The same cell seen from the back of the sheet.
export const mirror = (cell) => Math.floor(cell / GRID) * GRID + (GRID - 1 - (cell % GRID));
// Where a dot of a 3 × 3 film comes to lie after `n` quarter turns clockwise.
export const turned = (cell, n) => { let r = Math.floor(cell / 3), c = cell % 3; for (let i = 0; i < (n % 4); i++) [r, c] = [c, 2 - r]; return r * 3 + c; };

export function makePuzzle(rnd = Math.random) {
  // Four trains and, after the one that is not there, the maintenance car.
  const trains = [-26 + int(rnd, 4), -17 + int(rnd, 4), -8 + int(rnd, 4), 4 + int(rnd, 4), 26 + int(rnd, 5)];
  const fast = 2 + int(rnd, 5);
  const recs = [];
  while (recs.length < 6) { const n = 100 + int(rnd, 900); if (!recs.includes(n)) recs.push(n); }
  const sensor = [...trains, GHOST].sort((a, b) => a - b).map((m, i) => ({ m, t: clock(m + fast), rec: String(recs[i]) }));
  const ledger = trains.map((m, i) => ({ t: clock(m), kind: i === trains.length - 1 ? 'works' : 'train' }));
  // The things handed over, and one line struck out.
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);
  const tags = Object.fromEntries(LOST.map((x, i) => [x, digits[i]]));
  const four = shuffle(LOST, rnd).slice(0, 4), struck = int(rnd, 4);
  const slip = four.map((item, i) => ({ item, out: i === struck }));
  const train = slip.filter((x) => !x.out).map((x) => tags[x.item]).join('');
  const tapes = shuffle(TAPES, rnd); // tapes[i] tells EVENTS[i]
  // From the bottom left lamp to the top right: three to the east, three to the north.
  const path = [(GRID - 1) * GRID];
  for (const s of shuffle(['e', 'e', 'e', 'n', 'n', 'n'], rnd)) path.push(path[path.length - 1] + (s === 'e' ? 1 : -GRID));
  const line = int(rnd, LINES.length);
  const a = 1 + int(rnd, 3), more = 1 + int(rnd, 2);
  const power = [a, a * 2, a + more];
  // The films: in each row one place has both dots, one only red, one only blue.
  const red = [], blue = [], both = [];
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = shuffle([0, 1, 2], rnd).map((c) => r * 3 + c);
    both.push(x); red.push(x, y); blue.push(x, z);
  }
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);
  let code = both.map((c) => nums[c]).join('');
  if (code === train) { [nums[both[0]], nums[both[1]]] = [nums[both[1]], nums[both[0]]]; code = both.map((c) => nums[c]).join(''); } // (the approval number is not the train's)
  const turns = [int(rnd, 4), 1 + int(rnd, 3)];
  const order = shuffle(CARS, rnd);
  // Who went down: the crew, one who came out again, the trainee (not in the gate's log), and a cart.
  const nos = [];
  while (nos.length < 7) { const n = 10 + int(rnd, 90); if (!nos.includes(n)) nos.push(n); }
  const crew = nos.slice(0, 2 + int(rnd, 3)), left = nos[4], trainee = nos[5], cart = nos[6];
  const log = [
    ...shuffle([...crew, left].map((no) => ({ kind: 'in', no })).concat({ kind: 'cart', no: cart }), rnd),
    ...shuffle([{ kind: 'again', no: crew[0] }, { kind: 'again', no: crew[1] }, { kind: 'out', no: left }], rnd),
  ];
  const inside = [...crew, trainee].sort((x, y) => x - y);
  const names = [...crew, left, trainee, cart].sort((x, y) => x - y);
  return {
    ledger, sensor: sensor.map(({ t, rec }) => ({ t, rec })), tags, slip, tapes, path, line, power, red: red.sort((x, y) => x - y), blue: blue.sort((x, y) => x - y), nums, turns, order,
    log, trainee, inside, names, people: inside.length,
    ans: [sensor.find((x) => x.m === GHOST).rec, train, null, null, null, code, null, null, null, null],
    // (the third hint of a puzzle that is not a lock)
    reveal: [null, null, tapes, path, power, null, order, inside, { line, no: code, car: order[0] }, { train, people: inside.length, purpose: 'rescue' }],
  };
}

// What the team may see now: everyone the same (me and away are the frame's).
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {};
  const out = { n, ledger: p.ledger, sensor: p.sensor };
  if (has(done, 0)) { out.slip = p.slip; out.tags = p.tags; out.tapes = Object.fromEntries(p.tapes.map((c, i) => [c, EVENTS[i]])); }
  if (has(done, 1)) {
    out.train = p.ans[1]; out.d1 = !!ex.d1;
    out.manual = { total: p.power[0] + p.power[1] + p.power[2], more: p.power[2] - p.power[0] };
    out.red = p.red; out.blue = p.blue; out.nums = p.nums; out.turns = p.turns;
  }
  if (has(done, 2)) out.drawing = p.path.map(mirror); // (as it is seen: from the back)
  if (has(done, 3)) out.line = p.line;
  if (has(done, 5)) { out.code = p.ans[5]; out.trainee = p.trainee; }
  if ((done & NEED[6]) === NEED[6]) { out.d2 = !!ex.d2; out.cars = p.order; out.log = p.log; out.names = p.names; }
  if (out.cars && !has(done, 6)) out.cars = { first: p.order[0], before: [p.order[1], p.order[2]], behind: [p.order[3], p.order[2]] }; // (the repair log's three lines)
  if (has(done, 7)) out.people = p.people;
  return out;
}

// The number locks: 0 the terminal, 1 the steel box, 5 the film safe.
export function check(p, k, answer) {
  return p.ans[k] != null && String(answer) === p.ans[k];
}

// Every other move. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done } = g;
  const ex = g.extra || {};
  const stage = { status: 'stage' };
  const judge = (right, k) => (right ? { right: true, set_done: 1 << k } : { wrong: true, right: false, lock_ms: MS.wrong });
  const perm = (a, of) => Array.isArray(a) && a.length === of.length && of.every((x) => a.includes(x));
  switch (what) {
    case 'tapes':
      if (!ready(done, 2) || !perm(arg.order, TAPES)) return stage;
      return judge(same(arg.order, p.tapes), 2);
    case 'door1': // the key, used on the signal room's door
      if (!has(done, 1)) return stage;
      return { extra: { ...ex, d1: true } };
    case 'tracks':
      if (!ready(done, 3) || !ex.d1 || !Array.isArray(arg.path)) return stage;
      return judge(same(arg.path, p.path), 3);
    case 'power':
      if (!ready(done, 4) || !ex.d1 || !Array.isArray(arg.v)) return stage;
      return judge(same(arg.v, p.power), 4);
    case 'door2': // the card, held to the platform door's pad
      if ((done & NEED[6]) !== NEED[6]) return stage;
      return { extra: { ...ex, d2: true } };
    case 'cars':
      if (!ready(done, 6) || !ex.d2 || !perm(arg.order, CARS)) return stage;
      return judge(same(arg.order, p.order), 6);
    case 'roster':
      if (!ready(done, 7) || !ex.d2 || !Array.isArray(arg.in) || arg.in.length > 12) return stage;
      return judge(same([...arg.in].map(Number).sort((a, b) => a - b), p.inside), 7);
    case 'dispatch':
      if (!ready(done, 8)) return stage;
      return judge(Number(arg.line) === p.line && String(arg.no) === p.ans[5] && arg.car === p.order[0], 8);
    case 'send':
      if (!ready(done, 9)) return stage;
      return judge(String(arg.train) === p.ans[1] && Number(arg.people) === p.people && arg.purpose === 'rescue', 9);
    default:
      return null;
  }
}

export const rules = {
  id: 'train', puzzles: PUZZLES, need: NEED, locks: [0, 1, 5], mins: 50, fee: 8000, hints: 6, fire: 3,
  makePuzzle, cluesFor, check, act,
};
