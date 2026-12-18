// Modu Archery Field (모두 양궁장) in Ttukseom Han River Park: waits for you
// to come near, then loads the field and its game (game/recurve-field.js).
// Small on purpose: this is in the first download, the field is not.

const LOAD = 240; // m: build it

// game: { scene, collision, spot: the map's 'recurve' landmark { x, z, ry },
//   camera, me, wallet, sfx, cloud(), mode(), toast(m), send(m): a net emote
//   to everyone near, myId(), nameOf(id), makeNpc(name, look) }.
export function createRecurveNear(game) {
  const s = game.spot;
  let field = null, loading = null;
  const load = () => (loading ||= import('./recurve-field.js')
    .then(({ createRecurveField }) => (field = createRecurveField(game)))
    .catch((e) => { loading = null; console.warn('archery field', e); return null; }));
  return {
    // Every frame on the street (and while playing).
    update(p, dt) {
      if (!s) return;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (field) field.update(d, dt);
      else if (d < LOAD && game.mode() === 'street') load();
    },
    camera(dt) { field?.camera(dt); },
    get playing() { return !!field?.playing; },
    state: () => field?.state() || null,
    // Someone's rcv: emote (their session, their arrows, an invitation).
    // Unheard until the field is built: far away nobody sees those arrows.
    hear(id, e, name, ch) {
      if (typeof e !== 'string' || !e.startsWith('rcv:')) return false;
      field?.hear(id, e, name, ch);
      return true;
    },
    gone(id) { field?.gone(id); },
    act(p) { return field && game.mode() === 'street' ? field.act(p) : null; },
  };
}
