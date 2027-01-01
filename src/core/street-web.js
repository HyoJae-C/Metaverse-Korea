// Every street of the map as one web (core/route.js RoadGraph). The districts'
// streets, and the base map's roads between them, were drawn apart and share
// no corners: on a graph of them as they are, most ways from one neighbourhood
// to another were one straight line, through houses and rivers. Here the
// streets are cut into pieces of `step` metres, what runs through a wall is
// left out, and where two streets pass within `reach` metres of each other
// with nothing between, they are joined. free(x, z): room to stand there?
// A generator, as it is most of a second's work on a phone: it stops every
// few streets, and the graph is whole when it is done (inSlices).
export function* joinRoads(graph, roads, free, { step = 10, reach = 20 } = {}) {
  const squares = new Map(), at = (x, z) => Math.floor(x / reach) * 65536 + Math.floor(z / reach), points = []; // [x, z, street, node]
  const clear = ([ax, az], [bx, bz]) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az)) || 1;
    for (let k = 0; k <= n; k++) if (!free(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
    return true;
  };
  for (let id = 0; id < roads.length; id++) {
    const { p } = roads[id];
    let last = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[Math.max(0, i - 1)], [bx, bz] = p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / step) || 1;
      for (let k = i ? 1 : n; k <= n; k++) {
        const x = k === n ? bx : ax + ((bx - ax) * k) / n, z = k === n ? bz : az + ((bz - az) * k) / n;
        if (!free(x, z)) { last = null; continue; }
        const q = [x, z, id, graph.node([x, z])], key = at(x, z);
        if (last && clear(last, q)) graph.join(last[3], q[3]);
        last = q;
        points.push(q);
        if (!squares.has(key)) squares.set(key, []);
        squares.get(key).push(q);
      }
    }
    if (id % 8 === 7) yield;
  }
  // The nearest point of every other street within reach.
  const beside = (q) => {
    const near = new Map();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of squares.get(at(q[0] + i * reach, q[1] + j * reach)) || []) {
      if (o[2] === q[2] || o[3] === q[3]) continue;
      const d = (o[0] - q[0]) ** 2 + (o[1] - q[1]) ** 2, was = near.get(o[2]);
      if (d < reach * reach && (!was || d < was[0])) near.set(o[2], [d, o]);
    }
    return near;
  };
  // (joined where each is the other's nearest: not at every step along two streets side by side)
  const all = new Map();
  for (let i = 0; i < points.length; i++) {
    all.set(points[i], beside(points[i]));
    if (i % 64 === 63) yield;
  }
  for (let i = 0; i < points.length; i++) {
    const q = points[i];
    for (const [, o] of all.get(q).values()) if (o[2] > q[2] && all.get(o).get(q[2])?.[1] === q && clear(q, o)) graph.join(q[3], o[3]);
    if (i % 64 === 63) yield;
  }
  graph.index.clear(); // (only for adding more)
  graph.findParts();
}

// Runs a generator a few milliseconds at a time, then calls done.
export function inSlices(work, done, { ms = 4, wait = 30 } = {}) {
  const go = () => {
    const end = performance.now() + ms;
    while (performance.now() < end) if (work.next().done) { done(); return; }
    setTimeout(go, wait);
  };
  setTimeout(go, wait);
}
