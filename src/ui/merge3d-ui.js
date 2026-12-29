// The crate round in 3D (Yozi 2026-12-24: "3D로 하고 앞으로 밀어 넣는 걸"): a
// table seen from its near end; the thing in hand slides in towards the far
// wall and two of the same that touch become a bigger one. Rules, points and
// frame are MergeRound's (ui/merge-ui.js, core/merge.js with st.push); this
// file only draws it with three.js and reads where a touch points.
import * as THREE from 'three';
import { BOX_W, BOX_H, GOODS, FULL_MS, lineY, clampX } from '../core/merge.js';
import { MergeRound, COLORS } from './merge-ui.js';
import { makeGoods, disposeGoods } from './merge3d-models.js';

const RAIL = 0.5; // the walls' height

export class Merge3dRound extends MergeRound {
  constructor(opts) { super(opts); this.push = true; }

  start() {
    super.start();
    this.boxEl.classList.add('mg-3d');
    const r = this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const s = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
    s.add(new THREE.HemisphereLight(0xffffff, 0x0a3a44, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-3, 9, 4);
    s.add(sun);
    const flat = (w, d, color, opacity = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }));
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    // Round the table: the store's floor and shelves, so no part of the picture
    // is empty (Yozi 2026-12-28: "여백은 다른 게임은 어떻게 처리하지").
    s.fog = new THREE.Fog(0x063a44, 38, 80);
    const floor = flat(80, 80, 0x0a4a55);
    floor.position.set(0, -0.42, -BOX_H / 2);
    s.add(floor);
    for (let i = -8; i <= 8; i++) { const seam = flat(0.05, 80, 0xffffff, 0.06); seam.position.set(i * 3, -0.41, -BOX_H / 2); s.add(seam); const cross = flat(80, 0.05, 0xffffff, 0.06); cross.position.set(0, -0.41, -BOX_H / 2 + i * 3); s.add(cross); }
    // (every board in one draw and every pack in another: InstancedMesh)
    const boxGeo = new THREE.BoxGeometry(1, 1, 1), boards = [], packs = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    // a run of shelves, `len` long, facing +z (turned by ry), with rows of packs
    const shelves = (x, z, len, ry = 0) => {
      const base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, -0.42, z);
      const at = (px, py, pz, sx, sy, sz) => base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)));
      boards.push(at(0, 2.3, -0.5, len, 5.4, 0.3));
      for (let row = 0; row < 4; row++) {
        boards.push(at(0, 0.3 + row * 1.25, 0, len, 0.14, 1.1));
        for (let px = -len / 2 + 0.5; px < len / 2 - 0.3;) {
          const w = 0.5 + rnd() * 0.5, h = 0.5 + rnd() * 0.5;
          packs.push([at(px + w / 2, 0.37 + row * 1.25 + h / 2, 0.05, w, h, 0.6), COLORS[Math.floor(rnd() * COLORS.length)]]);
          px += w + 0.12;
        }
      }
    };
    shelves(0, -BOX_H - 3.2, 22);
    shelves(-BOX_W / 2 - 4.2, -BOX_H / 2 - 1, BOX_H + 6, Math.PI / 2);
    shelves(BOX_W / 2 + 4.2, -BOX_H / 2 - 1, BOX_H + 6, -Math.PI / 2);
    const wood = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0x0e7c86, roughness: 0.7 }), boards.length);
    boards.forEach((m, i) => wood.setMatrixAt(i, m));
    const goods = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ roughness: 0.5 }), packs.length);
    const tint = new THREE.Color();
    packs.forEach(([m, c], i) => { goods.setMatrixAt(i, m); goods.setColorAt(i, tint.set(c)); });
    s.add(wood, goods);
    const table = new THREE.Mesh(new THREE.BoxGeometry(BOX_W, 0.4, BOX_H), new THREE.MeshStandardMaterial({ color: 0x0b5d6b, roughness: 0.6 }));
    table.position.set(0, -0.2, -BOX_H / 2);
    s.add(table);
    for (let i = 1; i < 6; i++) { const lane = flat(0.03, BOX_H, 0xffffff, 0.08); lane.position.set(-BOX_W / 2 + (BOX_W * i) / 6, 0.01, -BOX_H / 2); s.add(lane); }
    const rail = new THREE.MeshStandardMaterial({ color: 0xffb21f, roughness: 0.4 });
    for (const [w, d, x, z] of [[0.3, BOX_H + 0.3, -BOX_W / 2 - 0.15, -BOX_H / 2], [0.3, BOX_H + 0.3, BOX_W / 2 + 0.15, -BOX_H / 2], [BOX_W + 0.6, 0.3, 0, -BOX_H - 0.15]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, RAIL + 0.4, d), rail);
      m.position.set(x, RAIL / 2 - 0.2, z);
      s.add(m);
    }
    this.line = flat(BOX_W, 0.08, 0xffffff, 0.45);
    this.line.position.set(0, 0.02, -lineY(this.stage));
    s.add(this.line);
    this.aim = flat(0.06, BOX_H, 0xffffff, 0.25);
    s.add(this.aim);
    this.models = makeGoods();
    // under each: the round place it takes up, in its kind's colour (goods touch as circles)
    this.pads = COLORS.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 }));
    this.disc = new THREE.RingGeometry(0.8, 1, 28);
    this.shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 });
    this.blob = new THREE.CircleGeometry(0.8, 20);
    this.things = new Map();
    this.hand = this._thing(0);
  }

  _thing(kind) {
    const grp = new THREE.Group();
    const pad = new THREE.Mesh(this.disc, this.pads[kind]), sh = new THREE.Mesh(this.blob, this.shade);
    pad.rotation.x = sh.rotation.x = -Math.PI / 2;
    pad.position.y = -0.98; sh.position.y = -0.985;
    const model = this.models[kind].clone();
    grp.add(sh, pad, model);
    grp.userData = { kind, pad, model, turn: Math.random() * 6 };
    this.scene.add(grp);
    return grp;
  }
  _set(grp, kind, x, y, scale = 1, vx = 0) {
    const d = grp.userData;
    if (d.kind !== kind) { d.kind = kind; d.pad.material = this.pads[kind]; grp.remove(d.model); d.model = this.models[kind].clone(); grp.add(d.model); }
    const r = GOODS[kind].r;
    grp.position.set(x - BOX_W / 2, r, -y);
    grp.scale.setScalar(r * scale);
    d.turn += vx * 0.02;
    d.model.rotation.y = d.turn;
  }

  // A finger aims by its left-right place alone: the table's near edge under it
  // (the camera looks straight down the table, so the edge is a plain scale).
  _at(e) {
    if (!this.cam) return BOX_W / 2;
    const b = this.cv.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * 2 - 1;
    const mid = new THREE.Vector3(0, 0, 0).project(this.cam).x, unit = new THREE.Vector3(1, 0, 0).project(this.cam).x - mid;
    return (px - mid) / (unit || 1) + BOX_W / 2;
  }

  stop() {
    super.stop();
    if (!this.gl) return;
    this.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } });
    disposeGoods(this.models);
    // (give the picture's memory back now: a browser keeps only so many 3D
    // pictures alive, and each round makes one)
    this.gl.forceContextLoss();
    this.gl.dispose();
    this.gl = null;
  }

  _paint(now) {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h || !this.gl) return;
    if (this.sizeW !== w || this.sizeH !== h) {
      this.sizeW = w; this.sizeH = h;
      this.gl.setSize(w, h, false);
      this.cam.aspect = w / h;
      // The biggest table that fits: its far wall under the words on top (when the
      // picture lies behind them), its near end at the bottom of the picture.
      const box = cv.getBoundingClientRect(), under = this.nextEl.getBoundingClientRect();
      const behind = getComputedStyle(this.boxEl).position === 'fixed' && under.right > box.left + box.width * 0.4;
      const top = behind ? 1 - 2 * ((under.bottom + 10 - box.top) / box.height) : 0.9;
      // (words down the left side instead: the table keeps to the right of them)
      const words = this.wrapEl.querySelector('.m3-top')?.getBoundingClientRect();
      const side = !behind && words && words.right < box.left + box.width * 0.6 ? words.right + 16 - box.left : 0;
      const wide = 0.98 * (1 - side / box.width);
      // (the notice along the bottom of an upright phone: the table's near end stays above it)
      const ad = this.wrapEl.querySelector('.m3-ad')?.getBoundingClientRect();
      const low = behind && ad?.height && ad.top > box.top + box.height * 0.6 ? -1 + 2 * ((box.bottom - ad.top + 6) / box.height) : -0.97;
      this.cam.clearViewOffset();
      const P = (x, y, z) => new THREE.Vector3(x, y, z).project(this.cam);
      let best = null;
      for (const look of [0.3, 0.45, 0.6, 0.75, 0.9, 1.1]) for (let y = 3; y <= 30; y += 0.5) for (let z = 1.5; z <= 16; z += 0.5) {
        if (y / (z + BOX_H * look) > 1.05) continue; // (not straight down: it should still look 3D)
        this.cam.position.set(0, y, z);
        this.cam.lookAt(0, 0, -BOX_H * look);
        this.cam.updateMatrixWorld();
        const near = P(BOX_W / 2 + 0.45, 0, 0), front = P(0, 0, 0.9), far = P(BOX_W / 2 + 0.45, RAIL + 0.9, -BOX_H - 0.3);
        if (Math.abs(near.x) > wide || Math.abs(far.x) > wide || front.y < low || far.y > top) continue;
        const score = (far.y - front.y) + near.x * 0.5; // tall on the screen first, then wide
        if (!best || score > best.score) best = { score, y, z, look };
      }
      best ||= { y: 12, z: 9, look: 0.42 };
      this.cam.position.set(0, best.y, best.z);
      this.cam.lookAt(0, 0, -BOX_H * best.look);
      if (side) this.cam.setViewOffset(w, h, -side / 2, 0, w, h);
      this.cam.updateMatrixWorld();
    }
    const warn = this.st.over / FULL_MS;
    this.line.material.color.set(warn > 0 ? 0xff4646 : 0xffffff);
    this.line.material.opacity = warn > 0 ? 0.6 + 0.4 * Math.sin(now / 70) : 0.45;
    const seen = new Set();
    for (const it of this.st.items) {
      let grp = this.things.get(it.id);
      if (!grp) { grp = this._thing(it.kind); this.things.set(it.id, grp); }
      const age = (this.st.t - it.born) * 1000;
      this._set(grp, it.kind, it.x, it.y, age < 160 ? 0.7 + 0.3 * (age / 160) : 1, it.vx + it.vy * 0.3);
      seen.add(it.id);
    }
    for (const [id, grp] of this.things) if (!seen.has(id)) { this.scene.remove(grp); this.things.delete(id); }
    const kind = this.st.hand, ready = !this.over && now >= this.holdUntil && this.st.t >= (this.st.wait || 0);
    this.handX = clampX(this.handX, kind);
    this.hand.visible = this.aim.visible = ready;
    this._set(this.hand, kind, this.handX, GOODS[kind].r);
    this.aim.position.set(this.handX - BOX_W / 2, 0.015, -BOX_H / 2);
    this.gl.render(this.scene, this.cam);
    // points floating up from a merge (page elements over the picture)
    for (const f of this.fx) {
      if (f.el) continue;
      const p = new THREE.Vector3(f.x - BOX_W / 2, 1, -f.y).project(this.cam);
      f.el = document.createElement('b');
      f.el.className = 'mg-pop';
      f.el.textContent = '+' + f.pts;
      f.el.style.left = ((p.x + 1) / 2) * 100 + '%';
      f.el.style.top = ((1 - p.y) / 2) * 100 + '%';
      f.el.style.color = f.c;
      this.boxEl.append(f.el);
      setTimeout(() => f.el.remove(), 800);
    }
    this.fx = this.fx.filter((f) => now - f.at < 800);
  }
}
