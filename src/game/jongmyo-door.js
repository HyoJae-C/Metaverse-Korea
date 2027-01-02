// Stands in for Jongmyo (game/jongmyo.js) until you come near: its people,
// cards and manners are downloaded on the way there, not at the start.
const LOAD = 400; // m: a taxi or the map can drop you right at the gate, so well before the wall

export function createJongmyoDoor(game, load = () => import('./jongmyo.js')) {
  const { at } = game;
  let jongmyo = null, asked = false, cameFromFar = false;
  return {
    act: (p) => jongmyo?.act(p) ?? null,
    hideLabels() { jongmyo?.hideLabels(); },
    update(p, dt, w, h, placeLabels) {
      if (!at) return;
      if (jongmyo) { jongmyo.update(p, dt, w, h, placeLabels); return; }
      if (Math.hypot(p.x - at[0], p.z - at[1]) > LOAD) { cameFromFar = true; return; }
      if (asked) return;
      asked = true;
      load().then((m) => { jongmyo = m.createJongmyo(game, cameFromFar); }, () => { asked = false; });
    },
  };
}
