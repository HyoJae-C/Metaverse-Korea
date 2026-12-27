// The concert in Gocheok Sky Dome, on the clock: every half hour (:00 and
// :30) a show of about six minutes, the same for everyone inside without the
// server doing anything. Between shows the group rehearses, and in the last
// five minutes the hall fills up. Pure: no three.js here, so the tests and
// the light room table (core/interior.js) can use it.
//
// The songs are Yozi's. Until a song's file is here (`file`), a plain beat of
// the same tempo stands in for it (core/gocheok-sound.js). To put one in:
//   file: 'assets/gocheok/fire.mp3', seconds: its length, first: when its
//   first beat falls (s), bpm if it came out different.
// The show's length, the dance and the light sticks' beat all follow.
import { DANCE_MOVES } from './dance-moves.js';

// ---- The hall's size (core/gocheok-hall.js) --------------------------------------
export const FLOOR_Y = -5.2;
export const HALF = { a: 27, b: 41 }; // the floor's half width and half length
export const STAGE = { z: -31, w: 40, d: 13, h: 1.7 }; // its front edge is at z + d / 2
export const RUNWAY = { w: 3.2, to: 1 };
export const B_STAGE = { z: 4, r: 4.6 };
export const LOW = { rows: 10, d0: 1, depth: 1.15, y0: -4.7, rise: 0.47 }; // the lower stand
export const CONC = { d0: 12.5, d1: 17.5 }; // the concourse behind it, y 0
export const UP = { rows: 17, d0: 16.2, depth: 1.1, y0: 4.4, rise: 0.72 }; // the upper stand
export const BACK = 0.78; // |angle| from the stage's middle with no seats (behind the stage)
export const AISLE = 2.2; // half the way down from the door
export const ROOM_GOCHEOK = { w: 2 * (HALF.a + 37), d: 2 * (HALF.b + 37), h: 36 };
export const STAGE_Y = FLOOR_Y + STAGE.h, FRONT = STAGE.z + STAGE.d / 2;

// How far out from the floor's edge a point is (0 on it, less than 0 on the floor).
export function outBy(x, z) {
  let lo = -HALF.a + 0.5, hi = 60;
  for (let k = 0; k < 22; k++) { const d = (lo + hi) / 2; if ((x / (HALF.a + d)) ** 2 + (z / (HALF.b + d)) ** 2 > 1) lo = d; else hi = d; }
  return (lo + hi) / 2;
}
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const treads = (S, d) => { const r = (d - S.d0) / S.depth, k = Math.max(0, Math.min(S.rows - 1, Math.floor(r))), f = r - k; return S.y0 + (k + (k < S.rows - 1 ? ease((f - 0.75) / 0.25) : 0)) * S.rise; };
// The ground under a point: the stages, the floor, the way down, the stands.
export function groundAt(x, z) {
  if (Math.hypot(x, z - B_STAGE.z) < B_STAGE.r || (Math.abs(x) < RUNWAY.w / 2 && z > FRONT && z < RUNWAY.to) || (Math.abs(x) < STAGE.w / 2 && Math.abs(z - STAGE.z) < STAGE.d / 2)) return STAGE_Y;
  const d = outBy(x, z);
  if (d <= 0) return FLOOR_Y;
  if (d > CONC.d1) return treads(UP, d);
  if (Math.abs(x) < AISLE && z > 0) return Math.min(0, FLOOR_Y + 0.1 + d * -FLOOR_Y / CONC.d0);
  if (d >= CONC.d0) return 0;
  return d < LOW.d0 ? FLOOR_Y + (LOW.y0 - FLOOR_Y) * d / LOW.d0 : treads(LOW, d);
}

