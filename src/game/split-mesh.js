// Cut a mesh as big as the city (walls, roofs, roads) into tiles, so what is
// off screen or past the fog is skipped (core/enclosure.js FarCull). With the
// size switch on (?scale=quarter) these hold ~580,000 triangles, drawn whole
// every frame before. The tiles share the mesh's own buffers and material:
// only the order of its triangles is new.
import * as THREE from 'three';
import { addFine } from './fine-detail.js';
import { CUTE, HOME_M } from '../core/cute.js';
import { addSoft } from './soft-near.js';
import { slimGeometry } from '../core/slim-geometry.js';

export function splitMesh(mesh, tile = 120) {
  const geo = mesh.geometry, pos = geo.attributes.position, index = geo.index;
  const n = index ? index.count : pos.count, at = (i) => (index ? index.getX(i) : i);
  const tiles = new Map(), { home } = geo.attributes; // (home: by the square its building is of, core/world.js)
  if (home) geo.deleteAttribute('home');
  for (let i = 0; i < n; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    if (home) { const h = home.getX(a); if (!tiles.has(h)) tiles.set(h, []); tiles.get(h).push(a, b, c); continue; }
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const k = Math.floor(x / tile) + ',' + Math.floor(z / tile);
    let list = tiles.get(k);
    if (!list) tiles.set(k, (list = []));
    list.push(a, b, c);
  }
  if (tiles.size < 2) return [mesh];
  const v = new THREE.Vector3(), Kind = pos.count > 65535 ? Uint32Array : Uint16Array;
  const parts = [...tiles].map(([k, list]) => {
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
    if (home) part.userData.home = geo.userData.homes[k];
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
  const squares = {};
  for (const o of [...(world?.children || [])]) {
    if (!o.isMesh || o.isInstancedMesh || !['walls', 'roofs', 'roads'].includes(o.name)) continue;
    o.geometry.dispose(); // (if it was drawn already as it was, that copy's memory is let go)
    slimGeometry(o.geometry);
    const parts = splitMesh(o);
    for (const p of parts) if (p.userData.home) (squares[p.userData.home] ||= []).push(p);
    if (parts.length > 1) for (const p of parts) farCull?.add(p);
  }
  if (!CUTE || !walls) return;
  const lists = {};
  for (const b of buildings) if (!b.hanok) (lists[Math.floor(b.p[0][0] / HOME_M) + ',' + Math.floor(b.p[0][1] / HOME_M)] ||= []).push(b);
  for (const [k, far] of Object.entries(squares)) addSoft(lists[k], far, world, { walls, roofs, shops: true });
}
