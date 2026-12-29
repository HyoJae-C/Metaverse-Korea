// Running straight back, toward the camera: after a moment the view comes
// round behind you, so you see where you're going (Yozi 2026-12-29). Before
// this the camera only backed away, and you ran blind for as long as you
// held the stick back. Walking back still doesn't turn it (to look at your
// own face, or step back from a counter), nor does a short dash.
//
// While the view swings you keep running the same way on the ground. Then
// the stick is still held back, but the view is behind you: until it's let go
// or pushed forward again, back counts as forward, and its left and right are
// the new view's left and right. So nothing flips under the thumb.
const PULL = 2.6; // stick this far from forward (radians) or more: straight back
const SIDE = Math.PI / 2; // nearer to forward than this: an ordinary push again
const AFTER = 0.35; // s of running back before the view starts to turn
const FASTEST = 2.6; // radians a second in the middle of the turn (a half turn: about 1.7 s)
const DONE = 0.05;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// The stick's angle with back folded onto forward (left and right stay).
const folded = (sa) => (Math.abs(sa) > SIDE ? Math.sign(sa) * (Math.PI - Math.abs(sa)) : sa);

export function createTurnBack({ cam, moveRef }) {
  let state = 'idle', t = 0, speed = 0, way = 0, dir = 1, heldAt = 0;
  const idle = () => { state = 'idle'; t = 0; speed = 0; return state; };
  return {
    get state() { return state; },
    // Each frame, before you move. mx, my: the stick; fast: running or
    // riding; can: the everyday view; dragged: the player is turning the
    // view; steers: the stick turns the view (phones, game/touch-steer.js).
    // Sets moveRef.yaw while it is at work.
    update(dt, { mx, my, fast, can, dragged, steers }) {
      if (!can || Math.hypot(mx, my) < 0.05) return idle();
      const sa = Math.atan2(mx, my);
      if (state === 'idle') {
        t = fast && !dragged && Math.abs(sa) > PULL ? t + dt : 0;
        if (t < AFTER) return state;
        state = 'turning';
        way = moveRef.yaw - sa; // the way you run on the ground
        dir = Math.sign(wrap(way - cam.yaw)) || 1;
      }
      if (Math.abs(sa) < SIDE) return idle(); // (forward or to the side: as ever)
      if (state === 'turning') {
        let left = wrap(way + folded(sa) - cam.yaw);
        if (Math.abs(left) > SIDE) left = dir * Math.abs(left) + (Math.sign(left) !== dir ? dir * 2 * (Math.PI - Math.abs(left)) : 0); // (one way round, even straight behind)
        if (dragged) return Math.abs(left) < SIDE ? (state = 'behind') : idle();
        speed = Math.min(FASTEST, speed + FASTEST * 3 * dt, Math.abs(left) * 4 + 0.1); // (eased in and out)
        if (Math.abs(left) <= Math.max(DONE, speed * dt)) { state = 'behind'; cam.yaw += left; heldAt = sa; } else cam.yaw += Math.sign(left) * speed * dt;
      } else if (steers || dragged || Math.abs(wrap(sa - heldAt)) > 0.3) {
        way = cam.yaw - folded(sa); // (where the stick points in the new view)
        heldAt = sa;
      }
      moveRef.yaw = way + sa;
      return state;
    },
  };
}
