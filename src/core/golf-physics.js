// Golf ball physics, no DOM so it can be unit-tested and re-run anywhere
// (the screen golf room and the Gangseo course both play on it).
//
// Game metres, like the map: real Seoul at 1/4, so a real 220 m drive carries
// 55 m here. Seen from above: x east, z south, y up. A hole is ground made
// of shapes (fairway, green, bunker, water); what is not in a shape is rough,
// and outside `bounds` is out of bounds. The ground rolls: `hills` are round
// mounds ([x, z, height, radius]…), and a ball lands sooner on an upslope,
// runs on down a downslope and curls across a side slope.
//
// The same shot on the same hole always ends on the same spot (fixed time
// step, no randomness), so a score can be checked by playing the shots again.

export const CUP_R = 0.14; // wider than a real cup: phones aim with a thumb
export const BALL_R = 0.05; // drawn size (a real ball would be a speck)
const G = 9.8;
const DT = 1 / 120;
const CUP_SPEED = 2.6; // faster than this the ball skips over the cup
const SLOPE_PULL = 6; // m/s² downhill per unit of slope (softer than real gravity, so a ball still stops on a hillside)

// The height of the ground at a spot, and its slope there ([dy/dx, dy/dz]).
export function heightAt(hole, x, z) {
  let y = 0;
  for (const [hx, hz, h, r] of hole.hills || []) y += h * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r));
  return y;
}
export function slopeAt(hole, x, z) {
  let gx = 0, gz = 0;
  for (const [hx, hz, h, r] of hole.hills || []) {
    const e = (h * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r)) * -2) / (r * r);
    gx += e * (x - hx); gz += e * (z - hz);
  }
  return [gx, gz];
}
// The pull on a rolling ball at a spot, in m/s²: downhill, plus a green's own tilt.
export function pullAt(hole, x, z, kind = surfaceAt(hole, x, z)) {
  const [gx, gz] = slopeAt(hole, x, z);
  let ax = -SLOPE_PULL * gx, az = -SLOPE_PULL * gz;
  if (kind === 'green') {
    const g = (hole.shapes || []).find((q) => q.k === 'green' && q.slope && inShape(x, z, q));
    if (g) { ax += g.slope[0]; az += g.slope[1]; }
  }
  return [ax, az];
}

// carry: metres in the air at full power from a good lie; loft in degrees.
export const CLUBS = [
  { id: 'driver', carry: 55, loft: 18, teeOnly: true },
  { id: 'wood', carry: 46, loft: 22 },
  { id: 'iron5', carry: 39, loft: 27 },
  { id: 'iron7', carry: 32, loft: 33 },
  { id: 'iron9', carry: 25, loft: 40 },
  { id: 'wedge', carry: 16, loft: 50 },
  { id: 'putter', carry: 0, loft: 0, roll: 14 }, // rolls up to 14 m on a green
];
export const clubById = (id) => CLUBS.find((c) => c.id === id) || CLUBS[CLUBS.length - 1];

// How each kind of ground treats the ball: bounce (speed kept), slide (the
// part of the forward speed kept at the first bounce), drag (m/s² lost while
// rolling) and lie (how much of a club's carry you get hitting out of it).
export const SURFACES = {
  tee: { bounce: 0.3, slide: 0.32, drag: 4.5, lie: 1 },
  fairway: { bounce: 0.3, slide: 0.32, drag: 4.5, lie: 1 },
  green: { bounce: 0.22, slide: 0.3, drag: 1.5, lie: 1 },
  rough: { bounce: 0.18, slide: 0.2, drag: 7, lie: 0.8 },
  bunker: { bounce: 0, slide: 0.1, drag: 16, lie: 0.65 },
  water: { bounce: 0, slide: 0, drag: 99, lie: 1 },
};

