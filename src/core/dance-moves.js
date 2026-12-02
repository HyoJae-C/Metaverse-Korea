// Dance moves learned at Modu Dance Academy (game/dance-academy.js) and then
// played from the emote wheel (ui/emote-wheel.js). The game's own moves,
// made of plain dance steps (side steps, waves, points, a spin): no idol's
// choreography is copied.
//
// Like the club dances in model-pack.js: radians added per bone over the
// idle clip. Upper arms: -x swings the arm forward and up (to -2.8,
// overhead), y swings it out to the side (-y left, +y right). Each move is
// fn(phase, beat): phase 0–1 within the beat, beat counting up from 0, so it
// can follow the academy's music or a steady clock.
//
// Small and in the first download: someone may dance one next to you
// anywhere. Names, prices and the lesson are in the academy's own module.

const hit = (ph) => Math.pow(Math.sin(Math.min(1, ph * 1.6) * Math.PI / 2), 0.6); // snaps in, holds
const bounce = (ph, k = 0.05) => Math.abs(Math.sin(ph * Math.PI)) * k;

export const DANCE_MOVES = {
  // 입문 (starter)
  step(ph, b) { // side step and clap on every other beat
    const side = b % 2 ? 1 : -1, k = Math.sin(ph * Math.PI), clap = b % 2 ? hit(ph) : 0;
    return { bob: bounce(ph, 0.04), turn: side * 0.15, spine: [0, 0, -0.1 * side * k], armL: [-1.1 - 0.2 * clap, -0.5 + 0.5 * clap, 0], armR: [-1.1 - 0.2 * clap, 0.5 - 0.5 * clap, 0], foreL: [-1.0, 0, 0], foreR: [-1.0, 0, 0], legL: [0, 0, side < 0 ? -0.22 * k : 0], legR: [0, 0, side > 0 ? 0.22 * k : 0] };
  },
  pump(ph, b) { // bounce with a fist pumped up, left then right
    const r = Math.floor(b / 2) % 2 === 0, k = hit(ph), d = Math.abs(Math.sin(ph * Math.PI));
    return { bob: -0.04 * d, spine: [0.1 * d, 0, 0], head: [0.15 * d, 0, 0], armR: r ? [-2.6 * k, 0.2, 0] : [-0.5, 0.5, 0], armL: r ? [-0.5, -0.5, 0] : [-2.6 * k, -0.2, 0], foreR: r ? [-0.3, 0, 0] : [-1.6, 0, 0], foreL: r ? [-1.6, 0, 0] : [-0.3, 0, 0], kneeL: [0.3 * d, 0, 0], kneeR: [0.3 * d, 0, 0], legL: [-0.15 * d, 0, 0], legR: [-0.15 * d, 0, 0] };
  },
  heart(ph, b) { // a big heart with both arms over the head, swaying
    const s = (b % 2 ? 1 : -1) * Math.sin(ph * Math.PI);
    return { bob: bounce(ph, 0.035), spine: [0, 0, 0.14 * s], head: [0, 0, -0.12 * s], armL: [-2.5, -0.6, 0], armR: [-2.5, 0.6, 0], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0], legL: [0, 0, -0.08 * Math.max(0, -s)], legR: [0, 0, 0.08 * Math.max(0, s)] };
  },
  // 중급 (middle)
  wave(ph, b) { // a body wave rolling down, arms flowing forward
    const w = Math.sin((ph + (b % 2)) * Math.PI);
    return { bob: 0.04 + w * 0.05, spine: [0.3 * w, 0, 0], head: [-0.25 * w, 0, 0], armL: [-1.4 - 0.7 * w, -0.25, 0], armR: [-1.4 + 0.7 * w, 0.25, 0], foreL: [-0.7 + 0.4 * w, 0, 0], foreR: [-0.7 - 0.4 * w, 0, 0], kneeL: [0.35 * Math.max(0, w), 0, 0], kneeR: [0.35 * Math.max(0, w), 0, 0] };
  },
  star(ph, b) { // point up to one corner, then sweep down across the body
    const up = b % 2 === 0, r = Math.floor(b / 2) % 2 === 0, k = hit(ph), side = r ? 1 : -1;
    const arm = up ? [-2.7 * k, 0.5 * side, 0] : [-0.9, -0.6 * side, 0];
    const other = [-0.3, -0.4 * side, 0];
    return { bob: bounce(ph, 0.05), turn: side * (up ? 0.35 : -0.2), spine: [up ? -0.08 : 0.15, 0, -0.12 * side * k], head: [up ? -0.25 : 0.2, 0, 0], armR: r ? arm : mirror(other), armL: r ? other : mirror(arm), foreL: [-0.2, 0, 0], foreR: [-0.2, 0, 0], legL: [up && !r ? -0.3 * k : 0, 0, 0], legR: [up && r ? -0.3 * k : 0, 0, 0] };
  },
  shimmy(ph, b) { // shoulders shaking, stepping side to side
    const side = Math.floor(b / 2) % 2 ? 1 : -1, sh = Math.sin(ph * Math.PI * 4);
    return { bob: Math.abs(sh) * 0.025, turn: side * 0.25, spine: [0.05, 0.18 * sh, 0], head: [0, -0.1 * sh, 0], armL: [-0.6, -0.9 + 0.18 * sh, 0], armR: [-0.6, 0.9 + 0.18 * sh, 0], foreL: [-1.6, 0, 0], foreR: [-1.6, 0, 0], legL: [0, 0, side < 0 ? -0.25 : 0], legR: [0, 0, side > 0 ? 0.25 : 0] };
  },
  // 고급 (advanced)
  spin(ph, b) { // three beats of hip groove, then a full turn on the fourth and a pose
    const n = b % 4;
    if (n === 3) {
      const k = ph * ph * (3 - 2 * ph);
      return { spin: k * Math.PI * 2, bob: 0.05 * Math.sin(ph * Math.PI), armL: [-2.7, -0.2, 0], armR: [-0.4, 1.3, 0], foreL: [-0.4, 0, 0], foreR: [-0.2, 0, 0], head: [-0.15, 0, 0], legL: [-0.4 * Math.sin(ph * Math.PI), 0, 0], kneeL: [0.7 * Math.sin(ph * Math.PI), 0, 0] };
    }
    const s = n === 1 ? 1 : -1, k = Math.sin(ph * Math.PI);
    return { bob: bounce(ph, 0.04), turn: 0.2 * s, spine: [0, 0, 0.2 * s * k], head: [0, 0, -0.1 * s], armL: [-0.3, -0.7, 0], armR: [-0.3, 0.7, 0], foreL: [-1.2, 0, 0], foreR: [-1.2, 0, 0], legL: [0, 0, s < 0 ? -0.2 * k : 0], legR: [0, 0, s > 0 ? 0.2 * k : 0] };
  },
  freeze(ph, b) { // power hits down on the beat, then a freeze pose every fourth beat
    const n = b % 4, k = hit(ph);
    if (n === 3) return { bob: -0.08, turn: -0.4, spine: [0.15, -0.3, 0.12], head: [0.1, 0.35, 0], armR: [-2.75, 0.35, 0], foreR: [0, 0, 0], armL: [-1.0, -1.1, 0], foreL: [-1.9, 0, 0], kneeL: [0.6, 0, 0], kneeR: [0.25, 0, 0], legL: [-0.45, 0, -0.15], legR: [0, 0, 0.25] };
    const r = n === 1;
    return { bob: -0.07 * k, turn: r ? 0.3 : -0.3, spine: [0.25 * k, 0, 0], head: [0.18 * k, 0, 0], armL: [-0.6 + 0.4 * k, -0.75, 0], armR: [-0.6 + 0.4 * k, 0.75, 0], foreL: [-1.5 * (1 - k), 0, 0], foreR: [-1.5 * (1 - k), 0, 0], kneeL: [0.45 * k, 0, 0], kneeR: [0.45 * k, 0, 0], legL: [-0.3 * k, 0, 0], legR: [-0.3 * k, 0, 0] };
  },
};
function mirror([x, y, z]) { return [x, -y, -z]; }

