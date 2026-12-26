// The buildings round a spot, out of the thousands there are: asked for every
// shop's wall, screen and light at the start, so looking through all of them
// each time took seconds on a phone.
import { boxAway } from './geom.js';

const CELL = 40; // m
const grids = new WeakMap(); // buildings -> { n, cells }

function gridOf(buildings) {
  let g = grids.get(buildings);
  if (g?.n === buildings.length) return g;
  g = { n: buildings.length, cells: new Map() };
  buildings.forEach((b, i) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let c = Math.floor(z0 / CELL); c <= Math.floor(z1 / CELL); c++) {
      const k = a * 65536 + c;
      if (!g.cells.has(k)) g.cells.set(k, []);
      g.cells.get(k).push(i);
    }
  });
  grids.set(buildings, g);
  return g;
}

// Those whose bounds come within r metres of (x, z), in the list's own order.
export function buildingsNear(buildings, x, z, r) {
  const { cells } = gridOf(buildings), ids = new Set();
  for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let c = Math.floor((z - r) / CELL); c <= Math.floor((z + r) / CELL); c++) {
    for (const i of cells.get(a * 65536 + c) || []) ids.add(i);
  }
  return [...ids].sort((p, q) => p - q).map((i) => buildings[i]).filter((b) => boxAway(x, z, b.p) <= r);
}
