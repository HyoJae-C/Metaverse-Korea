// Metal detecting on top of Haneul Park (금속탐지 보물찾기, game/dig.js):
// waits until you come near the hill (or hold a detector anywhere), then loads the detector stall, the
// beeping and the digging. Small on purpose: this is in the first download,
// they are not.

const NEAR = 260; // m from the middle of the hill's top: load it

// game: what createDig needs (see game/dig.js), with `landmark` the map's
// `skypark` landmark (or none).
export function createDigNear(game) {
  let dig = null, loading = null;
  const l = game.landmark;
  const load = () => (loading ||= import('./dig.js')
    .then(({ createDig }) => (dig = createDig(game)))
    .catch((e) => { loading = null; console.warn('dig', e); return null; }));
  return {
    // Every frame, after walking.
    update(p, dt) {
      if (dig) { dig.update(p, dt); return; }
      if (l && !loading && game.mode() === 'street' && (game.heldKind === 'detector' || Math.hypot(p.x - l.x, p.z - l.z) < NEAR)) load();
    },
    act: (p) => dig?.act(p) || null,
    staffNear: () => dig?.staffNear() || [],
    ui: { get open() { return !!dig?.ui.open; }, close() { dig?.ui.close(); } },
    state: () => dig?.state() || null,
    survey: () => dig?.survey() || [],
    load: () => (l ? load().then((d) => !!d) : Promise.resolve(false)),
    get group() { return dig?.group; },
    get loaded() { return !!dig; },
  };
}
