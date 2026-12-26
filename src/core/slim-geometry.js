// The city's buildings and roads in less memory (a phone's): a corner's colour
// in 8 bytes instead of 12 and its normal in 4 instead of 12, with no
// difference to see. For a finished mesh: nothing merges or edits it after.
import * as THREE from 'three';

// 3 numbers a corner, padded to 4 (graphics chips want them so).
function packed(attr, Kind, max) {
  const n = attr.count, a = new Kind(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.round(Math.min(1, Math.max(max < 200 ? -1 : 0, attr.getComponent(i, k))) * max);
  return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true);
}

export function slimGeometry(geo) {
  const { normal, color } = geo.attributes;
  if (normal?.array instanceof Float32Array) geo.setAttribute('normal', packed(normal, Int8Array, 127));
  if (color?.array instanceof Float32Array && color.itemSize === 3) geo.setAttribute('color', packed(color, Uint16Array, 65535));
  return geo;
}
