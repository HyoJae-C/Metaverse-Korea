// Baegundae's top, above the gate (Yozi 2026-11-27: "the view up there
// should be strong, and you should feel the wind"). In the street the haze
// ends at 420 m and far things are hidden, so from the top you saw trees and
// sky. Up the steps from the gate the top is drawn its own way, with no cut:
//
//   - the haze pulls back (core/weather.js lift, as on Seoul Dal), so the
//     mountain's own peaks stand round you;
//   - the far country stands all the way round: the real skyline (the same
//     data as the painted view, game/bukhansan-view.js paintStrip `backdrop`)
//     on a ring 900 m out: the ridges, the city, the Han;
//   - under it all, the real land from the mountain's edge out to the ring:
//     the ground at 1/4, its woods, fields and rock, and the towns at the
//     mountain's feet (game/bukhansan-around.js; Yozi 2026-11-28: it was a
//     white sheet of cloud, "a lot of empty bits up there");
//   - thin sheets of cloud lie in the valleys under the peaks and up round
//     the rock;
//   - at sunrise and sunset (core/sunset-sky.js) the far country and the
//     sea of clouds take the sun's colour, and its light lies in a path over
//     the clouds (Yozi 2026-11-27, from a photo of the top at dawn: pink and
//     orange clouds under the rock); the big sun itself is the park's;
//   - the wind: streaks blowing past, wisps of cloud over the rock, its
//     sound, and the flag flapping hard (game/bukhansan-park.js).
//
// How far "up" you are is `open` (0 at the gate, 1 near the top:
// game/bukhansan-park.js summitOpen): everything here fades in with it.
// The land and the far country show earlier, all the way up the mountain
// (`view`, game/bukhansan-park.js climbView; Yozi 2026-11-29: "on the way up
// too, I'd like to see the far view"): the land stays where it is, and the
// ring of far country goes round you at your eye's height. Loaded by game/bukhansan-park.js when you come near
// the gate; nothing of it is in the first download.
//
//   const top = createBukhanSummit({ group, l, lowSpec, daylight, sfx });
//   top.update(p, dt, open, view)   p: where you are (world), open and view 0-1
//   top.dispose()
import * as THREE from 'three';
import { paintStrip, VIEW } from './bukhansan-view.js';
import { buildBukhanAround } from './bukhansan-around.js';

// The stops on the way up with their own skyline (regions/another-seoul/bukhansan-view-{stop}.json).
export const STOPS = ['center', 'haru', 'hut'];

export const SUMMIT = {
  ring: 900, // m: how far out the far country stands (the camera sees 2000 m)
  low: -17, // degrees under level the ring goes down to (under about -12: the clouds)
  tall: 1.35, // the far country drawn this much taller than it is (it is 4-70 km away: true to scale it is a thin line)
  seaUnder: 90, // m under the top: the clouds in the valleys (under the gate and the hut too)
  seaR: 300, // m: how far out from the rock they lie (they were a solid sheet 470 m out, hiding the land: Yozi 2026-11-28)
  puffs: 44, // soft sheets of cloud in the valleys and up round the rock (lowSpec: 22). (They were lumps: they looked like icebergs, Yozi 2026-11-27)
  puffA: 0.34, // how solid a sheet is (0.5 over a white sheet; over the land, thinner)
  streaks: 14, // streaks of wind round you (lowSpec: 8). (36 at half strength was too much wind, Yozi 2026-11-27)
  wisps: 5, // wisps of cloud over the rock
  wind: [0.94, 0.34], // where it blows to (x, z): from the west-north-west, as it mostly does up there
  speed: 9, // m/s: the streaks
  warm: [0.75, 0.3], // at sunrise and sunset: how far the far country and the clouds take the sun's colour, and how much white is in it
  hug: 38, // m: how far up the rock's sides the nearest sheets of cloud lie
  path: [150, 0.8], // the sun's path of light over the clouds: m wide, how bright
  loud: 0.07, // the wind's sound at the top
  stopEase: 4, // m: on the way up, the far country changes to the next stop's skyline this far past halfway between them
};

