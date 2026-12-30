// Seoul Dal (서울달): the tethered gas balloon in Yeouido Park. A big pale
// "moon" on a cable, with a ring-shaped gondola hanging under it: you board
// on the ground, it winches up over Yeouido, waits at the top so you can
// look down on the Han River, and comes back down.
//
// One shared clock (the wall clock), like the Namsan cable car: every player
// sees the balloon at the same height at the same moment, and everyone who
// boards in the same window rides up together.
//
// The real one (checked 2026-11-09, Seoul city and news reports): opened in
// 2024, rises to about 130 m for about 15 minutes, up to 20 people a flight,
// open every day 12:00-22:00 since April 2026, adults 25,000 won. The game's
// goes as high (130 m: over the office towers, about the 63 tower's top) but
// is shorter (a 3-minute cycle) and smaller (DAL.max).
//
// Pure: no three.js here (the model and the ride are game/seoul-dal.js).

import { QUARTER } from './world-scale.js';

// The balloon, its gondola and its pad against the drawing they were made as
// (its balloon 9 m round the middle): the real one is 22 m across, 1/4 of it
// here like everything on the street. How high it goes is not changed.
export const DAL_K = QUARTER ? 2.75 / 9 : 1;
export const DAL = {
  k: DAL_K,
  fare: 25000, // won, the same as the real adult ticket
  top: 130, // metres up at the top, like the real one: over the towers round the park (up to 112 m) and level with the 63 tower's top (132 m)
  board: 40, // seconds on the ground with the gate open
  rise: 50, // seconds going up
  hover: 40, // seconds at the top: time for the view and a photo
  sink: 50, // seconds coming down
  close: 5, // the gate shuts this many seconds before lift-off
  deck: 0.25 * DAL_K, // the gondola's floor above the pad when it's down
  ring: 3.3 * DAL_K, // riders stand this far from the cable, round the ring
  max: 5, // people a flight (the real one takes 20; a quarter here, like the map,
  //         so the gondola stays roomy and a chat up top isn't crowded); the rest take a waiting ticket
  slots: 10, // places round the ring (twice the riders: two who board at once rarely share one)
  turn: 25, // seconds a called ticket has to board (15 was too short to notice and walk back)
  call: 150, // m: a called ticket can board from this far (it puts you in the gondola)
  near: QUARTER ? 5 : 13, // m from the cable: the gate's button works anywhere round the pad, not only at the gate
  load: 650, // m: the balloon is loaded and drawn within this of it
};
DAL.cycle = DAL.board + DAL.rise + DAL.hover + DAL.sink;

const ease = (u) => u * u * (3 - 2 * u); // start and stop gently

// Where the balloon is at time t (seconds): h is the gondola floor's height
// above the pad; phase is 'board', 'up', 'top' or 'down'; left is how many
// seconds that phase has to go; n counts flights (it goes up once per cycle).
export function dalAt(t) {
  const { board, rise, hover, sink, cycle, top } = DAL;
  const n = Math.floor(t / cycle);
  const p = t - n * cycle;
  if (p < board) return { phase: 'board', h: 0, left: board - p, n };
  if (p < board + rise) { const u = (p - board) / rise; return { phase: 'up', h: top * ease(u), left: board + rise - p, n }; }
  if (p < board + rise + hover) return { phase: 'top', h: top, left: board + rise + hover - p, n };
  const u = (p - board - rise - hover) / sink;
  return { phase: 'down', h: top * (1 - ease(u)), left: cycle - p, n };
}
// The gate is open while it waits on the ground, until just before it goes.
export const gateOpen = (s) => s.phase === 'board' && s.left > DAL.close;
// Seconds until the gate next opens (0: open now).
export function opensIn(t) {
  const s = dalAt(t);
  if (gateOpen(s)) return 0;
  return s.phase === 'board' ? s.left + DAL.cycle - DAL.board : s.left + (s.phase === 'up' ? DAL.hover + DAL.sink : s.phase === 'top' ? DAL.sink : 0);
}
export const dalClock = () => Date.now() / 1000;

// Where someone aboard flight dl - 1 (their shared "dl") stands, in height,
// at time t: from the clock, the same as the balloon, so a rider up there
// never bobs behind it while their sent heights catch up. null once that
// flight has landed (or before it): then their sent height again.
export function dalRiderY(dl, t) {
  const n = Number(dl) - 1;
  if (!(n >= 0)) return null;
  const s = dalAt(t);
  return s.n === n ? s.h + DAL.deck + 0.02 : null;
}
// A rider's place in the gondola, in the balloon's own frame (x, z from the
// cable): slot k of DAL.slots round the ring, facing out.
export function riderSpot(k) {
  const a = ((k % DAL.slots) / DAL.slots) * Math.PI * 2;
  return { x: Math.sin(a) * DAL.ring, z: Math.cos(a) * DAL.ring, ry: a };
}
// m:ss for the buttons.
export const clock = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
