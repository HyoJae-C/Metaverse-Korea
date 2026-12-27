// Seoul Botanic Park's greenhouse from outside: a dish of closed glass, so
// nothing inside has to be drawn from the street (its inside is a room of its
// own, core/greenhouse-room.js). The glass is one drawn picture: sky at the
// top, the green of the plants showing dimly behind it lower down. About ten
// draw calls and 4,000 triangles in all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { rnd } from './garden-kit.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
// r: m, the foot's radius; doors: [{ a, w, main }].
export function buildGreenhouseShell({ r, rim = 13, dip = 8.6, lean = 1.07, sides = 32, doors = [] }) {
  const group = new THREE.Group(), top = r * lean;
  const glassTex = canvasTex(1024, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#d8f1f8'); s.addColorStop(0.45, '#a9dbe2'); s.addColorStop(1, '#7fbfae'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { // the plants inside, blurred by the glass
      const x = rnd(i, 1) * w, y = h - rnd(i, 2) ** 1.6 * h * 0.62, q = 14 + rnd(i, 3) * 26;
      for (const ox of [-w, 0, w]) { const c = g.createRadialGradient(x + ox, y, 0, x + ox, y, q); c.addColorStop(0, i % 9 ? ['rgba(56,130,78,0.5)', 'rgba(94,166,84,0.45)', 'rgba(38,108,76,0.45)'][i % 3] : 'rgba(240,130,170,0.55)'); c.addColorStop(1, 'rgba(90,160,110,0)'); g.fillStyle = c; g.fillRect(x + ox - q, y - q, q * 2, q * 2); }
    }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + rnd(i, 4) * 0.16})`; const x = i * 105; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 34, 0); g.lineTo(x - 26, h); g.lineTo(x - 60, h); g.fill(); } // the sky's shine
  }, { anisotropy: 4 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(top, r, rim, sides, 1, true).translate(0, rim / 2, 0), new THREE.MeshLambertMaterial({ map: glassTex, emissive: '#ffffff', emissiveMap: glassTex, emissiveIntensity: 0.25 }));
  group.add(wall);
  // The roof: a dish, lower in the middle, in cells of pale glass.
  const rings = [1, 0.72, 0.44, 0.18, 0], roofAt = (q) => dip + (rim - dip) * q * q, P = [], C = [], c = new THREE.Color();
  const at = (k, i) => { const a = ((i + (k % 2) / 2) / sides) * Math.PI * 2, q = rings[k]; return [Math.sin(a) * top * q, roofAt(q), Math.cos(a) * top * q]; };
  const bars = [], tri = (p, q, s, v) => { P.push(...p, ...q, ...s); c.set(['#d3eef4', '#bfe4ea', '#e6f6f8', '#b2dcdc'][Math.floor(v * 4)]); for (let n = 0; n < 3; n++) C.push(c.r, c.g, c.b); };
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) {
    const o = k % 2, a = at(k, i), b = at(k, i + 1), d = at(k + 1, i + (o ? 1 : 0)), e = at(k + 1, i + (o ? 0 : -1) + 0);
    tri(a, b, d, rnd(i, k)); tri(a, d, e, rnd(i, k + 7)); bars.push([a, d], [a, e], [a, b]);
  }
  const roofG = new THREE.BufferGeometry();
  roofG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); roofG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); roofG.computeVertexNormals();
  group.add(new THREE.Mesh(roofG, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // The white frame: a lattice up the wall, the rim, the foot.
  const wp = (i, t) => { const a = (i / sides) * Math.PI * 2, q = (r + (top - r) * t) + 0.05; return [Math.sin(a) * q, rim * t, Math.cos(a) * q]; };
  for (let i = 0; i < sides; i++) { bars.push([wp(i, 0), wp(i + 1, 0.5)], [wp(i + 1, 0), wp(i, 0.5)], [wp(i, 0.5), wp(i + 1, 1)], [wp(i + 1, 0.5), wp(i, 1)]); }
  const V = THREE.Vector3, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V(0, 1, 0);
  const lattice = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 1, 3, 1, true), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35 }), bars.length);
  bars.forEach(([a, b], i) => { const A = new V(...a), B = new V(...b), d = B.clone().sub(A), l = d.length(); lattice.setMatrixAt(i, m.compose(A.add(B).multiplyScalar(0.5), q.setFromUnitVectors(up, d.normalize()), new V(0.13, l, 0.13))); });
  lattice.computeBoundingSphere();
  group.add(lattice);
  const white = [new THREE.TorusGeometry(top, 0.24, 5, sides).rotateX(Math.PI / 2).translate(0, rim, 0), new THREE.TorusGeometry(r, 0.26, 5, sides).rotateX(Math.PI / 2).translate(0, 0.2, 0)];
  for (const d of doors) { // a porch over each door
    const w = d.w + 1.4, g = mergeGeometries([new THREE.BoxGeometry(w, 0.3, 2.6).translate(0, 3.7, 0.5), new THREE.BoxGeometry(0.3, 3.7, 2.4).translate(-w / 2 + 0.15, 1.85, 0.5), new THREE.BoxGeometry(0.3, 3.7, 2.4).translate(w / 2 - 0.15, 1.85, 0.5)]);
    white.push(g.rotateY(Math.PI / 2 - d.a).translate(Math.cos(d.a) * r, 0, Math.sin(d.a) * r));
    const dt = canvasTex(256, 220, (x, W, H) => { const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#bfe9dc'); s.addColorStop(1, '#4e9a6c'); x.fillStyle = s; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffffff'; x.lineWidth = 10; for (const v of [0, 0.5, 1]) { x.beginPath(); x.moveTo(W * v, 0); x.lineTo(W * v, H); x.stroke(); } x.fillStyle = '#ffffff'; x.fillRect(W * 0.42, H * 0.5, 7, 44); x.fillRect(W * 0.55, H * 0.5, 7, 44); });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(d.w + 0.8, 3.5), new THREE.MeshBasicMaterial({ map: dt }));
    door.position.set(Math.cos(d.a) * (r + 0.85), 1.75, Math.sin(d.a) * (r + 0.85)); door.rotation.y = Math.PI / 2 - d.a; group.add(door);
    if (d.main) {
      const st = canvasTex(1024, 190, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 190); x.fillStyle = '#2f8a4f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 88px ${FONT}`; x.fillText('서울식물원 온실', 512, 70); x.font = '800 42px system-ui, sans-serif'; x.fillText('SEOUL BOTANIC PARK GREENHOUSE', 512, 146); });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: st }));
      sign.position.set(Math.cos(d.a) * (r + 1.85), 4.55, Math.sin(d.a) * (r + 1.85)); sign.rotation.y = Math.PI / 2 - d.a; group.add(sign);
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(white.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3 })));
  return group;
}
