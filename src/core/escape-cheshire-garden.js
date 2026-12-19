// 「웃음이 남은 자리」, chapter 2: the tea that never ends, and the Queen's
// garden. Nearer to Carroll's book than chapter 1 (Yozi 2026-12-19); the
// people and places are our own drawings, not any film's. Pure rules, not yet
// joined to the room: the steps count on from chapter 1's three.
//
//   3 the seats: it is always six, so at the bell all move one place on, to
//     the next clean cup. A place with no cup is passed over: take the cup
//     from the place before the screen while nobody sits there
//   4 the roses: gardeners painted a white tree red. Water shows which one it
//     is; planted late, it is the only one that can be pushed
//   5 the mushroom: one side makes small, the other large, and both can be
//     carried. Up the wall with a large body, small on top of it, and through

// --- 3: five places round the table's end, three guests ---------------------------
export const SEATS = 5;
export const DOOR_SEAT = 2; // the place before the folding screen
export const GUESTS = ['hatter', 'hare', 'mouse'];
export const seatsAtFirst = () => ({ at: [2, 1, 0], cups: [true, true, true, true, true] }); // (at[i]: where guest i sits)
export const free = (s, seat) => !s.at.includes(seat);

// The bell: from the one in front back, each goes on to the next place that is
// free and has a cup (one place, or past those with none); who has none stays.
export function ring(s) {
  const at = [...s.at];
  at.forEach((from, i) => {
    let to = (from + 1) % SEATS;
    while (to !== from && !s.cups[to]) to = (to + 1) % SEATS;
    if (!at.includes(to)) at[i] = to;
  });
  return { ...s, at };
}
export function takeCup(s, seat) {
  if (!s.cups[seat] || !free(s, seat)) return null; // (nobody gives up the cup they drink from)
  return { ...s, cups: s.cups.map((c, i) => c && i !== seat) };
}
export function putCup(s, seat) {
  if (s.cups[seat] || s.cups[seat] === undefined) return null;
  return { ...s, cups: s.cups.map((c, i) => c || i === seat) };
}
// The way is kept open, not only open for now: no cup there, and nobody.
export const wayOpen = (s) => free(s, DOOR_SEAT) && !s.cups[DOOR_SEAT];

// --- 4: five rose trees in a row ------------------------------------------------------
export const TREES = 5;
export function makeGarden(rnd = Math.random) { return { white: 1 + Math.floor(rnd() * (TREES - 2)) }; } // (never at an end, where a gap would show)
export const water = (g, tree) => (tree === g.white ? 'runs' : 'stays');
export const push = (g, tree) => tree === g.white;

// --- 5: the two sides of the mushroom -----------------------------------------------------
// me = { small, on: 'ground' | 'wall' | 'out', left, right } (left: the piece that makes small; right: large)
export const meAtFirst = () => ({ small: false, on: 'ground', left: false, right: false });
export function garden(me, what) {
  switch (what) {
    case 'left': case 'right': return { ...me, [what]: true }; // broken off
    case 'eatLeft': return me.left && !me.small ? { ...me, small: true } : null;
    case 'eatRight': return me.right && me.small && me.on !== 'out' ? { ...me, small: false } : null;
    case 'up': return me.on === 'ground' && !me.small ? { ...me, on: 'wall' } : null;
    case 'down': return me.on === 'wall' ? { ...me, on: 'ground' } : null;
    case 'through': return me.on === 'wall' && me.small ? { ...me, on: 'out' } : null;
    default: return null;
  }
}
