// The Hongdae escape room (홍대 방탈출) "The Last Show": an underground live
// club, CLUB dB, on its closing night. Ten minutes before the last show of
// the Neon Raccoons the band is gone and only the setlist is left: the
// players are the crew, and must have the stage ready and the curtain up
// in 25 minutes. Its heart is sound. Nothing to read: numbers, colours,
// sounds and pictures only. A made-up club and a made-up band.
// Ten puzzles (bit k of a game's `done`) in three rooms:
//   the green room
//   0 the tour posters: the one in the polaroid (three corners) → its date opens the band's locker
//   1 the walkman's melody, played on the warm-up keys → the backstage pass
//   backstage (2 to 4 in any order)
//   2 the amp's four knobs, as the coloured tape strips say → a digit
//   3 the cables: the mixer channels of the three things the singer wants up → a digit
//   4 the setlist, slow to fast (or fast to slow) by the records' tempos → a digit
//   5 the stage door: the four digits in the pass's order
//   the stage (6 to 8 in any order)
//   6 the drummer's in-ear pattern, played on the kit (backwards if the stick says so)
//   7 the four front lights: each band member's colour on their spot, the plot seen from the floor
//   8 the howling monitor: find it, turn it down → the encore's score
//   9 the encore: the score, then the last chord all together → the curtain goes up
// A team plays it exactly as one player does (Yozi 2026-12-12, after a game
// of Seongsu with a friend: "take out the doing-together"): everyone sees and
// hears every clue, anyone can play anything, the last chord is the same as
// alone. (Before: the one wearing the walkman or in-ear could not play, clues
// were dealt out, the chord took two people.) TEAM_CHORD_MS and extra.hold
// stay readable for runs started before; nothing new sets a rule on them.
// On the server the shared frame does the same for every room (SQL 132:
// the room functions get n = 1 and every piece shown).
//
// Signed in, the server makes the answers and judges every move
// (supabase/122_escape_hongdae.sql does what makePuzzle, cluesFor and act do
// here). Not in the first download: it comes with game/escape-hongdae-ui.js.
import { together } from './escape-rules.js';

export const ICONS = ['moon', 'bolt', 'raccoon', 'rain', 'train', 'fire', 'wave', 'star'];
export const POSTER_COLORS = ['red', 'blue', 'yellow', 'green'];
export const BORDERS = ['stripes', 'dots', 'zigzag'];
export const INSTRUMENTS = ['vocal', 'keys', 'kick', 'snare', 'guitar', 'bass']; // (the stage's six lines, in the patch bay)
export const DRUMS = ['kick', 'snare', 'hat', 'tom', 'crash'];
export const KNOBS = ['red', 'blue', 'yellow', 'green']; // (the amp's caps, left to right)
export const PASS = ['amp', 'mixer', 'light', 'drum']; // (the four places a stage-door digit comes from)
export const LIGHTS = { R: 4, G: 2, B: 1 }; // a light's colour: its switches as bits (R+B = 5 purple, R+G = 6 yellow, G+B = 3 cyan, 7 white)
export const BAND = 4; // (the band's four members)
export const PARTS = ['keys', 'drums', 'guitar', 'mic']; // (the encore's four places)
export const MONITORS = 6;
// The last chord: each of the four places struck once after the score, in
// any order, with no time limit (was 8 s: walking between the four places
// took a player about 12 s, so the curtain never rose — 2026-12-12).
export const TEAM_CHORD_MS = 1500, SOLO_CHORD_MS = 60 * 60 * 1000;

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
const has = (done, k) => ((done >> k) & 1) === 1;
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]);

// Six posters: colour, picture, border and date. The answer is the only one
// with all three corners the polaroids show, and no two corners are enough.
export function makePosters(rnd) {
  for (;;) {
    const seen = new Set(), list = [];
    while (list.length < 6) {
      const q = { color: pick(POSTER_COLORS.slice(0, 3), rnd), icon: pick(ICONS.slice(0, 3), rnd), border: pick(BORDERS, rnd) };
      const key = q.color + q.icon + q.border;
      if (!seen.has(key)) { seen.add(key); list.push(q); }
    }
    const a = list[0];
    const both = (x, y) => list.filter((q) => q[x] === a[x] && q[y] === a[y]).length;
    if (both('color', 'icon') < 2 || both('color', 'border') < 2 || both('icon', 'border') < 2) continue;
    const dates = new Set();
    while (dates.size < 6) dates.add(String(int(1, 12, rnd)).padStart(2, '0') + String(int(1, 28, rnd)).padStart(2, '0'));
    const ds = [...dates];
    const posters = shuffle(list.map((q, i) => ({ ...q, date: ds[i], answer: i === 0 })), rnd);
    const at = posters.findIndex((q) => q.answer);
    return { posters: posters.map(({ answer, ...q }) => q), at };
  }
}

