// The all-1/4 size (?scale=quarter): the filled-in city (game/quarter-fill.js)
// on the map and the minimap. From afar it is one small picture of all Seoul
// (quarter/fill/map.png, tools/seoul-city/build_fill_map.py), fetched when the
// map is first opened; nearer, the 500 m tiles in view are fetched and drawn as
// shapes: woods, lanes, houses. Everything the map knows itself (streets,
// parks, the districts' buildings) goes on top.
const NEAR = 0.3; // px a metre (on a 1x screen) from which single houses are drawn
const MOST = 40; // tiles kept
const COLOR = { lawn: '#cfe8bc', wood: '#bfe3a8', lane: '#ffffff', house: '#e2d6c2', edge: '#d2c3aa' };
const LANES = [3.4, 3, 2.6, 1.7]; // (as in game/quarter-fill.js)

// A tile as paths, in metres from its corner.
export function tilePaths(data, index, Path = Path2D) {
  const out = { green: [new Path(), new Path()], lanes: LANES.map(() => new Path()), houses: new Path() };
  const line = (path, f, u) => {
    let x = f[1], z = f[2];
    path.moveTo(x * u, z * u);
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; path.lineTo(x * u, z * u); }
  };
  for (const f of data.g || []) { line(out.green[f[0]], f, index.laneUnit); out.green[f[0]].closePath(); }
  for (const f of data.r) line(out.lanes[f[0]], f, index.laneUnit);
  for (const f of data.b) { line(out.houses, f, index.unit); out.houses.closePath(); }
  return out;
}

export function createMapFill({ base, fetchJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u)))) }) {
  const tiles = new Map(); // key -> paths, or null while they come; the last used at the end
  let index = null, have = null, picture = null, asked = false;
  const waiting = new Set(); // who wants to be drawn again when something came
  const came = () => { const w = [...waiting]; waiting.clear(); for (const f of w) f(); };
  function start() {
    asked = true;
    fetchJson(base + 'index.json').then((j) => { index = j; have = new Set(j.tiles.map((t) => t.join('_'))); came(); }).catch(() => { asked = false; });
  }
  function look() { // the picture
    picture = new Image();
    picture.onload = came;
    picture.src = base + index.map.file;
  }
  function tile(key) {
    if (tiles.has(key)) { const t = tiles.get(key); tiles.delete(key); tiles.set(key, t); return t; }
    tiles.set(key, null);
    fetchJson(`${base}${key}.json`).then((d) => { tiles.set(key, tilePaths(d, index)); came(); }).catch(() => setTimeout(() => tiles.delete(key), 15000));
    return null;
  }
  // g: a 2d canvas; world (x, z) goes to (ox + x * k, oz + z * k) from where g
  // stands. box: [x0, z0, x1, z1] in view. again(): draw once more, something came.
  return function draw(g, { k, ox, oz, dpr = 1, box, again, far = true }) {
    if (!asked) start();
    if (!index) { waiting.add(again); return; }
    const near = k / dpr >= NEAR, T = index.tile, ready = [];
    let missing = !near;
    if (near) {
      for (let x = Math.floor(box[0] / T); x <= Math.floor(box[2] / T); x++) for (let z = Math.floor(box[1] / T); z <= Math.floor(box[3] / T); z++) {
        const key = x + '_' + z;
        if (!have.has(key)) continue;
        const t = tile(key);
        if (t) ready.push([x * T, z * T, t]); else missing = true;
      }
      for (const key of tiles.keys()) { if (tiles.size <= Math.max(MOST, ready.length * 2)) break; if (tiles.get(key)) tiles.delete(key); else break; }
    }
    if (missing && far) {
      if (!picture) look();
      const m = index.map;
      if (picture.complete && picture.naturalWidth) g.drawImage(picture, ox + m.x * k, oz + m.z * k, picture.naturalWidth * m.m * k, picture.naturalHeight * m.m * k);
    }
    if (missing) waiting.add(again);
    const each = (paint) => { for (const [x, z, t] of ready) { g.save(); g.transform(k, 0, 0, k, ox + x * k, oz + z * k); paint(t); g.restore(); } };
    each((t) => { g.fillStyle = COLOR.lawn; g.fill(t.green[0]); g.fillStyle = COLOR.wood; g.fill(t.green[1]); });
    g.lineCap = g.lineJoin = 'round';
    each((t) => { g.strokeStyle = COLOR.lane; t.lanes.forEach((p, i) => { g.lineWidth = Math.max(LANES[i], 1 / k); g.stroke(p); }); });
    each((t) => { g.fillStyle = COLOR.house; g.fill(t.houses); g.strokeStyle = COLOR.edge; g.lineWidth = 1 / k; g.stroke(t.houses); });
  };
}
