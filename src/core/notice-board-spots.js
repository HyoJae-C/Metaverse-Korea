// Where the notice boards stand on the main square (main.js): at the far end
// of the paved square, either side of the middle, facing back down it.
// Buildings can reach over the far end of the pave (Seongsu Square's north
// end is under a row of shops since the Yeonmujang-gil rebuild, and the
// boards stood inside them), so this walks from a quarter of the way out
// back towards the middle until every board, the ground behind it and the
// spot you read it from are clear.
import { PEOPLE_K } from './world-scale.js';

export const BOARD_SIDES = [['news', -8.2], ['free', -4.8], ['ask', 4.8], ['rank', 8.2]]; // metres across the square (rank: the weekly ranking, game/weekly-titles.js)
const HALF_W = 1.5 * PEOPLE_K; // half the board's roof
const READ = 1.2 * PEOPLE_K; // you read it from this far in front

// square: { x, z, zone: { pave: { l, ry } } }; blocked(x, z, r): a wall there.
// Returns [{ board, x, z, ry, ux, uz }] (ux, uz: where you stand to read it).
export function noticeBoardSpots(square, blocked) {
  const pv = square.zone.pave;
  const ry = pv?.ry || 0;
  const ax = Math.sin(ry), az = Math.cos(ry), nx = az, nz = -ax; // along / across the square
  const far = pv ? pv.l / 4 : 10;
  const at = (d) => BOARD_SIDES.map(([board, across]) => {
    const side = across * PEOPLE_K, x = square.x + ax * d + nx * side, z = square.z + az * d + nz * side;
    return { board, x, z, ry: Math.atan2(-ax, -az), ux: x - ax * READ, uz: z - az * READ };
  });
  const clear = (b) => {
    for (let s = -HALF_W; s <= HALF_W; s += 0.5 * PEOPLE_K) for (const back of [-0.4, 0, 0.8].map((v) => v * PEOPLE_K)) {
      if (blocked(b.x + nx * s + ax * back, b.z + nz * s + az * back, 0.3 * PEOPLE_K)) return false;
    }
    return !blocked(b.ux, b.uz, 0.6 * PEOPLE_K);
  };
  // A square can name its boards' places itself (zones.json "boardsAt":
  // [[board, x, z, ry], …]; Seongsu Square, Yozi 2026-12-21: off the front of
  // the chicken shop, two in front of the empty lot on each side). Used if
  // every one is clear.
  if (square.zone.boardsAt) {
    const given = square.zone.boardsAt.map(([board, x, z, r]) => ({ board, x, z, ry: r, ux: x + Math.sin(r) * READ, uz: z + Math.cos(r) * READ }));
    const free = (b) => {
      const fx = Math.sin(b.ry), fz = Math.cos(b.ry);
      for (let s = -HALF_W; s <= HALF_W; s += 0.5 * PEOPLE_K) for (const out of [-0.4, 0, 0.4].map((v) => v * PEOPLE_K)) if (blocked(b.x + fz * s + fx * out, b.z - fx * s + fz * out, 0.3 * PEOPLE_K)) return false;
      return !blocked(b.ux, b.uz, 0.6 * PEOPLE_K);
    };
    if (given.every(free)) return given;
  }
  for (let d = far; d >= -far; d -= 0.5) {
    const spots = at(d);
    if (spots.every(clear)) return spots;
  }
  return at(far); // nowhere clear: where it always was
}

// The same boards elsewhere (zones.json "boards": [x, z, ry], Yozi
// 2026-11-18): in a row, 3.3 m apart, facing ry (towards the zone's
// signpost). Spots are picked off the car roads and clear of walls, and
// tests/stamp-spots.test.mjs keeps them so.
export const ROW_SIDES = [['news', -3.3], ['free', 0], ['ask', 3.3], ['rank', 6.6]];
// blocked(x, z, r), if given: a row with a wall in it moves to the nearest
// clear place (with the size switch the blocks round it are other ones).
export function boardRowSpots([cx, cz, ry], blocked = null) {
  const clear = (row) => row.every((b) => !blocked(b.x, b.z, 0.8 * PEOPLE_K) && !blocked(b.ux, b.uz, 0.4 * PEOPLE_K));
  const first = row(cx, cz, ry);
  if (!blocked || clear(first)) return first;
  for (let r = 1; r <= 20; r++) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, moved = row(cx + Math.sin(a) * r, cz + Math.cos(a) * r, ry);
    if (clear(moved)) return moved;
  }
  return first;
}
function row(cx, cz, ry) {
  const ax = Math.sin(ry), az = Math.cos(ry), nx = az, nz = -ax; // facing / across
  return ROW_SIDES.map(([board, across]) => {
    const side = across * PEOPLE_K, x = cx - nx * side, z = cz - nz * side; // (news on your right as you face it, as on the square)
    return { board, x, z, ry, ux: x + ax * READ, uz: z + az * READ };
  });
}
