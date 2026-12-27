// Once round the Olympic Stadium's track (Seoul Outing's 주한빛, core/
// first-steps.js PLACES), on foot, either way round and from wherever you
// start. How far round you are is the angle walked about the middle, counted
// only on the track: cutting over the grass or riding a bike adds nothing, and
// stepping off and back on loses nothing. No DOM, so it can be unit-tested.
const TAU = Math.PI * 2;
const OUT = 1.35, IN = 0.85; // how much wider than the drawn track still counts

function inside(p, x, z, cx, cz, k) {
  // (the outline k times as large about the middle)
  const px = cx + (x - cx) / k, pz = cz + (z - cz) / k;
  let on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) on = !on;
  }
  return on;
}

export class TrackLap {
  // stadium: { x, z, track, infield } (quarter/places/jamsil.json stadium_)
  constructor({ x, z, track, infield }) { Object.assign(this, { x, z, track, infield, sum: 0, last: null, half: false }); }
  on(x, z) { return inside(this.track, x, z, this.x, this.z, OUT) && !inside(this.infield, x, z, this.x, this.z, IN); }
  // Where you are now (a few times a second): 'half' once half way, 'lap' once round, else null.
  step(x, z, onFoot = true) {
    if (!onFoot || !this.on(x, z)) { this.last = null; return null; }
    const a = Math.atan2(z - this.z, x - this.x), was = this.last;
    this.last = a;
    if (was == null) return null;
    const d = ((a - was + Math.PI * 3) % TAU) - Math.PI;
    if (Math.abs(d) > 1) return null; // (a jump: a taxi, a friend's call)
    this.sum += d;
    if (Math.abs(this.sum) >= TAU) { this.sum = 0; this.half = false; return 'lap'; }
    if (!this.half && Math.abs(this.sum) >= Math.PI) { this.half = true; return 'half'; }
    return null;
  }
}
