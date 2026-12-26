// Blocks of houses made when you come near, not before the game starts: the
// all-1/4 size (?scale=quarter) has 1,327 hanok in Bukchon, over 2 s of work
// that a player in Seongsu waited for. The nearest first, part of each frame: a
// whole block at once stopped the picture for 0.1 to 0.2 s, again and again
// while you walked into Bukchon.
export const REACH = 330; // m: past the fog
export const LET_GO = 600; // m: a block this far behind you is let go (all of Bukchon is over 50 MB), and made again when you come back
// Work a frame, as a share of the last one's length (a phone at 30 has twice
// the time in each); more while a block within NEAR m is missing.
const SHARE = 0.15, SHARE_NEAR = 0.3, MS = [3, 8];
const NEAR = 60;

// cells: [{ x, z, make }]. make() → the object, already in the scene, or the
// steps to it (a generator that returns it).
// made(object): told of each. gone(object): let go, to be taken out and freed.
export function createLaterCells(cells, made = () => {}, reach = REACH, now = () => performance.now(), gone = null) {
  const left = [...cells], built = [];
  const add = (cell, o) => { if (gone) built.push({ cell, o }); made(o); };
  let look = 0, making = null;
  let wait = 0, steps = null, share = SHARE, last = null;
  return {
    get left() { return left.length + (steps ? 1 : 0); },
    update(p) {
      const t = now(), frame = last == null ? 0 : t - last;
      last = t;
      if (built.length && (look = (look + 1) % 5) === 0) {
        const i = built.findIndex(({ cell }) => Math.hypot(cell.x - p.x, cell.z - p.z) > LET_GO);
        if (i >= 0) { const [{ cell, o }] = built.splice(i, 1); gone(o); left.push(cell); }
      }
      if (!steps) {
        if (!left.length || wait-- > 0) return;
        let best = -1, near = reach;
        left.forEach((c, i) => { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < near) { near = d; best = i; } });
        if (best < 0) { wait = 30; return; }
        share = near < NEAR ? SHARE_NEAR : SHARE;
        making = left.splice(best, 1)[0];
        const o = making.make();
        if (typeof o?.next !== 'function') { add(making, o); return; }
        steps = o;
      }
      for (const end = t + Math.min(MS[1], Math.max(MS[0], frame * share)); ;) {
        const r = steps.next();
        if (r.done) { steps = null; add(making, r.value); return; }
        if (now() >= end) return;
      }
    },
  };
}

// Out of the scene, its shapes and materials freed (its textures are shared).
export function letGo(o) {
  o.removeFromParent();
  o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
}