// The ring's geometry: a strip of a cylinder whose rows are at even angles
// from the eye (so the picture's degrees stay degrees). Bearing 0 is north
// (-z), 90 east (+x).
export function ringGeometry(R, eyeY, cols = 96, rows = 8) {
  const pos = [], uv = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const a = SUMMIT.low + ((VIEW.top - SUMMIT.low) * r) / rows, yy = eyeY + R * Math.tan((a * SUMMIT.tall * Math.PI) / 180), v = (a - VIEW.bottom) / (VIEW.top - VIEW.bottom);
    for (let c = 0; c <= cols; c++) {
      const b = (c / cols) * Math.PI * 2;
      pos.push(Math.sin(b) * R, yy, -Math.cos(b) * R);
      uv.push(c / cols, v);
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } // (seen from inside)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function createBukhanSummit({ group, l, lowSpec = false, daylight = () => 1, sfx = () => null, sun = () => null, url = 'regions/another-seoul/bukhansan-view.json', aroundUrl = 'regions/another-seoul/bukhansan-around.json' }) {
  const S = SUMMIT, top = l.summit, eyeY = top.y + 1.6;
  const root = new THREE.Group();
  root.name = 'bukhansan-summit-sky';
  root.position.set(l.x + top.at[0], 0, l.z + top.at[1]); // (l: the landmark at its world place)
  root.visible = false;
  group.add(root);
  const mats = [];
  const mat = (m, a) => { m.userData.a = a; m.userData.c = m.color.clone(); mats.push(m); return m; }; // (a: how solid at the top; c: its colour by day)

  // The far country (painted when its data comes): Baegundae's skyline at the top; on the way up, the one
  // seen from the stop nearest your height (Yozi 2026-11-29). One canvas, painted over when you pass a stop.
  let ring = null, gone = false, tex = null, viewKey = null, wantKey = null;
  const canvas = document.createElement('canvas'), views = new Map();
  const reuse = (w, h) => { canvas.width = w; canvas.height = h; return canvas; }; // (setting the size clears it)
  const stops = [...STOPS.map((k) => ({ k, y: l.pads.find((q) => q.k === k).y })), { k: 'peak', y: l.pads.find((q) => q.k === 'gate').y }];
  const viewUrl = (k) => (k === 'peak' ? url : url.replace(/\.json$/, `-${k}.json`));
  const paint = (k) => {
    const data = views.get(k);
    if (!data || data === 'loading' || gone) return;
    paintStrip(data, reuse, { backdrop: true, px: lowSpec ? 5.5 : 11 });
    viewKey = k;
    if (tex) { tex.needsUpdate = true; return; }
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    ring = new THREE.Mesh(ringGeometry(S.ring, eyeY), mat(new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }), 1));
    ring.name = 'bukhansan-far';
    ring.renderOrder = -3;
    root.add(ring);
  };
  const want = (k) => {
    wantKey = k;
    if (k === viewKey) return;
    if (views.has(k)) { paint(k); return; }
    views.set(k, 'loading');
    fetch(viewUrl(k)).then((r) => (r.ok ? r.json() : Promise.reject(new Error('view ' + r.status)))).then((data) => { views.set(k, data); if (wantKey === k) paint(k); }).catch((e) => { views.delete(k); console.warn('bukhansan far', e); });
  };
  // Which stop's skyline for height y: the nearest by height, changing only a few metres past the middle (no flicker on a step).
  const stopFor = (y, open) => {
    if (open > 0) return 'peak';
    let best = stops[0];
    for (const st of stops) if (Math.abs(st.y - y) < Math.abs(best.y - y)) best = st;
    const cur = stops.find((st) => st.k === viewKey);
    return cur && Math.abs(cur.y - y) < Math.abs(best.y - y) + S.stopEase ? cur.k : best.k;
  };

  // The land under the top, all at once when its data comes (game/bukhansan-around.js): solid, it fades in over the climb from the gate.
  let land = null;
  fetch(aroundUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error('around ' + r.status)))).then((data) => {
    if (gone) return;
    land = buildBukhanAround(data, { lowSpec });
    for (const m of land.mats) { m.transparent = true; m.opacity = 0; }
    root.add(land.group);
  }).catch((e) => console.warn('bukhansan around', e));

  // Thin sheets of cloud in the valleys, drifting with the wind.
  const seaY = top.y - S.seaUnder;
  const nP = lowSpec ? Math.round(S.puffs / 2) : S.puffs;
  const soft = document.createElement('canvas');
  soft.width = soft.height = 128;
  { // thick in the middle, thinning out to nothing
    const g = soft.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, 'rgba(255,255,255,0.9)'); f.addColorStop(0.45, 'rgba(255,255,255,0.5)'); f.addColorStop(0.8, 'rgba(255,255,255,0.12)'); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  }
  const puffs = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), mat(new THREE.MeshBasicMaterial({ color: 0xffffff, map: new THREE.CanvasTexture(soft), transparent: true, depthWrite: false, fog: false, opacity: 0 }), S.puffA), nP);
  puffs.name = 'bukhansan-cloud-sea';
  puffs.renderOrder = -1;
  puffs.frustumCulled = false;
  // (flat sheets, thin, one over another; nearer the rock they lie higher, up its sides)
  const puffAt = Array.from({ length: nP }, (_, i) => { const a = hash(i) * Math.PI * 2, d = 45 + Math.sqrt(hash(i + 50)) * (S.seaR * 0.86 - 45); return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: 30 + hash(i + 9) * 50, h: 1 + hash(i + 3) * 9, v: 0.3 + hash(i + 7) * 0.5 }; });
  root.add(puffs);

  // The low sun's path of light over the sea, towards where it stands.
  const beam = document.createElement('canvas');
  beam.width = 64; beam.height = 128;
  { // bright along the middle, fading to the sides, to you and to the rim
    const g = beam.getContext('2d'), im = g.createImageData(64, 128);
    for (let yy = 0; yy < 128; yy++) for (let xx = 0; xx < 64; xx++) { const sx = 1 - Math.abs(xx - 31.5) / 32, v = yy / 127, a = sx * sx * Math.min(1, v * 5) * Math.min(1, (1 - v) * 2.2); im.data.set([255, 236, 200, a * 255], (yy * 64 + xx) * 4); }
    g.putImageData(im, 0, 0);
  }
  const path = new THREE.Mesh(new THREE.PlaneGeometry(S.path[0], S.seaR * 0.9).rotateX(-Math.PI / 2).translate(0, 0, -S.seaR * 0.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(beam), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  path.name = 'bukhansan-sun-path';
  path.position.y = seaY + 0.5;
  path.renderOrder = -1.5;
  path.visible = false;
  root.add(path);
  const tint = new THREE.Color(), white = new THREE.Color(0xffffff);

  // The wind round you: thin streaks blowing past, and wisps of cloud over the rock.
  const nS = lowSpec ? 8 : S.streaks;
  const streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.035), mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0 }), 0.24), nS);
  streaks.name = 'bukhansan-wind';
  streaks.frustumCulled = false;
  const streakAt = Array.from({ length: nS }, (_, i) => ({ u: hash(i + 100) * 40, side: (hash(i + 200) - 0.5) * 26, up: 0.4 + hash(i + 300) * 5, len: 1.6 + hash(i + 400) * 2.6, v: 0.75 + hash(i + 500) * 0.6 }));
  const wisps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false, opacity: 0 }), 0.13), S.wisps * 3);
  wisps.name = 'bukhansan-wisps';
  wisps.frustumCulled = false;
  const world = new THREE.Group(); // (these follow you)
  world.add(streaks, wisps);
  group.add(world);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), eul = new THREE.Euler();
  const [wx, wz] = S.wind, yaw = Math.atan2(-wz, wx); // (a plane's long side along the wind)
  let t = 0, shown = 0;

  // The wind's sound: soft noise through a filter, swelling in gusts.
  let voice = null;
  const sound = (k) => {
    const s = sfx();
    const c = k > 0.02 && s?.on ? s._ctx?.() : null;
    if (!c) { if (voice) { try { voice.src.stop(); } catch { /* already stopped */ } voice.gain.disconnect(); voice = null; } return; }
    if (!voice) {
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; } // (soft noise; the loop's seam is lost in it)
      const src = c.createBufferSource(), band = c.createBiquadFilter(), gain = c.createGain();
      src.buffer = buf; src.loop = true;
      band.type = 'bandpass'; band.frequency.value = 420; band.Q.value = 0.6;
      gain.gain.value = 0;
      src.connect(band).connect(gain).connect(c.destination);
      src.start();
      voice = { src, band, gain };
    }
    const gust = 0.6 + 0.25 * Math.sin(t * 0.7) + 0.15 * Math.sin(t * 1.9 + 1);
    voice.gain.gain.value = S.loud * k * gust;
    voice.band.frequency.value = 330 + 260 * gust;
  };

  return {
    root,
    seaY,
    get ready() { return !!ring; },
    get land() { return land; },
    update(p, dt, open, view = open) {
      t += dt;
      shown = open;
      const on = open > 0.003, far = Math.max(open, view);
      root.visible = far > 0.003;
      world.visible = puffs.visible = on;
      sound(open);
      if (root.visible) want(stopFor(p.y, open));
      if (ring) { ring.position.set(p.x - root.position.x, p.y + 1.6 - eyeY, p.z - root.position.z); ring.material.opacity = far; } // (round you, at your eye)
      if (land) { const see = far < 0.99; for (const m of land.mats) { if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = see ? far : 1; } } // (see-through only while it fades in)
      if (!root.visible) return;
      const day = Math.max(0.16, daylight());
      for (const m of mats) { m.opacity = m.userData.a * open; if (!m.isMeshLambertMaterial) m.color.copy(m.userData.c).multiplyScalar(day); } // (unlit things dim with the day; the lit ones do by themselves)
      if (ring) ring.material.opacity = far;
      // the low sun colours it all
      const ss = sun(), k = ss?.mix || 0, u = ss?.dome.material.uniforms;
      path.visible = k > 0.01;
      if (k > 0.01 && u) {
        tint.copy(u.uGlow.value).lerp(white, S.warm[1]);
        if (ring) ring.material.color.lerp(tint.clone().multiply(ring.material.userData.c).multiplyScalar(day), k * S.warm[0]);
        puffs.material.color.lerp(tint, k * S.warm[0]);
        path.rotation.y = Math.atan2(-u.uSun.value.x, -u.uSun.value.z);
        path.material.color.copy(u.uGlow.value).lerp(white, 0.4);
        path.material.opacity = k * open * S.path[1] * Math.min(1, Math.max(0, (u.uSun.value.y + 0.035) / 0.05));
      }
      // the sea drifts
      for (let i = 0; i < nP; i++) {
        const a = puffAt[i], wrap = S.seaR * 0.86, x = ((((a.x + wx * t * a.v * 2.2 + wrap) % (2 * wrap)) + 2 * wrap) % (2 * wrap)) - wrap, z = ((((a.z + wz * t * a.v * 2.2 + wrap) % (2 * wrap)) + 2 * wrap) % (2 * wrap)) - wrap;
        const far = Math.hypot(x, z) / wrap, edge = Math.max(0, 1 - far); // (small at the rim, so none pops)
        const k2 = Math.min(1, edge * 4);
        m4.compose(v3.set(x, seaY + a.h + Math.max(0, 1 - far * 2.2) * S.hug, z), q.identity(), sc.set(a.r * k2, 1, a.r * 0.75 * k2));
        puffs.setMatrixAt(i, m4);
      }
      puffs.instanceMatrix.needsUpdate = true;
      // the streaks blow past where you are
      q.setFromEuler(eul.set(0, yaw, 0));
      for (let i = 0; i < nS; i++) {
        const a = streakAt[i], u = ((a.u + t * S.speed * a.v) % 40) - 20;
        m4.compose(v3.set(p.x + wx * u - wz * a.side, p.y + a.up + Math.sin(t * 2 + i) * 0.15, p.z + wz * u + wx * a.side), q, sc.set(a.len * (1 - Math.abs(u) / 20), 1, 1));
        streaks.setMatrixAt(i, m4);
      }
      streaks.instanceMatrix.needsUpdate = true;
      // wisps of cloud cross the top
      for (let i = 0; i < S.wisps; i++) {
        const u = ((hash(i + 600) * 90 + t * (5 + hash(i + 700) * 4)) % 90) - 45, side = (hash(i + 800) - 0.5) * 40, up = top.y - 3 + hash(i + 900) * 7;
        for (let k = 0; k < 3; k++) {
          m4.compose(v3.set(l.x + top.at[0] + wx * (u + k * 3.2) - wz * side, up + (k === 1 ? 0.6 : 0), l.z + top.at[1] + wz * (u + k * 3.2) + wx * side), q, sc.set(5.5 - k * 0.8, 0.7, 2.4).multiplyScalar(1 - Math.abs(u) / 45));
          wisps.setMatrixAt(i * 3 + k, m4);
        }
      }
      wisps.instanceMatrix.needsUpdate = true;
    },
    get open() { return shown; },
    dispose() { gone = true; sound(0); group.remove(root, world); },
  };
}
