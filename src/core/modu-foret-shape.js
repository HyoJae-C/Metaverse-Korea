// Modumodu Foret (모두모두 포레): the two home towers by Seoul Forest Station,
// where two real 200 m apartment towers stand (the name and the design are
// our own). Real place, 1/4 of the real size: each tower's outline follows
// OpenStreetMap's (scripts/data/modu-foret-osm.json, within 1 m:
// tests/modu-foret.test.mjs) and it is 50 m high.
//
// A tower is three wings in a T, in its own frame (metres, the middle of the
// outline at 0, 0): two side by side in a bar and a third, shorter one behind
// their joint. Shared by the map (scripts/build-seongsu.mjs: the walls and
// the home's door) and the model (core/modu-foret-model.js).
export const FORET_H = 50;
// [x0, z0, x1, z1, height, where its dark band is (0..1 of its height)]
export const FORET_WINGS = [
  [-6.24, 0.4, 0.03, 3.8, 1, 0.56],
  [0.03, 0.4, 6.3, 3.8, 1, 0.56],
  [-2.03, -4.6, 1.96, 0.4, 0.82, 0.5],
];
// The T's outline (the three wings as one wall).
export const FORET_OUTLINE = [[1.96, -4.6], [-2.03, -4.6], [-2.03, 0.4], [-6.24, 0.4], [-6.24, 3.8], [6.3, 3.8], [6.3, 0.4], [1.96, 0.4]];
// Where each stands (world metres) and how it is turned.
export const FORET_TOWERS = [
  { x: -263.96, z: -10.68, ry: 2.145 }, // A: the home's door is in its east wall, facing Wangsimni-ro and the station
  { x: -271.17, z: 12.64, ry: 2.154 }, // B
];
// A point of a tower's own frame on the map (the same turn as three.js rotation.y).
export function foretAt(t, x, z) {
  const c = Math.cos(t.ry), s = Math.sin(t.ry);
  return [Math.round((t.x + x * c + z * s) * 10) / 10, Math.round((t.z - x * s + z * c) * 10) / 10];
}
// The home's door: the middle of tower A's wing nearer the station, on the bar's outer wall.
export const FORET_DOOR = [-3.1, 3.8];
