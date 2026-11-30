// The bungeoppang truck on the street (core/bungeo-truck.js: out only while
// it snows, and only some of that time, in front of a different subway
// station each day). The truck itself (core/bungeo-truck-model.js) is
// downloaded the first time you come near it while it is out. A seller on
// its bed, two people already waiting, and two kinds of pastry to buy: a
// white paper bag in your hand (held 'food:bungeoppang').
//
// game: { scene, collision, makeNpc(name, look), randomLook(), signLang(),
// night(), snowing(), greet(npcs, p), look(pr, store), toast(msg),
// stationName(id), local(names), outText(station) } as getters where they
// change.
import { TRUCK_SPOTS, truckSpot, truckOut, truckPoint, truckFootprint, BUNGEO_STORE, BUNGEO_SELLER } from '../core/bungeo-truck.js';

const BUILD_NEAR = 160; // downloaded and built from this far off (m)
const SHOW_NEAR = 220; // drawn within this many metres
const STAFF_NEAR = 40; // its people from this close
const LOOK_NEAR = 1.7; // close enough to the counter to look at the pastries
const CHECK_MS = 1000; // is it out, and where? (not every frame)

export function createBungeoTruck(game) {
  // ?bungeo=2 puts it out at the third station whatever the weather (for
  // looking at it; nothing is saved).
  const pin = new URLSearchParams(globalThis.location?.search || '').get('bungeo');
  let pinned = pin != null && pin !== '' && TRUCK_SPOTS[Number(pin)] ? TRUCK_SPOTS[Number(pin)] : null;
  const S = { out: false, spot: null, built: null, loading: false, shown: false, checkedAt: 0, placed: null, told: false, t: 0 };
  // Each parking place blocks only while the truck is there.
  for (const spot of TRUCK_SPOTS) game.collision.add([{ p: truckFootprint(spot), low: true, off: () => !(S.out && S.spot === spot) }]);

  function build(m) {
    const b = m.buildBungeoTruck();
    b.group.visible = false;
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
    B.seller.ch.root.position.set(at.x, b.seller.y, at.z);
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

  // Each frame on the street.
  function update(dt, p) {
    const now = Date.now();
    if (now - S.checkedAt >= CHECK_MS) {
      S.checkedAt = now;
      const out = pinned ? true : truckOut(now, game.snowing());
      S.spot = pinned || truckSpot(now);
      if (out && !S.told) game.toast(game.outText(game.stationName(S.spot.station))); // (once each time it comes out)
      S.told = S.out = out;
    }
    if (!S.out) { hide(); return; }
    const d = Math.hypot(p.x - S.spot.x, p.z - S.spot.z);
    if (!S.built) {
      if (d < BUILD_NEAR && !S.loading) {
        S.loading = true;
        import('../core/bungeo-truck-model.js').then(build).catch(() => { S.loading = false; }); // (offline: try again later)
      }
      return;
    }
    const B = S.built;
    if (S.placed !== S.spot) place(S.spot);
    S.shown = d < SHOW_NEAR;
    B.b.group.visible = S.shown;
    const people = S.shown && d < STAFF_NEAR;
    for (const n of [B.seller, ...B.waiting]) {
      n.ch.root.visible = people;
      if (people) n.ch.animate(dt, 0); else n.tag.style.display = 'none';
    }
    if (!S.shown) return;
    const lang = game.signLang();
    if (lang !== B.lang) { B.lang = lang; B.b.setSignLang(lang); }
    B.b.setNight(game.night());
    if (d < 60) { S.t += dt; B.b.tick(S.t); }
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

  const near = (p) => S.out && S.shown && S.built && Math.hypot(p.x - S.spot.x, p.z - S.spot.z) < 40;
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
  const state = () => ({ out: S.out, station: S.spot?.station || null, spot: S.spot, built: !!S.built, shown: S.shown });

  const pinTo = (i) => { pinned = TRUCK_SPOTS[i] || null; S.checkedAt = 0; };

  return { update, here, actions, staffNear, state, pinTo };
}
