// The city's buildings and roads in less memory (a phone's): a corner's colour
// in 8 bytes instead of 12 and its normal in 4 instead of 12, with no
// difference to see. For a finished mesh: nothing merges or edits it after.
import * as THREE from 'three';

// 3 numbers a corner, padded to 4. All 4 are handed over: a chip without a
// 3-number kind of its own had each mesh rewritten for it the first time it
// was drawn (Seongsu's walls: 1.3 s when you first turned round, 2027-01-02).
function packed(attr, Kind, max, fourth = 0) {
  const n = attr.count, a = new Kind(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.round(Math.min(1, Math.max(max < 200 ? -1 : 0, attr.getComponent(i, k))) * max); a[i * 4 + 3] = fourth; }
  return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 4, 0, true);
}
// A wall's one-byte numbers (core/world.js) four to a corner, for the same reason.
function together(geo, names) {
  const list = names.filter((n) => geo.attributes[n]?.array instanceof Uint8Array && !geo.attributes[n].isInterleavedBufferAttribute);
  if (!list.length) return;
  const n = geo.attributes[list[0]].count, a = new Uint8Array(n * 4), all = new THREE.InterleavedBuffer(a, 4);
  list.forEach((name, k) => { const from = geo.attributes[name].array; for (let i = 0; i < n; i++) a[i * 4 + k] = from[i]; geo.setAttribute(name, new THREE.InterleavedBufferAttribute(all, 1, k)); });
}

export function slimGeometry(geo) {
  const { normal, color } = geo.attributes;
  if (normal?.array instanceof Float32Array) geo.setAttribute('normal', packed(normal, Int8Array, 127));
  if (color?.array instanceof Float32Array && color.itemSize === 3) geo.setAttribute('color', packed(color, Uint16Array, 65535, 65535));
  together(geo, ['facade', 'light', 'bays']);
  return geo;
}
