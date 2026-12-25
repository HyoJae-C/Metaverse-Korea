// The bungeoppang truck on the street (core/bungeo-truck.js: out some of the
// time in winter or in the snow, in front of a different subway station
// each day). It drives up to its place and parks, and drives away when its
// time is over. The truck itself (core/bungeo-truck-model.js) is
// downloaded the first time you come near it while it is out. A seller on
// its bed, two people already waiting, and two kinds of pastry to buy: a
// white paper bag in your hand (held 'food:bungeoppang').
//
// game: { scene, collision, makeNpc(name, look), randomLook(), signLang(),
// night(), weather(), season(), greet(npcs, p), look(pr, store), toast(msg),
// stationName(id), local(names), outText(station) } as getters where they
// change.
import { TRUCK_SPOTS, truckSpot, truckOut, truckPoint, truckFootprint, BUNGEO_STORE, BUNGEO_SELLER } from '../core/bungeo-truck.js';
import { PEOPLE_K } from '../core/world-scale.js';

const BUILD_NEAR = 160; // downloaded and built from this far off (m)
const SHOW_NEAR = 220; // drawn within this many metres
const STAFF_NEAR = 40; // its people from this close
const LOOK_NEAR = PEOPLE_K === 1 ? 1.7 : 1.1; // close enough to the counter to look at the pastries
const CHECK_MS = 1000; // is it out, and where? (not every frame)
const DRIVE_MAX = 60; // it drives up from at most this far (m), in a straight line
const ARRIVE_S = 9, LEAVE_S = 7; // seconds to drive in and park, and to drive away