// The light that is right on a member's spot. The plot is drawn as the
// crowd sees the stage (left to right from the floor); the lights are named
// as you see them standing on the stage facing the crowd: mirrored.
export const lightsFor = (plot, colors) => [0, 1, 2, 3].map((j) => colors[plot[3 - j]]);

export function makePuzzle(rnd = Math.random) {
  const { posters, at } = makePosters(rnd);
  const melody = [int(1, 8, rnd)];
  while (melody.length < 5) {
    const n = int(1, 8, rnd);
    if (n !== melody[melody.length - 1] || rnd() < 0.25) melody.push(n);
  }
  const knobs = KNOBS.map(() => int(1, 10, rnd));
  const patch = shuffle([0, 1, 2, 3, 4, 5], rnd); // patch[i] = the channel (0-5) instrument i's cable ends in
  const want = shuffle([0, 1, 2, 3, 4, 5], rnd).slice(0, 3).sort((a, b) => a - b);
  const songs = shuffle(ICONS, rnd).slice(0, 6);
  const bpms = shuffle(Array.from({ length: 23 }, (_, i) => 70 + i * 5), rnd).slice(0, 6);
  const slowFirst = rnd() < 0.5;
  const setlist = songs.map((icon, i) => ({ icon, bpm: bpms[i] })).sort((a, b) => (slowFirst ? a.bpm - b.bpm : b.bpm - a.bpm)).map((s) => s.icon);
  const digits = PASS.map(() => int(0, 9, rnd));
  const pass = shuffle([0, 1, 2, 3], rnd); // the pass's pictures, in order: indexes into PASS
  const beat = Array.from({ length: 6 }, () => int(0, DRUMS.length - 1, rnd));
  const back = rnd() < 0.5;
  const plot = shuffle([0, 1, 2, 3], rnd); // plot[i] = the member on the i-th spot, from the floor, left to right
  const mixes = shuffle([5, 6, 3, 7], rnd), plain = shuffle([4, 2, 1], rnd);
  const colors = shuffle([mixes[0], mixes[1], plain[0], pick([mixes[2], plain[1]], rnd)], rnd); // colors[m]: member m's shirt (at least two mixed)
  const howl = int(0, MONITORS - 1, rnd);
  const score = [0, 1, 2, 3];
  while (score.length < 7) score.push(int(0, 3, rnd));
  const encore = shuffle(score, rnd);
  const door = pass.map((i) => digits[i]).join('');
  const lit = lightsFor(plot, colors);
  return {
    posters, melody, knobs, patch, want, songs: songs.map((icon, i) => ({ icon, bpm: bpms[i] })), slowFirst, digits, pass, beat, back, plot, colors, howl, encore,
    ans: [posters[at].date, melody, knobs, want.map((i) => patch[i]).sort((a, b) => a - b), setlist, door, back ? [...beat].reverse() : beat, lit, howl, encore],
    reveal: [null, melody.join(' '), knobs.join(' '), want.map((i) => patch[i] + 1).sort((a, b) => a - b).join(' '), null, null, null, null, null, null],
  };
}

// Who holds the walkman (puzzle 1) and the in-ear (6): extra.hold = { walkman: member, iem: member }.
const holder = (extra, item) => extra?.hold?.[item];

// What member `me` of n sees (away: members whose pieces everyone sees).
export function cluesFor(p, done, me, _n, { away = [], extra = {} } = {}) {
  const n = 1; // (a team sees and hears all of it, as one player does: Yozi 2026-12-12)
  const mine = (i) => n <= 1 || i % n === me || away.includes(i % n);
  const deal = (a) => a.map((x, i) => (mine(i) ? x : null));
  const hears = (item) => n <= 1 || holder(extra, item) === me || away.includes(holder(extra, item));
  const out = { n, hold: { ...(extra.hold || {}) }, posters: p.posters };
  // The polaroids: one corner each (colour, picture, border).
  const a = p.posters[p.posters.findIndex((q) => q.date === p.ans[0])];
  out.corners = deal([a.color, a.icon, a.border]);
  if (has(done, 0)) {
    out.first = p.melody[0]; // (the sticker on the first key)
    out.melody = hears('walkman') ? p.melody : null;
  }
  if (has(done, 1)) {
    out.tapes = deal(p.knobs);
    out.patch = mine(0) ? p.patch : null;
    out.want = mine(1) ? p.want : null;
    out.songs = deal(p.songs);
    out.icons = p.songs.map((x) => x.icon); // (the setlist's six pictures, out of order: everyone)
    out.slowFirst = mine(n - 1) ? p.slowFirst : null;
    out.pass = p.pass;
    out.digits = PASS.map((x, i) => (i === 3 || has(done, [2, 3, 4][i]) ? p.digits[i] : null)); // (the drum pad shows its digit once tapped with the sticks: always)
  }
  if (has(done, 5)) {
    out.beat = hears('iem') ? p.beat : null;
    out.back = n <= 1 || holder(extra, 'iem') !== me ? p.back : null; // (the stick: someone else reads it)
    out.plot = mine(0) ? p.plot : null;
    out.colors = mine(1 % n) ? p.colors : null;
    out.howl = p.howl; // (a sound to walk to: where it is must be known to play it)
  }
  if (has(done, 8)) out.encore = p.encore;
  out.enc = extra.enc || 0; // (how far the encore has gone)
  out.chord = Object.keys(extra.chord || {}).length;
  return out;
}