export function inPoly(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const inShape = (x, z, s) => (s.r != null ? Math.hypot(x - s.c[0], z - s.c[1]) <= s.r : inPoly(x, z, s.p));

// The ground at a spot. Later shapes lie on top of earlier ones (a bunker
// drawn after the fairway cuts into it).
export function surfaceAt(hole, x, z) {
  if (hole.bounds && !inPoly(x, z, hole.bounds)) return 'ob';
  let kind = 'rough';
  for (const s of hole.shapes || []) if (inShape(x, z, s)) kind = s.k;
  return kind;
}

export const distToPin = (hole, x, z) => Math.hypot(hole.pin[0] - x, hole.pin[1] - z);
// The compass angle of a line from a spot to the pin (0 = south (+z), turning towards east).
export const aimAtPin = (hole, x, z) => Math.atan2(hole.pin[0] - x, hole.pin[1] - z);

// The club a caddie would hand you: the shortest one that still reaches.
export function pickClub(hole, x, z, { onTee = false } = {}) {
  const kind = surfaceAt(hole, x, z);
  if (kind === 'green') return 'putter';
  const lie = (SURFACES[kind] || SURFACES.rough).lie;
  const d = distToPin(hole, x, z);
  const usable = CLUBS.filter((c) => c.carry > 0 && (onTee || !c.teeOnly));
  // A club lands short of its carry and rolls on, so ask for a little less than the distance.
  const reach = usable.filter((c) => c.carry * lie >= d * 0.92);
  return (reach.length ? reach[reach.length - 1] : usable[0]).id;
}

// The power (0..1) that would send this club about `d` metres from this lie.
export function powerFor(clubId, d, kind = 'fairway') {
  const club = clubById(clubId);
  if (club.id === 'putter') return Math.max(0.05, Math.min(1, Math.sqrt(d / club.roll)));
  const lie = (SURFACES[kind] || SURFACES.rough).lie;
  return Math.max(0.1, Math.min(1, (d * 0.92) / (club.carry * lie)));
}

// Play one shot.
//   from:  { x, z } where the ball lies
//   shot:  { club, aim (radians, see aimAtPin), power 0..1, miss -1..1 }
//          miss is how badly the swing was timed: it pushes the ball off line
//          (up to about 9°) and takes a little off the distance.
//   wind:  { x, z } metres per second², pushing the ball in the air
// Returns { end: { x, z }, kind, holed, penalty, path } where kind is the
// ground it stopped on ('water' and 'ob' cost a stroke and the next shot is
// played again from `from`), and path is [[x, y, z]…] every 1/30 s to draw.
export function simulateShot(hole, from, shot, wind = { x: 0, z: 0 }) {
  const club = clubById(shot.club);
  const power = Math.max(0.05, Math.min(1, shot.power ?? 1));
  const miss = Math.max(-1, Math.min(1, shot.miss || 0));
  const startKind = surfaceAt(hole, from.x, from.z);
  const lie = (SURFACES[startKind] || SURFACES.rough).lie;
  const aim = (shot.aim || 0) + miss * 0.16 * (club.id === 'putter' ? 0.35 : 1);
  const dirX = Math.sin(aim), dirZ = Math.cos(aim);
  const b = { x: from.x, y: heightAt(hole, from.x, from.z), z: from.z, vx: 0, vy: 0, vz: 0 };
  let flying = club.id !== 'putter';
  if (flying) {
    const carry = club.carry * lie * power * (1 - 0.12 * Math.abs(miss));
    const loft = (club.loft * Math.PI) / 180;
    const v = Math.sqrt((carry * G) / Math.sin(2 * loft));
    b.vx = dirX * v * Math.cos(loft); b.vz = dirZ * v * Math.cos(loft); b.vy = v * Math.sin(loft);
  } else {
    // A putt: rolls club.roll metres at full power on a green (v² = 2·drag·d).
    const v = Math.sqrt(2 * SURFACES.green.drag * club.roll) * power;
    b.vx = dirX * v; b.vz = dirZ * v;
  }
  const path = [[b.x, b.y, b.z]];
  const result = (kind, holed = false) => {
    path.push([b.x, heightAt(hole, b.x, b.z), b.z]);
    const penalty = kind === 'water' || kind === 'ob';
    return { end: penalty ? { x: from.x, z: from.z } : { x: b.x, z: b.z }, kind, holed, penalty, path };
  };
  let bounces = 0;
  for (let step = 1; step < 120 * 40; step++) {
    if (flying) {
      b.vx += wind.x * DT; b.vz += wind.z * DT; b.vy -= G * DT;
      b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
      const ground = heightAt(hole, b.x, b.z);
      if (b.y <= ground) {
        b.y = ground;
        const kind = surfaceAt(hole, b.x, b.z);
        if (kind === 'water' || kind === 'ob') return result(kind);
        const s = SURFACES[kind];
        // A dunk: the ball drops straight into the cup.
        if (kind === 'green' && distToPin(hole, b.x, b.z) < CUP_R * 0.8) { b.x = hole.pin[0]; b.z = hole.pin[1]; return result('green', true); }
        // Off a hillside the bounce kicks downhill (a ball into an upslope checks, one onto a downslope runs).
        const [gx, gz] = slopeAt(hole, b.x, b.z), hit = -b.vy * (1 + s.bounce);
        b.vy = -b.vy * s.bounce; b.vx = b.vx * s.slide - gx * hit; b.vz = b.vz * s.slide - gz * hit;
        if (++bounces >= 3 || b.vy < 1.2) { flying = false; b.vy = 0; }
      }
    } else {
      const kind = surfaceAt(hole, b.x, b.z);
      if (kind === 'water' || kind === 'ob') return result(kind);
      const s = SURFACES[kind];
      // The hillside pulls the ball downhill, and a green may tilt (`slope` on its shape, m/s²).
      const [ax, az] = pullAt(hole, b.x, b.z, kind);
      b.vx += ax * DT; b.vz += az * DT;
      const speed = Math.hypot(b.vx, b.vz);
      if (kind === 'green' && speed < CUP_SPEED && distToPin(hole, b.x, b.z) < CUP_R) { b.x = hole.pin[0]; b.z = hole.pin[1]; return result('green', true); }
      const lose = s.drag * DT;
      if (speed <= lose) {
        if (Math.hypot(ax, az) < s.drag) return result(kind); // (the grass holds it)
      } else { b.vx -= (b.vx / speed) * lose; b.vz -= (b.vz / speed) * lose; }
      b.x += b.vx * DT; b.z += b.vz * DT; b.y = heightAt(hole, b.x, b.z);
    }
    if (step % 4 === 0) path.push([b.x, b.y, b.z]);
  }
  return result(surfaceAt(hole, b.x, b.z));
}

// Play a list of shots on a hole from the tee, the way a checker would:
// returns { strokes, holed } (a water or out-of-bounds ball costs one more).
export function replayHole(hole, shots, wind) {
  let at = { x: hole.tee[0], z: hole.tee[1] }, strokes = 0;
  for (const shot of shots) {
    const r = simulateShot(hole, at, shot, wind);
    strokes += r.penalty ? 2 : 1;
    if (r.holed) return { strokes, holed: true };
    at = r.end;
  }
  return { strokes, holed: false, at };
}

// 'ace', 'albatross', 'eagle', 'birdie', 'par', 'bogey', 'double', or 'over' (text keys for the panel).
export function scoreName(strokes, par) {
  if (strokes === 1) return 'ace';
  const d = strokes - par;
  return d <= -3 ? 'albatross' : d === -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : d === 2 ? 'double' : 'over';
}

// The most strokes a hole can cost: past this the ball is picked up, so a
// bad hole never holds up the friends waiting for their turn.
export const maxStrokes = (par) => par * 2 + 1;