// The order on the academy's list and the wheel's emoji for each.
export const DANCE_IDS = ['step', 'pump', 'heart', 'wave', 'star', 'shimmy', 'spin', 'freeze'];
export const DANCE_EMOJI = { step: '👏', pump: '✊', heart: '🫶', wave: '🌊', star: '⭐', shimmy: '💫', spin: '🌀', freeze: '🔥' };

// A dance played from the wheel lasts this long, at a steady 120 bpm.
export const DANCE_EMOTE_S = 4;
export const DANCE_BPM = 120;
export const DANCE_BEATS = DANCE_EMOTE_S * DANCE_BPM / 60; // 8

// Level 1 입문 (starter), 2 중급, 3 고급, and how many days of lessons each
// takes (one lesson a day, Yozi 2026-12-03). The server has its own copy.
export const DANCE_LEVEL = { step: 1, pump: 1, heart: 1, wave: 2, star: 2, shimmy: 2, spin: 3, freeze: 3 };
export const LEVEL_DAYS = { 1: 2, 2: 3, 3: 5 };
export const danceDays = (id) => LEVEL_DAYS[DANCE_LEVEL[id]] || 1;
// A move goes on the wheel after its first day, but dances only as far as
// it's learned: the first beats of the 8 (Yozi 2026-12-03). → 1..8
export const learnedBeats = (id, days) => Math.max(0, Math.min(DANCE_BEATS, Math.ceil(DANCE_BEATS * Math.min(days, danceDays(id)) / danceDays(id))));

// The pose of move `id` t seconds in (for the wheel's 4-second dance).
export function dancePoseAt(id, t, bpm = DANCE_BPM) {
  const f = DANCE_MOVES[id];
  if (!f) return null;
  const s = Math.max(0, t) * bpm / 60;
  return f(s % 1, Math.floor(s));
}
