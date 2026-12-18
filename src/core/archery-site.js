// Modu Archery Range (모두 활터): a made-up 국궁 range at the foot of
// Inwangsan, near where the real Hwanghakjeong (황학정, 사직동) stands. Not a
// copy of Hwanghakjeong (Yozi 2026-12-18: "가상으로 만들어도 되지 않아?"), so it
// carries its own name and an ordinary range's look: a small pavilion
// (정자) behind one end of the shooting line (사대), three targets (과녁) 145 m away at
// real size (36.25 m on the 1/4 map), an earth bank (무겁) behind them and
// wind flags at both ends.
//
// Numbers in the landmark's own metres: the shooting line's middle is
// (0, 0) and the range runs to -z (north, along the foot of the hill; west
// is the city wall, too close). scripts/build-archery.mjs puts the landmark
// in the Gyeongbokgung district's map; game/archery-near.js and
// game/archery-range.js read these.
import { RANGE, SCALE, TARGET_W, TARGET_H } from './archery.js';

export const ARCHERY_SPOT = { lat: 37.5786, lon: 126.9651 }; // the shooting line (made up, a little south-east of the real pavilion so the range is on flat ground)
export const LANE = 2.4; // m between the targets' middles (and the archers' spots)
export const LANES = 3;
export const TARGET_Z = -RANGE * SCALE; // 36.25 m
export const FACE = { w: TARGET_W * SCALE, h: TARGET_H * SCALE, lean: 0.26 }; // the face, leaning back (rad)
export const PAVILION = { w: 6.4, d: 4.2, x: 4.6, z: 3.5, floor: 0.55 }; // behind the line at its east end (the path comes up the west side)
export const FIELD = { x0: -6, x1: 9.5, z0: TARGET_Z - 7, z1: PAVILION.z + PAVILION.d / 2 + 1.5 }; // the grass, landmark metres
export const PATH_X = -3.5; // the footpath from Sajik-ro reaches the line here
export const BANK = { z: TARGET_Z - 3.2, h: 1.1, w: 11 }; // the earth bank behind the targets
export const FLAGS = [[-4.6, -1.5], [4.6, TARGET_Z + 2]]; // wind flags: by the line, by the targets
export const SHOOT_R = 2.2; // m from a lane's spot on the line: the 🏹 button
export const laneX = (i) => (i - (LANES - 1) / 2) * LANE;
