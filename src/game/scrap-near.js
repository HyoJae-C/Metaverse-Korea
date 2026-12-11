// Scrap collecting (고물 줍기, game/scrap.js): waits until you have been out
// on a street for a moment, then loads the piles, the handcart and the scrap
// yard's panel. Small on purpose: this is in the first download, they are not.

const WAIT = 6; // s on a street before it loads

// game: what createScrap needs (see game/scrap.js).
export function createScrapNear(game) {
  let scrap = null, loading = null, out = 0;
  const load = () => (loading ||= import('./scrap.js')
    .then(({ createScrap }) => (scrap = createScrap(game)))
    .catch((e) => { loading = null; console.warn('scrap', e); return null; }));
  return {
    // Every frame, after walking.
    update(p, dt) {
      if (scrap) { scrap.update(p, dt); return; }
      if (!loading && game.mode() === 'street' && (out += dt) > WAIT) load();
    },
    act: (p) => scrap?.act(p) || null,
    // My cart for the people near, with my walking (st.rc).
    send: (st) => scrap?.send(st),
    // Each other player, every frame: someone near pulling a loaded cart
    // loads this early, so their cart shows.
    peer(q, dt) {
      if (scrap) scrap.peer(q, dt);
      else if (q.target?.rc && !loading && game.mode() === 'street') load();
    },
    // The scrap yard's counter (inside the shop: it may be the first thing you do).
    openYard: () => load().then((s) => s?.openYard()),
    ui: { get open() { return !!scrap?.ui.open; }, close() { scrap?.ui.close(); } },
    state: () => scrap?.state() || null,
    nearest: (p) => scrap?.nearest(p) || null,
    load,
    get group() { return scrap?.group; },
    get loaded() { return !!scrap; },
  };
}
