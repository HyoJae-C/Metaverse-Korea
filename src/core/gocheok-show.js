// The concert in Gocheok Sky Dome, on the clock: at every full hour a
// show of about eleven minutes (two songs, a guest on stage, the encore, and
// the group saying a few words between), the same for everyone inside without
// the server doing anything. Between shows the group rehearses, and in the
// last five minutes the hall fills up. Pure: no three.js here, so the tests and
// the light room table (core/interior.js) can use it.
//
// The songs are Yozi's (public/assets/gocheok/), downloaded only when the
// show gets to them. Another song: its file, length, tempo, first beat and
// parts in SONGS, and its place in SETS. The show's length, the dance and the
// light sticks' beat follow.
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
// parts: [name, bars, where the seven stand, what they dance, sing (the crowd
// sings along)]. Bars were counted off the files (tempo, first beat, where a
// part comes back, where the bass drops out), not by ear.
// dark: [from, to] in seconds, all lights out, then on at once with the hit.
// lines: [[second, 'a line of the lyrics']], shown as captions once timed.
export const SONGS = [
  { id: 'fire', name: { ko: '불을 켜', en: 'Light It Up' }, bpm: 129, file: 'assets/gocheok/fire.mp3', seconds: 185.6, first: 0.388, dark: [[0, 4.1], [9.05, 10.46]],
    key: 57, prog: [0, 5, 2, 6], a: '#ff4fa3', b: '#ffb13d', parts: [
      ['intro', 8, 'vee', ['freeze', 'pump']], ['verse', 8, 'rows', ['wave', 'shimmy']], ['verse', 7, 'arrow', ['star', 'shimmy']], ['pre', 5, 'line', ['pump']], ['chorus', 9, 'vee', ['star', 'pump']],
      ['verse', 8, 'rows', ['shimmy', 'freeze']], ['verse', 7, 'arrow', ['wave', 'star']], ['pre', 2, 'line', ['pump']], ['chorus', 9, 'vee', ['star', 'pump']], ['bridge', 3, 'line', ['spin']],
      ['bridge', 11, 'runway', ['wave', 'pump']], ['chorus', 14, 'bvee', ['star', 'freeze']], ['chorus', 8, 'ring', ['pump', 'star']]] },
  { id: 'walk', name: { ko: '서울의 밤 part 1 (같이 걷자)', en: 'Seoul Night Part 1 (Walk With Me)' }, bpm: 121, file: 'assets/gocheok/walk.mp3', seconds: 204.3, first: 0.296,
    key: 60, major: true, prog: [0, 4, 5, 3], a: '#4f8dff', b: '#41e0c0', parts: [
      ['intro', 12, 'vee', ['step', 'pump'], true], ['verse', 8, 'rows', ['step', 'shimmy']], ['verse', 8, 'runway', ['step', 'wave']], ['pre', 4, 'runway', ['pump']], ['chorus', 10, 'bvee', ['step', 'star'], true],
      ['verse', 8, 'ring', ['shimmy', 'step']], ['verse', 8, 'bvee', ['wave', 'shimmy']], ['pre', 2, 'bvee', ['pump']], ['chorus', 10, 'ring', ['step', 'star'], true], ['bridge', 12, 'bvee', ['pump', 'step'], true],
      ['bridge', 4, 'bvee', ['spin']], ['chorus', 6, 'ring', ['step', 'heart'], true], ['outro', 10, 'bvee', ['step', 'heart'], true]] },
  { id: 'again', name: { ko: '서울의 밤 part 2 (다시 만나)', en: 'Seoul Night Part 2 (See You Again)' }, bpm: 97, file: 'assets/gocheok/again.mp3', seconds: 172.1, first: 0.416,
    key: 55, major: true, prog: [0, 3, 5, 4], a: '#ffd27a', b: '#ff8fc4', parts: [
      ['intro', 8, 'line', ['heart']], ['verse', 8, 'rows', ['wave']], ['pre', 2, 'vee', ['wave']], ['chorus', 9, 'vee', ['heart', 'star']], ['verse', 8, 'runway', ['wave', 'heart']], ['pre', 2, 'runway', ['wave']],
      ['chorus', 9, 'bvee', ['heart', 'star']], ['bridge', 4, 'ring', ['wave']], ['chorus', 7, 'ring', ['heart', 'wave']], ['outro', 12, 'bvee', ['heart']]] },
];
// What is played each time, by turns; the last is the encore. (All three every
// time: Yozi, 2026-12-27. [[0, 2], [1, 2]] would be a shorter show.)
export const SETS = [[0, 1, 2]];
export const beatS = (song) => 60 / song.bpm;
export const barsOf = (song) => song.parts.reduce((n, p) => n + p[1], 0);
export const songS = (song) => song.seconds || barsOf(song) * 4 * beatS(song);
// → [{ name, form, moves, sing, from, len }] in seconds from the song's start; the last goes on to its end.
export function partsOf(song) {
  const bar = 4 * beatS(song), first = song.first || 0;
  let n = 0;
  const at = song.parts.map((p) => { const from = first + n * bar; n += p[1]; return from; });
  at[0] = 0;
  return song.parts.map(([name, , form, moves, sing], i) => ({ name, form, moves, sing: !!sing, from: at[i], len: (at[i + 1] ?? songS(song)) - at[i] }));
}
export const darkAt = (song, t) => !!song.dark?.some(([p, q]) => t >= p && t < q);

