// The Christmas markets on the street (core/xmas-market.js: where, and the
// weeks they are out). In season the booths, the tree and the carousel
// stand day and night, and the reindeer carousel turns all day with kids on
// it (Yozi 2026-12-06: always turning; free: sit on a reindeer to ride).
// From the game's sunset to ten at night the shutters go up, the sellers
// come and the lights and the tree are lit. The market itself
// (core/xmas-market-model.js) is downloaded the first time you come near one
// in season.
//
// game: { scene, collision, seats (the street's seat list), makeNpc(name,
// look), randomLook(), signLang(), night(), greet(npcs, p), look(pr, store),
// toast(msg), text(key), local(names), onVisit(store), me, seated } as
// getters where they change.
import { PEOPLE_K } from '../core/world-scale.js';
import { shrinkSite } from '../core/shrink-site.js';
import { MARKET_SITES, marketSeason, marketOpenHour } from '../core/xmas-market.js';

const BUILD_NEAR = 200; // downloaded and built from this far off (m)
const SHOW_NEAR = 280; // drawn within this many metres (the tree is seen from Cheonggye Plaza)
const STAFF_NEAR = 35; // sellers and visitors from this close
const STAFF_MAX = 6; // and no more than this many at once
const LOOK_NEAR = PEOPLE_K === 1 ? 1.6 : 1; // close enough to a counter to look at its goods
const VISIT_NEAR = 30; // into the market: that counts as having been there
const NOTE_NEAR = 70; // close enough to be told it is open (or opens at sunset)
const TURN = 0.45; // the carousel's speed (rad/s): a turn in about 14 s
const KIDS = [0, 3, 5]; // reindeer that already have a rider (a place is never empty)
const AWAY = 1e7; // a seat put out of reach while its market is away

// The market at the street's size (core/shrink-site.js): what is drawn, and
// every spot the game asks it for.
function shrunk(site, b) {
  const S = shrinkSite(site.at);
  if (S.k === 1) return b;
  S.group(b.group);
  for (const pr of b.products) [pr.pos.x, pr.pos.z] = S.point(pr.pos.x, pr.pos.z);
  for (const v of b.vendors) [v.x, v.z] = S.point(v.x, v.z);
  const { horseAt } = b;
  return { ...b, colliders: b.colliders.map(S.poly), horseAt: (...a) => { const h = horseAt(...a), [x, z] = S.point(h.x, h.z); return { ...h, x, z, y: h.y * S.k }; } };
}

