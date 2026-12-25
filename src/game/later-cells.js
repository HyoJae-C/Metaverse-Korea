// Blocks of houses made when you come near, not before the game starts: the
// all-1/4 size (?scale=quarter) has 1,327 hanok in Bukchon, over 2 s of work
// that a player in Seongsu waited for. The nearest first, one an update.
export const REACH = 330; // m: past the fog

// cells: [{ x, z, make }]. make() → the object, already in the scene.
// made(object): told of each.
export function createLaterCells(cells, made = () => {}, reach = REACH) {
  const left = [...cells];
  let wait = 0;
  return {
    get left() { return left.length; },
    update(p) {
      if (!left.length || wait-- > 0) return;
      let best = -1, near = reach;
      left.forEach((c, i) => { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < near) { near = d; best = i; } });
      if (best < 0) { wait = 30; return; }
      wait = near < 60 ? 0 : 1; // (further off: a frame between two)
      made(left.splice(best, 1)[0].make());
    },
  };
}