export function createBungeoTruck(game) {
  // ?bungeo=2 puts it out at the third station whatever the weather (for
  // looking at it; nothing is saved).
  const pin = new URLSearchParams(globalThis.location?.search || '').get('bungeo');
  let pinned = pin != null && pin !== '' && TRUCK_SPOTS[Number(pin)] ? TRUCK_SPOTS[Number(pin)] : null;
  const S = { out: false, spot: null, built: null, loading: false, shown: false, checkedAt: 0, placed: null, coming: null, going: null, t: 0 };
  // Each parking place blocks only while the truck is there.
  for (const spot of TRUCK_SPOTS) game.collision.add([{ p: truckFootprint(spot), low: true, off: () => !(S.out && S.spot === spot && !S.coming) }]);

  function build(m) {
    const b = m.buildBungeoTruck();
    b.group.visible = false;
    b.group.scale.setScalar(PEOPLE_K);
    game.scene.add(b.group);
    const person = (name, look) => {
      const n = game.makeNpc(name, look);
      n.ch.root.visible = false;
      n.tag.style.display = 'none';
      game.scene.add(n.ch.root);
      return n;
    };
    const seller = person('🐟 ' + game.local(BUNGEO_SELLER), { ...game.randomLook(), hair: 'black', head: 'cap' });
    const waiting = b.waiting.map(() => person(''));
    for (const n of waiting) n.tag.style.visibility = 'hidden';
    S.built = { b, seller, waiting, lang: undefined };
  }

  // The truck, its people and where you buy, moved to today's station.
  function place(spot) {
    const B = S.built, { b } = B;
    b.group.position.set(spot.x, 0, spot.z);
    b.group.rotation.y = spot.ry;
    const at = truckPoint(spot, b.seller.x, b.seller.z);
    B.seller.ch.root.position.set(at.x, b.seller.y * PEOPLE_K, at.z);
    B.seller.ch.root.rotation.y = spot.ry;
    B.seller.labelY = 1.5 + b.seller.y;
    b.waiting.forEach((w, i) => {
      const q = truckPoint(spot, w.x, w.z);
      B.waiting[i].ch.root.position.set(q.x, 0, q.z);
      B.waiting[i].ch.root.rotation.y = spot.ry + Math.PI - 0.5 + i * 0.25; // (looking at the irons)
    });
    B.products = b.products.map((pr) => { const q = truckPoint(spot, pr.x, pr.z); return { product: pr.product, pos: { x: q.x, z: q.z } }; });
    B.vendors = [{ ...at, ry: spot.ry, stall: b.seller.stall }];
    S.placed = spot;
  }

  // The way it drives in and out: a straight line to its place, from the
  // direction with the longest clear run (a road, an open square), found by
  // looking round the place. { a: the line's angle, run: metres }.
  function clearWay(spot) {
    let best = null;
    for (let k = 0; k < 16; k++) {
      const a = spot.ry + Math.PI / 2 + Math.PI + k * Math.PI / 8; // (first: from straight behind it)
      let run = 0;
      for (let d = 4.5 * PEOPLE_K; d <= DRIVE_MAX; d += 1.5) {
        if (game.collision.blocked(spot.x + Math.sin(a) * d, spot.z + Math.cos(a) * d, 1.2 * PEOPLE_K)) break;
        run = d;
      }
      if (!best || run > best.run + 0.1) best = { a, run };
    }
    return best;
  }
  // Driving up to its place (dir -1), or away from it (dir 1): { way, t, dur }.
  const drive = (spot, dir) => { const way = clearWay(spot); return way.run >= 8 ? { spot, dir, way, t: 0, dur: dir < 0 ? ARRIVE_S : LEAVE_S } : null; };
  const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
  // Where it is on its drive: slowing in and turning into its place at the
  // end; turning out and speeding away.
  function driveStep(D) {
    const u = Math.min(1, D.t / D.dur), far = D.dir < 0 ? (1 - u) ** 2 : u * u, dist = D.way.run * far;
    // (its nose points +x: driving in it heads for the place, driving away from it)
    const heading = D.dir < 0 ? D.way.a + Math.PI / 2 : D.way.a - Math.PI / 2;
    const near = Math.min(1, dist / 7); // (the last 7 m: turning between the line and its parking place)
    const g = S.built.b.group;
    g.position.set(D.spot.x + Math.sin(D.way.a) * dist, Math.abs(Math.sin(D.t * 9)) * 0.015, D.spot.z + Math.cos(D.way.a) * dist);
    g.rotation.y = turnTo(D.spot.ry, heading, near * near * (3 - 2 * near));
  }

  // Each frame on the street.
  function update(dt, p) {
    const now = Date.now();
    if (now - S.checkedAt >= CHECK_MS) {
      const first = !S.started;
      S.started = true;
      S.checkedAt = now;
      const out = pinned ? true : truckOut(now, game.weather(), game.season());
      const spot = pinned || truckSpot(now);
      const came = out && (!S.out || spot !== S.spot), left = S.out && (!out || spot !== S.spot);
      // (seen coming and going only once the game is running: at the start it is just there, or not)
      if (left && !first && S.built && S.shown && !S.going && !S.coming) S.going = drive(S.spot, 1);
      if (came) {
        game.toast(game.outText(game.stationName(spot.station))); // (once each time it comes out)
        S.coming = first ? null : drive(spot, -1);
      }
      S.out = out; S.spot = spot;
    }
    const B = S.built;
    // Driving away from where it was (its people are in the cab).
    if (S.going && B) {
      const G = S.going;
      G.t += dt;
      for (const n of [B.seller, ...B.waiting]) { n.ch.root.visible = false; n.tag.style.display = 'none'; }
      if (G.t >= G.dur) { S.going = null; B.b.group.visible = false; S.shown = false; S.placed = null; }
      else { driveStep(G); B.b.group.visible = true; return; }
    }
    if (!S.out) { hide(); return; }
    const d = Math.hypot(p.x - S.spot.x, p.z - S.spot.z);
    if (!B) {
      if (d < BUILD_NEAR && !S.loading) {
        S.loading = true;
        import('../core/bungeo-truck-model.js').then(build).catch(() => { S.loading = false; }); // (offline: try again later)
      }
      if (S.coming) { S.coming.t += dt; if (S.coming.t >= S.coming.dur) S.coming = null; } // (it arrives whether or not anyone watches)
      return;
    }
    if (S.placed !== S.spot) place(S.spot);
    S.shown = d < SHOW_NEAR;
    B.b.group.visible = S.shown;
    if (S.coming) {
      S.coming.t += dt;
      if (S.coming.t >= S.coming.dur) { S.coming = null; place(S.spot); }
      else driveStep(S.coming);
    }
    const people = S.shown && d < STAFF_NEAR && !S.coming; // (they are there once it has parked)
    for (const n of [B.seller, ...B.waiting]) {
      n.ch.root.visible = people;
      if (people) n.ch.animate(dt, 0); else n.tag.style.display = 'none';
    }
    if (!S.shown) return;
    const lang = game.signLang();
    if (lang !== B.lang) { B.lang = lang; B.b.setSignLang(lang); }
    B.b.setNight(game.night());
    if (d < 60) { S.t += dt; B.b.tick(S.t, !S.coming); }
    if (people) game.greet([B.seller], p);
  }
  function hide() {
    if (!S.shown && !S.built?.b.group.visible) return;
    S.shown = false;
    const B = S.built;
    if (!B) return;
    B.b.group.visible = false;
    for (const n of [B.seller, ...B.waiting]) { n.ch.root.visible = false; n.tag.style.display = 'none'; }
  }

  const near = (p) => S.out && S.shown && S.built && !S.coming && !S.going && Math.hypot(p.x - S.spot.x, p.z - S.spot.z) < 40;
  // The truck beside me, as main.js sees a market (the seller who thanks
  // you: main.js sellerOf), or null.
  const here = (p) => (near(p) ? { store: BUNGEO_STORE, vendors: S.built.vendors, vendorNpcs: [S.built.seller] } : null);
  // The pastries at the counter I'm standing at (nearest first).
  function actions(p) {
    if (!near(p)) return [];
    return S.built.products.map((pr) => ({ pr, d: Math.hypot(p.x - pr.pos.x, p.z - pr.pos.z) })).filter((q) => q.d < LOOK_NEAR).sort((a, b) => a.d - b.d).map(({ pr }) => game.look(pr, BUNGEO_STORE));
  }
  // Its people's name tags and bubbles (main.js placeLabels).
  const staffNear = () => (S.shown && S.built?.seller.ch.root.visible ? [S.built.seller, ...S.built.waiting] : []);
  // (for the tests and ?debug)
  const state = () => ({ out: S.out, station: S.spot?.station || null, spot: S.spot, built: !!S.built, shown: S.shown, coming: S.coming && +S.coming.t.toFixed(1), going: S.going && +S.going.t.toFixed(1) });

  const pinTo = (i) => { pinned = TRUCK_SPOTS[i] || null; S.checkedAt = 0; };

  return { update, here, actions, staffNear, state, pinTo };
}
