// Rolling a gaming chair round your home (Yozi 2026-11-29): sat in a chair
// on wheels (seat.roll, core/furniture.js furnitureSeats), the stick rolls
// the chair along with you in it instead of getting up, and the chair turns
// to face where it goes. In a home only (a shop's sample doesn't roll): your
// own, or a friend's you're visiting (Yozi 2026-12-01). Getting up (the
// Stand button) leaves the chair where you rolled it: saved like a piece you
// carried in your home; in a friend's, their game saves it when it sees you
// get up (peer below). Others in the room see it go with you (the "wc"
// flag). Downloaded the first time you sit in one, or see someone roll one.
import { CollisionMap } from '../core/collision.js';
import { furnitureCollider, rolls } from '../core/furniture.js';

export const ROLL_SPEED = 2.2; // m/s at full stick (walking indoors is 4.2)
const TURN = 7; // how quickly the chair swings round to where it goes
const CHAIR_R = 0.38; // the base on its wheels, from the middle
const WALL = 0.45; // kept this far off the room's edge
const KICK_RATE = 1.2; // foot pushes a second (both feet) at full speed (halved from 2.4: too busy, Yozi 2026-11-30)

// Pushing along with the feet (Yozi 2026-11-29): sat, each foot in turn
// reaches forward to the floor (knee straightening) and pulls back under the
// seat, the other half a stroke behind. Bone offsets laid over the sitting
// clip (core/model-pack.js setMoves); t the stroke's angle, amp 0 still .. 1.
export function kickPose(t, amp) {
  const l = Math.sin(t), r = Math.sin(t + Math.PI);
  return {
    legL: [0.18 * l * amp, 0, 0], kneeL: [(0.55 * l - 0.1) * amp, 0, 0],
    legR: [0.18 * r * amp, 0, 0], kneeR: [(0.55 * r - 0.1) * amp, 0, 0],
    spine: [0.06 * amp, 0, 0], // leaning in a little to push
  };
}

// Turn a toward b by at most k of the way (the short way round).
export function turnToward(a, b, k) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * Math.min(1, k);
}

// The chair's place as sent to others ("x,z,ry", to the centimetre), and read back.
const r2 = (v) => Math.round(v * 100) / 100;
export const spotOf = (it) => `${r2(it.x)},${r2(it.z)},${r2(it.ry)}`;
export function parseSpot(v) {
  if (typeof v !== 'string' || v.length > 40) return null;
  const [x, z, ry, up] = v.split(',');
  const n = [x, z, ry].map(Number);
  if (!n.every(Number.isFinite) || n.some((a) => Math.abs(a) > 100)) return null;
  return { x: n[0], z: n[1], ry: n[2], up: up === 'up' };
}
function setChair(it, x, z, ry) {
  it.x = x; it.z = z; it.ry = ry;
  it.mesh.position.x = x; it.mesh.position.z = z;
  it.mesh.rotation.y = ry;
}

