// Modu Archery Range (모두 활터) at the foot of Inwangsan: waits for you to
// come near, then loads the range and its game (game/archery-range.js).
// Small on purpose: this is in the first download, the range is not.

const LOAD = 260; // m: build it

// game: { scene, collision, spot: the map's 'archery' landmark { x, z, ry },
//   camera, me, wallet, sfx, cloud(), mode(), toast(m), send(m): a net
//   emote to everyone, makeNpc(name, look) }.
export function createArcheryNear(game) {
  const s = game.spot;
  let range = null, loading = null;
  const load = () => (loading ||= import('./archery-range.js')
    .then(({ createArcheryRange }) => (range = createArcheryRange(game)))
    .catch((e) => { loading = null; console.warn('archery range', e); return null; }));
  return {
    // Every frame on the street (and while playing).
    update(p, dt) {
      if (!s) return;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (range) range.update(d, dt);
      else if (d < LOAD && game.mode() === 'street') load();
    },
    camera(dt) { range?.camera(dt); },
    get playing() { return !!range?.playing; },
    state: () => range?.state() || null,
    // Someone's arch: emote (their round, their arrows). Unheard until the
    // range is built: far away nobody sees those arrows anyway.
    hear(id, e, name, ch) {
      if (typeof e !== 'string' || !e.startsWith('arch:')) return false;
      range?.hear(id, e, name, ch);
      return true;
    },
    staffNear: () => range?.staffNear() || [],
    act(p) { return range && game.mode() === 'street' ? range.act(p) : null; },
  };
}