export function createXmasMarket(game) {
  // ?xmas=1: in season whatever the date; ?xmas=open: and open whatever the
  // hour (for looking at it; nothing is saved).
  const pin = new URLSearchParams(globalThis.location?.search || '').get('xmas');
  const sites = MARKET_SITES.map((site) => ({ site, built: null, loading: false, shown: false, season: false, open: false, turn: 0, t: 0, noted: null, at: false, seats: [] }));

  function build(o, m) {
    const b = shrunk(o.site, m.buildXmasMarket(o.site));
    b.group.visible = false;
    game.scene.add(b.group);
    // (they block only in season: `off` in core/collision.js)
    game.collision.add(b.colliders.map((p) => ({ p, low: true, off: () => !o.season })));
    const person = (name, look) => {
      const n = game.makeNpc(name, look);
      n.ch.root.visible = false;
      n.tag.style.display = 'none';
      game.scene.add(n.ch.root);
      return n;
    };
    const sellerName = '🎄 ' + game.local(m.XMAS_SELLER);
    const sellers = b.vendors.map((v) => {
      const n = person(sellerName, { ...game.randomLook(), head: 'beanie' });
      n.ch.root.position.set(v.x, 0, v.z);
      n.ch.root.rotation.y = v.ry;
      return n;
    });
    // Visitors at every other counter, looking at the goods.
    const visitors = b.products.filter((_, i) => i % 2 === 0).map((pr, i) => {
      const n = person('');
      n.tag.style.visibility = 'hidden';
      const v = b.vendors[b.products.indexOf(pr)];
      const side = i % 2 ? 1.25 : -1.25, c = Math.cos(v.ry), s = Math.sin(v.ry); // (to one side: the middle of the counter is yours)
      n.ch.root.position.set(pr.pos.x + (side * c - 0.3 * s) * PEOPLE_K, 0, pr.pos.z - (side * s + 0.3 * c) * PEOPLE_K);
      n.ch.root.rotation.y = v.ry + Math.PI;
      return n;
    });
    const kids = KIDS.map(() => { const n = person(''); n.tag.style.visibility = 'hidden'; return n; });
    // The free reindeer as seats on the street (moved round with the carousel).
    o.seats = [];
    for (let i = 0; i < b.horses; i++) {
      if (KIDS.includes(i)) continue;
      const seat = { x: AWAY, z: AWAY, y: 0, ry: 0, stand: [AWAY, AWAY], street: true, xmas: o.site.id, horse: i, reach: 0.4 };
      o.seats.push(seat);
      game.seats.push(seat);
    }
    o.built = { b, sellers, visitors, kids, lang: undefined, store: b.store };
  }

  // The seats and the kids where the reindeer are now.
  function placeRiders(o, people) {
    const B = o.built, C = { at: shrinkSite(o.site.at).point(...o.site.carousel.at), r: o.site.carousel.r * PEOPLE_K };
    for (const seat of o.seats) {
      if (!o.season) { seat.x = seat.z = AWAY; seat.stand = [AWAY, AWAY]; continue; }
      const h = B.b.horseAt(seat.horse, o.turn, o.t);
      seat.x = h.x; seat.z = h.z; seat.y = h.y; seat.ry = h.ry;
      const dx = h.x - C.at[0], dz = h.z - C.at[1], dl = Math.hypot(dx, dz) || 1;
      seat.stand = [C.at[0] + (dx / dl) * (C.r + 0.8 * PEOPLE_K), C.at[1] + (dz / dl) * (C.r + 0.8 * PEOPLE_K)]; // (off the deck beside it)
      if (game.seated === seat) { // riding: carried round with it
        game.me.root.position.set(h.x, h.y, h.z);
        game.me.root.rotation.y = h.ry;
      }
    }
    KIDS.forEach((k, i) => {
      const n = B.kids[i], h = B.b.horseAt(k, o.turn, o.t);
      n.ch.root.visible = people;
      if (!people) { n.tag.style.display = 'none'; return; }
      n.ch.root.position.set(h.x, h.y, h.z);
      n.ch.root.rotation.y = h.ry;
    });
  }

  // Each frame on the street.
  function update(dt, p) {
    const now = Date.now();
    const hourOpen = pin === 'open' || marketOpenHour(now);
    for (const o of sites) {
      o.season = pin === '1' || pin === 'open' || pin === o.site.id || marketSeason(o.site, now);
      const d = Math.hypot(p.x - o.site.at[0], p.z - o.site.at[1]);
      if (!o.season) { hide(o); continue; }
      if (!o.built) {
        if (d < BUILD_NEAR && !o.loading) {
          o.loading = true;
          import('../core/xmas-market-model.js').then((m) => build(o, m)).catch(() => { o.loading = false; }); // (offline: try again later)
        }
        continue;
      }
      const B = o.built;
      o.open = hourOpen;
      o.shown = d < SHOW_NEAR;
      B.b.group.visible = o.shown;
      if (!o.shown) { hide(o); continue; }
      o.turn += TURN * dt; o.t += dt; // (turning day and night)
      const near = d < STAFF_NEAR + 10, people = o.open && near;
      if (d < 90 || game.seated?.xmas === o.site.id) B.b.spin(o.turn, o.t);
      placeRiders(o, near);
      // The nearest few sellers and visitors (each is about 20 meshes).
      const crowd = people ? [...B.sellers, ...B.visitors].map((n) => [n, Math.hypot(p.x - n.ch.root.position.x, p.z - n.ch.root.position.z)]).filter(([, dd]) => dd < STAFF_NEAR).sort((a, b) => a[1] - b[1]).slice(0, STAFF_MAX).map(([n]) => n) : [];
      for (const n of [...B.sellers, ...B.visitors]) {
        const close = crowd.includes(n);
        n.ch.root.visible = close;
        if (close) n.ch.animate(dt, 0); else n.tag.style.display = 'none';
      }
      if (near) for (const n of B.kids) n.ch.animate(dt, 0, true);
      const lang = game.signLang();
      if (lang !== B.lang) { B.lang = lang; B.b.setSignLang(lang); }
      B.b.setOpen(o.open);
      B.b.setLit(o.open ? Math.max(0.45, game.night()) : 0);
      // Told once as you come near: open now, or opens at sunset.
      if (d < NOTE_NEAR && o.noted !== o.open) { o.noted = o.open; game.toast(game.text(o.open ? 'xmas.open' : 'xmas.shut')); }
      // Walking into an open market is the visit (a "visit …" mission).
      const at = o.open && d < VISIT_NEAR;
      if (at !== o.at) { o.at = at; if (at) game.onVisit?.(B.store); }
      if (people) game.greet(B.sellers.filter((n) => n.ch.root.visible), p);
    }
  }
  function hide(o) {
    if (o.built && game.seated?.xmas === o.site.id && !o.season) return; // (never pulled from under a rider)
    o.shown = false;
    const B = o.built;
    if (!B) return;
    B.b.group.visible = false;
    for (const n of [...B.sellers, ...B.visitors, ...B.kids]) { n.ch.root.visible = false; n.tag.style.display = 'none'; }
    if (!o.season) for (const seat of o.seats) { seat.x = seat.z = AWAY; seat.stand = [AWAY, AWAY]; }
  }

  const openNear = (o, p) => o.built && o.shown && o.open && Math.hypot(p.x - o.site.at[0], p.z - o.site.at[1]) < 60;
  // The market around me, as main.js sees a market (the seller who thanks
  // you: main.js sellerOf), or null.
  function here(p) {
    for (const o of sites) if (openNear(o, p)) return { store: o.built.store, vendors: o.built.b.vendors, vendorNpcs: o.built.sellers };
    return null;
  }
  // The goods on the counter I'm standing at (nearest first).
  function actions(p) {
    const out = [];
    for (const o of sites) {
      if (!openNear(o, p)) continue;
      const near = o.built.b.products.map((pr) => ({ pr, d: Math.hypot(p.x - pr.pos.x, p.z - pr.pos.z) })).filter((q) => q.d < LOOK_NEAR).sort((a, b) => a.d - b.d);
      for (const { pr } of near.slice(0, 1)) out.push(game.look(pr, o.built.store));
    }
    return out;
  }
  // Its people's name tags and bubbles (main.js placeLabels).
  const staffNear = () => sites.flatMap((o) => (o.built && o.shown ? o.built.sellers.filter((n) => n.ch.root.visible) : []));
  // (for the tests and ?debug)
  const state = () => sites.map((o) => ({ id: o.site.id, season: o.season, open: o.open, built: !!o.built, shown: o.shown, turn: +o.turn.toFixed(2) }));

  return { update, here, actions, staffNear, state };
}
