// The walks of gps-walks.mjs, in the game's page.
import { CollisionMap } from '/src/core/collision.js';
import { nearestOnPoly, trimPoly } from '/src/core/nav-grid.js';
import { joinRoads } from '/src/core/street-web.js';
import { RoadGraph } from '/src/core/route.js';
import { createStreetGuide } from '/src/game/street-guide.js';
import { cellsOf } from '/src/game/quarter-fill.js';

const DT = 1 / 20;

export async function simulate({ collision: real, map, nanji, bounds, storefronts, allExits, roadGraph, regionId, r }, { N, speed = 4, seed = 7, trace = false, only = null }) {
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const base = `regions/${regionId}/quarter/fill/`, index = await (await fetch(base + 'index.json')).json(), have = new Set(index.tiles.map((t) => t.join('_')));
  const walls = new Map();
  const tile = async (k) => { if (!walls.has(k)) { const d = await (await fetch(`${base}${k}.json`)).json(); walls.set(k, [...cellsOf(d, k.split('_').map(Number), index).values()].flatMap((c) => c.list.filter((b) => b.solid))); } return walls.get(k); };
  const start = real.polys.slice(), places = [];
  for (const it of storefronts.items) { const d = it.go || it.door; if (d) places.push(['shop ' + it.store.id, d.x, d.z]); }
  const exits = allExits.map((e, i) => { const q = e.at || e; return ['exit ' + i, q.x ?? q[0], q.z ?? q[1]]; }).filter((q) => Number.isFinite(q[1]));
  console.log(`gps ${places.length} shops, ${exits.length} exits`);
  // (the streets as one web, as the game makes it a moment after the start)
  const web = new RoadGraph(), t00 = performance.now();
  for (const _ of joinRoads(web, map.roads, (x, z) => !real.blocked(x, z, r + 0.05))) { /* all at once */ }
  console.log(`gps web ${web.nodes.length} nodes, ${Math.round(performance.now() - t00)} ms`);
  const walks = [], planMs = [];
  for (let n = 0; n < N; n++) {
    // A third each: near, across a neighbourhood, far.
    const [lo, hi] = [[40, 300], [300, 700], [700, 2000]][n % 3], from = places[Math.floor(rnd() * places.length)];
    const near = places.concat(exits).filter((q) => { const d = Math.hypot(q[1] - from[1], q[2] - from[2]); return d > lo && d < hi; });
    if (!near.length) continue;
    const to = near[Math.floor(rnd() * near.length)];
    if (only && !only.includes(`${from[0]} > ${to[0]}`)) continue;
    const collision = new CollisionMap(start);
    collision.deckCells = real.deckCells; collision.decks = real.decks;
    const guide = createStreetGuide({ map, collision, hills: nanji, bounds, roadGraph, r, web }), got = new Set();
    const tiles = async (x, z) => {
      const T = index.tile, R = 420, list = [];
      for (let tx = Math.floor((x - R) / T); tx <= Math.floor((x + R) / T); tx++) for (let tz = Math.floor((z - R) / T); tz <= Math.floor((z + R) / T); tz++) { const k = tx + '_' + tz; if (have.has(k) && !got.has(k)) { got.add(k); list.push(...await tile(k)); } }
      if (list.length) { collision.add(list); }
    };
    const w0 = performance.now();
    let [, x, z] = from, poly = null, timer = 0, t = 0, held = 0, plans = 0, arrived = false, wall = 0, line = 0;
    const spots = new Map(), dist = Math.hypot(to[1] - x, to[2] - z), limit = (dist * 3) / speed + 60;
    const inside0 = collision.blocked(x, z, r);
    let lastTile = [Infinity, Infinity], mark = [x, z], markT = 0;
    while (t < limit) {
      t += DT; timer -= DT;
      if (Math.hypot(x - lastTile[0], z - lastTile[1]) > 20) { lastTile = [x, z]; await tiles(x, z); }
      if (timer <= 0) {
        timer = 0.5;
        if (!poly || guide.stale(x, z) || nearestOnPoly(poly, x, z).d > 6) {
          const t0 = performance.now(); poly = guide.plan(x, z, to[1], to[2]); planMs.push(performance.now() - t0); plans++;
          if (poly.length < 2) poly.push([to[1], to[2]]);
          // Metres of the line's next 200 m that run inside a wall (the last 3 m may: a door in its wall).
          let run = 0;
          for (let i = 1; i < poly.length && run < 200; i++) { const [ax, az] = poly[i - 1], [bx, bz] = poly[i], L = Math.hypot(bx - ax, bz - az); for (let s = 0.5; s < L && run < 200; s++, run++) { const px = ax + ((bx - ax) * s) / L, pz = az + ((bz - az) * s) / L; if (Math.hypot(px - to[1], pz - to[2]) < 3 || Math.hypot(px - x, pz - z) < 2) continue; line++; if (collision.blocked(px, pz, r)) wall++; } }
        } else poly = trimPoly(poly, x, z);
      }
      let len = 0; for (let i = 1; i < poly.length && len < 20; i++) len += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
      if (Math.hypot(to[1] - x, to[2] - z) < 6 && len < 10) { arrived = true; break; }
      const at = guide.step(poly, { x, z }, speed * DT, DT);
      if (at.replan) { poly = null; timer = 0; }
      x = at.x; z = at.z;
      // Held up: under 2 m from a second and a half ago.
      if ((markT += DT) >= 1.5) { if (Math.hypot(x - mark[0], z - mark[1]) < 2) { held += 1.5; if (trace) console.log(`gps held ${from[0]} at ${x.toFixed(2)},${z.toFixed(2)} blocked ${collision.blocked(x, z, r + 0.05)} d ${nearestOnPoly(poly || [[x, z], [x, z]], x, z).d.toFixed(2)} poly ${JSON.stringify((poly || []).slice(0, 5).map((q) => q.map((v) => +v.toFixed(2))))}`); const k = Math.round(x) + ',' + Math.round(z); spots.set(k, (spots.get(k) || 0) + 1.5); } mark = [x, z]; markT = 0; }
      if (held > 40) break; // (caught for good)
      poly ||= guide.plan(x, z, to[1], to[2]);
    }
    const at = [...spots].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (performance.now() - w0 > 8000) console.log(`gps slow ${from[0]} > ${to[0]} ${Math.round(performance.now() - w0)} ms, plans ${plans}, plan ms ${planMs.slice(-plans).map(Math.round)}, held ${held}, t ${Math.round(t)}`);
    walks.push({ from: from[0], to: to[0], dist: Math.round(dist), kind: n % 3, arrived, held, at, plans, wall, line, t: Math.round(t), inside0, end: [Math.round(x), Math.round(z)], apart: guide.apart, left: Math.round(Math.hypot(to[1] - x, to[2] - z)) });
    if (n % 10 === 9) { console.log(`gps ${n + 1}: ${walks.filter((w) => w.arrived).length} arrived, ${walks.filter((w) => w.held > 2).length} held up`); await new Promise((r) => setTimeout(r)); }
  }
  planMs.sort((a, b) => a - b);
  const sumOf = (l) => ({ walks: l.length, arrived: l.filter((w) => w.arrived).length, notOnFoot: l.filter((w) => !w.arrived && w.apart).length, heldUp: l.filter((w) => w.held > 2).length, throughWalls: l.filter((w) => w.wall > 1).length, wallM: l.reduce((a, w) => a + w.wall, 0), lineM: l.reduce((a, w) => a + w.line, 0) });
  return { sum: { all: sumOf(walks), near: sumOf(walks.filter((w) => w.kind === 0)), mid: sumOf(walks.filter((w) => w.kind === 1)), far: sumOf(walks.filter((w) => w.kind === 2)), plans: planMs.length, planMsMedian: planMs[planMs.length >> 1], planMsP95: planMs[Math.floor(planMs.length * 0.95)] }, walks };
}
