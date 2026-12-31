// 「범인은 나」: what the recorder has on it. Each clip is made here from what
// the game's clue says (core/escape-double-rules.js): keys for the see-through
// figures (escape-double-ghost.js), and where the three towels are at any time.
import { PLACES, HIDE_AT } from '../core/escape-double.js';
import { ACT_S, SWAPS, REC } from '../core/escape-double-rules.js';

const PACE = 1.25; // m/s
// A track written as places to walk to and things to do there.
function track(x, z) {
  const keys = [{ t: 0, x, z }];
  const last = () => keys[keys.length - 1];
  const T = {
    keys,
    to(nx, nz, load = 0) { const a = last(); a.load = load; keys.push({ t: a.t + Math.max(0.2, Math.hypot(nx - a.x, nz - a.z) / PACE), x: nx, z: nz, load }); return T; },
    // Turn to ry, then hold a pose for s seconds.
    act(pose, s, ry, more = {}) { const a = last(); a.ry = ry; a.load = more.load || 0; keys.push({ t: a.t + 0.35, x: a.x, z: a.z, ry, pose, ...more }); keys.push({ t: a.t + 0.35 + s, x: a.x, z: a.z, ry, load: more.load || 0 }); return T; },
    end: () => last().t,
  };
  return T;
}

const HUB = [-2.75, 0.4];
// 23:10, room 1107: me. Hangs the coat up, lights the lamp, sits a while, goes to bed.
export function nightTrack(was) {
  const T = track(-2.5, 3.3), wd = was.wardrobe, lamp = PLACES.lamp[was.lamp], chair = PLACES.chair[was.chair];
  T.to(-2.5, 2.2);
  if (wd === 1) T.to(-1.15, 2.75).act('reach', 3, Math.PI / 2, { hand: 'right' });
  else T.to(...HUB).to(-4.8, 0.35).to(-6.15, 0.35).act('reach', 3, 0, { hand: 'right' }).to(-4.8, 0.35);
  T.to(...HUB);
  { const lx = -lamp.u, dx = HUB[0] - lx, dz = HUB[1] - lamp.z, d = Math.hypot(dx, dz); T.to(lx + dx / d * 0.55, lamp.z + dz / d * 0.55).act('reach', 2.6, Math.atan2(-dx, -dz), { hand: 'right' }); }
  T.to(...HUB).to(-chair.u, chair.z).act('sit', 5, chair.ry).to(...HUB).to(-4.85, -0.9);
  T.to(-6.3, -1.2).act('lie', 5, Math.PI / 2);
  return T.keys;
}

// 03:20, 1107's bathroom: a card into one towel, then the three changed about.
export const CARD_S = 2.4, SWAP_S = 2.2, TOWEL_END = CARD_S + SWAPS * SWAP_S + 1;
export const TOWEL_X = [-6.24, -5.78, -5.32]; // (left to right, as one faces them)
export function towelTrack() {
  return [{ t: 0, x: -5.78, z: 2.4, ry: Math.PI, pose: 'both' }, { t: TOWEL_END - 0.9, x: -5.78, z: 2.4, ry: Math.PI }, { t: TOWEL_END, x: -5.78, z: 2.4, ry: Math.PI }];
}
// At t: each of the three towels' place { at: 0 to 2 (between two while it moves), out: towards me }, and the card's way in (1 to 0; 0: inside).
export function towelsAt({ card, swaps }, t) {
  const at = [0, 1, 2], out = [0, 0, 0];
  let moving = null;
  swaps.forEach(([a, b], i) => {
    const k = Math.max(0, Math.min(1, (t - CARD_S - i * SWAP_S) / (SWAP_S * 0.8)));
    if (!k) return;
    const p = at.indexOf(a), q = at.indexOf(b), e = k * k * (3 - 2 * k);
    if (k >= 1) { at[p] = b; at[q] = a; return; }
    out[p] = Math.sin(k * Math.PI); out[q] = -Math.sin(k * Math.PI) * 0.35;
    moving = { p, q, x: a + (b - a) * e, y: b + (a - b) * e };
  });
  const places = [...at];
  if (moving) { places[moving.p] = moving.x; places[moving.q] = moving.y; }
  return { towels: places.map((x, i) => ({ at: x, out: out[i] })), card, cardIn: Math.max(0, 1 - Math.max(0, t - 0.6) / 1.2) };
}

// The memory, 1109: the real me and the thief at one spot, act for act. All the same but one hand, once.
const STAGE = { x: 2.9, z: -0.55, ry: -1.15 };
export function twoTracks(acts, slip) {
  const make = (thief) => {
    const keys = [];
    acts.forEach((pose, i) => {
      keys.push({ t: i * ACT_S, ...STAGE });
      keys.push({ t: i * ACT_S + 0.7, ...STAGE, pose, ...(pose === 'reach' ? { hand: thief && i === slip ? 'left' : 'right' } : {}) });
      keys.push({ t: i * ACT_S + ACT_S - 0.35, ...STAGE });
    });
    keys.push({ t: acts.length * ACT_S - 0.01, ...STAGE });
    return keys;
  };
  return [make(false), make(true)];
}

// The memory, 1109: four trips with the bag. It is heavy until it has been left somewhere.
const HOME = [1.35, 0.35];
const VIA = [[[2.6, -0.4]], [], [[2.6, -0.4], [4.2, -2.9]], [[1.6, 2.15], [4.3, 2.6]]];
export function tripsTrack(tour, hide) {
  const T = track(...HOME);
  let load = 1;
  for (const i of tour) {
    const at = HIDE_AT[i], via = VIA[i];
    for (const p of via) T.to(...p, load);
    T.to(at.x, at.z, load).act('bow', 1.6, at.ry, { load: i === hide ? 0 : load });
    if (i === hide) { load = 0; T.act('crack', 2.6, at.ry); }
    for (const p of [...via].reverse()) T.to(...p, load);
    T.to(...HOME, load).act(null, 0.8, 0, { load });
  }
  return T.keys;
}

// Me, as I recorded myself: there and back again, without end.
export const recTrack = (pts) => pts.map(([x, z], i) => ({ t: i * REC.step, x, z }));

// A guest in the lobby at time t: which pose, by their habits (g: { left, neck }).
export const GUEST_S = 9;
export function guestAt(g, i, t) {
  const k = (t + i * 2.3) % GUEST_S;
  if (k > 1.2 && k < 4) return { pose: 'drink', hand: g.left ? 'left' : 'right' };
  if (k > 5 && k < 7.4) return { pose: g.neck ? 'crack' : ['look', 'bow'][i % 2] };
  return { pose: null };
}
