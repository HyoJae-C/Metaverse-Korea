// The GPS on the street: the walking grid round you, the streets that lead
// farther, and auto-walk along the line (main.js draws the line and moves the
// player). Made for the people and the city of today (core/world-scale.js):
// when either changes size, or the streets do, run tests/e2e/gps-walks.mjs.
import { NavGrid, aimAlong } from '../core/nav-grid.js';
import { createNavWindow, createRoutePlanner } from '../core/nav-window.js';
import { RoadGraph } from '../core/route.js';

// r: a person's radius on the street; hills: what you walk up (game/nanji-walk.js);
// roadGraph: the districts' streets, used until all the streets are joined up.
export function createStreetGuide({ map, collision, hills, bounds, roadGraph, r, web = null }) {
  const room = r + 0.05; // (a little over the body: a line that just fits is one you scrape along)
  const free = (x, z) => !collision.blocked(x, z, room);
  // 1 m cells: at 1.5 m a city of quarter-size alleys was half shut.
  const nav = createNavWindow((b) => {
    const g = new NavGrid(collision.polys.map((q) => q.p), map.roads, b, { r: room, cell: 1, decks: collision.decks.map((d) => d.p), free });
    g.hills(hills.tops, hills.ways);
    return g;
  }, bounds);
  // Walls that come later: the filled-in city's tiles, a park's kiosk, a pier.
  collision.onAdd = nav.add;
  collision.onDeck = nav.deck;
  const planner = createRoutePlanner(nav, roadGraph);
  if (web) planner.streets(web); // (made already: gps-sim.js; else the first time anyone is guided anywhere)
  const plan = (ax, az, bx, bz) => {
    if (!web) {
      web = new RoadGraph();
      import('../core/street-web.js').then(({ joinRoads, inSlices }) => inSlices(joinRoads(web, map.roads, free), () => planner.streets(web))).catch(() => { web = null; }); // (offline for a moment: the next route asks again)
    }
    return planner.plan(ax, az, bx, bz);
  };

  // Auto-walk, one frame: `go` metres along the route from p. Held up by a
  // wall it asks for a new route (replan), and by the same wall again soon
  // after it side-steps for a moment too.
  const side = { t: 0, dir: 1, stuck: 0, last: 99 };
  function step(poly, p, go, dt, walls = collision, radius = r) {
    const [tx, tz] = aimAlong(poly, p.x, p.z, (x, z) => !walls.blocked?.(x, z, walls === collision ? room : radius));
    const dx = tx - p.x, dz = tz - p.z, dl = Math.hypot(dx, dz) || 1, far = Math.min(go, dl);
    let ux = dx / dl, uz = dz / dl, replan = false;
    if (side.t > 0) { side.t -= dt; [ux, uz] = [ux * 0.3 - uz * side.dir, uz * 0.3 + ux * side.dir]; }
    const [x, z] = walls.move(p.x, p.z, ux * far, uz * far, radius);
    side.last += dt;
    side.stuck = Math.hypot(x - p.x, z - p.z) > go * 0.3 ? 0 : side.stuck + dt;
    if (side.stuck > 0.5) {
      if (side.last < 3) { side.t = 0.7; side.dir = -side.dir; }
      side.stuck = side.last = 0; replan = true;
    }
    return { x, z, dx, dz, replan };
  }
  return { plan, step, stale: planner.stale, get apart() { return planner.apart; }, get ready() { return planner.joined; } };
}
