// Cut a mesh as big as the city (walls, roofs, roads) into tiles, so what is
// off screen or past the fog is skipped (core/enclosure.js FarCull). With the
// size switch on (?scale=quarter) these hold ~580,000 triangles, drawn whole
// every frame before. The tiles share the mesh's own buffers and material:
// only the order of its triangles is new.
import * as THREE from 'three';
import { addFine } from './fine-detail.js';
import { CUTE, nearAndFar } from '../core/cute.js';
import { slimGeometry } from '../core/slim-geometry.js';

export function splitMesh(mesh, tile = 120) {
  const geo = mesh.geometry, pos = geo.attributes.position, index = geo.index;
  const n = index ? index.count : pos.count, at = (i) => (index ? index.getX(i) : i);
  const tiles = new Map();
  for (let i = 0; i < n; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const k = Math.floor(x / tile) + ',' + Math.floor(z / tile);
    let list = tiles.get(k);
    if (!list) tiles.set(k, (list = []));
    list.push(a, b, c);
  }
  if (tiles.size < 2) return [mesh];
  const v = new THREE.Vector3(), Kind = pos.count > 65535 ? Uint32Array : Uint16Array;
  const parts = [...tiles.values()].map((list) => {
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(geo.attributes)) g.setAttribute(name, attr);
    g.setIndex(new THREE.BufferAttribute(new Kind(list), 1));
    g.boundingBox = new THREE.Box3();
    for (const i of list) g.boundingBox.expandByPoint(v.fromBufferAttribute(pos, i));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const part = new THREE.Mesh(g, mesh.material);
    part.name = mesh.name;
    part.castShadow = mesh.castShadow;
    part.receiveShadow = mesh.receiveShadow;
    part.renderOrder = mesh.renderOrder;
    part.userData = { ...mesh.userData };
    part.position.copy(mesh.position);
    return part;
  });
  mesh.parent?.add(...parts);
  mesh.removeFromParent();
  return parts;
}

// The city's own (core/world.js, group "world").
// buildings: the map's, for the small things on them.
export function splitCity(world, farCull, buildings = []) {
  const [walls, roofs] = ['walls', 'roofs'].map((n) => world?.children.find((o) => o.name === n)?.material);
  if (walls && roofs) addFine(buildings.filter((b) => !b.hanok), world, { walls, roofs, shops: true });
  for (const o of [...(world?.children || [])]) {
    if (!o.isMesh || o.isInstancedMesh || !['walls', 'roofs', 'roads'].includes(o.name)) continue;
    o.geometry.dispose(); // (drawn already as it was: that copy's memory is let go)
    slimGeometry(o.geometry);
    const parts = splitMesh(o, CUTE && o.name !== 'roads' ? 80 : 120);
    for (const p of parts) nearAndFar(p);
    if (parts.length > 1) for (const p of parts) farCull?.add(p);
  }
}