// What a move answers (the server's escape_act_hongdae does the same).
//   take { item: 'walkman' | 'iem' }        put it on (in a team the one wearing it hears, but cannot play)
//   keys { notes: [1-8 x5] }                 puzzle 1
//   amp { v: [0-10 x4] }                     puzzle 2
//   faders { up: [channels] }                puzzle 3
//   cues { order: [icons x6] }               puzzle 4
//   drums { hits: [0-4 x6] }                 puzzle 6
//   lights { rgb: [0-7 x4] }                 puzzle 7
//   mute { i }                               puzzle 8
//   hit { part }                             puzzle 9: the score, one hit at a time (a wrong one starts it again)
//   chord { part }                           puzzle 9: the last chord, all together
export function act(p, g, what, arg = {}) {
  const { done, extra = {}, me, now } = g;
  const n = 1; // (a team plays it as one player does: no moves that need two)
  const ready = (k) => !has(done, k) && (done & NEED[k]) === NEED[k];
  const wrong = { wrong: true, right: false, lock_ms: 2000 };
  const blocked = (item) => n > 1 && holder(extra, item) === me; // (wearing it, in a team: the cable does not reach)
  if (what === 'take') {
    const item = arg.item;
    if (item === 'walkman' ? !has(done, 0) : item === 'iem' ? !has(done, 5) : true) return { status: 'stage' };
    return { extra: { ...extra, hold: { ...(extra.hold || {}), [item]: me } }, took: item };
  }
  if (what === 'keys') {
    if (!ready(1)) return { status: 'stage' };
    if (blocked('walkman')) return { status: 'stage', why: 'held' };
    return same(arg.notes, p.ans[1]) ? { right: true, set_done: 2 } : wrong;
  }
  if (what === 'amp') {
    if (!ready(2)) return { status: 'stage' };
    return same(arg.v, p.ans[2]) ? { right: true, set_done: 4 } : wrong;
  }
  if (what === 'faders') {
    if (!ready(3)) return { status: 'stage' };
    const up = Array.isArray(arg.up) ? [...new Set(arg.up)].sort((a, b) => a - b) : null;
    return same(up, p.ans[3]) ? { right: true, set_done: 8 } : wrong;
  }
  if (what === 'cues') {
    if (!ready(4)) return { status: 'stage' };
    return same(arg.order, p.ans[4]) ? { right: true, set_done: 16 } : wrong;
  }
  if (what === 'drums') {
    if (!ready(6)) return { status: 'stage' };
    if (blocked('iem')) return { status: 'stage', why: 'held' };
    return same(arg.hits, p.ans[6]) ? { right: true, set_done: 64 } : wrong;
  }
  if (what === 'lights') {
    if (!ready(7)) return { status: 'stage' };
    return same(arg.rgb, p.ans[7]) ? { right: true, set_done: 128 } : wrong;
  }
  if (what === 'mute') {
    if (!ready(8)) return { status: 'stage' };
    return arg.i === p.ans[8] ? { right: true, set_done: 256 } : { ...wrong, lock_ms: 1000 };
  }
  if (what === 'hit') {
    if (!ready(9)) return { status: 'stage' };
    const at = extra.enc || 0;
    if (at >= p.encore.length) return { enc: at };
    if (arg.part !== p.encore[at]) return { extra: { ...extra, enc: 0 }, enc: 0, miss: true };
    return { extra: { ...extra, enc: at + 1 }, enc: at + 1 };
  }
  if (what === 'chord') {
    if (!ready(9) || (extra.enc || 0) < p.encore.length) return { status: 'stage' };
    if (!(arg.part >= 0 && arg.part < PARTS.length)) return null;
    // A team: two different members strike within 1.5 s (not all: one who has
    // left the room must not keep the curtain down). Alone: all four places, any time.
    if (n > 1) {
      const c = { ...(extra.chord || {}), [me]: now };
      const live = Object.values(c).filter((at) => at >= now - TEAM_CHORD_MS).length;
      const open = live >= 2;
      return { extra: { ...extra, chord: c }, open, set_done: open ? 512 : 0 };
    }
    const tg = together(extra, 'chord', arg.part, 0, 1, PARTS.length, 0, SOLO_CHORD_MS, now);
    return { extra: tg.extra, open: tg.open, set_done: tg.open ? 512 : 0 };
  }
  return null;
}

export const NEED = [0, 1, 2, 2, 2, 28, 32, 32, 32, 448];
export const rules = {
  id: 'hongdae', puzzles: 10, need: NEED, locks: [0, 5], mins: 25, hints: 4, fire: 3,
  makePuzzle, cluesFor, act,
};
