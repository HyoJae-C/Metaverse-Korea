// Blocks of houses made when you come near, not before the game starts: the
// all-1/4 size (?scale=quarter) has 1,327 hanok in Bukchon, over 2 s of work
// that a player in Seongsu waited for. The nearest first, a few ms a frame: a
// whole block at once stopped the picture for 0.1 to 0.2 s, again and again
// while you walked into Bukchon.
export const REACH = 330; // m: past the fog
const MS = 3, MS_NEAR = 6; // work a frame; more while a block within NEAR m is missing
const NEAR = 60;

// cells: [{ x, z, make }]. make() → the object, already in the scene, or the
// steps to it (a generator that returns it).
// made(object): told of each.
export function createLaterCells(cells, made = () => {}, reach = REACH, now = () => performance.now()) {
  const left = [...cells];
  let wait = 0, steps = null, ms = MS;
  return {
    get left() { return left.length + (steps ? 1 : 0); },
    update(p) {
      if (!steps) {
        if (!left.length || wait-- > 0) return;
        let best = -1, near = reach;
        left.forEach((c, i) => { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < near) { near = d; best = i; } });
        if (best < 0) { wait = 30; return; }
        ms = near < NEAR ? MS_NEAR : MS;
        const o = left.splice(best, 1)[0].make();
        if (typeof o?.next !== 'function') { made(o); return; }
        steps = o;
      }
      for (const end = now() + ms; ;) {
        const r = steps.next();
        if (r.done) { steps = null; made(r.value); return; }
        if (now() >= end) return;
      }
    },
  };
}
