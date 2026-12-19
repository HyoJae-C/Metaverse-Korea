// 「웃음이 남은 자리」, chapter 2: the tea that never ends, and the Queen's
// garden, inside the painting on the folding screen. Nearer to Carroll's book
// than chapter 1, told in a Korean way (Yozi 2026-12-19): a gong, peonies,
// gardeners who are cards of tujeon, a silkworm. Pure rules; the moves are in
// escape-cheshire-rules.js, whose steps these count on from:
//
//   3 the seats: it is always tea time, so at the gong all move one place on,
//     to the next clean cup. The gong's cord also folds the screen by one
//     leaf, but whoever sits before it leans it shut again. No cup there, and
//     nobody sits there
//   4 the peonies: gardeners painted a white one red. Water shows which one it
//     is; planted last night, it is the only one that can be pushed
//   5 the mushroom: one side makes small, the other large, and both can be
//     carried. Up the wall with a large body, small on top of it, and through

// --- 3: five places round the table, three guests -------------------------------------
export const SEATS = 5;
export const DOOR_SEAT = 2; // the place before the folding screen
export const LEAVES = 3; // strokes in a row with nobody there, and it is open
export const GUESTS = ['hatter', 'hare', 'mouse'];
export const seatsAtFirst = () => ({ at: [4, 2, 1], cups: [true, true, true, true, true], leaf: 0 }); // (at[i]: where guest i sits)
export const free = (s, seat) => !s.at.includes(seat);

// The gong: from the one in front back, each goes on to the next place that is
// free and has a cup (one place, or past those with none); who has none stays.
export function ring(s) {
  const at = [...s.at];
  at.forEach((from, i) => {
    let to = (from + 1) % SEATS;
    while (to !== from && !s.cups[to]) to = (to + 1) % SEATS;
    if (!at.includes(to)) at[i] = to;
  });
  return { ...s, at, leaf: at.includes(DOOR_SEAT) ? 0 : Math.min(LEAVES, s.leaf + 1) };
}
export function takeCup(s, seat) { // (one at a time: the little side table has room for one)
  if (!s.cups[seat] || !free(s, seat) || s.cups.includes(false)) return null;
  return { ...s, cups: s.cups.map((c, i) => c && i !== seat) };
}
export function putCup(s, seat) {
  if (s.cups[seat] !== false) return null;
  return { ...s, cups: s.cups.map((c, i) => c || i === seat) };
}
export const wayOpen = (s) => s.leaf >= LEAVES;

// --- 4: five peonies in a row -----------------------------------------------------------
export const TREES = 5;
export const drawWhite = (rnd = Math.random) => 1 + Math.floor(rnd() * (TREES - 2)); // (never at an end)
export const SHOVE_MS = 30000; // a wrong one pushed: the gardeners make a fuss

// --- 5: the two sides of the mushroom -----------------------------------------------------
// me = { small, on: 'ground' | 'wall' | 'out', left, right } (left: the piece that makes small; right: large)
export const meAtFirst = () => ({ small: false, on: 'ground', left: false, right: false });
export function garden(me, what) {
  switch (what) {
    case 'left': return me.on === 'ground' && !me.small ? { ...me, left: true } : null; // broken off
    case 'right': return me.on === 'ground' ? { ...me, right: true } : null;
    case 'eatLeft': return me.left && !me.small ? { ...me, small: true } : null;
    case 'eatRight': return me.right && me.small && me.on !== 'out' ? { ...me, small: false } : null;
    case 'up': return me.on === 'ground' && !me.small ? { ...me, on: 'wall' } : null;
    case 'down': return me.on === 'wall' && !me.small ? { ...me, on: 'ground' } : null;
    case 'through': return me.on === 'wall' && me.small ? { ...me, on: 'out' } : null;
    default: return null;
  }
}
