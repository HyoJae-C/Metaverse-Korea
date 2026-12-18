// Modu Archery Field (모두 양궁장): a made-up Olympic-style (recurve) field
// in Ttukseom Han River Park, on the grass between the riverside walk and
// the Han River path, where the walk down from Seongsu comes in (Yozi
// 2026-12-18 chose Ttukseom; no real field stands there).
//
// Numbers in the field's own metres: the shooting line's middle is (0, 0),
// the targets stand to -z (east, towards Jamsil), the lanes run along x
// (-x is north, the riverside walk's side; +x the river's). The length is
// the real 70 m at the map's 1/4; the targets, the tent, the benches and the
// board are people-sized (core/recurve.js).
import { RANGE, SCALE, CENTRE_Y } from './recurve.js';

// Where it sits in Ttukseom park's own frame (scripts/build-seongsu.mjs
// PARK: X along the bank, growing west; Z inland from the bank, the Han
// River path at Z 14, the riverside walk at Z 34): the line at X -18, the
// lanes' middle at Z 24, shooting east (-X).
export const PARK_SPOT = { X: -18, Z: 24 };
export const LANES = 4;
export const LANE = 2.5; // m between lanes
export const laneX = (i) => (i - (LANES - 1) / 2) * LANE;
export const TARGET_Z = -RANGE * SCALE; // -17.5
const LEAN = 0.21; // rad (~12°)
export const BALE = { w: 1.3, h: 1.3, d: 0.38, lean: LEAN, foot: CENTRE_Y - 0.65 * Math.cos(LEAN) }; // the boss (straw/foam), leaning back; foot: its bottom edge above the grass, so the gold's middle is at CENTRE_Y
export const FIELD = { x0: -7.4, x1: 6.6, z0: TARGET_Z - 3.6, z1: 7.4 }; // the field's turf
export const WAIT_Z = 3; // the waiting line behind the shooting line
export const TENT = { x: -1.2, z: 5.4, w: 6, d: 2.6, h: 2.5 }; // the archers' shade behind the line
export const BENCHES = [[-5.2, 6.4], [2.8, 6.6], [5.2, 6.4]]; // spectators behind the tent's sides (x, z), facing the targets
export const BOARD = { x: -6.6, z: TARGET_Z + 4.5, w: 3.6, h: 2, up: 1.4, ry: -0.55 }; // the score board, north side, turned to the line
export const NET = { z: TARGET_Z - 3, h: 3.2, w: 13 }; // the safety net behind the targets
export const SOCKS = [[-6.8, -0.8], [6.2, -0.8], [6.2, TARGET_Z + 1.4]]; // windsock poles
export const SHOOT_R = 1.4; // m from a lane's spot on the line: the 🎯 button
export const SPOT_Z = 0.4; // where an archer stands, just behind the line
