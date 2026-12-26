// Han River parks laid straight on the street: no door, no room of their
// own. Their lawns, paths, trees and benches are the district's map; the
// riverside things (core/han-park.js: pier, kiosk, ramen machine, fish
// buyer, fishing spots, duck boats, food stalls) are built the first time
// you come near and set on the street at the park's `hanpark` landmark.
// You stay on the street the whole time: the same room, the same network,
// the map and everyone else see you where you are.
//
// What's built is turned into the street's metres (seats, the goods to look
// at, the fishing spots, the kiosk, the fish buyer, the ramen machine, the
// keep-out boxes), except the duck boats, which sail in the park's own
// metres (game/duck-boats.js uses `frame` to bring them out).
//
// Paving, the pier's boards and the embankment's edge where the railing
// opens are a little higher than the street: groundY says how high, so
// feet stand on them (they sank in, 2026-12-02). The park's lawn gets its
// grass picture when the park is built (core/han-lawn.js).
//
// game: { scene, landmarks, decks (map.decks: the base map's bridges), roads (map.roads: its footpaths), store(id), collision, makeNpc(name, opts),
// clerkName(), baitSeller(): { name, look } (the bait stall's old fisherman), me,
// signLang(), night(), greet(npcs, p), acts: { duck, mart, fish, sell, bait,
// ramen, look }, onVisit(store), onDouble() (the double spot just came on
// in the park you're in) } as getters where they change.

import { pointInPoly } from '../core/collision.js';

// (distances to the park's edge, its bounds: a long one like Yeouido's
// shore is drawn while you walk along it, not only near its middle)
const BUILD_NEAR = 200; // built from this far off (m)
const SHOW_NEAR = 260; // drawn within this many metres
const STAFF_NEAR = 80; // its clerk and stall sellers (about 20 meshes each) from close by (each)
const RAIL_V = 0.15; // the railing's line across the park (v, core/han-park.js)
const GAP_PAD = 1; // (m) more railing left out each side of a bridge
const WALK_Y = 0.06; // (world.js ROAD_Y.walk: a footpath's top)
const STEP_RAMP = 0.3; // (m) feet go up onto paving over this much, not in one jump

// A bridge of the base map (map.decks) that lands on the park's bank: leave
// its width out of the railing and keep the lamps, benches, beds, trees and
// bushes off its deck, or the railing walls the bridge off (Mapo and Wonhyo
// Bridges onto Yeouido did, 2026-11-15/16). decks: polygons in the park's
// own metres (u along the bank, v inland, 0 on it).
export function clearBridges(layout, decks) {
  const gaps = [];
  const onDeck = [];
  for (const d of decks) {
    const us = [];
    for (let i = 0; i < d.length; i++) {
      const [ax, az] = d[i], [bx, bz] = d[(i + 1) % d.length];
      if ((az - RAIL_V) * (bz - RAIL_V) <= 0 && az !== bz) us.push(ax + ((RAIL_V - az) / (bz - az)) * (bx - ax));
    }
    if (us.length < 2) continue;
    const [r0, r1] = layout.rail || [-Infinity, Infinity];
    if (Math.max(...us) < r0 || Math.min(...us) > r1) continue; // (a bridge farther along the line)
    gaps.push([Math.min(...us) - GAP_PAD, Math.max(...us) + GAP_PAD]);
    onDeck.push(d);
  }
  if (!gaps.length) return layout;
  const off = (q) => onDeck.some((d) => pointInPoly(q[0], q[1], d));
  const out = { ...layout, railGaps: [...(layout.railGaps || []), ...gaps] };
  for (const k of ['lamps', 'benches', 'beds', 'trees', 'bushes']) if (layout[k]) out[k] = layout[k].filter((q) => !off(q));
  return out;
}