// ---- The hour --------------------------------------------------------------------------
export const CYCLE = 3600, DOORS = 300; // a show every hour; the hall fills in the last five minutes
const OPEN = 10, TALK = 12, GUEST = 30, CALL = 22, END = 14, LEAVE = 60, BREAK = 50;

// The k-th show from its start: [{ part, from, len, song, was, then }]
// (was, then: the songs before and after it).
export function programme(k = 0, { songs = SONGS, sets = SETS } = {}) {
  const set = sets[k % sets.length], out = []; let t = 0;
  const put = (part, len, song = -1, was = -1, then = -1) => { out.push({ part, from: t, len, song, was, then }); t += len; };
  const encore = set.at(-1), main = set.slice(0, -1);
  put('open', OPEN, -1, -1, main[0]);
  main.forEach((i, n) => { if (n) put('talk', TALK, -1, main[n - 1], i); put('song', songS(songs[i]), i); });
  put('guest', GUEST, -1, main.at(-1), encore); put('call', CALL, -1, main.at(-1), encore);
  put('talk', TALK, -1, -1, encore); // (back out for the encore: no song just before)
  put('song', songS(songs[encore]), encore); put('end', END, -1, encore);
  return out;
}
export const showS = (k = 0, opt = {}) => { const p = programme(k, opt).at(-1); return p.from + p.len; };