// ---- The songs ----------------------------------------------------------------------
// parts: [name, bars, where the seven stand, what they dance]. A song file of
// another length stretches them (the tempo stays the song's own).
export const SONGS = [
  { id: 'fire', name: { ko: '불을 켜', en: 'Light It Up' }, bpm: 128, file: null, key: 57, prog: [0, 5, 2, 6], a: '#ff4fa3', b: '#ffb13d', parts: [
    ['intro', 4, 'vee', ['freeze']], ['verse', 12, 'rows', ['wave', 'shimmy']], ['pre', 4, 'line', ['pump']], ['chorus', 12, 'vee', ['star', 'pump']],
    ['bridge', 4, 'arrow', ['spin']], ['chorus', 8, 'vee', ['star', 'freeze']], ['outro', 4, 'line', ['pump']]] },
  { id: 'walk', name: { ko: '같이 걷자', en: 'Walk With Me' }, bpm: 120, file: null, key: 60, major: true, prog: [0, 4, 5, 3], a: '#4f8dff', b: '#41e0c0', parts: [
    ['intro', 4, 'vee', ['step']], ['verse', 12, 'runway', ['step', 'shimmy']], ['pre', 4, 'bvee', ['pump']], ['chorus', 10, 'bvee', ['step', 'star']],
    ['bridge', 4, 'ring', ['pump']], ['chorus', 8, 'ring', ['step', 'heart']], ['outro', 3, 'bvee', ['heart']]] },
  { id: 'again', name: { ko: '또 만나', en: 'See You Again' }, bpm: 96, file: null, key: 55, major: true, prog: [0, 3, 5, 4], a: '#ffd27a', b: '#ff8fc4', parts: [
    ['intro', 4, 'line', ['heart']], ['verse', 8, 'rows', ['wave']], ['pre', 4, 'vee', ['wave']], ['chorus', 8, 'runway', ['heart', 'wave']],
    ['bridge', 4, 'runway', ['heart']], ['chorus', 6, 'bvee', ['heart', 'star']], ['outro', 2, 'bvee', ['heart']]] },
];
export const beatS = (song) => 60 / song.bpm;
export const barsOf = (song) => song.parts.reduce((n, p) => n + p[1], 0);
export const songS = (song) => song.seconds || barsOf(song) * 4 * beatS(song);
// → [{ name, form, moves, from, len }] in seconds from the song's start; each starts on a bar.
export function partsOf(song) {
  const bar = 4 * beatS(song), first = song.first || 0, bars = Math.max(song.parts.length, Math.round((songS(song) - first) / bar)), k = bars / barsOf(song);
  let n = 0;
  const at = song.parts.map((p) => { const from = Math.round(n * k); n += p[1]; return first + from * bar; });
  return song.parts.map(([name, , form, moves], i) => ({ name, form, moves, from: i ? at[i] : 0, len: (at[i + 1] ?? songS(song)) - (i ? at[i] : 0) }));
}

// ---- The half hour ---------------------------------------------------------------------
export const CYCLE = 1800, DOORS = 300; // a show every half hour; the hall fills in the last five minutes
const OPEN = 12, TALK = 10, GUEST = 30, CALL = 22, END = 14, LEAVE = 60, BREAK = 50;

// The show from its start: [{ part, from, len, song }].
export function programme(songs = SONGS) {
  const out = []; let t = 0;
  const put = (part, len, song = -1) => { out.push({ part, from: t, len, song }); t += len; };
  put('open', OPEN); put('song', songS(songs[0]), 0); put('talk', TALK); put('song', songS(songs[1]), 1);
  put('guest', GUEST); put('call', CALL); put('song', songS(songs[2]), 2); put('end', END);
  return out;
}
export const showS = (songs = SONGS) => { const p = programme(songs).at(-1); return p.from + p.len; };

// What is on at `sec` (clock seconds). encore: did the crowd fill the gauge?
// (false: they say goodbye right after the call.) →
// { k (which half hour), part, pt (s into it), len, song, live, next (s to the next show) }
// part: open song talk guest call end | leave idle practice doors
export function showAt(sec, { encore = true, songs = SONGS } = {}) {
  const k = Math.floor(sec / CYCLE), t = sec - k * CYCLE, next = CYCLE - t, prog = programme(songs);
  const st = (part, from, len, song = -1, live = false) => ({ k, t, part, pt: t - from, len, song, live, next });
  let over = showS(songs);
  if (!encore) {
    const call = prog.find((p) => p.part === 'call'), end = call.from + call.len;
    over = end + END;
    if (t >= end && t < over) return st('end', end, END, -1, true);
  }
  if (t < over) { const p = prog.findLast((q) => t >= q.from); return st(p.part, p.from, p.len, p.song, true); }
  if (t < over + LEAVE) return st('leave', over, LEAVE);
  if (t >= CYCLE - DOORS) return st('doors', CYCLE - DOORS, DOORS);
  // Rehearsal: a break, then one song through, over and over.
  let at = over + LEAVE;
  for (let n = 0; ; n++) {
    const song = n % songs.length, len = songS(songs[song]), stop = at + BREAK + len;
    if (stop > CYCLE - DOORS) return st('idle', at, CYCLE - DOORS - at);
    if (t < at + BREAK) return st('idle', at, BREAK);
    if (t < stop) return st('practice', at + BREAK, len, song);
    at = stop;
  }
}
// The beat of the song on now: { beat, phase, name, energy } or null.
export function beatAt(st, songs = SONGS) {
  if (st.song < 0) return null;
  const song = songs[st.song], b = (st.pt - (song.first || 0)) / beatS(song), beat = Math.floor(b);
  const part = partsOf(song).findLast((p) => st.pt >= p.from) || partsOf(song)[0];
  return { beat, phase: b - beat, name: part.name, energy: { intro: 0.5, verse: 0.55, pre: 0.75, chorus: 1, bridge: 0.7, outro: 0.6 }[part.name] };
}
// How far from the nearest beat a tap is, in seconds (0 right on it).
export const offBeat = (b, song) => Math.min(b.phase, 1 - b.phase) * beatS(song);
export const ON_BEAT = 0.14; // (s; a phone's tap and speaker are a little late)