// The top of what's under (x, z) in a park's metres, rising over STEP_RAMP
// towards each edge; 0 off them all. grounds: [x0, z0, x1, z1, top] boxes;
// paths: [ax, az, bx, bz, half width, top], a stretch of a footpath.
export function standY(grounds, x, z, paths = []) {
  let y = 0;
  const up = (d, top) => { if (d < STEP_RAMP) y = Math.max(y, top * (1 - Math.max(d, 0) / STEP_RAMP)); };
  for (const [x0, z0, x1, z1, top] of grounds || []) if (top > y) up(Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), top);
  for (const [ax, az, bx, bz, hw, top] of paths) {
    if (top <= y) continue;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    up(Math.hypot(x - ax - dx * t, z - az - dz * t) - hw, top);
  }
  return y;
}

export function createHanParks(game) {
  const parks = [];
  const seats = []; // its benches, steps and table stools, in the street's metres (main.js nearestSeat)
  for (const l of game.landmarks || []) {
    if (l.type !== 'hanpark') continue;
    const store = game.store(l.store);
    if (!store) continue;
    parks.push({ l, store, ox: l.x, oz: l.z, ry: l.ry || 0, k: l.k || 1, c: Math.cos(l.ry || 0), s: Math.sin(l.ry || 0), built: null, loading: false, here: null });
  }
  // The park's metres to the street's and back (k: the size it is drawn at, game/quarter-parks.js).
  const toWorld = (o, x, z) => [o.ox + (x * o.c + z * o.s) * o.k, o.oz + (z * o.c - x * o.s) * o.k];
  const toLocal = (o, x, z) => { const dx = (x - o.ox) / o.k, dz = (z - o.oz) / o.k; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
  const boundsOf = (o) => o.l.bounds || [-30, -45, 30, 20];
  const inBounds = (o, x, z) => {
    const [lx, lz] = toLocal(o, x, z), [x0, z0, x1, z1] = boundsOf(o);
    return lx > x0 && lx < x1 && lz > z0 && lz < z1;
  };
  // How far (x, z) is from the park (0 inside it).
  const away = (o, x, z) => {
    const [lx, lz] = toLocal(o, x, z), [x0, z0, x1, z1] = boundsOf(o);
    return Math.hypot(Math.max(x0 - lx, 0, lx - x1), Math.max(z0 - lz, 0, lz - z1)) * o.k;
  };
  const near = (n, p, r) => Math.hypot(p.x - n.ch.root.position.x, p.z - n.ch.root.position.z) < r;

  function build(o, m) {
    const decks = (game.decks || []).map((d) => d.map(([x, z]) => toLocal(o, x, z)));
    const b = m.buildHanPark(o.store, clearBridges(o.l.layout || {}, decks));
    const up = 0.045 * (1 - o.k); // (drawn small, its paving still lies over the footpaths)
    b.group.position.set(o.ox, up, o.oz);
    b.group.scale.setScalar(o.k);
    b.group.rotation.y = o.ry;
    // The lawn's grass picture over the street's plain green (its own shape, cut to the park).
    const greens = [];
    game.scene.traverse((g) => { if (g.isMesh && (g.name === 'grass' || g.name === 'park') && g.geometry?.attributes.position) greens.push(g); });
    const lawn = greens.length && m.buildLawn?.(greens, (x, z) => toLocal(o, x, z), boundsOf(o), '#' + greens[0].material.color.getHexString());
    if (lawn) { lawn.scale.y = 1 / o.k; lawn.position.y = -up / o.k; b.group.add(lawn); } // (its heights are the street's)
    // The footpaths across it (world.js draws them a few cm over the street).
    const [bx0, bz0, bx1, bz1] = boundsOf(o), paths = [];
    for (const r of game.roads || []) {
      if (r.bridge || (r.k !== 'walk' && !r.bike)) continue;
      const top = r.bike ? WALK_Y + 0.004 : WALK_Y;
      for (let i = 1; i < r.p.length; i++) {
        const [ax, az] = toLocal(o, ...r.p[i - 1]), [cx, cz] = toLocal(o, ...r.p[i]), pad = r.w / o.k;
        if (Math.max(ax, cx) < bx0 - pad || Math.min(ax, cx) > bx1 + pad || Math.max(az, cz) < bz0 - pad || Math.min(az, cz) > bz1 + pad) continue;
        paths.push([ax, az, cx, cz, r.w / 2 / o.k, top / o.k]);
      }
    }
    const grounds = o.k === 1 ? b.grounds : b.grounds.map(([x0, z0, x1, z1, top]) => [x0, z0, x1, z1, top + up / o.k]);
    game.scene.add(b.group);
    const W = (p) => p.map(([x, z]) => toWorld(o, x, z));
    // (the pier first: the river under it stops counting, its own fence still does)
    for (const d of b.decks) game.collision.addDeck(W(d));
    game.collision.add(b.colliders.map((c) => ({ p: W(c.p), low: !c.tall }))); // (the camera sees over railings, benches and stalls; not through the kiosk)
    for (const s of b.seats) {
      const [x, z] = toWorld(o, s.x, s.z);
      seats.push({ ...s, x, z, ry: s.ry + o.ry, stand: s.stand && toWorld(o, ...s.stand), street: true, hanpark: o.store.id });
    }
    const products = b.products.map((pr) => { const [x, z] = toWorld(o, pr.pos.x, pr.pos.z); return { ...pr, pos: pr.pos.clone().set(x, 0, z) }; });
    const fishing = b.fishing.map((f) => { const [x, z] = toWorld(o, f.x, f.z); return { x, z, get lucky() { return !!f.lucky; }, get double() { return !!f.double; }, get boost() { return f.boost || 0; } }; });
    const spot = (q) => { if (!q) return null; const [x, z] = toWorld(o, q.x, q.z); return { x, z }; };
    // The staff stand on the street itself (in its metres), like everyone else.
    const staff = (at, name, hideTag, look) => {
      const n = game.makeNpc(name, look);
      const [x, z] = toWorld(o, at.x, at.z);
      n.ch.root.position.set(x, standY(grounds, at.x, at.z, paths) * o.k, z);
      n.ch.root.rotation.y = at.ry + o.ry;
      if (hideTag) n.tag.style.visibility = 'hidden';
      n.tag.style.display = 'none';
      game.scene.add(n.ch.root);
      return n;
    };
    const clerkNpc = b.clerk ? staff(b.clerk, game.clerkName()) : null;
    const vendorNpcs = b.vendors.map((v) => staff(v, '', true));
    const baitWho = b.baitSeller && game.baitSeller?.();
    const baitNpc = baitWho ? staff(b.baitSeller, baitWho.name, false, baitWho.look) : null;
    o.built = {
      b, paths, grounds, clerkNpc, vendorNpcs, baitNpc, lang: undefined,
      // What the rest of the game sees while you're in it (main.js hanPark()).
      here: {
        store: o.store, hanRiver: true, street: true,
        fishing, fishBuy: spot(b.fishBuy), bait: spot(b.bait), ramen: spot(b.ramen), products,
        clerkNpc, vendors: b.vendors, vendorNpcs, baitNpc,
        ducks: b.ducks.length ? b.ducks : null, duckArea: b.duckArea, scene: b.group,
        river: { position: { y: 0.03 } }, // (the street's water, world.js)
        show: b.show, // (Ttukseom's drone show, or null)
        frame: { ry: o.ry, k: o.k, toWorld: (x, z) => toWorld(o, x, z), toLocal: (x, z) => toLocal(o, x, z) },
      },
    };
  }

  // Each frame on the street: build what's near, draw it from close by, keep
  // its clerk and sellers going.
  function update(dt, p) {
    for (const o of parks) {
      const d = away(o, p.x, p.z);
      if (!o.built) {
        if (d < BUILD_NEAR && !o.loading) {
          o.loading = true;
          import('../core/han-park.js').then((m) => build(o, m)).catch(() => { o.loading = false; }); // (offline: try again later)
        }
        continue;
      }
      const B = o.built, shown = d < SHOW_NEAR;
      B.b.group.visible = shown;
      for (const n of [B.clerkNpc, B.baitNpc, ...B.vendorNpcs]) if (n) {
        const close = d < STAFF_NEAR && near(n, p, STAFF_NEAR);
        n.ch.root.visible = close;
        if (close) n.ch.animate(dt, 0); else n.tag.style.display = 'none';
      }
      if (!shown) continue;
      const lang = game.signLang();
      if (lang !== B.lang) { B.lang = lang; B.b.setSignLang(lang); }
      B.b.setNight(game.night());
      B.b.tick(dt);
      // The double spot coming on while you're here: say so, once each time.
      const dbl = inBounds(o, p.x, p.z) && B.b.double;
      if (dbl && !B.dbl) game.onDouble?.();
      B.dbl = dbl;
      if (d < STAFF_NEAR && B.vendorNpcs.length) game.greet(B.vendorNpcs, p);
    }
    // Walking into one counts as a visit (quests, the daily list), once each time.
    const h = here(p), id = h?.store.id || null;
    if (id !== visiting) { visiting = id; if (h) game.onVisit?.(h.store); }
  }
  let visiting = null;
  // How high the ground is at (x, z) in the street's metres: the paving, the
  // pier, the embankment's edge of a park that's built, else 0.
  function groundY(x, z) {
    for (const o of parks) if (o.built && inBounds(o, x, z)) { const [lx, lz] = toLocal(o, x, z); return standY(o.built.grounds, lx, lz, o.built.paths) * o.k; }
    return 0;
  }
  // The park I'm standing in (or out on its water), as main.js sees it, or null.
  function here(p = game.me.root.position) {
    for (const o of parks) if (o.built && inBounds(o, p.x, p.z)) return o.built.here;
    return null;
  }
  // What there is to do where I stand, nearest kind first (game.acts makes
  // each action: the duck boats, the kiosk's counter, fishing, the fish
  // buyer, the ramen machine, the goods on the counters).
  function actions(p) {
    const h = here(p);
    if (!h) return [];
    const A = game.acts, out = [], at = (q, r) => q && Math.hypot(p.x - q.x, p.z - q.z) < r;
    const push = (a) => { if (a) out.push(a); };
    push(A.duck(p));
    if (h.store.kiosk && h.clerkNpc && near(h.clerkNpc, p, 3)) push(A.mart());
    if (h.fishing.some((f) => at(f, 1.8))) push(A.fish());
    if (at(h.fishBuy, 1.6)) push(A.sell());
    if (at(h.bait, 1.6)) push(A.bait?.());
    if (at(h.ramen, 1.8)) push(A.ramen());
    const goods = h.products.map((pr) => ({ pr, d: Math.hypot(p.x - pr.pos.x, p.z - pr.pos.z) })).filter((o) => o.d < 1.9).sort((a, b) => a.d - b.d);
    for (const { pr } of goods.slice(0, 3)) push(A.look(pr, h.store));
    return out;
  }
  // Its clerk and sellers' name tags and bubbles (main.js placeLabels).
  function staffNear(p) {
    const out = [];
    for (const o of parks) if (o.built) for (const n of [o.built.clerkNpc, o.built.baitNpc, ...o.built.vendorNpcs]) if (n && near(n, p, STAFF_NEAR)) out.push(n);
    return out;
  }
  // Where the parks are (the map, a taxi): store id → [x, z] of its middle.
  const spots = () => parks.map((o) => ({ id: o.store.id, x: o.ox, z: o.oz }));
  // How far (x, z) is from that park's edge (Infinity if there's none).
  const awayFrom = (id, p) => { const o = parks.find((q) => q.store.id === id); return o ? away(o, p.x, p.z) : Infinity; };
  return { parks, seats, update, here, groundY, actions, staffNear, spots, awayFrom, toWorld, toLocal };
}