// What is on at `sec` (clock seconds). encore: did the crowd fill the gauge?
// (false: they say goodbye right after the call.) →
// { k (which show), part, pt (s into it), len, song, live, next (s to the next show) }
// part: open song talk guest call end | leave idle practice doors
export function showAt(sec, { encore = true, songs = SONGS, sets = SETS } = {}) {
  const k = Math.floor(sec / CYCLE), t = sec - k * CYCLE, next = CYCLE - t, prog = programme(k, { songs, sets });
  const st = (p, live = false) => ({ k, t, song: -1, was: -1, then: -1, ...p, pt: t - p.from, live, next });
  let over = prog.at(-1).from + END;
  if (!encore) {
    const call = prog.find((p) => p.part === 'call'), end = call.from + call.len;
    over = end + END;
    if (t >= end && t < over) return st({ part: 'end', from: end, len: END, was: call.was }, true);
  }
  if (t < over) return st(prog.findLast((q) => t >= q.from), true);
  if (t < over + LEAVE) return st({ part: 'leave', from: over, len: LEAVE });
  if (t >= CYCLE - DOORS) return st({ part: 'doors', from: CYCLE - DOORS, len: DOORS });
  // Rehearsal: a break, then the steps of one song through, over and over (to
  // a plain beat: the songs themselves are kept for the show).
  let at = over + LEAVE;
  for (let n = 0; ; n++) {
    const song = n % songs.length, len = songS(songs[song]), stop = at + BREAK + len;
    if (stop > CYCLE - DOORS) return st({ part: 'idle', from: at, len: CYCLE - DOORS - at });
    if (t < at + BREAK) return st({ part: 'idle', from: at, len: BREAK });
    if (t < stop) return st({ part: 'practice', from: at + BREAK, len, song });
    at = stop;
  }
}
// The beat of the song on now: { beat, phase, name, energy } or null.
export function beatAt(st, songs = SONGS) {
  if (st.song < 0) return null;
  const song = songs[st.song], b = (st.pt - (song.first || 0)) / beatS(song), beat = Math.floor(b);
  const part = partsOf(song).findLast((p) => st.pt >= p.from) || partsOf(song)[0];
  return { beat, phase: b - beat, name: part.name, sing: part.sing, dark: st.live && darkAt(song, st.pt), energy: { intro: 0.5, verse: 0.55, pre: 0.75, chorus: 1, bridge: 0.7, outro: 0.6 }[part.name] };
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
// The group, as Yozi named them (2026-12-27): made up for the game. From the
// left of the line to the right; the one in the middle leads.
export const GROUP = { ko: '모레이즈', en: 'MOREIZ', members: [
  { ko: '시후', en: 'SIHOO', look: { model: 'suit-navy', dye: 'silver', hairStyle: 'comma' } },
  { ko: '사토루', en: 'SATORU', look: { model: 'varsity-black', dye: 'pink', hairStyle: 'layered' } },
  { ko: '지훈', en: 'JIHOON', look: { model: 'jacket-black', dye: 'brown', hairStyle: 'side' } },
  { ko: '현서', en: 'HYUNSEO', look: { model: 'shirt-white', dye: 'black', hairStyle: 'center' } },
  { ko: '찬영', en: 'CHANYOUNG', look: { model: 'suit-charcoal', dye: 'blue', hairStyle: 'side' } },
  { ko: '셰인', en: 'SHANE', look: { model: 'varsity-navy', dye: 'red', hairStyle: 'short' } },
  { ko: '크리스', en: 'CHRIS', look: { model: 'shirt-denim', dye: 'blonde', hairStyle: 'wolf' } },
] };
export const MEMBERS = GROUP.members.length;
// What they say between the songs, and at the end: [[second, who, key in
// data/gocheok-text.js]]. who: a member, or -1 for all of them.
export const WORDS = {
  walk: [[0.6, 3, 'mcThanks'], [6.2, 6, 'mcWalk']],
  again: [[0.6, 1, 'mcEncore'], [6.2, 2, 'mcAgain']],
  end: [[0.6, 3, 'mcBye'], [8.6, -1, 'mcBow']],
};
// The line being said now: { who, key, from (s into the part), n } or null.
export function wordsAt(st, songs = SONGS) {
  const list = st.live && (st.part === 'end' ? WORDS.end : st.part === 'talk' ? WORDS[songs[st.then].id] : null);
  const n = list ? list.findLastIndex(([at]) => st.pt >= at) : -1;
  return n < 0 ? null : { from: list[n][0], who: list[n][1], key: list[n][2], n };
}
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
    return each(place(list[Math.max(0, n - 1)].form), place(p.form), n ? pt - p.from : 99, () => (b.beat < 0 || b.dark ? null : DANCE_MOVES[move](b.phase, b.beat)));
  }
  const last = (s) => partsOf(songs[s]).at(-1).form, firstForm = (s) => partsOf(songs[s])[0].form;
  const greet = (bpm, id = 'heart') => (i) => ((Math.floor(pt / 2.5) + i) % 3 === 0 ? DANCE_MOVES[id](...clock(bpm)) : null);
  if (part === 'open') return pt < 4 ? null : each(firstForm(st.then), firstForm(st.then), 99);
  if (part === 'talk') return each(st.was < 0 ? firstForm(st.then) : last(st.was), firstForm(st.then), pt - 2, greet(96));
  if (part === 'guest') return st.len - pt < GUEST_BACK ? each('guest', firstForm(st.then), pt - (st.len - GUEST_BACK), greet(96)) : each(last(st.was), 'guest', pt, greet(100, 'heart'));
  if (part === 'end') { const f = st.was >= 0 ? last(st.was) : 'vee'; return each(f, f, 99, () => (pt < 9 ? DANCE_MOVES.heart(...clock(84)) : { spine: [0.75 * ease((pt - 9) / 0.6) * (1 - ease((pt - 12.6) / 0.8)), 0, 0] })); } // a deep bow
  return each('loose', 'loose', 99, (i) => ((Math.floor(pt / 6) + i) % 4 === 0 ? DANCE_MOVES[['step', 'shimmy', 'wave', 'star'][i % 4]](...clock(92)) : null)); // idle: trying a step here and there
}