// How full the seats are, 0-1.
export function crowdAt(st) {
  const few = 0.22;
  if (st.live) return 1;
  if (st.part === 'leave') return 1 - (1 - few) * ease(st.pt / st.len);
  if (st.part === 'doors') return few + (1 - few) * ease(st.pt / (st.len - 30));
  return few;
}

// ---- The encore, and the guest -----------------------------------------------------------
export const encoreNeed = (people) => Math.min(48, 14 + 6 * (Math.max(1, people) - 1)); // (alone: 14 taps in 22 s)
export function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; }
// Everyone in the hall in the order they are asked up: a new order each show.
export const guestOrder = (k, ids) => [...ids].sort((p, q) => hash(k + ':' + p) - hash(k + ':' + q) || (p < q ? -1 : 1));
export const GUEST_ASK = 7; // each has this long to say yes, then the next is asked (3 at most)
export const GUEST_BACK = 9; // before the part ends, the group walks back to the main stage
export const GUEST_AT = { x: 0, z: B_STAGE.z + 2.2 };

// ---- Where the seven are, and what they do -------------------------------------------------
export const MEMBERS = 7;
const F = FRONT;
const FORMS = { // o: -3..3, the leader in the middle
  vee: (o) => [o * 2.1, F - 2.2 - Math.abs(o) * 0.8, 0],
  line: (o) => [o * 2.2, F - 2, 0],
  rows: (o) => (o % 2 ? [o * 1.7, F - 2, 0] : [o * 1.7, F - 4.2, 0]),
  arrow: (o) => [o * 1.5, F - 4.8 + Math.abs(o) * 1.1, 0],
  loose: (o) => [o * 2.4 + (o % 2) * 0.5, F - 3 - ((o + 3) * 2.3) % 2.6, ((o + 3) * 1.9) % 2 - 1],
  runway: (o) => [(o % 2 ? 0.75 : -0.75), F + 10 + (o + 3) * 2.3, o % 2 ? 1 : -1],
  bvee: (o) => [o * 1.15, B_STAGE.z + 2 - Math.abs(o) * 0.85, 0],
  ring: (o) => { const a = o / 7 * Math.PI * 2; return [Math.sin(a) * 3.1, B_STAGE.z + Math.cos(a) * 3.1, a]; },
  guest: (o) => [o ? Math.sign(o) * (0.6 + Math.abs(o) * 0.85) : -0.35, B_STAGE.z + (o ? 2.1 - Math.abs(o) * 0.45 : 0.5), 0],
};
const zone = (form) => (form === 'runway' ? 1 : form === 'bvee' || form === 'ring' || form === 'guest' ? 2 : 0);
const PACE = 4, GAP = 0.45; // m/s, and the time between two on the runway
function way(i, from, to) {
  const o = i - 3, a = FORMS[from](o), b = FORMS[to](o), za = zone(from), zb = zone(to), side = o < 0 || (o === 0) ? -0.75 : 0.75, pts = [a];
  if (za !== zb) {
    const gates = [[side, F - 0.6], [side, RUNWAY.to - 0.6]].slice(Math.min(za, zb), Math.max(za, zb));
    pts.push(...(zb > za ? gates : gates.reverse()));
  }
  pts.push(b);
  let len = 0; const at = [0];
  for (let k = 1; k < pts.length; k++) at.push(len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  // Nearest the runway goes first.
  return { pts, at, len, wait: za === zb ? 0 : Math.abs(zb > za ? 3 - Math.abs(o) : Math.abs(o)) * GAP };
}
const ways = new Map();
const wayOf = (i, from, to) => { const k = i + from + '>' + to; if (!ways.has(k)) ways.set(k, way(i, from, to)); return ways.get(k); };

// One member, `t` s after the group was told to go from one form to another.
// → { x, z, ry, walk (0-1, how fast) }
export function stepTo(i, from, to, t) {
  const w = wayOf(i, from, to), end = w.pts.at(-1), dur = Math.max(0.8, w.len / PACE), u = (t - w.wait) / dur;
  if (u >= 1 || w.len < 0.05) return { x: end[0], z: end[1], ry: end[2], walk: 0 };
  const d = Math.max(0, u) * w.len;
  let k = 1; while (k < w.at.length - 1 && d > w.at[k]) k++;
  const p = w.pts[k - 1], q = w.pts[k], f = (d - w.at[k - 1]) / Math.max(1e-6, w.at[k] - w.at[k - 1]);
  return { x: p[0] + (q[0] - p[0]) * f, z: p[1] + (q[1] - p[1]) * f, ry: u <= 0 ? w.pts[0][2] : Math.atan2(q[0] - p[0], q[1] - p[1]), walk: u <= 0 ? 0 : Math.min(1, w.len / dur / 3.6) };
}
export const walkS = (from, to) => Math.max(...Array.from({ length: MEMBERS }, (_, i) => { const w = wayOf(i, from, to); return w.wait + Math.max(0.8, w.len / PACE); }));

const HOME = { vee: 'vee', runway: 'line', bvee: 'vee', ring: 'arrow' }; // (a rehearsal stays on the main stage)
// The group at a moment of the show: [{ x, z, ry, walk, pose }] or null while
// nobody is on stage. pose: bone offsets (core/dance-moves.js) or null.
export function groupAt(st, songs = SONGS) {
  const { part, pt } = st, live = st.live;
  if (part === 'call' || part === 'leave' || part === 'doors') return null;
  const each = (from, to, t, pose) => Array.from({ length: MEMBERS }, (_, i) => { const m = stepTo(i, from, to, t); return { ...m, pose: m.walk ? null : pose?.(i) || null }; });
  const clock = (bpm) => { const b = pt * bpm / 60; return [b % 1, Math.floor(b)]; };
  if (part === 'song' || part === 'practice') {
    const song = songs[st.song], list = partsOf(song), n = Math.max(0, list.findLastIndex((p) => pt >= p.from)), p = list[n], b = beatAt(st, songs);
    const place = (f) => (live ? f : HOME[f] || f);
    const move = p.moves[Math.floor(Math.max(0, b.beat) / 8) % p.moves.length];
    return each(place(list[Math.max(0, n - 1)].form), place(p.form), n ? pt - p.from : 99, () => (b.beat < 0 ? null : DANCE_MOVES[move](b.phase, b.beat)));
  }
  const last = (s) => partsOf(songs[s]).at(-1).form, firstForm = (s) => partsOf(songs[s])[0].form;
  const greet = (bpm, id = 'heart') => (i) => ((Math.floor(pt / 2.5) + i) % 3 === 0 ? DANCE_MOVES[id](...clock(bpm)) : null);
  if (part === 'open') return pt < 4 ? null : each(firstForm(0), firstForm(0), 99, () => (pt > 9 ? DANCE_MOVES.pump(...clock(100)) : null));
  if (part === 'talk') return each(last(0), firstForm(1), pt - 4, greet(96));
  if (part === 'guest') return st.len - pt < GUEST_BACK ? each('guest', firstForm(2), pt - (st.len - GUEST_BACK), greet(96)) : each(last(1), 'guest', pt, greet(100, 'heart'));
  if (part === 'end') { const f = last(2); return each(f, f, 99, () => (pt < 9 ? DANCE_MOVES.heart(...clock(84)) : { spine: [0.75 * ease((pt - 9) / 0.6) * (1 - ease((pt - 12.6) / 0.8)), 0, 0] })); } // a deep bow
  return each('loose', 'loose', 99, (i) => ((Math.floor(pt / 6) + i) % 4 === 0 ? DANCE_MOVES[['step', 'shimmy', 'wave', 'star'][i % 4]](...clock(92)) : null)); // idle: trying a step here and there
}
