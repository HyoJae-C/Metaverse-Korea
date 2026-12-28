// How many of the city's lights are still on, by the game's hour (Yozi
// 2026-12-28: "too many lights on at night; they should go out little by
// little, only a few left in the small hours"). Homes and offices go dark
// one window at a time through the evening, the shops' ground floors and
// signs later on, and before the dawn only a few of each are left.
//
// It costs the CPU two numbers a frame: every window has a number of its own
// (0…1, worked out on the graphics card from where it is) and is lit while
// that is under the share of its hour. No new draw calls, no new textures.
import { SKY_SUN } from './show-clock.js';

// [hour, share], from noon to noon (24 + h after midnight). HOMES: of the
// windows the wall textures light (about two in three). SHOPS: of the ground
// floors and the signs on the walls.
const HOMES = [[17.3, 0.3], [18.7, 0.7], [20.5, 0.6], [22, 0.43], [23, 0.31], [24, 0.2], [25, 0.12], [26, 0.07], [27, 0.045], [28.5, 0.04], [29.3, 0.08], [30.6, 0.2]];
const SHOPS = [[17.3, 1], [21, 1], [22, 0.78], [23, 0.54], [24, 0.34], [25, 0.21], [26, 0.13], [28.5, 0.1], [30.6, 0.2]];
function along(curve, hour) {
  const h = hour < 12 ? hour + 24 : hour;
  if (h < curve[0][0] || h > 24 + SKY_SUN.rise + 0.6) return curve[1][1]; // (by day no window glows; a show's own night in the daytime has the early evening's)
  let i = 1;
  while (i < curve.length - 1 && h > curve[i][0]) i++;
  const [h0, a] = curve[i - 1], [h1, b] = curve[i];
  return a + (b - a) * Math.min(1, (h - h0) / (h1 - h0));
}
export const homesLit = (hour) => along(HOMES, hour);
export const shopsLit = (hour) => along(SHOPS, hour);

// Shared by every material that has windows: x homes, y shops.
export const nightShare = { value: { x: HOMES[1][1], y: 1 } };
export function setNightHour(hour) {
  nightShare.value.x = homesLit(hour);
  nightShare.value.y = shopsLit(hour);
}

// A wall's or a sign's own number, 0…255, the same whenever it is built again.
export function lightSeed(x, z, n = 0) {
  let h = Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ Math.imul(n + 1, 83492791);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) & 255;
}

// lightOn(cell, seed, share, blur): how lit one window is, 0…1. It fades out
// over a few seconds. blur: how many windows one pixel covers; far off, where
// single ones would flicker, they all dim together.
export const LIGHT_GLSL = `uniform vec2 uNightShare;
float lightOn(vec2 cell, float seed, float share, float blur) {
  vec3 p = fract(vec3(cell, seed) * vec3(0.1031, 0.1030, 0.0973) + 0.17);
  p += dot(p, p.yzx + 33.33);
  float mine = fract((p.x + p.y) * p.z);
  return mix(smoothstep(-0.004, 0.004, share - mine), share, smoothstep(0.6, 1.6, blur));
}`;
