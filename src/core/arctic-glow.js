// The light on Rovaniemi's snow (core/arctic-site.js), after Yozi's postcard
// paintings: blue snow with warm pools under every lamp and window, trodden
// ways between the houses, the lantern pillars along the Arctic Circle, and
// slow snow. All of it cheap: the pools are painted into one ground texture
// (no lights), the snow is one Points.
import * as THREE from 'three';
import { canvasTex } from './three-kit.js';

// The ground of the village, w × d metres round 0,0. ways: [[x, z], …] lines
// people walk; pools: [x, z, radius, strength 0..1] of warm light.
export function snowGround({ w, d, ways, pools }) {
  const S = 1024, sx = S / w, sz = S / d, X = (x) => (x + w / 2) * sx, Z = (z) => (z + d / 2) * sz;
  const spot = (g, x, z, r, rgb, a) => {
    g.save(); g.translate(X(x), Z(z)); g.scale(sx, sz);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  };
  const snow = canvasTex(S, S, (g) => {
    g.fillStyle = '#e6eef7'; g.fillRect(0, 0, S, S);
    // Wind-blown hollows and rises (the same every time), none at the rim: it meets the plain snow there.
    for (let i = 0; i < 150; i++) {
      const x = ((i * 0.618) % 1 - 0.5) * (w - 16), z = ((i * 0.7548) % 1 - 0.5) * (d - 16), r = 2 + (i * 37 % 6);
      spot(g, x, z, r, i % 2 ? '176,194,222' : '255,255,255', i % 2 ? 0.34 : 0.5);
    }
    g.lineCap = g.lineJoin = 'round';
    for (const [lw, c] of [[3.0, 'rgba(188,202,224,.35)'], [1.9, 'rgba(178,193,216,.45)']]) {
      g.strokeStyle = c; g.lineWidth = lw * sx;
      for (const way of ways) { g.beginPath(); way.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
    }
    g.fillStyle = 'rgba(140,160,192,.5)'; // footprints
    for (const way of ways) for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], [bx, bz] = way[i], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let s = 0.4, k = 0; s < len; s += 0.62, k++) { const o = (k % 2 ? 0.2 : -0.2) + Math.sin(k * 2.3) * 0.12; g.beginPath(); g.ellipse(X(ax + (bx - ax) * s / len + nx * o), Z(az + (bz - az) * s / len + nz * o), 1.6, 2.1, 0, 0, Math.PI * 2); g.fill(); }
    }
  }, { anisotropy: 4 });
  const glow = canvasTex(S, S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'lighter';
    for (const [x, z, r, a] of pools) spot(g, x, z, r, '255,176,92', a);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: snow, emissiveMap: glow, emissive: 0xffffff }));
  m.position.y = 0.006;
  return m;
}

// A lantern pillar (the ones along the Arctic Circle in the real village and
// in the paintings): a stone foot, four timbers, a lit lantern, a cap of snow.
export function lanternPillar(b, x, z) {
  b.add(new THREE.CylinderGeometry(0.42, 0.55, 0.8, 4), '#8d8a88', x, 0.4, z, { ry: Math.PI / 4 });
  for (const ax of [-1, 1]) for (const az of [-1, 1]) b.box(0.13, 1.7, 0.13, x + ax * 0.17, 1.6, z + az * 0.17, '#7a4e32');
  b.box(0.62, 0.1, 0.62, x, 2.46, z, '#5a3422');
  b.add(new THREE.CylinderGeometry(0.48, 0.36, 0.62, 4), '#ffcf7a', x, 2.82, z, { ry: Math.PI / 4, basic: true });
  for (const ax of [-1, 1]) for (const az of [-1, 1]) b.box(0.07, 0.64, 0.07, x + ax * 0.3, 2.82, z + az * 0.3, '#5a3422');
  b.add(new THREE.ConeGeometry(0.72, 0.5, 4), '#f6f9fc', x, 3.38, z, { ry: Math.PI / 4 });
}

// Points of a string of lights from a to b ([x, y, z]), hanging a little.
export function lightString(a, b, sag = 0.5, step = 0.5) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / step)), out = [];
  for (let i = 1; i < n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
  return out;
}

// Slow snow over the whole village: { points, tick(dt) }.
export function snowfall(w, d, h = 16, n = 700) {
  const p = new Float32Array(n * 3), v = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * w; p[i * 3 + 1] = Math.random() * h; p[i * 3 + 2] = (Math.random() - 0.5) * d; v[i] = 0.5 + Math.random() * 0.6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const points = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
  points.frustumCulled = false;
  let t = 0;
  return { points, tick(dt) {
    t += dt;
    for (let i = 0; i < n; i++) { p[i * 3 + 1] -= v[i] * dt; p[i * 3] += Math.sin(t * 0.6 + i) * 0.25 * dt; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = h; }
    g.attributes.position.needsUpdate = true;
  } };
}
