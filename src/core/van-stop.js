// Where a van can pull up by a shop's door (game/escape-jewel-street.js):
// beside the door along the street, never inside a building. Pure.
// (2027-01-02: the mark was a fixed 4.6 m out from the door. Once the map was
// a quarter of the real one that was inside the building across the alley:
// the van could be seen in its wall and nobody could reach the mark.)

// door: { x, z }; (fx, fz): out from the door; blocked(x, z, r): a wall is
// there; len, wide: the van's size; gap: from the mark to the van's middle;
// drive: how far it comes along the street; clear: how far the mark keeps
// from the door (nearer, the button is the shop's).
// { mx, mz (the mark), vx, vz (the van), ux, uz (the way it comes from), drive }, or null.
export function vanStop({ door, fx, fz, blocked, len, wide, gap, drive, clear }) {
  const at = (s, f) => [door.x + fx * f - fz * s, door.z + fz * f + fx * s]; // (s: along the street, f: out from the door)
  const vanFits = (s, f) => [-0.5, -0.25, 0, 0.25, 0.5].every((k) => !blocked(...at(s + k * len, f), wide / 2));
  const wayTo = (s, f) => { // you can walk there: out of the door, then along
    for (let k = 0; k <= 1; k += 0.1) if (k * f > 0.4 && blocked(...at(0, k * f), 0.2)) return false;
    for (let k = 0; k <= 1; k += 0.1) if (blocked(...at(s * k, f), 0.2)) return false;
    return true;
  };
  for (const run of [drive, drive / 2, 0]) { // (the whole way in free, or at least the last of it)
    for (let s = clear; s <= clear + 8; s += 0.5) {
      for (const side of [1, -1]) {
        for (let f = 0.6; f <= 5; f += 0.2) {
          if (blocked(...at(side * s, f), 0.35) || !wayTo(side * s, f)) continue;
          let ok = true;
          for (let d = 0; ok && d <= run; d += len / 2) ok = vanFits(side * (s + d), f + gap);
          if (!ok) continue;
          const [mx, mz] = at(side * s, f), [vx, vz] = at(side * s, f + gap);
          return { mx, mz, vx, vz, ux: -fz * side, uz: fx * side, drive: run || len };
        }
      }
    }
  }
  return null;
}