export function createChairRoll(game) {
  let col = null, moved = false, off = null; // off: me from the chair's middle, in its own frame
  const feet = { t: 0, amp: 0 }; // my kicking (kickPose)
  let spot = null, upUntil = 0; // where I left the chair, sent for a moment after getting up (state)
  let posed = false;
  const peers = new Map(); // a player (core/players.js) -> { it, ox, oz, x, z, t, amp }

  // Feet going at pace k (0..1) this frame: the stroke speeds up and dies out.
  function kick(f, k, dt) {
    f.amp += (Math.min(1, k) - f.amp) * Math.min(1, dt * 6);
    f.t += dt * KICK_RATE * Math.PI * 2 * Math.max(0.35, f.amp);
  }
  function unpose() {
    if (posed) game.me.setMoves?.(null);
    posed = false; feet.amp = 0;
  }

  // The chair under me, when it may roll: my own home, not decorating.
  function myChair() {
    const piece = game.seated?.roll?.piece, home = game.home;
    if (!piece || !home || home.editing || home.carry || !home.items.includes(piece) || !piece.mesh) return null;
    return piece;
  }
  // Me (or someone) relative to the chair: right and front in its frame.
  const frameOf = (it, x, z) => { const c = Math.cos(it.ry), s = Math.sin(it.ry), dx = x - it.x, dz = z - it.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const fromFrame = (it, lx, lz) => { const c = Math.cos(it.ry), s = Math.sin(it.ry); return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; };

  function begin(it) {
    // Everything but this chair blocks it (walls, the other pieces).
    col = new CollisionMap(game.home.built.colliders.concat(game.home.items.filter((o) => o !== it).map(furnitureCollider).filter(Boolean)));
    const p = game.me.root.position;
    off = frameOf(it, p.x, p.z);
  }

  function place(it) {
    it.mesh.position.x = it.x; it.mesh.position.z = it.z;
    it.mesh.rotation.y = it.ry;
    const p = game.me.root.position, seat = game.seated;
    [p.x, p.z] = fromFrame(it, off[0], off[1]);
    game.me.root.rotation.y = seat.ry = it.ry;
    seat.x = p.x; seat.z = p.z;
    seat.stand = fromFrame(it, 0, 0.36 + 0.55); // (up in front of it, as furnitureSeats)
  }

  return {
    // May the stick roll this seat rather than get up? (main.js)
    can: () => !!myChair(),
    get rolling() { return !!col; },
    // Each frame while sat: roll with the stick (mx, my), as walking reads it.
    tick(dt, mx, my) {
      const it = myChair();
      if (!it) { col = null; unpose(); return; }
      if (!col) begin(it);
      const mag = Math.min(1, Math.hypot(mx, my));
      let went = 0;
      if (mag >= 0.05) {
        const yaw = game.moveRef.yaw;
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        const vx = fx * my + rx * mx, vz = fz * my + rz * mx, vl = Math.hypot(vx, vz) || 1;
        it.ry = turnToward(it.ry, Math.atan2(vx, vz), dt * TURN);
        const step = ROLL_SPEED * mag * dt;
        let [nx, nz] = col.move(it.x, it.z, (vx / vl) * step, (vz / vl) * step, CHAIR_R);
        const r = game.interior?.room;
        if (r) {
          const x0 = r.x0 ?? -r.w / 2, x1 = r.x1 ?? r.w / 2, z0 = r.z0 ?? -r.d / 2, z1 = r.z1 ?? r.d / 2;
          nx = Math.min(x1 - WALL, Math.max(x0 + WALL, nx));
          nz = Math.min(z1 - WALL, Math.max(z0 + WALL, nz));
        }
        went = Math.hypot(nx - it.x, nz - it.z);
        it.x = nx; it.z = nz;
        moved = true;
        place(it);
      }
      kick(feet, mag >= 0.05 ? Math.max(0.5, went / dt / ROLL_SPEED) : 0, dt); // (turning on the spot: still pushing)
      if (feet.amp > 0.02 && !posed) { posed = true; game.me.setMoves?.(() => kickPose(feet.t, feet.amp)); }
      else if (feet.amp <= 0.02 && posed) unpose();
    },
    // Got up (main.js standUp, before the seat is let go): the chair stays
    // where it is now; saved, and the room's seats and walls laid again.
    stop() {
      const it = myChair();
      if (col && it) { spot = spotOf(it); upUntil = performance.now() + 3000; } // (others put it exactly there: state)
      col = null; off = null;
      unpose();
      if (moved) { moved = false; game.rebuild(); }
    },
    // The chair's exact place for everyone else in the room (Yozi 2026-12-01:
    // a friend in it was drawn beside it, or sitting in the air, on other
    // screens): "x,z,ry" while rolling, then "x,z,ry,up" for a few seconds
    // after getting up so the last place gets through.
    state(st) {
      const it = myChair();
      if (col && it && game.seated) { st.wc = spotOf(it); return; }
      if (spot && performance.now() < upUntil) st.wc = spot + ',up';
      else spot = null;
    },
    // Each other player, every frame: someone rolling a chair in this room
    // (the host, in their home I'm visiting) takes it along on my screen,
    // feet pushing while it moves.
    peer(q, dt) {
      let pr = peers.get(q);
      const w = parseSpot(q.target?.wc);
      const rolling = !!w && !w.up && !!q.target.sit;
      if (!rolling) {
        if (pr) {
          if (pr.posed) q.ch.setMoves?.(null);
          peers.delete(q);
          const last = w?.up ? w : pr.last; // (where they got up, as they sent it)
          if (last && pr.it.mesh) { setChair(pr.it, last.x, last.z, last.ry); pr.went = true; }
          if (pr.went) game.rebuild(); // (the room's walls and seats laid again; the host's game saves it)
        }
        return;
      }
      const items = game.home?.items;
      if (!items) return;
      if (!pr || !items.includes(pr.it) || !pr.it.mesh) {
        // The chair on my screen nearest where theirs is (the same chair: the room's layout comes from the host).
        const it = items.filter((o) => o.mesh && rolls(o.id)).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0];
        if (!it || Math.hypot(it.x - w.x, it.z - w.z) > 3) return;
        peers.set(q, pr = { ...pr, it, x: it.x, z: it.z, t: pr?.t || 0, amp: pr?.amp || 0, posed: !!pr?.posed });
      }
      pr.last = w;
      const it = pr.it, k = 1 - Math.exp(-dt * 10); // (eased like the person in it: core/players.js)
      const px = it.x, pz = it.z;
      setChair(it, it.x + (w.x - it.x) * k, it.z + (w.z - it.z) * k, turnToward(it.ry, w.ry, k));
      const pace = dt > 0 ? Math.hypot(it.x - px, it.z - pz) / dt / ROLL_SPEED : 0;
      if (Math.hypot(w.x - pr.x, w.z - pr.z) > 0.02) pr.went = true;
      kick(pr, pace > 0.1 ? Math.max(0.5, pace) : 0, dt);
      if (pr.amp > 0.02 && !pr.posed) { pr.posed = true; q.ch.setMoves?.(() => kickPose(pr.t, pr.amp)); }
      else if (pr.amp <= 0.02 && pr.posed) { pr.posed = false; q.ch.setMoves?.(null); }
    },
  };
}
