// The walking grid (core/nav-grid.js) for a window of the map round the
// walker, not the whole map: all of Seoul at 1/4 is about 9 x 7.6 km, which as
// one grid of 1.5 m cells is 31 million cells (over 100 MB). The window is
// built again when the walker has moved `slack` metres from its middle. A
// destination outside the window has no cell, so NavGrid.route gives null and
// the caller falls back to the road graph, as it already did for far places;
// the grid takes over once the destination is inside the window.
//
// make(bounds) builds a grid for { minX, minZ, maxX, maxZ }.
export function createNavWindow(make, bounds, { half = 700, slack = 200 } = {}) {
  let grid = null, cx = 0, cz = 0;
  const whole = bounds.maxX - bounds.minX <= half * 2 && bounds.maxZ - bounds.minZ <= half * 2;
  const nav = (x, z) => {
    if (whole) return (grid ||= make(bounds));
    if (!grid || Math.abs(x - cx) > slack || Math.abs(z - cz) > slack) {
      cx = x; cz = z;
      grid = make({ minX: Math.max(bounds.minX, x - half), minZ: Math.max(bounds.minZ, z - half), maxX: Math.min(bounds.maxX, x + half), maxZ: Math.min(bounds.maxZ, z + half) });
    }
    return grid;
  };
  // New walls came (the filled-in city's tiles, game/quarter-fill.js):
  // into the grid there is; making it again takes a fifth of a second.
  nav.add = (polys) => { if (!grid) return; grid.walls(polys); nav.walls++; };
  nav.deck = (p) => { if (!grid) return; grid.decks([p]); nav.walls++; };
  nav.walls = 0; // times it was
  return nav;
}

// Routes with a window grid. A place on the grid: the grid's route round the
// walls. A place beyond it: the road graph says which streets lead there, the
// grid takes you round the walls to where that line leaves the window, and
// the rest follows the streets until the window has moved on (stale: plan
// again then). Without this a far route was the road graph's alone, which
// starts and ends with a straight line through whatever stands in the way.
//
// nav: createNavWindow's function; roadGraph: core/route.js RoadGraph, of
// streets that join up (planner.streets(graph): a better one has come, core/street-web.js).
export function createRoutePlanner(nav, roadGraph, { margin = 40 } = {}) {
  let joined = false, far = null, on = false, walls = 0; // the grid the last far route was planned on; if there is any route, and nav.walls then
  const within = (g, [x, z]) => g.inside(x - margin, z - margin) && g.inside(x + margin, z + margin);
  function plan(ax, az, bx, bz) {
    const grid = nav(ax, az);
    far = null; on = true; walls = nav.walls;
    if (grid.inside(bx, bz)) {
      const near = grid.toward(ax, az, [[bx, bz]]);
      if (near?.k === 0) return near.poly;
      // (shut in: to the wall it is behind, when that is beside it)
      const end = near?.poly[near.poly.length - 1];
      if (end && Math.hypot(end[0] - bx, end[1] - bz) < 15) return near.poly;
    }
    const streets = roadGraph.route(ax, az, bx, bz);
    if (!grid.inside(bx, bz)) far = grid;
    // Points along the street line in 20 m steps, as far as it stays well
    // inside the window; the grid leads to the farthest of them it can reach
    // (one may be in a river or in closed land, when the "street line" is only
    // a straight line to a place no street joins up with).
    const steps = []; // [index of the segment's first point, fraction, x, z]
    walk: for (let i = 1; i < streets.length; i++) {
      const [px, pz] = streets[i - 1], [qx, qz] = streets[i], n = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / 20));
      for (let t = 1; t <= n; t++) {
        const x = px + ((qx - px) * t) / n, z = pz + ((qz - pz) * t) / n;
        if (!within(grid, [x, z])) { if (steps.length) break walk; continue; } // (setting out by the edge of the map, the first ones may not be)
        steps.push([i - 1, t / n, x, z]);
      }
    }
    const goals = []; // (the farthest first)
    for (let k = steps.length - 1; k >= 0 && goals.length < 12 && Math.hypot(steps[k][2] - ax, steps[k][3] - az) >= 30; k -= 2) goals.push(steps[k]);
    const got = goals.length && grid.toward(ax, az, goals.map(([, , x, z]) => [x, z]));
    if (got?.k >= 0) { const [i, f] = goals[got.k]; return got.poly.concat(streets.slice(f < 1 ? i + 1 : i + 2)); }
    // Nothing on the way can be reached: as near as you can get.
    if (got?.poly.length > 1) return got.poly.concat([[bx, bz]]);
    return streets;
  }
  // The route was planned on a window the walker has since left, or before new walls came.
  const stale = (x, z) => on && ((!!far && nav(x, z) !== far) || nav.walls !== walls);
  const streets = (graph) => { roadGraph = graph; joined = true; if (far) walls = -1; }; // (a far route: again, by these)
  return { plan, stale, streets, get joined() { return joined; }, get apart() { return !!far && roadGraph.apart; } }; // apart: no street leads there (land not built yet lies between)
}
